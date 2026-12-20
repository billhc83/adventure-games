// The corner map of the outer world (engine/rooms/minimap.js), from the same table the world is built from. Only the places
// cells.js names are shown. Always there for now: the artist's parchment map (docs/map.md) is not built yet.
import { minimap } from '../../../engine/rooms/minimap.js';
import { CELLS, cellAt, walkable } from './cells.js';

const COLOURS = { plai: '#8fae5a', tree: '#5c8a48', heav: '#35603a', HEAV: '#35603a', deep: '#21402c', mnt: '#8d877a', MNT: '#b9b4aa',
  sea: '#3f6f9e', beac: '#c9b580' };
const SIDE = { east: 'e', south: 's' };

export const worldMap = minimap({
  cols: CELLS[0].length, rows: CELLS.length,
  colour: (col, row) => walkable(col, row) ? COLOURS[cellAt(col, row).type] ?? COLOURS.plai : COLOURS[cellAt(col, row).type === 'sea' ? 'sea' : 'MNT'],
  places: CELLS.flatMap((line, row) => line.flatMap((c, col) => c.landmarks?.length ? [{ col, row, name: c.landmarks[0] }] : [])),
  shut: (col, row, side, game) => { const flag = cellAt(col, row).blocked?.[SIDE[side]]; return !!flag && !game.flags[flag]; },
});
