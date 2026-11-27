/**
 * AFTERGLOW — media-urls.js
 * Every blob: URL we create goes through here, so the previous one is
 * always revoked (no memory leaks) when it is replaced or released.
 */
const live = new Map();

export function replace(key, blob) {
  release(key);
  const url = URL.createObjectURL(blob);
  live.set(key, url);
  return url;
}
export function release(key) {
  const url = live.get(key);
  if (url) { URL.revokeObjectURL(url); live.delete(key); }
}
export function releaseAll() { [...live.keys()].forEach(release); }
export function liveCount() { return live.size; }
