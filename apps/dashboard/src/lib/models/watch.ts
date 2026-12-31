import {
	BoxGeometry,
	CanvasTexture,
	Group,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	SRGBColorSpace,
	type BufferGeometry,
	type Object3D
} from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Board } from '../types.ts';
import { ANTENNA, BATTERY, BOARD, COVER_STRIP, MAGNETS, PROTECTION, SCREEN } from './assembly.ts';
import { boardModel, disc } from './board.ts';
import { setLabel } from './viewer.ts';

interface Block {
	width: number;
	height: number;
	thickness: number;
	bottom: number;
	depth: number;
	x?: number;
}

function block({ width, height, thickness, bottom, depth, x = 0 }: Block, color: string) {
	const mesh = new Mesh(
		new BoxGeometry(width, height, thickness),
		new MeshStandardMaterial({ color, roughness: 0.55 })
	);
	mesh.position.set(x, bottom + height / 2, -depth - thickness / 2);
	return mesh;
}

/** James's own watch face, as the interactive model shows it. */
function drawWatchFace(): CanvasTexture {
	const size = 1024;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const context = canvas.getContext('2d')!;
	context.fillStyle = '#e2e5de';
	context.fillRect(0, 0, size, size);
	context.fillStyle = context.strokeStyle = '#1a1430';

	const [centerX, centerY, radius] = [size / 2, size * 0.47, size * 0.372];
	const radians = (degrees: number) => (-degrees * Math.PI) / 180;
	const ring = (from: number, to: number, width: number) => {
		context.lineWidth = width * size;
		context.beginPath();
		context.arc(centerX, centerY, radius, radians(from), radians(to));
		context.stroke();
	};
	ring(117, 21, 0.0085);
	ring(16, 164 - 360, 0.0085);
	ring(161, 118, 0.026);
	context.beginPath();
	context.arc(
		centerX + 0.82 * radius * Math.cos(radians(117)),
		centerY + 0.82 * radius * Math.sin(radians(117)),
		0.027 * size,
		0,
		2 * Math.PI
	);
	context.fill();

	// Heights are of the capitals, which are about 0.7 of the font size in Poppins.
	const write = (text: string, height: number, x: number, y: number, align: CanvasTextAlign) => {
		context.font = `700 ${(height / 0.7) * size}px Poppins, sans-serif`;
		context.textAlign = align;
		context.fillText(text, x * size, y * size);
	};
	write('2:55', 0.133, 0.5, 0.5, 'center');
	write('PR', 0.08, 0.5, 0.62, 'center');
	write('DEC 28', 0.058, 0.07, 0.95, 'left');
	write('10:20', 0.058, 0.93, 0.95, 'right');

	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;
}

function screen() {
	const { width, height, thickness, picture, bottom, topMargin, ledge } = SCREEN;
	const sheet = { width, thickness: thickness / 2 };
	const glass = '#c6cac2';
	const face = new Mesh(
		new PlaneGeometry(picture, picture),
		new MeshStandardMaterial({ map: drawWatchFace(), roughness: 0.35 })
	);
	face.position.set(0, bottom + height - topMargin - picture / 2, 0.01);
	return new Group().add(
		block({ ...sheet, height: height - ledge, bottom: bottom + ledge, depth: 0 }, glass),
		block({ ...sheet, height, bottom, depth: thickness / 2 }, glass),
		face
	);
}

function battery() {
	const { tapedEnd, ...cell } = BATTERY;
	return new Group().add(
		block({ ...cell, height: cell.height - tapedEnd, bottom: cell.bottom + tapedEnd }, '#d9dde4'),
		block(
			{ ...cell, width: cell.width - 1, height: 2.6, thickness: 1.8, depth: cell.depth + 0.2 },
			'#e8b23a'
		),
		block(PROTECTION, '#2f7d4f')
	);
}

function antenna() {
	const { thickness, width, depth, right, bottom, top, left } = ANTENNA;
	const strip = { depth, thickness: width };
	const color = '#c98a4b';
	return new Group().add(
		block(
			{ ...strip, width: thickness, height: top - bottom, bottom, x: right - thickness / 2 },
			color
		),
		block(
			{
				...strip,
				width: right - left,
				height: thickness,
				bottom: top - thickness,
				x: (left + right) / 2
			},
			color
		)
	);
}

export interface WatchModel {
	object: Object3D;
	/** Pulls the parts apart, from 0 (closed) to 1. */
	takeApart(amount: number): void;
}

/** The watch standing up, with its screen toward +Z. */
export function watchModel(board: Board, caseGeometry: BufferGeometry): WatchModel {
	// The case file has Z up and its front toward -Y.
	const smooth = toCreasedNormals(caseGeometry.rotateX(-Math.PI / 2), Math.PI / 6);
	const frame = new Mesh(smooth, new MeshStandardMaterial({ color: '#34383d', roughness: 0.75 }));

	const back = boardModel(board);
	back.position.set(0, BOARD.bottom, -BOARD.depth);

	const magnets = new Group();
	for (const [x, y] of MAGNETS.at) {
		const magnet = disc(MAGNETS.diameter, MAGNETS.thickness, '#aeb6c6');
		magnet.position.set(x, y, -MAGNETS.depth - MAGNETS.thickness / 2);
		magnets.add(magnet);
	}

	/** Each layer and how far it moves, in mm, when the watch is taken apart. */
	const layers: [layer: Object3D, name: string, travel: number][] = [
		[block(COVER_STRIP, '#26282c'), 'Cover strip', 17],
		[screen(), 'Screen', 13],
		[frame, 'Case', 0],
		[battery(), 'Battery, with its protection board', -9],
		[antenna(), 'GPS antenna', -9],
		[magnets, 'Magnets for the cable', -15],
		[back, 'Circuit board and back', -21]
	];
	const object = new Group();
	const rest = layers.map(([layer, title, travel]) => {
		object.add(setLabel(layer, { title }));
		return { layer, travel, z: layer.position.z };
	});
	return {
		object,
		takeApart(amount) {
			for (const { layer, travel, z } of rest) layer.position.z = z + travel * amount;
		}
	};
}
