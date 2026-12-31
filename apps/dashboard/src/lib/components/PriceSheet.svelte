<script lang="ts">
	import type { PriceSheet, Shop } from '../types.ts';
	import Inline from './Inline.svelte';

	let { sheet }: { sheet: PriceSheet } = $props();

	const cents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
	const whole = new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: 'USD',
		maximumFractionDigits: 0
	});
	const nameOf = (shop: Shop) => shop.name.map(({ text }) => text).join('');

	const bars = $derived(
		[
			...sheet.shops.map((shop) => ({ name: nameOf(shop), amount: shop.total ?? 0 })),
			{ name: 'Duty and tariffs', amount: sheet.duty }
		]
			.filter(({ amount }) => amount > 0)
			.sort((a, b) => b.amount - a.amount)
	);

	// The longest list gets a column to itself.
	const longest = $derived(sheet.shops.toSorted((a, b) => b.items.length - a.items.length)[0]);
	const columns = $derived([[longest], sheet.shops.filter((shop) => shop !== longest)]);
</script>

<h2>{sheet.title}</h2>
<p>
	{whole.format(sheet.total)} in US dollars{#if sheet.estimated}, of which about {sheet.estimated} is
		estimated{/if}.
	{#if sheet.date}From the private price sheet dated {sheet.date}.{/if}
</p>

<ul class="bars">
	{#each bars as { name, amount }}
		<li>
			<span>{name}</span>
			<i style:width="{(amount / bars[0].amount) * 100}%"></i>
			<b>{whole.format(amount)}</b>
		</li>
	{/each}
</ul>

<div class="shops">
	{#each columns as shops}
		<div>
			{#each shops as shop}
				<table>
					<thead>
						<tr>
							<th><Inline spans={shop.name} /></th>
							<th>Qty</th>
							<th>{shop.total === null ? 'Not priced' : cents.format(shop.total)}</th>
						</tr>
					</thead>
					<tbody>
						{#each shop.items as item}
							<tr class={{ shipping: item.shipping }}>
								<td><Inline spans={item.label} /></td>
								<td>{item.quantity}</td>
								<td>{item.cost}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/each}
		</div>
	{/each}
</div>

{#if sheet.notes.length}
	<h2>What could change the total</h2>
	<ul class="notes">
		{#each sheet.notes as note}<li><Inline spans={note} /></li>{/each}
	</ul>
{/if}

<style>
	p {
		margin: 4px 0 14px;
		color: var(--soft);
	}
	.bars {
		list-style: none;
		margin: 0 0 32px;
		padding: 0;
	}
	.bars li {
		display: grid;
		grid-template-columns: 150px minmax(0, 1fr) 52px;
		gap: 12px;
		align-items: center;
		padding: 4px 0;
	}
	.bars i {
		height: 18px;
		background: var(--teal);
		border-radius: 0 4px 4px 0;
	}
	.bars b {
		text-align: right;
	}
	.shops {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 44px;
		align-items: start;
	}
	table {
		width: 100%;
		margin-bottom: 26px;
		border-collapse: collapse;
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 6px 0;
		text-align: left;
		vertical-align: top;
	}
	th {
		border-bottom: 2px solid var(--teal);
		font-size: 17px;
	}
	td {
		border-bottom: 1px solid var(--line);
	}
	th:nth-child(2),
	td:nth-child(2) {
		width: 112px;
		padding-inline: 10px;
	}
	th:nth-child(2) {
		color: var(--soft);
		font-size: 14px;
		font-weight: 400;
	}
	th:last-child,
	td:last-child {
		width: 84px;
		text-align: right;
	}
	.shipping td {
		color: var(--soft);
	}
	.notes {
		columns: 2;
		column-gap: 44px;
		padding-left: 18px;
		font-size: 15px;
	}
	.notes li {
		break-inside: avoid;
		margin-bottom: 10px;
	}
	@media (max-width: 900px) {
		.shops {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 640px) {
		.bars li {
			grid-template-columns: 112px minmax(0, 1fr) 44px;
			font-size: 14px;
		}
		.notes {
			columns: 1;
		}
	}
</style>
