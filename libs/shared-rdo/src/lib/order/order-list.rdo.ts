import { Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { OrderRdo } from './order.rdo';

export class OrderListRdo {
  @Expose()
  @Type(() => OrderRdo)
  @ApiProperty({
    description: 'Заказы текущей страницы',
    type: OrderRdo,
    isArray: true,
  })
  items!: OrderRdo[];

  @Expose()
  @ApiProperty({
    description: 'Общее количество заказов с учетом фильтров',
    example: 12,
  })
  total!: number;

  @Expose()
  @ApiProperty({
    description: 'Номер текущей страницы',
    example: 1,
  })
  page!: number;

  @Expose()
  @ApiProperty({
    description: 'Количество заказов на странице',
    example: 20,
  })
  limit!: number;
}
