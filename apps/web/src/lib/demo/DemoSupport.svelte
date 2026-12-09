<script lang="ts">
	import type { DemoAccount, DemoData } from './types';
	let { workspace = $bindable(), account, changed }: { workspace: DemoData; account: DemoAccount; changed: (message: string) => void } = $props();
	let subject = $state('');
	let detail = $state('');
	function create(event: SubmitEvent) {
		event.preventDefault();
		if (!subject.trim() || !detail.trim()) { changed('Enter a subject and details, not just spaces.'); return; }
		workspace.tickets.unshift({ id: `SUP-${crypto.randomUUID().slice(0, 8)}`, subject: subject.trim(), detail: detail.trim(), status: 'Open' });
		subject = ''; detail = '';
		changed('Sample support case created locally. No support team was contacted.');
	}
</script>

<h1>{account.role === 'admin' || account.role === 'superadmin' ? 'Support queue' : 'Here to help'}</h1>
<p>Explore support requests without sending a real message.</p>
<div class="demo-split">
	<section class="demo-panel">
		<h2>Sample cases</h2>
		{#each workspace.tickets as ticket}
			<article class="demo-ticket"><span class="demo-badge">{ticket.status}</span><h3>{ticket.subject}</h3><small>{ticket.id}</small><p>{ticket.detail}</p>
				{#if (account.role === 'admin' || account.role === 'superadmin') && ticket.status === 'Open'}
					<button onclick={() => { ticket.status = 'Resolved'; changed('Sample support case marked resolved.'); }}>Simulate resolution</button>
				{/if}
			</article>
		{/each}
	</section>
	<section class="demo-panel">
		<h2>New sample request</h2>
		<form onsubmit={create}>
			<label>Subject<input bind:value={subject} maxlength="100" required /></label>
			<label>How can we help?<textarea bind:value={detail} rows="5" maxlength="1000" required></textarea></label>
			<button class="demo-primary">Create sample case</button>
		</form>
	</section>
</div>
