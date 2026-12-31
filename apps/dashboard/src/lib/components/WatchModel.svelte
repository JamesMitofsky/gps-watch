<script lang="ts">
	import caseUrl from '@gps-watch/hardware/case/watch-gps-case.stl?url';
	import type { WatchModel } from '../models/watch.ts';
	import type { Viewer } from '../models/viewer.ts';
	import type { Board } from '../types.ts';
	import ModelViewer from './ModelViewer.svelte';

	let { board }: { board: () => Promise<Board> } = $props();

	let model = $state.raw<WatchModel>();
	let viewer = $state.raw<Viewer | null>(null);
	let apart = $state(0);

	async function load() {
		const [{ watchModel }, { STLLoader }, boardData] = await Promise.all([
			import('../models/watch.ts'),
			import('three/addons/loaders/STLLoader.js'),
			board(),
			document.fonts.load('700 16px Poppins')
		]);
		model = watchModel(boardData, await new STLLoader().loadAsync(caseUrl));
		return model.object;
	}

	$effect(() => {
		model?.takeApart(apart);
		viewer?.refit();
	});
</script>

<ModelViewer {load} view={{ around: 30, above: 5 }} bind:viewer />
<label>
	Take apart
	<input type="range" min="0" max="1" step="0.01" bind:value={apart} />
</label>

<style>
	label {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 48px;
	}
	input {
		flex: 1;
		max-width: 260px;
		accent-color: var(--teal);
	}
</style>
