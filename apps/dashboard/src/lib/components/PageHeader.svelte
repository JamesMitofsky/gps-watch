<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';

	interface Props {
		title: string;
		updated?: string | null;
		chips?: Snippet;
		figures?: Snippet;
	}
	let { title, updated, chips, figures }: Props = $props();

	const PAGES = [
		{ name: 'Overview', path: '/' },
		{ name: 'Watch model', path: '/watch' },
		{ name: 'Build guide', path: '/build' },
		{ name: 'Gallery', path: '/gallery' },
		{ name: 'Open items', path: '/open-items' },
		{ name: 'Costs', path: '/costs' }
	] as const;
	// The pages are made at build time, when there's no query to read, so this waits for the browser.
	let dev = $state(false);
	$effect(() => {
		dev = page.url.searchParams.has('dev');
	});
	const pages = $derived(PAGES.filter(({ path }) => dev || path !== '/open-items'));
	const query = $derived(dev ? '?dev' : '');

	const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
</script>

<svelte:head>
	<title>{title === 'GPS Watch' ? title : `${title} · GPS Watch`}</title>
</svelte:head>

<header>
	<nav>
		{#each pages as { name, path } (path)}
			<a href={resolve(path) + query} class={{ current: page.route.id === path }}>{name}</a>
		{/each}
	</nav>
	<h1>{title}</h1>
	{#if updated || chips}
		<ul>
			{#if updated}<li>Last updated: <b>{date.format(new Date(updated))}</b></li>{/if}
			{@render chips?.()}
		</ul>
	{/if}
	{#if figures}<div class="figures">{@render figures()}</div>{/if}
</header>

<style>
	header {
		padding: 18px max(20px, calc(50vw - 620px)) 28px;
		background: var(--band);
		color: #fff;
	}
	header :global(a) {
		text-decoration-color: var(--gold);
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 22px;
		margin-bottom: 20px;
	}
	nav a {
		padding-bottom: 3px;
		border-bottom: 2px solid transparent;
		text-decoration: none;
	}
	nav a:hover,
	nav .current {
		border-color: var(--gold);
	}
	h1 {
		font-size: clamp(30px, 4.4vw, 44px);
	}
	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 14px 0 0;
		padding: 0;
		list-style: none;
	}
	header :global(li) {
		padding: 4px 14px;
		border-radius: 99px;
		background: rgb(255 255 255 / 14%);
	}
	.figures {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
		gap: 16px 28px;
		margin-top: 22px;
	}
	.figures :global(b) {
		display: block;
		color: var(--gold);
		font: 700 23px/1.3 var(--display);
	}
	@media (max-width: 640px) {
		.figures {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
