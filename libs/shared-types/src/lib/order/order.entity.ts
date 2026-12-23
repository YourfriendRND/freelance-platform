import { Entity } from '../abstract';
import { TaskEntity } from '../task/task.entity';
import { UserEntity } from '../user/user.entity';
import { UserRole } from '../user/user-role';
import { IOrder } from './order';
import { OrderDbRow } from './order.db-row';
import { OrderStatus } from './order-status';

export class OrderEntity extends Entity<IOrder> {
  taskId!: string;
  applicationId!: string;
  customerId!: string;
  performerId!: string;
  price!: number;
  deadline!: Date;
  status!: OrderStatus;
  submitComment!: string | null;
  revisionComment!: string | null;
  cancelRequestedBy!: string | null;
  cancelReason!: string | null;
  cancelRequestedAt!: Date | null;
  confirmedAt!: Date | null;
  finishedAt!: Date | null;
  task?: TaskEntity;
  performer?: UserEntity;

  constructor(props?: Partial<IOrder>) {
    super(props);
  }

  static fromDb(row: Partial<OrderDbRow>): OrderEntity {
    const order = new OrderEntity({
      ...(row.id !== undefined && { id: row.id }),
      ...(row.task_id !== undefined && { taskId: row.task_id }),
      ...(row.application_id !== undefined && { applicationId: row.application_id }),
      ...(row.customer_id !== undefined && { customerId: row.customer_id }),
      ...(row.performer_id !== undefined && { performerId: row.performer_id }),
      ...(row.price !== undefined && { price: row.price }),
      ...(row.deadline !== undefined && { deadline: row.deadline }),
      ...(row.status !== undefined && { status: row.status as OrderStatus }),
      ...(row.submit_comment !== undefined && { submitComment: row.submit_comment }),
      ...(row.revision_comment !== undefined && { revisionComment: row.revision_comment }),
      ...(row.cancel_requested_by !== undefined && {
        cancelRequestedBy: row.cancel_requested_by,
      }),
      ...(row.cancel_reason !== undefined && { cancelReason: row.cancel_reason }),
      ...(row.cancel_requested_at !== undefined && {
        cancelRequestedAt: row.cancel_requested_at,
      }),
      ...(row.confirmed_at !== undefined && { confirmedAt: row.confirmed_at }),
      ...(row.finished_at !== undefined && { finishedAt: row.finished_at }),
      ...(row.created_at !== undefined && { createdAt: row.created_at }),
      ...(row.updated_at !== undefined && { updatedAt: row.updated_at }),
    });

    if (row.task_id !== undefined && row.task_title !== undefined) {
      order.task = TaskEntity.fromDb({
        id: row.task_id,
        title: row.task_title,
        budget_min: row.task_budget_min,
        budget_max: row.task_budget_max,
        execution_type: row.task_execution_type,
        deadline: row.task_deadline,
        category_id: row.task_category_id,
        ...(row.author_id !== undefined && { customer_id: row.author_id }),
        author_id: row.author_id,
        author_email: row.author_email,
        author_first_name: row.author_first_name,
        author_last_name: row.author_last_name,
        author_role: row.author_role,
        author_created_at: row.author_created_at,
      });
    }

    if (
      row.performer_id !== undefined &&
      row.performer_email !== undefined &&
      row.performer_first_name !== undefined &&
      row.performer_role !== undefined &&
      row.performer_created_at !== undefined
    ) {
      order.performer = new UserEntity({
        id: row.performer_id,
        email: row.performer_email,
        firstName: row.performer_first_name,
        ...(row.performer_last_name != null && { lastName: row.performer_last_name }),
        role: row.performer_role as UserRole,
        createdAt: row.performer_created_at,
      });
    }

    return order;
  }

  toDb(): Partial<OrderDbRow> {
    return {
      ...(this.id !== undefined && { id: this.id }),
      ...(this.taskId !== undefined && { task_id: this.taskId }),
      ...(this.applicationId !== undefined && { application_id: this.applicationId }),
      ...(this.customerId !== undefined && { customer_id: this.customerId }),
      ...(this.performerId !== undefined && { performer_id: this.performerId }),
      ...(this.price !== undefined && { price: this.price }),
      ...(this.deadline !== undefined && { deadline: this.deadline }),
      ...(this.status !== undefined && { status: this.status }),
      ...(this.submitComment !== undefined && { submit_comment: this.submitComment }),
      ...(this.revisionComment !== undefined && { revision_comment: this.revisionComment }),
      ...(this.cancelRequestedBy !== undefined && {
        cancel_requested_by: this.cancelRequestedBy,
      }),
      ...(this.cancelReason !== undefined && { cancel_reason: this.cancelReason }),
      ...(this.cancelRequestedAt !== undefined && {
        cancel_requested_at: this.cancelRequestedAt,
      }),
      ...(this.confirmedAt !== undefined && { confirmed_at: this.confirmedAt }),
      ...(this.finishedAt !== undefined && { finished_at: this.finishedAt }),
      ...(this.createdAt !== undefined && { created_at: this.createdAt }),
      ...(this.updatedAt !== undefined && { updated_at: this.updatedAt }),
    };
  }

  toObject(): IOrder {
    return {
      id: this.id,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      taskId: this.taskId,
      applicationId: this.applicationId,
      customerId: this.customerId,
      performerId: this.performerId,
      price: this.price,
      deadline: this.deadline,
      status: this.status,
      submitComment: this.submitComment,
      revisionComment: this.revisionComment,
      cancelRequestedBy: this.cancelRequestedBy,
      cancelReason: this.cancelReason,
      cancelRequestedAt: this.cancelRequestedAt,
      confirmedAt: this.confirmedAt,
      finishedAt: this.finishedAt,
    };
  }
}
