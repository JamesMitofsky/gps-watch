<script lang="ts">
	import type { Snippet } from 'svelte';
	import { DOCS } from '../links.ts';

	// Every link that leaves the site goes through here, so they all open in a new tab.
	let { href, children }: { href: string; children: Snippet } = $props();
</script>

<a href={new URL(href, DOCS).href} target="_blank">{@render children()}</a>
