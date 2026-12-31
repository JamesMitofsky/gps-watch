import { lex, plain, section, tables, toSpans } from './markdown.ts';

/** The last cell of the row that starts with `label`, in a table under `heading`. */
export function specValue(spec: string, heading: string, label: string): string | null {
	for (const table of tables(section(lex(spec), heading))) {
		const row = table.rows.find((cells) => plain(toSpans(cells[0].tokens)) === label);
		if (row) return plain(toSpans(row[row.length - 1].tokens));
	}
	return null;
}

export function caseSize(spec: string) {
	const value = specValue(spec, 'Watch requirements', 'Case size');
	const face = value?.match(/([\d.]+) × ([\d.]+) mm/);
	const thickness = value?.match(/([\d.]+) mm thick/);
	if (!face || !thickness) return null;
	return { width: Number(face[1]), height: Number(face[2]), thickness: Number(thickness[1]) };
}

/** The date at the top of the status page and how many rows its open items table has. */
export function statusSummary(status: string): {
	updated: string | null;
	openItems: number | null;
} {
	const tokens = lex(status);
	const [openItems] = tables(section(tokens, 'Open items'));
	return {
		updated: status.match(/^Last updated (\d{4}-\d{2}-\d{2})/m)?.[1] ?? null,
		openItems: openItems?.rows.length ?? null
	};
}
