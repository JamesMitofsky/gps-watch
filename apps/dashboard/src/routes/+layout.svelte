<script lang="ts">
	import '@fontsource/figtree/400.css';
	import '@fontsource/figtree/600.css';
	import '@fontsource/figtree/700.css';
	import '@fontsource/poppins/700.css';
	import '../app.css';
	import favicon from '#lib/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<title>GPS Watch</title>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
