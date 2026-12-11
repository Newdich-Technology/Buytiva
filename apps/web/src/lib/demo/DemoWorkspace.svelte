<script lang="ts">
	import {
		BellIcon,
		ChartLineUpIcon,
		ChatCircleDotsIcon,
		ClipboardTextIcon,
		HeadsetIcon,
		ListIcon,
		MapPinIcon,
		MagnifyingGlassIcon,
		PackageIcon,
		ShieldCheckIcon,
		ShoppingCartIcon,
		UserCircleIcon,
		UsersIcon,
		WalletIcon,
		XIcon
	} from 'phosphor-svelte';
	import ThemeToggle from '../components/design/ThemeToggle.svelte';
	import { createDemoData, demoNavigation } from './fixtures';
	import DemoOverview from './DemoOverview.svelte';
	import DemoLists from './DemoLists.svelte';
	import DemoOrders from './DemoOrders.svelte';
	import DemoMessages from './DemoMessages.svelte';
	import DemoSupport from './DemoSupport.svelte';
	import DemoOperations from './DemoOperations.svelte';
	import DemoProfile from './DemoProfile.svelte';
	import DemoMarketplace from './DemoMarketplace.svelte';
	import type { DemoAccount, DemoSection } from './types';
	let { account, onlogout }: { account: DemoAccount; onlogout: () => void } = $props();
	let workspace = $state(createDemoData());
	let section: DemoSection = $state('overview');
	let menuOpen = $state(false);
	let notice = $state('');
	let confirmReset = $state(false);
	let resetCount = $state(0);
	let content: HTMLElement;
	let toggle: HTMLButtonElement;
	let links = $derived(demoNavigation[account.role]);
	const navigationIcons = {
		overview: ChartLineUpIcon,
		lists: ShoppingCartIcon,
		discovery: MagnifyingGlassIcon,
		quotations: ClipboardTextIcon,
		orders: PackageIcon,
		messages: ChatCircleDotsIcon,
		support: HeadsetIcon,
		coverage: MapPinIcon,
		applications: ShieldCheckIcon,
		staff: UsersIcon,
		audit: ClipboardTextIcon,
		profile: UserCircleIcon,
		notifications: BellIcon,
		earnings: WalletIcon
	};
	function changed(message: string) { notice = message; }
	function navigate(next: DemoSection) {
		if (!links.some((link) => link.id === next)) return;
		section = next; menuOpen = false; notice = ''; confirmReset = false;
		requestAnimationFrame(() => content?.focus());
	}
	function reset() { workspace = createDemoData(); resetCount += 1; confirmReset = false; changed('Sample data reset.'); }
</script>

<svelte:window onkeydown={(event) => { if (event.key === 'Escape' && menuOpen) { menuOpen = false; toggle?.focus(); } }} onresize={() => { if (innerWidth >= 768) menuOpen = false; }} />
<div class="demo-banner"><strong>UI DEMO</strong><span>Fictional data · No live backend · No real payments</span></div>
<div class="demo-shell">
	<header class="demo-mobile-header">
		<a href="/demo" class="demo-wordmark">buytiva<span>.</span></a>
		<button bind:this={toggle} aria-label={menuOpen ? 'Close demo navigation' : 'Open demo navigation'} aria-expanded={menuOpen} aria-controls="demo-navigation" onclick={() => menuOpen = !menuOpen}>
			{#if menuOpen}<XIcon size={20} aria-hidden="true" />{:else}<ListIcon size={20} aria-hidden="true" />{/if}
			<span class="sr-only">{menuOpen ? 'Close menu' : 'Menu'}</span>
		</button>
	</header>
	<aside class="demo-sidebar" class:open={menuOpen}>
		<a class="demo-wordmark" href="/demo">buytiva<span>.</span></a><p class="demo-eyebrow">{account.title} workspace</p>
		<nav id="demo-navigation" aria-label="Demo workspace">
			{#each links as link}
				{@const Icon = navigationIcons[link.id]}
				<button aria-current={section === link.id ? 'page' : undefined} aria-describedby={link.id === 'notifications' ? 'demo-unread-count' : undefined} onclick={() => navigate(link.id)}>
					<Icon size={20} weight={section === link.id ? 'fill' : 'regular'} aria-hidden="true" />
					<span class="nav-label">{link.label}</span>
					{#if link.id === 'notifications'}<span class="nav-count" aria-hidden="true">{workspace.notifications.filter((note) => !note.read).length}</span>{/if}
				</button>
				{#if link.id === 'notifications'}<span id="demo-unread-count" class="sr-only">{workspace.notifications.filter((note) => !note.read).length} unread</span>{/if}
			{/each}
		</nav>
		<div class="demo-sidebar-footer"><ThemeToggle /><button onclick={onlogout}>Switch account / sign out</button><a href="/">Back to website</a></div>
	</aside>
	<main bind:this={content} tabindex="-1" class="demo-content" id="demo-content">
		<div class="demo-toolbar"><span>{account.email}</span><button onclick={() => confirmReset = !confirmReset}>Reset sample data</button></div>
		{#if confirmReset}<div class="demo-note"><p>Discard all changes in this demo workspace?</p><div class="demo-actions"><button onclick={reset}>Yes, reset demo</button><button onclick={() => confirmReset = false}>Keep changes</button></div></div>{/if}
		<div class="demo-announcement" role="status" aria-live="polite">{notice}</div>
		{#key resetCount}
		{#if section === 'overview'}<DemoOverview {account} {workspace} {navigate} />
		{:else if section === 'lists' && account.role === 'customer'}<DemoLists bind:workspace {changed} />
		{:else if section === 'orders'}<DemoOrders bind:workspace {account} {changed} />
		{:else if section === 'messages' && (account.role === 'customer' || account.role === 'procurer')}<DemoMessages bind:workspace {account} {changed} />
		{:else if section === 'support'}<DemoSupport bind:workspace {account} {changed} />
		{:else if section === 'profile'}<DemoProfile bind:workspace {account} {changed} />
		{:else if ['discovery', 'quotations', 'earnings'].includes(section)}<DemoMarketplace {workspace} {section} {changed} />
		{:else if section === 'notifications'}
			<h1>Notifications</h1><p>Sample updates, without the noise.</p><section class="demo-panel"><h2>Your updates</h2>{#each workspace.notifications as note}<div class="demo-record"><span>{note.text}<small>{note.read ? 'Read' : 'Unread'}</small></span>{#if !note.read}<button onclick={() => { note.read = true; changed('Sample notification marked read.'); }}>Mark read</button>{/if}</div>{/each}</section>
		{:else}<DemoOperations bind:workspace {account} {section} {changed} />{/if}
		{/key}
	</main>
</div>
