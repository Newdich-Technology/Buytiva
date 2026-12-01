<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import type { CustomerAddress, CustomerAddressInput } from '../../../lib/api/customerAddressesApi.js';

	let { data, form } = $props();
	let isSubmitting = $state(false);
	type CustomerAddressDraft = Omit<CustomerAddressInput, 'line2'> & { line2: string; id: string | null };
	let addressDraft = $state<CustomerAddressDraft>(createEmptyCustomerAddressDraft());

	function createEmptyCustomerAddressDraft(): CustomerAddressDraft {
		return { id: null, label: '', line1: '', line2: '', country: '', region: '', city: '', area: '' };
	}

	function beginEditingCustomerAddress(address: CustomerAddress) {
		addressDraft = { ...address, line2: address.line2 ?? '' };
	}

	function resetCustomerAddressDraft() {
		addressDraft = createEmptyCustomerAddressDraft();
	}

	const trackCustomerAddressSubmission: SubmitFunction = () => {
		isSubmitting = true;
		return async ({ result, update }) => {
			try {
				await update();
				if (result.type === 'success') resetCustomerAddressDraft();
			} finally {
				isSubmitting = false;
			}
		};
	};
</script>

<svelte:head><title>Your addresses | Buytiva</title></svelte:head>

<section class="addresses" aria-labelledby="addresses-title">
	<header>
		<p class="eyebrow">CUSTOMER ACCOUNT</p>
		<h1 id="addresses-title">Your delivery addresses</h1>
		<p>Keep the destinations you use for your shopping requests up to date.</p>
	</header>

	{#if form?.error}<p class="notice error" role="alert">{form.error}</p>{/if}
	{#if form?.success}<p class="notice success" role="status">{form.success}</p>{/if}
	{#if isSubmitting}<p class="notice" role="status">Saving your address changes…</p>{/if}
	{#if form?.fieldErrors}<p class="notice error" role="alert">Please correct the highlighted fields.</p>{/if}

	<section class="panel" aria-labelledby="address-form-title">
		<h2 id="address-form-title">{addressDraft.id ? 'Edit address' : 'Add an address'}</h2>
		<form method="POST" action="?/save" use:enhance={trackCustomerAddressSubmission}>
			{#if addressDraft.id}<input type="hidden" name="addressId" value={addressDraft.id} />{/if}
			<div class="fields">
				<label>Label<input name="label" bind:value={addressDraft.label} maxlength="80" required autocomplete="off" aria-invalid={form?.fieldErrors?.label ? 'true' : undefined} aria-describedby={form?.fieldErrors?.label ? 'label-error' : undefined} />{#if form?.fieldErrors?.label}<small id="label-error" class="field-error">{form.fieldErrors.label}</small>{/if}</label>
				<label>Address line 1<input name="line1" bind:value={addressDraft.line1} maxlength="200" required autocomplete="address-line1" aria-invalid={form?.fieldErrors?.line1 ? 'true' : undefined} aria-describedby={form?.fieldErrors?.line1 ? 'line1-error' : undefined} />{#if form?.fieldErrors?.line1}<small id="line1-error" class="field-error">{form.fieldErrors.line1}</small>{/if}</label>
				<label>Address line 2 <span>(optional)</span><input name="line2" bind:value={addressDraft.line2} maxlength="200" autocomplete="address-line2" aria-invalid={form?.fieldErrors?.line2 ? 'true' : undefined} aria-describedby={form?.fieldErrors?.line2 ? 'line2-error' : undefined} />{#if form?.fieldErrors?.line2}<small id="line2-error" class="field-error">{form.fieldErrors.line2}</small>{/if}</label>
				<label>Country code<input name="country" bind:value={addressDraft.country} pattern="[A-Za-z][A-Za-z]" title="Enter a two-letter country code." minlength="2" maxlength="2" required autocomplete="country" aria-invalid={form?.fieldErrors?.country ? 'true' : undefined} aria-describedby={form?.fieldErrors?.country ? 'country-error' : undefined} />{#if form?.fieldErrors?.country}<small id="country-error" class="field-error">{form.fieldErrors.country}</small>{/if}</label>
				<label>Region or state<input name="region" bind:value={addressDraft.region} maxlength="100" required autocomplete="address-level1" aria-invalid={form?.fieldErrors?.region ? 'true' : undefined} aria-describedby={form?.fieldErrors?.region ? 'region-error' : undefined} />{#if form?.fieldErrors?.region}<small id="region-error" class="field-error">{form.fieldErrors.region}</small>{/if}</label>
				<label>City<input name="city" bind:value={addressDraft.city} maxlength="100" required autocomplete="address-level2" aria-invalid={form?.fieldErrors?.city ? 'true' : undefined} aria-describedby={form?.fieldErrors?.city ? 'city-error' : undefined} />{#if form?.fieldErrors?.city}<small id="city-error" class="field-error">{form.fieldErrors.city}</small>{/if}</label>
				<label>Area<input name="area" bind:value={addressDraft.area} maxlength="100" required aria-invalid={form?.fieldErrors?.area ? 'true' : undefined} aria-describedby={form?.fieldErrors?.area ? 'area-error' : undefined} />{#if form?.fieldErrors?.area}<small id="area-error" class="field-error">{form.fieldErrors.area}</small>{/if}</label>
			</div>
			<div class="buttons">
				<button disabled={isSubmitting}>{addressDraft.id ? 'Save changes' : 'Add address'}</button>
				{#if addressDraft.id}<button class="secondary" type="button" onclick={resetCustomerAddressDraft}>Cancel edit</button>{/if}
			</div>
		</form>
	</section>

	<section class="address-list" aria-labelledby="saved-addresses-title" aria-busy={isSubmitting}>
		<div class="list-heading"><h2 id="saved-addresses-title">Saved addresses</h2></div>
		{#await data.addressScreenData}
			<output class="notice">Loading your saved addresses…</output>
		{:then addressScreenData}
			{#if addressScreenData.preferredError}<p class="notice error" role="status">{addressScreenData.preferredError}</p>{/if}
			{#if addressScreenData.addressError}
				<p class="notice error" role="alert">{addressScreenData.addressError} <a href="/addresses">Try again</a></p>
			{:else if addressScreenData.addresses.length === 0}
				<p class="empty">You have no saved addresses yet. Add one above to get started.</p>
			{:else}
				<ul>
					{#each addressScreenData.addresses as address (address.id)}
						<li class="panel">
							<div class="address-content">
								<div class="address-title">
									<h3>{address.label}</h3>
									{#if addressScreenData.preferredAddressId === address.id}<span class="preferred">Preferred</span>{/if}
								</div>
								<p>{address.line1}{#if address.line2}, {address.line2}{/if}</p>
								<p>{address.area}, {address.city}, {address.region} · {address.country}</p>
							</div>
							<div class="buttons">
								<button class="secondary" type="button" onclick={() => beginEditingCustomerAddress(address)}>Edit {address.label}</button>
								{#if addressScreenData.preferredAddressId !== address.id}
									<form method="POST" action="?/prefer" use:enhance={trackCustomerAddressSubmission}>
										<input type="hidden" name="addressId" value={address.id} />
										<button class="secondary" disabled={isSubmitting}>Make preferred</button>
									</form>
								{/if}
								<form method="POST" action="?/remove" use:enhance={trackCustomerAddressSubmission}>
									<input type="hidden" name="addressId" value={address.id} />
									<button class="danger" disabled={isSubmitting}>Delete {address.label}</button>
								</form>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		{/await}
	</section>
</section>

<style>
	.addresses{display:grid;gap:22px;max-width:980px;color:var(--text-primary)}header p:last-child,.empty{color:var(--text-secondary)}.eyebrow{margin:0;color:var(--action-primary);font-size:11px;font-weight:800;letter-spacing:.13em}h1{margin:5px 0;font-size:clamp(28px,4vw,42px)}h2{margin:0;font-size:19px}.panel{display:grid;gap:16px;padding:22px;border:1px solid var(--border-default);border-radius:16px;background:var(--background-surface)}.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}label{display:grid;gap:6px;font-size:13px;font-weight:650}label span{font-weight:400;color:var(--text-secondary)}input{box-sizing:border-box;width:100%;min-width:0;min-height:44px;padding:0 12px;border:1px solid var(--border-default);border-radius:9px;color:var(--text-primary);background:var(--background-canvas)}.field-error{color:var(--status-error-foreground);font-size:12px;font-weight:600}.buttons{display:flex;align-items:center;gap:9px;flex-wrap:wrap}button{min-height:42px;padding:0 14px;border:0;border-radius:9px;color:var(--action-on-primary);background:var(--action-primary);font-weight:700;cursor:pointer}button:disabled{opacity:.6;cursor:wait}.secondary{border:1px solid var(--border-default);color:var(--text-primary);background:var(--background-surface)}.danger{background:var(--status-error-foreground)}.address-list ul{display:grid;gap:12px;padding:0;list-style:none}.address-list li{grid-template-columns:1fr auto;align-items:center}.address-content{display:grid;gap:4px}.address-content p{margin:0;color:var(--text-secondary)}.address-title{display:flex;align-items:center;gap:9px}.address-title h3{margin:0;font-size:17px}.preferred{padding:4px 8px;border-radius:20px;color:var(--status-success-foreground);background:var(--background-canvas);font-size:11px;font-weight:750}.notice{margin:0;color:var(--text-secondary)}.error{color:var(--status-error-foreground)}.success{color:var(--status-success-foreground)}.list-heading{display:grid;gap:8px}.empty{padding:20px 0}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid var(--action-primary);outline-offset:3px}@media(max-width:680px){.fields{grid-template-columns:1fr}.address-list li{grid-template-columns:1fr}.panel{padding:17px}}@media(max-width:420px){.buttons form,.buttons button{width:100%}}
</style>
