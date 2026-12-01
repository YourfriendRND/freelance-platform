import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { TaskSort, TaskStatus, TaskViewData } from '@freelance-platform/shared-types';
import { formatTaskBudget, formatTaskDate } from '../../../format';
import {
  mockAuthorUserResponse,
  mockTaskViewData,
} from '@freelance-platform/shared-mock';
import { of } from 'rxjs';
import { TasksListOrigin, TasksListOriginValue } from '../tasks-filters/tasks-list-params';
import { TaskItemComponent } from './task-item.component';

describe('TaskItemComponent testing', () => {
  let fixture: ComponentFixture<TaskItemComponent>;

  const task: TaskViewData = mockTaskViewData;

  const author = mockAuthorUserResponse;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskItemComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskItemComponent);
  });

  function render(
    data: TaskViewData,
    origin: TasksListOriginValue = TasksListOrigin.Tasks,
  ): HTMLElement {
    fixture.componentRef.setInput('task', data);
    fixture.componentRef.setInput('listOrigin', origin);
    fixture.detectChanges();

    return fixture.nativeElement as HTMLElement;
  }

  it('should render task fields from the card model', () => {
    const root = render(task);

    expect(root.querySelector('.task-item__title')?.textContent).toContain(
      task.title,
    );
    expect(root.querySelector('.task-item__description')?.textContent).toContain(
      task.description,
    );
    expect(root.querySelector('.task-item__status')?.textContent).toContain(
      'Открыта',
    );
    expect(root.querySelector('.task-item__status')?.getAttribute('data-status')).toBe(
      TaskStatus.Open,
    );
    expect(root.querySelector('.task-item__budget')?.textContent).toContain(
      formatTaskBudget(task.budgetMin, task.budgetMax),
    );
    expect(root.querySelector('.task-item__tag')?.textContent).toContain(
      task.categoryTitle,
    );
    expect(root.textContent).toContain('Удалённо');
    expect(root.textContent).toContain(
      `Опубликовано ${formatTaskDate(task.createdAt)}`,
    );
    expect(root.textContent).toContain('0 откликов');
    expect(root.textContent).toContain('0 просмотров');
  });

  it('should link the card to the task details page', () => {
    const root = render(task);
    const link = root.querySelector('a.task-item');

    expect(link?.getAttribute('href')).toBe(`/tasks/${task.id}?from=${TasksListOrigin.Tasks}`);
  });

  it('should hide the author block when author is missing', () => {
    const root = render(task);

    expect(root.querySelector('.task-item__author')).toBeNull();
  });

  it('should render author name and role when author is present', () => {
    const root = render({ ...task, author });

    expect(root.querySelector('.task-item__author-name')?.textContent).toContain(
      'Иван Петров',
    );
    expect(root.querySelector('.task-item__author-role')?.textContent).toContain(
      'Заказчик',
    );
    expect(root.querySelector('.task-item__avatar')?.textContent).toContain('И');
    expect(root.querySelector('.task-item__avatar-image')).toBeNull();
  });

  it('should render the author photo when avatarUrl is set', () => {
    const root = render({
      ...task,
      author: {
        ...author,
        avatarUrl: ' https://cdn.example/avatar.jpg ',
      },
    });
    const image = root.querySelector('.task-item__avatar-image') as HTMLImageElement | null;

    expect(image?.getAttribute('src')).toBe('https://cdn.example/avatar.jpg');
    expect(image?.closest('.task-item__avatar')?.textContent?.trim()).toBe('');
  });
});

describe('TaskItemComponent details query testing', () => {
  const task: TaskViewData = mockTaskViewData;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskItemComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: of(
              convertToParamMap({
                status: TaskStatus.Draft,
                sort: TaskSort.Oldest,
                page: '2',
                extra: '1',
              }),
            ),
          },
        },
      ],
    }).compileComponents();
  });

  it('should keep my tasks filters in the details link and drop unknown keys', () => {
    const fixture = TestBed.createComponent(TaskItemComponent);
    fixture.componentRef.setInput('task', task);
    fixture.componentRef.setInput('listOrigin', TasksListOrigin.MyTasks);
    fixture.detectChanges();

    const link = (fixture.nativeElement as HTMLElement).querySelector('a.task-item');

    expect(link?.getAttribute('href')).toBe(
      `/tasks/${task.id}?from=${TasksListOrigin.MyTasks}&status=${TaskStatus.Draft}&sort=${TaskSort.Oldest}&page=2`,
    );
  });
});
