/**
 * AFTERGLOW — lyrics.js
 * Two modes, one engine:
 *   LRC     every line has its own timestamp
 *   manual  one line per row, spread evenly across the song
 * The current line is ALWAYS computed from audio.currentTime. There is no
 * setInterval counter: seeking, pausing and the song ending just work.
 * While playing we check once per animation frame (cheap: a binary search);
 * while paused we only check on seek/metadata events.
 */
import * as store from './state.js';
import { audio } from './music.js';
import { parseLRC, parseManual, spreadLines, indexAt } from './lrc-parser.js';

let lines = [];             // [{t, text}]
let manualTexts = [];       // kept so manual lines can be re-spread when the duration is known
let mode = 'none';
let current = -2;           // -2 = nothing rendered yet
let raf = 0;
const listeners = new Set();

function snapshot() {
  const i = current;
  return {
    index: i, count: lines.length, mode,
    prev: i > 0 ? lines[i - 1].text : '',
    current: i >= 0 ? lines[i].text : '',
    next: lines[i + 1] ? lines[i + 1].text : '',
  };
}
function emit() { const s = snapshot(); listeners.forEach((fn) => fn(s)); }

function check() {
  const i = indexAt(lines, audio.currentTime || 0);
  if (i !== current) { current = i; emit(); }
}
function loop() { check(); raf = requestAnimationFrame(loop); }
function startLoop() { if (!raf) raf = requestAnimationFrame(loop); }
function stopLoop() { cancelAnimationFrame(raf); raf = 0; check(); }

function respread() {
  if (mode !== 'manual') return;
  lines = spreadLines(manualTexts, audio.duration);
  current = -2; check(); emit();
}

export function onChange(fn) { listeners.add(fn); fn(snapshot()); return () => listeners.delete(fn); }
export function hasLyrics() { return lines.length > 0; }

export function setLRC(text) {
  const parsed = parseLRC(text);
  if (!parsed.lines.length) return { ok: false, count: 0, skipped: parsed.skipped };
  lines = parsed.lines; mode = 'lrc'; manualTexts = [];
  store.set('lyrics', { mode, count: lines.length, source: 'lrc' });
  current = -2; check(); emit();
  return { ok: true, count: lines.length, skipped: parsed.skipped };
}

export function setManual(text) {
  manualTexts = parseManual(text);
  if (!manualTexts.length) { clear(); return { ok: false, count: 0 }; }
  mode = 'manual';
  store.set('lyrics', { mode, count: manualTexts.length, source: 'manual' });
  respread();
  return { ok: true, count: manualTexts.length };
}

export function clear() {
  lines = []; manualTexts = []; mode = 'none'; current = -2;
  store.set('lyrics', { mode, count: 0, source: '' });
  check(); emit();
}

/** Plain text of the current lyrics (for filling the textarea in manual mode). */
export function manualText() { return manualTexts.join('\n'); }

// follow the audio element
store.on('playback', (p) => { if (p.playing) startLoop(); else stopLoop(); });
audio.addEventListener('durationchange', respread);
['seeked', 'loadedmetadata', 'timeupdate', 'emptied'].forEach((ev) => audio.addEventListener(ev, () => { if (!raf) check(); }));
