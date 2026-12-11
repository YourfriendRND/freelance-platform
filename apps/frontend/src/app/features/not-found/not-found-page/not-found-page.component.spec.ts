import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthStore } from '@freelance-platform/client-state';
import { AuthSession, UserResponse } from '@freelance-platform/shared-types';
import { findButtonByLabel } from '../../../testing/button-by-label';
import { NotFoundPageComponent } from './not-found-page.component';

describe('NotFoundPageComponent testing', () => {
  let fixture: ComponentFixture<NotFoundPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFoundPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: signal(false),
            user: signal<AuthSession | null>(null),
            profile: signal<UserResponse | null>(null),
            logout: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NotFoundPageComponent);
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  it('should show the missing page message', () => {
    fixture.detectChanges();

    expect(root().textContent).toContain('404');
    expect(root().textContent).toContain('Страница не найдена');
    expect(root().textContent).toContain(
      'К сожалению, мы не смогли найти такую страницу, пожалуйста, проверьте адрес страницы или вернитесь к списку задач',
    );
  });

  it('should open welcome from the home action', () => {
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    findButtonByLabel(root(), 'На главную').click();

    expect(navigateByUrl).toHaveBeenCalledWith('/welcome');
  });

  it('should open the task list from the browse action', () => {
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    findButtonByLabel(root(), 'Смотреть задачи').click();

    expect(navigateByUrl).toHaveBeenCalledWith('/tasks');
  });
});
