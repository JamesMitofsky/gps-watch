import {
	CatmullRomCurve3,
	CylinderGeometry,
	Group,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	TubeGeometry,
	Vector3
} from 'three';
import type { BoardPart, Pad, Point, Spot } from '../../types.ts';
import { box, drawn, matte, metal, solid } from './stage.ts';

/** Both ways round are fine for these. Every other part has a pin 1. */
export const isSymmetric = ({ ref }: { ref: string }) => /^(C|R|L|TH|Y)\d/.test(ref);
export const isTiny = ({ ref }: { ref: string }) => /^(C|R|L|TH)\d/.test(ref);
/** The motor goes on by hand, after the hot plate. */
export const isLate = ({ ref }: { ref: string }) => ref === 'M1';
export const isBig = ({ ref }: { ref: string }) => /^(U5|U6|J2)$/.test(ref);

/** A pad's edge, going round it once. */
export function padOutline({ at: [x, y], angle, size, radius, polygon }: Pad): Point[] {
	const [halfWidth, halfHeight] = [size[0] / 2 - radius, size[1] / 2 - radius];
	const corners: [x: number, y: number, from: number][] = [
		[halfWidth, halfHeight, 0],
		[-halfWidth, halfHeight, 90],
		[-halfWidth, -halfHeight, 180],
		[halfWidth, -halfHeight, 270]
	];
	const edge: Point[] =
		polygon ??
		corners.flatMap(([cx, cy, from]) =>
			(radius ? [0, 22.5, 45, 67.5, 90] : [0]).map((step): Point => {
				const way = ((from + step) * Math.PI) / 180;
				return [cx + radius * Math.cos(way), cy + radius * Math.sin(way)];
			})
		);
	const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
	return edge.map(([px, py]) => [x + px * cos - py * sin, y + px * sin + py * cos]);
}

const TIN = () => metal('#dfe3e6');
const BLACK = () => matte('#1c1e21', 0.55);

/** Two-ended parts: a colored middle between two metal caps. */
function chipBody(group: Group, { ref, size: [w, h], tall }: BoardPart) {
	const color = ref[0] === 'C' ? '#a88462' : ref[0] === 'T' ? '#3f4a3f' : '#17181a';
	group.add(box([w * 0.56, h * 0.96, tall * 0.96], matte(color), [0, 0, tall / 2]));
	for (const side of [-1, 1]) {
		group.add(box([w * 0.24, h, tall], TIN(), [side * w * 0.38, 0, tall / 2]));
	}
}

/** The screen's ribbon connector. The see-through parts are for looking at the contacts below. */
function connectorBody(group: Group, { size: [w, h], tall }: BoardPart, contacts: Pad[], y: number) {
	const ivory = matte('#cbc2aa', 0.75);
	const hides = [
		box([w - 0.7, 1.15, 0.32], matte('#2a2c2f', 0.5), [0, 1.25, 0.84]),
		box([w - 1.2, 0.12, 0.3], matte('#1a1a1a', 0.9), [0, -h / 2, 0.45])
	];
	group.add(
		box([w, h, tall / 2], ivory, [0, 0, tall / 4]),
		box([w, h * 0.55, tall / 2], ivory, [0, -0.3, tall * 0.75]),
		...hides
	);
	for (const pad of contacts) {
		if (pad.size[0] < 0.5) group.add(box([0.18, 0.55, 0.1], TIN(), [pad.at[0], y + 0.6, 0.06]));
	}
	return (clear: boolean) => {
		ivory.transparent = clear;
		ivory.opacity = clear ? 0.16 : 1;
		for (const mesh of hides) mesh.visible = !clear;
	};
}

export interface DetailedPart {
	object: Group;
	part: BoardPart;
	/** Only on the connector: makes it see-through. */
	seeThrough?: (clear: boolean) => void;
}

/** One part, drawn closely enough to recognize it and see which way round it goes. */
export function detailedPart(part: BoardPart, spot: Spot): DetailedPart {
	const {
		ref,
		size: [w, h],
		tall
	} = part;
	const object = new Group();
	const body = new Group();
	body.position.set(...part.at, 0.1);
	body.rotation.z = (part.angle * Math.PI) / 180;
	object.add(body);
	object.userData.ref = ref;

	let seeThrough: DetailedPart['seeThrough'];
	if (isTiny(part)) chipBody(body, part);
	else if (ref[0] === 'J') {
		seeThrough = connectorBody(body, part, spot.pads, spot.pads[0].at[1] - part.at[1]);
	} else if (part.isRound) {
		const can = solid(new CylinderGeometry(w / 2, w / 2, tall, 64), metal('#cfd5da', 0.3));
		can.rotation.x = Math.PI / 2;
		can.position.z = tall / 2;
		body.add(can);
		// Its two wires, from the can's edge to their pads.
		const [px, py] = [spot.pads[0].at[0] - part.at[0], spot.pads[0].at[1] - part.at[1]];
		const edge = Math.atan2(py, px);
		for (const [i, pad] of spot.pads.entries()) {
			const out = edge + (i ? 0.1 : -0.1);
			const path = new CatmullRomCurve3([
				new Vector3(part.at[0] + Math.cos(out) * (w / 2 - 0.1), part.at[1] + Math.sin(out) * (w / 2 - 0.1), 0.5),
				new Vector3(pad.at[0] - 0.3, pad.at[1] + 0.35 + i * 0.2, 0.55),
				new Vector3(pad.at[0], pad.at[1], 0.25)
			]);
			object.add(solid(new TubeGeometry(path, 24, 0.16, 10), matte(i ? '#17181a' : '#d3151e', 0.55)));
		}
	} else if (ref[0] === 'Y') {
		body.add(
			box([w, h, tall * 0.6], matte('#6d665c'), [0, 0, tall * 0.3]),
			box([w * 0.9, h * 0.84, tall * 0.4], metal('#c9d0d5'), [0, 0, tall * 0.8])
		);
	} else {
		body.add(box([w, h, tall], BLACK(), [0, 0, tall / 2]));
		const legs = /^(U2|D1)$/.test(ref) ? spot.pads : [];
		for (const { at } of legs) {
			const inward = at[0] > part.at[0] ? -0.12 : 0.12;
			object.add(box([0.5, 0.2, 0.12], TIN(), [at[0] + inward, at[1], 0.16]));
		}
	}
	if (/^U[56]$/.test(ref)) {
		const name = drawn(512, 256, (context) => {
			context.fillStyle = '#c9ced3';
			context.font = '600 84px Figtree, sans-serif';
			context.textAlign = 'center';
			context.fillText(part.value, 256, 150, 480);
		});
		const label = new Mesh(
			new PlaneGeometry(w * 0.8, w * 0.4),
			new MeshBasicMaterial({ map: name, transparent: true })
		);
		label.position.set(...part.at, tall + 0.115);
		object.add(label);
	}
	if (!isSymmetric(part) && !isLate(part)) object.add(pinOne(part, spot));
	return { object, part, seeThrough };
}

/** The red dot on top of a part, in the corner nearest its pin 1. */
function pinOne({ at, angle, size, tall, ref }: BoardPart, spot: Spot) {
	const [w, h] = Math.abs(angle % 180) > 45 ? [size[1], size[0]] : size;
	const radius = /^U[56]$/.test(ref) ? 0.26 : ref[0] === 'J' ? 0.2 : 0.14;
	const within = (value: number, center: number, length: number) => {
		const room = length / 2 - radius * 1.5;
		return Math.min(Math.max(value, center - room), center + room);
	};
	const [x, y] = spot.pads[0].at;
	const dot = new Mesh(
		new CylinderGeometry(radius, radius, 0.03, 24),
		new MeshBasicMaterial({ color: '#ff2a2a' })
	);
	dot.rotation.x = Math.PI / 2;
	dot.position.set(within(x, at[0], w), within(y, at[1], h), tall + 0.13);
	return dot;
}

