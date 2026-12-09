<script lang="ts">
	import { untrack } from 'svelte';
	import type { DemoAccount, DemoData } from './types';
	let { workspace = $bindable(), account, changed }: { workspace: DemoData; account: DemoAccount; changed: (message: string) => void } = $props();
	let name = $state(untrack(() => workspace.profiles[account.role].name));
	let phone = $state(untrack(() => workspace.profiles[account.role].phone));
	let address = $state(untrack(() => workspace.profiles[account.role].address));
	let savedAddress = $state(untrack(() => workspace.profiles[account.role].address));
	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!name.trim() || (account.role === 'customer' && !address.trim())) { changed('Enter a display name and a sample address, not just spaces.'); return; }
		workspace.profiles[account.role] = { name: name.trim(), phone: phone.trim(), address: address.trim() };
		savedAddress = address.trim();
		changed('Sample profile saved for this demo session.');
	}
</script>

<h1>Make yourself at home</h1><p>Your demo profile stays in this browser session. Do not enter real personal information.</p>
<div class="demo-split">
	<section class="demo-panel">
		<h2>Profile</h2>
		<form onsubmit={save}>
			<label>Display name<input bind:value={name} maxlength="80" required /></label>
			<label>Email address<input value={account.email} readonly /></label>
			<label>Sample phone (optional)<input type="tel" bind:value={phone} maxlength="25" /></label>
			{#if account.role === 'customer'}<label>Sample delivery address<textarea bind:value={address} rows="3" maxlength="200" required></textarea></label>{/if}
			<button class="demo-primary">Save sample profile</button>
		</form>
	</section>
	<section class="demo-panel"><h2>{account.role === 'customer' ? 'Delivery address' : 'Workspace access'}</h2>
		{#if account.role === 'customer'}<p>{savedAddress}</p><span class="demo-badge">Default sample address</span>{:else}<p>Signed in as {account.title} in the local UI demo.</p>{/if}
		<h3>Security & payments</h3><p>Real password changes, MFA, checkout, refunds and withdrawals are not available here. Demo credentials never authenticate with the real application.</p>
	</section>
</div>
