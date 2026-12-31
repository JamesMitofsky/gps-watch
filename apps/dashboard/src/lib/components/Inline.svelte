<script lang="ts">
	import type { Span } from '../types.ts';

	let { spans }: { spans: Span[] } = $props();
</script>

{#snippet words({ text, bold }: Span)}{#if bold}<b>{text}</b>{:else}{text}{/if}{/snippet}

{#each spans as span}{#if span.href}<a href={span.href}>
			{@render words(span)}
		</a>{:else}{@render words(span)}{/if}{/each}
