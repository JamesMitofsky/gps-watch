import type { Tokens } from 'marked';
import type { Status } from '../types.ts';
import { lastUpdated, lex, plain, section, tables, toSpans } from './markdown.ts';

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

/** What the status page still wants settled. Throws if its open items table is gone. */
export function readStatus(status: string): Status {
	const tokens = lex(status);
	const [table] = tables(section(tokens, 'Open items'));
	if (!table) throw new Error('docs/status.md has no table under "Open items"');
	const questions = section(tokens, 'Open questions').find(
		(token): token is Tokens.List => token.type === 'list'
	);
	return {
		updated: lastUpdated(status),
		items: table.rows.map(([name, settle]) => ({
			name: toSpans(name.tokens),
			settle: toSpans(settle.tokens)
		})),
		questions: (questions?.items ?? []).map((item) => toSpans(item.tokens))
	};
}
