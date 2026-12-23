import { IEntity } from '../abstract/entity';
import { OrderStatus } from './order-status';

export interface IOrder extends IEntity {
  taskId: string;
  applicationId: string;
  customerId: string;
  performerId: string;
  price: number;
  deadline: Date;
  status: OrderStatus;
  submitComment: string | null;
  revisionComment: string | null;
  cancelRequestedBy: string | null;
  cancelReason: string | null;
  cancelRequestedAt: Date | null;
  confirmedAt: Date | null;
  finishedAt: Date | null;
}
