import {
	CatmullRomCurve3,
	Color,
	ConeGeometry,
	CylinderGeometry,
	ExtrudeGeometry,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	Path,
	PlaneGeometry,
	Shape,
	SphereGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
	type Object3D
} from 'three';
import holderUrl from '@gps-watch/hardware/models/web/stencil-holder.glb?url';
import type { Board, Pad, Point } from '../../types.ts';
import { bareBoard } from '../board.ts';
import { loadParts } from '../gltf.ts';
import { detailedPart, isBig, isLate, isTiny, padOutline, type DetailedPart } from './parts.ts';
import { Stage, box, ease, matte, metal, solid, type Shot, type Tag } from './stage.ts';

/** In the same order as the steps under "Solder" in docs/build-guide.md. */
export const SOLDER_STEPS = [
	{ name: 'parts', shot: [[0, 2, -3], 48, -24, 49], length: 1400 },
	{ name: 'line up', shot: [[0, 0, -4], 178, -17, 48], length: 4600 },
	{ name: 'paste', shot: [[0, 0, -4], 88, -17, 49], length: 6800 },
	{ name: 'tiny', shot: [[0, 0, 0.4], 40, -5, 29], length: 5600 },
	{ name: 'chips', shot: [[0, 0, 0.4], 40, -5, 29], length: 2800 },
	{ name: 'big', shot: [[1, 0, -0.5], 42, -7, 34], length: 2400 },
	{ name: 'heat', shot: [[0, 0, -8], 58, -23, 52], length: 6500 },
	{ name: 'check', shot: [[1, 0, -5], 10, -17, 34], length: 300 },
	{ name: 'test', shot: [[0, 0, -1], 43, -6, 34], length: 500 },
	{ name: 'antenna', shot: [[3, 0, -12], 58, 29, 49], length: 4200 },
	{ name: 'motor', shot: [[-9, 0, 1], 26, -17, 40], length: 4200 }
] as const;
const BACK_SHOT = [[2, 0, -9], 60, 0, 29] as const;

const shotOf = ([at, distance, around, down]: readonly [
	readonly [number, number, number],
	number,
	number,
	number
]): Shot => ({ at: [...at], distance, around, down });

/** The world's zero sits this far above the board's bottom edge, with +Z toward the viewer. */
const BOTTOM = 6.7;
/** The middle of the holder and stencil, on the world's Z. The stencil is 100 mm square. */
const HOLDER_Z = -3.4;
const HOLDER_TOP = 5;
const POSTS = [-38, 32];

const TEST_PADS: Record<string, string> = {
	TP1: 'DIO',
	TP2: 'CLK',
	TP3: 'RST',
	TP4: '3V1',
	TP5: 'GND'
};

export interface SolderState {
	step: number;
	/** The part someone picked. */
	selected: string | null;
	/** The parts from the packet that is open. */
	packet: string[] | null;
	placed: ReadonlySet<string>;
	/** Whether the bridge has been wiped off. */
	wiped: boolean;
	turned: boolean;
}

const shapeOf = (points: Point[]) => new Shape(points.map((point) => new Vector2(...point)));
const holeOf = (points: Point[]) => new Path(points.map((point) => new Vector2(...point)));
const flat = (shape: Shape | Shape[], depth: number) =>
	new ExtrudeGeometry(shape, { depth, bevelEnabled: false });

function wire(points: [number, number, number][], color: string) {
	const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
	return solid(new TubeGeometry(curve, 40, 0.3, 10), matte(color, 0.55));
}

const DULL = new Color('#8d9399');
const SHINY = new Color('#eef1f3');
const TAPE = () => {
	const tape = matte('#e39a1f', 0.45);
	tape.transparent = true;
	tape.opacity = 0.88;
	return tape;
};

export class Soldering extends Stage {
	#board: Board;
	#parts = new Map<string, DetailedPart>();
	#paste = new Map<string, { mesh: Mesh<ExtrudeGeometry, MeshStandardMaterial>; z: number }>();
	#glow = new Map<string, Mesh>();
	/** Everything that moves with the board. World axes. */
	#rig = new Group();
	/** The same, in the board's own axes: X right, Y up from its bottom edge, Z out of it. */
	#flat = new Group();
	#state: SolderState = {
		step: 0,
		selected: null,
		packet: null,
		placed: new Set(),
		wiped: false,
		turned: false
	};
	#turn = 0;

	#holder: Object3D;
	#stencil: Group;
	#hinge = box([84, 0.07, 9], TAPE());
	#blade = new Group();
	#hotplate = new Group();
	#heat = new MeshStandardMaterial({
		color: '#25282c',
		roughness: 0.6,
		metalness: 0.3,
		emissive: '#ff3c08'
	});
	#plate = box([54, 1.2, 50], metal('#a9b1b6', 0.38), [0, -1.02, -10.6]);
	#tapes = new Group();
	#iron = new Group();
	#bridge = solid(new SphereGeometry(0.3, 20, 14), metal('#e9edf0', 0.18));
	#clips = new Group();
	#antenna = new Group();
	#antennaJoint = solid(new SphereGeometry(0.42, 20, 12), metal('#e9edf0', 0.18));
	#motor!: DetailedPart;
	#motorJoints = new Group();

	static async open(
		container: HTMLElement,
		board: Board,
		onpick: (ref: string | null) => void
	) {
		const part = await loadParts(holderUrl);
		return new Soldering(container, board, part('holder'), onpick);
	}

	private constructor(
		container: HTMLElement,
		board: Board,
		holder: Object3D,
		onpick: (ref: string | null) => void
	) {
		super(container, (hit) => {
			let at = hit;
			while (at && !at.userData.ref) at = at.parent;
			onpick(at?.userData.ref ?? null);
		});
		this.#board = board;
		this.#flat.rotation.x = -Math.PI / 2;
		this.#flat.position.z = BOTTOM;
		this.#rig.add(this.#flat);
		this.#flat.add(bareBoard(board));
		this.#addParts();

		this.#holder = holder;
		holder.position.set(0, -HOLDER_TOP, HOLDER_Z);
		holder.traverse((mesh) => (mesh.castShadow = mesh.receiveShadow = true));
		this.#stencil = this.#makeStencil();
		this.#hinge.position.set(0, 0.16, HOLDER_Z - 50.5);
		this.#makeTools();
		this.#makeAntenna();
		this.scene.add(
			this.#rig,
			holder,
			this.#stencil,
			this.#hinge,
			this.#blade,
			this.#hotplate,
			this.#plate,
			this.#tapes,
			this.#iron
		);
	}

	/** Moves the camera and replays the step only when the change calls for it. */
	update(state: SolderState, replay = false) {
		const before = this.#state;
		this.#state = state;
		const { step, selected, packet, turned } = state;
		const { shot, length } = SOLDER_STEPS[step];
		const newStep = step !== before.step || replay;
		if (selected) this.look(this.#closeUp(selected));
		else if (newStep || before.selected || turned !== before.turned) {
			this.look(shotOf(turned ? BACK_SHOT : shot));
		}
		if (newStep) this.play(length);
		else if (packet && packet !== before.packet) this.play(1500);
		else this.draw();
	}

	#closeUp(ref: string): Shot {
		const { part } = this.#parts.get(ref)!;
		const { around, down } = shotOf(SOLDER_STEPS[this.#state.step].shot);
		return {
			at: [part.at[0], 0, BOTTOM - part.at[1]],
			distance: Math.max(11, part.size[0] * 2.6),
			around,
			down
		};
	}

	#addParts() {
		const spots = new Map(this.#board.spots.map((spot) => [spot.ref, spot]));
		for (const part of this.#board.parts) {
			const detailed = detailedPart(part, spots.get(part.ref)!);
			this.#flat.add(detailed.object);
			detailed.object.traverse((mesh) => (mesh.castShadow = mesh.receiveShadow = true));
			if (isLate(part)) {
				this.#motor = detailed;
				for (const { at } of spots.get(part.ref)!.pads) {
					const joint = solid(new SphereGeometry(0.42, 20, 12), metal('#e9edf0', 0.18));
					joint.scale.set(0.9, 1.2, 0.7);
					joint.position.set(...at, 0.08);
					this.#motorJoints.add(joint);
				}
				this.#flat.add(this.#motorJoints);
				continue;
			}
			this.#parts.set(part.ref, detailed);
			if (isTiny(part)) {
				const [w, h] = part.size;
				const glow = new Mesh(
					new PlaneGeometry(w * 2.1, h * 2.1),
					new MeshBasicMaterial({ color: '#ffd21f' })
				);
				glow.position.set(...part.at, 0.012);
				glow.rotation.z = (part.angle * Math.PI) / 180;
				this.#glow.set(part.ref, glow);
				this.#flat.add(glow);
			}
		}
		for (const ref of [...this.#parts.keys(), 'BT1', 'BT2']) {
			const pads = spots.get(ref)!.pads;
			const mesh = solid(
				flat(pads.map((pad) => shapeOf(padOutline(pad))), 0.1),
				new MeshStandardMaterial()
			) as Mesh<ExtrudeGeometry, MeshStandardMaterial>;
			mesh.position.z = 0.02;
			this.#flat.add(mesh);
			this.#paste.set(ref, { mesh, z: BOTTOM - this.#center(pads)[1] });
		}
		// One bridge between two of the connector's contacts, for the step that looks for them.
		const contacts = spots.get('J2')!.pads.filter(({ size }) => size[0] < 0.5);
		const [left, right] = contacts
			.toSorted((a, b) => a.at[0] - b.at[0])
			.slice(contacts.length / 2 + 1);
		this.#bridge.scale.set(1.25, 0.9, 0.7);
		this.#bridge.position.set((left.at[0] + right.at[0]) / 2, left.at[1], 0.16);
		this.#flat.add(this.#bridge);
	}

	#center(pads: Pad[]): Point {
		const mean = (axis: 0 | 1) => pads.reduce((sum, { at }) => sum + at[axis], 0) / pads.length;
		return [mean(0), mean(1)];
	}

	#spot(ref: string): Point {
		return this.#center(this.#board.spots.find((spot) => spot.ref === ref)!.pads);
	}

	/** Its openings come from the board's own pads. It turns about its taped back edge. */
	#makeStencil() {
		const [back, front] = [BOTTOM - HOLDER_Z + 50, BOTTOM - HOLDER_Z - 50];
		const sheet = shapeOf([[-50, back], [50, back], [50, front], [-50, front]]); // prettier-ignore
		for (const ref of this.#parts.keys()) {
			for (const pad of this.#board.spots.find((spot) => spot.ref === ref)!.pads) {
				sheet.holes.push(holeOf(padOutline(pad)));
			}
		}
		for (const x of POSTS) {
			const hole = new Path();
			hole.absarc(x, BOTTOM - HOLDER_Z + 38, 2, 0, 2 * Math.PI);
			sheet.holes.push(hole);
		}
		const steel = solid(flat(sheet, 0.08), metal('#aab4bb', 0.42));
		steel.receiveShadow = false;
		steel.rotation.x = -Math.PI / 2;
		steel.position.z = back;
		const stencil = new Group().add(steel);
		stencil.position.set(0, 0.03, HOLDER_Z - 50);
		return stencil;
	}

	#makeTools() {
		const steel = metal('#c9d0d5');
		for (const side of [-1, 1]) {
			this.#tapes.add(box([12, 0.07, 5], TAPE(), [side * 15, 0.04, -23.5]));
		}
		this.#hotplate.add(
			box([46, 1.2, 48], metal('#3b4046', 0.5), [0, -1.5, -10.6]),
			box([40, 0.46, 42], this.#heat, [0, -0.65, -10.6])
		);

		const slanted = new Group().add(
			box([40, 6, 0.25], steel, [0, 3, 0]),
			box([40, 3, 1.4], matte('#1c1e21'), [0, 6.6, 0])
		);
		slanted.rotation.x = 0.45;
		this.#blade.add(slanted, box([34, 0.5, 0.9], matte('#878d93', 0.95), [0, 0.28, 0.75]));

		const tip = new Group();
		const handle = matte('#20262c', 0.7);
		const rods: [top: number, bottom: number, length: number, at: number, of: typeof steel][] = [
			[0.35, 0.05, 2.2, 1.1, steel],
			[0.75, 0.35, 0.8, 2.6, steel],
			[0.75, 0.75, 5, 5.5, steel],
			[1.5, 1.1, 2, 9, matte('#e0572a')],
			[1.5, 1.5, 14, 17, handle]
		];
		for (const [top, bottom, length, at, material] of rods) {
			const rod = solid(new CylinderGeometry(top, bottom, length, 24), material);
			rod.position.y = at;
			tip.add(rod);
		}
		tip.rotation.set(0.35, 0, 0.6);
		this.#iron.add(tip);

		for (const [ref, color, side] of [
			['BT1', '#d3151e', -1],
			['BT2', '#17181a', 1]
		] as const) {
			const [x, y] = this.#spot(ref);
			const clip = solid(new ConeGeometry(0.42, 1.6, 18), steel);
			clip.position.set(x, y, 0.85);
			clip.rotation.x = -Math.PI / 2;
			this.#clips.add(
				clip,
				wire(
					[
						[x, y, 1.5],
						[x + side * 0.5, y + 1, 3],
						[x + side * 3, y + 7, 3],
						[x + side * 6, y + 20, -1],
						[x + side * 8, y + 60, -1.6]
					],
					color
				)
			);
		}
		this.#flat.add(this.#clips);
	}

	#makeAntenna() {
		// The strip stands on its edge along the right and top walls, with its foot on the AE1 pad.
		const copper = metal('#e09a55', 0.35);
		copper.metalness = 0.35;
		const foot = this.#spot('AE1');
		const [right, top] = [this.#board.width / 2 - 1.08, this.#board.height - 1.28];
		const left = -8;
		this.#antenna.add(
			box([0.1, top - foot[1], 1.5], copper, [right, (top + foot[1]) / 2, 0.77]),
			box([right - left, 0.1, 1.5], copper, [(right + left) / 2, top, 0.77])
		);
		this.#antennaJoint.scale.set(1.05, 1.3, 0.75);
		this.#antennaJoint.position.set(...foot, 0.08);
		this.#flat.add(this.#antenna, this.#antennaJoint);
	}

	protected override pickable() {
		return [...this.#parts.values()].map(({ object }) => object).filter(({ visible }) => visible);
	}

	/** Lowers the parts onto the board one after another. */
	#lower(refs: string[], progress: number, height = 9) {
		const span = 1.6;
		const gap = 0.35;
		refs.forEach((ref, i) => {
			const { object } = this.#parts.get(ref)!;
			const amount = ease((progress * (refs.length * gap + span) - i * gap) / span);
			object.visible = amount > 0;
			object.position.z = height * (1 - amount);
		});
	}

	protected pose(p: number, seconds: number) {
		const { step, packet, placed, wiped, turned } = this.#state;
		const { name } = SOLDER_STEPS[step];
		const parts = [...this.#parts.values()].map(({ part }) => part);
		const refs = (test: (part: (typeof parts)[number]) => boolean) =>
			parts.filter(test).map(({ ref }) => ref);
		const tiny = refs(isTiny);
		const big = refs(isBig);
		const chips = refs((part) => !isTiny(part) && !isBig(part));

		for (const { object } of this.#parts.values()) {
			object.position.z = 0;
			object.visible = false;
		}
		const settled = [step > 3 && tiny, step > 4 && chips, step > 5 && big];
		for (const ref of settled.flatMap((list) => list || [])) {
			this.#parts.get(ref)!.object.visible = true;
		}

		const inHolder = name === 'line up' || name === 'paste';
		this.#holder.visible = inHolder;
		this.#stencil.visible = this.#hinge.visible = name === 'paste';
		this.#stencil.rotation.x = 0;
		this.#stencil.position.y = 0.03;
		this.#hinge.position.y = 0.16;
		this.#blade.visible = this.#iron.visible = this.#clips.visible = false;
		this.#hotplate.visible = name === 'heat';
		this.#plate.visible = step > 2 && step < 6;
		this.#tapes.visible = step > 2 && step < 7;
		this.mat.position.y = inHolder ? -HOLDER_TOP - 0.02 : -2.2;
		this.#heat.emissiveIntensity = 0;
		this.#bridge.visible = name === 'check' && !wiped;
		this.#parts.get('J2')!.seeThrough!(name === 'check');
		this.#antenna.visible = this.#antennaJoint.visible = step > 9;
		this.#antenna.position.z = 0;
		this.#motor.object.visible = this.#motorJoints.visible = false;
		for (const [ref, glow] of this.#glow) {
			glow.visible = name === 'tiny' && Boolean(packet?.includes(ref));
		}

		let melted = step > 6 ? 1 : 0;
		let pasted = step > 2;
		let swept = Infinity;
		let drop = 0;
		let slide = 0;

		if (name === 'parts') {
			for (const { object, part } of this.#parts.values()) {
				object.visible = true;
				const lift = { U6: 5, U5: 4.5, J2: 6.5 }[part.ref] ?? (isTiny(part) ? 1.8 : 3.2);
				object.position.z = lift * ease(p * 1.3);
			}
		} else if (name === 'line up') {
			drop = 12 * (1 - ease(p / 0.3));
			slide = -0.5 * (1 - ease((p - 0.3) / 0.1));
			const lowered = ease((p - 0.48) / 0.28);
			const taped = ease((p - 0.84) / 0.16);
			this.#stencil.visible = lowered > 0;
			this.#stencil.position.y = 0.03 + 16 * (1 - lowered);
			this.#hinge.visible = taped > 0;
			this.#hinge.position.y = 0.16 + 9 * (1 - taped);
		} else if (name === 'paste') {
			const stroke = (p - 0.12) / 0.48;
			this.#stencil.rotation.x = -1.25 * ease((p - 0.68) / 0.3);
			this.#blade.visible = stroke > -0.15 && stroke < 1.1;
			swept = -27 + 42 * Math.min(Math.max(stroke, 0), 1);
			this.#blade.position.set(0, 0.14 + Math.max(stroke - 1, 0) * 60, swept);
			pasted = stroke > 0;
		} else if (name === 'tiny') {
			if (packet) {
				for (const ref of tiny) this.#parts.get(ref)!.object.visible = placed.has(ref);
				this.#lower(packet, p);
			} else this.#lower(tiny, p);
		} else if (name === 'chips') this.#lower(chips, p);
		else if (name === 'big') this.#lower(big, p);
		else if (name === 'heat') {
			const heat = p < 0.75 ? ease(p / 0.6) : 1 - ease((p - 0.75) / 0.25);
			this.#heat.emissiveIntensity = heat * 0.9;
			melted = ease((p - 0.42) / 0.2);
		} else if (name === 'test') this.#clips.visible = !turned && this.#turn < 0.02;
		else if (name === 'antenna') {
			this.#antenna.visible = true;
			this.#antenna.position.z = 9 * (1 - ease(p / 0.32));
			this.#antennaJoint.visible = p > 0.62;
			if (p > 0.38 && p < 0.95) {
				const near = Math.min(1, Math.sin((Math.PI * (p - 0.38)) / 0.57) * 1.7);
				const [x, y] = this.#spot('AE1');
				this.#iron.visible = true;
				this.#iron.position.set(x - 0.4, 0.3 + 4 * (1 - near), BOTTOM - y + 0.45);
			}
		} else if (name === 'motor') {
			this.#motor.object.visible = this.#motorJoints.visible = true;
			this.#motor.object.position.z = 8 * (1 - ease(p / 0.32));
			// The iron does one wire, then the other.
			this.#motorJoints.children.forEach((joint, i) => {
				const [from, to] = [0.38 + i * 0.3, 0.66 + i * 0.3];
				joint.visible = p > (from + to) / 2;
				if (p <= from || p >= to) return;
				const near = Math.min(1, Math.sin((Math.PI * (p - from)) / (to - from)) * 1.7);
				this.#iron.visible = true;
				this.#iron.position.set(
					joint.position.x,
					0.3 + 4 * (1 - near),
					BOTTOM - joint.position.y + 0.3
				);
			});
		}

		for (const [ref, { mesh, z }] of this.#paste) {
			const isWirePad = ref.startsWith('BT');
			const melt = isWirePad ? 1 : melted;
			mesh.visible = isWirePad
				? step > 9 || (step === 9 && p > 0.97)
				: pasted && (name !== 'paste' || z < swept - 0.6);
			mesh.material.color.copy(DULL).lerp(SHINY, melt);
			mesh.material.roughness = 0.95 - 0.75 * melt;
			mesh.material.metalness = 0.05 + 0.85 * melt;
			mesh.scale.z = isWirePad ? 2 : 1 - 0.35 * melt;
		}

		const goal = turned ? 1 : 0;
		this.#turn += Math.sign(goal - this.#turn) * Math.min(Math.abs(goal - this.#turn), seconds / 0.8);
		this.#rig.rotation.z = ease(this.#turn) * Math.PI;
		this.#rig.position.set(-slide, drop + Math.sin(this.#turn * Math.PI) * 17, slide);
		return this.#turn !== goal;
	}

	protected tags(): Tag[] {
		const { step, selected, packet, wiped, turned } = this.#state;
		const { name } = SOLDER_STEPS[step];
		this.#rig.updateMatrixWorld();
		const tag = (text: string, [x, y]: Point, height: number, more: Partial<Tag> = {}): Tag => ({
			text,
			at: this.#flat.localToWorld(new Vector3(x, y, height)),
			...more
		});
		const partTag = (ref: string): Tag[] => {
			const { object, part } = this.#parts.get(ref)!;
			if (!object.visible) return [];
			const height = object.position.z + part.tall + 0.7;
			return [tag(ref, part.at, height, { strong: ref === selected })];
		};
		if (selected) return partTag(selected);
		if (turned) return this.#turn === 1 ? this.#contactTags(tag) : [];

		const all = [...this.#parts.values()].map(({ part }) => part);
		if (name === 'parts') return all.filter((part) => !isTiny(part)).flatMap(({ ref }) => partTag(ref));
		if (name === 'tiny') {
			return (packet ?? all.filter(isTiny).map(({ ref }) => ref)).flatMap(partTag);
		}
		if (name === 'chips') {
			return all
				.filter((part) => !isTiny(part) && !isBig(part))
				.flatMap(({ ref }) => partTag(ref));
		}
		if (name === 'big') return all.filter(isBig).flatMap(({ ref }) => partTag(ref));
		if (name === 'test') {
			return [
				tag('+', this.#spot('BT1'), 1.8),
				tag('−', this.#spot('BT2'), 1.8),
				...Object.entries(TEST_PADS).map(([ref, text], i) =>
					tag(text, this.#spot(ref), 0.2, { side: i % 2 ? undefined : 'below' })
				)
			];
		}
		if (name === 'motor') {
			return this.#motorJoints.children.map(({ position: { x, y } }, i) =>
				tag(i ? '−' : '+', [x, y - 0.6], 0.2, { side: 'below' })
			);
		}
		if (name === 'check' && !wiped) {
			const { x, y } = this.#bridge.position;
			return [tag('Bridge', [x, y], 0.9, { strong: true })];
		}
		return [];
	}

	/** The four charging contacts on the skin side. Seen from the parts side, power is top right. */
	#contactTags(tag: (text: string, at: Point, height: number, more: Partial<Tag>) => Tag) {
		const pads = this.#board.spots.find(({ ref }) => ref === 'J1')!.pads;
		const middle = this.#center(pads);
		return pads.map(({ at }) => {
			const [right, top] = [at[0] > middle[0], at[1] > middle[1]];
			const text = top ? (right ? 'Power' : 'Ground') : right ? 'Data −' : 'Data +';
			return tag(text, at, -0.9, { side: right ? 'left' : 'right' });
		});
	}
}
