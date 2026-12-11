import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TaskApplicationApi, TaskCategoryApi } from '@freelance-platform/client-api';
import { AuthStore, TaskApplicationStore } from '@freelance-platform/client-state';
import {
  createMockShortTaskResponse,
  createMockTaskApplicationResponse,
  createMockTaskCategoryResponse,
  createMockUserResponse,
  mockFreelancerAuthSession,
} from '@freelance-platform/shared-mock';
import {
  AuthSession,
  TaskApplicationResponse,
  TaskApplicationStatus,
  UserResponse,
} from '@freelance-platform/shared-types';
import { of } from 'rxjs';
import { setField } from '../../../testing/set-field';
import { ApplicationsPageComponent } from './applications-page.component';

describe('ApplicationsPageComponent testing', () => {
  let fixture: ComponentFixture<ApplicationsPageComponent>;
  let applications: ReturnType<typeof signal<TaskApplicationResponse[]>>;
  let isLoading: ReturnType<typeof signal<boolean>>;
  let isLoaded: ReturnType<typeof signal<boolean>>;
  let error: ReturnType<typeof signal<string | null>>;
  let load: ReturnType<typeof vi.fn>;

  const category = createMockTaskCategoryResponse({
    title: 'Дизайн и творчество',
  });

  const ivan = createMockUserResponse({
    id: 'c8f25b13-a2d4-5e69-b337-2d3e4f5a6b01',
    firstName: 'Иван',
    lastName: 'Смирнов',
  });

  const maria = createMockUserResponse({
    id: 'c8f25b13-a2d4-5e69-b337-2d3e4f5a6b02',
    firstName: 'Мария',
    lastName: 'Волкова',
    avatarUrl: ' https://cdn.example/maria.jpg ',
  });

  const designTask = createMockShortTaskResponse({
    id: '5c8e1a97-0a01-4b62-8d11-7e9f0a1b2c11',
    title: 'Дизайн современного интернет-магазина',
    categoryId: category.id,
    author: ivan,
  });

  const campaignTask = createMockShortTaskResponse({
    id: '5c8e1a97-0a01-4b62-8d11-7e9f0a1b2c12',
    title: 'Кампания в социальных сетях',
    categoryId: category.id,
    author: maria,
  });

  const pendingApplication = createMockTaskApplicationResponse({
    id: 'b4252672-a116-41ee-b78c-d694b236db01',
    taskId: designTask.id,
    status: TaskApplicationStatus.Pending,
    task: designTask,
  });

  const acceptedApplication = createMockTaskApplicationResponse({
    id: 'b4252672-a116-41ee-b78c-d694b236db02',
    taskId: campaignTask.id,
    status: TaskApplicationStatus.Accept,
    task: campaignTask,
  });

  beforeEach(async () => {
    applications = signal<TaskApplicationResponse[]>([]);
    isLoading = signal(false);
    isLoaded = signal(false);
    error = signal<string | null>(null);
    load = vi.fn();

    const authStore = {
      isAuthenticated: signal(true),
      user: signal<AuthSession | null>(mockFreelancerAuthSession),
      profile: signal<UserResponse | null>(null),
      logout: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ApplicationsPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: authStore },
        {
          provide: TaskApplicationStore,
          useValue: { applications, isLoading, isLoaded, error, load },
        },
        {
          provide: TaskApplicationApi,
          useValue: {
            getStats: () => of({ total: 12, pending: 4, accepted: 3 }),
          },
        },
        {
          provide: TaskCategoryApi,
          useValue: { findAll: () => of([category]) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ApplicationsPageComponent);
    fixture.detectChanges();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function showApplications(): void {
    isLoading.set(false);
    isLoaded.set(true);
    applications.set([pendingApplication, acceptedApplication]);
    fixture.detectChanges();
  }

  function clickTab(label: string): void {
    const tab = Array.from(root().querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    ) as HTMLButtonElement;

    tab.click();
    fixture.detectChanges();
  }

  it('should load applications', () => {
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('should render loaded applications and summary', () => {
    showApplications();

    const summary = Array.from(root().querySelectorAll('.applications-summary__value')).map(
      (value) => value.textContent?.trim(),
    );

    expect(root().textContent).toContain('Мои отклики');
    expect(summary).toEqual(['12', '4', '3']);
    expect(root().textContent).toContain(designTask.title);
    expect(root().textContent).toContain('Иван Смирнов');
    expect(root().textContent).toContain(campaignTask.title);
    expect(root().textContent).toContain('Мария Волкова');
    expect(root().textContent).toContain('2 недели');
    expect(root().textContent).toContain(category.title);

    const avatars = Array.from(root().querySelectorAll('.application-item__avatar'));
    const mariaAvatar = avatars[1]?.querySelector('img');

    expect(avatars[0]?.textContent?.trim()).toBe('И');
    expect(avatars[0]?.querySelector('img')).toBeNull();
    expect(mariaAvatar?.getAttribute('src')).toBe('https://cdn.example/maria.jpg');
  });

  it('should show a dash when the application has no timeline', () => {
    applications.set([
      createMockTaskApplicationResponse({
        ...pendingApplication,
        timeline: null,
      }),
    ]);
    isLoaded.set(true);
    fixture.detectChanges();

    const timeline = Array.from(root().querySelectorAll('.application-item__metric')).find((metric) =>
      metric.textContent?.includes('Срок'),
    );

    expect(timeline?.textContent).toContain('—');
  });

  it('should show dashes when the nested task is missing', () => {
    applications.set([
      createMockTaskApplicationResponse({
        ...pendingApplication,
        task: undefined,
      }),
    ]);
    isLoaded.set(true);
    fixture.detectChanges();

    expect(root().textContent).not.toContain(designTask.title);
    expect(root().textContent).not.toContain('Иван Смирнов');
    expect(root().textContent).toContain('—');
  });

  it('should filter applications by status tab', () => {
    showApplications();
    clickTab('Приняты');

    expect(root().textContent).toContain(campaignTask.title);
    expect(root().textContent).not.toContain(designTask.title);
  });

  it('should filter applications by search', () => {
    showApplications();

    setField(fixture, 'input', 'Мария');

    expect(root().textContent).toContain(campaignTask.title);
    expect(root().textContent).not.toContain(designTask.title);
  });

  it('should show an empty filter state', () => {
    showApplications();

    setField(fixture, 'input', 'нет таких откликов');

    expect(root().textContent).toContain('Отклики не найдены');
  });

  it('should show an empty list state', () => {
    isLoaded.set(true);
    fixture.detectChanges();

    expect(root().textContent).toContain('У вас пока нет откликов');
  });

  it('should show the load error', () => {
    error.set('Не удалось загрузить отклики');
    fixture.detectChanges();

    expect(root().textContent).toContain('Не удалось загрузить отклики');
  });

  it('should navigate to tasks from the find button', () => {
    const router = TestBed.inject(Router);
    const navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const button = Array.from(root().querySelectorAll('button')).find((item) =>
      item.textContent?.includes('Найти задачи'),
    ) as HTMLButtonElement;

    button.click();

    expect(navigateByUrl).toHaveBeenCalledWith('/tasks');
  });
});
