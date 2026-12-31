import { expect, test } from 'vitest';
import spec from '@gps-watch/docs/spec.md?raw';
import status from '@gps-watch/docs/status.md?raw';
import { caseSize, readStatus } from './docs.ts';
import { plain } from './markdown.ts';

test('the page finds what it needs in the docs', () => {
	expect(caseSize(spec)).not.toBeNull();
	const { updated, items } = readStatus(status);
	expect(updated).not.toBeNull();
	expect(items.every(({ name, settle }) => plain(name) && plain(settle))).toBe(true);
});
