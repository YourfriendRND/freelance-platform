export enum OrderStatus {
  Pending = 'pending',
  InProgress = 'in_progress',
  OnReview = 'on_review',
  Completed = 'completed',
  Rejected = 'rejected',
  Withdrawn = 'withdrawn',
  Cancelled = 'cancelled',
}

export const ACTIVE_ORDER_STATUSES = [
  OrderStatus.Pending,
  OrderStatus.InProgress,
  OrderStatus.OnReview,
] as const;

export type ActiveOrderStatus = (typeof ACTIVE_ORDER_STATUSES)[number];

export enum OrderStatusLabel {
  Pending = 'Ожидает подтверждения',
  InProgress = 'В работе',
  OnReview = 'На проверке',
  Completed = 'Завершен',
  Rejected = 'Отклонен исполнителем',
  Withdrawn = 'Отозван заказчиком',
  Cancelled = 'Отменен',
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, OrderStatusLabel> = {
  [OrderStatus.Pending]: OrderStatusLabel.Pending,
  [OrderStatus.InProgress]: OrderStatusLabel.InProgress,
  [OrderStatus.OnReview]: OrderStatusLabel.OnReview,
  [OrderStatus.Completed]: OrderStatusLabel.Completed,
  [OrderStatus.Rejected]: OrderStatusLabel.Rejected,
  [OrderStatus.Withdrawn]: OrderStatusLabel.Withdrawn,
  [OrderStatus.Cancelled]: OrderStatusLabel.Cancelled,
};
