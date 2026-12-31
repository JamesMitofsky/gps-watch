<script lang="ts">
	import type { Span } from '../types.ts';
	import OutsideLink from './OutsideLink.svelte';

	let { spans }: { spans: Span[] } = $props();
</script>

{#snippet words({ text, bold }: Span)}{#if bold}<b>{text}</b>{:else}{text}{/if}{/snippet}

{#each spans as span}{#if span.href}<OutsideLink href={span.href}>
			{@render words(span)}
		</OutsideLink>{:else}{@render words(span)}{/if}{/each}
