// Prop factories. A prop knows how to draw itself, hit-test itself and where it blocks the floor.
// 'box' props are code-drawn placeholders until real Meshy sprites replace them.
import { toScreen, PPU, SIN, COS } from './proj.js';
import { roundRect } from './util.js';
import { SPLAY } from './textures.js';

const shadeColor = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = k => Math.max(0, Math.min(255, Math.round(((n >> k) & 255) * f)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

function softShadow(ctx, x, y, w, d, strength = .35) {
  const a = toScreen(x, y), rx = (w / 2 + .2) * PPU, ry = (d / 2 + .2) * PPU * SIN;
  ctx.save();
  ctx.translate(a.x + .18 * PPU, a.y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * .3, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,10,${strength})`); g.addColorStop(1, 'rgba(0,0,10,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill();
  ctx.restore();
}

function common(def) {
  const p = { solid: true, interactive: !!def.onUse, ...def };
  p.sortY = def.y - (def.d || 0) / 2;
  p.use = def.use || { x: def.x, y: def.y - (def.d || 0) / 2 - 0.45 };
  return p;
}

export function makeBox(def, detail) {
  const p = common(def);
  const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, y0 = p.y - p.d / 2, y1 = p.y + p.d / 2;
  const fl = toScreen(x0, y0, 0), fr = toScreen(x1, y0, 0), tl = toScreen(x0, y0, p.h), bk = toScreen(x0, y1, p.h);
  p.rect = { x: fl.x, y: bk.y, w: fr.x - fl.x, h: fl.y - bk.y };      // whole silhouette on screen
  p.geom = { fl, fr, tl, bk, front: { x: fl.x, y: tl.y, w: fr.x - fl.x, h: fl.y - tl.y }, top: { x: fl.x, y: bk.y, w: fr.x - fl.x, h: tl.y - bk.y } };
  p.center = { x: p.rect.x + p.rect.w / 2, y: p.rect.y + p.rect.h / 2, world: true };
  p.hit = (sx, sy) => sx >= p.rect.x && sx <= p.rect.x + p.rect.w && sy >= p.rect.y && sy <= p.rect.y + p.rect.h;
  p.draw = (ctx, room) => {
    const { front, top } = p.geom;
    softShadow(ctx, p.x, p.y, p.w, p.d);
    ctx.save();
    ctx.fillStyle = p.color; ctx.fillRect(top.x, top.y, top.w, top.h);                // top face
    const g = ctx.createLinearGradient(0, front.y, 0, front.y + front.h);
    g.addColorStop(0, shadeColor(p.color, .78)); g.addColorStop(1, shadeColor(p.color, .52));
    ctx.fillStyle = g; ctx.fillRect(front.x, front.y, front.w, front.h);             // front face
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2;
    ctx.strokeRect(top.x, top.y, top.w, top.h); ctx.strokeRect(front.x, front.y, front.w, front.h);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(top.x + 2, top.y + 2, top.w - 4, 3);
    detail?.(ctx, p, room);
  };
  return p;
}

export function makeFlat(def, detail) {
  const p = common({ solid: false, ...def });
  p.flat = true;
  const a = toScreen(p.x - p.w / 2, p.y + p.d / 2), b = toScreen(p.x + p.w / 2, p.y - p.d / 2);
  p.rect = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  p.hit = () => false;
  p.draw = (ctx, room) => detail(ctx, p, room);
  return p;
}

export function makeSprite(def, sprite) {
  const p = common(def);
  const m = sprite.meta, k = PPU / m.ppu, dir = sprite.dirs[def.dir || 0];
  const f = toScreen(p.x, p.y, 0);
  p.rect = { x: f.x - m.anchorX * k, y: f.y - m.anchorY * k, w: m.size * k, h: m.size * k };
  p.center = { x: f.x, y: f.y - (def.h || .8) * COS * PPU / 2, world: true };
  p.hit = (sx, sy) => {
    const ix = Math.floor((sx - p.rect.x) / k), iy = Math.floor((sy - p.rect.y) / k);
    return ix >= 0 && iy >= 0 && ix < m.size && iy < m.size && dir.alpha[iy * m.size + ix] > 200;
  };
  p.draw = (ctx, room) => {
    ctx.drawImage(dir.img, p.rect.x, p.rect.y, p.rect.w, p.rect.h);
    def.overlay?.(ctx, p, f, room);                    // small things drawn on top of the sprite (a note on a desk)
  };
  return p;
}

// A small sprite drawn over something else, centred on (x, y): a flame on a candle, a scrap pinned to a shelf.
export function stamp(ctx, sprite, x, y, { scale = 1, turn = 0, alpha = 1, shadow = 0 } = {}) {
  const m = sprite.meta, k = PPU / m.ppu * scale, dir = sprite.dirs[0];
  if (dir.alpha && !dir.alpha.length) return;          // not unpacked yet (art.js): the middle cannot be found
  if (!dir.middle) {                                   // the middle of its solid pixels, found once
    let x0 = m.size, y0 = m.size, x1 = 0, y1 = 0;
    for (let i = 0; i < dir.alpha.length; i++) {
      if (dir.alpha[i] < 40) continue;
      const px = i % m.size, py = Math.floor(i / m.size);
      x0 = Math.min(x0, px); x1 = Math.max(x1, px + 1); y0 = Math.min(y0, py); y1 = Math.max(y1, py + 1);
    }
    dir.middle = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  }
  ctx.save();
  ctx.translate(x, y); ctx.rotate(turn); ctx.globalAlpha *= alpha;
  if (shadow) {                                        // a soft dark copy just below and to the right, so it sits on things
    ctx.save(); ctx.filter = 'brightness(0) blur(1.5px)'; ctx.globalAlpha *= shadow;
    ctx.drawImage(dir.img, 2 - dir.middle.x * k, 3 - dir.middle.y * k, m.size * k, m.size * k);
    ctx.restore();
  }
  ctx.drawImage(dir.img, -dir.middle.x * k, -dir.middle.y * k, m.size * k, m.size * k);
  ctx.restore();
}

// Something drawn into the back wall (a door). Click area only; the picture is baked into the wall.
export function makeWallSpot(def, roomD, roomW, wallH) {
  const p = common({ solid: false, ...def });
  // the back wall flares outward toward its top, so a spot at height z is shifted/stretched to match
  const X = (wx, z) => { const e = (def.lean ?? 1) * SPLAY * z / wallH, w = roomW * PPU; return toScreen(0, 0).x - e + wx * PPU * (1 + 2 * e / w); };
  const Y = z => toScreen(0, roomD, z).y;
  const z0 = def.z0 || 0;
  p.quad = [[p.x - p.w / 2, z0], [p.x + p.w / 2, z0], [p.x + p.w / 2, z0 + p.h], [p.x - p.w / 2, z0 + p.h]].map(([wx, z]) => ({ x: X(wx, z), y: Y(z) }));
  const xs = p.quad.map(q => q.x), ys = p.quad.map(q => q.y);
  p.rect = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  p.center = { x: p.rect.x + p.rect.w / 2, y: p.rect.y + p.rect.h / 2, world: true };
  p.use = def.use || { x: p.x, y: roomD - .6 };
  p.sortY = roomD;
  p.hit = (sx, sy) => sx >= p.rect.x && sx <= p.rect.x + p.rect.w && sy >= p.rect.y && sy <= p.rect.y + p.rect.h;
  p.draw = (ctx, room) => def.paint?.(ctx, p, room);   // state drawn over the baked wall art (crystal crust, light round an open door)
  return p;
}
