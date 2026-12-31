<script lang="ts">
	import { resolve } from '$app/paths';
	import BoardModel from '#lib/components/BoardModel.svelte';
	import Inline from '#lib/components/Inline.svelte';
	import PriceSheet from '#lib/components/PriceSheet.svelte';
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

<header>
	<h1>GPS Watch</h1>
	<p><Inline spans={data.intro} /></p>
	<div class="figures">
		{#if data.watchCase}
			<div>
				<b>{data.watchCase.thickness} mm</b>
				thick, {data.watchCase.width} × {data.watchCase.height} mm case
			</div>
		{/if}
		<div>
			<b>{data.board.revision ? `Rev ${data.board.revision}` : 'Board'}</b>
			current board, {data.board.width} × {data.board.height} mm
		</div>
		{#if data.openItems !== null}
			<div>
				<b>{data.openItems}</b>
				<a href={LINKS.status}>open items</a> on the status page
			</div>
		{/if}
		{#if data.prices.status === 'ready'}
			<div>
				<b>${data.prices.sheet.total.toLocaleString('en-US')}</b>
				{data.prices.sheet.totalLabel}{#if data.prices.sheet.perWatch}, or about {data.prices.sheet
						.perWatch} each{/if}
			</div>
		{/if}
	</div>
</header>

<main>
	<div class="models">
		<section>
			<h2>Watch model</h2>
			<p>
				Bought parts are plain blocks here. The <a href={LINKS.watchModel}>full 3D model</a> adds the
				ribbon and cable.
			</p>
			<WatchModel {board} />
		</section>
		<section>
			<h2>Board model</h2>
			<p>
				Drawn from the KiCad file. The <a href={LINKS.solderingGuide}>soldering guide</a> has the steps.
			</p>
			<BoardModel {board} />
		</section>
	</div>

	<section class="prices">
		{#if data.prices.status === 'ready'}
			<PriceSheet sheet={data.prices.sheet} />
		{:else}
			<h2>Price sheet</h2>
			{#if data.prices.status === 'failed'}
				<p>Prices are hidden, because the price sheet has a problem. {data.prices.reason}.</p>
			{:else}
				<p>
					Prices are private, so they aren’t in this repo.
					<a href={LINKS.priceSetup}>Show them on your own computer</a>
				</p>
			{/if}
		{/if}
	</section>
</main>

<style>
	header,
	main {
		padding: 28px max(20px, calc(50vw - 620px));
	}
	header {
		background: var(--band);
		color: #fff;
	}
	header :global(a) {
		text-decoration-color: var(--gold);
	}
	h1 {
		font-size: clamp(30px, 4.4vw, 44px);
	}
	header p {
		max-width: 68ch;
		margin: 8px 0 0;
	}
	.figures {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
		gap: 16px 28px;
		margin-top: 22px;
	}
	.figures b {
		display: block;
		color: var(--gold);
		font: 700 23px/1.3 var(--display);
	}
	.models {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px;
	}
	section > p {
		margin: 4px 0 14px;
		color: var(--soft);
	}
	.prices {
		margin-top: 36px;
	}
	@media (max-width: 900px) {
		.models {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 640px) {
		.figures {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
