// A map of a world laid out as a grid (see worldgrid.js): a small one in the top-left corner showing where the player is,
// which a click (or M) opens large, with the places named. Any click, M or Escape closes it.
//
//   minimap({ cols, rows, colour(col, row), places: [{ col, row, name }], shut(col, row, side, game), title })
//     -> { at(col, row) -> { overlay, onClick, onKey } }       spread into that cell's room definition
//
// Row 0 is north (the top). `shut` (optional) is asked for each cell's 'east' and 'south' side: true draws a bar there.
import { W, H } from '../core/proj.js';
import { roundRect, wrapText, inBox } from '../core/util.js';

const SMALL = { x: 16, y: 16, cw: 22, ch: 14 }, BIG = { cw: 88, ch: 52, y: 84 }, PAD = 8;

export function minimap({ cols, rows, colour, places = [], shut = () => false, title = 'Map' }) {
  let open = false;                                          // one for the whole world, so it stays as it was across a seam
  const box = (x, y, cw, ch, head = 0) => ({ x: x - PAD, y: y - PAD - head, w: cols * cw + PAD * 2, h: rows * ch + PAD * 2 + head });

  function draw(ctx, room, col, row, big) {
    const { cw, ch } = big ? BIG : SMALL, x0 = big ? (W - cols * cw) / 2 : SMALL.x, y0 = big ? BIG.y : SMALL.y;
    const b = box(x0, y0, cw, ch, big ? 34 : 0);
    ctx.fillStyle = 'rgba(14,9,28,.9)'; roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#b79a4a'; ctx.stroke();
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { ctx.fillStyle = colour(c, r); ctx.fillRect(x0 + c * cw, y0 + r * ch, cw, ch); }
    ctx.fillStyle = '#1a1208';
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      if (c + 1 < cols && shut(c, r, 'east', room.game)) ctx.fillRect(x0 + (c + 1) * cw - 2, y0 + r * ch, big ? 5 : 3, ch);
      if (r + 1 < rows && shut(c, r, 'south', room.game)) ctx.fillRect(x0 + c * cw, y0 + (r + 1) * ch - 2, cw, big ? 5 : 3);
    }
    const dot = (x, y, radius, fill) => {
      ctx.beginPath(); ctx.arc(x, y, radius, 0, 7); ctx.fillStyle = fill; ctx.fill();
      ctx.lineWidth = big ? 2 : 1; ctx.strokeStyle = '#1a1208'; ctx.stroke();
    };
    for (const p of places) dot(x0 + (p.col + .5) * cw, y0 + (p.row + (big ? .28 : .5)) * ch, big ? 6 : 3, '#ffd76a');
    if (big) {
      ctx.font = '15px Georgia, serif'; ctx.textBaseline = 'middle';
      for (const p of places) {
        const lines = wrapText(ctx, p.name, cw + 24), x = x0 + (p.col + .5) * cw;
        lines.forEach((l, i) => {
          const y = y0 + (p.row + .68) * ch + (i - (lines.length - 1) / 2) * 15;
          ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(14,9,28,.85)'; ctx.strokeText(l, x, y);
          ctx.fillStyle = '#f6ead0'; ctx.fillText(l, x, y);
        });
      }
      ctx.textBaseline = 'alphabetic'; ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#f3e3b0';
      ctx.fillText(title, W / 2, b.y + 28);
    }
    // the player: where the cell is, and whereabouts in it (ground y runs north)
    const px = x0 + (col + room.player.x / room.def.w) * cw, py = y0 + (row + 1 - room.player.y / room.def.d) * ch;
    dot(px, py, (big ? 8 : 4) + Math.sin(room.t * 5) * (big ? 1.5 : .8), '#ff4d4d');
  }

  return { at: (col, row) => ({
    overlay(ctx, room) {
      ctx.save(); ctx.textAlign = 'center';
      if (open) { ctx.fillStyle = 'rgba(0,0,10,.5)'; ctx.fillRect(0, 0, W, H); }
      draw(ctx, room, col, row, open);
      ctx.restore();
    },
    onClick(room, x, y) {
      if (!open && !inBox(box(SMALL.x, SMALL.y, SMALL.cw, SMALL.ch), x, y, room.game.slop)) return false;
      open = !open; room.game.sound.play('select');
      return true;
    },
    onKey(room, key) {
      if (key === 'm' || key === 'M') open = !open;
      else if (key === 'Escape' && open) open = false;
      else return false;
      return true;
    },
  }) };
}
