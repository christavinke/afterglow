/**
 * AFTERGLOW — result.js
 * "developing your strip." (lace frame + photos fading in) and the result screen
 * with save / share / take again / close.
 * The image on screen IS the file that gets downloaded (same canvas).
 */
import * as store from './state.js';
import * as urls from './media-urls.js';
import { renderStrip, canvasToBlob, downloadBlob, stampName, canShareFiles, shareBlob } from './canvas.js';
import { laceSVG } from './lace.js';
import { toast } from './ui.js';

const $ = (id) => document.getElementById(id);
const el = {
  stage: $('strip-stage'), wrap: $('strip-wrap'), lace: $('lace'), img: $('strip-img'), covers: $('dev-covers'),
  developing: $('developing'), actions: $('actions'), save: $('save-btn'), share: $('share-btn'),
};

let current = null;            // { tpl, canvas, png }
let timers = [];
let fmt = 'png';
let busy = false;
let compositor = null;        // set by the sticker editor: (baseCanvas) => decorated canvas, or null when nothing was added

/** The sticker editor registers itself here so downloads include its decorations. */
export function setCompositor(fn) { compositor = fn; }
async function outputCanvas() { const c = compositor && compositor(current.canvas); return c || current.canvas; }

const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

/** Size the strip for the current screen. */
function layout() {
  if (!current) return;
  const { tpl } = current;
  const portrait = matchMedia('(orientation: portrait)').matches;
  const vw = innerWidth, vh = innerHeight;
  const ratio = tpl.width / tpl.height;
  let availH, availW;
  if (portrait) {
    const panel = document.getElementById('deco-panel');
    availH = vh - 56 - 16 - ((panel && !panel.hidden ? panel.offsetHeight : el.actions.offsetHeight) || 170) - 14;
    availW = vw - 32;
  } else {
    availH = vh - (vh < 520 ? 36 : 80);
    availW = vw - 64 - (document.body.classList.contains('is-decorating') ? 340 : 220) - 56;
  }
  let sh = Math.max(120, Math.min(availH, availW / ratio));
  let sw = sh * ratio;
  sw = Math.round(sw); sh = Math.round(sh);

  const useLace = tpl.lace !== false;
  const pad = useLace ? Math.round(sw * 0.536) : 0;
  const k = useLace ? Math.min(1, (vh - 150) / (sh + 2 * pad), (vw - 24) / (sw + 2 * pad)) : 1;

  const s = el.stage.style;
  s.setProperty('--sw', sw + 'px'); s.setProperty('--sh', sh + 'px');
  s.setProperty('--lace-pad', pad + 'px'); s.setProperty('--lace-k', k.toFixed(4));
  el.lace.innerHTML = useLace ? laceSVG(sw + 2 * pad, sh + 2 * pad, pad) : '';
}

function buildCovers(tpl) {
  el.covers.innerHTML = '';
  const bw = (tpl.border && tpl.border.width) || 0;
  tpl.slots.forEach((s) => {
    const c = document.createElement('div');
    c.className = 'dev-cover';
    c.style.left = ((s.x - bw) / tpl.width * 100) + '%';
    c.style.top = ((s.y - bw) / tpl.height * 100) + '%';
    c.style.width = ((s.width + 2 * bw) / tpl.width * 100) + '%';
    c.style.height = ((s.height + 2 * bw) / tpl.height * 100) + '%';
    el.covers.appendChild(c);
  });
}

/** Render the strip and play the developing animation, then show the result screen. */
export async function present(tpl, photos, { alive = () => true } = {}) {
  const EXPORT_WIDTH = 1600;
  const scale = EXPORT_WIDTH / tpl.width;

  const { canvas, notice } = await renderStrip(tpl, photos, { scale });
  const png = await canvasToBlob(canvas, 'image/png');
  if (!alive()) return;
  if (notice) toast(notice, 6000);

  current = { tpl, canvas, png };
  el.img.src = urls.replace('strip', png);
  try { await el.img.decode(); } catch { /* image still displays when ready */ }
  if (!alive()) return;

  buildCovers(tpl);
  el.stage.hidden = false;
  el.developing.classList.remove('is-done');
  el.share.hidden = !canShareFiles();
  layout();
  store.set('screen', 'developing');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = reduce ? 100 : 1000, gap = reduce ? 50 : 650;
  [...el.covers.children].forEach((c, i) => later(() => c.classList.add('is-done'), start + i * gap));
  const end = start + (tpl.photoCount - 1) * gap + (reduce ? 200 : 1800);
  later(() => el.developing.classList.add('is-done'), end - 500);
  later(() => { if (alive()) store.set('screen', 'result'); }, end);
}

/** Skip the wait (tap the developing strip). */
export function skipDevelop() {
  if (store.get('screen') !== 'developing') return;
  clearTimers();
  [...el.covers.children].forEach((c) => c.classList.add('is-done'));
  store.set('screen', 'result');
}

export function reset() {
  clearTimers();
  el.stage.hidden = true;
  el.covers.innerHTML = ''; el.lace.innerHTML = '';
  el.img.removeAttribute('src');
  urls.release('strip');
  current = null; busy = false;
}

export async function save() {
  if (!current || busy) return;
  busy = true;
  try {
    const out = await outputCanvas();
    const blob = out === current.canvas ? (fmt === 'png' ? current.png : await canvasToBlob(current.canvas, 'image/jpeg', 0.92))
      : await canvasToBlob(out, fmt === 'png' ? 'image/png' : 'image/jpeg', 0.92);
    downloadBlob(blob, stampName(fmt));
    toast(`saved as ${fmt}`, 2500);
  } catch (e) { toast('Could not save the image: ' + e.message); }
  finally { busy = false; }
}

export async function share() {
  if (!current) return;
  try {
    const out = await outputCanvas();
    await shareBlob(out === current.canvas ? current.png : await canvasToBlob(out, 'image/png'), stampName('png'));
  }
  catch (e) { if (e && e.name !== 'AbortError') toast('Sharing is not available here. Use save instead.'); }
}

export function init({ onAgain, onClose }) {
  document.querySelectorAll('.fmt__btn').forEach((b) => b.addEventListener('click', () => {
    fmt = b.dataset.fmt;
    document.querySelectorAll('.fmt__btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  el.save.addEventListener('click', save);
  el.share.addEventListener('click', share);
  $('again-btn').addEventListener('click', onAgain);
  $('close-btn').addEventListener('click', onClose);
  el.wrap.addEventListener('click', skipDevelop);
  window.addEventListener('resize', () => { if (!el.stage.hidden) layout(); });
  window.addEventListener('orientationchange', () => setTimeout(() => { if (!el.stage.hidden) layout(); }, 200));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && store.get('screen') === 'result') onClose(); });
}

/** Test hook: the file that would be downloaded. */
export function _current() { return current; }
