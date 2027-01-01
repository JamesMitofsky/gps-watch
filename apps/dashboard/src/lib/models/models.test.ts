import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import guidePage from '@gps-watch/docs/build-guide.md?raw';
import spec from '@gps-watch/docs/spec.md?raw';
import partsList from '@gps-watch/hardware/board/docs/parts-list.csv?raw';
import pcb from '@gps-watch/hardware/board/kicad/watch_gps.kicad_pcb?raw';
import { readBuildGuide } from '../server/build-guide.ts';
import { specValue } from '../server/docs.ts';
import { readBoard } from '../server/kicad.ts';
import { ASSEMBLY_STEPS } from './guide/assembly.ts';
import { SOLDER_STEPS } from './guide/soldering.ts';

const hardware = (path: string) =>
	readFileSync(new URL(`../../../../../hardware/${path}`, import.meta.url));

interface Accessor {
	min: number[];
	max: number[];
}

/** The size of each named part in a .glb file, in mm, and the notes stored with it. */
function readModel(path: string) {
	const file = hardware(path);
	const json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString());
	return Object.fromEntries(
		json.nodes.map(({ name, mesh, extras }: { name: string; mesh: number; extras: any }) => {
			const boxes: Accessor[] = json.meshes[mesh].primitives.map(
				({ attributes }: { attributes: { POSITION: number } }) => json.accessors[attributes.POSITION]
			);
			const size = [0, 1, 2].map((axis) => {
				const low = Math.min(...boxes.map(({ min }) => min[axis]));
				const high = Math.max(...boxes.map(({ max }) => max[axis]));
				return high - low;
			});
			return [name, { size, extras }];
		})
	);
}

const watch = readModel('models/web/watch.glb');
const board = readBoard(pcb, partsList);

/** Curves are drawn with short straight lines, so a circle comes out a few microns small. */
const rounded = (length: number, digits = 2) => Number(length.toFixed(digits));

test('the modeled parts have the sizes in the spec', () => {
	const [width, height, thickness] = watch.screen.size.map((length: number) => rounded(length));
	expect(specValue(spec, 'Main components', 'Screen')).toContain(
		`${width} × ${height} × ${thickness.toFixed(2)} mm`
	);
	const { size: battery } = watch.battery;
	expect(specValue(spec, 'Main components', 'Battery')).toContain(
		`${rounded(battery[2])} × 20 × ${rounded(battery[0])} mm`
	);
	const [diameter, , tall] = watch.motor.size;
	expect(specValue(spec, 'Main components', 'Vibration motor')).toContain(
		`${rounded(diameter, 1)} × ${rounded(tall)} mm`
	);
	const motor = board.parts.find(({ ref }) => ref === 'M1')!;
	expect([...motor.size, motor.tall]).toEqual([rounded(diameter, 1), rounded(diameter, 1), rounded(tall)]);
	expect(specValue(spec, 'Watch requirements', 'Case size')).toContain(
		`${rounded(watch.case.size[2], 1)} mm thick`
	);
	expect(specValue(spec, 'Main components', 'Antenna strip')).toContain(
		`mm thick, cut to ${rounded(watch.antenna.size[2])} ×`
	);
	expect(specValue(spec, 'Main components', 'Cover strip below the picture')).toContain(
		`${rounded(watch.cover_film.size[2])} mm`
	);
	expect(watch.board.size.slice(0, 2).map((length: number) => rounded(length))).toEqual([board.width, board.height]);
});

test('the modeled case is the one to print', () => {
	const stl = hardware('case/watch-gps-case.stl');
	const low = [Infinity, Infinity, Infinity];
	const high = [-Infinity, -Infinity, -Infinity];
	for (let triangle = 0; triangle < stl.readUInt32LE(80); triangle++) {
		for (let i = 0; i < 9; i++) {
			const value = stl.readFloatLE(84 + triangle * 50 + 12 + i * 4);
			low[i % 3] = Math.min(low[i % 3], value);
			high[i % 3] = Math.max(high[i % 3], value);
		}
	}
	const [x, y, z] = high.map((value, axis) => value - low[axis]);
	// The case file has Z up, and the model has Y up.
	[x, z, y].forEach((length, axis) => expect(watch.case.size[axis]).toBeCloseTo(length, 1));
});

test('the strap tests back up the strength in the spec', () => {
	const tests = Object.values(readModel('models/web/strap-tests.glb'));
	expect(tests).toHaveLength(3);
	const weakest = Math.min(...tests.map(({ extras }: any) => extras.safety)) * 10;
	expect(spec).toContain(`simulated: about ${Math.round(weakest)} kg for a typical print`);
});

test('every step in the build guide has a scene, and the numbers in it are right', () => {
	const guide = readBuildGuide(guidePage);
	expect(guide.solder).toHaveLength(SOLDER_STEPS.length);
	expect(guide.assemble).toHaveLength(ASSEMBLY_STEPS.length);
	const receiver = board.spots.find(({ ref }) => ref === 'U6')!;
	expect(guidePage).toContain(`the GPS receiver's ${receiver.pads.length} dots`);
	const soldered = new Set([...board.parts.map(({ ref }) => ref), 'AE1', 'BT1', 'BT2']);
	const points = board.spots
		.filter(({ ref }) => soldered.has(ref))
		.reduce((sum, { pads }) => sum + pads.length, 0);
	expect([board.parts.length, points]).toEqual([41, 202]);
});
