<script lang="ts">
	import type { Object3D } from 'three';
	import type { Attachment } from 'svelte/attachments';
	import type { Label, View, Viewer } from '../models/viewer.ts';

	interface Props {
		load: () => Promise<Object3D>;
		view: View;
		viewer?: Viewer | null;
	}
	let { load, view, viewer = $bindable(null) }: Props = $props();

	let problem = $state('');
	let hint = $state<{ label: Label; x: number; y: number } | null>(null);

	const show: Attachment<HTMLElement> = (container) => {
		let gone = false;
		let shown: Viewer | undefined;
		Promise.all([import('../models/viewer.ts'), load()])
			.then(([{ Viewer }, model]) => {
				if (gone) return;
				shown = viewer = new Viewer(container, model, view);
			})
			.catch((error) => {
				console.error(error);
				problem = 'This model couldn’t be drawn here.';
			});
		return () => {
			gone = true;
			viewer = null;
			shown?.dispose();
		};
	};

	function point(event: PointerEvent & { currentTarget: HTMLElement }) {
		const label = event.buttons ? null : viewer?.labelAt(event);
		const box = event.currentTarget.getBoundingClientRect();
		hint = label ? { label, x: event.clientX - box.left, y: event.clientY - box.top } : null;
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="stage"
	onpointermove={point}
	onpointerdown={() => (hint = null)}
	onpointerleave={() => (hint = null)}
>
	<div class="canvas" {@attach show}></div>
	{#if problem}
		<p>{problem}</p>
	{/if}
	{#if hint}
		<div class="hint" style:left="{hint.x}px" style:top="{hint.y}px">
			<b>{hint.label.title}</b>
			{#if hint.label.detail}<span>{hint.label.detail}</span>{/if}
		</div>
	{/if}
</div>

<style>
	.stage {
		position: relative;
		height: var(--stage-height, 520px);
		background: var(--stage);
		overflow: clip;
		cursor: grab;
		user-select: none;
	}
	.stage:active {
		cursor: grabbing;
	}
	.canvas {
		position: absolute;
		inset: 0;
	}
	p {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		margin: 0;
		color: var(--soft);
		pointer-events: none;
	}
	.hint {
		position: absolute;
		translate: -50% calc(-100% - 12px);
		width: max-content;
		max-width: 220px;
		padding: 5px 10px;
		background: var(--ink);
		color: var(--bg);
		font-size: 14px;
		line-height: 1.35;
		pointer-events: none;
	}
	.hint span {
		display: block;
		opacity: 0.8;
	}
	@media (max-width: 640px) {
		.stage {
			height: min(var(--stage-height, 400px), 400px);
		}
	}
</style>
