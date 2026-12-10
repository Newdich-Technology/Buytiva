export interface MessageMediaStore {
  store(bytes: Buffer, mediaType: string): Promise<string>;
  read(storageKey: string): Promise<Buffer | null>;
  remove(storageKey: string): Promise<void>;
}
