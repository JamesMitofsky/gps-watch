<script lang="ts">
	import Inline from '#lib/components/Inline.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const status = $derived(data.status);
</script>

<PageHeader title="Open items" updated={status.updated} />

<main>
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
</main>

<style>
	main {
		padding: 28px max(20px, calc(50vw - 620px));
	}
	dd,
	li {
		max-width: 75ch;
	}
	dl {
		margin: -12px 0 36px;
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
	@media (max-width: 640px) {
		dl div {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
