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
				<b>{data.watchCase.thickness} mm</b>
				thick, {data.watchCase.width} × {data.watchCase.height} mm case
			</div>
		{/if}
		<div>
			<b>{data.board.width} × {data.board.height} mm</b>
			circuit board, also the back of the watch
		</div>
		{#if data.openItems}
			<div>
				<b>{data.openItems}</b>
				<a href={resolve('/open-items')}>open items</a> to settle
			</div>
		{/if}
		<div>
			<b>${data.total.toLocaleString('en-US')}</b>
			<a href={resolve('/costs')}>for five watches</a>, without bands
		</div>
	{/snippet}
</PageHeader>

<main>
	<div class="models">
		<section>
			<h2>Watch model</h2>
			<p>
				Bought parts are plain blocks here. The <OutsideLink href={LINKS.watchModel}>
					full 3D model
				</OutsideLink> adds the ribbon and cable.
			</p>
			<WatchModel {board} />
		</section>
		<section>
			<h2>Board model</h2>
			<p>
				Drawn from the KiCad file. The <OutsideLink href={LINKS.solderingGuide}>
					soldering guide
				</OutsideLink> has the steps.
			</p>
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
	section > p {
		margin: 4px 0 14px;
		color: var(--soft);
	}
	@media (max-width: 900px) {
		.models {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
