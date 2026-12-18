import { convertToParamMap } from '@angular/router';
import {
  PAGINATION_DEFAULT_PAGE,
  TASK_SEARCH_MAX_LENGTH,
  TaskSort,
  TaskStatus,
} from '@freelance-platform/shared-types';
import { toMyTasksQuery, toPublicTasksQuery } from './tasks-filters.model';
import {
  isCanonicalTasksListQuery,
  parseTasksListParams,
  parseTasksListReturn,
  TasksDetailsQueryParam,
  TasksListOrigin,
  TasksListParamsMode,
  TasksListQueryParam,
  toTaskCardQueryParams,
  toTaskDetailsQueryParams,
  toTasksListQueryParams,
} from './tasks-list-params';

const CATEGORY_ID = '7c2a8e14-5d93-4f1b-9b27-2e5d8c01f102';

describe('parseTasksListParams function testing', () => {
  it('should read a canonical public list from the address', () => {
    const params = parseTasksListParams(
      convertToParamMap({
        [TasksListQueryParam.Search]: '  верстка  ',
        [TasksListQueryParam.CategoryId]: CATEGORY_ID,
        [TasksListQueryParam.Status]: TaskStatus.Open,
        [TasksListQueryParam.BudgetMin]: '1000.9',
        [TasksListQueryParam.BudgetMax]: '5000',
        [TasksListQueryParam.Sort]: TaskSort.Oldest,
        [TasksListQueryParam.Page]: '2',
      }),
      TasksListParamsMode.Public,
    );

    expect(params).toEqual({
      selection: {
        search: 'верстка',
        categoryId: CATEGORY_ID,
        status: TaskStatus.Open,
        budgetMin: 1000,
        budgetMax: 5000,
        sort: TaskSort.Oldest,
      },
      page: 2,
    });
    expect(toTasksListQueryParams(params)).toEqual({
      [TasksListQueryParam.Search]: 'верстка',
      [TasksListQueryParam.CategoryId]: CATEGORY_ID,
      [TasksListQueryParam.Status]: TaskStatus.Open,
      [TasksListQueryParam.BudgetMin]: '1000',
      [TasksListQueryParam.BudgetMax]: '5000',
      [TasksListQueryParam.Sort]: TaskSort.Oldest,
      [TasksListQueryParam.Page]: '2',
    });
  });

  it('should drop invalid values and keep the defaults out of the address', () => {
    const params = parseTasksListParams(
      convertToParamMap({
        [TasksListQueryParam.Search]: '   ',
        [TasksListQueryParam.CategoryId]: '  ',
        [TasksListQueryParam.Status]: 'archived',
        [TasksListQueryParam.BudgetMin]: '0',
        [TasksListQueryParam.BudgetMax]: 'abc',
        [TasksListQueryParam.Sort]: 'popular',
        [TasksListQueryParam.Page]: '0',
      }),
      TasksListParamsMode.Public,
    );

    expect(params).toEqual({
      selection: { sort: TaskSort.Newest },
      page: PAGINATION_DEFAULT_PAGE,
    });
    expect(toTasksListQueryParams(params)).toEqual({});
    expect(isCanonicalTasksListQuery(convertToParamMap({}), TasksListParamsMode.Public)).toBe(
      true,
    );
  });

  it('should treat explicit defaults and unknown keys as non-canonical', () => {
    expect(
      isCanonicalTasksListQuery(
        convertToParamMap({
          [TasksListQueryParam.Sort]: TaskSort.Newest,
          [TasksListQueryParam.Page]: '1',
        }),
        TasksListParamsMode.Public,
      ),
    ).toBe(false);
    expect(
      isCanonicalTasksListQuery(convertToParamMap({ extra: '1' }), TasksListParamsMode.Public),
    ).toBe(false);
    expect(
      isCanonicalTasksListQuery(
        convertToParamMap({
          [TasksListQueryParam.CategoryId]: CATEGORY_ID,
          [TasksListQueryParam.Sort]: TaskSort.BudgetDesc,
          [TasksListQueryParam.Page]: '3',
        }),
        TasksListParamsMode.Public,
      ),
    ).toBe(true);
  });

  it('should drop a draft status from the public list and keep it for my tasks', () => {
    const source = convertToParamMap({
      [TasksListQueryParam.Status]: TaskStatus.Draft,
      [TasksListQueryParam.Search]: 'черновик',
    });
    const publicParams = parseTasksListParams(source, TasksListParamsMode.Public);
    const mineParams = parseTasksListParams(source, TasksListParamsMode.Mine);

    expect(publicParams.selection.status).toBeUndefined();
    expect(toTasksListQueryParams(publicParams)).toEqual({
      [TasksListQueryParam.Search]: 'черновик',
    });
    expect(toPublicTasksQuery(publicParams.selection)).toEqual({
      search: 'черновик',
      sort: TaskSort.Newest,
    });
    expect(mineParams.selection.status).toBe(TaskStatus.Draft);
    expect(toTasksListQueryParams(mineParams)).toEqual({
      [TasksListQueryParam.Search]: 'черновик',
      [TasksListQueryParam.Status]: TaskStatus.Draft,
    });
  });

  it('should keep search in the address and in the api query', () => {
    const params = parseTasksListParams(
      convertToParamMap({
        [TasksListQueryParam.Search]: 'логотип',
        [TasksListQueryParam.Status]: TaskStatus.Closed,
        [TasksListQueryParam.Page]: '4',
      }),
      TasksListParamsMode.Mine,
    );

    expect(params.page).toBe(4);
    expect(toTasksListQueryParams(params)).toEqual({
      [TasksListQueryParam.Search]: 'логотип',
      [TasksListQueryParam.Status]: TaskStatus.Closed,
      [TasksListQueryParam.Page]: '4',
    });
    expect(toPublicTasksQuery(params.selection)).toEqual({
      search: 'логотип',
      status: TaskStatus.Closed,
      sort: TaskSort.Newest,
    });
    expect(toMyTasksQuery(params.selection)).toEqual({
      search: 'логотип',
      status: TaskStatus.Closed,
      sort: TaskSort.Newest,
    });
  });

  it('should keep a long search in the address and cut it in the api query', () => {
    const longSearch = ` ${'я'.repeat(TASK_SEARCH_MAX_LENGTH)}хвост `;
    const params = parseTasksListParams(
      convertToParamMap({
        [TasksListQueryParam.Search]: longSearch,
      }),
      TasksListParamsMode.Public,
    );
    const storedSearch = 'я'.repeat(TASK_SEARCH_MAX_LENGTH) + 'хвост';

    expect(params.selection.search).toBe(storedSearch);
    expect(toTasksListQueryParams(params)[TasksListQueryParam.Search]).toBe(storedSearch);
    expect(toPublicTasksQuery(params.selection).search).toBe('я'.repeat(TASK_SEARCH_MAX_LENGTH));
    expect(toMyTasksQuery(params.selection).search).toBe('я'.repeat(TASK_SEARCH_MAX_LENGTH));
  });
});

describe('parseTasksListReturn function testing', () => {
  it('should build a card query from the list origin and canonical params', () => {
    const query = toTaskDetailsQueryParams(TasksListOrigin.MyTasks, {
      selection: {
        search: 'логотип',
        categoryId: CATEGORY_ID,
        status: TaskStatus.Draft,
        budgetMin: 1000,
        budgetMax: 5000,
        sort: TaskSort.BudgetAsc,
      },
      page: 2,
    });

    expect(query).toEqual({
      [TasksDetailsQueryParam.From]: TasksListOrigin.MyTasks,
      [TasksListQueryParam.Search]: 'логотип',
      [TasksListQueryParam.CategoryId]: CATEGORY_ID,
      [TasksListQueryParam.Status]: TaskStatus.Draft,
      [TasksListQueryParam.BudgetMin]: '1000',
      [TasksListQueryParam.BudgetMax]: '5000',
      [TasksListQueryParam.Sort]: TaskSort.BudgetAsc,
      [TasksListQueryParam.Page]: '2',
    });
  });

  it('should keep the origin when the list query has only defaults', () => {
    expect(
      toTaskDetailsQueryParams(TasksListOrigin.Tasks, {
        selection: { sort: TaskSort.Newest },
        page: PAGINATION_DEFAULT_PAGE,
      }),
    ).toEqual({
      [TasksDetailsQueryParam.From]: TasksListOrigin.Tasks,
    });
  });

  it('should return to my tasks with canonical filters and drop unknown keys', () => {
    const target = parseTasksListReturn(
      convertToParamMap({
        [TasksDetailsQueryParam.From]: TasksListOrigin.MyTasks,
        [TasksListQueryParam.Search]: '  верстка  ',
        [TasksListQueryParam.Status]: TaskStatus.Draft,
        [TasksListQueryParam.Sort]: TaskSort.Oldest,
        [TasksListQueryParam.Page]: '3',
        extra: '1',
      }),
    );

    expect(target).toEqual({
      path: '/my-tasks',
      queryParams: {
        [TasksListQueryParam.Search]: 'верстка',
        [TasksListQueryParam.Status]: TaskStatus.Draft,
        [TasksListQueryParam.Sort]: TaskSort.Oldest,
        [TasksListQueryParam.Page]: '3',
      },
    });
  });

  it('should fall back to the public list and drop a draft status', () => {
    const missingOrigin = parseTasksListReturn(
      convertToParamMap({
        [TasksListQueryParam.Status]: TaskStatus.Draft,
        [TasksListQueryParam.Sort]: TaskSort.BudgetDesc,
      }),
    );
    const unknownOrigin = parseTasksListReturn(
      convertToParamMap({
        [TasksDetailsQueryParam.From]: 'analytics',
        [TasksListQueryParam.Status]: TaskStatus.Open,
        [TasksListQueryParam.Page]: '0',
        [TasksListQueryParam.Sort]: TaskSort.Newest,
      }),
    );

    expect(missingOrigin).toEqual({
      path: '/tasks',
      queryParams: {
        [TasksListQueryParam.Sort]: TaskSort.BudgetDesc,
      },
    });
    expect(unknownOrigin).toEqual({
      path: '/tasks',
      queryParams: {
        [TasksListQueryParam.Status]: TaskStatus.Open,
      },
    });
  });

  it('should keep the list origin and canonical filters for the task card', () => {
    expect(
      toTaskCardQueryParams(
        convertToParamMap({
          [TasksDetailsQueryParam.From]: TasksListOrigin.MyTasks,
          [TasksListQueryParam.Status]: TaskStatus.Draft,
          [TasksListQueryParam.Sort]: TaskSort.Oldest,
          [TasksListQueryParam.Page]: '2',
          extra: '1',
        }),
      ),
    ).toEqual({
      [TasksDetailsQueryParam.From]: TasksListOrigin.MyTasks,
      [TasksListQueryParam.Status]: TaskStatus.Draft,
      [TasksListQueryParam.Sort]: TaskSort.Oldest,
      [TasksListQueryParam.Page]: '2',
    });
  });
});
