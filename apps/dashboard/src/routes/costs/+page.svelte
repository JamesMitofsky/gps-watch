<script lang="ts">
	import OutsideLink from '#lib/components/OutsideLink.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PriceSheet from '#lib/components/PriceSheet.svelte';
	import { LINKS } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const sheet = $derived(data.sheet);
</script>

<PageHeader title="Costs" updated={sheet.updated}>
	{#snippet figures()}
		<div>
			<b>${sheet.total.toLocaleString('en-US')}</b>
			{sheet.totalLabel}
		</div>
		{#if sheet.perWatch}
			<div>
				<b>{sheet.perWatch}</b>
				for each watch
			</div>
		{/if}
		{#if sheet.estimated}
			<div>
				<b>{sheet.estimated}</b>
				of the total is estimated
			</div>
		{/if}
		<div>
			<b>{sheet.shops.length} shops</b>
			listed in the <OutsideLink href={LINKS.costs}>price sheet</OutsideLink>
		</div>
	{/snippet}
</PageHeader>

<main>
	<PriceSheet {sheet} />
</main>

<style>
	main {
		padding: 28px max(20px, calc(50vw - 620px));
	}
</style>
