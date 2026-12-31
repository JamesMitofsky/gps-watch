<script lang="ts">
	import type { View, Viewer } from '../models/viewer.ts';
	import type { Board } from '../types.ts';
	import ModelViewer from './ModelViewer.svelte';

	let { board }: { board: () => Promise<Board> } = $props();

	const sides: { name: string; view: View }[] = [
		{ name: 'Parts side', view: { around: -18, above: 24 } },
		{ name: 'Skin side', view: { around: 162, above: 14 } }
	];
	let viewer = $state.raw<Viewer | null>(null);

	async function load() {
		const [{ boardModel }, boardData] = await Promise.all([
			import('../models/board.ts'),
			board(),
			document.fonts.load('600 16px Figtree')
		]);
		return boardModel(boardData);
	}
</script>

<ModelViewer {load} view={sides[0].view} bind:viewer />
<div>
	{#each sides as { name, view }}
		<button onclick={() => viewer?.lookFrom(view)}>{name}</button>
	{/each}
</div>

<style>
	div {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
	}
	button {
		padding: 5px 14px;
		border: 1px solid var(--line);
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:hover {
		border-color: var(--teal);
	}
</style>
