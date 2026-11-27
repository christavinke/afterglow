/**
 * AFTERGLOW — sticker-editor.js
 * Sticker & emoji editor on the result screen.
 *
 * - Decorations live in a list in STRIP PIXELS (the template's own coordinates).
 * - A canvas laid over the strip draws them with sticker-render.js; the download/share
 *   buttons in result.js call our compositor, which draws the SAME list onto a copy of the
 *   full-size strip canvas. So preview and file always match.
 * - Selection frame + handles are plain DOM on top (not part of the picture).
 */
import * as store from './state.js';
import * as urls from './media-urls.js';
import * as result from './result.js';
import * as db from './sticker-store.js';
import { STICKERS, STICKER_FOLDER } from './stickers.js';
import { drawAll, sizeOf, hitTest, composite } from './sticker-render.js';
import { toast } from './ui.js';

const $ = (id) => document.getElementById(id);
const MAX_ITEMS = 60;
const EMOJI = ('😀 😂 🥹 😍 🥰 😎 🤩 🥳 😭 😅 😇 🤪 😴 🤔 🫶 👍 👏 🙌 🤝 💪 ✌️ 🤞 🫰 👀 💖 💕 💘 💝 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 ✨ ⭐ 🌟 💫 🔥 🌈 ☀️ 🌙 ☁️ ❄️ 🌸 🌼 🌻 🌹 🍀 🍒 🍓 🍑 🍉 🍕 🍔 🍟 🍦 🍩 🍪 🎂 🧋 ☕ 🍷 🎉 🎊 🎈 🎁 🎀 🎵 🎶 🎤 🎧 🎸 💿 📀 📸 📷 🎞️ 🎬 💌 🕶️ 👑 💎 🦋 🐻 🐰 🐱 🐶 🦄 🐣 🌴 🌊 🚀 ✈️ 🏖️ 🪩 🧸 ⚡ 💋 🩷 ♡ ✦ ★ ☆ ♪ ☺ ✿ ❀').split(' ');

let panel, layer, canvas, ctx, box, tpl = null;
let items = [], selected = null, editing = false, seq = 0;
let drag = null;
let userStickers = [];           // records from IndexedDB
const thumbKeys = new Set();
const builtinOk = new Map();     // file -> true/false once loaded

/* ---------- geometry helpers ---------- */
const rect = () => layer.getBoundingClientRect();
function toStrip(e) { const r = rect(); return { x: (e.clientX - r.left) / r.width * tpl.width, y: (e.clientY - r.top) / r.height * tpl.height }; }
const byId = (id) => items.find((i) => i.id === id);

/* ---------- drawing ---------- */
function redraw() {
  if (!tpl) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(layer.clientWidth * dpr)), h = Math.max(1, Math.round(layer.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
  ctx.setTransform(w / tpl.width, 0, 0, h / tpl.height, 0, 0);
  drawAll(ctx, items);
  placeBox();
  syncTools();
}
function placeBox() {
  const it = editing && selected && byId(selected);
  box.hidden = !it;
  if (!it) return;
  const { w, h } = sizeOf(it);
  const st = box.style;
  st.left = (it.x / tpl.width * 100) + '%'; st.top = (it.y / tpl.height * 100) + '%';
  st.width = (w / tpl.width * 100) + '%'; st.height = (h / tpl.height * 100) + '%';
  st.transform = `translate(-50%,-50%) rotate(${it.r}rad)`;
}
function syncTools() {
  const has = !!(editing && selected && byId(selected));
  panel.querySelectorAll('[data-act]').forEach((b) => { b.disabled = !has; });
  if (has) {
    const i = items.findIndex((x) => x.id === selected);
    panel.querySelector('[data-act=forward]').disabled = i === items.length - 1;
    panel.querySelector('[data-act=back]').disabled = i === 0;
  }
  $('deco-hint').textContent = items.length ? (has ? 'drag to move · corner handle rotates and resizes' : 'tap a decoration to select it') : 'pick a sticker or emoji to place it on the strip';
}

/* ---------- editing operations ---------- */
function select(id) { selected = id; redraw(); }
function add(it) {
  if (items.length >= MAX_ITEMS) { toast(`That is a lot already (${MAX_ITEMS} max). Delete one first.`); return; }
  const jitter = () => (Math.random() - 0.5) * tpl.width * 0.12;
  Object.assign(it, { id: ++seq, x: tpl.width / 2 + jitter(), y: tpl.height / 2 + jitter() * 3, r: (Math.random() - 0.5) * 0.3 });
  items.push(it); selected = it.id; redraw();
}
function act(name) {
  const i = items.findIndex((x) => x.id === selected); if (i < 0) return;
  const it = items[i];
  if (name === 'delete') { items.splice(i, 1); selected = null; }
  else if (name === 'duplicate') {
    if (items.length >= MAX_ITEMS) return toast(`${MAX_ITEMS} max.`);
    const c = { ...it, id: ++seq, x: it.x + tpl.width * 0.05, y: it.y + tpl.width * 0.05 }; items.push(c); selected = c.id;
  } else if (name === 'forward' && i < items.length - 1) { [items[i], items[i + 1]] = [items[i + 1], items[i]]; }
  else if (name === 'back' && i > 0) { [items[i], items[i - 1]] = [items[i - 1], items[i]]; }
  redraw();
}
function addEmoji(text) {
  text = (text || '').trim().slice(0, 40);
  if (!text) return false;
  add({ type: 'emoji', text, s: tpl.width * 0.4 });
  return true;
}
async function loadImg(src) {
  const img = new Image(); img.src = src;
  await img.decode(); if (!img.naturalWidth) throw new Error('empty');
  return img;
}
async function addImage(src, name) {
  try {
    const img = await loadImg(src);
    add({ type: 'img', img, ar: img.naturalHeight / img.naturalWidth, s: tpl.width * 0.7, name });
  } catch { toast(`"${name}" could not be loaded.`); }
}

/* ---------- pointer interaction ---------- */
function onDown(e) {
  if (!editing || e.button > 0) return;
  const p = toStrip(e);
  const h = e.target.closest && e.target.closest('[data-h]');
  const it = selected && byId(selected);
  layer.setPointerCapture(e.pointerId);
  if (h && it) {
    if (h.dataset.h === 'delete') { drag = null; act('delete'); return; }
    const dx = p.x - it.x, dy = p.y - it.y;
    drag = { mode: 'scale', id: it.id, d0: Math.hypot(dx, dy) || 1, a0: Math.atan2(dy, dx), s0: it.s, r0: it.r };
    e.preventDefault(); return;
  }
  let hit = null;
  for (let i = items.length - 1; i >= 0; i--) if (hitTest(items[i], p.x, p.y, tpl.width * 0.012)) { hit = items[i]; break; }
  if (hit) { select(hit.id); drag = { mode: 'move', id: hit.id, ox: p.x - hit.x, oy: p.y - hit.y }; }
  else { drag = null; select(null); }
  e.preventDefault();
}
function onMove(e) {
  if (!drag) return;
  const it = byId(drag.id); if (!it) return;
  const p = toStrip(e);
  if (drag.mode === 'move') {
    it.x = Math.min(tpl.width, Math.max(0, p.x - drag.ox)); it.y = Math.min(tpl.height, Math.max(0, p.y - drag.oy));
  } else {
    const dx = p.x - it.x, dy = p.y - it.y;
    it.s = Math.min(tpl.width * 1.6, Math.max(tpl.width * 0.05, drag.s0 * (Math.hypot(dx, dy) / drag.d0)));
    it.r = drag.r0 + (Math.atan2(dy, dx) - drag.a0);
  }
  redraw(); e.preventDefault();
}
function onUp(e) { drag = null; try { layer.releasePointerCapture(e.pointerId); } catch { /* not captured */ } }

/* ---------- library UI ---------- */
function stickerButton({ label, thumbUrl, onClick, onDelete, mine, missing }) {
  const wrap = document.createElement('div'); wrap.className = 'stk' + (mine ? ' is-mine' : '') + (missing ? ' is-missing' : '');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'stk__btn'; b.setAttribute('aria-label', `add ${label}`); b.disabled = !!missing;
  const img = document.createElement('img'); img.alt = ''; img.draggable = false; img.loading = 'lazy'; img.src = thumbUrl;
  img.addEventListener('error', () => { wrap.classList.add('is-missing'); b.disabled = true; });
  const cap = document.createElement('span'); cap.className = 'stk__name'; cap.textContent = label;
  b.append(img, cap); b.addEventListener('click', onClick); wrap.appendChild(b);
  if (mine) {
    const tag = document.createElement('span'); tag.className = 'stk__tag'; tag.textContent = 'mine'; wrap.appendChild(tag);
    const x = document.createElement('button'); x.type = 'button'; x.className = 'stk__del'; x.textContent = '×'; x.setAttribute('aria-label', `delete ${label} from my stickers`);
    x.addEventListener('click', onDelete); wrap.appendChild(x);
  }
  return wrap;
}
function renderLibrary() {
  const grid = $('stk-grid'); grid.textContent = '';
  thumbKeys.forEach((k) => urls.release(k)); thumbKeys.clear();
  for (const s of STICKERS) {
    const name = s.name || s.file.replace(/\.[^.]+$/, '');
    grid.appendChild(stickerButton({ label: name, thumbUrl: STICKER_FOLDER + s.file, onClick: () => addImage(STICKER_FOLDER + s.file, name) }));
  }
  for (const r of userStickers) {
    const key = 'stk-thumb-' + r.id; thumbKeys.add(key);
    const turl = urls.replace(key, r.thumb);
    grid.appendChild(stickerButton({
      label: r.name, thumbUrl: turl, mine: true,
      onClick: async () => { const u = URL.createObjectURL(r.blob); try { await addImage(u, r.name); } finally { URL.revokeObjectURL(u); } },
      onDelete: async () => { await db.remove(r.id); userStickers = userStickers.filter((x) => x.id !== r.id); renderLibrary(); toast('removed from your stickers', 2000); },
    }));
  }
  $('stk-note').textContent = db.isPersistent() ? '' : 'Your browser is not saving personal stickers between visits.';
}
function renderEmojiGrid() {
  const g = $('emo-grid'); g.textContent = '';
  EMOJI.forEach((e) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'emo'; b.textContent = e; b.setAttribute('aria-label', 'add ' + e); b.addEventListener('click', () => addEmoji(e)); g.appendChild(b); });
}
function setTab(name) {
  document.querySelectorAll('.deco__tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
  $('deco-stickers').hidden = name !== 'stickers'; $('deco-emoji').hidden = name !== 'emoji';
}

/* ---------- open / close ---------- */
async function openEditor() {
  if (!result._current()) return;
  tpl = result._current().tpl;
  editing = true;
  document.body.classList.add('is-decorating');
  panel.hidden = false; panel.classList.remove('is-folded'); $('deco-fold').textContent = 'hide list'; layer.classList.add('is-editing');
  userStickers = await db.list();
  renderLibrary();
  relayout(); redraw();
  $('deco-done').focus({ preventScroll: true });
}
function closeEditor() {
  editing = false; selected = null; drag = null;
  document.body.classList.remove('is-decorating');
  panel.hidden = true; layer.classList.remove('is-editing');
  thumbKeys.forEach((k) => urls.release(k)); thumbKeys.clear();
  relayout(); redraw();
  $('deco-btn').focus({ preventScroll: true });
}
function relayout() { window.dispatchEvent(new Event('resize')); requestAnimationFrame(redraw); }
function resetAll() { items = []; selected = null; drag = null; if (editing) closeEditor(); if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); }

/* ---------- init ---------- */
export function init() {
  panel = $('deco-panel');
  const wrap = $('strip-wrap');
  layer = document.createElement('div'); layer.className = 'deco-layer'; layer.id = 'deco-layer';
  canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); ctx = canvas.getContext('2d');
  box = document.createElement('div'); box.className = 'deco-box'; box.hidden = true;
  box.innerHTML = '<button type="button" class="deco-h deco-h--del" data-h="delete" aria-label="Delete decoration">×</button><span class="deco-h deco-h--scale" data-h="scale" aria-label="Drag to rotate and resize" role="img">↻</span>';
  layer.append(canvas, box); wrap.appendChild(layer);

  layer.addEventListener('pointerdown', onDown); layer.addEventListener('pointermove', onMove);
  layer.addEventListener('pointerup', onUp); layer.addEventListener('pointercancel', onUp);
  window.addEventListener('resize', () => { if (tpl) redraw(); });

  $('deco-btn').addEventListener('click', openEditor);
  $('deco-done').addEventListener('click', closeEditor);
  $('deco-fold').addEventListener('click', () => {            // hide the library to see more of the strip (handy on phones)
    const f = panel.classList.toggle('is-folded');
    $('deco-fold').setAttribute('aria-expanded', String(!f)); $('deco-fold').textContent = f ? 'show list' : 'hide list';
    relayout();
  });
  panel.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.act)));
  document.querySelectorAll('.deco__tab').forEach((t) => t.addEventListener('click', () => setTab(t.dataset.tab)));
  document.addEventListener('keydown', (e) => {
    if (!editing) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); closeEditor(); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); act('delete'); }
  }, true);

  $('emo-form').addEventListener('submit', (e) => { e.preventDefault(); const i = $('emo-input'); if (addEmoji(i.value)) i.value = ''; });
  renderEmojiGrid();

  $('stk-upload').addEventListener('click', () => $('stk-file').click());
  $('stk-file').addEventListener('change', async (e) => {
    const files = [...e.target.files]; e.target.value = '';
    const msg = $('stk-msg'); msg.classList.remove('ok');
    for (const f of files) {
      msg.textContent = 'adding…';
      try { const rec = await db.addFile(f); userStickers.push(rec); renderLibrary(); msg.textContent = `"${rec.name}" added to your stickers.`; msg.classList.add('ok'); }
      catch (err) { msg.textContent = err.message; }
    }
  });

  // download / share use the decorated picture when there is one; otherwise result.js behaves exactly as before
  result.setCompositor((base) => (items.length ? composite(base, items) : null));
  // a new strip or leaving the result screen clears the decorations
  store.on('screen', (s) => { if (s !== 'result' && (items.length || editing)) resetAll(); if (s === 'developing') resetAll(); });
}

/** Test hook. */
export function _state() { return { items, selected, editing }; }
