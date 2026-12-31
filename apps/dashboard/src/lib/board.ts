import { resolve } from '$app/paths';
import type { Board } from './types.ts';

let request: Promise<Board> | undefined;

/** Several models show the board, so it is fetched once. */
export const fetchBoard = (): Promise<Board> =>
	(request ??= fetch(resolve('/board.json')).then((response) => {
		if (!response.ok) throw new Error(`board.json: ${response.status}`);
		return response.json();
	}));
