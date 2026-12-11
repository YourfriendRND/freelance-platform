import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthStore } from '@freelance-platform/client-state';
import { mockClientAuthSession, mockClientUserResponse } from '@freelance-platform/shared-mock';
import { AuthSession, UserResponse, UserRole } from '@freelance-platform/shared-types';
import { Subject } from 'rxjs';
import { AppHeaderComponent } from './app-header.component';

describe('AppHeaderComponent testing', () => {
  let fixture: ComponentFixture<AppHeaderComponent>;
  let authStore: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    user: ReturnType<typeof signal<AuthSession | null>>;
    profile: ReturnType<typeof signal<UserResponse | null>>;
    logout: ReturnType<typeof vi.fn>;
  };
  let logoutResult: Subject<void>;

  const user: AuthSession = mockClientAuthSession;

  beforeEach(async () => {
    logoutResult = new Subject<void>();
    authStore = {
      isAuthenticated: signal(false),
      user: signal<AuthSession | null>(null),
      profile: signal<UserResponse | null>(null),
      logout: vi.fn(() => logoutResult.asObservable()),
    };

    await TestBed.configureTestingModule({
      imports: [AppHeaderComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: authStore },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AppHeaderComponent);
    fixture.detectChanges();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  it('should render guest navigation by default', () => {
    expect(root().textContent).toContain('Войти');
    expect(root().textContent).toContain('Начать');
    expect(root().querySelector('.ui-header__logout')).toBeNull();
  });

  it('should render current user data for an authenticated user', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    fixture.detectChanges();

    expect(root().textContent).toContain('Иван Петров');
    expect(root().textContent).toContain('Заказчик');
  });

  it('should stay on the page until logout responds and then open welcome', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const logoutButton = root().querySelector('.ui-header__logout') as HTMLButtonElement;
    logoutButton.click();

    expect(authStore.logout).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();

    logoutResult.next();
    logoutResult.complete();

    expect(navigate).toHaveBeenCalledWith(['/welcome']);
  });

  it('should navigate to profile when user menu is clicked', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const profileButton = root().querySelector('.ui-header__user') as HTMLButtonElement;
    profileButton.click();

    expect(navigate).toHaveBeenCalledWith(['/profile']);
  });

  it('should prefer the loaded profile name and role over the session user', () => {
    const profileUser: UserResponse = {
      ...mockClientUserResponse,
      firstName: 'Мария',
      lastName: 'Иванова',
      role: UserRole.Freelancer,
    };

    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    fixture.detectChanges();

    expect(root().textContent).toContain('Иван Петров');
    expect(root().textContent).toContain('Заказчик');
    expect(root().querySelector('.ui-header__logout')).not.toBeNull();

    authStore.profile.set(profileUser);
    fixture.detectChanges();

    expect(root().textContent).toContain('Мария Иванова');
    expect(root().textContent).toContain('Исполнитель');
    expect(root().textContent).not.toContain('Иван Петров');
    expect(root().textContent).not.toContain('Заказчик');
  });

  it('should stay in guest mode when a profile exists without a session', () => {
    authStore.profile.set(mockClientUserResponse);
    fixture.detectChanges();

    expect(root().textContent).toContain('Войти');
    expect(root().textContent).toContain('Начать');
    expect(root().querySelector('.ui-header__logout')).toBeNull();
    expect(root().querySelector('.ui-header__user-name')).toBeNull();
  });
});
