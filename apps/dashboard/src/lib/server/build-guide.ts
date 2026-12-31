import type { Token, Tokens } from 'marked';
import type { BuildGuide, GuideBlock, GuideStep } from '../types.ts';
import { lastUpdated, lex, section, toSpans } from './markdown.ts';

function readBlock(token: Token): GuideBlock[] {
	if (token.type === 'paragraph') return [{ kind: 'text', spans: toSpans(token.tokens ?? []) }];
	if (token.type === 'blockquote') return [{ kind: 'warning', spans: toSpans(token.tokens ?? []) }];
	if (token.type === 'list') {
		const { ordered, items } = token as Tokens.List;
		return [
			{ kind: ordered ? 'steps' : 'list', items: items.map((item) => toSpans(item.tokens)) }
		];
	}
	return [];
}

export function readBuildGuide(markdown: string): BuildGuide {
	const tokens = lex(markdown);
	const read = (chapter: string): GuideStep[] => {
		const inside = section(tokens, chapter);
		const titles = inside.filter((token): token is Tokens.Heading => token.type === 'heading');
		if (!titles.length) throw new Error(`docs/build-guide.md has no steps under "${chapter}"`);
		return titles.map(({ text }) => ({
			title: text,
			blocks: section(inside, text).flatMap(readBlock)
		}));
	};
	return {
		updated: lastUpdated(markdown),
		prepare: read('Prepare'),
		solder: read('Solder'),
		assemble: read('Assemble')
	};
}
