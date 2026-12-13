// Phones: whether this is a touch screen, and hiding the browser's bars.
// iPhone Safari cannot do that from a page; there the game is added to the home screen instead.
const root = document.documentElement;
export const touch = matchMedia('(pointer: coarse)').matches;
const installed = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
// True while the game is drawn turned on its side (see index.html), so a tap has to be turned back.
const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
export const turned = () => upright.matches;
export const canFill = !installed && !!(root.requestFullscreen || root.webkitRequestFullscreen);
export const filled = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

// Only works from a tap (on a touch screen, when the finger lifts).
export async function fill() {
  if (filled()) return;
  try {
    await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen());
    await screen.orientation?.lock?.('landscape');
  } catch { /* refused: the game carries on in the page */ }
}
export function unfill() {
  if (filled()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
}
