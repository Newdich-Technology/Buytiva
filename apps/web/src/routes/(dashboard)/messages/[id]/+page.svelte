<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { io, type Socket } from 'socket.io-client';
	import MessageBubble from '../../../../lib/components/chat/MessageBubble.svelte';
	import { isMessage, messageCacheKey, type Message } from '../../../../lib/api/messagesApi.js';

	let { data, form } = $props();
	let messages = $state<Message[]>([]);
	let draft = $state('');
	let replyTo = $state<Message | null>(null);
	let clientMessageId = $state('');
	let connectionStatus = $state('Connecting…');
	let historyError = $state('');
	let imageInput: HTMLInputElement | null = $state(null);
	let lastHandledMessageId = '';

	function saveMessagesCache(next: Message[]) {
		if (!data.conversation) return;
		try {
			localStorage.setItem(messageCacheKey(data.userId, data.conversation.id), JSON.stringify({ savedAt: Date.now(), messages: next.slice(-100) }));
		} catch {
			connectionStatus = 'Messages are saved on the server; local cache is unavailable.';
		}
	}

	function mergeMessage(message: Message) {
		if (!data.conversation || message.conversationId !== data.conversation.id) return;
		const merged = [...messages.filter((item) => item.id !== message.id), message]
			.sort((left, right) => left.createdAt.localeCompare(right.createdAt))
			.slice(-100);
		messages = merged;
		saveMessagesCache(merged);
	}

	function selectReply(message: Message) {
		replyTo = message;
		document.getElementById('message-content')?.focus();
	}

	function freshMessageId() {
		clientMessageId = crypto.randomUUID();
	}

	$effect(() => {
		messages = data.messages ?? [];
	});

	$effect(() => {
		const sent = form?.message as Message | undefined;
		if (sent && isMessage(sent) && sent.id !== lastHandledMessageId) {
			lastHandledMessageId = sent.id;
			mergeMessage(sent);
			draft = '';
			replyTo = null;
			if (imageInput) imageInput.value = '';
			freshMessageId();
		}
	});

	onMount(() => {
		freshMessageId();
		if (!data.conversation) return;
		let cacheIsFresh = false;
		try {
			const cached = localStorage.getItem(messageCacheKey(data.userId, data.conversation.id));
			if (cached) {
				const parsed: unknown = JSON.parse(cached);
				if (parsed && typeof parsed === 'object' && 'messages' in parsed && Array.isArray(parsed.messages) && parsed.messages.every(isMessage)) {
					const current = [...parsed.messages, ...messages].reduce<Message[]>((items, item) => {
						if (!items.some((existing) => existing.id === item.id)) items.push(item);
						return items;
					}, []).sort((left, right) => left.createdAt.localeCompare(right.createdAt)).slice(-100);
					messages = current;
					cacheIsFresh = 'savedAt' in parsed && typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt < 30_000;
				}
			}
		} catch {
			try { localStorage.removeItem(messageCacheKey(data.userId, data.conversation.id)); } catch { historyError = 'Local message cache is unavailable.'; }
		}
		if (cacheIsFresh) saveMessagesCache(messages);
		if (!cacheIsFresh) {
			void fetch(`/api/messages/${encodeURIComponent(data.conversation.id)}`)
				.then(async (response) => {
					if (!response.ok) throw new Error('Messages could not be refreshed.');
					const latest: unknown = await response.json();
					if (!Array.isArray(latest) || !latest.every(isMessage)) throw new Error('The message service returned an invalid response.');
					messages = [...latest, ...messages].reduce<Message[]>((items, item) => {
						if (!items.some((existing) => existing.id === item.id)) items.push(item);
						return items;
					}, []).sort((left, right) => left.createdAt.localeCompare(right.createdAt)).slice(-100);
					historyError = '';
					saveMessagesCache(messages);
				})
				.catch((error: unknown) => {
					historyError = messages.length ? 'Offline · showing messages saved on this device.' : error instanceof Error ? error.message : 'Messages could not be loaded.';
				});
		}

		let disposed = false;
		let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
		let socket: Socket | undefined;
		const scheduleReconnect = () => {
			if (disposed) return;
			if (reconnectTimer) clearTimeout(reconnectTimer);
			reconnectTimer = setTimeout(() => {
				socket?.removeAllListeners();
				socket?.disconnect();
				void connect();
			}, 3000);
		};
		const connect = async () => {
			if (disposed || !data.socketOrigin) {
				connectionStatus = 'Live updates unavailable';
				return;
			}
			try {
				const response = await fetch('/api/messages/socket-ticket', { method: 'POST' });
				const payload = await response.json();
				if (!response.ok || typeof payload.ticket !== 'string') throw new Error('Could not authenticate live updates.');
				socket = io(data.socketOrigin, { transports: ['websocket'], auth: { token: payload.ticket }, reconnection: false, timeout: 10000 });
				socket.on('connect', () => {
					socket?.emit('conversation:join', data.conversation.id, (result: { ok: boolean }) => {
						connectionStatus = result?.ok ? 'Live' : 'Reconnect to view this conversation';
					});
				});
				socket.on('conversation.message.created', (incoming: unknown) => {
					if (isMessage(incoming)) mergeMessage({ ...incoming, attachments: incoming.attachments.map((item) => ({ ...item, url: `/api/messages/media/${encodeURIComponent(item.id)}` })) });
				});
				socket.on('connect_error', () => {
					connectionStatus = 'Offline · saved messages shown';
					scheduleReconnect();
				});
				socket.on('disconnect', () => {
					connectionStatus = 'Reconnecting…';
					scheduleReconnect();
				});
				socket.connect();
			} catch {
				connectionStatus = 'Offline · saved messages shown';
				scheduleReconnect();
			}
		};
		void connect();
		return () => {
			disposed = true;
			if (reconnectTimer) clearTimeout(reconnectTimer);
			if (socket) {
				socket.emit('conversation:leave', data.conversation.id);
				socket.removeAllListeners();
				socket.disconnect();
			}
		};
	});
</script>

<svelte:head><title>{data.conversation?.otherParticipantName ?? 'Conversation'} | Buytiva</title></svelte:head>
<main class="chat-page">
	<a class="back" href="/messages">← All messages</a>
	{#if data.error || !data.conversation}
		<p class="notice error" role="alert">{data.error ?? 'This conversation is unavailable.'}</p>
	{:else}
		<header class="chat-header">
			<div><p class="eyebrow">Shopping request</p><h1>{data.conversation.otherParticipantName ?? 'Buytiva participant'}</h1><p class="request-id">Request {data.conversation.requestId}</p></div>
			<span class="status" aria-live="polite">{connectionStatus}</span>
		</header>
		{#if historyError}<p class="notice error" role="status">{historyError}</p>{/if}
		<section class="messages" aria-label="Conversation messages">
			{#if messages.length}
				{#each messages as message (message.id)}
					<MessageBubble {message} own={message.senderId === data.userId} onReply={selectReply} />
				{/each}
			{:else}
				<p class="empty">No messages yet. Send a message to begin this conversation.</p>
			{/if}
		</section>
		<form method="POST" action="?/send" use:enhance class="composer">
			{#if replyTo}
				<div class="replying"><span>Replying to {replyTo.senderName ?? 'message'}: {replyTo.content ?? 'Image'}</span><button type="button" aria-label="Cancel reply" onclick={() => replyTo = null}>×</button></div>
			{/if}
			<input type="hidden" name="clientMessageId" value={clientMessageId} />
			<input type="hidden" name="replyToId" value={replyTo?.id ?? ''} />
			<label class="sr-only" for="message-content">Message</label>
			<textarea id="message-content" name="content" bind:value={draft} maxlength="4000" rows="2" placeholder="Write a message…" aria-describedby="message-guidance"></textarea>
			<div class="composer-footer">
				<label class="image-picker">Attach image<input bind:this={imageInput} type="file" name="image" accept="image/jpeg,image/png,image/webp" /></label>
				<span id="message-guidance">Messages are stored securely. Images expire after 14 days.</span>
				<button formaction="?/sendImage" type="submit" class="secondary" disabled={!imageInput?.files?.length}>Send image</button>
				<button type="submit" class="primary" disabled={!draft.trim()}>Send</button>
			</div>
			{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
		</form>
	{/if}
</main>

<style>
	.chat-page{display:flex;flex-direction:column;max-width:900px;height:min(78vh,900px);min-height:520px;margin:0 auto}.back{align-self:flex-start;margin-bottom:16px;color:var(--action-primary);font-weight:700;text-decoration:none}.chat-header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px;border:1px solid var(--border-default);border-radius:14px 14px 0 0;background:var(--background-surface)}.eyebrow{margin:0 0 5px;color:var(--action-primary);font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}h1{margin:0;font:700 clamp(23px,4vw,32px) var(--font-display),serif}.request-id{margin:5px 0 0;color:var(--text-muted);font-size:12px}.status{color:var(--text-muted);font-size:12px}.messages{flex:1;min-height:0;overflow-y:auto;padding:16px;border:1px solid var(--border-default);border-top:0;background:var(--background-canvas)}.empty{margin:20px auto;color:var(--text-muted);text-align:center}.composer{padding:14px;border:1px solid var(--border-default);border-top:0;border-radius:0 0 14px 14px;background:var(--background-surface)}textarea{display:block;width:100%;min-height:54px;padding:12px;border:1px solid var(--border-default);border-radius:9px;color:var(--text-primary);background:var(--background-canvas);resize:vertical}.composer-footer{display:flex;align-items:center;gap:9px;margin-top:10px}.composer-footer span{flex:1;color:var(--text-muted);font-size:11px}.primary,.secondary{min-height:42px;padding:8px 13px;border:0;border-radius:8px;font-weight:700;cursor:pointer}.primary{color:var(--action-on-primary);background:var(--action-primary)}.secondary{color:var(--text-primary);background:var(--background-canvas);border:1px solid var(--border-default)}button:disabled{opacity:.5;cursor:not-allowed}.image-picker{position:relative;overflow:hidden;padding:9px 10px;border:1px solid var(--border-default);border-radius:8px;color:var(--text-secondary);font-size:13px;cursor:pointer}.image-picker input{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer}.replying{display:flex;justify-content:space-between;gap:10px;margin-bottom:8px;padding:8px 10px;border-left:3px solid var(--action-primary);background:var(--background-canvas);color:var(--text-secondary);font-size:13px}.replying span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.replying button{border:0;background:transparent;font-size:20px;cursor:pointer}.notice{padding:14px;border-radius:8px;background:var(--background-surface)}.error{color:var(--status-error)}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}@media(max-width:600px){.chat-page{height:calc(100dvh - 170px);min-height:480px}.chat-header{align-items:flex-start;flex-direction:column}.composer-footer{flex-wrap:wrap}.composer-footer span{order:3;flex-basis:100%}.primary,.secondary{flex:1}.image-picker{padding:12px 10px}}
</style>
