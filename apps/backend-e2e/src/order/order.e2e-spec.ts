import axios from 'axios';
import {
  OrderStatus,
  PAGINATION_DEFAULT_LIMIT,
  PAGINATION_DEFAULT_PAGE,
  PAGINATION_MAX_LIMIT,
  UserRole,
} from '@freelance-platform/shared-types';
import { joinAndLogin } from '../support/users';

const UNKNOWN_ORDER_ID = '6d1f2a35-7c4b-4e8a-9f10-2b3c4d5e6f01';

describe('Order module e2e testing', () => {
  describe('access', () => {
    it('list: should reject a guest', async () => {
      const response = await axios.get('/api/orders');

      expect(response.status).toBe(401);
    });

    it('get: should reject a guest', async () => {
      const response = await axios.get(`/api/orders/${UNKNOWN_ORDER_ID}`);

      expect(response.status).toBe(401);
    });
  });

  describe('list', () => {
    let client: { userId: string; sessionCookie: string };
    let freelancer: { userId: string; sessionCookie: string };

    it('join and login: should authorize client and freelancer', async () => {
      client = await joinAndLogin(UserRole.Client);
      freelancer = await joinAndLogin(UserRole.Freelancer);
    });

    it('client: should return an empty page with default pagination', async () => {
      const response = await axios.get('/api/orders', {
        headers: { Cookie: client.sessionCookie },
      });

      expect(response.status).toBe(200);
      expect(response.data).toEqual({
        items: [],
        total: 0,
        page: PAGINATION_DEFAULT_PAGE,
        limit: PAGINATION_DEFAULT_LIMIT,
      });
    });

    it('freelancer: should return an empty page with default pagination', async () => {
      const response = await axios.get('/api/orders', {
        headers: { Cookie: freelancer.sessionCookie },
      });

      expect(response.status).toBe(200);
      expect(response.data).toEqual({
        items: [],
        total: 0,
        page: PAGINATION_DEFAULT_PAGE,
        limit: PAGINATION_DEFAULT_LIMIT,
      });
    });

    it('filter: should accept status and pagination', async () => {
      const response = await axios.get('/api/orders', {
        headers: { Cookie: client.sessionCookie },
        params: { status: OrderStatus.InProgress, page: 2, limit: 5 },
      });

      expect(response.status).toBe(200);
      expect(response.data).toEqual({ items: [], total: 0, page: 2, limit: 5 });
    });

    it('filter: should reject an unknown status', async () => {
      const response = await axios.get('/api/orders', {
        headers: { Cookie: client.sessionCookie },
        params: { status: 'archived' },
      });

      expect(response.status).toBe(400);
    });

    it('filter: should reject a limit greater than the max', async () => {
      const response = await axios.get('/api/orders', {
        headers: { Cookie: freelancer.sessionCookie },
        params: { limit: PAGINATION_MAX_LIMIT + 1 },
      });

      expect(response.status).toBe(400);
    });

    it('get: should reject an invalid id', async () => {
      const response = await axios.get('/api/orders/not-a-uuid', {
        headers: { Cookie: client.sessionCookie },
      });

      expect(response.status).toBe(400);
    });

    it('get: should return 404 for an unknown order', async () => {
      const response = await axios.get(`/api/orders/${UNKNOWN_ORDER_ID}`, {
        headers: { Cookie: freelancer.sessionCookie },
      });

      expect(response.status).toBe(404);
      expect(response.data.message).toBe(`Заказ с "${UNKNOWN_ORDER_ID}" не найден`);
    });
  });
});
