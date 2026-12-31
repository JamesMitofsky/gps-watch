import { board } from '#lib/server/design.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ revision: board.revision });
