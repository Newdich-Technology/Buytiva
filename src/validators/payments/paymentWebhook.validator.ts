export interface PaystackWebhookEventInput {
  readonly eventType: string;
  readonly reference: string;
}

export function parsePaystackWebhookEvent(rawBody: Buffer): PaystackWebhookEventInput | null {
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return null;
  }
  if (!isRecord(payload) || typeof payload.event !== 'string' || payload.event.length < 1 || payload.event.length > 80 ||
    !/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)*$/.test(payload.event) || !isRecord(payload.data) ||
    typeof payload.data.reference !== 'string' || payload.data.reference.length < 1 || payload.data.reference.length > 200) return null;
  return { eventType: `PAYSTACK_${payload.event.replaceAll('.', '_').toUpperCase()}`, reference: payload.data.reference };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}