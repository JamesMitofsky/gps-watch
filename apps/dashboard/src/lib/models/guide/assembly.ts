import { CatmullRomCurve3, Group, TubeGeometry, Vector3, type Object3D } from 'three';
import type { Board } from '../../types.ts';
import { watchParts, type WatchPart } from '../watch.ts';
import { Stage, ease, matte, solid, type Tag } from './stage.ts';

type Offset = [x: number, y: number, z: number];

interface Step {
	parts: WatchPart[];
	/** Where each part comes from, in mm from where it ends up. */
	moves?: Partial<Record<WatchPart, Offset>>;
	/** Which side of the watch is up. */
	up: 'front' | 'back';
	/** The board starts open beside the case, or lies there the whole time. */
	board?: 'closes' | 'open';
	wires?: 'loose' | 'soldered';
	distance?: number;
	around?: number;
}

const FRONT: WatchPart[] = ['case', 'screen', 'ribbon'];
const BACK: WatchPart[] = ['board', 'magnets', 'antenna'];
const CLOSED: WatchPart[] = [...FRONT, 'cover', 'battery', ...BACK];

/** In the same order as the steps under "Assemble" in docs/build-guide.md. */
export const ASSEMBLY_STEPS: Step[] = [
	{ parts: FRONT, moves: { screen: [0, 0, 16], ribbon: [0, 0, 16] }, up: 'front' },
	{ parts: [...FRONT, 'cover'], moves: { cover: [0, 0, 11] }, up: 'front' },
	{ parts: ['battery'], up: 'back', wires: 'loose', distance: 66 },
	{
		parts: [...FRONT, 'cover', 'battery'],
		moves: { battery: [0, 0, -16] },
		up: 'back',
		wires: 'loose'
	},
	{ parts: CLOSED, up: 'back', board: 'open', wires: 'soldered', distance: 112 },
	{ parts: CLOSED, up: 'back', board: 'closes' },
	{
		parts: [...CLOSED, 'upperBar', 'lowerBar'],
		moves: { upperBar: [0, 12, 0], lowerBar: [0, -12, 0] },
		up: 'front'
	},
	// The CAD model holds the plug 8 mm away from the contacts.
	{
		parts: [...CLOSED, 'upperBar', 'lowerBar', 'cable'],
		moves: { cable: [0, 0, -12] },
		up: 'back'
	},
	{ parts: [...CLOSED, 'upperBar', 'lowerBar'], up: 'front' }
];
const PLUG_GAP = 7.97;

/** Half the watch's height and thickness, so it turns about its middle. */
const MIDDLE = { y: 19, z: -1.86 };
/** Where the board lies when it's open: turned over, left of the case, with its skin side down. */
const OPEN: Offset = [-36, 0, -3.7];

function wires(ends: [plus: Offset[], minus: Offset[]]) {
	return new Group().add(
		...ends.map((points, i) =>
			solid(
				new TubeGeometry(
					new CatmullRomCurve3(points.map((point) => new Vector3(...point))),
					40,
					0.3,
					10
				),
				matte(i ? '#17181a' : '#d3151e', 0.55)
			)
		)
	);
}

export class Assembly extends Stage {
	#parts: Record<WatchPart, Object3D>;
	#back = new Group();
	#wires: Record<'loose' | 'soldered', Group>;
	#turning = new Group();
	#step = -1;
	#turn = 0;

	static async open(container: HTMLElement, board: Board) {
		return new Assembly(container, board, await watchParts(board));
	}

	private constructor(
		container: HTMLElement,
		board: Board,
		parts: Record<WatchPart, Object3D>
	) {
		super(container, () => {});
		this.#parts = parts;
		const watch = new Group();
		watch.position.set(0, -MIDDLE.y, -MIDDLE.z);
		for (const [name, part] of Object.entries(parts)) {
			part.traverse((mesh) => (mesh.castShadow = mesh.receiveShadow = true));
			(BACK.includes(name as WatchPart) ? this.#back : watch).add(part);
		}

		// The board's own bottom edge is 1.35 mm above the CAD model's zero.
		const padOf = (ref: string): Offset => {
			const [x, y] = board.spots.find((spot) => spot.ref === ref)!.pads[0].at;
			return [OPEN[0] - x, y + 1.35, OPEN[2] + 3.3];
		};
		const [plus, minus] = [padOf('BT1'), padOf('BT2')];
		this.#wires = {
			loose: wires([
				[[-6.8, 12.6, -1.5], [-12, 13, -2.4], [-19, 15, -1.6], [-26, 15.4, -0.6]],
				[[-6.8, 10.6, -1.5], [-12, 10.4, -2.4], [-19, 9, -1.6], [-25, 8.6, -0.6]]
			]), // prettier-ignore
			soldered: wires([
				[[-6.8, 12.6, -1.5], [-11, 14.6, -4.6], [-18, 15.4, -5], [plus[0], plus[1] + 0.8, -1.6], plus],
				[[-6.8, 10.6, -1.5], [-11, 9.4, -4.6], [-19, 9.6, -5], [minus[0], minus[1] - 0.8, -1.6], minus]
			]) // prettier-ignore
		};
		watch.add(this.#back, this.#wires.loose, this.#wires.soldered);
		this.#turning.add(watch);
		const lying = new Group().add(this.#turning);
		lying.rotation.x = -Math.PI / 2;
		this.scene.add(lying);
		this.mat.position.y = -1.9;
	}

	update(step: number, replay = false) {
		if (step === this.#step && !replay) return;
		const first = this.#step === -1;
		this.#step = step;
		const { up, board, distance = 82, around = -20 } = ASSEMBLY_STEPS[step];
		if (first) this.#turn = up === 'back' ? 1 : 0;
		// Turned over, the open board lies on the right.
		this.look({ at: [board ? 16 : 0, 0, 0], distance, around, down: 46 });
		this.play(ASSEMBLY_STEPS[step].moves || board ? 2600 : 1);
	}

	protected pose(p: number, seconds: number) {
		const { parts, moves = {}, up, board, wires } = ASSEMBLY_STEPS[this.#step];
		const goal = up === 'back' ? 1 : 0;
		this.#turn += Math.sign(goal - this.#turn) * Math.min(Math.abs(goal - this.#turn), seconds / 0.7);
		this.#turning.rotation.y = ease(this.#turn) * Math.PI;
		this.#turning.position.z = Math.sin(this.#turn * Math.PI) * 18;

		for (const [name, part] of Object.entries(this.#parts) as [WatchPart, Object3D][]) {
			part.visible = parts.includes(name);
			const order = Object.keys(moves).indexOf(name);
			const from = order === -1 ? [0, 0, 0] : moves[name]!;
			// Pieces that belong together arrive together, and the two bars one after the other.
			const late = name === 'lowerBar' ? 0.35 : 0;
			const left = 1 - ease((p - 0.15 - late) / 0.5);
			part.position.set(from[0] * left, from[1] * left, from[2] * left);
		}
		this.#parts.cable.position.z += PLUG_GAP;

		const open = board === 'open' ? 1 : board === 'closes' ? 1 - ease((p - 0.2) / 0.7) : 0;
		this.#back.rotation.y = open * Math.PI;
		this.#back.position.set(
			OPEN[0] * open,
			0,
			OPEN[2] * open - Math.sin(open * Math.PI) * 22
		);
		this.#wires.loose.visible = wires === 'loose';
		this.#wires.soldered.visible = wires === 'soldered';
		this.#wires.loose.position.copy(this.#parts.battery.position);
		return this.#turn !== goal;
	}

	protected tags(): Tag[] {
		return [];
	}
}
