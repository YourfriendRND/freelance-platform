import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FindOrdersQueryDto } from '@freelance-platform/shared-dto';
import {
  OrderStatus,
  PAGINATION_DEFAULT_LIMIT,
  PAGINATION_DEFAULT_PAGE,
  PAGINATION_MAX_LIMIT,
} from '@freelance-platform/shared-types';

function dtoFrom(payload: Record<string, unknown>): FindOrdersQueryDto {
  return plainToInstance(FindOrdersQueryDto, payload);
}

describe('FindOrdersQueryDto testing', () => {
  it('should use default pagination without status', async () => {
    const dto = dtoFrom({});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.status).toBeUndefined();
    expect(dto.page).toBe(PAGINATION_DEFAULT_PAGE);
    expect(dto.limit).toBe(PAGINATION_DEFAULT_LIMIT);
  });

  it('should accept every order status', async () => {
    for (const status of Object.values(OrderStatus)) {
      const errors = await validate(dtoFrom({ status }));

      expect(errors).toHaveLength(0);
    }
  });

  it('should reject an unknown status', async () => {
    const errors = await validate(dtoFrom({ status: 'archived' }));

    expect(errors.length).toBeGreaterThan(0);
  });

  it('should transform page and limit to numbers', async () => {
    const dto = dtoFrom({ page: '2', limit: '10' });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(10);
  });

  it('should reject a page less than one', async () => {
    const errors = await validate(dtoFrom({ page: '0' }));

    expect(errors.length).toBeGreaterThan(0);
  });

  it('should reject a limit greater than the max', async () => {
    const errors = await validate(dtoFrom({ limit: String(PAGINATION_MAX_LIMIT + 1) }));

    expect(errors.length).toBeGreaterThan(0);
  });
});
