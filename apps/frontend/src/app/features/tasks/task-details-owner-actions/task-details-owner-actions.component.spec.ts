import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { TaskStore } from '@freelance-platform/client-state';
import { createMockTaskResponse, MOCK_TASK_ID } from '@freelance-platform/shared-mock';
import { TaskResponse, TaskStatus } from '@freelance-platform/shared-types';
import { TaskDetailsOwnerActionsComponent } from './task-details-owner-actions.component';

describe('TaskDetailsOwnerActionsComponent testing', () => {
  let fixture: ComponentFixture<TaskDetailsOwnerActionsComponent>;
  let update: ReturnType<typeof vi.fn>;

  const queryParams = {
    from: 'my-tasks',
    status: TaskStatus.Draft,
    sort: 'oldest',
    page: '2',
  };

  beforeEach(async () => {
    update = vi.fn().mockReturnValue(of(createMockTaskResponse()));

    await TestBed.configureTestingModule({
      imports: [TaskDetailsOwnerActionsComponent],
      providers: [
        provideRouter([]),
        { provide: TaskStore, useValue: { update } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskDetailsOwnerActionsComponent);
    fixture.componentRef.setInput('status', TaskStatus.Draft);
    fixture.componentRef.setInput('taskId', MOCK_TASK_ID);
    fixture.componentRef.setInput('queryParams', queryParams);
    fixture.detectChanges();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function buttons(): HTMLButtonElement[] {
    return Array.from(root().querySelectorAll('button'));
  }

  function dialog(): HTMLElement | null {
    return root().querySelector('[role="dialog"]');
  }

  function dialogButton(label: string): HTMLButtonElement {
    const match = Array.from(dialog()?.querySelectorAll('button') ?? []).find(
      (button) => button.textContent?.trim() === label,
    );

    if (!match) {
      throw new Error(`Button "${label}" was not found`);
    }

    return match;
  }

  it('should show one edit button for a draft and keep the list query', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const [editButton] = buttons();

    expect(buttons()).toHaveLength(1);
    expect(editButton.textContent).toContain('Редактировать');

    editButton.click();

    expect(navigate).toHaveBeenCalledWith(['/tasks', MOCK_TASK_ID, 'edit'], {
      queryParams,
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('should ask before unpublishing and send only the draft status', () => {
    fixture.componentRef.setInput('status', TaskStatus.Open);
    fixture.detectChanges();

    const unpublishButton = buttons().find((button) =>
      button.textContent?.includes('Снять с публикации'),
    ) as HTMLButtonElement;

    unpublishButton.click();
    fixture.detectChanges();

    expect(dialog()?.textContent).toContain(
      'Задача станет черновиком, все отклики будут отклонены',
    );
    expect(update).not.toHaveBeenCalled();

    dialogButton('Отмена').click();
    fixture.detectChanges();

    expect(dialog()).toBeNull();
    expect(update).not.toHaveBeenCalled();

    unpublishButton.click();
    fixture.detectChanges();
    dialogButton('Снять с публикации').click();
    fixture.detectChanges();

    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith(MOCK_TASK_ID, { status: TaskStatus.Draft });
    expect(dialog()).toBeNull();
  });

  it('should keep the unpublish dialog open and show an error', () => {
    const pending = new Subject<TaskResponse>();

    update.mockReturnValue(pending.asObservable());
    fixture.componentRef.setInput('status', TaskStatus.Open);
    fixture.detectChanges();

    const unpublishButton = buttons().find((button) =>
      button.textContent?.includes('Снять с публикации'),
    ) as HTMLButtonElement;

    unpublishButton.click();
    fixture.detectChanges();
    dialogButton('Снять с публикации').click();
    fixture.detectChanges();

    const confirmButton = dialogButton('Снятие...');

    expect(confirmButton.disabled).toBe(true);
    expect(update).toHaveBeenCalledWith(MOCK_TASK_ID, { status: TaskStatus.Draft });

    pending.error(
      new HttpErrorResponse({
        status: 400,
        error: { message: 'Нельзя снять задачу' },
      }),
    );
    fixture.detectChanges();

    expect(dialog()?.textContent).toContain('Нельзя снять задачу');
    expect(dialogButton('Снять с публикации').disabled).toBe(false);
  });

  it('should republish a closed task without a dialog', () => {
    const pending = new Subject<TaskResponse>();

    update.mockReturnValue(pending.asObservable());
    fixture.componentRef.setInput('status', TaskStatus.Closed);
    fixture.detectChanges();

    const republishButton = buttons().find((button) =>
      button.textContent?.includes('Опубликовать заново'),
    ) as HTMLButtonElement;

    expect(dialog()).toBeNull();

    republishButton.click();
    fixture.detectChanges();

    expect(dialog()).toBeNull();
    expect(update).toHaveBeenCalledWith(MOCK_TASK_ID, { status: TaskStatus.Open });
    expect(republishButton.disabled).toBe(true);
    expect(republishButton.textContent).toContain('Публикация...');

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
});
