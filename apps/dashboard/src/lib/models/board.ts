import {
	BoxGeometry,
	BufferAttribute,
	CanvasTexture,
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	SRGBColorSpace,
	Shape,
	ShapeGeometry,
	Vector2
} from 'three';
import type { Board, BoardFace, BoardPart, Pad, Point } from '../types.ts';
import { setLabel } from './viewer.ts';

const PIXELS_PER_MM = 56;

const INK = {
	mask: '#15181c',
	copper: '#20252b',
	track: '#2c333b',
	via: '#0d0f12',
	gold: '#e0b84a',
	print: '#e9edf0'
};

const PART_COLORS: [ref: RegExp, color: string][] = [
	[/^C\d/, '#c9a27a'],
	[/^[RL]\d/, '#8a8f99'],
	[/^TH/, '#6b8f71'],
	[/^J/, '#e9e4d4'],
	[/^Y/, '#d8dbe0'],
	[/^U6$/, '#c4c9d2']
];
const CHIP_COLOR = '#4a4f5a';

function trace(context: CanvasRenderingContext2D, points: Point[]) {
	context.beginPath();
	for (const [x, y] of points) context.lineTo(x, y);
}

function drawPad(context: CanvasRenderingContext2D, pad: Pad) {
	context.save();
	context.translate(...pad.at);
	context.rotate((pad.angle * Math.PI) / 180);
	if (pad.polygon) {
		trace(context, pad.polygon);
	} else {
		const [width, height] = pad.size;
		context.beginPath();
		context.roundRect(-width / 2, -height / 2, width, height, pad.radius);
	}
	context.fill();
	context.restore();
}

/** Draws one side of the board, seen from the parts side, so the back is drawn as if through glass. */
function drawFace(board: Board, face: BoardFace): CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(board.width * PIXELS_PER_MM);
	canvas.height = Math.round(board.height * PIXELS_PER_MM);
	const context = canvas.getContext('2d')!;
	context.fillStyle = INK.mask;
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.setTransform(PIXELS_PER_MM, 0, 0, -PIXELS_PER_MM, canvas.width / 2, canvas.height);
	context.lineCap = context.lineJoin = 'round';

	context.fillStyle = INK.copper;
	for (const points of face.copper) {
		trace(context, points);
		context.fill();
	}
	context.strokeStyle = INK.track;
	for (const { points, width } of face.tracks) {
		context.lineWidth = width;
		trace(context, points);
		context.stroke();
	}
	context.fillStyle = INK.via;
	for (const { at, diameter } of board.vias) {
		context.beginPath();
		context.arc(...at, diameter / 4, 0, 2 * Math.PI);
		context.fill();
	}
	context.fillStyle = INK.gold;
	for (const pad of face.pads) drawPad(context, pad);

	context.fillStyle = context.strokeStyle = INK.print;
	for (const { points, width } of face.printLines) {
		context.lineWidth = width;
		trace(context, points);
		context.stroke();
	}
	for (const { at, radius, width, filled } of face.printCircles) {
		context.lineWidth = width;
		context.beginPath();
		context.arc(...at, radius, 0, 2 * Math.PI);
		if (filled) context.fill();
		context.stroke();
	}
	context.textBaseline = 'middle';
	for (const { text, at, angle, size, align, mirrored } of face.printText) {
		context.save();
		context.translate(...at);
		context.rotate((angle * Math.PI) / 180);
		context.scale(mirrored ? -1 : 1, -1);
		context.textAlign = align;
		context.font = `600 ${size * 1.2}px Figtree, sans-serif`;
		const lines = text.split('\n');
		lines.forEach((line, i) =>
			context.fillText(line, 0, (i - (lines.length - 1) / 2) * size * 1.6)
		);
		context.restore();
	}

	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;
}

function faceMesh(board: Board, face: BoardFace, shape: Shape, z: number) {
	const geometry = new ShapeGeometry(shape);
	const position = geometry.getAttribute('position');
	const uv = new Float32Array(position.count * 2);
	for (let i = 0; i < position.count; i++) {
		uv[i * 2] = position.getX(i) / board.width + 0.5;
		uv[i * 2 + 1] = position.getY(i) / board.height;
	}
	geometry.setAttribute('uv', new BufferAttribute(uv, 2));
	const mesh = new Mesh(
		geometry,
		new MeshStandardMaterial({ map: drawFace(board, face), roughness: 0.55, side: DoubleSide })
	);
	mesh.position.z = z;
	return mesh;
}

function partMesh(part: BoardPart, thickness: number) {
	const [width, height] = part.size;
	const color = PART_COLORS.find(([ref]) => ref.test(part.ref))?.[1] ?? CHIP_COLOR;
	const mesh = new Mesh(
		new BoxGeometry(width, height, part.tall),
		new MeshStandardMaterial({ color, roughness: 0.6 })
	);
	const z = part.side === 'front' ? part.tall / 2 : -thickness - part.tall / 2;
	mesh.position.set(...part.at, z);
	mesh.rotation.z = (part.angle * Math.PI) / 180;
	return setLabel(mesh, { title: `${part.name}, ${part.ref}`, detail: part.value });
}

/** The board lying flat: parts face +Z from z = 0, and the skin side is at -thickness. */
export function boardModel(board: Board): Group {
	const shape = new Shape(board.outline.map((point) => new Vector2(...point)));
	const core = new Mesh(
		new ExtrudeGeometry(shape, { depth: board.thickness, bevelEnabled: false }),
		new MeshStandardMaterial({ color: '#2b2f2a', roughness: 0.8 })
	);
	core.position.z = -board.thickness;

	const group = new Group();
	group.add(
		core,
		faceMesh(board, board.front, shape, 0.005),
		faceMesh(board, board.back, shape, -board.thickness - 0.005),
		...board.parts.map((part) => partMesh(part, board.thickness))
	);
	return group;
}

export function disc(diameter: number, tall: number, color: string) {
	const mesh = new Mesh(
		new CylinderGeometry(diameter / 2, diameter / 2, tall, 40),
		new MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.7 })
	);
	mesh.rotation.x = Math.PI / 2;
	return mesh;
}
