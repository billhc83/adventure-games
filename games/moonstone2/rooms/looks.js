// The ground sampler (docs/build/region-looks.md): every ground the world can stand on, side by side in one open strip with its name
// on the floor, to walk across and judge the seams, the colours where one meets the next, and how a tile reads under the player.
// Laid with ragged edges as `tiledGround` lays a patch. The world's own seams, with the cross-fade, are in the grid: heavy forest, mountain
// slope and high mountain cells use these tiles through world/looks.js. Water is not a tile: lake and sea use `makePond`.
import { makeFlat } from '../../../engine/core/props.js';
import { toScreen } from '../../../engine/core/proj.js';
import { makeRoom } from '../../../engine/core/room.js';
import { tiledGround } from '../../../engine/rooms/openground.js';

const AREA = { w: 60, d: 16, wallH: 2.6, spawn: { x: 3, y: 3 } };
const STRIP = [['Turf', 'turf'], ['Earth', 'earth'], ['Sand', 'sand'], ['Moss', 'moss'], ['Stony', 'stony'], ['Bare', 'bare']];
const WIDTH = AREA.w / STRIP.length, MID = AREA.d / 2;

// the label, a pill on the floor in front of each ground
const label = (name, i) => {
  const x = WIDTH * (i + .5), y = 5;
  const p = makeFlat({ id: `look-${name}`, x, y, w: 2, d: .6 }, (ctx, q) => {
    const a = toScreen(x, y);
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(name).width + 18;
    ctx.fillStyle = 'rgba(8,10,20,.72)'; ctx.fillRect(a.x - w / 2, a.y - 11, w, 22);
    ctx.fillStyle = '#f3ecd0'; ctx.fillText(name, a.x, a.y + 5);
  });
  return p;
};

export const buildLooks = sprites => makeRoom({
  ...AREA, scroll: true, zoom: .7, headroom: 120, player: sprites.juniper,
  floorLook: { paint: tiledGround(sprites.turf, STRIP.slice(1).map(([, tile], i) => (
    { tile: sprites[tile], path: [[WIDTH * (i + 1) + 4.5, MID], [WIDTH * (i + 2) - 4.5, MID]], width: 17 })), { seed: 21 }) },
  sky: 'day',                       // judged in daylight; the game's own nights are darker still (try 'night' to see them so)
  exits: [{ x: 0, y: 1.4, r: .9, to: 'w_1_4' }],
  entries: { w_1_4: { x: 1.4, y: 1.4, to: { x: 3, y: 2.6 } } },
}, () => STRIP.map(([name], i) => label(name, i)));
