import { NotFoundException } from '@nestjs/common';
import { FindOrdersQueryDto } from '@freelance-platform/shared-dto';
import {
  AuthUserPayload,
  OrderEntity,
  OrderStatus,
  PAGINATION_DEFAULT_LIMIT,
  PAGINATION_DEFAULT_PAGE,
  TaskEntity,
  UserEntity,
  UserRole,
} from '@freelance-platform/shared-types';
import { ReviewService } from '../review/review.service';
import { OrderRepository } from './order.repository';
import { OrderService } from './order.service';

describe('OrderService testing', () => {
  let orderRepository: {
    findById: ReturnType<typeof vi.fn>;
    findPage: ReturnType<typeof vi.fn>;
  };
  let reviewService: {
    getStatsByUserIds: ReturnType<typeof vi.fn>;
  };
  let service: OrderService;

  const customerId = 'c8ae551b-9c3f-4781-a99d-4c81de40ab91';
  const performerId = '74412729-b4eb-4d88-b64b-a3b3446db2d5';
  const outsiderId = '3a97706c-73df-4346-b252-089db7b081b0';
  const orderId = '6d1f2a35-7c4b-4e8a-9f10-2b3c4d5e6f01';

  function authUserOf(id: string, role: UserRole): AuthUserPayload {
    return {
      user: new UserEntity({
        id,
        email: `${id}@example.com`,
        firstName: 'Test',
        role,
        createdAt: new Date('2026-12-20'),
        updatedAt: new Date('2026-12-20'),
      }),
      sessionId: '8dbbc21d-ed8c-4b11-ba3d-4dcfa0d1660b',
      token: 'test-token',
    };
  }

  function orderWithParticipants(): OrderEntity {
    const order = new OrderEntity({
      id: orderId,
      taskId: 'ae1c453f-b666-443f-af9d-26ce1be4a268',
      applicationId: '5c8e1a97-0a01-4b62-8d11-7e9f0a1b2c01',
      customerId,
      performerId,
      price: 18000,
      deadline: new Date('2026-12-30'),
      status: OrderStatus.InProgress,
      createdAt: new Date('2026-12-20'),
      updatedAt: new Date('2026-12-20'),
    });
    order.task = new TaskEntity({ id: order.taskId, title: 'Разработка лендинга' });
    order.task.author = new UserEntity({ id: customerId, firstName: 'Иван' });
    order.performer = new UserEntity({ id: performerId, firstName: 'Петр' });

    return order;
  }

  function queryOf(payload: Partial<FindOrdersQueryDto> = {}): FindOrdersQueryDto {
    return Object.assign(new FindOrdersQueryDto(), payload);
  }

  const clientAuthUser = authUserOf(customerId, UserRole.Client);
  const freelancerAuthUser = authUserOf(performerId, UserRole.Freelancer);

  beforeEach(() => {
    orderRepository = {
      findById: vi.fn(),
      findPage: vi.fn().mockImplementation(async ({ page, limit }) => ({
        items: [orderWithParticipants()],
        total: 1,
        page,
        limit,
      })),
    };
    reviewService = {
      getStatsByUserIds: vi.fn().mockResolvedValue([
        { userId: customerId, rating: 4.8, reviewsCount: 5 },
      ]),
    };
    service = new OrderService(
      orderRepository as unknown as OrderRepository,
      reviewService as unknown as ReviewService,
    );
  });

  describe('findAll', () => {
    it('should read customer orders for a client with default pagination', async () => {
      const result = await service.findAll(queryOf(), clientAuthUser);

      expect(orderRepository.findPage).toHaveBeenCalledWith({
        customerId,
        status: undefined,
        page: PAGINATION_DEFAULT_PAGE,
        limit: PAGINATION_DEFAULT_LIMIT,
      });
      expect(result.total).toBe(1);
      expect(result.items).toHaveLength(1);
    });

    it('should read performer orders for a freelancer with status and pagination', async () => {
      await service.findAll(
        queryOf({ status: OrderStatus.Completed, page: 2, limit: 5 }),
        freelancerAuthUser,
      );

      expect(orderRepository.findPage).toHaveBeenCalledWith({
        performerId,
        status: OrderStatus.Completed,
        page: 2,
        limit: 5,
      });
    });

    it('should attach review stats to the customer and the performer', async () => {
      const { items: [order] } = await service.findAll(queryOf(), clientAuthUser);

      expect(reviewService.getStatsByUserIds).toHaveBeenCalledWith([customerId, performerId]);
      expect(order.task?.author).toMatchObject({ rating: 4.8, reviewsCount: 5 });
      expect(order.performer).toMatchObject({ rating: 0, reviewsCount: 0 });
    });

    it('should not request review stats for an empty page', async () => {
      orderRepository.findPage.mockResolvedValue({
        items: [],
        total: 0,
        page: PAGINATION_DEFAULT_PAGE,
        limit: PAGINATION_DEFAULT_LIMIT,
      });

      const result = await service.findAll(queryOf(), freelancerAuthUser);

      expect(result.items).toEqual([]);
      expect(reviewService.getStatsByUserIds).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return the order to the customer', async () => {
      orderRepository.findById.mockResolvedValue(orderWithParticipants());

      const result = await service.findOne(orderId, clientAuthUser);

      expect(orderRepository.findById).toHaveBeenCalledWith(orderId);
      expect(result.id).toBe(orderId);
      expect(result.task?.author?.rating).toBe(4.8);
    });

    it('should return the order to the performer', async () => {
      orderRepository.findById.mockResolvedValue(orderWithParticipants());

      const result = await service.findOne(orderId, freelancerAuthUser);

      expect(result.id).toBe(orderId);
    });

    it('should hide the order from a user who is not a participant', async () => {
      orderRepository.findById.mockResolvedValue(orderWithParticipants());

      await expect(
        service.findOne(orderId, authUserOf(outsiderId, UserRole.Freelancer)),
      ).rejects.toThrow(NotFoundException);
      expect(reviewService.getStatsByUserIds).not.toHaveBeenCalled();
    });

    it('should throw not found when the order does not exist', async () => {
      orderRepository.findById.mockResolvedValue(null);

      await expect(service.findOne(orderId, clientAuthUser)).rejects.toThrow(
        `Заказ с "${orderId}" не найден`,
      );
    });
  });
});
