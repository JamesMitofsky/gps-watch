<script lang="ts">
	import PageHeader from '#lib/components/PageHeader.svelte';
	import StudioModel from '#lib/components/StudioModel.svelte';

	const stills = import.meta.glob<string>(
		'../../../../../hardware/studio/stills/*.webp',
		{ eager: true, query: '?url', import: 'default' }
	);
	const STILLS = [
		['white', 'white-close'],
		['white-back', 'white-side'],
		['black', 'black-close'],
		['green-face', 'green-face-close'],
		['green-face-dark', 'black-light-face']
	].flat();
	const urlOf = (name: string) =>
		Object.entries(stills).find(([path]) => path.endsWith(`/${name}.webp`))![1];
</script>

<PageHeader title="Gallery" />

<StudioModel />
<main>
	{#each STILLS as name}
		<a href={urlOf(name)} target="_blank"><img src={urlOf(name)} alt="" loading="lazy" /></a>
	{/each}
</main>

<style>
	main {
		columns: 3 280px;
		column-gap: 12px;
		padding: 12px max(12px, calc(50vw - 740px));
	}
	a {
		display: block;
		margin-bottom: 12px;
	}
	img {
		display: block;
		width: 100%;
	}
</style>
