/**
 * The bought parts of the watch, which have no file in this repo, so they are drawn as plain blocks.
 *
 * Sizes come from docs/spec.md, and assembly.test.ts fails if the two stop matching. Positions come
 * from the interactive model that the README links to. All in mm, with X from the center line, Y up
 * from the case model's own zero, and depth going back from the front of the glass.
 */

/** How far the board's bottom edge and its parts side sit from the case model's zero. */
export const BOARD = { bottom: 1.35, depth: 3.3 };

export const SCREEN = {
	width: 29.46,
	height: 31.71,
	thickness: 0.8,
	picture: 27.66,
	bottom: 3.15,
	/** Glass above the picture. */
	topMargin: 0.9,
	/** The rear sheet of glass sticks out this far below the front one, for the ribbon. */
	ledge: 2.4
};

export const BATTERY = {
	width: 25,
	height: 20,
	thickness: 2.2,
	bottom: 14.25,
	depth: 0.85,
	/** The folded end of the cell, where its wires come out. */
	tapedEnd: 1.8
};

/** The battery's own protection board. Its size is a guess until the seller confirms it. */
export const PROTECTION = { width: 14, height: 3.6, thickness: 1, bottom: 9.8, depth: 1 };

export const COVER_STRIP = { width: 29.6, height: 3, thickness: 0.18, bottom: 2.5, depth: 0.02 };

export const MAGNETS = {
	diameter: 3,
	thickness: 2,
	depth: 1.25,
	at: [
		[-12.8, 11.4],
		[-12.8, 4]
	]
} as const;

/** One strip that runs up the right wall, then along the top. */
export const ANTENNA = {
	thickness: 0.127,
	width: 1.5,
	depth: 1.8,
	right: 14.972,
	bottom: 11.6,
	top: 34.772,
	left: -8
};
