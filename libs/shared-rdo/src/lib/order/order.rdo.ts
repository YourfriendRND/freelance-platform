import { Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '@freelance-platform/shared-types';
import { ShortTaskRdo } from '../task/short-task.rdo';
import { PublicUserRdo } from '../user/user.rdo';

export class OrderRdo {
  @Expose()
  @ApiProperty({
    description: 'Идентификатор заказа',
    example: '6d1f2a35-7c4b-4e8a-9f10-2b3c4d5e6f01',
  })
  id!: string;

  @Expose()
  @ApiProperty({
    description: 'Идентификатор задачи',
    example: 'c49a08da-f665-4533-8b4f-ac30b5e4de19',
  })
  taskId!: string;

  @Expose()
  @ApiProperty({
    description: 'Идентификатор отклика, из которого создан заказ',
    example: 'b4252672-a116-41ee-b78c-d694b236db32',
  })
  applicationId!: string;

  @Expose()
  @ApiProperty({
    description: 'Идентификатор заказчика',
    example: 'c8ae551b-9c3f-4781-a99d-4c81de40ab91',
  })
  customerId!: string;

  @Expose()
  @ApiProperty({
    description: 'Идентификатор исполнителя',
    example: '1090cd0d-01ba-4cb6-a10d-01000136788e',
  })
  performerId!: string;

  @Expose()
  @ApiProperty({
    description: 'Цена заказа',
    example: 18000,
  })
  price!: number;

  @Expose()
  @ApiProperty({
    description: 'Срок выполнения заказа',
    example: '2026-12-30',
  })
  deadline!: Date;

  @Expose()
  @ApiProperty({
    description: 'Статус заказа',
    enum: OrderStatus,
    example: OrderStatus.InProgress,
  })
  status!: OrderStatus;

  @Expose()
  @ApiProperty({
    description: 'Последний комментарий исполнителя при сдаче работы',
    example: 'Работа готова, ссылка в описании',
    nullable: true,
  })
  submitComment!: string | null;

  @Expose()
  @ApiProperty({
    description: 'Последний комментарий заказчика при возврате на доработку',
    example: 'Поправить адаптив',
    nullable: true,
  })
  revisionComment!: string | null;

  @Expose()
  @ApiProperty({
    description: 'Идентификатор автора активного запроса на отмену',
    example: null,
    nullable: true,
  })
  cancelRequestedBy!: string | null;

  @Expose()
  @ApiProperty({
    description: 'Причина активного запроса на отмену',
    example: null,
    nullable: true,
  })
  cancelReason!: string | null;

  @Expose()
  @ApiProperty({
    description: 'Дата и время активного запроса на отмену',
    example: null,
    nullable: true,
  })
  cancelRequestedAt!: Date | null;

  @Expose()
  @ApiProperty({
    description: 'Дата и время подтверждения заказа исполнителем',
    example: '2026-12-20T11:00:00.000Z',
    nullable: true,
  })
  confirmedAt!: Date | null;

  @Expose()
  @ApiProperty({
    description: 'Дата и время перехода заказа в финальный статус',
    example: null,
    nullable: true,
  })
  finishedAt!: Date | null;

  @Expose()
  @ApiProperty({
    description: 'Дата и время создания заказа',
    example: '2026-12-20T10:00:00.000Z',
  })
  createdAt!: Date;

  @Expose()
  @ApiProperty({
    description: 'Дата и время обновления заказа',
    example: '2026-12-20T11:00:00.000Z',
  })
  updatedAt!: Date;

  @Expose()
  @Type(() => ShortTaskRdo)
  @ApiProperty({
    description: 'Краткие данные задачи, автор задачи – заказчик',
    type: ShortTaskRdo,
  })
  task!: ShortTaskRdo;

  @Expose()
  @Type(() => PublicUserRdo)
  @ApiProperty({
    description: 'Исполнитель заказа',
    type: PublicUserRdo,
  })
  performer!: PublicUserRdo;
}
