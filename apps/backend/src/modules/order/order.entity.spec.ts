import {
  ACTIVE_ORDER_STATUSES,
  ORDER_STATUS_LABEL,
  OrderEntity,
  OrderStatus,
  OrderStatusLabel,
  TaskExecutionType,
  UserRole,
} from '@freelance-platform/shared-types';

describe('OrderEntity testing', () => {
  const createdAt = new Date('2026-12-20T10:00:00.000Z');
  const updatedAt = new Date('2026-12-20T10:05:00.000Z');
  const confirmedAt = new Date('2026-12-20T11:00:00.000Z');
  const deadline = new Date('2026-12-30');

  const orderRow = {
    id: '6d1f2a35-7c4b-4e8a-9f10-2b3c4d5e6f01',
    task_id: 'ae1c453f-b666-443f-af9d-26ce1be4a268',
    application_id: '5c8e1a97-0a01-4b62-8d11-7e9f0a1b2c01',
    customer_id: 'c8ae551b-9c3f-4781-a99d-4c81de40ab91',
    performer_id: '74412729-b4eb-4d88-b64b-a3b3446db2d5',
    price: 18000,
    deadline,
    status: OrderStatus.InProgress,
    submit_comment: null,
    revision_comment: 'Поправить адаптив',
    cancel_requested_by: 'c8ae551b-9c3f-4781-a99d-4c81de40ab91',
    cancel_reason: 'Изменились планы',
    cancel_requested_at: new Date('2026-12-21T09:00:00.000Z'),
    confirmed_at: confirmedAt,
    finished_at: null,
    created_at: createdAt,
    updated_at: updatedAt,
  };

  it('should map an order row to the entity and back', () => {
    const order = OrderEntity.fromDb(orderRow);

    expect(order.toObject()).toEqual({
      id: orderRow.id,
      createdAt,
      updatedAt,
      taskId: orderRow.task_id,
      applicationId: orderRow.application_id,
      customerId: orderRow.customer_id,
      performerId: orderRow.performer_id,
      price: 18000,
      deadline,
      status: OrderStatus.InProgress,
      submitComment: null,
      revisionComment: 'Поправить адаптив',
      cancelRequestedBy: orderRow.cancel_requested_by,
      cancelReason: 'Изменились планы',
      cancelRequestedAt: orderRow.cancel_requested_at,
      confirmedAt,
      finishedAt: null,
    });
    expect(order.toDb()).toEqual(orderRow);
    expect(order.task).toBeUndefined();
    expect(order.performer).toBeUndefined();
  });

  it('should attach the short task with its author from the joined columns', () => {
    const order = OrderEntity.fromDb({
      ...orderRow,
      task_title: 'Разработка лендинга',
      task_budget_min: 10000,
      task_budget_max: 25000,
      task_deadline: new Date('2026-12-31'),
      task_execution_type: TaskExecutionType.Remote,
      task_category_id: '207c5b58-c95a-4ce8-a842-aff75697379e',
      author_id: orderRow.customer_id,
      author_email: 'client@example.com',
      author_first_name: 'Иван',
      author_last_name: 'Иванов',
      author_role: UserRole.Client,
      author_created_at: createdAt,
    });

    expect(order.task).toMatchObject({
      id: orderRow.task_id,
      title: 'Разработка лендинга',
      budgetMin: 10000,
      budgetMax: 25000,
      executionType: TaskExecutionType.Remote,
      customerId: orderRow.customer_id,
    });
    expect(order.task?.author).toMatchObject({
      id: orderRow.customer_id,
      firstName: 'Иван',
      lastName: 'Иванов',
      role: UserRole.Client,
    });
  });

  it('should attach the performer from the joined columns', () => {
    const order = OrderEntity.fromDb({
      ...orderRow,
      performer_email: 'freelancer@example.com',
      performer_first_name: 'Петр',
      performer_last_name: null,
      performer_role: UserRole.Freelancer,
      performer_created_at: createdAt,
    });

    expect(order.performer).toMatchObject({
      id: orderRow.performer_id,
      email: 'freelancer@example.com',
      firstName: 'Петр',
      role: UserRole.Freelancer,
    });
    expect(order.performer?.lastName).toBeUndefined();
  });

  it('should treat only pending, in progress and on review orders as active', () => {
    expect(ACTIVE_ORDER_STATUSES).toEqual([
      OrderStatus.Pending,
      OrderStatus.InProgress,
      OrderStatus.OnReview,
    ]);
  });

  it('should provide a label for every order status', () => {
    Object.values(OrderStatus).forEach((status) => {
      expect(ORDER_STATUS_LABEL[status]).toBeDefined();
    });
    expect(ORDER_STATUS_LABEL[OrderStatus.Rejected]).toBe(OrderStatusLabel.Rejected);
  });
});
