import { board, buildGuide } from '#lib/server/design.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ guide: buildGuide, revision: board.revision });
