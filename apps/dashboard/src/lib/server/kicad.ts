import { parse as parseCsv } from 'csv-parse/sync';
import type { Board, BoardFace, BoardPart, Pad, Point } from '../types.ts';

/** KiCad files are nested lists: `(name value (name value) ...)`. */
type Expr = [name: string, ...values: (string | Expr)[]];

function parseExpr(source: string): Expr {
	const stack: (string | Expr)[][] = [[]];
	for (const [token] of source.matchAll(/"(?:[^"\\]|\\.)*"|[()]|[^\s()"]+/g)) {
		if (token === '(') stack.push([]);
		else if (token === ')') {
			const done = stack.pop() as Expr;
			if (!stack.length) throw new Error('Unbalanced brackets in the KiCad file');
			stack[stack.length - 1].push(done);
		} else stack[stack.length - 1].push(token[0] === '"' ? JSON.parse(token) : token);
	}
	const root = stack[0][0];
	if (stack.length !== 1 || !Array.isArray(root)) throw new Error('Not a complete KiCad file');
	return root;
}

const all = (expr: Expr, ...names: string[]) =>
	expr.filter((item): item is Expr => Array.isArray(item) && names.includes(item[0]));
const one = (expr: Expr, name: string) => all(expr, name)[0] as Expr | undefined;
const text = (expr: Expr, name: string) => String(one(expr, name)?.[1] ?? '');
const number = (expr: Expr, name: string, index = 1) => Number(one(expr, name)?.[index] ?? 0);
const point = (expr: Expr, name: string): Point => [number(expr, name, 1), number(expr, name, 2)];

const lineWidth = (expr: Expr) => {
	const stroke = one(expr, 'stroke');
	return stroke ? number(stroke, 'width') : number(expr, 'width');
};
const layersOf = (expr: Expr) => (one(expr, 'layers') ?? one(expr, 'layer') ?? []).slice(1);
const isHidden = (expr: Expr) => expr.includes('hide') || text(expr, 'hide') === 'yes';

const round = (value: number) => Math.round(value * 1000) / 1000 || 0;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

type Transform = (point: Point) => Point;

/** Moves a point from a footprint's own axes to the board's. KiCad's Y runs down. */
function placeAt([x, y]: Point, degrees: number): Transform {
	const cos = Math.cos(radians(degrees));
	const sin = Math.sin(radians(degrees));
	return ([px, py]) => [x + px * cos + py * sin, y - px * sin + py * cos];
}

function arcPoints(start: Point, middle: Point, end: Point, steps = 12): Point[] {
	const [ax, ay] = start;
	const [bx, by] = middle;
	const [cx, cy] = end;
	const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
	if (Math.abs(d) < 1e-9) return [start, end];
	const [a2, b2, c2] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
	const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
	const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
	const radius = Math.hypot(ax - x, ay - y);
	const turn = (angle: number) => ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
	const from = Math.atan2(ay - y, ax - x);
	const toMiddle = turn(Math.atan2(by - y, bx - x) - from);
	const toEnd = turn(Math.atan2(cy - y, cx - x) - from);
	const sweep = toMiddle < toEnd ? toEnd : toEnd - 2 * Math.PI;
	return Array.from({ length: steps + 1 }, (_, i) => {
		const angle = from + (sweep * i) / steps;
		return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
	});
}

/** The points of a line, arc, rectangle or polygon, whether drawn on the board or in a footprint. */
function strokePoints(shape: Expr): Point[] | null {
	const kind = shape[0].replace(/^(gr|fp)_/, '');
	if (kind === 'line' || kind === 'segment') return [point(shape, 'start'), point(shape, 'end')];
	if (kind === 'arc') {
		return arcPoints(point(shape, 'start'), point(shape, 'mid'), point(shape, 'end'));
	}
	if (kind === 'rect') {
		const [x1, y1] = point(shape, 'start');
		const [x2, y2] = point(shape, 'end');
		return [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]; // prettier-ignore
	}
	return null;
}

const polygonPoints = (shape: Expr) =>
	all(one(shape, 'pts') ?? ['pts'], 'xy').map(([, x, y]): Point => [Number(x), Number(y)]);

/** Joins the separate edge lines and arcs into one closed outline. */
function joinOutline(pieces: Point[][]): Point[] {
	const [first, ...rest] = pieces;
	if (!first) throw new Error('The board has no outline on Edge.Cuts');
	const near = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01;
	const outline = [...first];
	while (rest.length) {
		const end = outline[outline.length - 1];
		const index = rest.findIndex((piece) => near(piece[0], end) || near(piece.at(-1)!, end));
		if (index === -1) throw new Error('The board outline has a gap');
		const [piece] = rest.splice(index, 1);
		outline.push(...(near(piece[0], end) ? piece : piece.toReversed()).slice(1));
	}
	return outline.slice(0, -1);
}

/** Part heights in mm, by footprint. The board file doesn't hold them. */
const HEIGHTS: [footprint: RegExp, tall: number][] = [
	[/VibrationMotor/, 2.1],
	[/SOT-23-6/, 1.45],
	[/MIA-M10Q|FH34SRJ/, 1],
	[/SOT-523/, 0.8],
	[/SOD-523/, 0.65],
	[/UFQFPN|SOT-553/, 0.6],
	[/DPY0002A|X2SON/, 0.4],
	[/[RL]_0402/, 0.35]
];
const DEFAULT_HEIGHT = 0.5;

function readPad(pad: Expr, place: Transform): Pad {
	const [, , , shape] = pad;
	const size = point(pad, 'size');
	const short = Math.min(...size);
	const ratio = { circle: 0.5, oval: 0.5, roundrect: number(pad, 'roundrect_rratio') };
	const primitives = one(pad, 'primitives');
	const outline = primitives && one(primitives, 'gr_poly');
	return {
		at: place(point(pad, 'at')),
		angle: number(pad, 'at', 3),
		size,
		radius: round(short * (ratio[shape as keyof typeof ratio] ?? 0)),
		...(outline && { polygon: polygonPoints(outline).map(([x, y]): Point => [x, round(-y)]) })
	};
}

function readFace(root: Expr, footprints: Expr[], side: 'F' | 'B', toBoard: Transform): BoardFace {
	const face: BoardFace = {
		copper: [],
		tracks: [],
		pads: [],
		printLines: [],
		printCircles: [],
		printText: []
	};
	const on = (expr: Expr, layer: string) => layersOf(expr).includes(`${side}.${layer}`);

	for (const zone of all(root, 'zone')) {
		for (const fill of all(zone, 'filled_polygon')) {
			if (on(fill, 'Cu')) face.copper.push(polygonPoints(fill).map(toBoard));
		}
	}
	for (const track of all(root, 'segment', 'arc')) {
		if (!on(track, 'Cu')) continue;
		const points = strokePoints(track)!.map(toBoard);
		face.tracks.push({ points, width: number(track, 'width') });
	}

	const print = (owner: Expr, prefix: string, place: Transform) => {
		const shapes = ['line', 'arc', 'rect'].map((kind) => `${prefix}_${kind}`);
		for (const shape of all(owner, ...shapes).filter((shape) => on(shape, 'SilkS'))) {
			face.printLines.push({ points: strokePoints(shape)!.map(place), width: lineWidth(shape) });
		}
		for (const circle of all(owner, `${prefix}_circle`)) {
			if (!on(circle, 'SilkS')) continue;
			const [x, y] = point(circle, 'center');
			const [edgeX, edgeY] = point(circle, 'end');
			face.printCircles.push({
				at: place([x, y]),
				radius: round(Math.hypot(edgeX - x, edgeY - y)),
				width: lineWidth(circle),
				filled: ['solid', 'yes'].includes(text(circle, 'fill'))
			});
		}
		for (const label of all(owner, `${prefix}_text`)) {
			if (!on(label, 'SilkS') || isHidden(label)) continue;
			const effects = one(label, 'effects') ?? ['effects'];
			const justify: Expr = one(effects, 'justify') ?? ['justify'];
			face.printText.push({
				text: String(prefix === 'gr' ? label[1] : label[2]),
				at: place(point(label, 'at')),
				angle: number(label, 'at', 3),
				size: number(one(effects, 'font') ?? ['font'], 'size') || 1,
				align: (['left', 'right'] as const).find((side) => justify.includes(side)) ?? 'center',
				mirrored: justify.includes('mirror')
			});
		}
	};
	print(root, 'gr', toBoard);
	for (const footprint of footprints) {
		const place = placeAt(point(footprint, 'at'), number(footprint, 'at', 3));
		print(footprint, 'fp', (local) => toBoard(place(local)));
		for (const pad of all(footprint, 'pad')) {
			if (on(pad, 'Mask')) face.pads.push(readPad(pad, (local) => toBoard(place(local))));
		}
	}
	return face;
}

function referenceOf(footprint: Expr): string {
	const label =
		all(footprint, 'fp_text').find(([, kind]) => kind === 'reference') ??
		all(footprint, 'property').find(([, name]) => name === 'Reference');
	return String(label?.[2] ?? '');
}

/** The part's body, from the box around its outline on the fabrication layer. */
function readPart(footprint: Expr, listed: ListedPart, toBoard: Transform): BoardPart | null {
	const side = text(footprint, 'layer') === 'B.Cu' ? 'back' : 'front';
	const fab = side === 'back' ? 'B.Fab' : 'F.Fab';
	const shapes = all(footprint, 'fp_line', 'fp_rect', 'fp_arc').filter(
		(shape) => text(shape, 'layer') === fab
	);
	const points = shapes.flatMap((shape) => strokePoints(shape)!);
	if (!points.length) return null;

	const xs = points.map(([x]) => x);
	const ys = points.map(([, y]) => y);
	const [left, right] = [Math.min(...xs), Math.max(...xs)];
	const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
	const angle = number(footprint, 'at', 3);
	const place = placeAt(point(footprint, 'at'), angle);
	return {
		ref: referenceOf(footprint),
		name: listed.name,
		value: listed.value,
		partNumber: listed.partNumber,
		at: toBoard(place([(left + right) / 2, (top + bottom) / 2])),
		angle,
		size: [round(right - left), round(bottom - top)],
		tall: HEIGHTS.find(([name]) => name.test(String(footprint[1])))?.[1] ?? DEFAULT_HEIGHT,
		side,
		isRound: shapes.every(([kind]) => kind === 'fp_arc')
	};
}

interface ListedPart {
	name: string;
	value: string;
	partNumber: string;
}

/** The parts list, by reference. Leaves out spots that stay empty at first. */
export function readPartsList(csv: string): Map<string, ListedPart> {
	const rows: Record<string, string>[] = parseCsv(csv, { columns: true, bom: true });
	return new Map(
		rows
			.filter((row) => Number(row['Needed per board']) > 0)
			.flatMap((row) =>
				row['Parts'].split(/\s+/).map((ref) => [
					ref,
					{ name: row['What'], value: row['Value'], partNumber: row['Part number'] }
				])
			)
	);
}

export function readBoard(pcb: string, partsList: string): Board {
	const root = parseExpr(pcb);
	const edges = all(root, 'gr_line', 'gr_arc').filter(
		(edge) => text(edge, 'layer') === 'Edge.Cuts'
	);
	const outline = joinOutline(edges.map((edge) => strokePoints(edge)!));
	const xs = outline.map(([x]) => x);
	const ys = outline.map(([, y]) => y);
	const [left, right] = [Math.min(...xs), Math.max(...xs)];
	const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
	const toBoard: Transform = ([x, y]) => [round(x - (left + right) / 2), round(bottom - y)];

	const footprints = all(root, 'footprint');
	const listed = readPartsList(partsList);
	const front = readFace(root, footprints, 'F', toBoard);
	const back = readFace(root, footprints, 'B', toBoard);
	const revision = [...front.printText, ...back.printText]
		.map((label) => label.text.match(/\brev\s+(\w+)/i)?.[1])
		.find(Boolean);

	return {
		revision: revision ?? null,
		thickness: number(one(root, 'general') ?? ['general'], 'thickness'),
		width: round(right - left),
		height: round(bottom - top),
		outline: outline.map(toBoard),
		front,
		back,
		vias: all(root, 'via').map((via) => ({
			at: toBoard(point(via, 'at')),
			diameter: number(via, 'size')
		})),
		parts: footprints.flatMap((footprint) => {
			const part = listed.get(referenceOf(footprint));
			return (part && readPart(footprint, part, toBoard)) ?? [];
		}),
		spots: footprints.map((footprint) => {
			const place = placeAt(point(footprint, 'at'), number(footprint, 'at', 3));
			return {
				ref: referenceOf(footprint),
				pads: all(footprint, 'pad')
					.filter((pad) => pad[1] && layersOf(pad).some((layer) => /^[FB*]\.Cu$/.test(String(layer))))
					.toSorted((a, b) => Number(b[1] === '1') - Number(a[1] === '1'))
					.map((pad) => readPad(pad, (local) => toBoard(place(local))))
			};
		})
	};
}
