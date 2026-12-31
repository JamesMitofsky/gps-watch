<script lang="ts">
	import BuildGuide from '#lib/components/BuildGuide.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader title="Build guide" updated={data.guide.updated}>
	{#snippet chips()}<li>Watch revision: <b>{data.revision}</b></li>{/snippet}
</PageHeader>

<main><BuildGuide guide={data.guide} /></main>

<style>
	main {
		padding: 24px max(20px, calc(50vw - 620px));
	}
</style>
