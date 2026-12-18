import { ParamMap } from '@angular/router';
import { PAGINATION_DEFAULT_PAGE, TaskSort, TaskStatus } from '@freelance-platform/shared-types';
import { TasksFiltersSelection } from './tasks-filters.model';

export enum TasksListParamsMode {
  Public = 'public',
  Mine = 'mine',
}

export type TasksListParamsModeValue = `${TasksListParamsMode}`;

export enum TasksListQueryParam {
  Search = 'search',
  CategoryId = 'categoryId',
  Status = 'status',
  BudgetMin = 'budgetMin',
  BudgetMax = 'budgetMax',
  Sort = 'sort',
  Page = 'page',
}

export type TasksListQueryParamName = `${TasksListQueryParam}`;

export type TasksListParams = {
  selection: TasksFiltersSelection;
  page: number;
};

export type TasksListQueryParams = Partial<Record<TasksListQueryParamName, string>>;

export enum TasksListOrigin {
  Tasks = 'tasks',
  MyTasks = 'my-tasks',
}

export type TasksListOriginValue = `${TasksListOrigin}`;

export enum TasksDetailsQueryParam {
  From = 'from',
}

export type TasksDetailsQueryParams = TasksListQueryParams &
  Partial<Record<`${TasksDetailsQueryParam}`, TasksListOriginValue>>;

export type TasksListReturnTarget = {
  path: '/tasks' | '/my-tasks';
  queryParams: TasksListQueryParams;
};

const TASK_STATUSES = new Set<string>(Object.values(TaskStatus));
const TASK_SORTS = new Set<string>(Object.values(TaskSort));
const TASKS_LIST_QUERY_PARAMS = new Set<string>(Object.values(TasksListQueryParam));

/** Разбирает query в фильтры и страницу. Пустые и невалидные значения отбрасывает. */
export function parseTasksListParams(
  paramMap: ParamMap,
  mode: TasksListParamsModeValue,
): TasksListParams {
  const selection: TasksFiltersSelection = {
    sort: parseSort(paramMap.get(TasksListQueryParam.Sort)),
  };
  const search = paramMap.get(TasksListQueryParam.Search)?.trim();
  const categoryId = paramMap.get(TasksListQueryParam.CategoryId)?.trim();
  const status = parseStatus(paramMap.get(TasksListQueryParam.Status), mode);
  const budgetMin = parseBudget(paramMap.get(TasksListQueryParam.BudgetMin));
  const budgetMax = parseBudget(paramMap.get(TasksListQueryParam.BudgetMax));

  if (search) {
    selection.search = search;
  }

  if (categoryId) {
    selection.categoryId = categoryId;
  }

  if (status) {
    selection.status = status;
  }

  if (budgetMin !== undefined) {
    selection.budgetMin = budgetMin;
  }

  if (budgetMax !== undefined) {
    selection.budgetMax = budgetMax;
  }

  return {
    selection,
    page: parsePage(paramMap.get(TasksListQueryParam.Page)),
  };
}

/** Собирает канонический query. Значения по умолчанию в адрес не попадают. */
export function toTasksListQueryParams(params: TasksListParams): TasksListQueryParams {
  const query: TasksListQueryParams = {};
  const { selection, page } = params;

  if (selection.search) {
    query[TasksListQueryParam.Search] = selection.search;
  }

  if (selection.categoryId) {
    query[TasksListQueryParam.CategoryId] = selection.categoryId;
  }

  if (selection.status) {
    query[TasksListQueryParam.Status] = selection.status;
  }

  if (selection.budgetMin !== undefined) {
    query[TasksListQueryParam.BudgetMin] = String(selection.budgetMin);
  }

  if (selection.budgetMax !== undefined) {
    query[TasksListQueryParam.BudgetMax] = String(selection.budgetMax);
  }

  if (selection.sort !== TaskSort.Newest) {
    query[TasksListQueryParam.Sort] = selection.sort;
  }

  if (page !== PAGINATION_DEFAULT_PAGE) {
    query[TasksListQueryParam.Page] = String(page);
  }

  return query;
}

/** Собирает query карточки: источник списка и канонические параметры списка. */
export function toTaskDetailsQueryParams(
  origin: TasksListOriginValue,
  params: TasksListParams,
): TasksDetailsQueryParams {
  return {
    [TasksDetailsQueryParam.From]: origin,
    ...toTasksListQueryParams(params),
  };
}

/** Собирает query карточки: источник списка и канонические фильтры, без посторонних ключей. */
export function toTaskCardQueryParams(paramMap: ParamMap): Record<string, string> {
  const { path, queryParams } = parseTasksListReturn(paramMap);
  const params: Record<string, string> = {
    [TasksDetailsQueryParam.From]:
      path === '/my-tasks' ? TasksListOrigin.MyTasks : TasksListOrigin.Tasks,
  };

  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined) {
      params[key] = value;
    }
  }

  return params;
}

/** Разбирает query карточки в путь списка и канонические параметры возврата. */
export function parseTasksListReturn(paramMap: ParamMap): TasksListReturnTarget {
  const origin = parseOrigin(paramMap.get(TasksDetailsQueryParam.From));
  const mode =
    origin === TasksListOrigin.MyTasks ? TasksListParamsMode.Mine : TasksListParamsMode.Public;

  return {
    path: origin === TasksListOrigin.MyTasks ? '/my-tasks' : '/tasks',
    queryParams: toTasksListQueryParams(parseTasksListParams(paramMap, mode)),
  };
}

/** Проверяет, что текущий query уже совпадает с каноническим и replaceUrl не нужен. */
export function isCanonicalTasksListQuery(
  paramMap: ParamMap,
  mode: TasksListParamsModeValue,
): boolean {
  const canonical = toTasksListQueryParams(parseTasksListParams(paramMap, mode));
  const currentKeys = paramMap.keys;

  if (currentKeys.length !== Object.keys(canonical).length) {
    return false;
  }

  return currentKeys.every(
    (key) => isTasksListQueryParam(key) && paramMap.get(key) === canonical[key],
  );
}

/** Оставляет известный источник списка, иначе считает переход общим каталогом. */
function parseOrigin(value: string | null): TasksListOriginValue {
  if (value === TasksListOrigin.MyTasks || value === TasksListOrigin.Tasks) {
    return value;
  }

  return TasksListOrigin.Tasks;
}

/** Отличает известный параметр списка от постороннего ключа в адресе. */
function isTasksListQueryParam(key: string): key is TasksListQueryParamName {
  return TASKS_LIST_QUERY_PARAMS.has(key);
}

/** Оставляет известную сортировку, иначе возвращает «сначала новые». */
function parseSort(value: string | null): TaskSort {
  if (value && TASK_SORTS.has(value)) {
    return value as TaskSort;
  }

  return TaskSort.Newest;
}

/** Оставляет известный статус. Черновик доступен только в «Моих задачах». */
function parseStatus(
  value: string | null,
  mode: TasksListParamsModeValue,
): TaskStatus | undefined {
  if (!value || !TASK_STATUSES.has(value)) {
    return;
  }

  if (mode === TasksListParamsMode.Public && value === TaskStatus.Draft) {
    return;
  }

  return value as TaskStatus;
}

/** Оставляет бюджет от 1. Дробную часть отбрасывает, мусор не возвращает. */
function parseBudget(value: string | null): number | undefined {
  if (!value || !/^\d+(\.\d+)?$/.test(value.trim())) {
    return;
  }

  const parsed = Math.trunc(Number(value));

  if (!Number.isFinite(parsed) || parsed < 1) {
    return;
  }

  return parsed;
}

/** Оставляет целую страницу от 1, иначе возвращает первую. */
function parsePage(value: string | null): number {
  if (!value || !/^\d+$/.test(value.trim())) {
    return PAGINATION_DEFAULT_PAGE;
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return PAGINATION_DEFAULT_PAGE;
  }

  return parsed;
}
