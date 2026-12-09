<script lang="ts">
	import OrderListPage from '../../../lib/components/orders/OrderListPage.svelte';

	let { data } = $props();
</script>

<OrderListPage {data} />
