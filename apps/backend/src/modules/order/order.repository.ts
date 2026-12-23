import { Injectable } from '@nestjs/common';
import {
  OrderDbRow,
  OrderEntity,
  OrderStatus,
  PAGINATION_DEFAULT_LIMIT,
  PAGINATION_DEFAULT_PAGE,
  PaginationResult,
} from '@freelance-platform/shared-types';
import { DatabaseClient } from '../../database/database.client';

const ORDER_COLUMNS = `
            orders.id AS id,
            orders.task_id AS task_id,
            orders.application_id AS application_id,
            orders.customer_id AS customer_id,
            orders.performer_id AS performer_id,
            orders.price AS price,
            orders.deadline AS deadline,
            orders.status AS status,
            orders.submit_comment AS submit_comment,
            orders.revision_comment AS revision_comment,
            orders.cancel_requested_by AS cancel_requested_by,
            orders.cancel_reason AS cancel_reason,
            orders.cancel_requested_at AS cancel_requested_at,
            orders.confirmed_at AS confirmed_at,
            orders.finished_at AS finished_at,
            orders.created_at AS created_at,
            orders.updated_at AS updated_at,
            tasks.title AS task_title,
            tasks.budget_min AS task_budget_min,
            tasks.budget_max AS task_budget_max,
            tasks.deadline AS task_deadline,
            tasks.execution_type AS task_execution_type,
            tasks.category_id AS task_category_id,
            author.id AS author_id,
            author.email AS author_email,
            author.first_name AS author_first_name,
            author.last_name AS author_last_name,
            author.role AS author_role,
            author.created_at AS author_created_at,
            performer.email AS performer_email,
            performer.first_name AS performer_first_name,
            performer.last_name AS performer_last_name,
            performer.role AS performer_role,
            performer.created_at AS performer_created_at`;

const ORDER_JOIN = `
        INNER JOIN tasks ON tasks.id = orders.task_id
        INNER JOIN users AS author ON author.id = orders.customer_id
        INNER JOIN users AS performer ON performer.id = orders.performer_id`;

type OrderCountRow = {
  total: string;
};

type OrderPageQuery = {
  customerId?: string;
  performerId?: string;
  status?: OrderStatus;
  page?: number;
  limit?: number;
};

@Injectable()
export class OrderRepository {
  constructor(private readonly database: DatabaseClient) {}

  async findById(id: string): Promise<OrderEntity | null> {
    const { rows } = await this.database.query<OrderDbRow>(
      `
        SELECT
            ${ORDER_COLUMNS}
        FROM orders
        ${ORDER_JOIN}
        WHERE orders.id = $1
      `,
      [id],
    );

    const [row] = rows;

    if (!row) {
      return null;
    }

    return OrderEntity.fromDb(row);
  }

  async findPage(query: OrderPageQuery): Promise<PaginationResult<OrderEntity>> {
    const {
      customerId,
      performerId,
      status,
      page = PAGINATION_DEFAULT_PAGE,
      limit = PAGINATION_DEFAULT_LIMIT,
    } = query;
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (customerId !== undefined) {
      values.push(customerId);
      conditions.push(`orders.customer_id = $${values.length}`);
    }

    if (performerId !== undefined) {
      values.push(performerId);
      conditions.push(`orders.performer_id = $${values.length}`);
    }

    if (status !== undefined) {
      values.push(status);
      conditions.push(`orders.status = $${values.length}`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';
    const offset = (page - 1) * limit;
    const selectValues = [...values, limit, offset];
    const limitPlaceholder = `$${selectValues.length - 1}`;
    const offsetPlaceholder = `$${selectValues.length}`;

    const [ordersResult, countResult] = await Promise.all([
      this.database.query<OrderDbRow>(
        `
          SELECT
            ${ORDER_COLUMNS}
          FROM orders
          ${ORDER_JOIN}
          ${whereClause}
          ORDER BY orders.created_at DESC, orders.id DESC
          LIMIT ${limitPlaceholder}
          OFFSET ${offsetPlaceholder}
        `,
        selectValues,
      ),
      this.database.query<OrderCountRow>(
        `
          SELECT COUNT(*) AS total
          FROM orders
          ${whereClause}
        `,
        values,
      ),
    ]);

    const [countRow] = countResult.rows;

    return {
      items: ordersResult.rows.map((row: OrderDbRow) => OrderEntity.fromDb(row)),
      total: Number(countRow?.total ?? 0),
      page,
      limit,
    };
  }
}
