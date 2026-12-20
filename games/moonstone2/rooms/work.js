// The Fountain Court's work in hand (docs/build/larkhollow-trail.md, Part C): the stone owl on the fountain, not yet finished,
// and the scaffold beside it, sagging. Bracing it with the stick lets Mr. Keel finish the owl; the stick comes back.
import { makeBox, stamp } from '../../../engine/core/props.js';
import { toScreen } from '../../../engine/core/proj.js';

export const FOUNTAIN = { x: 12.4, y: 4.8 }, SCAFFOLD = { x: 10.1, y: 4.8 };
const TOP = 1.72;                                       // the height of the fountain's head, where the owl sits

// The owl, seen from the fountain's overlay: a rough block with chisel marks, or the finished bird (the first story's owl, in stone).
// placeholder: art to come
function owl(ctx, sprites, room) {
  const a = toScreen(FOUNTAIN.x, FOUNTAIN.y, TOP);
  if (room.game.flags.owl_done) {
    ctx.save(); ctx.filter = 'grayscale(1) brightness(.85)';
    stamp(ctx, sprites.owl, a.x, a.y - 26, { scale: .5 });
    ctx.restore();
    return;
  }
  ctx.fillStyle = '#8c8e94'; ctx.beginPath(); ctx.moveTo(a.x - 17, a.y); ctx.lineTo(a.x - 14, a.y - 30); ctx.lineTo(a.x - 6, a.y - 46); ctx.lineTo(a.x + 8, a.y - 44); ctx.lineTo(a.x + 15, a.y - 28); ctx.lineTo(a.x + 18, a.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,50,.55)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(a.x - 10 + i * 3, a.y - 8 - (i % 3) * 7); ctx.lineTo(a.x - 6 + i * 3, a.y - 14 - (i % 3) * 7); ctx.stroke(); }     // feathers started
}

// What finishing does: the owl is done, the scaffold goes, the stick comes back.
export function finishOwl(room) {
  const f = room.game.flags, inv = room.game.mod.inventory;
  f.owl_done = true; f.keel_met = true;
  inv.add('stick');
  const s = room.props.find(p => p.id === 'scaffold');
  if (s && !s.gone) { s.gone = true; s.solid = false; s.interactive = false; room.regrid(); }
}

// The fountain (with its owl), placed with the court's own `put`, and the scaffold, which is returned.
export function scaffoldAndOwl(sprites, { put }) {
  put('fountain', FOUNTAIN.x, FOUNTAIN.y, 1.7, 1.2, 1.75, 'Fountain', {
    use: { x: FOUNTAIN.x, y: FOUNTAIN.y + 1.5 },
    overlay: (ctx, p, f, room) => owl(ctx, sprites, room),
  });
  const box = makeBox({ id: 'scaffold', name: 'Scaffold', ...SCAFFOLD, w: 1.5, d: 1.1, h: 2.2, color: '#8a6a3a', use: { x: SCAFFOLD.x, y: SCAFFOLD.y + 1.4 },
    onUse: () => {},                                                  // looked at; the stick is what it takes
    // the stick under the sagging plank: the scene follows as the swing lands
    onItem: (room, h) => {
      const f = room.game.flags, inv = room.game.mod.inventory;
      if (h.type !== 'inventory' || h.id !== 'stick' || f.scaffold_braced) return false;
      f.scaffold_braced = true;
      inv.remove('stick');
      room.speakAll('scaffold.braced', 'tobin.braced', 'keel.owl', 'juniper.safe', 'keel.gale', r => {
        r.game.fade(1.4);
        finishOwl(r);
        r.speak('owl.done');
      });
      return true;
    } });
  // a frame of posts and a plank deck, the deck sagging in the middle until it is braced
  // placeholder: art to come
  box.draw = (ctx, room) => {
    if (box.gone) return;
    const braced = room.game.flags.scaffold_braced, x0 = SCAFFOLD.x - .7, x1 = SCAFFOLD.x + .7, y0 = SCAFFOLD.y - .5, y1 = SCAFFOLD.y + .5;
    const P = (x, y, z) => toScreen(x, y, z);
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 6;
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { const a = P(x, y, 0), b = P(x, y, 2.1); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    const sag = braced ? 0 : .35, deck = 1.5;
    ctx.strokeStyle = '#a88347'; ctx.lineWidth = 9;
    for (let i = 0; i < 4; i++) {
      const y = y0 + (y1 - y0) * i / 3, l = P(x0, y, deck), m = P(SCAFFOLD.x, y, deck - sag), r = P(x1, y, deck - sag * .25);
      ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.quadraticCurveTo(m.x, m.y + sag * 60, r.x, r.y); ctx.stroke();
    }
    if (braced) { ctx.strokeStyle = '#b5793f'; ctx.lineWidth = 7; const a = P(SCAFFOLD.x, y1, 0), b = P(SCAFFOLD.x, y1, deck - .05); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }     // the stick, set under it
    else { ctx.strokeStyle = 'rgba(30,15,5,.8)'; ctx.lineWidth = 2; const c = P(SCAFFOLD.x, y1, deck - sag); ctx.beginPath(); ctx.moveTo(c.x - 8, c.y - 2); ctx.lineTo(c.x, c.y + 6); ctx.lineTo(c.x + 7, c.y - 1); ctx.stroke(); }    // a crack
    ctx.restore();
  };
  box.update = (dt, room) => { if (room.game.flags.owl_done && !box.gone) { box.gone = true; box.solid = false; box.interactive = false; room.regrid(); } };
  return [box];
}
