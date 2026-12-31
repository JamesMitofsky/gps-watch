<script lang="ts">
	import type { Board } from '../types.ts';
	import ModelViewer from './ModelViewer.svelte';

	let { board }: { board: () => Promise<Board> } = $props();

	async function load() {
		const [{ boardModel }, boardData] = await Promise.all([
			import('../models/board.ts'),
			board(),
			document.fonts.load('600 16px Figtree')
		]);
		return boardModel(boardData);
	}
</script>

<ModelViewer {load} view={{ around: -18, above: 24 }} />
