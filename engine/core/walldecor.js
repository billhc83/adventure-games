// Sprites that hang on the back wall (a door, a window). The back wall flares outward toward its top,
// so each sprite is drawn one pixel row at a time, shifted and stretched to match the wall at that height.
import { PPU, COS, toScreen } from './proj.js';
import { SPLAY } from './textures.js';

// d: { sprite, x (world, along the wall), z0 (height of the sprite's base), inset (how far the back sits into the wall),
//      lean (0 = hangs upright, 1 = leans exactly with the flared wall) }
export function drawWallDecor(ctx, d, roomW, roomD, wallH) {
  const m = d.sprite.meta, img = d.sprite.dirs[0].img, k = PPU / m.ppu, z0 = d.z0 || 0;
  const ay = toScreen(0, roomD - m.footprint[1] / 2 + (d.inset || 0), z0).y;   // where the sprite's anchor lands
  const w = roomW * PPU;
  for (let i = 0; i < m.size; i++) {
    const y = ay + (i - m.anchorY) * k;
    const z = Math.max(0, z0 + (ay - y) / (PPU * COS));
    const e = (d.lean ?? 0) * SPLAY * z / wallH, s = 1 + 2 * e / w;
    const cx = toScreen(0, 0).x - e + d.x * PPU * s;
    ctx.drawImage(img, 0, i, m.size, 1, cx - m.anchorX * k * s, y, m.size * k * s, k + 0.6);
  }
}

// Art modelled with the wall face through the middle of its depth (a doorway, an alcove): it sits in the wall, not in front of it.
export const inWall = (sprite, x) => ({ sprite, x, inset: sprite.meta.footprint[1] / 2 });
