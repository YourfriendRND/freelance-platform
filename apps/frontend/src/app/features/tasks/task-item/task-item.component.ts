import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  TASK_EXECUTION_TYPE_LABEL,
  TASK_STATUS_LABEL,
  TaskViewData,
  USER_ROLE_LABEL,
} from '@freelance-platform/shared-types';
import { formatTaskBudget, formatTaskDate, formatUserName } from '../../../format';
import {
  parseTasksListParams,
  TasksListOrigin,
  TasksListOriginValue,
  TasksListParamsMode,
  TasksListParamsModeValue,
  toTaskDetailsQueryParams,
} from '../tasks-filters/tasks-list-params';

@Component({
  selector: 'app-task-item',
  imports: [RouterLink],
  templateUrl: './task-item.component.html',
  styleUrl: './task-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskItemComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly queryParamMap = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly task = input.required<TaskViewData>();
  readonly listOrigin = input.required<TasksListOriginValue>();

  protected readonly detailsLink = computed(() => ['/tasks', this.task().id]);

  protected readonly detailsQueryParams = computed(() =>
    toTaskDetailsQueryParams(
      this.listOrigin(),
      parseTasksListParams(this.queryParamMap(), this.listParamsMode()),
    ),
  );

  protected readonly statusLabel = computed(
    () => TASK_STATUS_LABEL[this.task().status],
  );

  protected readonly executionLabel = computed(
    () => TASK_EXECUTION_TYPE_LABEL[this.task().executionType],
  );

  protected readonly budgetLabel = computed(() => {
    const { budgetMin, budgetMax } = this.task();

    return formatTaskBudget(budgetMin, budgetMax);
  });

  protected readonly postedAtLabel = computed(() =>
    formatTaskDate(this.task().createdAt),
  );

  protected readonly author = computed(() => this.task().author);

  protected readonly authorName = computed(() => {
    const author = this.author();

    return author ? formatUserName(author) : '';
  });

  protected readonly authorRoleLabel = computed(() => {
    const author = this.author();

    return author ? USER_ROLE_LABEL[author.role] : '';
  });

  protected readonly authorAvatarUrl = computed(() => {
    const avatarUrl = this.author()?.avatarUrl?.trim();

    return avatarUrl ? avatarUrl : null;
  });

  protected readonly authorInitial = computed(() => {
    const name = this.authorName();

    return name ? name.charAt(0).toUpperCase() : '?';
  });

  private listParamsMode(): TasksListParamsModeValue {
    return this.listOrigin() === TasksListOrigin.MyTasks
      ? TasksListParamsMode.Mine
      : TasksListParamsMode.Public;
  }
}
