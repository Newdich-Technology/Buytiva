<script lang="ts">
	import { demoMoney } from './fixtures';
	import type { DemoData, DemoSection } from './types';
	let { workspace, section, changed }: { workspace: DemoData; section: DemoSection; changed: (message: string) => void } = $props();
	let search = $state('');
	const procurers = [
		{ name: 'Tomi Bello', location: 'Ikeja, Lagos', description: 'Fresh market produce and everyday essentials.', available: true },
		{ name: 'Nneka Obi', location: 'Wuse, Abuja', description: 'A thoughtful hand with your weekly shopping.', available: true },
		{ name: 'Femi Adebayo', location: 'Surulere, Lagos', description: 'Pantry restocks, picked with care.', available: false }
	];
	let filtered = $derived(procurers.filter((procurer) => `${procurer.name} ${procurer.location}`.toLowerCase().includes(search.toLowerCase().trim())));
	let selected = $state('');
</script>

{#if section === 'discovery'}
	<h1>Good hands, close to home</h1><p>Explore fictional procurer profiles. Availability and coverage below are sample data, not verified claims.</p>
	<label class="demo-filter">Search name or location<input type="search" bind:value={search} placeholder="Try Lagos or Abuja" /></label>
	<div class="demo-marketplace">
		{#each filtered as procurer}
			<article class="demo-panel"><span class="demo-badge">{procurer.available ? 'Sample availability: open' : 'Sample availability: paused'}</span><h2>{procurer.name}</h2><p>{procurer.location}</p><p>{procurer.description}</p>
				<button class="demo-primary" disabled={!procurer.available} aria-pressed={selected === procurer.name} onclick={() => { selected = procurer.name; changed(`${procurer.name} selected for preview only. No shopping request was sent.`); }}>{selected === procurer.name ? 'Selected for preview' : 'Preview procurer'}</button>
			</article>
		{:else}<p role="status">No sample procurers match your search. Try another location.</p>{/each}
	</div>
{:else if section === 'quotations'}
	<h1>Quotations</h1><p>Sample quotation previews. These are non-binding examples and cannot be accepted or paid.</p>
	{#each workspace.orders.filter((order) => order.status === 'Requested') as order}
		<section class="demo-panel"><div class="demo-section-heading"><h2>{order.title}</h2><span class="demo-badge">Sample quotation</span></div>
			<p>{order.id} · Prepared by {order.procurer}</p><ul>{#each order.items as item}<li>{item.quantity} × {item.name}</li>{/each}</ul>
			<h3>Illustrative total: {demoMoney(order.totalMinor)}</h3><p>This fictional amount does not establish a fee, commission or pricing policy. No real funds are held or due.</p>
			<button disabled>Accept & pay unavailable</button>
		</section>
	{:else}<section class="demo-panel"><h2>No sample quotes waiting</h2><p>Reset the demo to restore the initial quotation example.</p></section>{/each}
{:else if section === 'earnings'}
	<h1>Earnings preview</h1><p>Layout preview only. There is no real account balance or money available to withdraw.</p>
	<section class="demo-panel"><h2>Settlement safeguards</h2><p>Verified earnings, fees, payout eligibility and settlements need approved policies and provider-confirmed records. They are intentionally unavailable in this offline demo.</p><button disabled>Withdrawals unavailable</button></section>
	<section class="demo-panel"><h2>Completed sample work</h2>{#each workspace.orders.filter((order) => order.status === 'Delivered') as order}<div class="demo-record"><span><strong>{order.title}</strong><small>{order.id} · Fictional shopping activity</small></span><span class="demo-badge">No settlement record</span></div>{/each}</section>
{/if}
