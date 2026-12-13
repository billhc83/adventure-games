// The constellation painted on the bedroom wall and traced into the spellbook.
// Same data lives in games/moonstone/art/props/painting.py (the wall sprite): change both together.
// Positions are 0..1 within the picture, y downward. Star 6 is a decoy that no line touches.
export const STARS = [[.14, .78], [.30, .32], [.54, .56], [.80, .22], [.88, .70], [.60, .86], [.42, .14]];
export const EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]];

export const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
export const TARGET = new Set(EDGES.map(([a, b]) => edgeKey(a, b)));

// Draw the painted sky into a rectangle: used by the close-up of the painting.
export function drawSky(ctx, x, y, w, h, t = 0) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#101a3f'); g.addColorStop(1, '#2a1f55');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 70; i++) {                                    // brush-stroke background stars
    const sx = x + ((i * 97) % 101) / 101 * w, sy = y + ((i * 53) % 103) / 103 * h;
    ctx.fillStyle = `rgba(230,225,255,${.18 + .12 * Math.sin(t * 1.5 + i)})`; ctx.fillRect(sx, sy, 2, 2);
  }
  const P = ([u, v]) => [x + u * w, y + v * h];
  ctx.strokeStyle = 'rgba(255,215,120,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255,215,120,.8)'; ctx.shadowBlur = 10;
  for (const [a, b] of EDGES) { const A = P(STARS[a]), B = P(STARS[b]); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke(); }
  STARS.forEach((s, i) => {
    const [sx, sy] = P(s), r = (i === 6 ? 7 : 10) * (1 + .08 * Math.sin(t * 2 + i));
    ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#ffe6a0'; ctx.shadowBlur = 16;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? r * .4 : r; ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  });
  ctx.shadowBlur = 0;
}
