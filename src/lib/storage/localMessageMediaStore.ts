import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { MessageMediaStore } from '../../interfaces/conversations/messageMediaStore.interface.js';

const extensionByMediaType: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};
const validKeyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export class LocalMessageMediaStore implements MessageMediaStore {
  constructor(private readonly directory = process.env.MESSAGE_MEDIA_DIRECTORY ?? path.resolve('storage/message-media')) {}

  async store(bytes: Buffer, mediaType: string): Promise<string> {
    const extension = extensionByMediaType[mediaType];
    if (!extension) throw new TypeError('Unsupported image type.');
    await mkdir(this.directory, { recursive: true, mode: 0o750 });
    const storageKey = `${randomUUID()}.${extension}`;
    const temporaryPath = path.join(path.resolve(this.directory), `.message-${randomUUID()}.tmp`);
    try {
      await writeFile(temporaryPath, bytes, { flag: 'wx', mode: 0o640 });
      await rename(temporaryPath, this.resolvePath(storageKey));
      return storageKey;
    } catch (error) {
      try {
        await rm(temporaryPath, { force: true });
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'Message image write failed and temporary file cleanup also failed.');
      }
      throw error;
    }
  }

  async read(storageKey: string): Promise<Buffer | null> {
    try {
      return await readFile(this.resolvePath(storageKey));
    } catch (error) {
      if (isMissingFile(error)) return null;
      throw error;
    }
  }

  async remove(storageKey: string): Promise<void> {
    try {
      await rm(this.resolvePath(storageKey));
    } catch (error) {
      if (!isMissingFile(error)) throw error;
    }
  }

  private resolvePath(storageKey: string): string {
    if (!validKeyPattern.test(storageKey)) throw new TypeError('Invalid message media key.');
    const resolvedDirectory = path.resolve(this.directory);
    const resolvedFile = path.resolve(resolvedDirectory, storageKey);
    if (path.dirname(resolvedFile) !== resolvedDirectory) throw new TypeError('Invalid message media path.');
    return resolvedFile;
  }
}

function isMissingFile(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}
