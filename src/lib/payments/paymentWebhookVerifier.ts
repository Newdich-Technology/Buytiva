import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyPaystackWebhookSignature(rawBody: Buffer, signature: string, secretKey: string): boolean {
  return signatureMatches(rawBody, signature, secretKey);
}

export function verifyPaystackTimestampedWebhookSignature(rawBody: Buffer, signatureHeader: string, signingSecret: string, now = Date.now()): boolean {
  const parts = signatureHeader.split(',');
  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const part of parts) {
    const [key, value] = part.trim().split('=', 2);
    if (key === 't') {
      if (timestamp !== null || !value || !/^\d+$/.test(value)) return false;
      timestamp = Number(value);
    }
    if (key === 'v1' && value) signatures.push(value);
  }
  const nowSeconds = Math.floor(now / 1_000);
  if (timestamp === null || !Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > 300 || signatures.length === 0) return false;
  const signedBody = Buffer.concat([Buffer.from(`${timestamp}.`), rawBody]);
  let valid = false;
  for (const signature of signatures) valid = signatureMatches(signedBody, signature, signingSecret) || valid;
  return valid;
}

function signatureMatches(rawBody: Buffer, signature: string, secret: string): boolean {
  if (!/^[\da-f]{128}$/i.test(signature)) return false;
  const expected = createHmac('sha512', secret).update(rawBody).digest();
  const provided = Buffer.from(signature, 'hex');
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}