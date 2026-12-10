<script lang="ts">
	import type { DemoAccount, DemoData, DemoSection, DemoApplication } from './types';
	let { workspace = $bindable(), account, section, changed }: {
		workspace: DemoData; account: DemoAccount; section: DemoSection; changed: (message: string) => void;
	} = $props();
	let area = $state('');
	let reason = $state('');
	function log(text: string) {
		workspace.audit.unshift({ id: crypto.randomUUID(), text, time: new Date().toLocaleTimeString() });
		changed(text);
	}
	function review(application: DemoApplication, status: 'Approved' | 'Declined') {
		if (reason.trim().length < 8) { changed('Enter a review reason of at least 8 characters.'); return; }
		application.status = status;
		log(`Simulated ${status.toLowerCase()} application ${application.id}: ${reason.trim()}`);
		reason = '';
	}
	function addZone(event: SubmitEvent) {
		event.preventDefault();
		if (!area.trim()) { changed('Enter a service area, not just spaces.'); return; }
		workspace.zones.push({ id: crypto.randomUUID(), area: area.trim(), active: true });
		area = ''; changed('Sample service area added.');
	}
</script>

{#if section === 'coverage' && account.role === 'procurer'}
	<h1>Coverage & availability</h1><p>Set where your sample procurer works. Pricing is not configured in this demo.</p>
	<section class="demo-panel">
		<h2>Taking new requests</h2><p>{workspace.available ? 'Your demo profile is available.' : 'Your demo profile is paused.'}</p>
		<button aria-pressed={workspace.available} onclick={() => { workspace.available = !workspace.available; changed('Sample availability updated.'); }}>{workspace.available ? 'Pause availability' : 'Become available'}</button>
		<h2>Service areas</h2>
		{#each workspace.zones as zone}
			<div class="demo-record"><span>{zone.area}<small>{zone.active ? 'Active' : 'Paused'}</small></span><button aria-label={`${zone.active ? 'Pause' : 'Activate'} ${zone.area}`} onclick={() => { zone.active = !zone.active; changed('Sample service area updated.'); }}>{zone.active ? 'Pause' : 'Activate'}</button></div>
		{/each}
		<form class="demo-inline-form" onsubmit={addZone}><label>New service area<input bind:value={area} maxlength="80" required placeholder="e.g. Surulere, Lagos" /></label><button class="demo-primary">Add sample area</button></form>
	</section>
{:else if section === 'applications' && (account.role === 'admin' || account.role === 'superadmin')}
	<h1>Procurer applications</h1><p>Practice a review. No invitations, verification or actual approval will occur.</p>
	<section class="demo-panel">
		<label>Reason for sample decision (at least 8 characters)<textarea bind:value={reason} minlength="8" maxlength="500" rows="2"></textarea></label>
		{#each workspace.applications as application}
			<article class="demo-record"><span><strong>{application.name}</strong><small>{application.id} · {application.location}</small></span><span class="demo-badge">{application.status}</span>
				{#if application.status === 'Pending'}<div class="demo-actions"><button disabled={reason.trim().length < 8} onclick={() => review(application, 'Approved')}>Simulate approval</button><button disabled={reason.trim().length < 8} onclick={() => review(application, 'Declined')}>Simulate decline</button></div>{/if}
			</article>
		{/each}
	</section>
{:else if section === 'staff' && account.role === 'superadmin'}
	<h1>Staff</h1><p>Fictional team members. These switches do not alter real permissions or accounts.</p>
	<section class="demo-panel"><h2>Operations team</h2>
		{#each workspace.staff as staff}<div class="demo-record"><span><strong>{staff.name}</strong><small>{staff.role} · {staff.active ? 'Active' : 'Suspended'}</small></span><button onclick={() => { staff.active = !staff.active; log(`Simulated ${staff.active ? 'activation' : 'suspension'} for ${staff.name}.`); }}>{staff.active ? 'Simulate suspension' : 'Simulate activation'}</button></div>{/each}
	</section>
{:else if section === 'audit' && account.role === 'superadmin'}
	<h1>Audit trail</h1><p>Local demonstration events only. Not a real security audit log.</p>
	<section class="demo-panel"><h2>Sample activity</h2><ol class="demo-plain-list">{#each workspace.audit as event}<li class="demo-record"><span>{event.text}<small>{event.time}</small></span></li>{/each}</ol></section>
{/if}
