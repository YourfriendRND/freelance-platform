import { AuthSessionRdo } from '@freelance-platform/shared-rdo';
import { UserEntity, UserRole } from '@freelance-platform/shared-types';
import { fillRdo } from '../../common/fill-rdo';

describe('AuthSessionRdo testing', () => {
  const user = new UserEntity({
    id: '9bbc43d8-9ba6-4425-b6fb-9cbffa4f99b2',
    email: 'user@example.com',
    firstName: 'Ivan',
    lastName: 'Petrov',
    role: UserRole.Client,
    password: 'secret-password',
    createdAt: new Date('2026-08-03T00:00:00.000Z'),
    updatedAt: new Date('2026-08-03T00:00:00.000Z'),
    birthday: new Date(1994, 4, 12),
    bio: 'Верстаю интерфейсы',
    rate: 2500,
  });
  user.rating = 4.5;
  user.reviewsCount = 3;
  user.skills = [
    { id: '1c2a8e14-5d93-4f1b-9b27-2e5d8c01f101', name: 'nodejs' },
  ];

  it('should expose only the session snapshot', () => {
    const result = fillRdo(AuthSessionRdo, user);

    expect(result).toEqual({
      id: user.id,
      firstName: 'Ivan',
      lastName: 'Petrov',
      role: UserRole.Client,
      avatarUrl: null,
    });
    expect(Object.keys(result).sort()).toEqual([
      'avatarUrl',
      'firstName',
      'id',
      'lastName',
      'role',
    ]);
    expect(result).not.toHaveProperty('email');
    expect(result).not.toHaveProperty('bio');
    expect(result).not.toHaveProperty('birthday');
    expect(result).not.toHaveProperty('rate');
    expect(result).not.toHaveProperty('skills');
    expect(result).not.toHaveProperty('rating');
    expect(result).not.toHaveProperty('reviewsCount');
    expect(result).not.toHaveProperty('verified');
    expect(result).not.toHaveProperty('createdAt');
    expect(result).not.toHaveProperty('password');
  });

  it('should turn a missing last name into an empty string', () => {
    const result = fillRdo(
      AuthSessionRdo,
      new UserEntity({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }),
    );

    expect(result.lastName).toBe('');
  });
});
