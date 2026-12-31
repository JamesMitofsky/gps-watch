import buildGuidePage from '@gps-watch/docs/build-guide.md?raw';
import costs from '@gps-watch/docs/costs.md?raw';
import spec from '@gps-watch/docs/spec.md?raw';
import statusPage from '@gps-watch/docs/status.md?raw';
import partsList from '@gps-watch/hardware/board/docs/parts-list.csv?raw';
import pcb from '@gps-watch/hardware/board/kicad/watch_gps.kicad_pcb?raw';
import { readBuildGuide } from './build-guide.ts';
import { caseSize, readStatus } from './docs.ts';
import { readBoard } from './kicad.ts';
import { readPriceSheet } from './price-sheet.ts';

// Bundled from the other packages in this repo, so a commit to them is all it takes to update the page.
export const board = readBoard(pcb, partsList);
export const watchCase = caseSize(spec);
export const status = readStatus(statusPage);
export const priceSheet = readPriceSheet(costs);
export const buildGuide = readBuildGuide(buildGuidePage);
