/**
 * AFTERGLOW — camera.js
 * Camera access. Nothing here runs until a user taps a button.
 * Frames never leave the browser.
 */
let stream = null;
let mirrored = true;

/** Friendly explanation for the errors getUserMedia can throw. */
export function explainCameraError(err) {
  const name = err && err.name;
  if (!window.isSecureContext) return { code: 'insecure', message: 'Camera needs a secure page (https:// or localhost). Open the site from Live Server or Vercel.' };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return { code: 'unsupported', message: 'This browser cannot access a camera.' };
  if (name === 'NotAllowedError' || name === 'SecurityError') return { code: 'denied', message: 'Camera permission was blocked. Allow it in your browser settings, or upload photos instead.' };
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return { code: 'unavailable', message: 'No camera was found on this device.' };
  if (name === 'NotReadableError' || name === 'AbortError') return { code: 'busy', message: 'The camera is in use by another app. Close it and try again.' };
  return { code: 'error', message: 'The camera could not start. You can upload photos instead.' };
}

/** Ask for the camera. Rejects with the original error (use explainCameraError). */
export async function start({ deviceId, facingMode = 'user' } = {}) {
  stop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    const e = new Error('unsupported'); e.name = 'NotSupportedError'; throw e;
  }
  const video = { width: { ideal: 1280 }, height: { ideal: 960 } };
  if (deviceId) video.deviceId = { exact: deviceId }; else video.facingMode = { ideal: facingMode };
  stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
  const settings = stream.getVideoTracks()[0].getSettings();
  mirrored = settings.facingMode ? settings.facingMode !== 'environment' : !/back|rear|environment/i.test(stream.getVideoTracks()[0].label);
  return { stream, mirrored, deviceId: settings.deviceId };
}

/** Stop every track so the camera light goes off. Safe to call any time. */
export function stop() {
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
}
export function isActive() { return !!stream && stream.getVideoTracks().some((t) => t.readyState === 'live'); }
export function isMirrored() { return mirrored; }

export async function listVideoDevices() {
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    return all.filter((d) => d.kind === 'videoinput');
  } catch { return []; }
}

/** Attach the stream to a <video> and wait until it has real frames. */
export async function attach(video, s = stream) {
  video.srcObject = s;
  await video.play().catch(() => {});
  if (video.readyState < 2) {
    await new Promise((res) => { video.onloadeddata = res; setTimeout(res, 2500); });
  }
}

/** Grab the current frame as a JPEG Blob (mirrored like the preview if it is a selfie camera). */
export function grabFrame(video, maxEdge = 1280) {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return Promise.reject(new Error('The camera has no picture yet.'));
  const k = Math.min(1, maxEdge / Math.max(vw, vh));
  const c = document.createElement('canvas');
  c.width = Math.round(vw * k); c.height = Math.round(vh * k);
  const ctx = c.getContext('2d');
  if (mirrored) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not capture the frame.'))), 'image/jpeg', 0.92));
}
