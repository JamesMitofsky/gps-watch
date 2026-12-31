<script lang="ts">
	import { resolve } from '$app/paths';
	import BoardModel from '#lib/components/BoardModel.svelte';
	import OutsideLink from '#lib/components/OutsideLink.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import WatchModel from '#lib/components/WatchModel.svelte';
	import { LINKS } from '#lib/links.ts';
	import type { Board } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Both models show the board, so fetch it once.
	let request: Promise<Board> | undefined;
	const board = () =>
		(request ??= fetch(resolve('/board.json')).then((response) => {
			if (!response.ok) throw new Error(`board.json: ${response.status}`);
			return response.json();
		}));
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
				<OutsideLink href={LINKS.watchModel}>Full 3D model</OutsideLink>
			</div>
			<WatchModel {board} />
		</section>
		<section>
			<div>
				<h2>Board model</h2>
				<OutsideLink href={LINKS.solderingGuide}>Soldering guide</OutsideLink>
			</div>
			<BoardModel {board} />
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
