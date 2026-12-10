<script lang="ts">
	import { demoMoney } from './fixtures';
	import type { DemoAccount, DemoData, DemoOrder } from './types';
	let { workspace = $bindable(), account, changed }: { workspace: DemoData; account: DemoAccount; changed: (message: string) => void } = $props();
	let filter = $state('All');
	let selected = $state('');
	let current = $derived(workspace.orders.find((order) => order.id === selected));
	let visible = $derived(workspace.orders.filter((order) => filter === 'All' || order.status === filter));
	const statuses: DemoOrder['status'][] = ['Requested', 'Shopping', 'Delivering', 'Delivered'];
	function advance(order: DemoOrder) {
		const next = statuses[statuses.indexOf(order.status) + 1];
		if (!next) return;
		order.status = next;
		changed(`${order.id}: simulated status changed to ${next}. No live order was changed.`);
	}
</script>

<h1>{account.role === 'procurer' ? 'Shopping requests' : 'Orders'}</h1>
<p>Follow each sample shop from request to doorstep.</p>
<label class="demo-filter">Order status<select bind:value={filter}><option>All</option>{#each statuses as status}<option>{status}</option>{/each}</select></label>
<div class="demo-split">
	<section class="demo-panel">
		<h2>Sample orders</h2>
		{#if !visible.length}<p role="status">No sample orders match this status.</p>{/if}
		{#each visible as order}
			<button class="demo-record demo-record-button" aria-pressed={selected === order.id} onclick={() => selected = order.id}>
				<span><strong>{order.title}</strong><small>{order.id} · {demoMoney(order.totalMinor)}</small></span><span class="demo-badge">{order.status}</span>
			</button>
		{/each}
	</section>
	<section class="demo-panel">
		{#if current}
			<h2>{current.id}</h2><h3>{current.title}</h3>
			<p>{current.customer} · Procurer: {current.procurer}</p><p>{current.address}</p>
			<ul>{#each current.items as item}<li>{item.quantity} × {item.name}</li>{/each}</ul>
			<ol class="demo-timeline" aria-label="Sample order progress">
				{#each statuses as status, index}<li class:complete={index <= statuses.indexOf(current.status)}>{status}{current.status === status ? ' (current)' : ''}</li>{/each}
			</ol>
			<p><strong>{demoMoney(current.totalMinor)}</strong> · Fictional estimate, not a payment.</p>
			{#if account.role === 'procurer' && current.status !== 'Delivered'}
				<button class="demo-primary" onclick={() => advance(current!)}>Simulate next status</button>
			{/if}
			<p class="demo-muted">Checkout, refunds and payouts are unavailable in this UI demo.</p>
		{:else}<h2>See the whole journey</h2><p>Select a sample order to see its items, delivery address and progress.</p>{/if}
	</section>
</div>
