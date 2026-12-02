import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '../../../src/generated/prisma/client.js';
import { PrismaOrderRepository } from '../../../src/repositories/orders/order.repository.js';

describe('order cancellation safety', () => {
  it('preserves cancellation for an awaiting-payment order with no payment activity', async () => {
    const order = {
      id: 'order',
      quotationId: 'quotation',
      requestId: 'request',
      status: 'CANCELLED',
      quotation: { currency: 'NGN', totalMinor: 1n },
      createdAt: new Date(0),
      updatedAt: new Date(0),
      history: []
    };
    const findFirst = vi.fn().mockResolvedValue({
      status: 'AWAITING_PAYMENT',
      payment: null,
      paymentAttempts: []
    });
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const createHistory = vi.fn();
    const findUniqueOrThrow = vi.fn().mockResolvedValue(order);
    const tx = {
      procurementOrder: { findFirst, updateMany, findUniqueOrThrow },
      procurementOrderHistory: { create: createHistory }
    };
    const prisma = { $transaction: vi.fn((callback) => callback(tx)) } as unknown as PrismaClient;
    const repository = new PrismaOrderRepository(prisma);

    await expect(repository.transition('customer', 'CUSTOMER', 'order', {
      sources: ['AWAITING_PAYMENT'], target: 'CANCELLED', requiresVerifiedPayment: false
    })).resolves.toMatchObject({ status: 'CANCELLED' });

    expect(updateMany).toHaveBeenCalledOnce();
    expect(createHistory).toHaveBeenCalledOnce();
  });

  it('rejects cancellation while a payment attempt may still settle', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      status: 'AWAITING_PAYMENT',
      payment: null,
      paymentAttempts: [{ id: 'attempt' }]
    });
    const updateMany = vi.fn();
    const createHistory = vi.fn();
    const tx = {
      procurementOrder: { findFirst, updateMany },
      procurementOrderHistory: { create: createHistory }
    };
    const prisma = { $transaction: vi.fn((callback) => callback(tx)) } as unknown as PrismaClient;
    const repository = new PrismaOrderRepository(prisma);

    await expect(repository.transition('customer', 'CUSTOMER', 'order', {
      sources: ['AWAITING_PAYMENT'], target: 'CANCELLED', requiresVerifiedPayment: false
    })).rejects.toMatchObject({ statusCode: 409 });

    expect(updateMany).not.toHaveBeenCalled();
    expect(createHistory).not.toHaveBeenCalled();
  });
});
