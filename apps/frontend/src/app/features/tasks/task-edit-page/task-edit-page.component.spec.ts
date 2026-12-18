import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { TaskCategoryApi } from '@freelance-platform/client-api';
import { AuthStore, TaskStore } from '@freelance-platform/client-state';
import {
  createMockTaskCategoryResponse,
  createMockTaskResponse,
  mockClientAuthSession,
  mockFreelancerAuthSession,
} from '@freelance-platform/shared-mock';
import {
  AuthSession,
  TaskCategoryResponse,
  TaskResponse,
  TaskSort,
  TaskStatus,
  UserResponse,
} from '@freelance-platform/shared-types';
import { findButtonByLabel } from '../../../testing/button-by-label';
import {
  TasksDetailsQueryParam,
  TasksListOrigin,
  TasksListQueryParam,
} from '../tasks-filters/tasks-list-params';
import { TaskEditPageComponent } from './task-edit-page.component';

describe('TaskEditPageComponent testing', () => {
  let fixture: ComponentFixture<TaskEditPageComponent>;
  let authStore: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    user: ReturnType<typeof signal<AuthSession | null>>;
    profile: ReturnType<typeof signal<UserResponse | null>>;
    logout: ReturnType<typeof vi.fn>;
  };
  let selectedTask: ReturnType<typeof signal<TaskResponse | null>>;
  let isSelectedLoading: ReturnType<typeof signal<boolean>>;
  let selectedError: ReturnType<typeof signal<string | null>>;
  let loadById: ReturnType<typeof vi.fn>;
  let clearSelected: ReturnType<typeof vi.fn>;
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let queryParamMap: BehaviorSubject<ParamMap>;
  let paramMap: BehaviorSubject<ParamMap>;

  const category: TaskCategoryResponse = createMockTaskCategoryResponse();
  const user: AuthSession = mockClientAuthSession;
  const draft: TaskResponse = createMockTaskResponse({
    status: TaskStatus.Draft,
    categoryId: category.id,
    title: 'Черновик лендинга',
    description: 'Подробное описание проекта '.repeat(5),
    deadline: '2026-09-15T00:00:00.000Z',
  });
  const cardQueryParams = {
    [TasksDetailsQueryParam.From]: TasksListOrigin.MyTasks,
    [TasksListQueryParam.Status]: TaskStatus.Draft,
    [TasksListQueryParam.Sort]: TaskSort.Oldest,
    [TasksListQueryParam.Page]: '2',
  };

  beforeEach(async () => {
    authStore = {
      isAuthenticated: signal(true),
      user: signal<AuthSession | null>(user),
      profile: signal<UserResponse | null>(null),
      logout: vi.fn(),
    };
    selectedTask = signal<TaskResponse | null>(null);
    isSelectedLoading = signal(false);
    selectedError = signal<string | null>(null);
    loadById = vi.fn();
    clearSelected = vi.fn();
    create = vi.fn();
    update = vi.fn();
    queryParamMap = new BehaviorSubject(
      convertToParamMap({
        ...cardQueryParams,
        extra: '1',
      }),
    );
    paramMap = new BehaviorSubject(convertToParamMap({ id: draft.id }));

    await TestBed.configureTestingModule({
      imports: [TaskEditPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap,
            queryParamMap,
          },
        },
        { provide: AuthStore, useValue: authStore },
        {
          provide: TaskStore,
          useValue: {
            selectedTask,
            isSelectedLoading,
            selectedError,
            loadById,
            clearSelected,
            create,
            update,
          },
        },
        { provide: TaskCategoryApi, useValue: { findAll: () => of([category]) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskEditPageComponent);
    fixture.detectChanges();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function showDraft(): void {
    isSelectedLoading.set(false);
    selectedError.set(null);
    selectedTask.set(draft);
    fixture.detectChanges();
  }

  it('should load the task by route id', () => {
    expect(loadById).toHaveBeenCalledWith(draft.id);
  });

  it('should render the loading state', () => {
    isSelectedLoading.set(true);
    fixture.detectChanges();

    expect(root().textContent).toContain('Загрузка');
    expect(root().querySelector('app-task-create-form')).toBeNull();
  });

  it('should render the API error message', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    selectedError.set('Задача не найдена');
    fixture.detectChanges();

    expect(root().textContent).toContain('Задача не найдена');
    expect(root().querySelector('app-task-create-form')).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should fill the draft form and keep the list query on the back link', () => {
    showDraft();

    const backLink = root().querySelector('a.task-edit-page__back');
    const href = backLink?.getAttribute('href') ?? '';
    const title = root().querySelector('#task-create-title') as HTMLInputElement;
    const deadline = root().querySelector('#task-create-deadline') as HTMLInputElement;

    expect(root().textContent).toContain('Редактирование задачи');
    expect(root().textContent).toContain('Мои задачи');
    expect(title.value).toBe(draft.title);
    expect(deadline.value).toBe('2026-09-15');
    expect(href.startsWith(`/tasks/${draft.id}?`)).toBe(true);
    expect(href).toContain(`from=${TasksListOrigin.MyTasks}`);
    expect(href).toContain(`status=${TaskStatus.Draft}`);
    expect(href).toContain(`sort=${TaskSort.Oldest}`);
    expect(href).toContain('page=2');
    expect(href).not.toContain('extra');
  });

  it('should return to the task card when the form is cancelled', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    showDraft();
    findButtonByLabel(root(), 'Отмена').click();

    expect(navigate).toHaveBeenCalledWith(['/tasks', draft.id], {
      queryParams: cardQueryParams,
    });
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it('should redirect a non-owner to the task card', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    authStore.user.set(mockFreelancerAuthSession);
    selectedTask.set(draft);
    fixture.detectChanges();

    expect(root().querySelector('app-task-create-form')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/tasks', draft.id], {
      queryParams: cardQueryParams,
    });
  });

  it('should redirect an open task to the card', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const openTask = createMockTaskResponse({ status: TaskStatus.Open, categoryId: category.id });

    selectedTask.set(openTask);
    fixture.detectChanges();

    expect(root().querySelector('app-task-create-form')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/tasks', openTask.id], {
      queryParams: cardQueryParams,
    });
  });

  it('should clear the selected task on destroy', () => {
    fixture.destroy();

    expect(clearSelected).toHaveBeenCalledTimes(1);
  });
});
