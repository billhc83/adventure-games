// The scroll from behind the arch (docs/scroll.md): a page in which four elders wrote what they believed, each in the script of
// their own home. Only the four headings are in a hand Juniper can read; the rest is drawn as unreadable marks.
// placeholder: art to come (the real wording is a later lore pass)
const HEADINGS = ['The sea: caught in a net', 'The mountain: an egg in the high rocks', 'The deep: dug out of the ground', 'The Heartwood: a tree that glows'];

// Drawn on the sheet by the paper close-up, 760 wide, with 390 to spare above its caption.
export function drawScroll(ctx, width) {
  ctx.save();
  ctx.fillStyle = '#4a3320'; ctx.textAlign = 'left';
  HEADINGS.forEach((text, i) => {
    const y = 52 + i * 84;
    ctx.font = 'bold 24px Georgia, serif'; ctx.fillText(text, 60, y);
    ctx.strokeStyle = 'rgba(74,51,32,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';        // the elder's own lines: marks, not words
    for (let row = 0; row < 2; row++) {
      ctx.beginPath(); ctx.moveTo(60, y + 22 + row * 20);
      for (let x = 60; x < width - 70; x += 14) ctx.lineTo(x + 7, y + 22 + row * 20 + ((x * 7 + i * 5 + row * 3) % 11 - 5) * .9);
      ctx.stroke();
    }
  });
  ctx.restore();
}
