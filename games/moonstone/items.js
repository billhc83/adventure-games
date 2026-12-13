// Every carryable item, with a code-drawn icon. Icons draw centred on (0,0) inside a ~44px box.
import { PaperScene } from './closeups/papers.js';
export const ITEMS = {
  spectacles: { name: 'Spectacles', icon(c) {
    c.strokeStyle = '#d6aa44'; c.lineWidth = 3; c.lineCap = 'round';
    for (const x of [-11, 11]) { c.beginPath(); c.arc(x, 2, 8, 0, 7); c.stroke(); }
    c.beginPath(); c.arc(0, 2, 4, Math.PI, 0); c.stroke();                       // bridge
    c.beginPath(); c.moveTo(-19, 0); c.lineTo(-21, -9); c.moveTo(19, 0); c.lineTo(21, -9); c.stroke();
  } },
  cinnamon: { name: 'Cinnamon jar', icon(c) {
    c.fillStyle = '#c67a28'; c.strokeStyle = '#f0c478'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(-13, -8, 26, 27, 7); c.fill(); c.stroke();
    c.fillStyle = '#7a3a14'; c.fillRect(-9, -18, 18, 10);
    c.fillStyle = '#f1e2b8'; c.fillRect(-9, 0, 18, 11);
    c.strokeStyle = '#8a3a14'; c.lineWidth = 3; c.beginPath(); c.moveTo(-5, 3); c.lineTo(5, 8); c.moveTo(-5, 8); c.lineTo(5, 3); c.stroke();
  } },
  gardenKey: { name: 'Garden key', icon(c) {
    c.strokeStyle = '#9aa1a8'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.arc(-9, -9, 8, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(-3, -3); c.lineTo(14, 14); c.moveTo(8, 8); c.lineTo(14, 2); c.moveTo(13, 13); c.lineTo(19, 7); c.stroke();
    c.fillStyle = '#4fd18a'; c.beginPath(); c.arc(-9, -9, 4, 0, 7); c.fill();
  } },
  wateringCan: { name: 'Watering can', icon(c) {
    c.fillStyle = '#c9783f'; c.strokeStyle = '#e0b860'; c.lineWidth = 3; c.lineCap = 'round';
    c.fillRect(-11, -4, 20, 20); c.strokeRect(-11, -4, 20, 20);
    c.beginPath(); c.moveTo(9, 10); c.lineTo(19, -8); c.moveTo(15, -11); c.lineTo(22, -5); c.stroke();            // spout and rose
    c.beginPath(); c.arc(-1, -5, 9, Math.PI, 0); c.moveTo(-11, 2); c.quadraticCurveTo(-21, 6, -11, 13); c.stroke();   // handles
  } },
  wateringCanFull: { name: 'Full watering can', icon(c) {
    ITEMS.wateringCan.icon(c);
    c.fillStyle = '#6fc4ff';
    for (const [x, y, s] of [[18, 3, 3], [14, 11, 2.5], [21, 14, 2]]) { c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }   // drops
    c.beginPath(); c.ellipse(-1, -3, 9, 3, 0, 0, 7); c.fill();                                                          // brimming
  } },
  sage: { name: 'Sleepy sage', icon(c) {
    c.strokeStyle = '#4f9a6a'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 19); c.quadraticCurveTo(-3, 0, 2, -15); c.stroke();
    c.fillStyle = '#8fc8a0';
    for (const [x, y, a] of [[-8, 6, .6], [8, 2, -.6], [-8, -6, .7], [8, -10, -.7]]) { c.beginPath(); c.ellipse(x, y, 9, 4, a, 0, 7); c.fill(); }
    c.fillStyle = '#9a78e0'; c.beginPath(); c.arc(2, -17, 4, 0, 7); c.fill();
  } },
  bucket: { name: 'Bucket', icon(c) {
    c.fillStyle = '#9a5a2a'; c.strokeStyle = '#3a3a48'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-15, -7); c.lineTo(15, -7); c.lineTo(11, 18); c.lineTo(-11, 18); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-14, -1); c.lineTo(14, -1); c.moveTo(-12, 11); c.lineTo(12, 11); c.stroke();
    c.strokeStyle = '#d8c090'; c.beginPath(); c.arc(0, -7, 14, Math.PI, 0); c.stroke();
  } },
  wellKey: { name: 'Well key', icon(c) {
    c.strokeStyle = '#d6aa44'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.arc(-9, -9, 8, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(-3, -3); c.lineTo(14, 14); c.moveTo(7, 7); c.lineTo(13, 1); c.moveTo(13, 13); c.lineTo(19, 7); c.stroke();
    c.fillStyle = '#6fc4ff'; c.beginPath(); c.moveTo(-9, -15); c.quadraticCurveTo(-2, -5, -9, -5); c.quadraticCurveTo(-16, -5, -9, -15); c.fill();   // a drop
  } },
  coldWater: { name: 'Cold water', icon(c) {
    ITEMS.bucket.icon(c);
    c.fillStyle = '#6fc4ff'; c.beginPath(); c.ellipse(0, -7, 14, 4, 0, 0, 7); c.fill();
    c.strokeStyle = '#e8f8ff'; c.lineWidth = 1.5;
    for (const [x, y] of [[-17, -16], [17, -14]]) { c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.moveTo(x, y - 4); c.lineTo(x, y + 4); c.stroke(); }   // frosty glints
  } },
  slipper: { name: 'Slipper', icon(c) {
    c.fillStyle = '#8f3fb8'; c.beginPath(); c.ellipse(2, 5, 18, 10, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(9, 1, 10, 10, 0, 0, 7); c.fill();
    c.fillStyle = '#3a1450'; c.beginPath(); c.ellipse(-7, 2, 8, 4, 0, 0, 7); c.fill();
    c.strokeStyle = '#efe6f6'; c.lineWidth = 3; c.beginPath(); c.ellipse(-7, 2, 9, 5, 0, 0, 7); c.stroke();
    c.fillStyle = '#efe6f6'; c.beginPath(); c.arc(13, -5, 5, 0, 7); c.fill();
  } },
  porcelain: { name: 'Pieces of china', icon(c) {
    c.fillStyle = '#eef0fa'; c.strokeStyle = '#d6aa44'; c.lineWidth = 2; c.lineJoin = 'round';
    for (const pts of [[[-18, -6], [-5, -17], [0, -3], [-8, 2]], [[4, -14], [18, -4], [9, 2], [2, -4]], [[-10, 7], [3, 3], [14, 9], [2, 18]]]) {
      c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); c.closePath(); c.fill(); c.stroke();
    }
  } },
  linings: { name: 'Soft things for a nest', icon(c) {
    c.strokeStyle = '#d8a838'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(-18, 12 + i * 2); c.lineTo(18, 12 - i * 2); c.stroke(); }
    c.fillStyle = '#4f9a3e'; for (const [x, y] of [[-10, 3], [-3, 6], [-6, -2]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
    c.fillStyle = '#ece5da'; for (const [x, y] of [[5, -1], [12, 3], [9, -7]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
    c.fillStyle = '#9a6a3c'; c.beginPath(); c.ellipse(-5, -12, 12, 4, -.7, 0, 7); c.fill();
  } },
  pebble: { name: 'White pebble', icon(c) {
    c.fillStyle = '#e6eaf6'; c.beginPath(); c.ellipse(0, 1, 13, 17, 0, 0, 7); c.fill();
    c.fillStyle = '#8c9ac8'; for (const [x, y] of [[-5, -6], [6, 3], [-2, 10]]) { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
  } },
  heartstone: { name: 'The Heartstone', icon(c) {
    c.fillStyle = '#f0708f'; c.beginPath(); c.moveTo(0, -20); c.lineTo(12, -8); c.lineTo(15, 7); c.lineTo(8, 18); c.lineTo(-8, 18); c.lineTo(-15, 7); c.lineTo(-12, -8); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,230,238,.85)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, -20); c.lineTo(-4, 4); c.lineTo(-8, 18); c.moveTo(-4, 4); c.lineTo(15, 7); c.moveTo(-4, 4); c.lineTo(-12, -8); c.stroke();
  } },
  studyKey: { name: 'Study key', icon(c) {
    c.strokeStyle = '#d6aa44'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.arc(-9, -9, 9, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(-3, -3); c.lineTo(14, 14); c.moveTo(7, 7); c.lineTo(13, 1); c.moveTo(13, 13); c.lineTo(19, 7); c.stroke();
    c.fillStyle = '#a566e0'; c.beginPath(); c.moveTo(-9, -14); c.lineTo(-4, -9); c.lineTo(-9, -4); c.lineTo(-14, -9); c.fill();   // an amethyst
  } },
  fireflyJar: { name: 'Jar of fireflies', icon(c) {
    c.fillStyle = 'rgba(190,225,255,.28)'; c.strokeStyle = '#cfe6ff'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(-13, -12, 26, 31, 7); c.fill(); c.stroke();
    c.fillStyle = '#b9892f'; c.fillRect(-10, -19, 20, 7);
    c.fillStyle = '#ffe37a';
    for (const [x, y] of [[-5, 6], [6, -1], [3, 11]]) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
  } },
  recipeCard: { name: 'Recipe card', read: (game, from) => game.push(new PaperScene({ line: 'library.recipe' }), from), icon(c) {
    c.fillStyle = '#f1e2b8'; c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; c.fillRect(-15, -19, 30, 38); c.strokeRect(-15, -19, 30, 38);
    c.fillStyle = '#8a6a3a'; for (let i = 0; i < 4; i++) c.fillRect(-9, -11 + i * 7, 18 - (i % 2) * 5, 2);
    c.fillStyle = '#4f9a5a'; c.beginPath(); c.ellipse(9, 13, 7, 4, -.6, 0, 7); c.fill();
  } },
  moonKey: { name: 'Moon key', icon(c) {
    c.strokeStyle = '#d8dce8'; c.fillStyle = '#d8dce8'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.arc(-9, -9, 8, .6, 5.6); c.stroke();                       // crescent bow
    c.beginPath(); c.moveTo(-3, -3); c.lineTo(14, 14); c.stroke();               // shaft
    c.beginPath(); c.moveTo(8, 8); c.lineTo(14, 2); c.moveTo(13, 13); c.lineTo(19, 7); c.stroke();   // teeth
  } },
};

