import { OrderStatus } from './order-status';

export type FindOrdersQuery = {
  status?: OrderStatus;
  page?: number;
  limit?: number;
};
