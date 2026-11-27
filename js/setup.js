/**
 * AFTERGLOW — setup.js
 * The "set up your session" sheet with three steps: disc, music, strip.
 * It is an overlay on top of the stage, so the main composition stays clean.
 */
import * as store from './state.js';
import * as music from './music.js';
import * as lyrics from './lyrics.js';
import * as songLibrary from './song-library.js';
import * as disc from './disc.js';
import { TEMPLATES, validateTemplate, getTemplate } from './templates.js';
import { renderStrip } from './canvas.js';
import { toast } from './ui.js';

const $ = (id) => document.getElementById(id);
const STEPS = ['disc', 'music', 'strip'];
const sheet = $('sheet'), card = $('sheet-card');
let step = 'strip', opener = null, api = {};
let galleryBuilt = false, seeking = false, lyricsTimer = 0;

/* ---------- open / close / steps ---------- */
export function open(which = 'strip') {
  opener = document.activeElement;
  sheet.hidden = false;
  goto(which);
  if (which === 'strip') buildGallery();
  card.focus();
}
export function close() {
  sheet.hidden = true;
  if (opener && opener.focus) opener.focus();
}
export function isOpen() { return !sheet.hidden; }

function goto(next) {
  step = next;
  STEPS.forEach((s) => {
    const on = s === next;
    $('tab-' + s).setAttribute('aria-selected', String(on));
    $('tab-' + s).tabIndex = on ? 0 : -1;
    document.querySelector(`[data-panel="${s}"]`).hidden = !on;
  });
  const i = STEPS.indexOf(next);
  $('sheet-back').style.visibility = i === 0 ? 'hidden' : 'visible';
  $('sheet-next').textContent = next === 'strip' ? 'begin ✷' : 'next';
  if (next === 'strip') buildGallery();
  document.querySelector('.sheet__body').scrollTop = 0;
}

function trapTab(e) {
  if (e.key !== 'Tab') return;
  const f = [...card.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea, select, [tabindex="0"]')]
    .filter((n) => n.offsetParent !== null && n.type !== 'hidden' && !n.hidden);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ---------- 01 disc ---------- */
function initDisc() {
  const crop = $('crop-cd');
  disc.createCD(crop);
  disc.enablePanning(crop);

  $('art-upload').addEventListener('click', () => $('art-file').click());
  $('art-file').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    setMsg('art-msg', 'loading…', true);
    try { await disc.setArtworkFile(f); setMsg('art-msg', 'artwork added.', true); }
    catch (err) { setMsg('art-msg', err.message); }
  });
  $('art-reset').addEventListener('click', () => { disc.resetArtwork(); setMsg('art-msg', 'back to the default disc.', true); });
  $('art-zoom').addEventListener('input', (e) => disc.setTransform({ zoom: parseFloat(e.target.value) }));

  const sync = (d) => {
    const has = !!d.artworkUrl;
    crop.classList.toggle('has-art', has);
    crop.tabIndex = has ? 0 : -1;
    $('art-reset').hidden = !has; $('zoom-field').hidden = !has;
    $('art-upload').textContent = has ? 'replace artwork' : 'upload artwork';
    $('art-zoom').value = d.zoom;
  };
  store.on('disc', sync); sync(store.get('disc'));
}

/* ---------- 02 music + lyrics ---------- */
function setMsg(id, text, ok = false) { const n = $(id); n.textContent = text || ''; n.classList.toggle('ok', !!ok && !!text); }

function initMusic() {
  songLibrary.mount($('song-gallery'), $('song-info'), $('song-msg'));
  $('mp3-upload').addEventListener('click', () => $('mp3-file').click());
  $('mp3-file').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    setMsg('mp3-msg', 'reading…', true);
    try {
      await music.loadFile(f);
      if (['demo', 'template'].includes(store.get('lyrics').source)) { lyrics.clear(); $('lyrics-text').value = ''; $('lrc-status').textContent = 'synced lyrics follow the song exactly'; }
      setMsg('mp3-msg', 'loaded. it stays on this device.', true);
    } catch (err) { setMsg('mp3-msg', err.message); }
  });
  $('mp3-demo').addEventListener('click', () => { music.loadDemo(); api.loadDemoLyrics && api.loadDemoLyrics(); setMsg('mp3-msg', ''); });

  // title / artist
  const titleIn = $('track-title'), artistIn = $('track-artist');
  titleIn.addEventListener('input', () => store.update('track', { title: titleIn.value }));
  artistIn.addEventListener('input', () => store.update('track', { artist: artistIn.value }));
  store.on('track', (t) => {
    if (document.activeElement !== titleIn) titleIn.value = t.title;
    if (document.activeElement !== artistIn) artistIn.value = t.artist;
    $('mp3-name').textContent = t.isDemo ? 'demo loop (original, made for afterglow)' : t.fileName;
    $('mp3-demo').hidden = t.isDemo;
  });
  const t0 = store.get('track'); titleIn.value = t0.title; artistIn.value = t0.artist;

  // mini player
  $('p-play').addEventListener('click', () => music.toggle());
  const seek = $('p-seek');
  seek.addEventListener('pointerdown', () => { seeking = true; });
  seek.addEventListener('pointerup', () => { seeking = false; });
  seek.addEventListener('input', () => { const d = store.get('playback').duration; if (d) music.seek((seek.value / 1000) * d); });
  $('p-vol').addEventListener('input', (e) => music.setVolume(e.target.value / 100));
  $('p-vol').value = Math.round(store.get('playback').volume * 100);
  store.on('playback', (p) => {
    $('p-play').classList.toggle('is-playing', p.playing);
    $('p-play').setAttribute('aria-label', p.playing ? 'Pause' : 'Play');
    $('p-cur').textContent = music.formatTime(p.currentTime);
    $('p-dur').textContent = music.formatTime(p.duration);
    if (!seeking && p.duration) seek.value = Math.round((p.currentTime / p.duration) * 1000);
  });

  // lyrics
  const setMode = (m) => {
    document.querySelectorAll('.seg__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lmode === m)));
    $('lyrics-manual').hidden = m !== 'manual'; $('lyrics-lrc').hidden = m !== 'lrc';
  };
  document.querySelectorAll('.seg__btn').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.lmode)));
  $('lyrics-text').addEventListener('input', (e) => {
    clearTimeout(lyricsTimer);
    lyricsTimer = setTimeout(() => {
      const r = lyrics.setManual(e.target.value);
      setMsg('lyrics-msg', r.ok ? `${r.count} line${r.count > 1 ? 's' : ''}, spread evenly across the song.` : '', true);
    }, 250);
  });
  $('lrc-upload').addEventListener('click', () => $('lrc-file').click());
  $('lrc-file').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const text = await f.text();
      const r = lyrics.setLRC(text);
      if (!r.ok) { setMsg('lyrics-msg', 'no timestamps like [01:23.45] were found in that file.'); return; }
      $('lrc-status').textContent = f.name;
      $('lyrics-text').value = '';
      setMsg('lyrics-msg', `${r.count} synced lines${r.skipped ? `, ${r.skipped} unreadable line${r.skipped > 1 ? 's' : ''} skipped` : ''}.`, true);
    } catch { setMsg('lyrics-msg', 'that file could not be read.'); }
  });
  $('lyrics-clear').addEventListener('click', () => { lyrics.clear(); $('lyrics-text').value = ''; $('lrc-status').textContent = 'synced lyrics follow the song exactly'; setMsg('lyrics-msg', 'lyrics cleared.', true); });

  const peek = $('lyric-peek');
  lyrics.onChange((s) => {
    peek.children[0].textContent = s.prev;
    peek.children[1].textContent = s.count ? s.current || '…' : 'no lyrics yet';
    peek.children[2].textContent = s.next;
  });
}

/* ---------- 03 strip gallery ---------- */
async function buildGallery() {
  if (galleryBuilt) return;
  galleryBuilt = true;
  const grid = $('tpl-grid');
  grid.innerHTML = '';
  for (const tpl of TEMPLATES) {
    const problems = validateTemplate(tpl);
    if (problems.length) { console.warn('Skipping template', tpl.id, problems); continue; }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tpl'; b.setAttribute('role', 'radio'); b.dataset.id = tpl.id;
    b.setAttribute('aria-label', `${tpl.name}, ${tpl.photoCount} photos`);
    b.innerHTML = `<span class="tpl__check"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg></span>
      <span class="tpl__thumb-slot"></span>
      <span class="tpl__name">${tpl.name}</span><span class="tpl__count">${tpl.photoCount} photos</span>`;
    b.addEventListener('click', () => store.set('templateId', tpl.id));
    grid.appendChild(b);
    renderStrip(tpl, null, { scale: Math.min(1, 420 / tpl.height) }).then(({ canvas }) => {
      canvas.className = 'tpl__thumb'; canvas.setAttribute('aria-hidden', 'true');
      b.querySelector('.tpl__thumb-slot').replaceWith(canvas);
    }).catch((e) => console.warn('thumbnail failed', tpl.id, e));
  }
  paintSelection(store.get('templateId'));
}
function paintSelection(id) {
  document.querySelectorAll('.tpl').forEach((b) => {
    const on = b.dataset.id === id;
    b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1;
  });
}

/* ---------- init ---------- */
export function init(callbacks) {
  api = callbacks;
  initDisc(); initMusic();
  store.on('templateId', paintSelection);
  $('timer').addEventListener('change', (e) => store.set('timer', parseInt(e.target.value, 10)));

  document.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', close));
  document.querySelectorAll('.steps__tab').forEach((t) => t.addEventListener('click', () => goto(t.dataset.step)));
  $('sheet-back').addEventListener('click', () => goto(STEPS[Math.max(0, STEPS.indexOf(step) - 1)]));
  $('sheet-next').addEventListener('click', () => {
    if (step === 'strip') { close(); api.begin(); }
    else goto(STEPS[STEPS.indexOf(step) + 1]);
  });

  $('upload-instead').addEventListener('click', () => $('photos-file').click());
  $('photos-file').addEventListener('change', async (e) => {
    const files = [...e.target.files]; e.target.value = '';
    if (!files.length) return;
    const need = getTemplate(store.get('templateId')).photoCount;
    if (files.length < need) { setMsg('photos-msg', `this strip needs ${need} photos. you chose ${files.length}.`); return; }
    setMsg('photos-msg', '');
    close();
    api.uploadPhotos(files);
  });

  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else trapTab(e); });
}
