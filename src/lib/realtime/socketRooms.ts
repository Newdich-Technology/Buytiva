export function conversationSocketRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}