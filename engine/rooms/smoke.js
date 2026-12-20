// Smoke rising from something in an open area (a chimney, a fire): soft puffs that swell, lean with the air and thin away.
// makeSmoke({ x, y, z }) with x, y the floor point of the thing and z the height of its mouth; `dx` moves the mouth sideways.
// `when(game)` says whether it is alight, asked every frame. It is only a picture: not solid, never clicked.
import { toScreen, PPU } from '../core/proj.js';
import { makeFlat } from '../core/props.js';

export function makeSmoke({ id = 'smoke', x, y, z = 1.5, dx = 0, size = .22, rise = 2.2, drift = .7, puffs = 9, life = 6,
  col = '190,184,180', alpha = .34, when = () => true }) {
  // each thread of smoke starts at its own point in the cycle, so neighbours do not puff together
  let t = Math.abs(x * 7.31 + y * 3.17) % life;
  const smoke = makeFlat({ id: `${id}@${x},${y}`, x, y, w: 0, d: 0, solid: false, interactive: false }, (ctx, p, room) => {
    if (!when(room.game)) return;
    const mouth = toScreen(x + dx, y, z);
    for (let i = 0; i < puffs; i++) {
      const a = (t / life + i / puffs) % 1;                              // 0 at the mouth, 1 gone
      const sx = mouth.x + (drift * a * a + Math.sin(a * 7 + i * 2.4) * .12 * a) * PPU, sy = mouth.y - rise * a * PPU;
      const r = size * (.5 + 1.9 * a) * PPU, fade = alpha * Math.min(1, a * 8) * (1 - a);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, `rgba(${col},${fade})`); g.addColorStop(.6, `rgba(${col},${fade * .6})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
  });
  smoke.flat = false;                                        // sorted among what stands: just in front of its own chimney
  smoke.sortY = y - .7;
  smoke.update = dt => { t = (t + dt) % life; };
  return smoke;
}
