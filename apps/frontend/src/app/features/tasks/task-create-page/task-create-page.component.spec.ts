import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { TaskCategoryApi } from '@freelance-platform/client-api';
import { AuthStore, TaskStore } from '@freelance-platform/client-state';
import { mockClientAuthSession } from '@freelance-platform/shared-mock';
import { AuthSession, UserResponse } from '@freelance-platform/shared-types';
import { TaskCreateFormComponent } from '../task-create-form/task-create-form.component';
import { TaskCreatePageComponent } from './task-create-page.component';

describe('TaskCreatePageComponent testing', () => {
  let fixture: ComponentFixture<TaskCreatePageComponent>;
  let authStore: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    user: ReturnType<typeof signal<AuthSession | null>>;
    profile: ReturnType<typeof signal<UserResponse | null>>;
    logout: ReturnType<typeof vi.fn>;
  };

  const user: AuthSession = mockClientAuthSession;

  beforeEach(async () => {
    authStore = {
      isAuthenticated: signal(true),
      user: signal<AuthSession | null>(user),
      profile: signal<UserResponse | null>(null),
      logout: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TaskCreatePageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: authStore },
        { provide: TaskCategoryApi, useValue: { findAll: () => of([]) } },
        { provide: TaskStore, useValue: { create: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskCreatePageComponent);
    fixture.detectChanges();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  it('should render the create page shell and form', () => {
    expect(root().textContent).toContain('Новая задача');
    expect(root().textContent).toContain('Назад к аналитике');
    expect(root().querySelector('app-task-create-form')).not.toBeNull();
  });

  it('should navigate to analytics when the form emits cancel', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const form = fixture.debugElement.query(
      By.directive(TaskCreateFormComponent),
    ).componentInstance as TaskCreateFormComponent;

    form.cancel.emit();

    expect(navigate).toHaveBeenCalledWith(['/analytics']);
  });
});
