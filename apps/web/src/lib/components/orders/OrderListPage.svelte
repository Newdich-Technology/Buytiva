<script lang="ts">
	import type { Order, OrderApiResult, OrderRole, OrderStatus } from '../../api/ordersApi.js';

	interface OrderListPageData {
		orderRole: OrderRole;
		orderList: Promise<OrderApiResult<Order[]>>;
	}

	let { data }: { data: OrderListPageData } = $props();

	const statusLabels: Record<OrderStatus, string> = {
		AWAITING_PAYMENT: 'Awaiting payment',
		IN_PROGRESS: 'In progress',
		DELIVERY_REPORTED: 'Delivery reported',
		COMPLETED: 'Completed',
		DISPUTED: 'Disputed',
		CANCELLED: 'Cancelled'
	};

	function formatOrderCreatedAt(createdAt: string) {
		const date = new Date(createdAt);
		return Number.isNaN(date.getTime())
			? 'Date unavailable'
			: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
	}

	function formatOrderTotal(order: Order) {
		if (!/^-?\d+$/.test(order.totalMinor) || !/^[A-Z]{3}$/.test(order.currency)) {
			return 'Amount unavailable';
		}

		try {
			const formatter = new Intl.NumberFormat(undefined, { style: 'currency', currency: order.currency });
			const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
			const minor = BigInt(order.totalMinor);
			const absoluteMinor = minor < 0n ? -minor : minor;
			const scale = 10n ** BigInt(digits);
			const whole = absoluteMinor / scale;
			const fraction = absoluteMinor % scale;
			const isNegative = minor < 0n;
			const signedWhole = isNegative ? (whole === 0n ? -0 : -whole) : whole;
			const fractionText = digits > 0
				? new Intl.NumberFormat(undefined, { useGrouping: false, minimumIntegerDigits: digits }).format(Number(fraction))
				: '';

			return formatter.formatToParts(signedWhole)
				.map((part) => part.type === 'fraction' ? fractionText : part.value)
				.join('');
		} catch (error) {
			if (error instanceof RangeError) return 'Amount unavailable';
			throw error;
		}
	}
</script>

<svelte:head><title>Your orders | Buytiva</title></svelte:head>

<section class="orders" aria-labelledby="orders-title">
	<header>
		<p class="eyebrow">{data.orderRole === 'CUSTOMER' ? 'CUSTOMER ACCOUNT' : 'PROCURER WORKSPACE'}</p>
		<h1 id="orders-title">{data.orderRole === 'CUSTOMER' ? 'Your orders' : 'Assigned orders'}</h1>
		<p>Review the latest order status and details linked to your account.</p>
	</header>

	<p class="notice" role="note">This list is read-only. Payment and order updates are not available here.</p>

	<section aria-label="Order list">
		{#await data.orderList}
			<div aria-busy="true"><p class="notice" role="status" aria-live="polite">Loading your orders…</p></div>
		{:then result}
			<section aria-label="Order results" aria-busy="false">
				{#if !result.ok}
					<p class="notice error" role="alert">
						{result.data.message ?? 'Your orders could not be loaded.'}
						<a href="/dashboard/orders">Try again</a>
					</p>
				{:else if result.data.length === 0}
					<p class="empty" role="status">No orders to show yet.</p>
				{:else}
					<ul class="order-list">
						{#each result.data as order (order.id)}
							<li class="order-card">
								<div class="order-heading">
									<h2>Order <span class="order-reference">#{order.id.slice(0, 8)}</span></h2>
									<span class="status" aria-hidden="true">{statusLabels[order.status]}</span>
								</div>
								<dl>
									<div><dt>Status</dt><dd>{statusLabels[order.status]}</dd></div>
									<div><dt>Total</dt><dd>{formatOrderTotal(order)}</dd></div>
									<div><dt>Created</dt><dd><time datetime={order.createdAt}>{formatOrderCreatedAt(order.createdAt)}</time></dd></div>
								</dl>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/await}
	</section>
</section>

<style>
	.orders{display:grid;gap:20px;max-width:980px;color:var(--text-primary)}header p:last-child{color:var(--text-secondary)}.eyebrow{margin:0;color:var(--action-primary);font-size:11px;font-weight:800;letter-spacing:.13em}h1{margin:5px 0;font-size:clamp(28px,4vw,42px)}h2{margin:0;font-size:18px}.notice,.empty{margin:0;color:var(--text-secondary)}.error{color:var(--status-error-foreground)}.error a{display:inline-block;margin-left:8px;color:inherit;font-weight:700}.order-list{display:grid;gap:12px;padding:0;list-style:none}.order-card{display:grid;gap:18px;padding:22px;border:1px solid var(--border-default);border-radius:16px;background:var(--background-surface)}.order-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.order-reference{font-size:.82em;font-weight:600;color:var(--text-secondary)}.status{padding:5px 10px;border:1px solid var(--border-default);border-radius:999px;font-size:12px;font-weight:700}dl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:0}dl div{display:grid;gap:5px;min-width:0}dt{font-size:12px;color:var(--text-secondary)}dd{margin:0;overflow-wrap:anywhere;font-weight:650}.empty{padding:22px 0}a:focus-visible{outline:3px solid var(--action-primary);outline-offset:3px}@media(max-width:600px){.order-card{padding:17px}dl{grid-template-columns:1fr 1fr}.order-heading{align-items:flex-start}}@media(max-width:360px){dl{grid-template-columns:1fr}}
</style>
