// Close-up: the Recall pedestal. Four pictures of the places the Headmistress tried; touch them in the order she
// went. The order is worked out from her sleep-scrawled scraps. The puzzle is engine/puzzles/order.js; here are
// the four pictures.
import { roundRect } from '../../../engine/core/util.js';
import { OrderScene, tileSpot } from '../../../engine/puzzles/order.js';

export const ORDER = ['greenhouse', 'well', 'kitchen', 'archive'];
const SHOWN = ['kitchen', 'greenhouse', 'archive', 'well'];          // as they lie on the table
export const tile = id => tileSpot(SHOWN.indexOf(id), SHOWN.length);

const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
export const PICTURES = {
  greenhouse(c) {
    c.fillStyle = 'rgba(150,230,200,.18)'; c.strokeStyle = '#bfe8d6'; c.lineWidth = 4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-70, 60); c.lineTo(-70, -20); c.lineTo(0, -80); c.lineTo(70, -20); c.lineTo(70, 60); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-70, -20); c.lineTo(70, -20); c.moveTo(-23, -40); c.lineTo(-23, 60); c.moveTo(23, -40); c.lineTo(23, 60); c.stroke();
    c.fillStyle = '#5a3a20'; c.fillRect(-60, 36, 120, 22);
    for (const [x, y] of [[-42, 8], [6, -4], [44, 14]]) { c.fillStyle = '#7ec8f0'; c.beginPath(); c.moveTo(x, y - 14); c.quadraticCurveTo(x + 10, y + 4, x, y + 4); c.quadraticCurveTo(x - 10, y + 4, x, y - 14); c.fill(); }
  },
  well(c) {
    c.fillStyle = '#6d6a88'; c.beginPath(); c.ellipse(0, 20, 70, 34, 0, 0, 7); c.fill();
    c.fillRect(-70, 20, 140, 36); c.beginPath(); c.ellipse(0, 56, 70, 34, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#10152a'; c.beginPath(); c.ellipse(0, 20, 52, 23, 0, 0, 7); c.fill();
    c.strokeStyle = '#e4f6ff'; c.lineWidth = 3;
    for (const [x, y, s] of [[-46, -46, 14], [8, -68, 18], [52, -34, 11]]) for (let a = 0; a < 3; a++) {
      const dx = Math.cos(a * Math.PI / 3) * s, dy = Math.sin(a * Math.PI / 3) * s; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke(); }
  },
  kitchen(c) {
    c.fillStyle = '#34343f'; roundRect(c, -68, -20, 136, 84, 8); c.fill();
    c.fillStyle = '#b08a3a'; c.fillRect(-74, -30, 148, 12);
    c.fillStyle = '#4a4a58'; c.fillRect(8, -80, 20, 52);
    c.fillStyle = '#12090a'; roundRect(c, -52, 0, 56, 46, 6); c.fill();
    for (const [x, s, col] of [[-36, 26, '#ff8a2a'], [-18, 34, '#ffb33a'], [-24, 18, '#ffe37a']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, 44 - s); c.quadraticCurveTo(x + 15, 44, x, 44); c.quadraticCurveTo(x - 15, 44, x, 44 - s); c.fill(); }
    dot(c, 36, 22, 18, '#22222c'); dot(c, 36, 22, 9, '#e8a040');
  },
  archive(c) {
    c.fillStyle = '#5a321c'; c.fillRect(-72, -72, 144, 144);
    c.fillStyle = '#1c0f0a'; c.fillRect(-62, -62, 124, 124);
    const cols = ['#8c2a30', '#2a4a8c', '#2a7a4a', '#6a2a7a', '#a86a20'];
    for (let row = 0; row < 3; row++) {
      for (let x = -58, n = row; x < 46; n++) { const w = 12 + (n * 7) % 9, h = 26 + (n * 5) % 11; c.fillStyle = cols[n % 5]; c.fillRect(x, -62 + row * 42 + (40 - h), w, h); x += w + 2; }
      c.fillStyle = '#7a4a28'; c.fillRect(-62, -22 + row * 42, 124, 6);
    }
    for (let i = 0; i < 60; i++) dot(c, -68 + (i * 47) % 136, -76 + (i * 29) % 70, 1.6, 'rgba(230,220,200,.5)');
  },
};

export class RecallScene extends OrderScene {
  constructor() {
    super({
      shown: SHOWN, answer: ORDER,
      picture: (ctx, id) => PICTURES[id](ctx),
      label: id => `ui.recall.${id}`,
      lines: { lesson: 'archive.lesson', hint: 'ui.recall.hint', wrong: 'ui.recall.wrong', done: 'ui.recall.done' },
      sounds: { wrong: 'powers-miss' },
      onSolve: game => game.mod.powers.learn('recall'),
      result: { recall: true },
    });
  }
}
