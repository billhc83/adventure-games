// Juniper's spells, one per gem, and the icons for them and the spellbook.
import { roundRect } from '../../engine/core/util.js';
const gemPath = (c, r) => { c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .8, -r * .35); c.lineTo(r * .55, r * .8); c.lineTo(-r * .55, r * .8); c.lineTo(-r * .8, -r * .35); c.closePath(); };

export const SPELLS = {
  loosen: { name: 'Loosen', gem: 'Silver',   color: '#b9c6e8' },        // the apprentice charm from page one
  bloom:  { name: 'Bloom',  gem: 'Jade',     color: '#3fbf7f' },
  flow:   { name: 'Flow',   gem: 'Sapphire', color: '#3f7fd6' },
  kindle: { name: 'Kindle', gem: 'Ruby',     color: '#e0405a' },
  recall: { name: 'Recall', gem: 'Amethyst', color: '#a566e0' },
  mend:   { name: 'Mend',   gem: 'Diamond',  color: '#d8f2ff' },
};

export function drawSpellIcon(c, s, learned) {
  c.save();
  gemPath(c, 17);
  if (learned) {
    const g = c.createLinearGradient(-14, -17, 14, 17); g.addColorStop(0, '#fff'); g.addColorStop(.35, s.color); g.addColorStop(1, '#0003');
    c.fillStyle = s.color; c.fill(); c.fillStyle = g; c.globalAlpha = .55; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.moveTo(-14, -6); c.lineTo(14, -6); c.moveTo(0, -17); c.lineTo(-7, -6); c.lineTo(-4, 14); c.moveTo(0, -17); c.lineTo(7, -6); c.lineTo(4, 14); c.stroke();
  } else { c.fillStyle = 'rgba(255,255,255,.06)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.5; c.stroke(); }
  c.restore();
}

export function drawBookIcon(c) {
  c.fillStyle = '#5a1f2a'; roundRect(c, -17, -19, 34, 38, 4); c.fill();
  c.strokeStyle = '#c9a24a'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#e8d9b0'; c.fillRect(-14, -16, 4, 32);                                // pages
  c.strokeStyle = '#c9a24a'; c.beginPath(); c.moveTo(-3, -9); c.lineTo(11, -9); c.moveTo(-3, -2); c.lineTo(11, -2); c.stroke();
  c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(4, 9, 4, 0, 7); c.fill();
}
