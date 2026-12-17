import { TaskResponse } from '@freelance-platform/shared-types';

/**
 * Накладывает известные счетчики просмотров на задачи списка.
 * Для совпавшего id берет большее из текущего значения и значения из словаря.
 * Задачи без записи в словаре не меняет.
 */
export function applyKnownViewsCount(
  tasks: readonly TaskResponse[],
  viewsCountByTaskId: Readonly<Record<string, number>>,
): TaskResponse[] {
  let hasChanges = false;
  const nextTasks = tasks.map((task) => {
    const knownViewsCount = viewsCountByTaskId[task.id];

    if (!knownViewsCount || knownViewsCount <= task.viewsCount) {
      return task;
    }

    hasChanges = true;

    return {
      ...task,
      viewsCount: knownViewsCount,
    };
  });

  return hasChanges ? nextTasks : tasks.slice();
}
