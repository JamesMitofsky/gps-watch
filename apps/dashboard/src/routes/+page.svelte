<script lang="ts">
	import { resolve } from '$app/paths';
	import { fetchBoard } from '#lib/board.ts';
	import BoardModel from '#lib/components/BoardModel.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import WatchModel from '#lib/components/WatchModel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader title="GPS Watch" updated={data.updated}>
	{#snippet chips()}
		{#if data.revision}<li>Current watch revision: <b>{data.revision}</b></li>{/if}
	{/snippet}
	{#snippet figures()}
		{#if data.watchCase}
			<div>
				<b>{data.watchCase.width} × {data.watchCase.height} × {data.watchCase.thickness} mm</b>
				Case
			</div>
		{/if}
		<div>
			<b>{data.board.width} × {data.board.height} mm</b>
			Board
		</div>
		<div>
			<b>{data.openItems}</b>
			<a href={resolve('/open-items')}>Open items</a>
		</div>
		<div>
			<b>${data.total.amount.toLocaleString('en-US')}</b>
			<a href={resolve('/costs')}>{data.total.label}</a>
		</div>
	{/snippet}
</PageHeader>

<main>
	<div class="models">
		<section>
			<div>
				<h2>Watch model</h2>
				<a href={resolve('/watch')}>Strap tests</a>
			</div>
			<WatchModel board={fetchBoard} />
		</section>
		<section>
			<div>
				<h2>Board model</h2>
				<a href={resolve('/build')}>Build guide</a>
			</div>
			<BoardModel board={fetchBoard} />
		</section>
	</div>
</main>

<style>
	main {
		padding: 28px max(20px, calc(50vw - 620px));
	}
	.models {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px;
	}
	section > div {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: 14px;
	}
	@media (max-width: 900px) {
		.models {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
