<script lang="ts">
	import { authenticateDemo } from './session';
	import { demoAccounts, demoPassword } from './fixtures';
	import type { DemoAccount } from './types';
	let { onlogin }: { onlogin: (account: DemoAccount) => void } = $props();
	let email = $state('');
	let password = $state('');
	let error = $state('');
	function submit(event: SubmitEvent) {
		event.preventDefault();
		const account = authenticateDemo(email, password);
		if (!account) { error = 'Use one of the demo accounts below and the demo password.'; return; }
		error = '';
		onlogin(account);
	}
</script>

<div class="demo-login">
	<section class="demo-welcome">
		<a href="/" class="demo-wordmark">buytiva<span>.</span></a>
		<p class="demo-eyebrow">A little less busy. A lot more living.</p>
		<h1>Your everyday,<br />made easier.</h1>
		<p>Explore a fully local sample workspace. Build a shopping list, follow a market shop, or try the operations desk.</p>
		<div class="demo-note"><strong>UI demo only</strong><p>All people, orders and amounts are fictional. Nothing here contacts a backend, charges money or approves a real account.</p></div>
	</section>
	<section class="demo-panel">
		<h2>Try Buytiva</h2>
		<p>Choose a role to fill its sample credentials, then sign in.</p>
		<div class="demo-role-picker" aria-label="Demo accounts">
			{#each demoAccounts as account}
				<button type="button" class:chosen={email === account.email} onclick={() => { email = account.email; password = demoPassword; error = ''; }}>{account.title}</button>
			{/each}
		</div>
		<form onsubmit={submit}>
			<label>Email address<input name="email" type="email" autocomplete="username" bind:value={email} required /></label>
			<label>Password<input name="password" type="password" autocomplete="current-password" bind:value={password} required /></label>
			{#if error}<p class="demo-error" role="alert">{error}</p>{/if}
			<button class="demo-primary" type="submit">Enter demo workspace</button>
		</form>
		<p class="demo-muted">Demo password: <code>{demoPassword}</code><br />No registration or email verification required.</p>
	</section>
</div>
