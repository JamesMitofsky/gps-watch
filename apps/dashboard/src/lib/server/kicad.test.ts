import { expect, test } from 'vitest';
import spec from '@gps-watch/docs/spec.md?raw';
import partsList from '@gps-watch/hardware/board/docs/parts-list.csv?raw';
import pcb from '@gps-watch/hardware/board/kicad/watch_gps.kicad_pcb?raw';
import schematic from '@gps-watch/hardware/board/kicad/watch_gps.kicad_sch?raw';
import printSettings from '@gps-watch/hardware/case/PRINT-SETTINGS.txt?raw';
import { specValue } from './docs.ts';
import { readBoard, readPartsList } from './kicad.ts';

const board = readBoard(pcb, partsList);
const inside = ([x, y]: [number, number]) =>
	Math.abs(x) <= board.width / 2 && y >= 0 && y <= board.height;

test('the board file and the spec agree on the board', () => {
	const { width, height, thickness } = board;
	expect(specValue(spec, 'Circuit board', 'Size')).toBe(`${width} × ${height} × ${thickness} mm`);
	expect(specValue(spec, 'Circuit board', 'Inside face')).toContain(
		`${board.parts.length} soldered parts`
	);
});

test('the board, its schematic, the case and the spec are the same revision', () => {
	expect(board.revision).toMatch(/^[A-Z]$/);
	expect({
		schematic: schematic.match(/\(rev "([A-Z])\b/)?.[1],
		case: printSettings.match(/^Revision: +([A-Z])\b/m)?.[1],
		spec: spec.match(/It describes rev ([A-Z])\b/)?.[1]
	}).toEqual({ schematic: board.revision, case: board.revision, spec: board.revision });
});

test('every listed part with a body on the board is drawn', () => {
	const drawn = new Set(board.parts.map((part) => part.ref));
	// The battery is wired to two pads, and the magnets have no reference.
	const missing = [...readPartsList(partsList).keys()].filter((ref) => !drawn.has(ref));
	expect(missing).toEqual(['-', 'BT1', 'BT2']);
});

test('everything lands on the board', () => {
	expect(board.parts.every((part) => inside(part.at))).toBe(true);
	for (const face of [board.front, board.back]) {
		expect(face.pads.every((pad) => inside(pad.at))).toBe(true);
		expect(face.tracks.flatMap((track) => track.points).every(inside)).toBe(true);
		expect(face.copper.flat().every(inside)).toBe(true);
	}
});

test('turned footprints put their pads where KiCad does', () => {
	const tiny = readBoard(
		`(kicad_pcb (general (thickness 1))
			(footprint "Test:Two" (layer "F.Cu") (at 5 5 90)
				(property "Reference" "R1")
				(fp_line (start -1 -0.5) (end 1 0.5) (layer "F.Fab"))
				(pad "1" smd rect (at -2 0 90) (size 1 1) (layers "F.Cu" "F.Mask")))
			(gr_rect (start 1 1) (end 2 2) (layer "Dwgs.User"))
			(gr_line (start 0 0) (end 10 0) (layer "Edge.Cuts"))
			(gr_line (start 10 10) (end 10 0) (layer "Edge.Cuts"))
			(gr_line (start 10 10) (end 0 10) (layer "Edge.Cuts"))
			(gr_line (start 0 10) (end 0 0) (layer "Edge.Cuts")))`,
		'Parts,What,Value,Needed per board\nR1,Resistor,1k,1\n'
	);
	// A quarter turn counterclockwise takes the left pad to the bottom.
	expect(tiny.front.pads[0].at).toEqual([0, 3]);
	expect(tiny.parts[0]).toMatchObject({ ref: 'R1', at: [0, 5], angle: 90, size: [2, 1] });
	expect(tiny.outline).toHaveLength(4);
});
