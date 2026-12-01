export type MessageMediaType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface MessageAttachmentView {
  id: string;
  mediaType: MessageMediaType;
  fileName: string;
  byteSize: number;
  expiresAt: string;
  url: string;
}

export interface MessageReplyView {
  id: string;
  senderId: string;
  senderName: string | null;
  content: string | null;
}

export interface MessageView {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string | null;
  clientMessageId: string;
  content: string | null;
  replyTo: MessageReplyView | null;
  attachments: MessageAttachmentView[];
  createdAt: string;
}

export interface ConversationView {
  id: string;
  requestId: string;
  otherParticipantName: string | null;
  lastMessage: MessageView | null;
  updatedAt: string;
}

export interface NewMessageInput {
  clientMessageId: string;
  content: string | null;
  replyToId: string | null;
}

export interface NewMessageAttachmentInput extends NewMessageInput {
  storageKey: string;
  mediaType: MessageMediaType;
  fileName: string;
  byteSize: number;
  expiresAt: Date;
}

export interface ExpiredMessageAttachment {
  id: string;
  storageKey: string;
}