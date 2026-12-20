// Walls for a scrolling area (the room bakes none for one): the two ends, the back wall's hung pictures leaning out to meet
// them, and the shaded creases. Hung pictures are drawn a pixel row at a time, far too slow to do every frame, so it is all
// painted once, the first time it is seen, and copied from then on.
// makeAreaWalls({ w, d, wallH, look, hung, over }): `look` goes to paintSideWalls; `hung` are drawWallDecor entries, trimmed
// at the corners; `over` are more of them, hung on top and not trimmed. Put it among the area's props: it stands behind all.
import { PPU, toScreen } from '../core/proj.js';
import { makeCanvas } from '../core/util.js';
import { paintSideWalls, betweenCorners, shadeCorners, SPLAY } from '../core/textures.js';
import { drawWallDecor } from '../core/walldecor.js';

const EDGE = 40;                                            // room for the stone caps and the creases' shade

// the part of the area the walls can touch, in whole pixels
function reach(w, d, wallH, pictures) {
  const top = toScreen(0, d, wallH), front = toScreen(0, 0, 0);
  let y0 = top.y, y1 = front.y;
  for (const h of pictures) {
    const m = h.sprite.meta, k = PPU / m.ppu, ay = toScreen(0, d - m.footprint[1] / 2 + (h.inset || 0), h.z0 || 0).y;
    y0 = Math.min(y0, ay - m.anchorY * k);
    y1 = Math.max(y1, ay + (m.size - m.anchorY) * k);
  }
  const x = Math.floor(top.x - SPLAY - EDGE), y = Math.floor(y0 - EDGE);
  return { x, y, w: Math.ceil(front.x + w * PPU + SPLAY + EDGE) - x, h: Math.ceil(y1 + EDGE) - y };
}

export function makeAreaWalls({ id = 'walls', w, d, wallH = 2.6, look, hung = [], over = [] }) {
  const pictures = [...hung, ...over];
  let baked = null;
  function paint(g) {
    paintSideWalls(g, w, d, wallH, look);
    g.save(); g.beginPath(); betweenCorners(g, w, d, wallH); g.clip();
    for (const h of hung) drawWallDecor(g, h, w, d, wallH);
    g.restore();
    shadeCorners(g, w, d, wallH);
    for (const h of over) drawWallDecor(g, h, w, d, wallH);
  }
  function draw(ctx) {
    if (!baked) {
      const box = reach(w, d, wallH, pictures), c = makeCanvas(box.w, box.h), g = c.getContext('2d');
      g.translate(-box.x, -box.y);
      paint(g);
      // a picture still being unpacked is 1x1: show what there is, and paint again next frame
      if (pictures.some(h => !(h.sprite.dirs[0].img?.width > 1))) return ctx.drawImage(c, box.x, box.y);
      baked = { c, x: box.x, y: box.y };
    }
    ctx.drawImage(baked.c, baked.x, baked.y);
  }
  return { id, x: 0, y: 0, w: 0, d: 0, sortY: d + 2, solid: false, interactive: false, update() {}, hit: () => false, draw };
}
