/**
 * AFTERGLOW — sticker-store.js
 * Personal stickers, kept on THIS device only (IndexedDB). Never uploaded anywhere.
 * If IndexedDB is unavailable (some private modes) stickers still work until the page closes.
 *
 * Record: { id, name, blob (≤1024px), thumb (≤160px), w, h, created }
 */
const DB = 'afterglow-stickers', STORE = 'stickers';
export const LIMITS = { maxBytes: 8 * 1024 * 1024, maxSide: 8000, minSide: 16, keepSide: 1024, thumbSide: 160, maxCount: 60 };
const TYPES = ['image/png', 'image/webp', 'image/jpeg', 'image/svg+xml'];

let dbp = null, memory = [], persistent = true;
export function isPersistent() { return persistent; }

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('no indexedDB'));
    const rq = indexedDB.open(DB, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: 'id' });
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error);
    rq.onblocked = () => reject(new Error('blocked'));
  }).catch((e) => { persistent = false; dbp = null; throw e; });
  return dbp;
}
const tx = (db, mode, fn) => new Promise((res, rej) => { const t = db.transaction(STORE, mode); const r = fn(t.objectStore(STORE)); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });

export async function list() {
  try { const db = await open(); const all = await tx(db, 'readonly', (s) => s.getAll()); return (all || []).sort((a, b) => a.created - b.created); }
  catch { persistent = false; return [...memory]; }
}
async function put(rec) {
  try { const db = await open(); await tx(db, 'readwrite', (s) => s.put(rec)); }
  catch { persistent = false; memory.push(rec); }
}
export async function remove(id) {
  memory = memory.filter((r) => r.id !== id);
  try { const db = await open(); await tx(db, 'readwrite', (s) => s.delete(id)); } catch { /* memory only */ }
}

/* ---------- validation + normalising ---------- */
function toBlob(canvas, type, q) { return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not process that image.'))), type, q)); }
function scaled(src, w, h, max) {
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
}
async function decode(file) {
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
  if (!isSvg) {
    try { const bmp = await createImageBitmap(file); return { src: bmp, w: bmp.width, h: bmp.height, close: () => bmp.close && bmp.close() }; }
    catch { throw new Error('That image could not be read. Try a PNG, WebP or JPG.'); }
  }
  // SVG is only ever shown through an <img>: scripts and external files never run there.
  // We then rasterise it to a PNG, so no SVG markup is stored or rendered afterwards.
  const text = await file.text();
  if (/<script|<foreignObject|\son[a-z]+\s*=|javascript:/i.test(text)) throw new Error('That SVG contains active content and was rejected.');
  const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw new Error('That SVG could not be read.'); });
    const w = img.naturalWidth || 512, h = img.naturalHeight || 512;
    return { src: img, w, h, close() {} };
  } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
}

/** Validate, shrink and save a user's image. Resolves the new record or throws a readable error. */
export async function addFile(file) {
  const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [])[1] || '';
  const okType = TYPES.includes(file.type) || /^(png|webp|jpe?g|svg)$/i.test(ext);
  if (!okType) throw new Error('Please choose a PNG, WebP, JPG or SVG image.');
  if (file.size > LIMITS.maxBytes) throw new Error(`That file is over ${LIMITS.maxBytes / 1048576} MB.`);
  if ((await list()).length >= LIMITS.maxCount) throw new Error(`You already have ${LIMITS.maxCount} personal stickers. Delete one first.`);
  const d = await decode(file);
  try {
    if (d.w < LIMITS.minSide || d.h < LIMITS.minSide) throw new Error('That image is too small to use as a sticker.');
    if (d.w > LIMITS.maxSide || d.h > LIMITS.maxSide) throw new Error(`That image is larger than ${LIMITS.maxSide}px on a side.`);
    const jpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
    const main = scaled(d.src, d.w, d.h, LIMITS.keepSide), thumb = scaled(d.src, d.w, d.h, LIMITS.thumbSide);
    const rec = {
      id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 24) || 'sticker',
      blob: await toBlob(main, jpeg ? 'image/jpeg' : 'image/png', 0.9),
      thumb: await toBlob(thumb, 'image/png'),
      w: main.width, h: main.height, created: Date.now(),
    };
    await put(rec);
    return rec;
  } finally { d.close(); }
}
