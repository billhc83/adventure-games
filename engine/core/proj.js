// 3/4 top-down projection. Must match the camera used by tools/pipeline/render_sprites.py
// (orthographic, 50 degrees elevation, no rotation).
// World units: x runs left->right, y runs front->back (away from camera), z is up.
export const W = 1280, H = 720;
export const PPU = 100;                          // screen pixels per world unit (horizontal)
export const ELEV = 50 * Math.PI / 180;
export const SIN = Math.sin(ELEV), COS = Math.cos(ELEV);
export const ORIGIN = { x: 240, y: 630 };        // screen position of world (0,0,0)
export const frameRoom = roomW => { ORIGIN.x = (W - roomW * PPU) / 2; };   // centre a room of this width

export const toScreen = (x, y, z = 0) => ({
  x: ORIGIN.x + x * PPU,
  y: ORIGIN.y - y * PPU * SIN - z * PPU * COS,
});
export const toGround = (sx, sy) => ({
  x: (sx - ORIGIN.x) / PPU,
  y: (ORIGIN.y - sy) / (PPU * SIN),
});
