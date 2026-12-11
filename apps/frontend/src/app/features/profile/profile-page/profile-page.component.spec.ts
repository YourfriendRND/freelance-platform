import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SkillApi, UserApi } from '@freelance-platform/client-api';
import { AuthStore } from '@freelance-platform/client-state';
import { createMockAuthSession, createMockUserResponse, MOCK_USER_EMAIL } from '@freelance-platform/shared-mock';
import { AuthSession, toAuthSession, UserResponse, UserRole } from '@freelance-platform/shared-types';
import { Observable, of, tap, throwError } from 'rxjs';
import { findButtonByLabel } from '../../../testing/button-by-label';
import { setField } from '../../../testing/set-field';
import { ProfileCardComponent } from '../profile-card/profile-card.component';
import { ProfilePageComponent } from './profile-page.component';

describe('ProfilePageComponent testing', () => {
  let fixture: ComponentFixture<ProfilePageComponent>;
  let setProfile: ReturnType<typeof vi.fn>;
  let setUser: ReturnType<typeof vi.fn>;
  let loadProfile: ReturnType<typeof vi.fn>;
  let ensureSession: ReturnType<typeof vi.fn>;
  let session = signal<AuthSession | null>(null);
  let userApi: {
    update: ReturnType<typeof vi.fn>;
  };

  const sessionUser: AuthSession = createMockAuthSession({
    firstName: 'Сессия',
    lastName: 'Пользователь',
  });

  const profileUser: UserResponse = createMockUserResponse({
    createdAt: '2026-09-04T10:00:00.000Z',
    bio: 'Ищу исполнителей для своих проектов',
    birthday: '1988-07-14',
    rating: 4.8,
    reviewsCount: 24,
  });

  async function setup(
    user: AuthSession | null,
    response: Observable<UserResponse> = of(profileUser),
  ): Promise<void> {
    const profile = signal<UserResponse | null>(null);
    session = signal<AuthSession | null>(user);
    setProfile = vi.fn((saved: UserResponse) => {
      profile.set(saved);
    });
    setUser = vi.fn((saved: AuthSession) => {
      session.set(saved);
    });
    ensureSession = vi.fn();
    loadProfile = vi.fn(() =>
      response.pipe(
        tap({
          next: (loaded) => {
            profile.set(loaded);
          },
        }),
      ),
    );
    userApi = {
      update: vi.fn(() => of(profileUser)),
    };

    await TestBed.configureTestingModule({
      imports: [ProfilePageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: signal(user !== null),
            user: session,
            profile,
            logout: vi.fn(),
            loadProfile,
            ensureSession,
            setProfile,
            setUser,
          },
        },
        { provide: UserApi, useValue: userApi },
        { provide: SkillApi, useValue: { findSuggestions: vi.fn(() => of([])) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilePageComponent);
    fixture.detectChanges();
  }

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function profileCard(): ProfileCardComponent | null {
    return (
      fixture.debugElement.query(By.directive(ProfileCardComponent))
        ?.componentInstance as ProfileCardComponent | undefined
    ) ?? null;
  }

  it('should render dashboard layout with profile navigation active', async () => {
    await setup(sessionUser);

    const activeItem = root().querySelector('.ui-dashboard-sidebar__item--active');

    expect(root().querySelector('ui-dashboard-wrapper')).not.toBeNull();
    expect(activeItem?.textContent).toContain('Профиль');
  });

  it('should load the personal profile', async () => {
    await setup(sessionUser);

    const card = profileCard();

    expect(loadProfile).toHaveBeenCalledTimes(1);
    expect(card?.displayName()).toBe('Иван Петров');
    expect(card?.email()).toBe(MOCK_USER_EMAIL);
    expect(card?.roleLabel()).toBe('Заказчик');
    expect(card?.registrationLabel()).toBe('На платформе с 04.09.2026');
    expect(card?.bio()).toBe('Ищу исполнителей для своих проектов');
    expect(card?.birthdayLabel()).toBe('День рождения 14.07.1988');
    expect(card?.rating()).toBe(4.8);
    expect(card?.reviewsCount()).toBe(24);
    expect(card?.verified()).toBe(true);
    expect(card?.avatarUrl()).toBeNull();
    expect(root().textContent).toContain('Подтвержден');
    expect(root().querySelector('.profile-card__avatar-image')).toBeNull();
    expect(root().textContent).not.toContain('Навыки');
    expect(card?.displayName()).not.toBe('Сессия Пользователь');

    session.set(
      createMockAuthSession({
        firstName: 'Другая',
        lastName: 'Сессия',
        role: sessionUser.role,
      }),
    );
    fixture.detectChanges();

    expect(card?.displayName()).toBe('Иван Петров');
    expect(card?.email()).toBe(MOCK_USER_EMAIL);
    expect(card?.bio()).toBe('Ищу исполнителей для своих проектов');
    expect(card?.rating()).toBe(4.8);

    const statisticValues = Array.from(
      root().querySelectorAll('.profile-statistics__value'),
      (element) => element.textContent?.trim(),
    );

    expect(statisticValues).toEqual(['4.8', 'Недоступно', '24']);
    expect(card?.isFreelancer()).toBe(false);
  });

  it('should hide skills when the customer response includes them', async () => {
    const customer = createMockUserResponse({
      ...profileUser,
      skills: [{ id: 'b4252672-a116-41ee-b78c-d694b236db32', name: 'TypeScript' }],
    });

    await setup(sessionUser, of(customer));

    expect(profileCard()?.skills()).toEqual([]);
    expect(root().textContent).not.toContain('Навыки');
    expect(root().textContent).not.toContain('TypeScript');
  });

  it('should show the freelancer rate and skills from the profile response', async () => {
    const freelancer = createMockUserResponse({
      role: UserRole.Freelancer,
      rate: 2500,
      createdAt: '2026-09-04T10:00:00.000Z',
      skills: [
        { id: 'b4252672-a116-41ee-b78c-d694b236db32', name: 'TypeScript' },
        { id: 'c5363783-b227-52ff-c89d-e805c347ec43', name: 'Angular' },
      ],
    });

    await setup(sessionUser, of(freelancer));

    const card = profileCard();
    const formattedRate = `${new Intl.NumberFormat('ru-RU').format(2500)} ₽/час`;
    const skills = Array.from(
      root().querySelectorAll('.profile-card__skill'),
      (element) => element.textContent?.trim(),
    );

    expect(card?.isFreelancer()).toBe(true);
    expect(card?.rateLabel()).toBe(formattedRate);
    expect(card?.skills()).toEqual(['TypeScript', 'Angular']);
    expect(root().textContent).toContain(formattedRate);
    expect(skills).toEqual(['TypeScript', 'Angular']);
  });

  it('should show the empty freelancer skill label', async () => {
    const freelancer = createMockUserResponse({
      role: UserRole.Freelancer,
      rate: null,
      skills: [],
    });

    await setup(sessionUser, of(freelancer));

    expect(root().textContent).toContain('Навыки пока не указаны');
  });

  it('should skip the request when the session has no user', async () => {
    await setup(null);

    expect(loadProfile).not.toHaveBeenCalled();
    expect(profileCard()).toBeNull();
    expect(root().textContent).toContain('Не удалось загрузить профиль');
  });

  it('should show the request error and hide the profile card', async () => {
    await setup(
      sessionUser,
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { message: 'Пользователь не найден' },
          }),
      ),
    );

    expect(loadProfile).toHaveBeenCalledTimes(1);
    expect(profileCard()).toBeNull();
    expect(root().querySelector('app-profile-statistics')).toBeNull();
    expect(root().textContent).toContain('Пользователь не найден');
  });

  it('should cancel editing without a request', async () => {
    await setup(sessionUser);

    findButtonByLabel(root(), 'Редактировать').click();
    fixture.detectChanges();
    findButtonByLabel(root(), 'Отмена').click();
    fixture.detectChanges();

    expect(userApi.update).not.toHaveBeenCalled();
    expect(setProfile).not.toHaveBeenCalled();
    expect(setUser).not.toHaveBeenCalled();
    expect(ensureSession).not.toHaveBeenCalled();
    expect(findButtonByLabel(root(), 'Редактировать').textContent?.trim()).toBe('Редактировать');
  });

  it('should save the customer profile and update the stored profile', async () => {
    const updatedUser: UserResponse = {
      ...profileUser,
      firstName: 'Мария',
      lastName: undefined,
      bio: null,
      birthday: null,
    };
    await setup(sessionUser);
    userApi.update.mockReturnValue(of(updatedUser));

    findButtonByLabel(root(), 'Редактировать').click();
    fixture.detectChanges();
    setField(fixture, '#profile-last-name', '');
    setField(fixture, '#profile-bio', '');
    setField(fixture, '#profile-birthday', '');
    findButtonByLabel(root(), 'Сохранить').click();
    fixture.detectChanges();

    expect(userApi.update).toHaveBeenCalledWith(profileUser.id, {
      firstName: 'Иван',
      lastName: null,
      bio: null,
      birthday: null,
    });
    expect(setProfile).toHaveBeenCalledWith(updatedUser);
    expect(setUser).toHaveBeenCalledWith(toAuthSession(updatedUser));
    expect(loadProfile).toHaveBeenCalledTimes(1);
    expect(ensureSession).not.toHaveBeenCalled();
    expect(profileCard()?.displayName()).toBe('Мария');
    expect(root().querySelector('.ui-header__user-name')?.textContent?.trim()).toBe('Мария');
  });

  it('should keep loaded skills when the saved profile omits them', async () => {
    const skills = [{ id: 'b4252672-a116-41ee-b78c-d694b236db32', name: 'TypeScript' }];
    const freelancer = createMockUserResponse({
      role: UserRole.Freelancer,
      skills,
    });
    const updatedUser: UserResponse = {
      ...freelancer,
      firstName: 'Мария',
    };
    delete updatedUser.skills;

    await setup(sessionUser, of(freelancer));
    userApi.update.mockReturnValue(of(updatedUser));

    findButtonByLabel(root(), 'Редактировать').click();
    fixture.detectChanges();
    setField(fixture, '#profile-first-name', 'Мария');
    findButtonByLabel(root(), 'Сохранить').click();
    fixture.detectChanges();

    expect(userApi.update).toHaveBeenCalledWith(
      freelancer.id,
      expect.objectContaining({ firstName: 'Мария', skills: ['TypeScript'] }),
    );
    const savedProfile = { ...updatedUser, skills };

    expect(setProfile).toHaveBeenCalledWith(savedProfile);
    expect(setUser).toHaveBeenCalledWith(toAuthSession(savedProfile));
    expect(ensureSession).not.toHaveBeenCalled();
    expect(profileCard()?.skills()).toEqual(['TypeScript']);
    expect(root().textContent).toContain('TypeScript');
  });

  it('should show skills returned with the saved profile', async () => {
    const current = [{ id: 'b4252672-a116-41ee-b78c-d694b236db32', name: 'TypeScript' }];
    const savedSkills = [
      current[0],
      { id: '5e9d3b22-7f66-4b1e-8d42-1c8f603b2112', name: 'Angular' },
    ];
    const freelancer = createMockUserResponse({
      role: UserRole.Freelancer,
      skills: current,
    });
    const updatedUser: UserResponse = {
      ...freelancer,
      skills: savedSkills,
    };

    await setup(sessionUser, of(freelancer));
    userApi.update.mockReturnValue(of(updatedUser));

    findButtonByLabel(root(), 'Редактировать').click();
    fixture.detectChanges();
    setField(fixture, '#profile-skill-name', 'Angular');
    findButtonByLabel(root(), 'Добавить').click();
    fixture.detectChanges();
    findButtonByLabel(root(), 'Сохранить').click();
    fixture.detectChanges();

    expect(userApi.update).toHaveBeenCalledWith(
      freelancer.id,
      expect.objectContaining({ skills: ['TypeScript', 'Angular'] }),
    );
    expect(setProfile).toHaveBeenCalledWith(updatedUser);
    expect(setUser).toHaveBeenCalledWith(toAuthSession(updatedUser));
    expect(ensureSession).not.toHaveBeenCalled();
    expect(profileCard()?.skills()).toEqual(['TypeScript', 'Angular']);
    expect(root().textContent).toContain('Angular');
  });
});
