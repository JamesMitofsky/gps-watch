import { expect, test } from 'vitest';
import spec from '@gps-watch/docs/spec.md?raw';
import status from '@gps-watch/docs/status.md?raw';
import { ANTENNA, BATTERY, COVER_STRIP, MAGNETS, SCREEN } from '../models/assembly.ts';
import { caseSize, specValue, readStatus } from './docs.ts';
import { plain } from './markdown.ts';

test('the page finds what it needs in the docs', () => {
	expect(caseSize(spec)).not.toBeNull();
	const { updated, lead, items } = readStatus(status);
	expect(updated).not.toBeNull();
	expect(plain(lead)).toContain('before ordering');
	expect(items.every(({ name, settle }) => plain(name) && plain(settle))).toBe(true);
});

test('the drawn parts have the sizes in the spec', () => {
	const { width, height, thickness, picture } = SCREEN;
	expect(specValue(spec, 'Main components', 'Screen')).toContain(
		`${width} × ${height} × ${thickness.toFixed(2)} mm, picture ${picture} × ${picture} mm`
	);
	expect(specValue(spec, 'Main components', 'Battery')).toContain(
		`${BATTERY.thickness} × ${BATTERY.height} × ${BATTERY.width} mm`
	);
	expect(specValue(spec, 'Magnetic cable', 'Magnets in the watch')).toContain(
		`${MAGNETS.diameter} × ${MAGNETS.thickness} mm`
	);
	expect(specValue(spec, 'Main components', 'Antenna strip')).toContain(
		`${ANTENNA.thickness} mm thick, cut to ${ANTENNA.width} ×`
	);
	expect(specValue(spec, 'Main components', 'Cover strip below the picture')).toContain(
		`${COVER_STRIP.thickness} mm`
	);
});
