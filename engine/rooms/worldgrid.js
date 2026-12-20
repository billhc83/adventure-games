// A grid of open areas joined edge to edge, to walk as one wide world. Each cell is a `scroll: true` area built on its own, as
// every area is; walking into the strip along an edge that has a neighbour crosses to it at the same place along that edge,
// `inset` units inside, and carries on walking in. The camera is carried across too, and the floor is drawn past each joined
// edge, so the ground does not jump: only the player moves, `edge + inset` units forward. The rim of the world stays blocked.
//
//   worldgrid({ cols, rows, cellW, cellD, look(sprites), area(col, row, sprites) }) -> { w_<col>_<row>: sprites => room, ... }
//
// `look(sprites)` is the floorLook shared by every cell (baked once; for no visible break at a seam, give it a whole number
// of tiles each way: `tiledGround(..., { wrap: true })`, `noShade: true`). `area` returns that cell's definition (backdrop,
// sky, zoom, player, near, ...) and may add `props` (a list). Row 0 is the northernmost, column 0 the westmost.
//
// Two options for a world that is not a full rectangle of open ground (both optional; without them nothing changes):
//   walkable(col, row) -> false   the cell is not part of the world: no room is made for it, and its neighbours treat that side
//                                 as the rim of the world (shut, no strip).
//   sideBlocked(col, row, side, game) -> false | { look }   a side ('north'|'east'|'south'|'west') that has a neighbour but may
//                                 be closed. Asked while the room is built with `game` null: answer with the `look` if the side can
//                                 ever be closed (false if never). Asked again on every step with the game: truthy means closed
//                                 now (read `game.flags`), so a flag that opens it works at once, with no rebuild. `look` is a list
//                                 of props (or `sprites => list`) shown only while it is closed, to say why. A closable side has no
//                                 floor drawn past it; once open it is walkable and the floor past it shows from the next visit.
// Grounds that differ (both optional; without them every cell has the one `look` and nothing changes):
//   lookKey(col, row) -> string   which ground the cell has. Cells with the same key share one baked floor; `look(sprites, col, row)`
//                                 is asked once per key. Make each key's floor from the same tile, tinted, so only the colour differs.
//   soften   units deep (e.g. 6)  where two open sides meet with different keys, the two floors cross-fade over this far each side
//                                 of the seam, half and half at the seam itself. Drawn in both cells (and past the edge, where the
//                                 camera can see), so crossing it changes nothing on screen.
// The area's own `exits` and `entries` are kept; `spawn` defaults to the middle of the cell.
import { H, ORIGIN, PPU, SIN, frameRoom, toScreen } from '../core/proj.js';
import { makeRoom, floorFor } from '../core/room.js';
import { makeCanvas } from '../core/util.js';
import { makeFlat } from '../core/props.js';

export const worldId = (col, row) => `w_${col}_${row}`;

// A prop that only exists (is drawn, clicked, solid) while its side is closed.
function gated(p, closed) {
  const { draw, hit } = p;
  Object.defineProperty(p, 'solid', { get: () => closed() && !!p.wasSolid, configurable: true });
  p.wasSolid = p.solid ?? false;
  p.draw = (ctx, r) => { if (closed()) draw?.call(p, ctx, r); };
  p.hit = (sx, sy) => closed() && !!hit?.call(p, sx, sy);
  return p;
}

// The cross-fade where this cell's floor meets a different one: a flat prop that, from half a cell either side of the seam, shows
// the neighbour's floor (and this one fading out past the seam). `mine` is this room's baked floor, `theirs()` the neighbour's.
const SLICE = 8;
function softJoin(side, depth, cellW, cellD, ours, theirs) {
  const L = Math.round(depth * (side === 'east' || side === 'west' ? PPU : PPU * SIN)), far = 1500;
  let band = null;
  const along = side === 'east' || side === 'west';
  return makeFlat({ id: `soft-${side}`, name: 'Ground', x: cellW / 2, y: cellD / 2, w: cellW, d: cellD }, (ctx, p, room) => {
    const at = toScreen(0, cellD, 0), top = { x: Math.round(at.x), y: Math.round(at.y) }, mine = ours(), other = theirs(), fw = mine.width, fh = mine.height;
    const sign = side === 'east' || side === 'south' ? 1 : -1;
    const seam = along ? top.x + (sign > 0 ? fw : 0) : top.y + (sign > 0 ? fh : 0);
    const off = sign * (along ? fw : fh);                       // where the neighbour's copy lies, along the axis
    // `u` runs from the seam, outward positive; a screen range along the axis for u0..u1
    const span = (u0, u1) => sign > 0 ? [seam + u0, seam + u1] : [seam - u1, seam - u0];
    const put = (g, img, a, b, shift, alpha, ox, oy) => {      // a slice of `img` (its copy `shift` away) at screen a..b
      const w = b - a;
      g.globalAlpha = alpha;
      if (along) g.drawImage(img, a - top.x - shift, 0, w, fh, a - ox, 0, w, fh);
      else g.drawImage(img, 0, a - top.y - shift, fw, w, 0, a - oy, fw, w);
    };
    if (!band) {
      const [a0] = span(-L, L), bx = along ? a0 : top.x, by = along ? top.y : a0;
      band = { c: makeCanvas(along ? 2 * L : fw, along ? fh : 2 * L), bx, by };
      const g = band.c.getContext('2d');
      for (let u = -L; u < L; u += SLICE) {
        const u1 = Math.min(L, u + SLICE), mid = (u + u1) / 2, [a, b] = span(u, u1);
        // theirs: fading in over the near half, whole past the seam; ours fading out past it
        if (u < 0) put(g, other, a, b, 0, .5 * (1 + mid / L), band.bx, band.by);
        else {
          put(g, other, a, b, off, 1, band.bx, band.by);
          put(g, mine, a, b, off, .5 * (1 - mid / L), band.bx, band.by);
        }
      }
      g.globalAlpha = 1;
    }
    ctx.drawImage(band.c, band.bx, band.by);
    const [a, b] = span(L, L + far);                            // past the fade: the neighbour's ground as it is
    ctx.save(); ctx.beginPath();
    if (along) ctx.rect(a, top.y, b - a, fh); else ctx.rect(top.x, a, fw, b - a);
    ctx.clip();
    ctx.drawImage(other, along ? top.x + off : top.x, along ? top.y : top.y + off);
    ctx.restore();
  });
}

export function worldgrid({ cols, rows, cellW, cellD, look, area, edge = .6, inset = 1.5, carry = 2.5, prefix = worldId, walkable = () => true, sideBlocked = () => false, lookKey = () => '', soften = 0 }) {
  const shared = new WeakMap();            // sprites -> { key -> the one look cells with that key share }
  const lookOf = (sprites, c, r) => {
    const key = lookKey(c, r);
    if (!shared.has(sprites)) shared.set(sprites, new Map());
    const m = shared.get(sprites);
    if (!m.has(key)) m.set(key, { ...look(sprites, c, r), shared: true });
    return m.get(key);
  };
  const rooms = {};
  for (let col = 0; col < cols; col++) for (let row = 0; row < rows; row++) {
    if (!walkable(col, row)) continue;
    rooms[prefix(col, row)] = sprites => {
      frameRoom(cellW);                                 // the area's props take their places on screen as they are made
      const { props = [], exits = [], entries = {}, ...def } = area(col, row, sprites);
      const zoom = def.zoom || 1, front = (H - ORIGIN.y) / (Math.min(1, zoom) * PPU * SIN);    // the ground the item bar hides
      const sw = cellW * PPU, sh = cellD * PPU * SIN;
      const mid = (front + cellD) / 2, tall = cellD - front;
      // a joined side: where its strip is, where you come in from it, and how the camera moves on crossing
      const sides = {
        east: { to: [col + 1, row], strip: { x: cellW - edge / 2, y: mid, w: edge, d: tall }, keep: 'y', shift: { x: -sw, y: 0 },
          from: { x: cellW - inset, to: { x: cellW - inset - carry } } },
        west: { to: [col - 1, row], strip: { x: edge / 2, y: mid, w: edge, d: tall }, keep: 'y', shift: { x: sw, y: 0 },
          from: { x: inset, to: { x: inset + carry } } },
        north: { to: [col, row - 1], strip: { x: cellW / 2, y: cellD - edge / 2, w: cellW, d: edge }, keep: 'x', shift: { x: 0, y: sh },
          from: { y: cellD - inset, to: { y: cellD - inset - carry } } },
        south: { to: [col, row + 1], strip: { x: cellW / 2, y: front + edge / 2, w: cellW, d: edge }, keep: 'x', shift: { x: 0, y: -sh },
          from: { y: front + inset, to: { y: front + inset + carry } } },
      };
      let room;
      const open = {}, join = [], come = {}, shown = [], softer = [];
      for (const [name, s] of Object.entries(sides)) {
        const [c, r] = s.to;
        if (c < 0 || r < 0 || c >= cols || r >= rows || !walkable(c, r)) continue;
        const closed = () => !!sideBlocked(col, row, name, room?.game);
        const shut = sideBlocked(col, row, name, null);              // while building there is no game yet: say how it would look
        if (shut?.look) {
          const show = typeof shut.look === 'function' ? shut.look(sprites) : shut.look;
          for (const p of show) shown.push(gated(p, closed));
        }
        if (!shut) {
          open[name] = true;
          if (soften && lookKey(c, r) !== lookKey(col, row)) softer.push([name, c, r]);
        }
        join.push({ ...s.strip, to: prefix(c, r), keep: s.keep, shift: s.shift, when: () => !closed() });
        const { to, ...at } = s.from;           // coming in from that neighbour: where to stand, and where to walk on to
        come[prefix(c, r)] = { x: cellW / 2, y: mid, ...at, to: { x: cellW / 2, y: mid, ...to } };
      }
      return room = makeRoom({
        w: cellW, d: cellD, wallH: 2.6, spawn: { x: cellW / 2, y: mid }, ...def,
        scroll: true, open,
        floorLook: def.floorLook ?? lookOf(sprites, col, row),
        exits: [...join, ...exits], entries: { ...come, ...entries },
      }, d => {
        let own;                                                       // this room's floor is baked on entering, so only asked for when drawn
        const joins = softer.map(([name, c, r]) => {
          let theirs;
          return softJoin(name, soften, cellW, cellD, () => own ??= floorFor(d), () => theirs ??= floorFor({ w: cellW, d: cellD, floorLook: lookOf(sprites, c, r) }));
        });
        return [...props, ...shown, ...joins];
      });
    };
  }
  return rooms;
}
