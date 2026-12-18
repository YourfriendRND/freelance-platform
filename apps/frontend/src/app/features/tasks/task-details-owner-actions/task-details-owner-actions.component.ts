import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TaskStore } from '@freelance-platform/client-state';
import { resolveHttpErrorMessage } from '@freelance-platform/http';
import { TaskStatus } from '@freelance-platform/shared-types';
import { UiButtonComponent } from '@freelance-platform/ui';
import { TaskUnpublishConfirmComponent } from '../task-unpublish-confirm/task-unpublish-confirm.component';

type TaskDetailsOwnerQueryParams = Record<string, string>;

@Component({
  selector: 'app-task-details-owner-actions',
  imports: [UiButtonComponent, TaskUnpublishConfirmComponent],
  templateUrl: './task-details-owner-actions.component.html',
  styleUrl: './task-details-owner-actions.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetailsOwnerActionsComponent {
  readonly status = input.required<TaskStatus>();
  readonly taskId = input.required<string>();
  readonly queryParams = input<TaskDetailsOwnerQueryParams>({});

  protected readonly TaskStatus = TaskStatus;
  protected readonly submitting = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly unpublishOpen = signal(false);

  private readonly router = inject(Router);
  private readonly taskStore = inject(TaskStore);
  private readonly destroyRef = inject(DestroyRef);

  protected onEdit(): void {
    this.router.navigate(['/tasks', this.taskId(), 'edit'], {
      queryParams: this.queryParams(),
    });
  }

  protected onUnpublish(): void {
    if (this.submitting()) {
      return;
    }

    this.actionError.set(null);
    this.unpublishOpen.set(true);
  }

  protected onUnpublishClosed(): void {
    if (this.submitting()) {
      return;
    }

    this.unpublishOpen.set(false);
  }

  protected onUnpublishConfirm(): void {
    this.changeStatus(TaskStatus.Draft, 'Не удалось снять задачу с публикации');
  }

  protected onRepublish(): void {
    this.changeStatus(TaskStatus.Open, 'Не удалось опубликовать задачу');
  }

  private changeStatus(status: TaskStatus, fallback: string): void {
    if (this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.actionError.set(null);

    this.taskStore
      .update(this.taskId(), { status })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.unpublishOpen.set(false);
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.actionError.set(resolveHttpErrorMessage(error, fallback));
        },
      });
  }
}
