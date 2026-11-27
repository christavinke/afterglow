/**
 * AFTERGLOW — music.js
 * Real playback with ONE HTMLAudioElement. The element is the source of truth:
 * state.playback is only ever updated from the element's own events,
 * so the CD, buttons and lyrics can never drift out of sync with the sound.
 */
import * as store from './state.js';
import * as urls from './media-urls.js';

export const audio = new Audio();
audio.preload = 'metadata';
audio.crossOrigin = 'anonymous';

const DEMO_SRC = 'assets/music/afterglow-demo.mp3';

function syncPlayback() {
  store.update('playback', {
    playing: !audio.paused && !audio.ended,
    currentTime: audio.currentTime || 0,
    duration: Number.isFinite(audio.duration) ? audio.duration : 0,
    volume: audio.volume,
  });
}
['play', 'playing', 'pause', 'ended', 'seeked', 'timeupdate', 'durationchange', 'loadedmetadata', 'volumechange', 'emptied']
  .forEach((ev) => audio.addEventListener(ev, syncPlayback));

/** Restore saved volume (a tiny setting; fine for localStorage). */
export function initVolume() {
  let v = 0.8;
  try { const saved = parseFloat(localStorage.getItem('afterglow.volume')); if (Number.isFinite(saved)) v = Math.min(1, Math.max(0, saved)); } catch { /* private mode */ }
  audio.volume = v;
  syncPlayback();
}

export function setVolume(v) {
  audio.volume = Math.min(1, Math.max(0, v));
  try { localStorage.setItem('afterglow.volume', String(audio.volume)); } catch { /* ignore */ }
}

export function loadDemo() {
  urls.release('audio');
  audio.src = DEMO_SRC;
  audio.load();
  store.set('track', { title: 'demo loop', artist: 'afterglow', fileName: 'demo loop', isDemo: true });
}

/** Load an audio file by URL (used by the song template library). Replaces any previous audio/blob. */
export function loadSrc(src, meta = {}) {
  urls.release('audio');
  audio.pause();
  audio.src = src;
  audio.load();
  store.set('track', { title: meta.title || '', artist: meta.artist || '', fileName: meta.title || src, isDemo: false, songId: meta.songId || null });
}

/** Load a user's MP3 (kept local: it becomes a blob: URL, never uploaded). Resolves with metadata or rejects with a readable error. */
export function loadFile(file) {
  return new Promise((resolve, reject) => {
    const okType = (file.type || '').startsWith('audio/') || /\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name);
    if (!okType) return reject(new Error('That file does not look like audio. Please choose an MP3.'));
    if (file.size > 80 * 1024 * 1024) return reject(new Error('That audio file is over 80 MB.'));

    const probe = new Audio();
    probe.preload = 'metadata';
    const testUrl = URL.createObjectURL(file);
    let done = false;
    const finish = (err) => {
      if (done) return; done = true;
      clearTimeout(timer);
      probe.removeAttribute('src'); probe.load();
      if (err) { URL.revokeObjectURL(testUrl); reject(err); return; }
      URL.revokeObjectURL(testUrl);
      // good file: swap it into the real player
      const wasPlaying = !audio.paused;
      audio.pause();
      const url = urls.replace('audio', file);
      audio.src = url; audio.load();
      const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 32);
      store.set('track', { title: title || 'my song', artist: '', fileName: file.name, isDemo: false });
      resolve({ wasPlaying, name: file.name });
    };
    const timer = setTimeout(() => finish(new Error('This audio file could not be read.')), 8000);
    probe.addEventListener('loadedmetadata', () => finish(null), { once: true });
    probe.addEventListener('error', () => finish(new Error('This audio file could not be read. Try a different MP3.')), { once: true });
    probe.src = testUrl;
  });
}

/** Must be called from a click/tap handler the first time (browser autoplay rules). */
export async function play() {
  if (!audio.src) return false;
  if (audio.ended) audio.currentTime = 0;
  try { await audio.play(); return true; } catch { return false; }
}
export function pause() { audio.pause(); }
export function toggle() { return audio.paused || audio.ended ? play() : (pause(), false); }
export function seek(seconds) {
  if (!Number.isFinite(audio.duration)) return;
  audio.currentTime = Math.min(audio.duration, Math.max(0, seconds));
}
export function formatTime(s) {
  if (!Number.isFinite(s) || s < 0) s = 0;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}
