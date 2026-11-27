/**
 * AFTERGLOW — state.js
 * ONE shared state object. Modules read it with get() and change it with
 * set()/update(); anything that needs to react subscribes with on().
 * (This replaces the old window.AFTERGLOW global.)
 */
const state = {
  screen: 'welcome',            // welcome | booth | developing | result  (sheet is an overlay, not a screen)
  track: { title: 'demo loop', artist: 'afterglow', fileName: 'demo loop', isDemo: true },
  playback: { playing: false, currentTime: 0, duration: 0, volume: 0.8 },
  lyrics: { mode: 'none', count: 0, source: '' },      // mode: none | manual | lrc
  disc: { artworkUrl: null, x: 0, y: 0, zoom: 1 },     // x,y in % of disc, zoom 1..3
  templateId: 'afterglow-classic',
  timer: 3,
  session: { no: 1 },
};

const listeners = new Map();

export function get(key) { return state[key]; }

/** Replace the value stored under `key` and notify subscribers. */
export function set(key, value) {
  state[key] = value;
  (listeners.get(key) || []).forEach((fn) => fn(value));
}

/** Shallow-merge into an object stored under `key`. */
export function update(key, patch) { set(key, { ...state[key], ...patch }); }

/** Subscribe to a key. Returns an unsubscribe function. */
export function on(key, fn) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(fn);
  return () => listeners.get(key).delete(fn);
}
