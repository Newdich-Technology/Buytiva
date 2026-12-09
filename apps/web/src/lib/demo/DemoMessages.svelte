<script lang="ts">
	import type { DemoAccount, DemoData } from './types';
	let { workspace = $bindable(), account, changed }: { workspace: DemoData; account: DemoAccount; changed: (message: string) => void } = $props();
	let text = $state('');
	function send(event: SubmitEvent) {
		event.preventDefault();
		if (!text.trim()) { changed('Enter a message, not just spaces.'); return; }
		workspace.messages.push({ id: crypto.randomUUID(), text: text.trim(), from: 'you', time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) });
		text = '';
		changed('Sample message added locally. No message was sent to a person.');
	}
</script>

<h1>Messages</h1><p>A little clarity makes a great shop.</p>
<section class="demo-panel demo-conversation">
	<h2>{account.role === 'customer' ? 'Tomi Bello' : 'Ada Okafor'}</h2><p class="demo-muted">BT-1042 · Weekly market shop · Simulated conversation</p>
	<div class="demo-messages" role="log" aria-label="Sample conversation" aria-live="polite">
		{#each workspace.messages as message}
			<div class="demo-message" class:own={message.from === 'you'}><strong>{message.from === 'you' ? 'You' : 'Demo partner'}</strong><p>{message.text}</p><small>{message.time} · Local demo only</small></div>
		{/each}
	</div>
	<form onsubmit={send}>
		<label>Your message<textarea bind:value={text} maxlength="1000" rows="3" required placeholder="Ask a question about this sample shop"></textarea></label>
		<button class="demo-primary">Add sample message</button>
	</form>
</section>
