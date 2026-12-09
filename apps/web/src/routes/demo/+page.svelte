<script lang="ts">
	import { onMount } from 'svelte';
	import DemoLogin from '../../lib/demo/DemoLogin.svelte';
	import DemoWorkspace from '../../lib/demo/DemoWorkspace.svelte';
	import { demoSessionKey, restoreDemoAccount } from '../../lib/demo/session';
	import type { DemoAccount } from '../../lib/demo/types';
	import '../../lib/demo/demo.css';
	let account: DemoAccount | null = $state(null);
	let ready = $state(false);
	let storageNotice = $state('');
	onMount(() => {
		try { account = restoreDemoAccount(sessionStorage.getItem(demoSessionKey)); }
		catch { storageNotice = 'Browser storage is unavailable. You can still explore; sign-in will not survive a reload.'; }
		ready = true;
	});
	function login(next: DemoAccount) {
		try { sessionStorage.setItem(demoSessionKey, next.email); }
		catch { storageNotice = 'Browser storage is unavailable. Sign-in will not survive a reload.'; }
		account = next;
	}
	function logout() {
		try { sessionStorage.removeItem(demoSessionKey); }
		catch { storageNotice = 'Browser storage could not be cleared. Close this tab to end its demo session.'; }
		account = null;
	}
</script>

<svelte:head><title>Buytiva UI demo</title><meta name="robots" content="noindex,nofollow" /></svelte:head>
<div class="buytiva-demo">
	{#if storageNotice}<p class="demo-note" role="status">{storageNotice}</p>{/if}
	{#if !ready}<p role="status">Preparing your demo workspace…</p>
	{:else if account}{#key account.role}<DemoWorkspace {account} onlogout={logout} />{/key}
	{:else}<DemoLogin onlogin={login} />{/if}
</div>
