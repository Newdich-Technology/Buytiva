<script lang="ts">
	let { data } = $props();

	function formatAuditTimestamp(value: string): string {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return value;
		return `${new Intl.DateTimeFormat('en', {
			dateStyle: 'medium',
			timeStyle: 'short',
			timeZone: 'UTC'
		}).format(date)} UTC`;
	}
</script>

<svelte:head>
	<title>Audit log | Buytiva</title>
</svelte:head>

<section class="audit-logs" aria-labelledby="audit-logs-title">
	<header>
		<p class="eyebrow">SUPER ADMINISTRATION</p>
		<h1 id="audit-logs-title">Audit log</h1>
		<p>Review recent privileged activity. Sensitive event metadata is not shown.</p>
	</header>

	<section class="events" aria-labelledby="events-title">
		<h2 id="events-title">Recent events</h2>
		{#await data.auditLogResult}
			<p class="notice" role="status" aria-live="polite">Loading audit events…</p>
		{:then result}
			{#if result.events === null}
				<p class="notice error" role="alert">{result.error} <a href="/auditLogs">Try again</a></p>
			{:else if result.events.length === 0}
				<p class="notice empty" role="status">No audit events are available.</p>
			{:else}
				<!-- Keyboard focus lets users scroll the table horizontally without a pointer. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="table-scroll" role="region" aria-label="Recent audit events" tabindex="0">
					<table>
						<caption class="visually-hidden">Recent staff and administration audit events</caption>
						<thead>
							<tr>
								<th scope="col">Time (UTC)</th>
								<th scope="col">Action</th>
								<th scope="col">Resource</th>
								<th scope="col">Resource ID</th>
								<th scope="col">Actor ID</th>
							</tr>
						</thead>
						<tbody>
							{#each result.events as event}
								<tr>
									<td><time datetime={event.createdAt}>{formatAuditTimestamp(event.createdAt)}</time></td>
									<td><code>{event.action}</code></td>
									<td>{event.resourceType}</td>
									<td>{event.resourceId ?? 'Not recorded'}</td>
									<td>{event.actorId ?? 'Not recorded'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		{/await}
	</section>
</section>

<style>
	.audit-logs{display:grid;gap:26px;max-width:1180px;color:var(--text-primary)}header p:last-child{color:var(--text-secondary)}.eyebrow{margin:0;color:var(--action-primary);font-size:11px;font-weight:800;letter-spacing:.13em}h1{margin:5px 0;font-size:clamp(28px,4vw,42px)}h2{margin:0 0 14px;font-size:19px}.events{min-width:0}.table-scroll{overflow-x:auto;border:1px solid var(--border-default);border-radius:14px;background:var(--background-surface)}table{width:100%;min-width:760px;border-collapse:collapse;text-align:left}th,td{padding:14px 16px;border-bottom:1px solid var(--border-default);vertical-align:top}th{font-size:12px;color:var(--text-secondary);background:var(--background-canvas)}tbody tr:last-child td{border-bottom:0}code{font-size:12px;overflow-wrap:anywhere}.notice{margin:0;color:var(--text-secondary)}.error{color:var(--status-error-foreground)}.empty{padding:20px 0}.visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.table-scroll:focus-visible,a:focus-visible{outline:3px solid var(--action-primary);outline-offset:3px}@media(max-width:600px){th,td{padding:12px}}
</style>
