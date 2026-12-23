import { OrderListRdo, OrderRdo } from '@freelance-platform/shared-rdo';
import {
  OrderEntity,
  OrderStatus,
  TaskExecutionType,
  UserRole,
} from '@freelance-platform/shared-types';
import { fillRdo } from '../../common/fill-rdo';

describe('OrderRdo testing', () => {
  const createdAt = new Date('2026-12-20T10:00:00.000Z');
  const updatedAt = new Date('2026-12-20T11:00:00.000Z');
  const deadline = new Date('2026-12-30');
  const customerId = 'c8ae551b-9c3f-4781-a99d-4c81de40ab91';
  const performerId = '74412729-b4eb-4d88-b64b-a3b3446db2d5';
  const taskId = 'ae1c453f-b666-443f-af9d-26ce1be4a268';

  function orderWithRelations(): OrderEntity {
    const order = OrderEntity.fromDb({
      id: '6d1f2a35-7c4b-4e8a-9f10-2b3c4d5e6f01',
      task_id: taskId,
      application_id: '5c8e1a97-0a01-4b62-8d11-7e9f0a1b2c01',
      customer_id: customerId,
      performer_id: performerId,
      price: 18000,
      deadline,
      status: OrderStatus.Pending,
      submit_comment: null,
      revision_comment: null,
      cancel_requested_by: null,
      cancel_reason: null,
      cancel_requested_at: null,
      confirmed_at: null,
      finished_at: null,
      created_at: createdAt,
      updated_at: updatedAt,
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
      performer_last_name: 'Петров',
      performer_role: UserRole.Freelancer,
      performer_created_at: createdAt,
    });

    if (order.performer) {
      order.performer.password = 'secret-hash';
      order.performer.rating = 4.5;
      order.performer.reviewsCount = 2;
    }

    return order;
  }

  it('should expose order fields with null values for empty columns', () => {
    const result = fillRdo(OrderRdo, orderWithRelations());

    expect(result).toMatchObject({
      id: '6d1f2a35-7c4b-4e8a-9f10-2b3c4d5e6f01',
      taskId,
      applicationId: '5c8e1a97-0a01-4b62-8d11-7e9f0a1b2c01',
      customerId,
      performerId,
      price: 18000,
      deadline,
      status: OrderStatus.Pending,
      submitComment: null,
      revisionComment: null,
      cancelRequestedBy: null,
      cancelReason: null,
      cancelRequestedAt: null,
      confirmedAt: null,
      finishedAt: null,
      createdAt,
      updatedAt,
    });
  });

  it('should expose the short task with the customer as author', () => {
    const result = fillRdo(OrderRdo, orderWithRelations());

    expect(result.task).toMatchObject({
      id: taskId,
      title: 'Разработка лендинга',
      budgetMin: 10000,
      budgetMax: 25000,
      executionType: TaskExecutionType.Remote,
    });
    expect(result.task.author).toMatchObject({
      id: customerId,
      firstName: 'Иван',
      role: UserRole.Client,
    });
    expect(result.task.author).not.toHaveProperty('email');
    expect(result.task).not.toHaveProperty('description');
    expect(result.task).not.toHaveProperty('viewsCount');
  });

  it('should expose the performer with rating and without email and password', () => {
    const result = fillRdo(OrderRdo, orderWithRelations());

    expect(result.performer).toMatchObject({
      id: performerId,
      firstName: 'Петр',
      lastName: 'Петров',
      role: UserRole.Freelancer,
      rating: 4.5,
      reviewsCount: 2,
    });
    expect(result.performer).not.toHaveProperty('email');
    expect(result.performer).not.toHaveProperty('password');
  });

  it('should wrap orders into a paginated list', () => {
    const result = fillRdo(OrderListRdo, {
      items: [orderWithRelations()],
      total: 1,
      page: 1,
      limit: 20,
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toBeInstanceOf(OrderRdo);
    expect(result).toMatchObject({ total: 1, page: 1, limit: 20 });
  });
});
