<script lang="ts">
	import Inline from '#lib/components/Inline.svelte';
	import OutsideLink from '#lib/components/OutsideLink.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { LINKS } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const status = $derived(data.status);
</script>

<PageHeader title="Open items" updated={status.updated}>
	{#snippet chips()}<li>To settle: <b>{status.items.length}</b></li>{/snippet}
</PageHeader>

<main>
	<p><Inline spans={status.lead} /></p>
	<dl>
		{#each status.items as { name, settle }}
			<div>
				<dt><Inline spans={name} /></dt>
				<dd><Inline spans={settle} /></dd>
			</div>
		{/each}
	</dl>

	{#if status.questions.length}
		<h2>Open questions</h2>
		<ul>
			{#each status.questions as question}<li><Inline spans={question} /></li>{/each}
		</ul>
	{/if}

	<p class="source">
		These come from the <OutsideLink href={LINKS.status}>status page</OutsideLink> on GitHub, so change
		them there.
	</p>
</main>

<style>
	main {
		padding: 28px max(20px, calc(50vw - 620px));
	}
	p,
	dd,
	li {
		max-width: 75ch;
	}
	main > p {
		margin: 0;
	}
	dl {
		margin: 18px 0 36px;
		border-top: 2px solid var(--teal);
	}
	dl div {
		display: grid;
		grid-template-columns: 250px minmax(0, 1fr);
		gap: 4px 28px;
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
	}
	dt {
		font-weight: 700;
	}
	dd {
		margin: 0;
	}
	ul {
		margin: 10px 0 0;
		padding-left: 18px;
	}
	main > .source {
		margin-top: 32px;
		color: var(--soft);
	}
	@media (max-width: 640px) {
		dl div {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
