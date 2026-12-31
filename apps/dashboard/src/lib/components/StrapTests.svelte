<script lang="ts">
	import type { Viewer } from '../models/viewer.ts';
	import ModelViewer from './ModelViewer.svelte';

	const TESTS = {
		strap_pull: 'Straight out',
		strap_pull_down: 'Toward the wrist, bottom',
		strap_pull_top: 'Toward the wrist, top'
	};
	type Test = keyof typeof TESTS;
	const NAMES = Object.keys(TESTS) as Test[];

	type Results = Awaited<
		ReturnType<typeof import('../models/strap-tests.ts').strapTests<Test>>
	> & { ramp: string[] };
	let results = $state.raw<Results>();
	let viewer = $state.raw<Viewer | null>(null);
	let test = $state<Test>('strap_pull');

	async function load() {
		const { strapTests, RAMP } = await import('../models/strap-tests.ts');
		results = { ...(await strapTests(NAMES)), ramp: RAMP };
		results.show(test);
		return results.object;
	}

	$effect(() => {
		results?.show(test);
		viewer?.draw();
	});
</script>

<div class="tests">
	{#each NAMES as name}
		<button class={{ on: name === test }} onclick={() => (test = name)}>
			{TESTS[name]}
			<b>{results ? `${results.safety[name].toFixed(1)}×` : '…'}</b>
		</button>
	{/each}
</div>
<ModelViewer {load} view={{ around: 150, above: -18 }} bind:viewer />
{#if results}
	<div class="scale">
		0
		<i style:background="linear-gradient(90deg, {results.ramp.join(', ')})"></i>
		{Math.round(results.highest)} MPa
	</div>
{/if}

<style>
	.tests {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		margin-bottom: 8px;
	}
	button {
		padding: 10px 14px;
		border: 1px solid var(--line);
		background: none;
		color: inherit;
		font: inherit;
		line-height: 1.3;
		text-align: left;
		cursor: pointer;
	}
	.on {
		border-color: var(--teal);
		box-shadow: inset 0 0 0 1px var(--teal);
	}
	b {
		display: block;
		font: 700 23px/1.3 var(--display);
	}
	.scale {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-top: 12px;
		font-variant-numeric: tabular-nums;
	}
	i {
		width: 200px;
		height: 10px;
	}
	@media (max-width: 640px) {
		button {
			padding: 8px 10px;
			font-size: 14px;
		}
	}
</style>
