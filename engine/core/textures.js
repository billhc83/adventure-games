// Procedural textures, baked once into offscreen canvases (never regenerated per frame).
import { PPU, SIN, COS, W, H, toScreen } from './proj.js';
import { rng, makeCanvas, roundRect } from './util.js';

// The floor darkens toward the back wall.
function shadeFloor(g, w, h) {
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(10,8,30,.38)'); shade.addColorStop(.5, 'rgba(10,8,30,0)');
  g.fillStyle = shade; g.fillRect(0, 0, w, h);
}

// look (optional, one per room): { paint(g, w, h) } draws the floor instead of the planks.
export function bakeFloor(roomW, roomD, look = {}) {
  const w = Math.round(roomW * PPU), h = Math.round(roomD * PPU * SIN);
  const c = makeCanvas(w, h), g = c.getContext('2d');
  if (look.paint) { look.paint(g, w, h); if (!look.noShade) shadeFloor(g, w, h); return c; }
  const r = rng(11);
  const plankH = 0.5 * PPU * SIN;                       // planks run left-right, 0.5 units wide
  for (let y = 0, row = 0; y < h; y += plankH, row++) {
    let x = -r() * 140;
    while (x < w) {
      const len = 160 + r() * 220, v = r();
      const l = 30 + v * 8;
      g.fillStyle = `hsl(${24 + v * 6}, ${38 + v * 10}%, ${l}%)`;
      g.fillRect(x, y, len, plankH);
      g.strokeStyle = 'rgba(20,10,4,.55)'; g.lineWidth = 1.5;
      g.strokeRect(x + .5, y + .5, len, plankH);
      g.strokeStyle = 'rgba(20,10,4,.12)'; g.lineWidth = 1;
      for (let k = 0; k < 4; k++) {                     // wood grain
        const gy = y + 3 + r() * (plankH - 6);
        g.beginPath(); g.moveTo(x + 4, gy); g.bezierCurveTo(x + len * .3, gy + r() * 3 - 1.5, x + len * .7, gy + r() * 3 - 1.5, x + len - 4, gy); g.stroke();
      }
      if (r() > .8) { g.fillStyle = 'rgba(25,12,5,.35)'; g.beginPath(); g.ellipse(x + 20 + r() * (len - 40), y + plankH / 2, 5, 2.5, 0, 0, 7); g.fill(); }
      x += len;
    }
  }
  shadeFloor(g, w, h);
  return c;
}

// look (optional, one per room): { paint: plaster colour, side: [left, right] plaster colours, paper(g, w, h): a pattern over the plaster }
// An outdoor room draws its own instead: face(g, w, h) the whole back wall (anything left clear shows the room's backdrop),
// sideFace(g, quad, point) each side wall below its cap (s: 0 back .. 1 front, v: 0 floor .. 1 top), cap: the cap colour.
export function bakeBackWall(roomW, wallH, look = {}) {
  const w = Math.round(roomW * PPU), h = Math.round(wallH * PPU * COS);
  const c = makeCanvas(w, h), g = c.getContext('2d');
  if (look.face) { look.face(g, w, h); return c; }
  const r = rng(5);
  const split = h * 0.42;                               // wainscot below, plaster above
  g.fillStyle = look.paint || '#4a3a63'; g.fillRect(0, 0, w, h);
  look.paper?.(g, w, h - split);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '10,5,30'},${r() * .05})`; g.fillRect(r() * w, r() * split * 2.4, 2 + r() * 8, 2 + r() * 8); }
  const wg = g.createLinearGradient(0, 0, 0, h);
  wg.addColorStop(0, 'rgba(8,6,25,.35)'); wg.addColorStop(1, 'rgba(8,6,25,0)'); g.fillStyle = wg; g.fillRect(0, 0, w, h);
  // wood panelling
  const py = h - split;
  g.fillStyle = '#3b2616'; g.fillRect(0, py, w, split);
  for (let x = 0; x < w; x += 64) {
    g.fillStyle = 'rgba(255,200,140,.07)'; g.fillRect(x + 6, py + 12, 52, split - 24);
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeRect(x + 6.5, py + 12.5, 52, split - 24);
  }
  g.fillStyle = '#5a3b22'; g.fillRect(0, py - 5, w, 8);      // rail
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, py + 3, w, 3);
  g.fillStyle = '#2a1a0e'; g.fillRect(0, h - 9, w, 9);       // baseboard
  return c;
}

export function bakePaper(w, h) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), r = rng(77);
  g.fillStyle = '#e8d9b0'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() > .5 ? '120,80,30' : '255,250,220'},${r() * .06})`; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); }
  const v = g.createRadialGradient(w / 2, h / 2, h * .25, w / 2, h / 2, h * .75);
  v.addColorStop(0, 'rgba(120,70,20,0)'); v.addColorStop(1, 'rgba(120,70,20,.45)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  return c;
}

export function bakeWoodPanel(w, h) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), r = rng(3);
  g.fillStyle = '#4a2c17'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) { g.strokeStyle = `rgba(${r() > .5 ? '0,0,0' : '255,190,120'},${r() * .08})`; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 4 - 2, w * .7, y + r() * 4 - 2, w, y); g.stroke(); }
  const v = g.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, h * .8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  return c;
}

// Side walls: seen almost edge-on, so each is a wedge that fans outward and drops toward the camera
// (cutaway), with a thick stone cap along the top. Left is baked, right is its mirror.
export const SPLAY = 80;                                   // how far the top of the back wall flares past each floor corner

// For a wall hung as a sprite, wider than its room (wallLook.corners): cut it off along the two lines where the side
// walls turn, so they meet it, and shade both faces into the crease.
const cornerLines = (roomW, roomD, wallH) => {
  const A = toScreen(0, roomD, wallH), B = toScreen(0, roomD, 0), x1 = B.x + roomW * PPU;
  return [[{ x: A.x - SPLAY, y: A.y }, B], [{ x: x1 + SPLAY, y: A.y }, { x: x1, y: B.y }]];
};
// adds to the current path everything a back wall may cover (straight up above the side walls, and below the floor line)
export function betweenCorners(g, roomW, roomD, wallH) {
  const [[tl, bl], [tr, br]] = cornerLines(roomW, roomD, wallH), up = tl.y - 2 * H, down = bl.y + 2 * H;
  g.moveTo(tl.x, up);
  for (const p of [tl, bl, { x: bl.x, y: down }, { x: br.x, y: down }, br, tr, { x: tr.x, y: up }]) g.lineTo(p.x, p.y);
  g.closePath();
}
export function shadeCorners(g, roomW, roomD, wallH) {
  for (const [top, foot] of cornerLines(roomW, roomD, wallH)) {
    const dx = foot.x - top.x, dy = foot.y - top.y, len = Math.hypot(dx, dy), nx = -dy / len * 34, ny = dx / len * 34;
    const fade = g.createLinearGradient(top.x - nx, top.y - ny, top.x + nx, top.y + ny);
    for (const [at, a] of [[0, 0], [.3, .2], [.5, .55], [.7, .2], [1, 0]]) fade.addColorStop(at, `rgba(0,0,0,${a})`);
    g.fillStyle = fade; g.beginPath(); g.moveTo(top.x - nx, top.y - ny);
    for (const p of [{ x: top.x + nx, y: top.y + ny }, { x: foot.x + nx, y: foot.y + ny }, { x: foot.x - nx, y: foot.y - ny }]) g.lineTo(p.x, p.y);
    g.fill();
  }
}
export function meetCorners(decor, sides, roomW, roomD, wallH) {
  const g = decor.getContext('2d');
  g.save(); g.globalCompositeOperation = 'destination-in'; g.beginPath(); betweenCorners(g, roomW, roomD, wallH); g.fill(); g.restore();
  for (const face of [g, sides.getContext('2d')]) {
    face.save(); face.globalCompositeOperation = 'source-atop'; shadeCorners(face, roomW, roomD, wallH); face.restore();
  }
}

// Back wall warped into a trapezoid (wider at the top), baked row by row onto a full-screen canvas.
export function bakeFlaredBackWall(wall, roomW, roomD, wallH) {
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const top = toScreen(0, roomD, wallH), x0 = top.x, w = roomW * PPU;
  for (let y = 0; y < wall.height; y++) {
    const v = 1 - y / wall.height, extra = SPLAY * v;
    g.drawImage(wall, 0, y, wall.width, 1, x0 - extra, top.y + y, w + 2 * extra, 1.5);
  }
  return c;
}

export function bakeSideWalls(roomW, roomD, wallH, look = {}) {
  const c = makeCanvas(W, H);
  paintSideWalls(c.getContext('2d'), roomW, roomD, wallH, look);
  return c;
}

// The two side walls, painted wherever the room's corners are on screen now: a scrolling area that wants walls at its
// ends draws them itself with this, since the room bakes none for it.
export function paintSideWalls(g, roomW, roomD, wallH, look = {}) {
  const A = toScreen(0, roomD, wallH), B = toScreen(0, roomD, 0), C = toScreen(0, 0, 0);
  A.x -= SPLAY;                                           // top back corner flares out to meet the back wall
  const D = { x: C.x + (A.x - B.x), y: C.y + (A.y - B.y) }, CAP = 22;   // constant height: a parallelogram, not a ramp
  const lerp = (a, b, s) => a + (b - a) * s;
  const P = (s, v) => {                                   // s: 0 back .. 1 front, v: 0 floor .. 1 wall top
    const bx = lerp(B.x, C.x, s), by = lerp(B.y, C.y, s), tx = lerp(A.x, D.x, s), ty = lerp(A.y, D.y, s);
    return { x: lerp(bx, tx, v), y: lerp(by, ty, v) };
  };
  const poly = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.fillStyle = fill; g.fill(); };
  const quad = (s0, s1, v0, v1, fill) => poly([P(s0, v0), P(s1, v0), P(s1, v1), P(s0, v1)], fill);
  const r = rng(9);

  for (const mirror of [false, true]) {
    g.save();
    if (mirror) { g.translate(2 * (C.x + roomW * PPU / 2), 0); g.scale(-1, 1); }
    const split = 0.42;
    if (look.sideFace) look.sideFace(g, quad, P);
    else {
    quad(0, 1, split, 1, (look.side || ['#44345e', '#3d2f57'])[mirror ? 1 : 0]);            // plaster
    for (let i = 0; i < 300; i++) { const p = P(r(), split + r() * (1 - split)); g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '10,5,30'},${r() * .05})`; g.fillRect(p.x, p.y, 2 + r() * 6, 2 + r() * 6); }
    quad(0, 1, 0, split, '#33210f');                                  // wainscot
    for (let s = 0.04; s < 1; s += 0.1) {
      quad(s, s + 0.07, 0.07, split - 0.07, 'rgba(255,200,140,.07)');
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.beginPath();
      const a = P(s, 0.07), b = P(s, split - 0.07); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    quad(0, 1, split - 0.03, split + 0.02, '#5a3b22');                // rail
    quad(0, 1, 0, 0.05, '#2a1a0e');                                   // baseboard
    }
    // shading: darker toward the camera and toward the outer edge
    g.save(); g.beginPath(); [P(0, 0), P(1, 0), P(1, 1), P(0, 1)].forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.clip();
    const sh = g.createLinearGradient(C.x, 0, D.x, 0); sh.addColorStop(0, 'rgba(8,6,25,0)'); sh.addColorStop(1, "rgba(8,6,25,.3)");
    g.fillStyle = sh; g.fillRect(-4 * W, -4 * H, 9 * W, 9 * H);
    const fr = g.createLinearGradient(0, B.y, 0, C.y); fr.addColorStop(0, 'rgba(8,6,25,.1)'); fr.addColorStop(1, 'rgba(8,6,25,.35)');
    g.fillStyle = fr; g.fillRect(-4 * W, -4 * H, 9 * W, 9 * H);
    g.restore();
    // thick stone cap and its cut front end
    const t0 = P(0, 1), t1 = P(1, 1);
    poly([t0, t1, { x: t1.x - CAP, y: t1.y }, { x: t0.x - CAP, y: t0.y }], look.cap || '#6a5a86');
    g.strokeStyle = look.capEdge || '#9a8abb'; g.lineWidth = 2; g.beginPath(); g.moveTo(t0.x - CAP, t0.y); g.lineTo(t1.x - CAP, t1.y); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.moveTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.stroke();
    g.restore();
  }
  if (look.face) return;                                 // a room that draws its own wall caps it too
  const cx0 = A.x - CAP, cx1 = 2 * (C.x + roomW * PPU / 2) - A.x + CAP, ty = A.y;   // stone cap along the back wall top
  poly([{ x: cx0, y: ty }, { x: cx1, y: ty }, { x: cx1 - CAP, y: ty + 16 }, { x: cx0 + CAP, y: ty + 16 }], '#6a5a86');
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx0 + CAP, ty + 16); g.lineTo(cx1 - CAP, ty + 16); g.stroke();
}
