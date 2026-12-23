const UP_SQL = `
  CREATE TABLE orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE RESTRICT,
    application_id uuid NOT NULL REFERENCES task_applications(id) ON DELETE RESTRICT,
    customer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    performer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    price integer NOT NULL,
    deadline date NOT NULL,
    status varchar NOT NULL DEFAULT 'pending',
    submit_comment text,
    revision_comment text,
    cancel_requested_by uuid REFERENCES users(id) ON DELETE RESTRICT,
    cancel_reason text,
    cancel_requested_at timestamp,
    confirmed_at timestamp,
    finished_at timestamp,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now(),
    -- Цена заказа – положительное число
    CONSTRAINT orders_price_check CHECK (price > 0),
    -- Только известные статусы заказа (OrderStatus)
    CONSTRAINT orders_status_check CHECK (
      status IN ('pending', 'in_progress', 'on_review', 'completed', 'rejected', 'withdrawn', 'cancelled')
    ),
    -- Заказчик не может быть исполнителем своего заказа
    CONSTRAINT orders_participants_check CHECK (customer_id <> performer_id),
    -- Поля запроса на отмену заполнены все вместе или пусты все вместе
    CONSTRAINT orders_cancel_request_fields_check CHECK (
      (cancel_requested_by IS NULL) = (cancel_reason IS NULL)
      AND (cancel_reason IS NULL) = (cancel_requested_at IS NULL)
    ),
    -- Запрос на отмену возможен только у заказа в работе
    CONSTRAINT orders_cancel_request_status_check CHECK (
      cancel_requested_by IS NULL OR status = 'in_progress'
    ),
    -- Запросить отмену может только участник заказа
    CONSTRAINT orders_cancel_request_author_check CHECK (
      cancel_requested_by IS NULL OR cancel_requested_by IN (customer_id, performer_id)
    )
  );

  -- Из одного отклика создается не больше одного заказа
  ALTER TABLE orders ADD CONSTRAINT unique_order_application UNIQUE (application_id);
  -- Не больше одного активного заказа на задачу, защита от конкурентного принятия откликов
  CREATE UNIQUE INDEX orders_task_active_uidx ON orders (task_id)
    WHERE status IN ('pending', 'in_progress', 'on_review');
  -- Не больше одного завершенного заказа на задачу
  CREATE UNIQUE INDEX orders_task_completed_uidx ON orders (task_id)
    WHERE status = 'completed';
  -- Поиск заказов задачи
  CREATE INDEX orders_task_id_idx ON orders (task_id);
  -- Список заказов заказчика
  CREATE INDEX orders_customer_id_idx ON orders (customer_id);
  -- Список заказов исполнителя
  CREATE INDEX orders_performer_id_idx ON orders (performer_id);
`;

const DOWN_SQL = `
  DROP INDEX IF EXISTS orders_performer_id_idx;
  DROP INDEX IF EXISTS orders_customer_id_idx;
  DROP INDEX IF EXISTS orders_task_id_idx;
  DROP INDEX IF EXISTS orders_task_completed_uidx;
  DROP INDEX IF EXISTS orders_task_active_uidx;
  ALTER TABLE orders DROP CONSTRAINT IF EXISTS unique_order_application;
  DROP TABLE IF EXISTS orders;
`;

export const migration = {
  version: '20261220000001',
  checksum: 'f2a7c91e4b8d40a6b3e5d1c7a9f08e64',
  description: 'Create orders table',
  up: UP_SQL,
  down: DOWN_SQL,
};
