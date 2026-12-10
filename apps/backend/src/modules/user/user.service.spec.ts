import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuthUserPayload, UserEntity, UserRole } from '@freelance-platform/shared-types';

import { SkillService } from '../skill/skill.service';
import { ReviewService } from '../review/review.service';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';

describe('UserService testing', () => {
  const saltWord = 'test-salt-word';
  const authConfiguration = { saltWord } as ConstructorParameters<typeof UserService>[1];

  let userRepository: {
    findById: ReturnType<typeof vi.fn>;
    findByEmail: ReturnType<typeof vi.fn>;
    findAuthCredentialsById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let skillService: {
    findByUserId: ReturnType<typeof vi.fn>;
    replaceForUser: ReturnType<typeof vi.fn>;
  };
  let reviewService: {
    getStats: ReturnType<typeof vi.fn>;
  };
  let service: UserService;

  const user = new UserEntity({
    id: '9bbc43d8-9ba6-4425-b6fb-9cbffa4f99b2',
    email: 'user@example.com',
    firstName: 'Ivan',
    role: UserRole.Client,
    createdAt: new Date('2026-08-03'),
    updatedAt: new Date('2026-08-03'),
  });

  beforeEach(() => {
    userRepository = {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      findAuthCredentialsById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    };
    skillService = {
      findByUserId: vi.fn(),
      replaceForUser: vi.fn(),
    };
    reviewService = {
      getStats: vi.fn().mockResolvedValue({ rating: 0, reviewsCount: 0 }),
    };
    delete user.skills;
    delete user.rating;
    delete user.reviewsCount;

    service = new UserService(
      userRepository as unknown as UserRepository,
      authConfiguration,
      skillService as unknown as SkillService,
      reviewService as unknown as ReviewService,
    );
  });

  it('should create a user with hashed password', async () => {
    userRepository.create.mockResolvedValue(user);

    const result = await service.createUser({
      email: 'user@example.com',
      firstName: 'Ivan',
      password: 'securePassword123',
      role: UserRole.Client,
    });

    expect(result).toBe(user);
    expect(userRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'user@example.com',
        firstName: 'Ivan',
        role: UserRole.Client,
        passwordHash: expect.stringMatching(/^[a-f0-9]+:[a-f0-9]+$/),
      }),
    );
  });

  it('should attach skills in the given order when withSkills is set', async () => {
    const skills = [
      { id: '1c2a8e14-5d93-4f1b-9b27-2e5d8c01f101', name: 'nodejs' },
      { id: '2c2a8e14-5d93-4f1b-9b27-2e5d8c01f102', name: 'typescript' },
    ];
    userRepository.findById.mockResolvedValue(user);
    skillService.findByUserId.mockResolvedValue(skills);

    const result = await service.findOne(user.id, { withSkills: true });

    expect(skillService.findByUserId).toHaveBeenCalledWith(user.id);
    expect(result.skills).toEqual(skills);
  });

  it('should attach an empty skill list when the user has no skills', async () => {
    userRepository.findById.mockResolvedValue(user);
    skillService.findByUserId.mockResolvedValue([]);

    const result = await service.findOne(user.id, { withSkills: true });

    expect(result.skills).toEqual([]);
  });

  it('should attach review stats when withStats is set', async () => {
    const account = new UserEntity({ ...user.toObject() });
    userRepository.findById.mockResolvedValue(account);
    reviewService.getStats.mockResolvedValue({ rating: 4.5, reviewsCount: 3 });

    const result = await service.findOne(account.id, { withStats: true });

    expect(reviewService.getStats).toHaveBeenCalledWith(account.id);
    expect(result.rating).toBe(4.5);
    expect(result.reviewsCount).toBe(3);
  });

  it('should return the user by email without review stats', async () => {
    userRepository.findByEmail.mockResolvedValue(user);

    const result = await service.findByEmail(user.email);

    expect(result).toBe(user);
    expect(reviewService.getStats).not.toHaveBeenCalled();
  });

  it('should leave skills unset when the option is omitted', async () => {
    userRepository.findById.mockResolvedValue(user);

    const result = await service.findOne(user.id);

    expect(skillService.findByUserId).not.toHaveBeenCalled();
    expect(reviewService.getStats).not.toHaveBeenCalled();
    expect(result.skills).toBeUndefined();
    expect(result.rating).toBeUndefined();
    expect(result.reviewsCount).toBeUndefined();
  });

  it('should throw NotFoundException when user is missing', async () => {
    userRepository.findById.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(NotFoundException);
  });

  describe('update', () => {
    const authUser: AuthUserPayload = {
      user,
      sessionId: 'session-id',
      token: 'token',
    };

    it('should update only provided profile fields', async () => {
      const updated = new UserEntity({ ...user.toObject(), firstName: 'Anna' });
      userRepository.update.mockResolvedValue(updated);

      const result = await service.update(user.id, { firstName: 'Anna' }, authUser);

      expect(result).toBe(updated);
      expect(result.skills).toBeUndefined();
      expect(skillService.replaceForUser).not.toHaveBeenCalled();
      expect(userRepository.update).toHaveBeenCalledWith(user.id, { firstName: 'Anna' });
    });

    it('should clear bio when it is null', async () => {
      userRepository.update.mockResolvedValue(user);

      await service.update(user.id, { bio: null }, authUser);

      expect(userRepository.update).toHaveBeenCalledWith(user.id, { bio: null });
    });

    it('should reject an update of another user', async () => {
      await expect(
        service.update('other-user-id', { bio: 'Чужой текст' }, authUser),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(userRepository.update).not.toHaveBeenCalled();
      expect(userRepository.findById).not.toHaveBeenCalled();
    });

    it('should reject skills for a customer before writing the profile', async () => {
      skillService.replaceForUser.mockRejectedValue(
        new ForbiddenException('Навыки может сохранять только исполнитель'),
      );

      await expect(
        service.update(user.id, { skills: ['TypeScript'], firstName: 'Anna' }, authUser),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(userRepository.update).not.toHaveBeenCalled();
      expect(userRepository.findById).not.toHaveBeenCalled();
    });

    it('should return the replaced skills for a freelancer', async () => {
      const freelancer = new UserEntity({
        ...user.toObject(),
        role: UserRole.Freelancer,
      });
      const skills = [{ id: '1c2a8e14-5d93-4f1b-9b27-2e5d8c01f101', name: 'TypeScript' }];
      const freelancerAuth: AuthUserPayload = {
        user: freelancer,
        sessionId: 'session-id',
        token: 'token',
      };
      skillService.replaceForUser.mockResolvedValue(skills);
      userRepository.findById.mockResolvedValue(freelancer);

      const result = await service.update(
        freelancer.id,
        { skills: ['TypeScript'] },
        freelancerAuth,
      );

      expect(skillService.replaceForUser).toHaveBeenCalledWith(
        freelancer.id,
        ['TypeScript'],
        UserRole.Freelancer,
      );
      expect(userRepository.update).not.toHaveBeenCalled();
      expect(result.skills).toEqual(skills);
    });

    it('should return the current user without writing an empty patch', async () => {
      userRepository.findById.mockResolvedValue(user);

      const result = await service.update(user.id, {}, authUser);

      expect(result).toBe(user);
      expect(userRepository.update).not.toHaveBeenCalled();
      expect(userRepository.findById).toHaveBeenCalledWith(user.id);
    });
  });
});
