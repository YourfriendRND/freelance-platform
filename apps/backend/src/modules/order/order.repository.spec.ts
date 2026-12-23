import {
  OrderStatus,
  PAGINATION_DEFAULT_LIMIT,
  PAGINATION_DEFAULT_PAGE,
  TaskExecutionType,
  UserRole,
} from '@freelance-platform/shared-types';
import { DatabaseClient } from '../../database/database.client';
import { OrderRepository } from './order.repository';

describe('OrderRepository testing', () => {
  let database: { query: ReturnType<typeof vi.fn> };
  let repository: OrderRepository;

  const createdAt = new Date('2026-12-20T10:00:00.000Z');
  const customerId = 'c8ae551b-9c3f-4781-a99d-4c81de40ab91';
  const performerId = '74412729-b4eb-4d88-b64b-a3b3446db2d5';

  const orderRow = {
    id: '6d1f2a35-7c4b-4e8a-9f10-2b3c4d5e6f01',
    task_id: 'ae1c453f-b666-443f-af9d-26ce1be4a268',
    application_id: '5c8e1a97-0a01-4b62-8d11-7e9f0a1b2c01',
    customer_id: customerId,
    performer_id: performerId,
    price: 18000,
    deadline: new Date('2026-12-30'),
    status: OrderStatus.InProgress,
    submit_comment: null,
    revision_comment: null,
    cancel_requested_by: null,
    cancel_reason: null,
    cancel_requested_at: null,
    confirmed_at: new Date('2026-12-20T11:00:00.000Z'),
    finished_at: null,
    created_at: createdAt,
    updated_at: createdAt,
    task_title: 'Разработка лендинга',
    task_budget_min: 10000,
    task_budget_max: 25000,
    task_deadline: new Date('2026-12-31'),
    task_execution_type: TaskExecutionType.Remote,
    task_category_id: '207c5b58-c95a-4ce8-a842-aff75697379e',
    author_id: customerId,
    author_email: 'client@example.com',
    author_first_name: 'Иван',
    author_last_name: 'Иванов',
    author_role: UserRole.Client,
    author_created_at: createdAt,
    performer_email: 'freelancer@example.com',
    performer_first_name: 'Петр',
    performer_last_name: null,
    performer_role: UserRole.Freelancer,
    performer_created_at: createdAt,
  };

  beforeEach(() => {
    database = {
      query: vi.fn(),
    };
    repository = new OrderRepository(database as unknown as DatabaseClient);
  });

  describe('findById', () => {
    it('should read an order with task, customer and performer', async () => {
      database.query.mockResolvedValue({ rows: [orderRow] });

      const result = await repository.findById(orderRow.id);

      const [sql, params] = database.query.mock.calls[0];

      expect(sql).toContain('FROM orders');
      expect(sql).toContain('INNER JOIN tasks ON tasks.id = orders.task_id');
      expect(sql).toContain('INNER JOIN users AS author ON author.id = orders.customer_id');
      expect(sql).toContain('INNER JOIN users AS performer ON performer.id = orders.performer_id');
      expect(sql).toContain('WHERE orders.id = $1');
      expect(params).toEqual([orderRow.id]);
      expect(result?.id).toBe(orderRow.id);
      expect(result?.status).toBe(OrderStatus.InProgress);
      expect(result?.task?.title).toBe('Разработка лендинга');
      expect(result?.task?.author?.id).toBe(customerId);
      expect(result?.performer?.id).toBe(performerId);
    });

    it('should return null when the order is not found', async () => {
      database.query.mockResolvedValue({ rows: [] });

      const result = await repository.findById(orderRow.id);

      expect(result).toBeNull();
    });
  });

  describe('findPage', () => {
    beforeEach(() => {
      database.query
        .mockResolvedValueOnce({ rows: [orderRow] })
        .mockResolvedValueOnce({ rows: [{ total: '7' }] });
    });

    it('should filter by customer with default pagination', async () => {
      const result = await repository.findPage({ customerId });

      expect(database.query).toHaveBeenCalledTimes(2);
      const [selectCall, countCall] = database.query.mock.calls;

      expect(selectCall[0]).toContain('WHERE orders.customer_id = $1');
      expect(selectCall[0]).toContain('ORDER BY orders.created_at DESC, orders.id DESC');
      expect(selectCall[0]).toContain('LIMIT $2');
      expect(selectCall[0]).toContain('OFFSET $3');
      expect(selectCall[1]).toEqual([customerId, PAGINATION_DEFAULT_LIMIT, 0]);
      expect(countCall[0]).toContain('SELECT COUNT(*) AS total');
      expect(countCall[0]).toContain('WHERE orders.customer_id = $1');
      expect(countCall[1]).toEqual([customerId]);
      expect(result).toMatchObject({
        total: 7,
        page: PAGINATION_DEFAULT_PAGE,
        limit: PAGINATION_DEFAULT_LIMIT,
      });
      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe(orderRow.id);
    });

    it('should filter by performer and status with offset', async () => {
      await repository.findPage({
        performerId,
        status: OrderStatus.Completed,
        page: 3,
        limit: 5,
      });

      const [[sql, params], [countSql, countParams]] = database.query.mock.calls;

      expect(sql).toContain('WHERE orders.performer_id = $1 AND orders.status = $2');
      expect(sql).not.toContain('orders.customer_id = $');
      expect(sql).toContain('LIMIT $3');
      expect(sql).toContain('OFFSET $4');
      expect(params).toEqual([performerId, OrderStatus.Completed, 5, 10]);
      expect(countSql).toContain('WHERE orders.performer_id = $1 AND orders.status = $2');
      expect(countParams).toEqual([performerId, OrderStatus.Completed]);
    });

    it('should return zero total when the count row is missing', async () => {
      database.query
        .mockReset()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const result = await repository.findPage({ customerId });

      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
    });
  });
});
