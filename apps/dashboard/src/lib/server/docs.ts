import type { Tokens } from 'marked';
import type { Span } from '../types.ts';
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

/** The opening paragraph of the status page and how many rows its open items table has. */
export function statusSummary(status: string): { intro: Span[]; openItems: number | null } {
	const tokens = lex(status);
	const intro = tokens.find((token): token is Tokens.Paragraph => token.type === 'paragraph');
	const [openItems] = tables(section(tokens, 'Open items'));
	return {
		intro: toSpans(intro?.tokens ?? []),
		openItems: openItems?.rows.length ?? null
	};
}
