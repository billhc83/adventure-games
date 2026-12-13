// The moon's month as drawn on the library's book spines and chart scraps.
// phase runs 0..1: 0 new, .25 first quarter (right half lit), .5 full, .75 last quarter.
export function drawMoon(ctx, x, y, r, phase, { lit = '#f7eec4', dark = '#20183a', rim = '#c9b46a' } = {}) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  if (phase > 0) {
    if (phase > .5) { ctx.scale(-1, 1); phase = 1 - phase; }       // waning is waxing in a mirror
    const k = Math.cos(phase * Math.PI * 2);                        // where the shadow's edge bulges
    ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    ctx.fill();
  }
  ctx.strokeStyle = rim; ctx.lineWidth = Math.max(1, r * .08); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  ctx.restore();
}
