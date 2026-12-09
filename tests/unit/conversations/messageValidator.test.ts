import { describe, expect, it } from 'vitest';
import { AppError } from '../../../src/errors/app.error.js';
import { parseMessageMediaType, validateImageBytes } from '../../../src/validators/conversations/conversation.validator.js';

describe('conversation image validation', () => {
  it('accepts only supported image media types', () => {
    expect(parseMessageMediaType('image/jpeg')).toBe('image/jpeg');
    expect(parseMessageMediaType('image/png')).toBe('image/png');
    expect(parseMessageMediaType('image/webp')).toBe('image/webp');
    expect(() => parseMessageMediaType('text/html')).toThrow(AppError);
  });

  it('checks image signatures and byte bounds rather than trusting upload MIME', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, ...Array(9).fill(0)]);
    validateImageBytes(jpeg, 'image/jpeg');
    expect(() => validateImageBytes(Buffer.alloc(12), 'image/jpeg')).toThrow(AppError);
    expect(() => validateImageBytes(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png')).toThrow(AppError);
  });
});
