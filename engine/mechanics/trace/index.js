// Puzzle: join points with lines to match a hidden pattern. Drag to draw; drawing a line again rubs it out.
// nodes = [[x, y]] in screen pixels; target = [[a, b]] pairs of node indexes.
import { roundRect } from '../../core/util.js';

const HIT = 30;
const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export default function traceModule() {
  return { id: 'trace', version: 1 };
}

export function tracePuzzle({ nodes, target, clear, noteAt, hint, wrong }) {
  const want = new Set(target.map(([a, b]) => key(a, b)));
  let edges = new Set(), from = -1, note = '', mouse = null;
  const nodeAt = (x, y) => nodes.findIndex(n => Math.hypot(x - n[0], y - n[1]) < HIT);
  const inClear = (x, y) => x >= clear.x && x <= clear.x + clear.w && y >= clear.y && y <= clear.y + clear.h;
  return {
    reset() { edges = new Set(); from = -1; note = ''; },
    changed: false,                                         // did the last release draw or rub out a line?
    pointerDown(x, y) {
      if (inClear(x, y)) { edges.clear(); note = ''; return; }
      from = nodeAt(x, y);                                  // start dragging a line from a node
    },
    // true when this line completes the pattern
    pointerUp(x, y) {
      const a = from, b = nodeAt(x, y); from = -1;
      this.changed = false;
      if (a < 0 || b < 0 || a === b) return false;
      const k = key(a, b);
      if (edges.has(k)) edges.delete(k); else edges.add(k);
      this.changed = true;
      note = '';
      if (edges.size === want.size && [...want].every(e => edges.has(e))) return true;
      if (edges.size >= want.size) note = wrong;
      return false;
    },
    draw(ctx, mx, my) {
      mouse = mx != null ? [mx, my] : null;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#3b2a6b'; ctx.lineWidth = 5; ctx.shadowColor = '#7a5cc4'; ctx.shadowBlur = 8;
      for (const k of edges) { const [a, b] = k.split('-').map(Number); ctx.beginPath(); ctx.moveTo(...nodes[a]); ctx.lineTo(...nodes[b]); ctx.stroke(); }
      ctx.shadowBlur = 0;
      if (from >= 0 && mouse) {                  // the line being dragged
        ctx.setLineDash([2, 8]); ctx.strokeStyle = 'rgba(59,42,107,.7)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(...nodes[from]); ctx.lineTo(...mouse); ctx.stroke(); ctx.setLineDash([]);
      }
      nodes.forEach((n, i) => {
        const used = [...edges].some(k => k.split('-').includes(String(i))), hot = i === from || (mouse && nodeAt(...mouse) === i);
        ctx.fillStyle = used ? '#7a5cc4' : hot ? '#e8b52a' : '#b79a6a';
        ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(n[0], n[1], hot ? 13 : 11, 0, 7); ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = mouse && inClear(...mouse) ? 'rgba(74,51,32,.25)' : 'rgba(74,51,32,.12)'; roundRect(ctx, clear.x, clear.y, clear.w, clear.h, 8); ctx.fill();
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.font = '20px Georgia, serif'; ctx.fillStyle = '#4a3320'; ctx.textAlign = 'center'; ctx.fillText('Start over', clear.x + clear.w / 2, clear.y + 24);
      ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = 'rgba(74,51,32,.8)';
      ctx.fillText(note || hint, ...noteAt);
      ctx.restore();
    },
  };
}
