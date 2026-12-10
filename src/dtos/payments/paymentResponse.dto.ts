import { Type } from 'typebox';

export const paymentCheckoutResponse = Type.Object({
  reference: Type.String({ minLength: 1, maxLength: 200 }),
  status: Type.Union([Type.Literal('INITIALIZING'), Type.Literal('INITIALIZATION_UNKNOWN'), Type.Literal('PENDING'), Type.Literal('VERIFIED'), Type.Literal('FAILED')]),
  authorizationUrl: Type.Union([Type.String({ format: 'uri' }), Type.Null()])
});