import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TaskApi, TaskApplicationApi } from '@freelance-platform/client-api';
import { AuthStore } from '@freelance-platform/client-state';
import {
  createMockShortTaskResponse,
  createMockTaskApplicationResponse,
  createMockTaskListResponse,
  createMockTaskResponse,
  createMockAuthSession,
  createMockUserResponse,
  mockFreelancerUserResponse,
} from '@freelance-platform/shared-mock';
import {
  AuthSession,
  CustomerTaskStats,
  TaskApplicationListResponse,
  TaskApplicationStatsResponse,
  TaskApplicationStatus,
  TaskResponse,
  TaskSort,
  UserResponse,
} from '@freelance-platform/shared-types';
import { of, throwError } from 'rxjs';
import { findButtonByLabel } from '../../../testing/button-by-label';
import { formatTaskDate } from '../../../format';
import { AnalyticsPageComponent } from './analytics-page.component';

describe('AnalyticsPageComponent testing', () => {
  let fixture: ComponentFixture<AnalyticsPageComponent>;
  let authStore: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    user: ReturnType<typeof signal<AuthSession | null>>;
    profile: ReturnType<typeof signal<UserResponse | null>>;
    loadProfile: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let getStats: ReturnType<typeof vi.fn>;
  let findAll: ReturnType<typeof vi.fn>;
  let getCustomerStats: ReturnType<typeof vi.fn>;
  let findMine: ReturnType<typeof vi.fn>;

  const client: UserResponse = createMockUserResponse({
    createdAt: '2026-09-04T10:00:00.000Z',
  });

  const freelancer: UserResponse = createMockUserResponse({
    ...mockFreelancerUserResponse,
    firstName: 'Иван',
    lastName: 'Петров',
    rating: 4.9,
    reviewsCount: 87,
    bio: 'Делаю интерфейсы',
    rate: 2500,
    skills: [
      { id: 'b4252672-a116-41ee-b78c-d694b236db32', name: 'TypeScript' },
      { id: 'c5363783-b227-52ff-c89d-e805c347ec43', name: 'Angular' },
    ],
  });

  const task: TaskResponse = createMockTaskResponse({
    title: 'Современный интернет-магазин',
  });

  const shortTask = createMockShortTaskResponse({
    title: task.title,
  });

  const olderApplication = createMockTaskApplicationResponse({
    id: 'b4252672-a116-41ee-b78c-d694b236db01',
    taskId: task.id,
    createdAt: '2026-05-01T12:00:00.000Z',
    proposedPrice: 1000,
    task: shortTask,
  });

  const newestApplication = createMockTaskApplicationResponse({
    id: 'b4252672-a116-41ee-b78c-d694b236db02',
    taskId: task.id,
    createdAt: '2026-05-28T12:00:00.000Z',
    proposedPrice: 2800,
    task: shortTask,
  });

  const acceptedApplication = createMockTaskApplicationResponse({
    id: 'b4252672-a116-41ee-b78c-d694b236db03',
    taskId: task.id,
    status: TaskApplicationStatus.Accept,
    createdAt: '2026-06-01T12:00:00.000Z',
    message: 'Этот отклик уже принят',
    task: shortTask,
  });

  const stats: TaskApplicationStatsResponse = {
    total: 12,
    pending: 1,
    accepted: 3,
  };

  const customerStats: CustomerTaskStats = {
    open: 2,
    closed: 1,
    draft: 1,
    pendingApplications: 4,
  };

  async function setup(user: UserResponse): Promise<void> {
    const profileSignal = signal<UserResponse | null>(null);
    authStore = {
      isAuthenticated: signal(true),
      user: signal<AuthSession | null>(
        createMockAuthSession({
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName ?? '',
          role: user.role,
          avatarUrl: user.avatarUrl,
        }),
      ),
      profile: profileSignal,
      loadProfile: vi.fn(() => {
        profileSignal.set(user);
        return of(user);
      }),
      logout: vi.fn(),
    };
    getStats = vi.fn(() => of(stats));
    findAll = vi.fn(() =>
      of<TaskApplicationListResponse>({
        items: [olderApplication, newestApplication, acceptedApplication],
      }),
    );
    getCustomerStats = vi.fn(() => of(customerStats));
    findMine = vi.fn(() => of(createMockTaskListResponse({ items: [task], total: 1 })));

    await TestBed.configureTestingModule({
      imports: [AnalyticsPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: authStore },
        {
          provide: TaskApplicationApi,
          useValue: { getStats, findAll },
        },
        { provide: TaskApi, useValue: { getCustomerStats, findMine } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AnalyticsPageComponent);
    fixture.detectChanges();
  }

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  describe('client', () => {
    beforeEach(async () => {
      await setup(client);
    });

    it('should render a personalized greeting and create button', () => {
      expect(authStore.loadProfile).toHaveBeenCalledTimes(1);
      expect(root().textContent).toContain('С возвращением, Иван Петров!');
      expect(root().textContent).toContain('Вот что происходит с вашими задачами');
      expect(root().textContent).toContain('Новая задача');
      expect(root().textContent).not.toContain('Данных нет');
    });

    it('should navigate to task create page from the create button', () => {
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

      findButtonByLabel(root(), 'Новая задача').click();

      expect(navigate).toHaveBeenCalledWith(['/tasks/create']);
    });

    it('should render analytics and tasks sidebar items', () => {
      expect(root().textContent).toContain('Аналитика');
      expect(root().textContent).toContain('Задачи');
    });

    it('should render customer counters, recent tasks and only pending applications', () => {
      const summaryValues = Array.from(
        root().querySelectorAll('.analytics-summary__value'),
        (element) => element.textContent?.trim(),
      );
      const text = root().textContent ?? '';
      const tasksLink = root().querySelector('app-analytics-recent-tasks a[href="/my-tasks"]');
      const pendingViewAll = root().querySelector(
        'app-analytics-pending-applications .analytics-panel__action',
      );

      expect(summaryValues).toEqual(['2', '4', '1', '1']);
      expect(text).toContain('Активные задачи');
      expect(text).toContain('Черновики');
      expect(text).not.toContain('Всего откликов');
      expect(text).not.toContain('Ваш профиль');
      expect(text).not.toContain('Навыки');
      expect(text).toContain('Современный интернет-магазин');
      expect(text).toContain('Опубликовано');
      expect(text).not.toContain('О себе пока ничего не указано');
      expect(root().querySelector('.analytics-panel__bio')).toBeNull();
      expect(root().querySelector('.analytics-panel__avatar')?.textContent?.trim()).toBe('И');
      expect(root().querySelector('.analytics-panel__avatar-image')).toBeNull();
      expect(text).not.toContain('Готов выполнить задачу в указанные сроки и рассказать о подходе');
      expect(text).toContain('2 недели');
      expect(text).toContain('Смотреть детали');
      expect(text).not.toContain('Принять');
      expect(text).not.toContain('Этот отклик уже принят');
      expect(root().querySelector('app-analytics-pending-applications a')).toBeNull();
      expect(tasksLink?.textContent?.trim()).toBe('Смотреть все');
      expect(pendingViewAll?.hasAttribute('disabled')).toBe(true);
      expect(getStats).not.toHaveBeenCalled();
      expect(getCustomerStats).toHaveBeenCalled();
      expect(findMine).toHaveBeenCalledWith({
        page: 1,
        limit: 4,
        sort: TaskSort.Newest,
      });
    });

    it('should open the task card from the details button', () => {
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
      const applications = root().querySelector('app-analytics-pending-applications');

      findButtonByLabel(applications as ParentNode, 'Смотреть детали').click();

      expect(navigate).toHaveBeenCalledWith(['/tasks', task.id]);
    });
  });

  describe('freelancer', () => {
    beforeEach(async () => {
      await setup(freelancer);
    });

    it('should render freelancer counters, profile and the newest response', () => {
      const text = root().textContent ?? '';
      const summaryValues = Array.from(
        root().querySelectorAll('.analytics-summary__value'),
        (element) => element.textContent?.trim(),
      );

      expect(text).toContain('Обзор вашей активности');
      expect(text).toContain('Смотреть задачи');
      expect(summaryValues).toEqual(['0', '1', '0', '0 ₽']);
      expect(text).toContain('Ваш профиль');
      expect(root().querySelector('.analytics-profile__bio')?.textContent?.trim()).toBe(
        'Делаю интерфейсы',
      );
      expect(root().querySelector('.analytics-profile__avatar')?.textContent).toContain('И');
      expect(root().querySelector('.analytics-profile__avatar-image')).toBeNull();
      expect(root().querySelector('.analytics-profile__rate')?.textContent?.trim()).toBe(
        `${new Intl.NumberFormat('ru-RU').format(2500)} ₽/час`,
      );
      expect(
        Array.from(
          root().querySelectorAll('.analytics-profile__skill'),
          (element) => element.textContent?.trim(),
        ),
      ).toEqual(['TypeScript', 'Angular']);
      expect(text).toContain('4.9');
      expect(text).toContain('(87)');
      expect(text).toContain('Современный интернет-магазин');
      expect(text).toContain(`Отправлен ${formatTaskDate(newestApplication.createdAt)}`);
      expect(text).toContain('На рассмотрении');
      expect(root().querySelector('.analytics-panel__item-title')?.textContent).toContain(
        'Современный интернет-магазин',
      );
      const viewAll = root().querySelector('app-analytics-active-orders button');

      expect(viewAll?.textContent?.trim()).toBe('Смотреть все');
      expect(viewAll?.hasAttribute('disabled')).toBe(true);
      expect(getCustomerStats).not.toHaveBeenCalled();
      expect(findMine).not.toHaveBeenCalled();
    });

    it('should show the empty skill label when the profile has no skills', () => {
      authStore.profile.set({ ...freelancer, skills: [] });
      fixture.detectChanges();

      expect(root().textContent).toContain('Навыки не указаны');
      expect(root().textContent).not.toContain('TypeScript');
    });

    it('should keep the profile card when only the session user changes', () => {
      authStore.user.set(
        createMockAuthSession({
          id: freelancer.id,
          firstName: 'Сессия',
          lastName: freelancer.lastName ?? '',
          role: freelancer.role,
          avatarUrl: freelancer.avatarUrl,
        }),
      );
      fixture.detectChanges();

      expect(root().querySelector('.analytics-profile__name')?.textContent?.trim()).toBe(
        'Иван Петров',
      );
      expect(root().textContent).toContain('С возвращением, Иван Петров!');
      expect(root().textContent).toContain('Делаю интерфейсы');
      expect(root().textContent).toContain('TypeScript');
      expect(root().textContent).toContain('4.9');
      expect(root().textContent).not.toContain('Сессия');
    });

    it('should navigate to the task list from the header button', () => {
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

      findButtonByLabel(root(), 'Смотреть задачи').click();

      expect(navigate).toHaveBeenCalledWith(['/tasks']);
    });

    it('should show an error when stats request fails', () => {
      getStats.mockReturnValue(throwError(() => new Error('fail')));

      fixture.destroy();
      fixture = TestBed.createComponent(AnalyticsPageComponent);
      fixture.detectChanges();

      expect(root().textContent).toContain('Не удалось загрузить аналитику');
      expect(root().querySelector('app-analytics-summary')).toBeNull();
    });
  });
});
