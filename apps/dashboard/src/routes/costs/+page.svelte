<script lang="ts">
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PriceSheet from '#lib/components/PriceSheet.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const sheet = $derived(data.sheet);
</script>

<PageHeader title={sheet.title} updated={sheet.updated}>
	{#snippet figures()}
		<div>
			<b>${sheet.total.toLocaleString('en-US')}</b>
			{sheet.totalLabel}
		</div>
		{#if sheet.perWatch}
			<div>
				<b>{sheet.perWatch}</b>
				Each
			</div>
		{/if}
		{#if sheet.estimated}
			<div>
				<b>{sheet.estimated}</b>
				Estimated
			</div>
		{/if}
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
