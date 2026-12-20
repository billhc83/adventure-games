// The outer map's rooms: a 10 x 10 grid of 60 x 30 cells (engine/rooms/worldgrid.js), each a hand-built room where `hand` has one
// for its `room`, and otherwise filled from its type and seed (world/fill.js). Rooms are `w_<col>_<row>`.
import { makeSprite } from '../../../engine/core/props.js';
import { worldgrid } from '../../../engine/rooms/worldgrid.js';
import { CELLS, cellAt, walkable } from './cells.js';
import { fill } from './fill.js';
import { worldMap } from './map.js';
import { LOOKS, lookOf } from './looks.js';
import { buildLooks } from '../rooms/looks.js';
import { caveMouth } from '../rooms/cavemouth.js';
import { hushbellRing, testField, testYard } from '../rooms/plains.js';

export const COLS = 10, ROWS = 10, W = 60, D = 30;
// Larkhollow's cell has no grid room: the town's own rooms are it, and the approach road's east end leads to the cell beside it.
export const HOME = { col: 0, row: 4 }, GATE = { col: 1, row: 4 };
export const inGrid = (col, row) => walkable(col, row) && !(col === HOME.col && row === HOME.row);
export const HAND = { 'cave-mouth': caveMouth, 'test-field': testField, 'test-yard': testYard, 'hushbell-ring': hushbellRing };
const MID = (D + 1.7) / 2;                 // the clear lane across a cell (world/fill.js)
// the way back to Larkhollow: the west edge of the cell beside it
const toHome = area => ({ ...area,
  exits: [...(area.exits ?? []), { x: .3, y: D / 2, w: .6, d: D, to: 'approach' }],
  entries: { ...area.entries, approach: { x: 1.5, y: MID, to: { x: 4, y: MID } } } });
const SIDE = { north: 'n', east: 'e', south: 's', west: 'w' };

// why a side is shut: a close wall of dark trees along it
const darkWood = (side, sprites) => {
  const along = side === 'east' || side === 'west', x = side === 'east' ? W - 2 : 2;
  return Array.from({ length: 12 }, (_, i) => makeSprite({ id: `dark-${side}-${i}`, name: 'Dark wood', x: along ? x : 3 + i * 4.6, y: along ? 3 + i * 2.2 : side === 'north' ? D - 2 : 2.4, w: .9, d: .8, h: 3 },
    sprites[i % 2 ? 'pine' : 'oak']));
};

const groundOf = (col, row) => lookOf(cellAt(col, row).type);

export function buildWorld(hand = HAND) {
  // with the grid's rooms goes `looks`, the ground sampler (reached by a test door in the testing ground)
  return { looks: buildLooks, ...worldgrid({
    cols: COLS, rows: ROWS, cellW: W, cellD: D,
    look: (sprites, col, row) => ({ paint: LOOKS[groundOf(col, row)](sprites), noShade: true }),
    lookKey: groundOf, soften: 6,
    walkable: inGrid,
    sideBlocked: (col, row, side, game) => {
      const flag = cellAt(col, row).blocked?.[SIDE[side]];
      return !!flag && (!game || !game.flags[flag]) && { look: sprites => darkWood(side, sprites) };
    },
    area: (col, row, sprites) => {
      const cell = CELLS[row][col];
      const built = hand[cell.room] ? hand[cell.room](col, row, sprites) : fill(cell.type, cell.seed, sprites, { w: W, d: D });
      const area = { player: sprites.juniper, actions: { cast: sprites.cast, swing: sprites.swing, give: sprites.give }, ...worldMap.at(col, row), ...built };
      return col === GATE.col && row === GATE.row ? toHome(area) : area;
    },
  }) };
}
