import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { TaskApplicationApi } from '@freelance-platform/client-api';
import { AuthStore, TaskApplicationStore, TaskStore } from '@freelance-platform/client-state';
import {
  createMockTaskApplicationResponse,
  createMockTaskCategoryResponse,
  createMockTaskResponse,
  mockClientAuthSession,
  mockFreelancerAuthSession,
  mockFreelancerUserResponse,
} from '@freelance-platform/shared-mock';
import {
  AuthSession,
  TaskApplicationResponse,
  TaskApplicationStatus,
  TaskCategoryResponse,
  TaskResponse,
  TaskSort,
  TaskStatus,
  UserResponse,
} from '@freelance-platform/shared-types';
import {
  TasksDetailsQueryParam,
  TasksListOrigin,
  TasksListQueryParam,
} from '../tasks-filters/tasks-list-params';
import { TaskDetailsPageComponent } from './task-details-page.component';

describe('TaskDetailsPageComponent testing', () => {
  let fixture: ComponentFixture<TaskDetailsPageComponent>;
  let authStore: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    user: ReturnType<typeof signal<AuthSession | null>>;
    profile: ReturnType<typeof signal<UserResponse | null>>;
    logout: ReturnType<typeof vi.fn>;
  };
  let selectedTask: ReturnType<typeof signal<TaskResponse | null>>;
  let categories: ReturnType<typeof signal<TaskCategoryResponse[]>>;
  let isSelectedLoading: ReturnType<typeof signal<boolean>>;
  let selectedError: ReturnType<typeof signal<string | null>>;
  let loadById: ReturnType<typeof vi.fn>;
  let clearSelected: ReturnType<typeof vi.fn>;
  let findAll: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let updateTask: ReturnType<typeof vi.fn>;
  let queryParamMap: BehaviorSubject<ParamMap>;

  const category: TaskCategoryResponse = createMockTaskCategoryResponse();

  const task: TaskResponse = createMockTaskResponse({
    categoryId: category.id,
    applicationsCount: 3,
    viewsCount: 8,
  });

  const user: AuthSession = mockClientAuthSession;

  beforeEach(async () => {
    authStore = {
      isAuthenticated: signal(false),
      user: signal<AuthSession | null>(null),
      profile: signal<UserResponse | null>(null),
      logout: vi.fn(() => of(undefined)),
    };
    selectedTask = signal<TaskResponse | null>(null);
    categories = signal<TaskCategoryResponse[]>([]);
    isSelectedLoading = signal(false);
    selectedError = signal<string | null>(null);
    loadById = vi.fn();
    clearSelected = vi.fn();
    findAll = vi.fn().mockReturnValue(of({ items: [] }));
    update = vi.fn();
    updateTask = vi.fn().mockReturnValue(of(task));
    queryParamMap = new BehaviorSubject(convertToParamMap({}));

    const taskStore = {
      selectedTask,
      categories,
      isSelectedLoading,
      selectedError,
      categoryTitleById: () =>
        new Map(categories().map(({ id, title }) => [id, title])),
      loadById,
      clearSelected,
      update: updateTask,
    };

    await TestBed.configureTestingModule({
      imports: [TaskDetailsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: task.id })),
            queryParamMap,
          },
        },
        { provide: AuthStore, useValue: authStore },
        { provide: TaskStore, useValue: taskStore },
        { provide: TaskApplicationApi, useValue: { findAll, update } },
        {
          provide: TaskApplicationStore,
          useValue: {
            load: vi.fn(),
            create: vi.fn(),
            hasApplied: () => false,
            clearSubmitError: vi.fn(),
            isSubmitting: signal(false),
            submitError: signal<string | null>(null),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskDetailsPageComponent);
    fixture.detectChanges();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function buttonsByText(labels: readonly string[]): HTMLButtonElement[] {
    return Array.from(root().querySelectorAll('button')).filter((button) =>
      labels.some((label) => button.textContent?.includes(label)),
    );
  }

  function backLink(): HTMLAnchorElement | null {
    return root().querySelector('a.task-details-page__back');
  }

  function activeSidebarLabel(): string {
    return root().querySelector('.ui-dashboard-sidebar__item--active')?.textContent?.trim() ?? '';
  }

  it('should return to the public list and highlight tasks without a list origin', () => {
    expect(backLink()?.textContent).toContain('Назад к задачам');
    expect(backLink()?.getAttribute('href')).toBe('/tasks');
    expect(activeSidebarLabel()).toContain('Задачи');
  });

  it('should return to my tasks with filters, sort and page', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    queryParamMap.next(
      convertToParamMap({
        [TasksDetailsQueryParam.From]: TasksListOrigin.MyTasks,
        [TasksListQueryParam.Status]: TaskStatus.Draft,
        [TasksListQueryParam.Sort]: TaskSort.Oldest,
        [TasksListQueryParam.Page]: '2',
        extra: '1',
      }),
    );
    fixture.detectChanges();

    expect(backLink()?.getAttribute('href')).toBe(
      `/my-tasks?status=${TaskStatus.Draft}&sort=${TaskSort.Oldest}&page=2`,
    );
    expect(activeSidebarLabel()).toContain('Мои задачи');
  });

  it('should load the task by route id', () => {
    expect(loadById).toHaveBeenCalledWith(task.id);
  });

  it('should render the loading state', () => {
    isSelectedLoading.set(true);
    fixture.detectChanges();

    expect(root().textContent).toContain('Загрузка');
    expect(root().querySelector('app-task-details')).toBeNull();
  });

  it('should render the API error message', () => {
    selectedError.set('Задача не найдена');
    fixture.detectChanges();

    expect(root().textContent).toContain('Задача не найдена');
    expect(root().querySelector('app-task-details')).toBeNull();
  });

  it('should render task details with counts and the client block', () => {
    categories.set([category]);
    selectedTask.set(task);
    fixture.detectChanges();

    expect(root().textContent).toContain(task.title);
    expect(root().textContent).toContain('Программирование и IT');
    expect(root().textContent).toContain('Описание');
    expect(root().textContent).toContain('3 откликов');
    expect(root().textContent).toContain('8 просмотров');
    expect(root().textContent).toContain('Иван Петров');
    expect(root().querySelector('app-task-details-client')).not.toBeNull();
    expect(root().textContent).toContain('Откликнуться на заявку');
    expect(root().querySelector('app-task-details-responses')).toBeNull();
  });

  it('should show the applied state from the task', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(mockFreelancerAuthSession);
    selectedTask.set(createMockTaskResponse({ hasApplied: true, categoryId: category.id }));
    fixture.detectChanges();

    expect(root().textContent).toContain('Отклик отправлен');
    expect(root().textContent).not.toContain('Откликнуться на заявку');
    expect(root().querySelector('app-task-details-responses')).toBeNull();
    expect(findAll).not.toHaveBeenCalled();
  });

  it('should hide the apply button for a client', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    categories.set([category]);
    selectedTask.set(task);
    fixture.detectChanges();

    expect(root().textContent).not.toContain('Откликнуться на заявку');
    expect(root().textContent).toContain('Снять с публикации');
    expect(root().textContent).toContain('Отклики (3)');
    expect(root().querySelector('app-task-details-responses')).not.toBeNull();
    expect(findAll).toHaveBeenCalledWith(task.id);
  });

  it('should open edit for the owner of a draft and keep the list query', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    queryParamMap.next(
      convertToParamMap({
        [TasksDetailsQueryParam.From]: TasksListOrigin.MyTasks,
        [TasksListQueryParam.Status]: TaskStatus.Draft,
        [TasksListQueryParam.Sort]: TaskSort.Oldest,
        [TasksListQueryParam.Page]: '2',
        extra: '1',
      }),
    );
    selectedTask.set(
      createMockTaskResponse({
        status: TaskStatus.Draft,
        categoryId: category.id,
      }),
    );
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const ownerButtons = buttonsByText(['Редактировать', 'Снять с публикации', 'Опубликовать заново']);

    expect(ownerButtons).toHaveLength(1);
    expect(ownerButtons[0].textContent).toContain('Редактировать');

    ownerButtons[0].click();

    expect(navigate).toHaveBeenCalledWith(['/tasks', task.id, 'edit'], {
      queryParams: {
        [TasksDetailsQueryParam.From]: TasksListOrigin.MyTasks,
        [TasksListQueryParam.Status]: TaskStatus.Draft,
        [TasksListQueryParam.Sort]: TaskSort.Oldest,
        [TasksListQueryParam.Page]: '2',
      },
    });
  });

  it('should unpublish only after confirmation', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    selectedTask.set(task);
    fixture.detectChanges();

    const [unpublishButton] = buttonsByText(['Снять с публикации']);

    unpublishButton.click();
    fixture.detectChanges();

    const dialog = root().querySelector('[role="dialog"]');

    expect(dialog?.textContent).toContain(
      'Задача станет черновиком, все отклики будут отклонены',
    );
    expect(updateTask).not.toHaveBeenCalled();

    const cancelButton = Array.from(dialog?.querySelectorAll('button') ?? []).find((button) =>
      button.textContent?.includes('Отмена'),
    ) as HTMLButtonElement;

    cancelButton.click();
    fixture.detectChanges();

    expect(root().querySelector('[role="dialog"]')).toBeNull();
    expect(updateTask).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();

    buttonsByText(['Снять с публикации'])[0].click();
    fixture.detectChanges();

    const confirmButton = Array.from(
      root().querySelector('[role="dialog"]')?.querySelectorAll('button') ?? [],
    ).find((button) => button.textContent?.trim() === 'Снять с публикации') as HTMLButtonElement;

    confirmButton.click();
    fixture.detectChanges();

    expect(updateTask).toHaveBeenCalledTimes(1);
    expect(updateTask).toHaveBeenCalledWith(task.id, { status: TaskStatus.Draft });
    expect(update).not.toHaveBeenCalled();
  });

  it('should republish a closed task without a dialog and show an error', () => {
    const pending = new Subject<TaskResponse>();
    const closedTask = createMockTaskResponse({
      status: TaskStatus.Closed,
      categoryId: category.id,
    });

    updateTask.mockReturnValue(pending.asObservable());
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    selectedTask.set(closedTask);
    fixture.detectChanges();

    const [republishButton] = buttonsByText(['Опубликовать заново']);

    expect(root().querySelector('[role="dialog"]')).toBeNull();

    republishButton.click();
    fixture.detectChanges();

    expect(root().querySelector('[role="dialog"]')).toBeNull();
    expect(updateTask).toHaveBeenCalledWith(closedTask.id, { status: TaskStatus.Open });
    expect(republishButton.disabled).toBe(true);
    expect(update).not.toHaveBeenCalled();

    pending.error(
      new HttpErrorResponse({
        status: 403,
        error: { message: 'Закрытую задачу нельзя изменить' },
      }),
    );
    fixture.detectChanges();

    expect(republishButton.disabled).toBe(false);
    expect(root().textContent).toContain('Закрытую задачу нельзя изменить');
  });

  it('should keep the apply button for a freelancer and hide owner actions', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(mockFreelancerAuthSession);
    categories.set([category]);
    selectedTask.set(task);
    fixture.detectChanges();

    expect(root().textContent).toContain('Откликнуться на заявку');
    expect(buttonsByText(['Редактировать', 'Снять с публикации', 'Опубликовать заново'])).toHaveLength(0);
  });

  it('should hide owner actions for a guest', () => {
    categories.set([category]);
    selectedTask.set(task);
    fixture.detectChanges();

    expect(root().textContent).toContain('Откликнуться на заявку');
    expect(buttonsByText(['Редактировать', 'Снять с публикации', 'Опубликовать заново'])).toHaveLength(0);
  });

  it('should keep the owner view when the loaded profile has another role', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    authStore.profile.set(mockFreelancerUserResponse);
    categories.set([category]);
    selectedTask.set(task);
    fixture.detectChanges();

    expect(root().textContent).not.toContain('Откликнуться на заявку');
    expect(root().textContent).toContain('Отклики (3)');
    expect(findAll).toHaveBeenCalledWith(task.id);
  });

  it('should show applications loaded for the owned task', () => {
    const application = createMockTaskApplicationResponse({
      taskId: task.id,
      message: 'Готова взяться за задачу',
    });

    findAll.mockReturnValue(of({ items: [application] }));
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    selectedTask.set(task);
    fixture.detectChanges();
    fixture.detectChanges();

    const text = (root().textContent ?? '').replace(/\s/g, ' ');

    expect(text).toContain('Готова взяться за задачу');
    expect(text).toContain('2 500 ₽');
    expect(text).toContain('2 недели');
    expect(text).toContain('Принять');
    expect(text).toContain('Отклонить');
  });

  it('should accept an application and show a patch error on the card', () => {
    const application: TaskApplicationResponse = createMockTaskApplicationResponse({
      taskId: task.id,
    });
    const pending = new Subject<TaskApplicationResponse>();

    findAll.mockReturnValue(of({ items: [application] }));
    update.mockReturnValue(pending);
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    selectedTask.set(task);
    fixture.detectChanges();
    fixture.detectChanges();

    const acceptButton = Array.from(root().querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Принять'),
    ) as HTMLButtonElement;

    acceptButton.click();
    fixture.detectChanges();

    expect(update).toHaveBeenCalledWith(application.id, {
      status: TaskApplicationStatus.Accept,
    });
    expect(acceptButton.disabled).toBe(true);

    pending.error(
      new HttpErrorResponse({
        status: 400,
        error: { message: 'Уже решено' },
      }),
    );
    fixture.detectChanges();

    expect(root().textContent).toContain('Уже решено');
  });

  it('should decline an application', () => {
    const application = createMockTaskApplicationResponse({ taskId: task.id });

    findAll.mockReturnValue(of({ items: [application] }));
    update.mockReturnValue(
      of({ ...application, status: TaskApplicationStatus.Decline }),
    );
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    selectedTask.set(task);
    fixture.detectChanges();
    fixture.detectChanges();

    const declineButton = Array.from(root().querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Отклонить'),
    ) as HTMLButtonElement;

    declineButton.click();
    fixture.detectChanges();

    expect(update).toHaveBeenCalledWith(application.id, {
      status: TaskApplicationStatus.Decline,
    });
    expect(root().textContent).toContain('Отклонён');
    expect(root().textContent).not.toContain('Принять');
    expect(root().textContent).not.toContain('Отклонить');
    expect(root().querySelector('.task-response__status')?.getAttribute('data-status')).toBe(
      'decline',
    );
    expect(root().querySelector('button[disabled]')?.textContent).toContain('Написать');
  });

  it('should accept an application and show the accepted status', () => {
    const application = createMockTaskApplicationResponse({ taskId: task.id });

    findAll.mockReturnValue(of({ items: [application] }));
    update.mockReturnValue(of({ ...application, status: TaskApplicationStatus.Accept }));
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    selectedTask.set(task);
    fixture.detectChanges();
    fixture.detectChanges();

    const acceptButton = Array.from(root().querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Принять'),
    ) as HTMLButtonElement;

    acceptButton.click();
    fixture.detectChanges();

    expect(update).toHaveBeenCalledWith(application.id, {
      status: TaskApplicationStatus.Accept,
    });
    expect(root().textContent).toContain('Принят');
    expect(root().textContent).not.toContain('Отклонить');
    expect(root().querySelector('.task-response__status')?.getAttribute('data-status')).toBe(
      'accept',
    );
    expect(root().querySelector('button[disabled]')?.textContent).toContain('Написать');
  });

  it('should open the apply form for a freelancer', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(mockFreelancerAuthSession);
    categories.set([category]);
    selectedTask.set(task);
    fixture.detectChanges();

    const applyButton = Array.from(root().querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Откликнуться на заявку'),
    ) as HTMLButtonElement;

    applyButton.click();
    fixture.detectChanges();

    expect(root().textContent).toContain('Откликнуться на эту задачу');
    expect(root().querySelector('app-task-details-apply-form')).not.toBeNull();
  });

  it('should fall back to a default category title', () => {
    selectedTask.set({ ...task, categoryId: 'missing-id' });
    fixture.detectChanges();

    expect(root().textContent).toContain('Без категории');
  });

  it('should navigate to welcome on logout', () => {
    authStore.isAuthenticated.set(true);
    authStore.user.set(user);
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const logoutButton = root().querySelector('.ui-header__logout') as HTMLButtonElement;
    logoutButton.click();

    expect(authStore.logout).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/welcome']);
  });

  it('should clear the selected task on destroy', () => {
    fixture.destroy();

    expect(clearSelected).toHaveBeenCalledTimes(1);
  });
});
