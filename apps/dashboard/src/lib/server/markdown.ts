import { marked, type Token, type Tokens } from 'marked';
import type { Span } from '../types.ts';

export const lex = (markdown: string) => marked.lexer(markdown);

/** The date in the "Last updated" line that opens a document. */
export const lastUpdated = (markdown: string) =>
	markdown.match(/^Last updated (\d{4}-\d{2}-\d{2})/m)?.[1] ?? null;

export function toSpans(tokens: Token[], style: Omit<Span, 'text'> = {}): Span[] {
	return tokens.flatMap((token): Span[] => {
		if (token.type === 'strong') return toSpans(token.tokens ?? [], { ...style, bold: true });
		if (token.type === 'link') return toSpans(token.tokens ?? [], { ...style, href: token.href });
		if ('tokens' in token && token.tokens) return toSpans(token.tokens, style);
		return [{ text: 'text' in token ? token.text : token.raw, ...style }];
	});
}

export const plain = (spans: Span[]) =>
	spans
		.map((span) => span.text)
		.join('')
		.trim();

const isHeading = (token: Token): token is Tokens.Heading => token.type === 'heading';

/** The tokens between a heading and the next heading of the same or a higher level. */
export function section(tokens: Token[], title: string): Token[] {
	const start = tokens.findIndex((token) => isHeading(token) && token.text === title);
	if (start === -1) return [];
	const { depth } = tokens[start] as Tokens.Heading;
	const rest = tokens.slice(start + 1);
	const end = rest.findIndex((token) => isHeading(token) && token.depth <= depth);
	return end === -1 ? rest : rest.slice(0, end);
}

export const tables = (tokens: Token[]) =>
	tokens.filter((token): token is Tokens.Table => token.type === 'table');
