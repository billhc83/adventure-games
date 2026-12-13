// The map of the grounds, copied from the overgrown globe. A button on the bar opens it; nothing more.
import { W, H } from '../../engine/core/proj.js';
import { roundRect } from '../../engine/core/util.js';
import { bakePaper, bakeWoodPanel } from '../../engine/core/textures.js';
import { CloseUp } from '../../engine/core/closeup.js';

function drawMapIcon(ctx) {
  ctx.fillStyle = '#e8d9b0'; ctx.strokeStyle = '#6a4c2c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-20, -14); ctx.lineTo(-7, -19); ctx.lineTo(7, -14); ctx.lineTo(20, -19);
  ctx.lineTo(20, 14); ctx.lineTo(7, 19); ctx.lineTo(-7, 14); ctx.lineTo(-20, 19); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -19); ctx.lineTo(-7, 14); ctx.moveTo(7, -14); ctx.lineTo(7, 19); ctx.stroke();
}

export default function map() {
  return {
    id: 'map', version: 1,
    state: () => ({ owned: false, seen: false }),
    get data() { return this.game.state.modules.map; },
    give() { this.data.owned = true; },
    get owned() { return this.data.owned; },
    hud() {
      const { owned, seen } = this.data;
      return { slots: [{
        filled: owned, name: 'Map', icon: owned ? drawMapIcon : null,
        glow: t => owned && !seen ? .5 + .5 * Math.sin(t * 6) : 0,
        open: from => this.game.push(new MapScene(), from),
      }] };
    },
  };
}

// Places at screen positions, and the ways between them as they are on the room sheets.
const PLACES = {
  bedroom: ["Juniper's room", 270, 190], hall: ['Hallway', 450, 190], library: ['Library', 450, 330], clock: ['Clock Tower', 450, 470],
  court: ['Fountain Court', 670, 190], garden: ['Garden', 900, 320], greenhouse: ['Greenhouse', 1030, 430],
  kitchen: ['Kitchen', 650, 370], boiler: ['Boiler Room', 650, 500], archive: ['Archive', 920, 190],
  well: ['Cellar Well', 880, 510], study: ["Headmistress's Study", 740, 90],
};
const PATHS = [['bedroom', 'hall'], ['hall', 'library'], ['library', 'clock'], ['hall', 'court'], ['court', 'garden'],
  ['garden', 'greenhouse'], ['garden', 'well'], ['court', 'kitchen'], ['kitchen', 'boiler'], ['court', 'archive'], ['court', 'study']];

class MapScene extends CloseUp {
  constructor() { super({ backLabel: 'Fold away', backInset: 20 }); }
  onEnter() {
    this.wood = bakeWoodPanel(W, H); this.paper = bakePaper(980, 580);
    this.game.mod.map.data.seen = true;
    this.game.sound.play('paper');
  }
  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(160, 94, 980, 580);
    ctx.drawImage(this.paper, 150, 84);
    ctx.textAlign = 'center'; ctx.fillStyle = '#4a3320';
    ctx.font = 'italic 34px Georgia, serif'; ctx.fillText('Larkhollow Academy', W / 2, 132);
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.setLineDash([9, 8]);
    for (const [a, b] of PATHS) { ctx.beginPath(); ctx.moveTo(PLACES[a][1], PLACES[a][2]); ctx.lineTo(PLACES[b][1], PLACES[b][2]); ctx.stroke(); }
    ctx.setLineDash([]); ctx.font = '19px Georgia, serif';
    for (const [name, x, y] of Object.values(PLACES)) {
      const w = ctx.measureText(name).width + 28;
      ctx.fillStyle = '#efe0b6'; roundRect(ctx, x - w / 2, y - 22, w, 44, 10); ctx.fill();
      ctx.strokeStyle = '#6a4c2c'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#3a2614'; ctx.fillText(name, x, y + 6);
    }
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
