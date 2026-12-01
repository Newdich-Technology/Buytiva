import { Type } from 'typebox';

export const paymentCheckoutParams = Type.Object({
  orderId: Type.String({ format: 'uuid' })
});