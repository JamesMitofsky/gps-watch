import { priceSheet } from '#lib/server/design.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ sheet: priceSheet });
