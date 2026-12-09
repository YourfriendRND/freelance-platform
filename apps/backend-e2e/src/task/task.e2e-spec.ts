import axios from 'axios';
import {
  PAGINATION_MAX_LIMIT,
  TASK_SEARCH_MAX_LENGTH,
  TaskExecutionType,
  TaskSort,
  TaskStatus,
  UserRole,
} from '@freelance-platform/shared-types';
import { hasSessionCookie, toCookieHeader } from '../support/cookies';
import { createJoinPayload, joinAndLogin, uniqueEmail } from '../support/users';

function createTaskBody(categoryId: string) {
  return {
    title: 'E2E задача',
    description: 'Описание e2e задачи',
    budgetMin: 10000,
    budgetMax: 25000,
    executionType: TaskExecutionType.Remote,
    deadline: '2026-12-01',
    categoryId,
  };
}

describe('Task module e2e testing', () => {
  describe('positive: create - list - get - patch - delete', () => {
    const email = uniqueEmail('task-crud');
    const payload = createJoinPayload(email);

    let userId: string;
    let sessionCookie: string;
    let categoryId: string;
    let taskId: string;

    it('join and login: should authorize client', async () => {
      const joinRes = await axios.post('/api/auth/join', payload);
      expect(joinRes.status).toBe(201);
      userId = joinRes.data.id;

      const loginRes = await axios.post('/api/auth/login', {
        email,
        password: payload.password,
      });

      expect(loginRes.status).toBe(200);
      expect(hasSessionCookie(loginRes.headers['set-cookie'])).toBe(true);

      sessionCookie = toCookieHeader(loginRes.headers['set-cookie']);
    });

    it('categories: should return seeded list', async () => {
      const categoriesRes = await axios.get('/api/task-categories');

      expect(categoriesRes.status).toBe(200);
      expect(categoriesRes.data.length).toBeGreaterThan(0);

      const [category] = categoriesRes.data;
      categoryId = category.id;
    });

    it('create: should create a task for the current client', async () => {
      const title = `E2E задача ${Date.now()}`;
      const createRes = await axios.post(
        '/api/tasks',
        {
          title,
          description: 'Описание e2e задачи',
          budgetMin: 10000,
          budgetMax: 25000,
          executionType: TaskExecutionType.Remote,
          deadline: '2026-12-01',
          categoryId,
        },
        { headers: { Cookie: sessionCookie } },
      );

      expect(createRes.status).toBe(201);
      expect(createRes.data).toMatchObject({
        title,
        description: 'Описание e2e задачи',
        status: TaskStatus.Draft,
        budgetMin: 10000,
        budgetMax: 25000,
        executionType: TaskExecutionType.Remote,
        customerId: userId,
        categoryId,
      });
      expect(createRes.data).toHaveProperty('id');

      taskId = createRes.data.id;
    });

    it('list: should return paginated public tasks without draft', async () => {
      const listRes = await axios.get('/api/tasks');

      expect(listRes.status).toBe(200);
      expect(listRes.data).toMatchObject({
        page: 1,
        limit: 20,
      });
      expect(Array.isArray(listRes.data.items)).toBe(true);
      expect(listRes.data.items.every(
        (task: { status: TaskStatus }) => task.status !== TaskStatus.Draft,
      )).toBe(true);
      expect(
        listRes.data.items.find((task: { id: string }) => task.id === taskId),
      ).toBeUndefined();
    });

    it('get: guest should not see the draft', async () => {
      const getRes = await axios.get(`/api/tasks/${taskId}`);

      expect(getRes.status).toBe(404);
      expect(getRes.data.message).toBe(`Задача с "${taskId}" не найдена`);
    });

    it('get: owner should see the draft', async () => {
      const getRes = await axios.get(`/api/tasks/${taskId}`, {
        headers: { Cookie: sessionCookie },
      });

      expect(getRes.status).toBe(200);
      expect(getRes.data).toMatchObject({
        id: taskId,
        customerId: userId,
        status: TaskStatus.Draft,
      });
    });

    it('patch: should update the task', async () => {
      const title = `E2E задача ${Date.now()} обновлена`;
      const patchRes = await axios.patch(
        `/api/tasks/${taskId}`,
        { title },
        { headers: { Cookie: sessionCookie } },
      );

      expect(patchRes.status).toBe(200);
      expect(patchRes.data).toMatchObject({
        id: taskId,
        title,
      });
    });

    it('delete: should remove the task', async () => {
      const deleteRes = await axios.delete(`/api/tasks/${taskId}`, {
        headers: { Cookie: sessionCookie },
      });

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.data).toEqual({ message: 'Задача удалена' });
    });

    it('get after delete: should return 404', async () => {
      const getRes = await axios.get(`/api/tasks/${taskId}`);

      expect(getRes.status).toBe(404);
      expect(getRes.data.message).toBe(`Задача с "${taskId}" не найдена`);
    });
  });

  describe('negative', () => {
    it('create: should reject request without cookie', async () => {
      const createRes = await axios.post('/api/tasks', {
        title: 'Без сессии',
        description: 'Описание',
        budgetMin: 10000,
        budgetMax: 25000,
        executionType: TaskExecutionType.Remote,
        deadline: '2026-12-01',
        categoryId: 'b4252672-a116-41ee-b78c-d694b236db32',
      });

      expect(createRes.status).toBe(401);
    });

    it('get: should return 404 for unknown id', async () => {
      const unknownId = 'b4252672-a116-41ee-b78c-d694b236db32';
      const getRes = await axios.get(`/api/tasks/${unknownId}`);

      expect(getRes.status).toBe(404);
      expect(getRes.data.message).toBe(`Задача с "${unknownId}" не найдена`);
    });
  });

  describe('list: filters, sort and pagination', () => {
    const itCategoryId = '7c2a8e14-5d93-4f1b-9b27-2e5d8c01f102';

    it('list: should return paginated shape by default', async () => {
      const listRes = await axios.get('/api/tasks');

      expect(listRes.status).toBe(200);
      expect(listRes.data).toMatchObject({
        page: 1,
        limit: 20,
        total: expect.any(Number),
      });
      expect(Array.isArray(listRes.data.items)).toBe(true);
      expect(listRes.data.total).toBeGreaterThanOrEqual(listRes.data.items.length);
    });

    it('list: should filter by categoryId', async () => {
      const listRes = await axios.get(`/api/tasks?categoryId=${itCategoryId}`);

      expect(listRes.status).toBe(200);
      expect(
        listRes.data.items.every(
          (task: { categoryId: string }) => task.categoryId === itCategoryId,
        ),
      ).toBe(true);
      expect(listRes.data.total).toBeGreaterThanOrEqual(listRes.data.items.length);
    });

    it('list: should return empty page for valid categoryId without tasks', async () => {
      const emptyCategoryId = 'b4252672-a116-41ee-b78c-d694b236db32';
      const listRes = await axios.get(`/api/tasks?categoryId=${emptyCategoryId}`);

      expect(listRes.status).toBe(200);
      expect(listRes.data).toMatchObject({
        items: [],
        total: 0,
        page: 1,
        limit: 20,
      });
    });

    it('list: should filter by status open and closed', async () => {
      const openRes = await axios.get(`/api/tasks?status=${TaskStatus.Open}`);
      const closedRes = await axios.get(`/api/tasks?status=${TaskStatus.Closed}`);

      expect(openRes.status).toBe(200);
      expect(closedRes.status).toBe(200);
      expect(
        openRes.data.items.every(
          (task: { status: TaskStatus }) => task.status === TaskStatus.Open,
        ),
      ).toBe(true);
      expect(
        closedRes.data.items.every(
          (task: { status: TaskStatus }) => task.status === TaskStatus.Closed,
        ),
      ).toBe(true);
    });

    it('list: should reject draft status filter', async () => {
      const listRes = await axios.get(`/api/tasks?status=${TaskStatus.Draft}`);

      expect(listRes.status).toBe(400);
    });

    it('list: should filter by budget range', async () => {
      const listRes = await axios.get('/api/tasks?budgetMin=10000&budgetMax=22000');

      expect(listRes.status).toBe(200);
      expect(
        listRes.data.items.every(
          (task: { budgetMin: number; budgetMax: number }) =>
            task.budgetMin >= 10000 && task.budgetMax <= 22000,
        ),
      ).toBe(true);
    });

    it('list: should reject invalid budget range', async () => {
      const listRes = await axios.get('/api/tasks?budgetMin=22000&budgetMax=10000');

      expect(listRes.status).toBe(400);
    });

    it('list: should sort by budget descending', async () => {
      const listRes = await axios.get(`/api/tasks?sort=${TaskSort.BudgetDesc}&limit=5`);

      expect(listRes.status).toBe(200);
      const { items } = listRes.data;
      for (let index = 1; index < items.length; index += 1) {
        expect(items[index - 1].budgetMax).toBeGreaterThanOrEqual(items[index].budgetMax);
      }
    });

    it('list: should paginate with page and limit', async () => {
      const firstRes = await axios.get('/api/tasks?page=1&limit=3');
      const secondRes = await axios.get('/api/tasks?page=2&limit=3');

      expect(firstRes.status).toBe(200);
      expect(secondRes.status).toBe(200);
      expect(firstRes.data.items).toHaveLength(3);
      expect(secondRes.data.items).toHaveLength(3);
      expect(firstRes.data.total).toBe(secondRes.data.total);
      expect(secondRes.data.page).toBe(2);
      expect(secondRes.data.limit).toBe(3);

      const firstIds = firstRes.data.items.map((task: { id: string }) => task.id);
      const secondIds = secondRes.data.items.map((task: { id: string }) => task.id);
      expect(firstIds.some((id: string) => secondIds.includes(id))).toBe(false);
    });

    it('list: should accept max limit and reject over max', async () => {
      const okRes = await axios.get(`/api/tasks?limit=${PAGINATION_MAX_LIMIT}`);
      const badRes = await axios.get(`/api/tasks?limit=${PAGINATION_MAX_LIMIT + 1}`);

      expect(okRes.status).toBe(200);
      expect(badRes.status).toBe(400);
    });
  });

  describe('business rules testing', () => {
    let categoryId: string;

    it('categories: should load a category for rule checks', async () => {
      const categoriesRes = await axios.get('/api/task-categories');

      expect(categoriesRes.status).toBe(200);
      expect(categoriesRes.data.length).toBeGreaterThan(0);

      const [category] = categoriesRes.data;
      categoryId = category.id;
    });

    it('create: freelancer should get 403', async () => {
      const { sessionCookie } = await joinAndLogin(UserRole.Freelancer);

      const createRes = await axios.post(
        '/api/tasks',
        createTaskBody(categoryId),
        { headers: { Cookie: sessionCookie } },
      );

      expect(createRes.status).toBe(403);
      expect(createRes.data.message).toBe('Создавать задачу может только заказчик');
    });

    it('patch and delete: other client should get 403', async () => {
      const owner = await joinAndLogin(UserRole.Client);
      const other = await joinAndLogin(UserRole.Client);

      const createRes = await axios.post(
        '/api/tasks',
        createTaskBody(categoryId),
        { headers: { Cookie: owner.sessionCookie } },
      );

      expect(createRes.status).toBe(201);
      const { id: taskId } = createRes.data;

      const patchRes = await axios.patch(
        `/api/tasks/${taskId}`,
        { title: 'Чужая правка' },
        { headers: { Cookie: other.sessionCookie } },
      );

      expect(patchRes.status).toBe(403);
      expect(patchRes.data.message).toBe('Изменять задачу может только владелец');

      const deleteRes = await axios.delete(`/api/tasks/${taskId}`, {
        headers: { Cookie: other.sessionCookie },
      });

      expect(deleteRes.status).toBe(403);
      expect(deleteRes.data.message).toBe('Удалять задачу может только владелец');
    });

    it('get: draft is visible to the owner and hidden from others', async () => {
      const owner = await joinAndLogin(UserRole.Client);
      const other = await joinAndLogin(UserRole.Client);
      const freelancer = await joinAndLogin(UserRole.Freelancer);

      const createRes = await axios.post(
        '/api/tasks',
        createTaskBody(categoryId),
        { headers: { Cookie: owner.sessionCookie } },
      );

      expect(createRes.status).toBe(201);
      const { id: taskId } = createRes.data;
      const hiddenMessage = `Задача с "${taskId}" не найдена`;

      const ownerRes = await axios.get(`/api/tasks/${taskId}`, {
        headers: { Cookie: owner.sessionCookie },
      });

      expect(ownerRes.status).toBe(200);
      expect(ownerRes.data).toMatchObject({
        id: taskId,
        status: TaskStatus.Draft,
        customerId: owner.userId,
      });

      const guestRes = await axios.get(`/api/tasks/${taskId}`);

      expect(guestRes.status).toBe(404);
      expect(guestRes.data.message).toBe(hiddenMessage);

      const otherRes = await axios.get(`/api/tasks/${taskId}`, {
        headers: { Cookie: other.sessionCookie },
      });

      expect(otherRes.status).toBe(404);
      expect(otherRes.data.message).toBe(hiddenMessage);

      const freelancerRes = await axios.get(`/api/tasks/${taskId}`, {
        headers: { Cookie: freelancer.sessionCookie },
      });

      expect(freelancerRes.status).toBe(404);
      expect(freelancerRes.data.message).toBe(hiddenMessage);
    });

    it('get: guest can read open and closed tasks', async () => {
      const { sessionCookie } = await joinAndLogin(UserRole.Client);

      const createRes = await axios.post(
        '/api/tasks',
        { ...createTaskBody(categoryId), status: TaskStatus.Open },
        { headers: { Cookie: sessionCookie } },
      );

      expect(createRes.status).toBe(201);
      const { id: taskId } = createRes.data;

      const openRes = await axios.get(`/api/tasks/${taskId}`);

      expect(openRes.status).toBe(200);
      expect(openRes.data).toMatchObject({
        id: taskId,
        status: TaskStatus.Open,
      });

      const closeRes = await axios.patch(
        `/api/tasks/${taskId}`,
        { status: TaskStatus.Closed },
        { headers: { Cookie: sessionCookie } },
      );

      expect(closeRes.status).toBe(200);

      const closedRes = await axios.get(`/api/tasks/${taskId}`);

      expect(closedRes.status).toBe(200);
      expect(closedRes.data).toMatchObject({
        id: taskId,
        status: TaskStatus.Closed,
      });
    });

    it('closed task: patch should get 403 and owner can delete', async () => {
      const { sessionCookie } = await joinAndLogin(UserRole.Client);

      const createRes = await axios.post(
        '/api/tasks',
        createTaskBody(categoryId),
        { headers: { Cookie: sessionCookie } },
      );

      expect(createRes.status).toBe(201);
      const { id: taskId } = createRes.data;

      const closeRes = await axios.patch(
        `/api/tasks/${taskId}`,
        { status: TaskStatus.Closed },
        { headers: { Cookie: sessionCookie } },
      );

      expect(closeRes.status).toBe(200);
      expect(closeRes.data.status).toBe(TaskStatus.Closed);

      const patchRes = await axios.patch(
        `/api/tasks/${taskId}`,
        { title: 'После закрытия' },
        { headers: { Cookie: sessionCookie } },
      );

      expect(patchRes.status).toBe(403);
      expect(patchRes.data.message).toBe('Закрытую задачу нельзя изменить');

      const deleteRes = await axios.delete(`/api/tasks/${taskId}`, {
        headers: { Cookie: sessionCookie },
      });

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.data).toEqual({ message: 'Задача удалена' });
    });
  });

  describe('contract: my tasks, hasApplied, author and counts', () => {
    let client: { userId: string; sessionCookie: string };
    let freelancer: { userId: string; sessionCookie: string };
    let categoryId: string;
    let taskId: string;

    it('join and login: should authorize client and freelancer', async () => {
      client = await joinAndLogin(UserRole.Client);
      freelancer = await joinAndLogin(UserRole.Freelancer);
    });

    it('categories: should load a category', async () => {
      const categoriesRes = await axios.get('/api/task-categories');

      expect(categoriesRes.status).toBe(200);
      categoryId = categoriesRes.data[0].id;
    });

    it('my: should return the customer draft and hide hasApplied', async () => {
      const createRes = await axios.post(
        '/api/tasks',
        createTaskBody(categoryId),
        { headers: { Cookie: client.sessionCookie } },
      );

      expect(createRes.status).toBe(201);
      taskId = createRes.data.id;
      expect(createRes.data).toMatchObject({
        status: TaskStatus.Draft,
        applicationsCount: 0,
        viewsCount: 0,
        author: {
          id: client.userId,
          rating: 0,
          reviewsCount: 0,
        },
      });
      expect(createRes.data).not.toHaveProperty('hasApplied');

      const myRes = await axios.get(`/api/tasks/my?status=${TaskStatus.Draft}`, {
        headers: { Cookie: client.sessionCookie },
      });

      expect(myRes.status).toBe(200);
      const draft = myRes.data.items.find((task: { id: string }) => task.id === taskId);
      expect(draft).toMatchObject({
        id: taskId,
        status: TaskStatus.Draft,
        viewsCount: 0,
        author: { id: client.userId, rating: 0, reviewsCount: 0 },
      });
      expect(draft).not.toHaveProperty('hasApplied');
    });

    it('my: freelancer should get 403', async () => {
      const myRes = await axios.get('/api/tasks/my', {
        headers: { Cookie: freelancer.sessionCookie },
      });

      expect(myRes.status).toBe(403);
      expect(myRes.data.message).toBe('Смотреть свои задачи может только заказчик');
    });

    it('guest and customer should not receive hasApplied', async () => {
      const openRes = await axios.patch(
        `/api/tasks/${taskId}`,
        { status: TaskStatus.Open },
        { headers: { Cookie: client.sessionCookie } },
      );

      expect(openRes.status).toBe(200);

      const guestListRes = await axios.get(`/api/tasks?limit=${PAGINATION_MAX_LIMIT}`);
      const guestTask = guestListRes.data.items.find((task: { id: string }) => task.id === taskId);

      expect(guestListRes.status).toBe(200);
      expect(guestTask).toBeDefined();
      expect(guestTask).not.toHaveProperty('hasApplied');
      expect(guestTask.viewsCount).toBe(0);

      const guestGetRes = await axios.get(`/api/tasks/${taskId}`);

      expect(guestGetRes.status).toBe(200);
      expect(guestGetRes.data).not.toHaveProperty('hasApplied');
      expect(guestGetRes.data.viewsCount).toBe(0);

      const customerGetRes = await axios.get(`/api/tasks/${taskId}`, {
        headers: { Cookie: client.sessionCookie },
      });

      expect(customerGetRes.status).toBe(200);
      expect(customerGetRes.data).not.toHaveProperty('hasApplied');
      expect(customerGetRes.data.viewsCount).toBe(0);
    });

    it('freelancer should receive hasApplied on the list and the card', async () => {
      const beforeRes = await axios.get(`/api/tasks/${taskId}`, {
        headers: { Cookie: freelancer.sessionCookie },
      });

      expect(beforeRes.status).toBe(200);
      expect(beforeRes.data.hasApplied).toBe(false);
      expect(beforeRes.data.applicationsCount).toBe(0);
      expect(beforeRes.data.viewsCount).toBe(1);

      const applyRes = await axios.post(
        '/api/task-applications',
        { taskId, message: 'Отклик для hasApplied' },
        { headers: { Cookie: freelancer.sessionCookie } },
      );

      expect(applyRes.status).toBe(201);

      const listRes = await axios.get(`/api/tasks?limit=${PAGINATION_MAX_LIMIT}`, {
        headers: { Cookie: freelancer.sessionCookie },
      });
      const listed = listRes.data.items.find((task: { id: string }) => task.id === taskId);

      expect(listRes.status).toBe(200);
      expect(listed.hasApplied).toBe(true);
      expect(listed.applicationsCount).toBe(1);
      expect(listed.viewsCount).toBe(1);
      expect(listed.author).toMatchObject({
        id: client.userId,
        rating: 0,
        reviewsCount: 0,
      });
      expect(listed.author).not.toHaveProperty('skills');

      const getRes = await axios.get(`/api/tasks/${taskId}`, {
        headers: { Cookie: freelancer.sessionCookie },
      });

      expect(getRes.status).toBe(200);
      expect(getRes.data.hasApplied).toBe(true);
      expect(getRes.data.applicationsCount).toBe(1);
      expect(getRes.data.viewsCount).toBe(1);
      expect(getRes.data.author).not.toHaveProperty('skills');
    });
  });

  describe('task views count testing', () => {
    it('should count a unique authorized view and ignore guests and hidden drafts', async () => {
      const client = await joinAndLogin(UserRole.Client);
      const freelancer = await joinAndLogin(UserRole.Freelancer);
      const other = await joinAndLogin(UserRole.Client);
      const categoriesRes = await axios.get('/api/task-categories');

      expect(categoriesRes.status).toBe(200);

      const [category] = categoriesRes.data;
      const openRes = await axios.post(
        '/api/tasks',
        { ...createTaskBody(category.id), status: TaskStatus.Open },
        { headers: { Cookie: client.sessionCookie } },
      );
      const draftRes = await axios.post(
        '/api/tasks',
        createTaskBody(category.id),
        { headers: { Cookie: client.sessionCookie } },
      );

      expect(openRes.status).toBe(201);
      expect(draftRes.status).toBe(201);

      const { id: openId } = openRes.data;
      const { id: draftId } = draftRes.data;
      const ownerOpenRes = await axios.get(`/api/tasks/${openId}`, {
        headers: { Cookie: client.sessionCookie },
      });

      expect(ownerOpenRes.status).toBe(200);
      expect(ownerOpenRes.data.viewsCount).toBe(0);

      const guestRes = await axios.get(`/api/tasks/${openId}`);

      expect(guestRes.status).toBe(200);
      expect(guestRes.data.viewsCount).toBe(0);

      const firstRes = await axios.get(`/api/tasks/${openId}`, {
        headers: { Cookie: freelancer.sessionCookie },
      });
      const secondRes = await axios.get(`/api/tasks/${openId}`, {
        headers: { Cookie: freelancer.sessionCookie },
      });

      expect(firstRes.status).toBe(200);
      expect(firstRes.data.viewsCount).toBe(1);

      const listRes = await axios.get(`/api/tasks?limit=${PAGINATION_MAX_LIMIT}`);
      const listed = listRes.data.items.find((task: { id: string }) => task.id === openId);
      const myRes = await axios.get(`/api/tasks/my?limit=${PAGINATION_MAX_LIMIT}`, {
        headers: { Cookie: client.sessionCookie },
      });
      const mine = myRes.data.items.find((task: { id: string }) => task.id === openId);

      expect(listRes.status).toBe(200);
      expect(listed.viewsCount).toBe(1);
      expect(myRes.status).toBe(200);
      expect(mine.viewsCount).toBe(1);
      expect(secondRes.status).toBe(200);
      expect(secondRes.data.viewsCount).toBe(1);

      const hiddenRes = await axios.get(`/api/tasks/${draftId}`, {
        headers: { Cookie: other.sessionCookie },
      });
      const ownerRes = await axios.get(`/api/tasks/${draftId}`, {
        headers: { Cookie: client.sessionCookie },
      });

      expect(hiddenRes.status).toBe(404);
      expect(hiddenRes.data.message).toBe(`Задача с "${draftId}" не найдена`);
      expect(ownerRes.status).toBe(200);
      expect(ownerRes.data.viewsCount).toBe(0);
    });
  });

  describe('customer stats', () => {
    it('should count own tasks and pending applications on open tasks only', async () => {
      const client = await joinAndLogin(UserRole.Client);
      const other = await joinAndLogin(UserRole.Client);
      const freelancer = await joinAndLogin(UserRole.Freelancer);
      const categoryId = await axios.get('/api/task-categories').then((response) => {
        expect(response.status).toBe(200);

        const [category] = response.data;

        return category.id as string;
      });

      const emptyRes = await axios.get('/api/tasks/stats', {
        headers: { Cookie: client.sessionCookie },
      });

      expect(emptyRes.status).toBe(200);
      expect(emptyRes.data).toEqual({
        open: 0,
        closed: 0,
        draft: 0,
        pendingApplications: 0,
      });

      const openRes = await axios.post(
        '/api/tasks',
        { ...createTaskBody(categoryId), status: TaskStatus.Open },
        { headers: { Cookie: client.sessionCookie } },
      );
      const closingRes = await axios.post(
        '/api/tasks',
        { ...createTaskBody(categoryId), status: TaskStatus.Open },
        { headers: { Cookie: client.sessionCookie } },
      );
      const closedCreateRes = await axios.post(
        '/api/tasks',
        { ...createTaskBody(categoryId), status: TaskStatus.Open },
        { headers: { Cookie: client.sessionCookie } },
      );
      const closedRes = await axios.patch(
        `/api/tasks/${closedCreateRes.data.id}`,
        { status: TaskStatus.Closed },
        { headers: { Cookie: client.sessionCookie } },
      );
      const draftRes = await axios.post(
        '/api/tasks',
        createTaskBody(categoryId),
        { headers: { Cookie: client.sessionCookie } },
      );
      const otherOpenRes = await axios.post(
        '/api/tasks',
        { ...createTaskBody(categoryId), status: TaskStatus.Open },
        { headers: { Cookie: other.sessionCookie } },
      );

      expect(openRes.status).toBe(201);
      expect(closingRes.status).toBe(201);
      expect(closedCreateRes.status).toBe(201);
      expect(closedRes.status).toBe(200);
      expect(closedRes.data.status).toBe(TaskStatus.Closed);
      expect(draftRes.status).toBe(201);
      expect(draftRes.data.status).toBe(TaskStatus.Draft);
      expect(otherOpenRes.status).toBe(201);

      const pendingOnOpenRes = await axios.post(
        '/api/task-applications',
        { taskId: openRes.data.id, message: 'Отклик на открытую задачу' },
        { headers: { Cookie: freelancer.sessionCookie } },
      );
      const pendingOnClosingRes = await axios.post(
        '/api/task-applications',
        { taskId: closingRes.data.id, message: 'Отклик на задачу, которую закроют' },
        { headers: { Cookie: freelancer.sessionCookie } },
      );

      expect(pendingOnOpenRes.status).toBe(201);
      expect(pendingOnClosingRes.status).toBe(201);

      const closeRes = await axios.patch(
        `/api/tasks/${closingRes.data.id}`,
        { status: TaskStatus.Closed },
        { headers: { Cookie: client.sessionCookie } },
      );

      expect(closeRes.status).toBe(200);
      expect(closeRes.data.status).toBe(TaskStatus.Closed);

      const statsRes = await axios.get('/api/tasks/stats', {
        headers: { Cookie: client.sessionCookie },
      });

      expect(statsRes.status).toBe(200);
      expect(statsRes.data).toEqual({
        open: 1,
        closed: 2,
        draft: 1,
        pendingApplications: 1,
      });

      const otherStatsRes = await axios.get('/api/tasks/stats', {
        headers: { Cookie: other.sessionCookie },
      });

      expect(otherStatsRes.status).toBe(200);
      expect(otherStatsRes.data).toEqual({
        open: 1,
        closed: 0,
        draft: 0,
        pendingApplications: 0,
      });

      const freelancerRes = await axios.get('/api/tasks/stats', {
        headers: { Cookie: freelancer.sessionCookie },
      });

      expect(freelancerRes.status).toBe(403);
      expect(freelancerRes.data.message).toBe(
        'Смотреть статистику задач может только заказчик',
      );

      const guestRes = await axios.get('/api/tasks/stats');

      expect(guestRes.status).toBe(401);
    });
  });

  describe('list: search', () => {
    const token = `Srch${Date.now().toString(36)}`;
    const title = `${token}${'я'.repeat(TASK_SEARCH_MAX_LENGTH)}`.slice(0, TASK_SEARCH_MAX_LENGTH);
    const draftToken = `${token}draft`;
    let sessionCookie: string;
    let categoryId: string;
    let openTaskId: string;
    let draftTaskId: string;

    it('setup: should create an open task and a draft', async () => {
      const client = await joinAndLogin(UserRole.Client);
      const categoriesRes = await axios.get('/api/task-categories');

      expect(categoriesRes.status).toBe(200);

      const [category] = categoriesRes.data;
      sessionCookie = client.sessionCookie;
      categoryId = category.id;

      const openRes = await axios.post(
        '/api/tasks',
        {
          ...createTaskBody(categoryId),
          title,
          status: TaskStatus.Open,
        },
        { headers: { Cookie: sessionCookie } },
      );
      const draftRes = await axios.post(
        '/api/tasks',
        {
          ...createTaskBody(categoryId),
          title: `${draftToken} черновик`,
          status: TaskStatus.Draft,
        },
        { headers: { Cookie: sessionCookie } },
      );

      expect(openRes.status).toBe(201);
      expect(draftRes.status).toBe(201);
      openTaskId = openRes.data.id;
      draftTaskId = draftRes.data.id;
    });

    it('list: should find an open task by a title fragment in another case', async () => {
      const listRes = await axios.get('/api/tasks', {
        params: { search: token.toLowerCase() },
      });
      const found = listRes.data.items.find((task: { id: string }) => task.id === openTaskId);

      expect(listRes.status).toBe(200);
      expect(found).toMatchObject({ id: openTaskId, status: TaskStatus.Open });
    });

    it('list: should not treat a percent sign as a match-all pattern', async () => {
      const allRes = await axios.get('/api/tasks');
      const percentRes = await axios.get('/api/tasks', { params: { search: '%' } });

      expect(percentRes.status).toBe(200);
      expect(percentRes.data.total).toBeLessThan(allRes.data.total);
    });

    it('list: should ignore a blank search', async () => {
      const allRes = await axios.get('/api/tasks');
      const blankRes = await axios.get('/api/tasks', { params: { search: '   ' } });

      expect(blankRes.status).toBe(200);
      expect(blankRes.data.total).toBe(allRes.data.total);
    });

    it('list: should cut a long search and keep the status filter', async () => {
      const listRes = await axios.get('/api/tasks', {
        params: {
          search: `${title}хвост`,
          status: TaskStatus.Open,
        },
      });

      expect(listRes.status).toBe(200);
      expect(
        listRes.data.items.every(
          (task: { status: TaskStatus }) => task.status === TaskStatus.Open,
        ),
      ).toBe(true);
      expect(listRes.data.items.some((task: { id: string }) => task.id === openTaskId)).toBe(true);
    });

    it('my: should find a draft for the owner and hide it from the public list', async () => {
      const myRes = await axios.get('/api/tasks/my', {
        params: { search: draftToken },
        headers: { Cookie: sessionCookie },
      });
      const publicRes = await axios.get('/api/tasks', {
        params: { search: draftToken },
      });

      expect(myRes.status).toBe(200);
      expect(myRes.data.items.some((task: { id: string }) => task.id === draftTaskId)).toBe(true);
      expect(publicRes.status).toBe(200);
      expect(publicRes.data.total).toBe(0);
    });
  });
});
