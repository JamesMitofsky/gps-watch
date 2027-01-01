<script lang="ts">
	import { onMount } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { SvelteSet } from 'svelte/reactivity';
	import { fetchBoard } from '../board.ts';
	import type { Assembly } from '../models/guide/assembly.ts';
	import type { Soldering } from '../models/guide/soldering.ts';
	import type { BoardPart, BuildGuide } from '../types.ts';
	import GuideText from './GuideText.svelte';

	let { guide }: { guide: BuildGuide } = $props();

	const CHAPTERS = { prepare: 'Prepare', solder: 'Solder', assemble: 'Assemble' };
	type Chapter = keyof typeof CHAPTERS;
	const [TINY, CHIPS, BIG, CHECK, TEST] = [3, 4, 5, 7, 8];
	const SAVED = 'watch-gps-placed-d';

	let chapter = $state<Chapter>('solder');
	let index = $state(0);
	let parts = $state.raw<BoardPart[]>([]);
	let isTiny = $state.raw<(part: BoardPart) => boolean>(() => false);
	let isBig = $state.raw<(part: BoardPart) => boolean>(() => false);
	let isSymmetric = $state.raw<(part: BoardPart) => boolean>(() => false);
	let selected = $state<string | null>(null);
	let packet = $state.raw<string[] | null>(null);
	const placed = new SvelteSet<string>();
	let wiped = $state(false);
	let turned = $state(false);
	let soldering = $state.raw<Soldering>();
	let assembly = $state.raw<Assembly>();
	let problem = $state('');

	const byRef = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });
	const steps = $derived(guide[chapter]);
	const step = $derived(steps[index]);

	/** Parts that come in the same packet. The fewest first, so the many alike fill what is left. */
	const packets = $derived(
		[...new Set(parts.filter(isTiny).map(({ partNumber }) => partNumber))]
			.map((number) => parts.filter(({ partNumber }) => partNumber === number))
			.toSorted((a, b) => a.length - b.length)
	);
	const choices = $derived.by(() => {
		if (chapter !== 'solder') return [];
		const [big, tiny] = [parts.filter(isBig), parts.filter(isTiny)];
		const chips = parts.filter((part) => !isBig(part) && !isTiny(part));
		if (index === 0) return [...big, ...chips, ...tiny];
		return index === CHIPS ? chips : index === BIG ? big : [];
	});
	const shown = $derived(parts.find(({ ref }) => ref === selected));
	const opened = $derived(packets.find((group) => packet?.includes(group[0].ref)));
	const isPlacing = $derived(index === CHIPS || index === BIG);

	const isDone = (group: BoardPart[]) => group.every(({ ref }) => placed.has(ref));

	onMount(() => {
		try {
			for (const ref of JSON.parse(localStorage.getItem(SAVED) ?? '[]')) placed.add(ref);
		} catch {
			// Nothing saved, or storage is off.
		}
		readHash();
		Promise.all([fetchBoard(), import('../models/guide/parts.ts')]).then(([board, kinds]) => {
			({ isTiny, isBig, isSymmetric } = kinds);
			parts = board.parts
				.filter((part) => !kinds.isLate(part))
				.toSorted((a, b) => byRef(a.ref, b.ref));
		});
	});

	function readHash() {
		const [, name, number] = location.hash.match(/^#(\w+)(?:-(\d+))?$/) ?? [];
		if (name in CHAPTERS) go(name as Chapter, Number(number ?? 1) - 1, false);
	}

	function go(to: Chapter, at: number, remember = true) {
		chapter = to;
		index = Math.min(Math.max(at, 0), guide[to].length - 1);
		selected = packet = null;
		wiped = turned = false;
		if (remember) history.replaceState(history.state, '', `#${to}-${index + 1}`);
	}

	function move(by: 1 | -1) {
		if (steps[index + by]) go(chapter, index + by);
		else if (by === 1) go('assemble', 0);
		else go('solder', guide.solder.length - 1);
	}

	function mark(refs: string[]) {
		const all = refs.every((ref) => placed.has(ref));
		for (const ref of refs) all ? placed.delete(ref) : placed.add(ref);
		try {
			localStorage.setItem(SAVED, JSON.stringify([...placed]));
		} catch {
			// The ticks still work until the page closes.
		}
		if (all) return;
		if (packet) packet = packets.find((group) => !isDone(group))?.map(({ ref }) => ref) ?? null;
		else selected = choices.find(({ ref }) => !placed.has(ref))?.ref ?? null;
	}

	function pick(ref: string | null) {
		if (chapter === 'solder' && index === TINY && ref) {
			packet =
				packets.find((group) => group.some((part) => part.ref === ref))?.map(({ ref }) => ref) ??
				packet;
		} else selected = ref === selected ? null : ref;
	}

	/** Shows one chapter's 3D scene for as long as that chapter is open. */
	function scene<Shown extends { dispose(): void }>(
		open: (container: HTMLElement) => Promise<Shown>,
		keep: (shown?: Shown) => void
	): Attachment<HTMLElement> {
		return (container) => {
			let gone = false;
			let shown: Shown | undefined;
			problem = '';
			open(container)
				.then((opened) => {
					if (gone) return opened.dispose();
					keep((shown = opened));
				})
				.catch((error) => {
					console.error(error);
					problem = 'This model couldn’t be drawn here.';
				});
			return () => {
				gone = true;
				keep(undefined);
				shown?.dispose();
			};
		};
	}
	const showSoldering = scene(
		async (container) => {
			const [{ Soldering }, board] = await Promise.all([
				import('../models/guide/soldering.ts'),
				fetchBoard(),
				document.fonts.load('600 16px Figtree')
			]);
			return Soldering.open(container, board, pick);
		},
		(shown) => (soldering = shown)
	);
	const showAssembly = scene(
		async (container) => {
			const [{ Assembly }, board] = await Promise.all([
				import('../models/guide/assembly.ts'),
				fetchBoard(),
				document.fonts.load('600 16px Figtree')
			]);
			return Assembly.open(container, board);
		},
		(shown) => (assembly = shown)
	);

	const solderState = $derived({
		step: chapter === 'solder' ? index : 0,
		selected,
		packet,
		placed: new Set(placed),
		wiped,
		turned
	});
	let started: Soldering | undefined;
	$effect(() => {
		soldering?.update(solderState, soldering !== started);
		started = soldering;
	});
	$effect(() => {
		if (chapter === 'assemble') assembly?.update(index);
	});

	function replay() {
		selected = null;
		if (chapter === 'solder') soldering?.update({ ...solderState, selected: null }, true);
		else assembly?.update(index, true);
	}
</script>

<svelte:window onhashchange={readHash} />

<div class="chapters">
	{#each Object.entries(CHAPTERS) as [name, title]}
		<button class={{ on: name === chapter }} onclick={() => go(name as Chapter, 0)}>{title}</button>
	{/each}
</div>

{#if chapter === 'prepare'}
	<div class="prepare">
		{#each steps as { title, blocks }}
			<section>
				<h2>{title}</h2>
				<GuideText {blocks} />
			</section>
		{/each}
	</div>
{:else}
	<div class="guide">
		<div class="stage">
			{#if chapter === 'solder'}
				<div class="canvas" {@attach showSoldering}></div>
			{:else}
				<div class="canvas" {@attach showAssembly}></div>
			{/if}
			{#if problem}<p>{problem}</p>{/if}
			<div class="actions">
				{#if chapter === 'solder' && index === CHECK}
					<button onclick={() => (wiped = !wiped)}>{wiped ? 'Show bridge' : 'Wipe bridge'}</button>
				{:else if chapter === 'solder' && index === TEST}
					<button onclick={() => (turned = !turned)}>Turn over</button>
				{:else}
					<button onclick={replay}>Replay</button>
				{/if}
				{#if selected || packet}
					<button onclick={() => (selected = packet = null)}>Show all</button>
				{/if}
			</div>
		</div>

		<div class="side">
			<nav>
				{#each steps as { title }, i}
					<button
						class={{ past: i < index, now: i === index }}
						{title}
						onclick={() => go(chapter, i)}
					></button>
				{/each}
			</nav>
			<h2><span>{index + 1}</span> {step.title}</h2>
			<GuideText blocks={step.blocks} />

			{#if chapter === 'solder' && index === TINY}
				<div class="choices">
					{#each packets as group}
						<button
							class={{ on: group === opened, done: isDone(group) }}
							onclick={() => (packet = group === opened ? null : group.map(({ ref }) => ref))}
						>
							{group[0].value}
						</button>
					{/each}
				</div>
				{#if opened}
					<div class="card">
						<h3>{opened.length} × {opened[0].name}, {opened[0].value}</h3>
						<p>{opened[0].partNumber}</p>
						<p>{opened.map(({ ref }) => ref).join(', ')}</p>
						<button onclick={() => mark(opened.map(({ ref }) => ref))}>
							{isDone(opened) ? 'Not placed' : 'Placed'}
						</button>
					</div>
				{/if}
			{:else if choices.length}
				<div class="choices">
					{#each choices as { ref }}
						<button
							class={{ on: ref === selected, done: isPlacing && placed.has(ref) }}
							onclick={() => pick(ref)}
						>
							{ref}
						</button>
					{/each}
				</div>
				{#if shown}
					<div class="card">
						<h3>{shown.ref}: {shown.name}</h3>
						<p>{shown.partNumber}</p>
						<p>{isSymmetric(shown) ? 'Either way round' : 'Pin 1 to the red dot'}</p>
						{#if isPlacing}
							<button onclick={() => mark([shown.ref])}>
								{placed.has(shown.ref) ? 'Not placed' : 'Placed'}
							</button>
						{/if}
					</div>
				{/if}
			{/if}

			<div class="move">
				<button disabled={chapter === 'solder' && !index} onclick={() => move(-1)}>Back</button>
				<button
					class="on"
					disabled={chapter === 'assemble' && index === steps.length - 1}
					onclick={() => move(1)}>Next</button
				>
			</div>
		</div>
	</div>
{/if}

<style>
	button {
		min-height: 40px;
		padding: 6px 14px;
		border: 1px solid var(--line);
		background: var(--bg);
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	button.on {
		border-color: var(--band);
		background: var(--band);
		color: #fff;
	}
	.chapters {
		display: flex;
		gap: 8px;
		margin-bottom: 20px;
	}
	.prepare {
		columns: 2 340px;
		column-gap: 44px;
	}
	.prepare section {
		break-inside: avoid;
		margin-bottom: 26px;
	}
	.prepare h2 {
		font-size: 20px;
	}
	.guide {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(320px, 1fr);
		gap: 28px;
		align-items: start;
	}
	.stage {
		position: sticky;
		top: 12px;
		height: min(calc(100vh - 24px), 700px);
		background: #2c6e5b;
		overflow: clip;
	}
	.canvas {
		position: absolute;
		inset: 0;
		cursor: grab;
		user-select: none;
	}
	.canvas:active {
		cursor: grabbing;
	}
	.stage > p {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		margin: 0;
		color: #fff;
		pointer-events: none;
	}
	.stage :global(.tags) {
		position: absolute;
		inset: 0;
		overflow: clip;
		pointer-events: none;
	}
	.stage :global(.tags span) {
		position: absolute;
		padding: 1px 7px;
		background: #0c1716;
		color: #fff;
		font: 600 14px/1.45 Figtree;
		white-space: nowrap;
	}
	.stage :global(.tags.many span) {
		padding: 0 3px;
		font-size: 12px;
	}
	.stage :global(.tags span.strong) {
		background: #fff;
		color: #10201f;
	}
	.actions {
		position: absolute;
		left: 14px;
		bottom: 14px;
		display: flex;
		gap: 8px;
	}
	nav {
		display: flex;
		gap: 3px;
		margin-bottom: 14px;
	}
	nav button {
		flex: 1;
		display: grid;
		align-items: center;
		min-height: 28px;
		padding: 0;
		border: 0;
		background: none;
	}
	nav button::before {
		content: '';
		height: 5px;
		background: var(--line);
	}
	nav .past::before {
		background: var(--teal);
		opacity: 0.45;
	}
	nav .now::before {
		background: var(--teal);
	}
	h2 span {
		color: var(--teal);
	}
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 16px;
	}
	.choices button {
		min-width: 48px;
		padding: 4px 9px;
	}
	.choices .done:not(.on) {
		color: var(--soft);
	}
	.choices .done::after {
		content: ' ✓';
	}
	.card {
		margin-top: 14px;
		padding: 14px 16px;
		background: var(--stage);
	}
	h3 {
		margin: 0;
		font: 700 18px/1.2 var(--display);
	}
	.card p {
		margin: 6px 0;
		overflow-wrap: anywhere;
	}
	.move {
		display: flex;
		gap: 8px;
		margin-top: 22px;
	}
	.move .on {
		flex: 1;
	}
	@media (max-width: 760px) {
		.guide {
			grid-template-columns: minmax(0, 1fr);
			gap: 16px;
		}
		.stage {
			top: 0;
			z-index: 1;
			height: 44vh;
			margin: 0 -20px;
		}
	}
</style>
