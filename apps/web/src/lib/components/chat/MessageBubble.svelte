<script lang="ts">
	import type { Message } from '../../api/messagesApi.js';
	let { message, own, onReply }: { message: Message; own: boolean; onReply: (message: Message) => void } = $props();
</script>

<article class:own class="bubble" aria-label={`${own ? 'Your message' : message.senderName ?? 'Message'}, ${new Date(message.createdAt).toLocaleString()}`}>
	{#if message.replyTo}
		<div class="reply-context"><strong>{message.replyTo.senderName ?? 'Reply'}</strong><span>{message.replyTo.content ?? 'Image'}</span></div>
	{/if}
	{#each message.attachments as attachment (attachment.id)}
		<img class="attachment" src={attachment.url} alt={`Image shared: ${attachment.fileName}`} loading="lazy" />
		<small class="expiry">Image available until {new Date(attachment.expiresAt).toLocaleDateString()}</small>
	{/each}
	{#if message.content}<p>{message.content}</p>{/if}
	<footer>
		<time datetime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>
		<button type="button" aria-label="Reply to message" onclick={() => onReply(message)}>Reply</button>
	</footer>
</article>

<style>
	.bubble{width:fit-content;max-width:min(78%,560px);margin:8px 0;padding:11px 13px;border:1px solid var(--border-default);border-radius:14px 14px 14px 4px;background:var(--background-surface);overflow-wrap:anywhere}.bubble.own{margin-left:auto;border-color:color-mix(in srgb,var(--action-primary) 30%,var(--border-default));border-radius:14px 14px 4px 14px;background:color-mix(in srgb,var(--action-primary) 8%,var(--background-surface))}.bubble p{margin:8px 0;white-space:pre-wrap;line-height:1.5}.bubble footer{display:flex;justify-content:flex-end;align-items:center;gap:12px;color:var(--text-muted);font-size:11px}.bubble button{padding:3px 4px;border:0;color:var(--action-primary);background:transparent;font-size:12px;cursor:pointer}.reply-context{display:grid;gap:3px;padding:7px 9px;border-left:3px solid var(--action-primary);border-radius:3px;background:var(--background-canvas);font-size:12px}.reply-context span{color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.attachment{display:block;max-width:100%;max-height:340px;margin:6px 0;border-radius:8px;object-fit:contain}.expiry{color:var(--text-muted)}
</style>