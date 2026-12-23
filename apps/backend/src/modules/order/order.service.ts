import { Injectable, NotFoundException } from '@nestjs/common';
import { FindOrdersQueryDto } from '@freelance-platform/shared-dto';
import {
  AuthUserPayload,
  OrderEntity,
  PaginationResult,
  ReviewStats,
  UserRole,
} from '@freelance-platform/shared-types';
import { ReviewService } from '../review/review.service';
import { OrderRepository } from './order.repository';

@Injectable()
export class OrderService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly reviewService: ReviewService,
  ) {}

  async findAll(
    query: FindOrdersQueryDto,
    authUser: AuthUserPayload,
  ): Promise<PaginationResult<OrderEntity>> {
    const { status, page, limit } = query;
    const { user: { id: userId, role } } = authUser;
    const participant = role === UserRole.Client
      ? { customerId: userId }
      : { performerId: userId };

    const orders = await this.orderRepository.findPage({
      ...participant,
      status,
      page,
      limit,
    });

    await this.attachReviewStats(orders.items);

    return orders;
  }

  async findOne(id: string, authUser: AuthUserPayload): Promise<OrderEntity> {
    const { user: { id: userId } } = authUser;
    const order = await this.orderRepository.findById(id);

    if (!order || (order.customerId !== userId && order.performerId !== userId)) {
      throw new NotFoundException(`Заказ с "${id}" не найден`);
    }

    await this.attachReviewStats([order]);

    return order;
  }

  private async attachReviewStats(orders: OrderEntity[]): Promise<void> {
    const people = orders.flatMap((order) => [order.task?.author, order.performer]);
    const userIds = [
      ...new Set(people.flatMap((person) => (person?.id ? [person.id] : []))),
    ];

    if (!userIds.length) {
      return;
    }

    const stats = await this.reviewService.getStatsByUserIds(userIds);
    const statsByUserId = new Map<string, ReviewStats>(
      stats.map(({ userId, rating, reviewsCount }) => [userId, { rating, reviewsCount }]),
    );

    people.forEach((person) => {
      if (!person?.id) {
        return;
      }

      const current = statsByUserId.get(person.id);
      person.rating = current?.rating ?? 0;
      person.reviewsCount = current?.reviewsCount ?? 0;
    });
  }
}
