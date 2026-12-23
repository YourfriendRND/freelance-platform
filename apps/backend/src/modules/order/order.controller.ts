import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { FindOrdersQueryDto } from '@freelance-platform/shared-dto';
import { OrderListRdo, OrderRdo } from '@freelance-platform/shared-rdo';
import { AuthUserPayload } from '@freelance-platform/shared-types';
import { fillRdo } from '../../common/fill-rdo';
import { AuthCheck } from '../auth/decorators/auth-check.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OrderService } from './order.service';

@ApiTags('Заказы')
@AuthCheck()
@ApiUnauthorizedResponse({
  description: 'Сессия не найдена, cookie отсутствует или сессия просрочена',
  example: {
    statusCode: 401,
    message: 'Пользователь не авторизован. Cookie не найден',
    error: 'Unauthorized',
  },
})
@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get()
  @ApiOperation({
    summary: 'Список заказов',
    description:
      'Заказчик видит заказы по своим задачам, исполнитель — заказы, где он исполнитель. Фильтр по статусу и пагинация',
  })
  @ApiOkResponse({
    description: 'Страница заказов',
    type: OrderListRdo,
  })
  @ApiBadRequestResponse({
    description: 'Некорректные параметры запроса',
    example: {
      statusCode: HttpStatus.BAD_REQUEST,
      message: ['status must be one of the following values: pending, in_progress, on_review, completed, rejected, withdrawn, cancelled'],
      error: 'Bad Request',
    },
  })
  async findAll(
    @Query() query: FindOrdersQueryDto,
    @CurrentUser() authUser: AuthUserPayload,
  ): Promise<OrderListRdo> {
    const orders = await this.orderService.findAll(query, authUser);

    return fillRdo(OrderListRdo, orders);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Заказ по id',
    description: 'Заказ доступен только его участникам: заказчику и исполнителю',
  })
  @ApiOkResponse({
    description: 'Данные заказа',
    type: OrderRdo,
  })
  @ApiBadRequestResponse({
    description: 'Некорректный идентификатор заказа',
    example: {
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'Validation failed (uuid is expected)',
      error: 'Bad Request',
    },
  })
  @ApiNotFoundResponse({
    description: 'Заказ не найден или пользователь не участник заказа',
    example: {
      statusCode: 404,
      message: 'Заказ с "6d1f2a35-7c4b-4e8a-9f10-2b3c4d5e6f01" не найден',
      error: 'Not Found',
    },
  })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() authUser: AuthUserPayload,
  ): Promise<OrderRdo> {
    const order = await this.orderService.findOne(id, authUser);

    return fillRdo(OrderRdo, order);
  }
}
