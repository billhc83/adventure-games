// A small pet that follows the player in short hops, faces them when resting, breathes, and gives hints when clicked.
// Not a rigged animation: the hop is an arc plus squash-and-stretch applied to one static render per direction.
import { toScreen, PPU } from '../../core/proj.js';

export default function companion() {
  return { id: 'companion', version: 1 };
}

const dirOf = (vx, vy) => (((Math.round((Math.atan2(vy, vx) * 180 / Math.PI + 90) / 45)) % 8) + 8) % 8;
const HOP_TIME = 0.42, HOP_HEIGHT = 0.28;

// hints(room) returns line ids to cycle through; reactions maps a held thing's module id to a line id.
// lead(room), if given, may return { x, y, line }: the pet says the line, hops to that spot and waits there.
export function makeCompanion(sprite, { id, name, x, y, hints, lead, reactions = {} }) {
  const m = sprite.meta, k = PPU / m.ppu;
  let hop = null, pause = 1, land = 0, wander = 5 + Math.random() * 5, hintIdx = 0;
  let way = null;                                             // waypoints still to hop along, while leading
  const p = {
    id, name, x, y, solid: false, interactive: true, flat: false, dir: 0, z: 0, sy: 1, sx: 1, t: 0,
    sortY: y, center: { x: 0, y: 0 },
    // the player stops a little way off, on the side they arrive from, so the pet is never hidden behind them
    get use() {
      const pl = p.room?.player, base = pl ? Math.atan2(pl.y - p.y, pl.x - p.x) : -Math.PI / 2;
      for (const off of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) {
        const ux = p.x + Math.cos(base + off) * .75, uy = p.y + Math.sin(base + off) * .75;
        if (p.room?.grid.isFree(ux, uy)) return { x: ux, y: uy };
      }
      return { x: p.x, y: p.y };
    },
    onItem(room, h) { if (!reactions[h.type]) return false; room.speak(reactions[h.type], { name }); return true; },
    onUse(room) {
      const to = lead?.(room);
      way = to ? room.grid.findPath(p, to) : null;
      if (to) return room.speak(to.line);
      const lines = hints(room);
      room.speak(lines[hintIdx++ % lines.length]);
    },
  };

  const anchor = () => toScreen(p.x, p.y, p.z);
  p.hit = (sx, sy) => {
    const a = anchor(), ix = Math.floor((sx - (a.x - m.anchorX * k)) / k), iy = Math.floor((sy - (a.y - m.anchorY * k)) / k);
    return ix >= 0 && iy >= 0 && ix < m.size && iy < m.size && sprite.dirs[p.dir].alpha[iy * m.size + ix] > 200;
  };

  function startHop(room, tx, ty) {
    hop = { fx: p.x, fy: p.y, tx, ty, t: 0 };
    p.dir = dirOf(tx - p.x, ty - p.y);
  }
  // pick a landing spot toward (gx,gy), trying a few angles so it hops around furniture
  function hopToward(room, gx, gy, len) {
    const base = Math.atan2(gy - p.y, gx - p.x);
    for (const off of [0, .6, -.6, 1.2, -1.2]) {
      const tx = p.x + Math.cos(base + off) * len, ty = p.y + Math.sin(base + off) * len;
      if (room.grid.isFree(tx, ty)) { startHop(room, tx, ty); return true; }
    }
    return false;
  }

  p.follow = room => {                                       // land beside the player on entering a room
    way = null;
    const pl = room.player;
    for (const a of [Math.PI, 0, -Math.PI / 2, -2.4, -.7]) {
      const tx = pl.x + Math.cos(a) * .8, ty = pl.y + Math.sin(a) * .8;
      if (room.grid.isFree(tx, ty)) { p.x = tx; p.y = ty; break; }
    }
    p.sortY = p.y;
  };

  p.update = (dt, room) => {
    p.t += dt; p.room = room;
    const pl = room.player, dx = pl.x - p.x, dy = pl.y - p.y, dist = Math.hypot(dx, dy);
    if (hop) {
      hop.t += dt;
      const u = Math.min(1, hop.t / HOP_TIME);
      p.x = hop.fx + (hop.tx - hop.fx) * u; p.y = hop.fy + (hop.ty - hop.fy) * u;
      p.z = HOP_HEIGHT * 4 * u * (1 - u);
      p.sy = u < .12 ? 1 - .16 * (u / .12) : u > .92 ? 1 - .12 * ((u - .92) / .08) : 1 + .1 * Math.sin(Math.PI * u);
      p.sx = 1 / p.sy;
      if (u >= 1) { hop = null; p.z = 0; land = .14; pause = (p.room && Math.hypot(p.room.player.x - p.x, p.room.player.y - p.y) > 3) ? .05 : .15 + Math.random() * .35; }
    } else {
      p.z = 0;
      if (land > 0) { land -= dt; p.sy = 1 - .1 * (land / .14); p.sx = 1 / p.sy; }
      else { p.sy = 1 + .02 * Math.sin(p.t * 2.2); p.sx = 1 - .01 * Math.sin(p.t * 2.2); }
      pause -= dt; wander -= dt;
      if (pause <= 0) {
        if (way) {                                             // leading: on to the spot, then wait there
          while (way.length && Math.hypot(way[0].x - p.x, way[0].y - p.y) < .15) way.shift();
          if (way.length && !hopToward(room, way[0].x, way[0].y, Math.min(.9, Math.hypot(way[0].x - p.x, way[0].y - p.y)))) way.shift();
        }
        else if (dist > 1.5) hopToward(room, pl.x, pl.y, Math.min(dist > 3 ? .9 : .6, dist - 1.0));
        else if (wander <= 0) { wander = 6 + Math.random() * 8; hopToward(room, p.x + (Math.random() - .5) * 2, p.y + (Math.random() - .5) * 2, .3); }
      }
      if (!hop && dist > .3) p.dir = dirOf(dx, dy);            // resting: look at the player
    }
    p.sortY = p.y;
    const a = anchor(); p.center = { x: a.x, y: a.y - 18, world: true };
  };

  p.draw = (ctx) => {
    const g = toScreen(p.x, p.y, 0), a = anchor(), img = sprite.dirs[p.dir].img, w = m.size * k;
    // soft shadow stays on the floor and shrinks as the frog leaves it
    const s = 1 - p.z * 1.3;
    ctx.save(); ctx.translate(g.x + 3, g.y); ctx.scale(1, .45);
    const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, 22 * s); gr.addColorStop(0, `rgba(0,0,10,${.4 * s})`); gr.addColorStop(1, 'rgba(0,0,10,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 22 * s, 0, 7); ctx.fill(); ctx.restore();
    ctx.save();
    ctx.translate(a.x, a.y); ctx.scale(p.sx, p.sy);
    ctx.drawImage(img, -m.anchorX * k, -m.anchorY * k, w, w);
    ctx.restore();
  };
  return p;
}
