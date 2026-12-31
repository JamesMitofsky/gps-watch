<script lang="ts">
	import { fetchBoard } from '#lib/board.ts';
	import OutsideLink from '#lib/components/OutsideLink.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import StrapTests from '#lib/components/StrapTests.svelte';
	import WatchModel from '#lib/components/WatchModel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader title="Watch model">
	{#snippet chips()}<li>Watch revision: <b>{data.revision}</b></li>{/snippet}
</PageHeader>

<main>
	<div class="model"><WatchModel board={fetchBoard} /></div>
	<OutsideLink href="../hardware/models">CAD files</OutsideLink>
	<h2>10 kg strap pull</h2>
	<p>Safety factor, estimated</p>
	<StrapTests />
</main>

<style>
	main {
		padding: 28px max(20px, calc(50vw - 620px));
	}
	.model {
		--stage-height: 640px;
	}
	h2 {
		margin-top: 40px;
	}
	p {
		margin: 4px 0 14px;
		color: var(--soft);
	}
</style>
