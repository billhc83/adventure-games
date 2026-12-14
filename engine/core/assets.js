// Loads pre-rendered sprites (PNG + meta.json written by tools/pipeline/render_sprites.py).
export const loadImg = src => new Promise((res, rej) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => rej(new Error('failed to load ' + src));
  i.src = src;
});

// Sprite pictures are downloaded as lossless WebP (tools/pipeline/webp.py); one with no WebP copy yet loads as PNG.
const loadPacked = png => loadImg(png.replace(/\.png$/, '.webp')).catch(() => loadImg(png));

// Art is looked up folder by folder, so a sequel can fall back to its series' shared art.
async function findSprite(name, roots) {
  for (const root of roots) {
    const base = `${root}sprites/${name}/`, res = await fetch(base + 'meta.json');
    if (res.ok) return { base, meta: await res.json() };
  }
  throw new Error(`no sprite "${name}" in ${roots.join(', ')}`);
}

export async function loadSprite(name, roots) {
  const { base, meta } = await findSprite(name, roots);
  const dirs = await Promise.all(Array.from({ length: meta.dirs }, async (_, d) => {
    const img = await loadPacked(`${base}${name}_${d}.png`);
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    const px = cx.getImageData(0, 0, c.width, c.height).data;
    const alpha = new Uint8Array(c.width * c.height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4 + 3];
    return { img, alpha };
  }));
  return { name, meta, dirs };
}

// Animated character from tools/pipeline/render_anim.py: one sheet per clip (walk, idle...),
// rows = directions, columns = frames. meta.clips says how many frames and how fast.
export async function loadSheet(name, roots) {
  const { base, meta } = await findSprite(name, roots);
  const imgs = {};
  await Promise.all(Object.entries(meta.clips).map(async ([clip, c]) => { imgs[clip] = await loadPacked(base + c.sheet); }));
  return { name, meta, imgs };
}

// A layered talking figure: meta.images names its pictures, the rest of meta says how to put them together.
export async function loadPuppet(name, roots) {
  const { base, meta } = await findSprite(name, roots);
  const imgs = {};
  await Promise.all(Object.entries(meta.images).map(async ([key, file]) => { imgs[key] = await loadImg(base + file); }));
  return { name, meta, imgs };
}
