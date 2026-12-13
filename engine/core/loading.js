// The screen shown while a game's art and sound arrive: the game's loading picture (if it has one), title and a bar.
import { W, H } from './proj.js';
import { roundRect } from './util.js';
import { loadImg } from './assets.js';

const BW = 420, BH = 14;

// Returns track(name, promise): hand it each thing being loaded and the bar fills as they finish.
// When the last one is in, the console says how long it all took, to show where a slow start goes.
export async function loadingScreen(ctx, { title, image = null }) {
  let picture = null, total = 0, done = 0;
  const begun = performance.now(), secs = ms => (ms / 1000).toFixed(1) + 's';
  function draw() {
    ctx.fillStyle = '#07060d'; ctx.fillRect(0, 0, W, H);
    if (picture) ctx.drawImage(picture, 0, 0, W, H);
    const g = ctx.createLinearGradient(0, H - 220, 0, H); g.addColorStop(0, 'rgba(8,4,20,0)'); g.addColorStop(.5, 'rgba(8,4,20,.82)'); g.addColorStop(1, 'rgba(8,4,20,.95)');
    ctx.fillStyle = g; ctx.fillRect(0, H - 220, W, 220);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f6ead0'; ctx.font = 'italic 36px Georgia, serif'; ctx.fillText(title, W / 2, H - 100);
    const x = (W - BW) / 2, y = H - 68, part = total ? done / total : 0;
    ctx.fillStyle = 'rgba(20,12,36,.9)'; roundRect(ctx, x, y, BW, BH, BH / 2); ctx.fill();
    if (part) { ctx.fillStyle = '#e8c66a'; roundRect(ctx, x, y, Math.max(BH, BW * part), BH, BH / 2); ctx.fill(); }
    ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 1.5; roundRect(ctx, x, y, BW, BH, BH / 2); ctx.stroke();
    ctx.textAlign = 'left';
  }
  draw();                                               // something on screen at once, before the picture arrives
  if (image) { picture = await loadImg(image).catch(() => null); draw(); }
  return (name, promise) => {
    total++;
    return promise.then(value => {
      done++; draw();
      if (done === total) console.info(`Loaded: game code ${secs(begun)} after the page opened, then ${secs(performance.now() - begun)} for ${total} assets (last: ${name})`);
      return value;
    });
  };
}
