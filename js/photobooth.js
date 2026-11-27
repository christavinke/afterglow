/**
 * AFTERGLOW — photobooth.js
 * The capture session: permission -> ready -> (countdown -> capture) x N -> developing.
 * N always comes from the selected template (template.photoCount).
 *
 * Cancelling is done with a "run id": every async step checks that the
 * session it belongs to is still the current one, so pressing stop / close /
 * take again can never leave a stale countdown running.
 */
import * as store from './state.js';
import * as camera from './camera.js';
import * as lyrics from './lyrics.js';
import * as result from './result.js';
import { getTemplate } from './templates.js';
import { photosFromFiles } from './upload.js';
import { toast } from './ui.js';

const $ = (id) => document.getElementById(id);
const el = {
  video: $('cam'), freeze: $('freeze'), msg: $('polaroid-msg'), count: $('count'), flash: $('flash'),
  dashes: $('dashes'), flip: $('flip-btn'), stop: $('stop-btn'), lyric: $('lyric'),
  err: $('cam-error'), errRetry: $('err-retry'), errUpload: $('err-upload'), errBack: $('err-back'), errFiles: $('err-files'),
};

let runId = 0;
let photos = [];
let status = '';                    // text for the ticker when no lyric is active
let lyricSnap = { count: 0, current: '' };
let devices = [];
let deviceIdx = 0;
let shownText = null;

/* ---------- ticker (lyric line) ---------- */
function setLyricText(text) {
  if (text === shownText) return;
  shownText = text;
  const node = el.lyric;
  node.classList.remove('is-typing');
  node.textContent = text;
  if (!text) return;
  node.style.setProperty('--chars', Math.max(1, [...text].length));
  node.style.setProperty('--type-ms', Math.min(1400, Math.max(350, text.length * 38)) + 'ms');
  void node.offsetWidth;            // restart the CSS animation
  node.classList.add('is-typing');
}
function refreshTicker() {
  const useLyric = lyricSnap.count > 0 && lyricSnap.current;
  setLyricText(useLyric ? lyricSnap.current : status);
}
function setStatus(t) { status = t; refreshTicker(); }

/* ---------- small UI helpers ---------- */
function setPhase(p) { document.body.dataset.phase = p; }
function showMsg(t) { el.msg.textContent = t || ''; }
function buildDashes(n) {
  el.dashes.innerHTML = '';
  for (let i = 0; i < n; i++) { const d = document.createElement('span'); d.className = 'dash'; el.dashes.appendChild(d); }
}
function markDash(i, cls) {
  [...el.dashes.children].forEach((d, k) => { d.classList.toggle('is-now', cls === 'now' && k === i); if (cls === 'done' && k === i) { d.classList.remove('is-now'); d.classList.add('is-done'); } });
}
function showCount(n) {
  el.count.textContent = n;
  el.count.classList.remove('tick'); void el.count.offsetWidth; el.count.classList.add('tick');
}
function clearCount() { el.count.textContent = ''; el.count.classList.remove('tick'); }
function fireFlash() { el.flash.classList.remove('go'); void el.flash.offsetWidth; el.flash.classList.add('go'); }
const wait = (ms, id) => new Promise((res) => setTimeout(() => res(id === runId), ms));

function resetPolaroid() {
  camera.stop();
  el.video.srcObject = null; el.video.classList.remove('is-live', 'is-mirrored');
  el.freeze.hidden = true; el.freeze.removeAttribute('src');
  clearCount(); el.flip.hidden = true; el.stop.hidden = true; el.err.hidden = true;
  showMsg("press start when you're ready");
  el.dashes.innerHTML = '';
  setStatus('');
}

/* ---------- public API ---------- */
export function init() {
  lyrics.onChange((s) => { lyricSnap = s; refreshTicker(); });
  el.stop.addEventListener('click', cancel);
  el.flip.addEventListener('click', flipCamera);
  el.errRetry.addEventListener('click', () => begin());
  el.errBack.addEventListener('click', cancel);
  el.errUpload.addEventListener('click', () => el.errFiles.click());
  el.errFiles.addEventListener('change', () => { const f = el.errFiles.files; el.errFiles.value = ''; if (f && f.length) beginUpload(f); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && store.get('screen') === 'booth') cancel(); });
  window.addEventListener('pagehide', () => camera.stop());
}

/** Start a camera session with the currently selected template. */
export async function begin() {
  const id = ++runId;
  const tpl = getTemplate(store.get('templateId'));
  photos = [];
  result.reset();
  store.set('screen', 'booth');
  setPhase('permission');
  el.err.hidden = true; el.stop.hidden = false; el.freeze.hidden = true;
  buildDashes(tpl.photoCount);
  showMsg('allow the camera to begin');
  setStatus('');

  try {
    await camera.start({ facingMode: 'user' });
    if (id !== runId) { camera.stop(); return; }
    await camera.attach(el.video);
  } catch (e) {
    if (id !== runId) return;
    return showCameraError(e);
  }
  if (id !== runId) { camera.stop(); return; }

  el.video.classList.add('is-live');
  el.video.classList.toggle('is-mirrored', camera.isMirrored());
  devices = await camera.listVideoDevices();
  deviceIdx = Math.max(0, devices.findIndex((d) => d.deviceId === (el.video.srcObject?.getVideoTracks()[0]?.getSettings().deviceId)));
  el.flip.hidden = devices.length < 2;

  setPhase('ready'); showMsg(''); setStatus('get ready');
  if (!(await wait(1200, id))) return;
  await runSequence(id, tpl);
}

async function runSequence(id, tpl) {
  const timer = store.get('timer') || 3;
  for (let i = 0; i < tpl.photoCount; i++) {
    setPhase('countdown'); setStatus(`photo ${i + 1} of ${tpl.photoCount}`); markDash(i, 'now');
    for (let n = timer; n >= 1; n--) {
      showCount(n);
      if (!(await wait(1000, id))) return;
    }
    clearCount(); setPhase('capturing');
    fireFlash();
    let blob;
    try { blob = await camera.grabFrame(el.video); }
    catch (e) { if (id === runId) { toast(e.message); cancel(); } return; }
    photos.push(blob);
    markDash(i, 'done');
    el.freeze.src = URL.createObjectURL(blob);
    el.freeze.onload = () => URL.revokeObjectURL(el.freeze.src);
    el.freeze.hidden = false;
    if (!(await wait(850, id))) return;
    el.freeze.hidden = true;
    if (i < tpl.photoCount - 1) { setPhase('ready'); if (!(await wait(450, id))) return; }
  }
  camera.stop(); el.video.srcObject = null; el.video.classList.remove('is-live');
  el.stop.hidden = true; el.flip.hidden = true;
  await develop(id, tpl);
}

async function develop(id, tpl) {
  setPhase('developing'); setStatus('');
  try {
    await result.present(tpl, photos, { alive: () => id === runId });
  } catch (e) {
    if (id !== runId) return;
    console.error(e);
    toast('The strip could not be rendered: ' + e.message);
    cancel();
  }
}

/** Use uploaded photos instead of the camera. */
export async function beginUpload(files) {
  const id = ++runId;
  const tpl = getTemplate(store.get('templateId'));
  const { photos: list, error } = await photosFromFiles(files, tpl.photoCount);
  if (id !== runId) return;
  if (error) { toast(error); return false; }
  result.reset(); resetPolaroid();
  photos = list;
  store.set('screen', 'booth');          // brief hand-off so CSS state changes cleanly
  await develop(id, tpl);
  return true;
}

function showCameraError(e) {
  const info = camera.explainCameraError(e);
  setPhase('error');
  showMsg('camera unavailable');
  el.stop.hidden = true;
  el.err.hidden = false;
  el.errRetry.hidden = info.code === 'unsupported' || info.code === 'insecure';
  toast(info.message, 7000);
}

async function flipCamera() {
  if (devices.length < 2) return;
  deviceIdx = (deviceIdx + 1) % devices.length;
  try {
    await camera.start({ deviceId: devices[deviceIdx].deviceId });
    await camera.attach(el.video);
    el.video.classList.toggle('is-mirrored', camera.isMirrored());
  } catch (e) { toast(camera.explainCameraError(e).message); }
}

/** Stop everything and return to the welcome screen. */
export function cancel() {
  runId++;
  photos = [];
  result.reset();
  resetPolaroid();
  setPhase('idle');
  store.set('screen', 'welcome');
}

/** result screen: "take again" */
export function again() { return begin(); }

/** result screen: "close" */
export function closeSession() {
  const s = store.get('session');
  cancel();
  store.set('session', { ...s, no: s.no + 1 });
}
