<script lang="ts">
	import { demoMoney } from './fixtures';
	import type { DemoAccount, DemoData, DemoSection } from './types';
	let { account, workspace, navigate }: { account: DemoAccount; workspace: DemoData; navigate: (section: DemoSection) => void } = $props();
	let isStaff = $derived(account.role === 'admin' || account.role === 'superadmin');
	let active = $derived(workspace.orders.filter((order) => order.status !== 'Delivered'));
</script>

<div class="demo-intro">
	<p class="demo-eyebrow">{account.title} workspace</p>
	<h1>Hello, {workspace.profiles[account.role].name.split(' ')[0]}.</h1>
	<p>{isStaff ? 'Keep people supported and everyday shopping running smoothly.' : account.role === 'procurer' ? 'Your next great shopping experience starts here.' : 'Make room for the things you would rather be doing.'}</p>
	<button class="demo-primary" onclick={() => navigate(isStaff ? 'applications' : account.role === 'customer' ? 'lists' : 'orders')}>{isStaff ? 'Review applications' : account.role === 'customer' ? 'Open shopping lists' : 'View shopping requests'}</button>
</div>
<div class="demo-metrics">
	<div><span>Active sample orders</span><strong>{active.length}</strong><small>Shopping and requests</small></div>
	<div><span>{isStaff ? 'Pending applications' : 'Completed sample shops'}</span><strong>{isStaff ? workspace.applications.filter((application) => application.status === 'Pending').length : workspace.orders.filter((order) => order.status === 'Delivered').length}</strong><small>Fictional demo activity</small></div>
	<div><span>Open support cases</span><strong>{workspace.tickets.filter((ticket) => ticket.status === 'Open').length}</strong><small>Try the support workflow</small></div>
</div>
<section class="demo-panel">
	<div class="demo-section-heading"><h2>In progress</h2><button class="demo-link" onclick={() => navigate('orders')}>View all orders</button></div>
	{#each active as order}
		<button class="demo-record demo-record-button" onclick={() => navigate('orders')}>
			<span><strong>{order.title}</strong><small>{order.id} · {order.procurer}</small></span>
			<span class="demo-badge">{order.status}</span><span>{demoMoney(order.totalMinor)}<small>Sample estimate</small></span>
		</button>
	{/each}
</section>
<div class="demo-note"><strong>A safe space to explore</strong><p>Edits last until you reload, sign out or reset the demo. Payments, refunds, payouts and public reviews are unavailable, not real transactions.</p></div>
