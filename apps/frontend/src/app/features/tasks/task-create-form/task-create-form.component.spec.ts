import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { TaskCategoryApi } from '@freelance-platform/client-api';
import { TaskStore } from '@freelance-platform/client-state';
import {
  createMockTaskCategoryResponse,
  createMockTaskResponse,
} from '@freelance-platform/shared-mock';
import {
  CreateTaskRequest,
  TaskExecutionType,
  TaskResponse,
  TaskStatus,
} from '@freelance-platform/shared-types';
import { findButtonByLabel } from '../../../testing/button-by-label';
import { setField } from '../../../testing/set-field';
import { setSelect } from '../../../testing/set-select';
import { TaskCreateFormComponent } from './task-create-form.component';

describe('TaskCreateFormComponent testing', () => {
  let fixture: ComponentFixture<TaskCreateFormComponent>;
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;

  const category = createMockTaskCategoryResponse();

  const task: TaskResponse = createMockTaskResponse({
    budgetMin: 10000,
    budgetMax: 20000,
    categoryId: category.id,
  });

  beforeEach(async () => {
    create = vi.fn().mockReturnValue(of(task));
    update = vi.fn().mockReturnValue(of(task));

    await TestBed.configureTestingModule({
      imports: [TaskCreateFormComponent],
      providers: [
        provideRouter([]),
        { provide: TaskCategoryApi, useValue: { findAll: () => of([category]) } },
        { provide: TaskStore, useValue: { create, update } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskCreateFormComponent);
    fixture.detectChanges();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function inputValue(selector: string): string {
    return (root().querySelector(selector) as HTMLInputElement | HTMLSelectElement).value;
  }

  function fillValidForm(): CreateTaskRequest {
    const body: CreateTaskRequest = {
      title: 'Разработка адаптивного лендинга',
      description: 'Подробное описание проекта '.repeat(5),
      categoryId: category.id,
      budgetMin: 10000,
      budgetMax: 20000,
      deadline: '2026-09-15',
      executionType: TaskExecutionType.Remote,
      status: TaskStatus.Draft,
    };

    setField(fixture, '#task-create-title', body.title);
    setField(fixture, '#task-create-description', body.description);
    setSelect(fixture, '#task-create-category', body.categoryId);
    setField(fixture, '#task-create-budget-min', String(body.budgetMin));
    setField(fixture, '#task-create-budget-max', String(body.budgetMax));
    setField(fixture, '#task-create-deadline', body.deadline);
    setSelect(fixture, '#task-create-execution-type', body.executionType);
    setSelect(fixture, '#task-create-status', body.status);
    fixture.detectChanges();

    return body;
  }

  function submit(): void {
    findButtonByLabel(root(), 'Создать задачу').click();
    fixture.detectChanges();
  }

  it('should render form controls and loaded categories', () => {
    expect(root().textContent).toContain('Название задачи');
    expect(root().textContent).toContain('Категория');
    expect(root().textContent).toContain(category.title);
    expect(root().textContent).toContain('Срок исполнения до');
  });

  it('should emit cancel when the cancel button is clicked', () => {
    const cancel = vi.spyOn(fixture.componentInstance.cancel, 'emit');

    findButtonByLabel(root(), 'Отмена').click();

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('should show validation messages and skip submit when form is invalid', () => {
    submit();

    expect(create).not.toHaveBeenCalled();
    expect(root().textContent).toContain('Проверьте поля формы');
    expect(root().textContent).toContain('Выберите категорию');
  });

  it('should validate the budget range', () => {
    fillValidForm();
    setField(fixture, '#task-create-budget-min', '20000');
    setField(fixture, '#task-create-budget-max', '10000');

    submit();

    expect(create).not.toHaveBeenCalled();
    expect(root().textContent).toContain(
      'Минимальный бюджет должен быть меньше максимального',
    );
  });

  it('should create a task and navigate to tasks', () => {
    const body = fillValidForm();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    submit();

    expect(create).toHaveBeenCalledWith(body);
    expect(navigate).toHaveBeenCalledWith(['/tasks']);
  });

  it('should disable submit while creation is in progress', () => {
    const request = new Subject<TaskResponse>();
    const router = TestBed.inject(Router);
    create.mockReturnValue(request.asObservable());
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fillValidForm();
    submit();

    const submitButton = findButtonByLabel(root(), 'Создание...');

    expect(submitButton.disabled).toBe(true);

    request.next(task);
    request.complete();
  });

  it('should show a server validation error on a matching field', () => {
    create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { message: 'Категория с "missing" не найдена' },
          }),
      ),
    );

    fillValidForm();
    submit();

    expect(root().textContent).toContain('Категория с "missing" не найдена');
  });

  it('should save a draft with every field and return to the task card', () => {
    const draft = createMockTaskResponse({
      status: TaskStatus.Draft,
      categoryId: category.id,
      title: 'Черновик лендинга',
      description: 'Подробное описание проекта '.repeat(5),
      budgetMin: 10000,
      budgetMax: 20000,
      deadline: '2026-09-15T00:00:00.000Z',
      executionType: TaskExecutionType.CustomerPlace,
    });
    const queryParams = {
      from: 'my-tasks',
      status: TaskStatus.Draft,
      page: '2',
    };
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentRef.setInput('task', draft);
    fixture.componentRef.setInput('queryParams', queryParams);
    fixture.detectChanges();

    expect(inputValue('#task-create-title')).toBe(draft.title);
    expect(inputValue('#task-create-description')).toBe(draft.description);
    expect(inputValue('#task-create-category')).toBe(draft.categoryId);
    expect(inputValue('#task-create-budget-min')).toBe(String(draft.budgetMin));
    expect(inputValue('#task-create-budget-max')).toBe(String(draft.budgetMax));
    expect(inputValue('#task-create-deadline')).toBe('2026-09-15');
    expect(inputValue('#task-create-execution-type')).toBe(draft.executionType);
    expect(inputValue('#task-create-status')).toBe(TaskStatus.Draft);

    setSelect(fixture, '#task-create-status', TaskStatus.Open);
    findButtonByLabel(root(), 'Сохранить').click();
    fixture.detectChanges();

    expect(create).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(draft.id, {
      title: draft.title,
      description: draft.description,
      categoryId: draft.categoryId,
      budgetMin: draft.budgetMin,
      budgetMax: draft.budgetMax,
      deadline: '2026-09-15',
      executionType: draft.executionType,
      status: TaskStatus.Open,
    });
    expect(navigate).toHaveBeenCalledWith(['/tasks', draft.id], { queryParams });
  });

  it('should keep the edit form open when saving fails', () => {
    const draft = createMockTaskResponse({
      status: TaskStatus.Draft,
      categoryId: category.id,
      title: 'Черновик лендинга',
      description: 'Подробное описание проекта '.repeat(5),
      deadline: '2026-09-15',
    });
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    update.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'Сервер отклонил сохранение' },
          }),
      ),
    );
    fixture.componentRef.setInput('task', draft);
    fixture.detectChanges();

    findButtonByLabel(root(), 'Сохранить').click();
    fixture.detectChanges();

    expect(root().textContent).toContain('Сервер отклонил сохранение');
    expect(navigate).not.toHaveBeenCalled();
    expect(root().querySelector('#task-create-title')).not.toBeNull();
  });

});
