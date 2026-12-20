// The outer map as data: a 10 x 10 table, row 0 north, column 0 west, one entry per cell (docs/map.md has the layout it comes
// from, docs/build/world-data.md the shape). { type, seed, room?, landmarks?, blocked?: { n|e|s|w: flag } }
//   type       the region: plai plains, tree light forest, mnt mountain slope, MNT high mountain, heav heavy forest, deep deep
//              wood, lake, sea, sand, beac shore. A hand-built cell is typed by the ground round it.
//   room       a hand-built room for a landmark cell (a key into `hand` in world.js). With none built yet, the cell is filled.
//   landmarks  what the world map may show once the player has learned of it.
//   blocked    a side that is shut until that flag is set. A shut side shows why (heavy forest: the dark).
// `sea` is not walkable, and neither is `MNT` unless it holds a room: the grid leaves them out.

const LAYOUT = `
tree tree tree tree mnt  mnt  MTWN mnt  deep deep
tree plai plai plai mnt  QUAR MNT  mnt  deep deep
tree plai plai plai plai MNT  CAVE MNT  HEAV deep
tree plai OCHR plai plai APIA plai MILL HEAV HEAV
HOLL TEST YARD plai plai MUD  plai HEAV HEAV CLER
tree plai plai plai plai HOLE FLAT HEAV SAWM HEAV
tree HUSH plai plai plai CRAB plai HEAV HEAV deep
tree tree plai LAKE sea  sea  plai HEAV SAP  deep
tree tree tree beac sea  sea  WREK HEAV deep deep
tree tree tree tree sea  SAND tree tree deep deep`;

// The landmark cells (docs/map.md, "Placement"): what ground they stand on, their room, and what the map may show. Puzzle spots
// show nothing. With no room built yet a cell is filled from its type.
const LANDMARK = {
  HOLL: { type: 'plai', room: 'larkhollow', landmarks: ['Larkhollow'] },          // its rooms are built apart (world.js)
  CAVE: { type: 'plai', room: 'cave-mouth', landmarks: ['The cave settlement'] },  // grass up to the rock: the mountain is round it
  MTWN: { type: 'mnt', room: 'mountain-town', landmarks: ['The mountain town'] },
  QUAR: { type: 'MNT', room: 'quarry', landmarks: [] },
  CLER: { type: 'heav', room: 'clearing', landmarks: ['The clearing and the Heartwood'] },
  LAKE: { type: 'beac', room: 'lake-town', landmarks: ['The lake town'] },
  WREK: { type: 'beac', room: 'wreck', landmarks: ['The wreck'] },
  SAND: { type: 'sea', room: 'sandbar', landmarks: ['The sandbar'] },              // out in the lake: not walked to
  TEST: { type: 'plai', room: 'test-field', landmarks: [] },               // the testing ground (rooms/plains.js), for now
  YARD: { type: 'plai', room: 'test-yard', landmarks: [] },
  CRAB: { type: 'plai', room: 'crab-shore', landmarks: [] },
  HUSH: { type: 'tree', room: 'hushbell-ring', landmarks: ['The circle of trees'] },
  OCHR: { type: 'plai', room: 'ochre-bank', landmarks: [] },
  APIA: { type: 'plai', room: 'apiary', landmarks: ['The apiary'] },
  MUD:  { type: 'plai', room: 'mud', landmarks: [] },
  HOLE: { type: 'plai', room: 'covered-hole', landmarks: [] },
  FLAT: { type: 'plai', room: 'flat-stone', landmarks: [] },
  MILL: { type: 'heav', room: 'mill', landmarks: ['The mill'] },
  SAWM: { type: 'heav', room: 'sawmill', landmarks: ['The sawmill'] },
  SAP: { type: 'heav', room: 'sap-tree', landmarks: ['The sap tree'] },
};
// from column 6 to 7 the heavy forest begins and the way is dark: a torch lights it (the flag is set by the lit torch)
export const DARK = 'wood-lit';

export const CELLS = LAYOUT.trim().split('\n').map((line, row) => line.trim().split(/\s+/).map((code, col) => {
  const seed = 1000 + row * 10 + col;
  const cell = LANDMARK[code] ? { ...LANDMARK[code], seed } : { type: code, seed };
  if (col === 6 && row >= 4 && row <= 6) cell.blocked = { e: DARK };   // row 3 is open: the cart road to the mill
  return cell;
}));

export const cellAt = (col, row) => CELLS[row]?.[col];
// can the player ever stand in this cell
export const walkable = (col, row) => { const c = cellAt(col, row); return !!c && c.type !== 'sea' && (c.type !== 'MNT' || !!c.room); };
