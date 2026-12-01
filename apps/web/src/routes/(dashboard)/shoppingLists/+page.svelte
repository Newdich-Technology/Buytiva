<script lang="ts">
	import { formatNgnMinorUnits } from '../../../lib/api/shoppingListsApi.js';
	let { data, form } = $props();
	let renameTitle = $state(data.selectedList?.title ?? '');
	let addItemValues = $state({ name: '', quantity: '', expectedUnitPrice: '', notes: '' });
	let editedItemValues = $state(buildEditedItemValues(data.selectedList?.items ?? []));
	let previousSelectedListKey = getSelectedListKey(data.selectedList);
	$effect(() => {
		const selectedList = data.selectedList;
		const selectedListKey = getSelectedListKey(selectedList);
		if (selectedListKey !== previousSelectedListKey) {
			previousSelectedListKey = selectedListKey;
			renameTitle = selectedList?.title ?? '';
			addItemValues = { name: '', quantity: '', expectedUnitPrice: '', notes: '' };
			editedItemValues = buildEditedItemValues(selectedList?.items ?? []);
		}
		if (form?.action === 'addItem' && form.values) addItemValues = { ...form.values };
		if (form?.action === 'updateItem' && 'itemId' in form && typeof form.itemId === 'string' && form.values) {
			editedItemValues = { ...editedItemValues, [form.itemId]: { ...form.values } };
		}
	});
	function getEditedItemValues(item: { id: string; name: string; quantity: string; expectedUnitPriceMinor: string; notes: string | null }) {
		return editedItemValues[item.id] ?? {
			name: item.name, quantity: item.quantity,
			expectedUnitPrice: formatNgnMinorUnits(item.expectedUnitPriceMinor).replace('NGN ', ''),
			notes: item.notes ?? ''
		};
	}
	function buildEditedItemValues(items: { id: string; name: string; quantity: string; expectedUnitPriceMinor: string; notes: string | null }[]) {
		return Object.fromEntries(items.map((item) => [item.id, {
			name: item.name, quantity: item.quantity,
			expectedUnitPrice: formatNgnMinorUnits(item.expectedUnitPriceMinor).replace('NGN ', ''),
			notes: item.notes ?? ''
		}]));
	}
	function getSelectedListKey(list: typeof data.selectedList) {
		return JSON.stringify([list?.id, list?.title, list?.updatedAt, list?.status, list?.items.map((item) => item.id)]);
	}
	const formError = (action: string) => form?.action === action ? form.error : null;
	const fieldError = (action: string, field: string) => form?.action === action ? form.fieldErrors?.[field] : null;
</script>

<svelte:head><title>Shopping lists | Buytiva</title></svelte:head>
<section class="page" aria-labelledby="page-title">
	<p class="eyebrow">Customer workspace</p>
	<h1 id="page-title">Shopping lists</h1>
	<p class="intro">Keep your items together, then submit a draft when it is ready. This does not select a procurer or take payment.</p>
	{#if data.error}<p class="notice error" role="alert">{data.error} <a href="/shoppingLists">Try again</a></p>{/if}
	<div class="columns">
		<aside class="list-panel" aria-label="Your shopping lists">
			<h2>Your lists</h2>
			{#if data.lists}
				{#if data.lists.length}
					<nav aria-label="Saved shopping lists">
						{#each data.lists as list}
							<a class:active={data.selectedList?.id === list.id} href={`/shoppingLists?list=${encodeURIComponent(list.id)}`}>
								<span>{list.title}</span><small>{list.status === 'DRAFT' ? 'Draft' : 'Submitted'} · {list.items.length} items</small>
							</a>
						{/each}
					</nav>
					<div class="pagination">
						{#if data.offset > 0}<a href={`/shoppingLists?offset=${Math.max(0, data.offset - 100)}`}>Previous</a>{/if}
						{#if data.hasNext}<a href={`/shoppingLists?offset=${data.offset + 100}`}>Next</a>{/if}
					</div>
				{:else}<p class="muted">No saved lists yet. Create one to get started.</p>{/if}
			{/if}
			<form method="POST" action="?/create" class="stack">
				<h3>Create a list</h3>
				<label for="new-title">List name</label>
				<input id="new-title" name="title" maxlength="120" required value={form?.action === 'create' ? form.title : ''} aria-invalid={Boolean(formError('create'))} />
				<label for="new-notes">List notes <span>(optional)</span></label>
				<textarea id="new-notes" name="notes" maxlength="2000" rows="2"></textarea>
				{#if formError('create')}<p class="field-error" role="alert">{formError('create')}</p>{/if}
				<button class="primary" type="submit">Create list</button>
			</form>
		</aside>

		{#if data.selectedList}
			<article class="detail">
				<header class="detail-header">
					<div><p class="eyebrow">{data.selectedList.status === 'DRAFT' ? 'Draft list' : 'Submitted list'}</p><h2>{data.selectedList.title}</h2></div>
					{#if data.selectedList.status === 'DRAFT'}
						<form method="POST" action="?/delete" onsubmit={(event) => { if (!confirm('Delete this draft list?')) event.preventDefault(); }}>
							<input type="hidden" name="listId" value={data.selectedList.id} />
							<button class="quiet danger" type="submit">Delete draft</button>
						</form>
					{/if}
				</header>
				{#if formError('rename')}<p class="notice error" role="alert">{formError('rename')}</p>{/if}
				{#if formError('delete')}<p class="notice error" role="alert">{formError('delete')}</p>{/if}
				{#if formError('submit')}<p class="notice error" role="alert">{formError('submit')}</p>{/if}
				{#if data.selectedList.status === 'DRAFT'}
					<form method="POST" action="?/rename" class="rename-form">
						<input type="hidden" name="listId" value={data.selectedList.id} />
						<label for="rename-title">Rename list</label>
						<input id="rename-title" name="title" maxlength="120" required bind:value={renameTitle} />
						<button class="secondary" type="submit">Save name</button>
					</form>
				{/if}
				{#if data.selectedList.items.length}
					<ul class="items">
						{#each data.selectedList.items as item (item.id)}
							<li>
								{#if data.selectedList.status === 'DRAFT'}
									{@const values = getEditedItemValues(item)}
									<details>
										<summary><span>{item.name}</span><span>{item.quantity} · {formatNgnMinorUnits(item.expectedUnitPriceMinor)}</span></summary>
										<form method="POST" action="?/updateItem" class="item-form">
											<input type="hidden" name="listId" value={data.selectedList.id} /><input type="hidden" name="itemId" value={item.id} />
											<label>Item name<input name="name" maxlength="160" required bind:value={values.name} aria-invalid={Boolean(fieldError('updateItem', 'name'))} /></label>
											{#if fieldError('updateItem', 'name')}<small class="field-error">{fieldError('updateItem', 'name')}</small>{/if}
											<label>Quantity<input name="quantity" inputmode="decimal" required bind:value={values.quantity} aria-invalid={Boolean(fieldError('updateItem', 'quantity'))} /></label>
											{#if fieldError('updateItem', 'quantity')}<small class="field-error">{fieldError('updateItem', 'quantity')}</small>{/if}
											<label>Expected unit price (NGN)<input name="expectedUnitPrice" inputmode="decimal" required bind:value={values.expectedUnitPrice} aria-invalid={Boolean(fieldError('updateItem', 'expectedUnitPrice'))} /></label>
											{#if fieldError('updateItem', 'expectedUnitPrice')}<small class="field-error">{fieldError('updateItem', 'expectedUnitPrice')}</small>{/if}
											<label>Item notes <span>(optional)</span><textarea name="notes" maxlength="1000" rows="2" bind:value={values.notes}></textarea></label>
											{#if fieldError('updateItem', 'notes')}<small class="field-error">{fieldError('updateItem', 'notes')}</small>{/if}
											{#if formError('updateItem')}<p class="field-error" role="alert">{formError('updateItem')}</p>{/if}
											<button class="secondary" type="submit">Save changes</button>
										</form>
										<form method="POST" action="?/removeItem">
											<input type="hidden" name="listId" value={data.selectedList.id} /><input type="hidden" name="itemId" value={item.id} />
											<button class="quiet danger" type="submit">Remove {item.name}</button>
										</form>
									</details>
								{:else}
									<div class="submitted-item"><strong>{item.name}</strong><span>Quantity {item.quantity} · {formatNgnMinorUnits(item.expectedUnitPriceMinor)}</span>{#if item.notes}<p>{item.notes}</p>{/if}</div>
								{/if}
							</li>
						{/each}
					</ul>
				{:else}<p class="muted">This list is empty. Add at least one item before submitting.</p>{/if}
				{#if data.selectedList.status === 'DRAFT'}
					<form method="POST" action="?/addItem" class="add-form">
						<input type="hidden" name="listId" value={data.selectedList.id} />
						<h3>Add an item</h3>
						<label>Item name<input name="name" maxlength="160" required bind:value={addItemValues.name} aria-invalid={Boolean(fieldError('addItem', 'name'))} /></label>
						{#if fieldError('addItem', 'name')}<small class="field-error">{fieldError('addItem', 'name')}</small>{/if}
						<label>Quantity <span>(up to 3 decimal places)</span><input name="quantity" inputmode="decimal" placeholder="1" required bind:value={addItemValues.quantity} aria-invalid={Boolean(fieldError('addItem', 'quantity'))} /></label>
						{#if fieldError('addItem', 'quantity')}<small class="field-error">{fieldError('addItem', 'quantity')}</small>{/if}
						<label>Expected unit price (NGN)<input name="expectedUnitPrice" inputmode="decimal" placeholder="0.00" required bind:value={addItemValues.expectedUnitPrice} aria-invalid={Boolean(fieldError('addItem', 'expectedUnitPrice'))} /></label>
						{#if fieldError('addItem', 'expectedUnitPrice')}<small class="field-error">{fieldError('addItem', 'expectedUnitPrice')}</small>{/if}
						<label>Item notes <span>(optional)</span><textarea name="notes" maxlength="1000" rows="2" bind:value={addItemValues.notes}></textarea></label>
						{#if fieldError('addItem', 'notes')}<small class="field-error">{fieldError('addItem', 'notes')}</small>{/if}
						{#if formError('addItem')}<p class="field-error" role="alert">{formError('addItem')}</p>{/if}
						<button class="primary" type="submit">Add item</button>
					</form>
					<form method="POST" action="?/submit" class="submit-form">
						<input type="hidden" name="listId" value={data.selectedList.id} />
						<button class="primary" type="submit" disabled={!data.selectedList.items.length}>Submit list</button>
						<p class="muted">Submission records this list only. Procurer selection, messaging, fulfillment tracking, and payment are not included.</p>
					</form>
				{:else}<p class="notice">This list was submitted on {new Date(data.selectedList.submittedAt ?? data.selectedList.updatedAt).toLocaleDateString()}.</p>{/if}
			</article>
		{:else if data.lists?.length === 0 && !data.error}
			<div class="detail empty"><h2>Start with a list</h2><p>Create a draft, add items and notes, then submit it when ready.</p></div>
		{/if}
	</div>
</section>

<style>
	.page{max-width:1120px}.eyebrow{margin:0 0 10px;color:var(--action-primary);font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}h1{margin:0;font:700 clamp(34px,5vw,54px)/1.08 var(--font-display),serif;letter-spacing:-.05em}.intro{max-width:720px;margin:14px 0 28px;color:var(--text-secondary);line-height:1.6}.columns{display:grid;grid-template-columns:minmax(230px,300px) minmax(0,1fr);align-items:start;gap:20px}.list-panel,.detail{min-width:0;padding:22px;border:1px solid var(--border-default);border-radius:16px;background:var(--background-surface)}h2{margin:0;font:700 22px/1.2 var(--font-display),serif}h3{margin:4px 0 0;font:700 17px var(--font-display),serif}nav{display:grid;gap:7px;margin:16px 0}nav a{display:grid;gap:5px;padding:12px;border-radius:9px;text-decoration:none;background:var(--background-canvas)}nav a.active{outline:2px solid var(--action-primary)}nav small,.muted,label span{color:var(--text-muted);font-size:13px}.stack,.add-form,.rename-form,.item-form{display:grid;gap:10px}.stack{margin-top:20px;padding-top:18px;border-top:1px solid var(--border-default)}label{display:grid;gap:6px;font-size:14px;font-weight:600}input,textarea{width:100%;min-width:0;padding:11px 12px;border:1px solid var(--border-default);border-radius:8px;color:var(--text-primary);background:var(--background-canvas)}textarea{resize:vertical}.primary,.secondary,.quiet{min-height:44px;padding:10px 14px;border:0;border-radius:8px;font-weight:700;cursor:pointer}.primary{color:var(--action-on-primary);background:var(--action-primary)}.secondary{color:var(--text-primary);background:var(--background-canvas);border:1px solid var(--border-default)}.quiet{color:var(--text-secondary);background:transparent}.danger{color:var(--status-error)}button:disabled{opacity:.55;cursor:not-allowed}.detail-header{display:flex;justify-content:space-between;align-items:start;gap:12px}.detail-header h2{font-size:clamp(22px,3vw,30px)}.rename-form{grid-template-columns:minmax(90px,130px) minmax(0,1fr) auto;align-items:end;margin:22px 0}.items{display:grid;gap:10px;margin:20px 0;padding:0;list-style:none}.items li{min-width:0;padding:13px;border:1px solid var(--border-default);border-radius:10px}summary{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;cursor:pointer;font-weight:600}details form{margin-top:14px}.item-form{grid-template-columns:repeat(2,minmax(0,1fr))}.item-form label:nth-of-type(4),.item-form button,.add-form h3,.add-form label:nth-of-type(4),.add-form button{grid-column:1/-1}.add-form{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:24px;padding-top:20px;border-top:1px solid var(--border-default)}.submit-form{margin-top:20px;padding-top:16px;border-top:1px solid var(--border-default)}.submit-form p{margin:10px 0 0;font-size:13px;line-height:1.5}.submitted-item{display:grid;gap:6px}.submitted-item span,.submitted-item p{margin:0;color:var(--text-secondary);font-size:14px}.notice{padding:13px;border-radius:8px;background:var(--background-canvas);line-height:1.5}.error,.field-error{color:var(--status-error)}.field-error{margin:0;font-size:13px}.empty{align-self:stretch}.pagination{display:flex;justify-content:space-between;gap:12px}.pagination a{color:var(--action-primary);font-size:14px}.notice a{margin-left:5px}.detail-header .quiet{white-space:nowrap}
	@media(max-width:720px){.columns{grid-template-columns:1fr}.list-panel,.detail{padding:17px}.rename-form{grid-template-columns:1fr}.item-form,.add-form{grid-template-columns:1fr}.item-form label,.item-form button,.add-form h3,.add-form label,.add-form button{grid-column:1}.detail-header{align-items:center}}
</style>
