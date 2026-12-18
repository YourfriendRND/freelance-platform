import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStore, TaskStore } from '@freelance-platform/client-state';
import { TaskResponse, TaskStatus } from '@freelance-platform/shared-types';
import { UiDashboardWrapperComponent } from '@freelance-platform/ui';
import { AppHeaderComponent } from '../../../app-header/app-header.component';
import { DashboardSidebarComponent } from '../../../dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { TaskCreateContainerComponent } from '../task-create-container/task-create-container.component';
import { TaskCreateFormComponent } from '../task-create-form/task-create-form.component';
import {
  parseTasksListReturn,
  TasksListOrigin,
  toTaskCardQueryParams,
} from '../tasks-filters/tasks-list-params';

enum TaskEditPageView {
  Loading = 'loading',
  Error = 'error',
  Form = 'form',
  Redirect = 'redirect',
}

@Component({
  selector: 'app-task-edit-page',
  imports: [
    RouterLink,
    UiDashboardWrapperComponent,
    AppHeaderComponent,
    DashboardSidebarComponent,
    TaskCreateContainerComponent,
    TaskCreateFormComponent,
  ],
  templateUrl: './task-edit-page.component.html',
  styleUrl: './task-edit-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskEditPageComponent {
  private readonly taskStore = inject(TaskStore);
  private readonly authStore = inject(AuthStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly paramMap = toSignal(this.route.paramMap, { requireSync: true });
  private readonly queryParamMap = toSignal(this.route.queryParamMap, { requireSync: true });
  private redirected = false;

  protected readonly TaskEditPageView = TaskEditPageView;
  protected readonly errorMessage = this.taskStore.selectedError;
  protected readonly cardQueryParams = computed(() =>
    toTaskCardQueryParams(this.queryParamMap()),
  );
  protected readonly routeTaskId = computed(() => this.paramMap().get('id'));
  protected readonly sidebarActiveItem = computed(() =>
    parseTasksListReturn(this.queryParamMap()).path === '/my-tasks'
      ? TasksListOrigin.MyTasks
      : TasksListOrigin.Tasks,
  );
  protected readonly editableTask = computed<TaskResponse | null>(() => {
    const task = this.taskStore.selectedTask();
    const userId = this.authStore.user()?.id;

    if (!task || !userId || task.customerId !== userId || task.status !== TaskStatus.Draft) {
      return null;
    }

    return task;
  });
  protected readonly view = computed<TaskEditPageView>(() => {
    if (this.taskStore.isSelectedLoading()) {
      return TaskEditPageView.Loading;
    }

    if (this.errorMessage()) {
      return TaskEditPageView.Error;
    }

    if (this.editableTask()) {
      return TaskEditPageView.Form;
    }

    if (this.taskStore.selectedTask()) {
      return TaskEditPageView.Redirect;
    }

    return TaskEditPageView.Loading;
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('id');

      if (!id) {
        return;
      }

      this.taskStore.loadById(id);
    });

    effect(() => {
      const task = this.taskStore.selectedTask();
      const userId = this.authStore.user()?.id;

      if (
        this.taskStore.isSelectedLoading() ||
        this.errorMessage() ||
        !task ||
        !userId ||
        this.editableTask()
      ) {
        return;
      }

      this.redirectToCard(task.id);
    });

    this.destroyRef.onDestroy(() => {
      this.taskStore.clearSelected();
    });
  }

  protected onCancel(): void {
    const taskId = this.taskStore.selectedTask()?.id ?? this.routeTaskId();

    if (!taskId) {
      return;
    }

    this.router.navigate(['/tasks', taskId], {
      queryParams: this.cardQueryParams(),
    });
  }

  private redirectToCard(taskId: string): void {
    if (this.redirected) {
      return;
    }

    this.redirected = true;
    this.router.navigate(['/tasks', taskId], {
      queryParams: this.cardQueryParams(),
    });
  }
}
