<script lang="ts">
	let { data, form } = $props();
	const newRequests = $derived.by(() => {
		const existingRequests = new Set(data.conversations.map((conversation: { requestId: string }) => conversation.requestId));
		return data.requests.filter((request: { id: string; status: string }) =>
			request.status !== 'CANCELLED' && !existingRequests.has(request.id));
	});
</script>

<svelte:head><title>Messages | Buytiva</title></svelte:head>
<main class="messages-page">
	<a class="back" href="/overview">← Workspace</a>
	<p class="eyebrow">Customer and procurer workspace</p>
	<h1>Messages</h1>
	<p class="intro">Continue conversations tied to your existing shopping requests. Messages are saved to your account.</p>
	{#if data.error}<p class="notice error" role="alert">{data.error}</p>{/if}
	{#if data.requestError}<p class="notice error" role="alert">{data.requestError}</p>{/if}
	{#if form?.action === 'startConversation' && form.error}<p class="notice error" role="alert">{form.error}</p>{/if}

	{#if data.conversations.length}
		<section class="conversation-list" aria-label="Conversations">
			{#each data.conversations as conversation (conversation.id)}
				<a class="conversation" href={`/messages/${encodeURIComponent(conversation.id)}`}>
					<span class="avatar" aria-hidden="true">{(conversation.otherParticipantName ?? 'B').slice(0, 1).toUpperCase()}</span>
					<span class="summary">
						<strong>{conversation.otherParticipantName ?? 'Buytiva participant'}</strong>
						<span>{conversation.lastMessage?.content ?? (conversation.lastMessage?.attachments?.length ? 'Image' : 'No messages yet')}</span>
					</span>
					<time datetime={conversation.updatedAt}>{new Date(conversation.updatedAt).toLocaleDateString()}</time>
				</a>
			{/each}
		</section>
	{:else if !data.error}
		<p class="notice">No conversations yet. Open a conversation from one of your active shopping requests below.</p>
	{/if}

	{#if newRequests.length}
		<section class="requests" aria-labelledby="requests-heading">
			<h2 id="requests-heading">Start from a shopping request</h2>
			{#each newRequests as request (request.id)}
				<form method="POST" action="?/startConversation">
					<input type="hidden" name="requestId" value={request.id} />
					<div><strong>{request.list.title}</strong><span>{request.status} · {new Date(request.createdAt).toLocaleDateString()}</span></div>
					<button type="submit">Open conversation</button>
				</form>
			{/each}
		</section>
	{:else if !data.requestError && data.requests.length === 0}
		<p class="muted">Messaging becomes available when a shopping request is connected to your account.</p>
	{/if}
</main>

<style>
	.messages-page{max-width:820px;margin:auto}.back{display:inline-block;margin-bottom:28px;color:var(--action-primary);text-decoration:none;font-weight:700}.eyebrow{margin:0 0 8px;color:var(--action-primary);font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}h1{margin:0;font:700 clamp(36px,6vw,58px)/1.08 var(--font-display),serif;letter-spacing:-.05em}.intro{margin:14px 0 26px;color:var(--text-secondary);line-height:1.6}.conversation-list{display:grid;gap:10px}.conversation{display:flex;align-items:center;gap:14px;min-width:0;padding:16px;border:1px solid var(--border-default);border-radius:14px;color:var(--text-primary);background:var(--background-surface);text-decoration:none}.conversation:hover{border-color:var(--action-primary)}.avatar{display:grid;flex:0 0 44px;height:44px;place-items:center;border-radius:50%;color:var(--action-on-primary);background:var(--action-primary);font-weight:700}.summary{display:grid;flex:1;min-width:0;gap:5px}.summary span{overflow:hidden;color:var(--text-secondary);text-overflow:ellipsis;white-space:nowrap}.conversation time,.requests form span,.muted{color:var(--text-muted);font-size:13px}.requests{display:grid;gap:10px;margin-top:30px}.requests h2{margin:0 0 4px;font:700 22px var(--font-display),serif}.requests form{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px;border:1px solid var(--border-default);border-radius:12px;background:var(--background-surface)}.requests form div{display:grid;gap:5px}.requests button{min-height:42px;padding:8px 13px;border:0;border-radius:8px;color:var(--action-on-primary);background:var(--action-primary);font-weight:700;cursor:pointer}.notice{padding:14px;border-radius:10px;background:var(--background-surface);line-height:1.5}.error{color:var(--status-error)}.muted{margin-top:24px}@media(max-width:520px){.conversation{align-items:flex-start;flex-wrap:wrap}.conversation time{margin-left:58px}.requests form{align-items:flex-start;flex-direction:column}.requests button{width:100%}}
</style>
