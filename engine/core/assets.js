// Loads pre-rendered sprites (PNG + meta.json written by tools/pipeline/render_sprites.py).
export const loadImg = src => new Promise((res, rej) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => rej(new Error('failed to load ' + src));
  i.src = src;
});

// Sprite pictures are downloaded as lossless WebP (tools/pipeline/webp.py); one with no WebP copy yet loads as PNG.
const loadPacked = png => loadImg(png.replace(/\.png$/, '.webp')).catch(() => loadImg(png));

// The names of the sprites a folder holds (sprites.json, written by tools/pipeline/webp.py), or null if it has no list.
const lists = new Map();
function listOf(root) {
  if (!lists.has(root)) lists.set(root, fetch(root + 'sprites.json').then(r => r.ok ? r.json() : null));
  return lists.get(root);
}

// Art is looked up folder by folder, so a sequel can fall back to its series' shared art.
async function findSprite(name, roots) {
  const has = await Promise.all(roots.map(async root => (await listOf(root))?.includes(name) ?? true));
  // the folders that list it (or have no list) first; the rest after, in case a list is out of date
  for (const root of [...roots.filter((r, i) => has[i]), ...roots.filter((r, i) => !has[i])]) {
    const base = `${root}sprites/${name}/`, res = await fetch(base + 'meta.json');
    if (res.ok) return { base, meta: await res.json() };
  }
  throw new Error(`no sprite "${name}" in ${roots.join(', ')}`);
}

// How solid each pixel is, for telling what was clicked.
function alphaOf(img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0);
  const px = cx.getImageData(0, 0, c.width, c.height).data;
  const alpha = new Uint8Array(c.width * c.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4 + 3];
  return alpha;
}

export async function loadSprite(name, roots) {
  const { base, meta } = await findSprite(name, roots);
  const dirs = await Promise.all(Array.from({ length: meta.dirs }, async (_, d) => {
    const img = await loadPacked(`${base}${name}_${d}.png`);
    return { img, alpha: alphaOf(img) };
  }));
  return { name, meta, dirs };
}

// Animated character from tools/pipeline/render_anim.py: one sheet per clip (walk, idle...),
// rows = directions, columns = frames. meta.clips says how many frames and how fast.
export async function loadSheet(name, roots) {
  const { base, meta } = await findSprite(name, roots);
  const imgs = {};
  if (meta.rows) {
    const rows = {};
    await Promise.all(Object.keys(meta.clips).flatMap(clip => Array.from({ length: meta.dirs }, async (_, d) => { rows[`${clip}:${d}`] = await loadImg(`${base}${clip}_${d}.webp`); })));
    return { name, meta, imgs, row: (clip, d) => rows[`${clip}:${d}`] };
  }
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

// For art.js: a sprite or sheet with its details only and blank pictures. `files` says what to download and where each
// unpacked picture goes; `blank` is a copy that stays blank, for finding out what a room uses.
export async function describe(name, roots, kind, blank) {
  const { base, meta } = await findSprite(name, roots), empty = new Uint8Array(0);
  const url = async file => {
    const webp = base + file.replace(/\.png$/, '.webp');
    return (await fetch(webp, { method: 'HEAD' })).ok ? webp : base + file;
  };
  if (kind === 'sheet' && meta.rows) {
    // Split into a file per direction: each is a part of its own, unpacked only when row() asks for it (art.js).
    const parts = {};
    for (const clip of Object.keys(meta.clips)) for (let d = 0; d < meta.dirs; d++) {
      const part = { img: null };
      part.files = [{ url: `${base}${clip}_${d}.webp`, put: img => { part.img = img; }, drop: () => { part.img = null; } }];
      parts[`${name}:${clip}:${d}`] = part;
    }
    return { name, meta, imgs: {}, files: [], parts, blank: { name, meta, imgs: {} } };
  }
  if (kind === 'sheet') {
    const clips = Object.entries(meta.clips), none = () => Object.fromEntries(clips.map(([c]) => [c, blank]));
    const asset = { name, meta, imgs: none(), blank: { name, meta, imgs: none() } };
    asset.files = await Promise.all(clips.map(async ([clip, c]) => ({ url: await url(c.sheet),
      put: img => { asset.imgs[clip] = img; }, drop: () => { asset.imgs[clip] = blank; } })));
    return asset;
  }
  const none = () => Array.from({ length: meta.dirs }, () => ({ img: blank, alpha: empty }));
  const asset = { name, meta, dirs: none(), blank: { name, meta, dirs: none() } };
  asset.files = await Promise.all(asset.dirs.map(async (dir, d) => ({ url: await url(`${name}_${d}.png`),
    put: img => { dir.img = img; dir.alpha = alphaOf(img); delete dir.middle; },
    drop: () => { dir.img = blank; dir.alpha = empty; delete dir.middle; } })));
  return asset;
}
