<script lang="ts">
	import type { GuideBlock } from '../types.ts';
	import Inline from './Inline.svelte';

	let { blocks }: { blocks: GuideBlock[] } = $props();
</script>

{#each blocks as block}
	{#if block.kind === 'steps'}
		<ol>{#each block.items as spans}<li><Inline {spans} /></li>{/each}</ol>
	{:else if block.kind === 'list'}
		<ul>{#each block.items as spans}<li><Inline {spans} /></li>{/each}</ul>
	{:else if 'spans' in block}
		<p class={block.kind}><Inline spans={block.spans} /></p>
	{/if}
{/each}

<style>
	ol,
	ul,
	p {
		max-width: 65ch;
		margin: 12px 0;
	}
	ol,
	ul {
		padding-left: 20px;
	}
	li {
		margin: 6px 0;
	}
	.warning {
		padding: 10px 14px;
		background: light-dark(#fdebea, #3a1b1e);
	}
</style>
