<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import type { Look, Studio } from '../models/studio.ts';

	const LOOKS: Look[] = [
		{ case: '#f1f0ec', band: '#f3f0e8' },
		{ case: '#f1f0ec', band: '#0a8780' },
		{ case: '#00857f', band: '#e4dfd2' },
		{ case: '#17181a', band: '#323337' }
	];
	let look = $state.raw(LOOKS[0]);
	let studio = $state.raw<Studio>();
	let problem = $state('');

	const show: Attachment<HTMLElement> = (container) => {
		let gone = false;
		let shown: Studio | undefined;
		import('../models/studio.ts')
			.then(({ Studio }) => Studio.open(container, LOOKS[0]))
			.then((opened) => {
				if (gone) return opened.dispose();
				shown = studio = opened;
			})
			.catch((error) => {
				console.error(error);
				problem = 'This model couldn’t be drawn here.';
			});
		return () => {
			gone = true;
			shown?.dispose();
		};
	};

	$effect(() => studio?.wear(look));
</script>

<div class="stage">
	<div class={['canvas', studio && 'ready']} {@attach show}></div>
	{#if problem}<p>{problem}</p>{/if}
	<div class="looks">
		{#each LOOKS as option}
			<button
				class={{ on: option === look }}
				style:--case={option.case}
				style:--band={option.band}
				onclick={() => (look = option)}
				title="Case and band color"
			></button>
		{/each}
	</div>
</div>

<style>
	.stage {
		position: relative;
		height: min(78vh, 760px);
		background: linear-gradient(#585a58 0, #686a67 34%, #858784 66%, #7a7c79 100%);
		overflow: clip;
	}
	.canvas {
		position: absolute;
		inset: 0;
		cursor: grab;
		opacity: 0;
		transition: opacity 0.9s;
	}
	.canvas:active {
		cursor: grabbing;
	}
	.ready {
		opacity: 1;
	}
	p {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		margin: 0;
		color: #fff;
	}
	.looks {
		position: absolute;
		inset: auto 0 20px;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}
	button {
		display: grid;
		place-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		pointer-events: auto;
	}
	button::before {
		content: '';
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--case) 50%, var(--band) 50%);
		transition:
			scale 0.25s,
			box-shadow 0.25s;
	}
	button:hover::before {
		scale: 1.12;
	}
	.on::before {
		box-shadow:
			0 0 0 3px #7e807d,
			0 0 0 4.5px #f1f0ec;
	}
</style>
