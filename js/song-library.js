/**
 * AFTERGLOW — song-library.js
 * One-click ready-made songs (the list lives in songs.js).
 *
 * Selecting a song is ATOMIC: audio, cover and lyrics are all fetched and checked
 * first. Only if every part is good are they applied together. If anything fails
 * (missing file, unreadable audio, an LRC with no timestamps) NOTHING changes —
 * the previous song, artwork and lyrics stay exactly as they were.
 *
 * Quick clicks on several cards are safe: only the most recent request may apply.
 */
import * as store from './state.js';
import * as music from './music.js';
import * as disc from './disc.js';
import * as lyrics from './lyrics.js';
import { parseLRC } from './lrc-parser.js';
import { SONGS } from './songs.js';

const TIMEOUT_MS = 12000;

let selectedId = null;       // song currently applied
let loadingId = null;        // song currently being fetched
let reqId = 0;               // bumps on every click; stale results are dropped
let pending = null;          // { cancel() } of the in-flight request
let appliedArt = null;       // the cover path we put on the disc (so we only ever undo OUR artwork)
let ui = null;               // { root, cards: Map, info, msg }

/* ---------- validation ---------- */
const ID_RE = /^[a-z0-9][a-z0-9-_]*$/i;
/** Returns a list of problems (empty = fine). Exported for tests. */
export function validateSong(s) {
  const p = [];
  if (!s || typeof s !== 'object') return ['not an object'];
  if (typeof s.id !== 'string' || !ID_RE.test(s.id)) p.push('id must be letters/numbers/dashes');
  if (!s.title || typeof s.title !== 'string') p.push('title is missing');
  if (!s.artist || typeof s.artist !== 'string') p.push('artist is missing');
  if (!s.audio || typeof s.audio !== 'string') p.push('audio path is missing');
  if (!s.art || typeof s.art !== 'string') p.push('art path is missing');
  if (s.lrc != null && typeof s.lrc !== 'string') p.push('lrc must be a path');
  return p;
}
/** Only valid, non-duplicate entries. Problems are logged, never thrown, so one bad entry cannot break the gallery. */
export function validSongs(list = SONGS) {
  const seen = new Set(), out = [];
  for (const s of list) {
    const problems = validateSong(s);
    if (!problems.length && seen.has(s.id)) problems.push('duplicate id');
    if (problems.length) { console.warn('[songs] skipping entry', s && s.id, problems); continue; }
    seen.add(s.id); out.push(s);
  }
  return out;
}

/* ---------- loading helpers (each one can be cancelled) ---------- */
function withTimeout(promise, ms, what) {
  let t;
  const timeout = new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`${what} took too long to load.`)), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(t));
}

function probeAudio(src, job) {
  return new Promise((resolve, reject) => {
    const a = new Audio();
    a.preload = 'metadata';
    const done = (err) => {
      a.onloadedmetadata = a.onerror = null;
      a.removeAttribute('src'); a.load();
      err ? reject(err) : resolve();
    };
    a.onloadedmetadata = () => (Number.isFinite(a.duration) && a.duration > 0 ? done() : done(new Error('The audio file has no readable length.')));
    a.onerror = () => done(new Error('The audio file could not be loaded.'));
    job.onCancel(() => { a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); a.load(); });
    a.src = src;
  });
}

function probeImage(src, job) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => (img.naturalWidth > 0 ? resolve() : reject(new Error('The cover image is empty.')));
    img.onerror = () => reject(new Error('The cover image could not be loaded.'));
    job.onCancel(() => { img.onload = img.onerror = null; img.removeAttribute('src'); });
    img.src = src;
  });
}

async function fetchLRC(src, job) {
  const ctl = new AbortController();
  job.onCancel(() => ctl.abort());
  let res;
  try { res = await fetch(src, { signal: ctl.signal, cache: 'no-cache' }); }
  catch (e) { if (e.name === 'AbortError') throw e; throw new Error('The lyrics file could not be loaded.'); }
  if (!res.ok) throw new Error('The lyrics file could not be found.');
  const text = await res.text();
  const parsed = parseLRC(text);
  if (!parsed.lines.length) throw new Error('The lyrics file has no timestamps like [01:23.45].');
  return { text, count: parsed.lines.length };
}

function newJob() {
  const cancels = []; let cancelled = false;
  return {
    get cancelled() { return cancelled; },
    onCancel(fn) { cancels.push(fn); },
    cancel() { if (cancelled) return; cancelled = true; cancels.forEach((fn) => { try { fn(); } catch { /* ignore */ } }); },
  };
}

/* ---------- select / deselect ---------- */
/** Load a song template by id. Resolves { ok, error? }. Never throws. */
export async function select(id) {
  const song = validSongs().find((s) => s.id === id);
  if (!song) return { ok: false, error: 'That song is not in the list.' };
  if (id === selectedId && !loadingId) return { ok: true };

  if (pending) pending.cancel();               // supersede any request in flight
  const job = newJob(); pending = job;
  const my = ++reqId;
  loadingId = id;
  paint(); setMsg('');

  try {
    const [, , lrc] = await withTimeout(Promise.all([
      probeAudio(song.audio, job),
      probeImage(song.art, job),
      song.lrc ? fetchLRC(song.lrc, job) : Promise.resolve(null),
    ]), TIMEOUT_MS, `"${song.title}"`);
    if (my !== reqId) return { ok: false, error: 'superseded' };   // a newer click won

    // ---- everything is good: apply all of it together, in one synchronous block ----
    music.loadSrc(song.audio, { title: song.title, artist: song.artist, songId: song.id });
    disc.setArtworkUrl(song.art);
    appliedArt = song.art;
    if (lrc) { lyrics.setLRC(lrc.text); } else { lyrics.clear(); }
    store.update('lyrics', { source: lrc ? 'template' : '' });
    selectedId = song.id; loadingId = null; pending = null;
    paint(); showInfo(song, lrc ? lrc.count : 0);
    music.play();                                     // preview right away; ignored by the browser if it blocks autoplay
    return { ok: true };
  } catch (err) {
    if (my !== reqId) return { ok: false, error: 'superseded' };
    job.cancel();
    loadingId = null; pending = null;
    paint();
    const msg = (err && err.message) || 'This song could not be loaded.';
    setMsg(`${msg} Nothing was changed.`, false);
    return { ok: false, error: msg };
  }
}

/** Forget the selection (a custom MP3 or the demo took over). Undoes only artwork this feature applied. */
export function deselect() {
  if (pending) { pending.cancel(); pending = null; ++reqId; loadingId = null; }
  if (selectedId == null) { paint(); return; }
  selectedId = null;
  if (appliedArt && store.get('disc').artworkUrl === appliedArt) disc.resetArtwork();
  appliedArt = null;
  paint(); showInfo(null);
}
export function selectedSong() { return selectedId; }

/* ---------- gallery UI ---------- */
function setMsg(text, ok) {
  if (!ui) return;
  ui.msg.textContent = text || ''; ui.msg.classList.toggle('ok', !!ok && !!text);
}
function showInfo(song, lines) {
  if (!ui) return;
  if (!song) { ui.info.textContent = ''; ui.info.hidden = true; return; }
  const bits = [`${song.title} — ${song.artist}`];
  bits.push(song.lrc ? `${lines} synced lyric lines` : 'no lyrics file');
  if (song.attribution) bits.push(song.attribution);
  ui.info.textContent = bits.join(' · '); ui.info.hidden = false;
}
function paint() {
  if (!ui) return;
  ui.cards.forEach((card, id) => {
    const on = id === selectedId, busy = id === loadingId;
    card.setAttribute('aria-checked', String(on));
    card.classList.toggle('is-loading', busy);
    card.setAttribute('aria-busy', String(busy));
    card.tabIndex = on || (selectedId == null && card === ui.first) ? 0 : -1;
  });
  ui.root.classList.toggle('is-busy', loadingId != null);
}

/** Build the gallery inside `root` (an empty element in the Music panel). */
export function mount(root, infoEl, msgEl) {
  const songs = validSongs();
  if (!songs.length) { root.hidden = true; return; }
  ui = { root, info: infoEl, msg: msgEl, cards: new Map(), first: null };
  root.innerHTML = '';
  root.setAttribute('role', 'radiogroup');
  root.setAttribute('aria-label', 'Ready-made songs');
  for (const s of songs) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'song'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    b.dataset.id = s.id;
    b.setAttribute('aria-label', `${s.title}, ${s.artist}`);
    const art = document.createElement('span'); art.className = 'song__art';
    const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy'; img.draggable = false; img.src = s.art;
    img.addEventListener('error', () => art.classList.add('is-missing'));
    art.appendChild(img);
    const check = document.createElement('span'); check.className = 'song__check';
    check.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>';
    const spin = document.createElement('span'); spin.className = 'song__spin'; spin.setAttribute('aria-hidden', 'true');
    const t = document.createElement('span'); t.className = 'song__title'; t.textContent = s.title;
    const a = document.createElement('span'); a.className = 'song__artist'; a.textContent = s.artist;
    b.append(art, check, spin, t, a);
    b.addEventListener('click', () => select(s.id));
    b.addEventListener('keydown', (e) => {                       // arrow keys move between cards
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const list = [...ui.cards.values()], i = list.indexOf(b);
      const n = list[(i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length];
      n.focus(); e.preventDefault();
    });
    ui.cards.set(s.id, b); if (!ui.first) ui.first = b;
    root.appendChild(b);
  }
  paint(); showInfo(null);

  // If a custom MP3 / the demo replaces the track, the song-template selection no longer applies.
  store.on('track', (t) => { if (selectedId != null && t.songId !== selectedId) deselect(); });
  // If the applied audio dies after loading, say so (the user keeps everything else).
  music.audio.addEventListener('error', () => {
    if (selectedId != null) setMsg('The audio stopped loading. Try selecting the song again.', false);
  });
}
