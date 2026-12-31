import { board } from '#lib/server/design.ts';

// Kept out of the page's own data because the copper alone is thousands of points.
export const prerender = true;

export const GET = () => Response.json(board);
