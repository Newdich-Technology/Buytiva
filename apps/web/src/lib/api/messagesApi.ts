export type MessageAttachment = {
	id: string;
	mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
	fileName: string;
	byteSize: number;
	expiresAt: string;
	url: string;
};

export type Message = {
	id: string;
	conversationId: string;
	senderId: string;
	senderName: string | null;
	clientMessageId: string;
	content: string | null;
	replyTo: { id: string; senderId: string; senderName: string | null; content: string | null } | null;
	attachments: MessageAttachment[];
	createdAt: string;
};

export type Conversation = {
	id: string;
	requestId: string;
	otherParticipantName: string | null;
	lastMessage: Message | null;
	updatedAt: string;
};

export type ShoppingRequestSummary = {
	id: string;
	status: string;
	createdAt: string;
	list: { title: string };
};

export function isMessage(value: unknown): value is Message {
	if (!value || typeof value !== 'object') return false;
	const message = value as Partial<Message>;
	return typeof message.id === 'string' &&
		typeof message.conversationId === 'string' &&
		typeof message.senderId === 'string' &&
		typeof message.clientMessageId === 'string' &&
		typeof message.createdAt === 'string' &&
		Array.isArray(message.attachments);
}

export function messageCacheKey(userId: string, conversationId: string): string {
	return `buytiva.messages.v2.${userId}.${conversationId}`;
}
