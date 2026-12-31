import { Group, type Object3D } from 'three';
import modelUrl from '@gps-watch/hardware/models/web/watch.glb?url';
import type { Board } from '../types.ts';
import { boardModel } from './board.ts';
import { loadParts } from './gltf.ts';
import { setLabel } from './viewer.ts';

/** How far the board's bottom edge and its parts side sit from the CAD model's zero, in mm. */
const BOARD = { bottom: 1.35, depth: 3.3 };

/**
 * The watch's pieces, standing up with the screen toward +Z. All come from the CAD model except the
 * circuit board, which is drawn from its KiCad file so it can't fall behind.
 */
export async function watchParts(board: Board) {
	const part = await loadParts(modelUrl);
	const back = boardModel(board);
	back.position.set(0, BOARD.bottom, -BOARD.depth);
	return {
		cover: part('cover_film'),
		screen: part('screen'),
		ribbon: part('ribbon'),
		case: part('case'),
		upperBar: part('bar_upper'),
		lowerBar: part('bar_lower'),
		battery: part('battery'),
		antenna: part('antenna'),
		magnets: part('magnets'),
		board: new Group().add(back),
		cable: part('cable_plug')
	};
}
export type WatchPart = keyof Awaited<ReturnType<typeof watchParts>>;

export interface WatchModel {
	object: Object3D;
	/** Pulls the parts apart, from 0 (closed) to 1. */
	takeApart(amount: number): void;
}

/** Each part's name, and how far it moves in mm when the watch is taken apart. */
const LAYERS: Record<WatchPart, { title: string; travel: [x: number, y: number, z: number] }> = {
	cover: { title: 'Cover strip', travel: [0, 0, 17] },
	screen: { title: 'Screen', travel: [0, 0, 13] },
	ribbon: { title: 'Screen ribbon', travel: [0, 0, 7] },
	case: { title: 'Case', travel: [0, 0, 0] },
	upperBar: { title: 'Quick-release bar', travel: [0, 7, 0] },
	lowerBar: { title: 'Quick-release bar', travel: [0, -7, 0] },
	battery: { title: 'Battery, with its protection board', travel: [0, 0, -9] },
	antenna: { title: 'GPS antenna', travel: [0, 0, -9] },
	magnets: { title: 'Magnets for the cable', travel: [0, 0, -15] },
	board: { title: 'Circuit board and back', travel: [0, 0, -21] },
	cable: { title: 'Magnetic cable', travel: [0, 0, -24] }
};

export async function watchModel(board: Board): Promise<WatchModel> {
	const parts = await watchParts(board);
	const object = new Group();
	for (const [name, part] of Object.entries(parts)) {
		object.add(setLabel(part, { title: LAYERS[name as WatchPart].title }));
	}
	return {
		object,
		takeApart(amount) {
			for (const [name, part] of Object.entries(parts)) {
				part.position.fromArray(LAYERS[name as WatchPart].travel).multiplyScalar(amount);
			}
		}
	};
}
