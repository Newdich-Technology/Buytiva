<script lang="ts">
	import type { DemoData } from './types';
	let { workspace = $bindable(), changed }: { workspace: DemoData; changed: (message: string) => void } = $props();
	let title = $state('');
	let selected = $state('');
	let item = $state('');
	let quantity = $state(1);
	let current = $derived(workspace.lists.find((list) => list.id === selected));
	function create(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim()) { changed('Enter a list name, not just spaces.'); return; }
		const id = crypto.randomUUID();
		workspace.lists.unshift({ id, title: title.trim(), items: [] });
		selected = id;
		title = '';
		changed('Sample shopping list created.');
	}
	function add(event: SubmitEvent) {
		event.preventDefault();
		if (!current || !item.trim() || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
			changed('Choose a list and enter an item name with a whole-number quantity from 1 to 99.');
			return;
		}
		current.items.push({ name: item.trim(), quantity });
		item = '';
		quantity = 1;
		changed('Item added to the sample list.');
	}
</script>

<h1>Shopping lists</h1><p>Your market essentials, organised your way.</p>
<form class="demo-panel demo-inline-form" onsubmit={create}>
	<label>New list name<input bind:value={title} maxlength="80" required placeholder="e.g. Sunday family lunch" /></label>
	<button class="demo-primary">Create sample list</button>
</form>
<div class="demo-split">
	<section class="demo-panel">
		<h2>Your lists</h2>
		{#each workspace.lists as list}
			<button class="demo-record demo-record-button" aria-pressed={selected === list.id} onclick={() => selected = list.id}><span><strong>{list.title}</strong><small>{list.items.length} items</small></span><span aria-hidden="true">→</span></button>
		{/each}
	</section>
	<section class="demo-panel">
		{#if current}
			<h2>{current.title}</h2>
			{#if !current.items.length}<p>No items yet. Add your first market essential below.</p>{/if}
			<ul class="demo-plain-list">
				{#each current.items as entry, index}
					<li class="demo-record"><span>{entry.name}<small>Quantity: {entry.quantity}</small></span><button aria-label={`Remove ${entry.name}`} onclick={() => { current?.items.splice(index, 1); changed('Item removed from the sample list.'); }}>Remove</button></li>
				{/each}
			</ul>
			<form onsubmit={add}>
				<label>Item name<input bind:value={item} maxlength="100" required /></label>
				<label>Quantity<input type="number" bind:value={quantity} min="1" max="99" step="1" required /></label>
				<button class="demo-primary">Add item</button>
			</form>
		{:else}<h2>Pick a shopping list</h2><p>Select a list to view or edit its items, or create a new one.</p>{/if}
	</section>
</div>
