import spec from '@gps-watch/docs/spec.md?raw';
import status from '@gps-watch/docs/status.md?raw';
import partsList from '@gps-watch/hardware/board/docs/parts-list.csv?raw';
import pcb from '@gps-watch/hardware/board/kicad/watch_gps.kicad_pcb?raw';
import { caseSize, statusSummary } from './docs.ts';
import { readBoard } from './kicad.ts';

// Bundled from the other packages in this repo, so a commit to them is all it takes to update the page.
export const board = readBoard(pcb, partsList);
export const watchCase = caseSize(spec);
export const { updated, openItems } = statusSummary(status);
