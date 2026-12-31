/** A run of inline text, already split out of markdown. */
export interface Span {
	text: string;
	href?: string;
	bold?: boolean;
}

export type Point = [x: number, y: number];

export interface Pad {
	at: Point;
	/** Degrees, counterclockwise. */
	angle: number;
	size: [width: number, height: number];
	/** Corner radius. Half the short side makes a circle or an oval. */
	radius: number;
	/** Outline relative to `at`, for pads that aren't a plain rectangle. */
	polygon?: Point[];
}

export interface BoardFace {
	copper: Point[][];
	tracks: { points: Point[]; width: number }[];
	/** Pads without solder mask, so their gold shows. */
	pads: Pad[];
	printLines: { points: Point[]; width: number }[];
	printCircles: { at: Point; radius: number; width: number; filled: boolean }[];
	printText: {
		text: string;
		at: Point;
		angle: number;
		size: number;
		align: 'left' | 'center' | 'right';
		mirrored: boolean;
	}[];
}

export interface BoardPart {
	ref: string;
	name: string;
	value: string;
	at: Point;
	/** Degrees, counterclockwise. */
	angle: number;
	size: [width: number, height: number];
	tall: number;
	side: 'front' | 'back';
}

/**
 * The circuit board, in mm. X runs from the center line and Y up from the bottom edge, seen from
 * the side the parts are on.
 */
export interface Board {
	revision: string | null;
	thickness: number;
	width: number;
	height: number;
	outline: Point[];
	front: BoardFace;
	back: BoardFace;
	vias: { at: Point; diameter: number }[];
	parts: BoardPart[];
}

export interface Status {
	updated: string | null;
	lead: Span[];
	items: { name: Span[]; settle: Span[] }[];
	questions: Span[][];
}

export interface PriceItem {
	label: Span[];
	quantity: string;
	cost: string;
	shipping: boolean;
}

export interface Shop {
	name: Span[];
	items: PriceItem[];
	/** Null when the shop hasn't been priced. */
	total: number | null;
}

export interface PriceSheet {
	title: string;
	updated: string | null;
	total: number;
	totalLabel: string;
	perWatch: string | null;
	estimated: string | null;
	duty: number;
	shops: Shop[];
	notes: Span[][];
}
