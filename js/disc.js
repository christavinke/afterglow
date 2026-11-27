/**
 * AFTERGLOW — disc.js
 * The CD: markup, printed label, artwork (upload / crop / reset) and the
 * rotation rule: the disc spins ONLY while the audio element is really playing.
 *
 * The stage disc and the little preview disc in the setup sheet are two
 * instances of the same component, kept in sync from shared state.
 */
import * as store from './state.js';
import * as urls from './media-urls.js';
import { normalizeImage } from './upload.js';
import { formatTime } from './music.js';

const instances = [];

function html() {
  return `
  <div class="cd__spin">
    <div class="cd__face">
      <div class="cd__art"><img alt="" draggable="false" /></div>
      <div class="cd__print">
        <p class="p-brand">AFTERGLOW</p>
        <p class="p-sub"><svg class="ico" aria-hidden="true"><use href="#i-star"/></svg><span>photobooth</span></p>
        <p class="p-no">NO. <span data-f="no">01</span></p>
        <p class="p-date" data-f="date">NOV 2026</p>
        <p class="p-title" data-f="title">"demo loop"</p>
        <div class="p-rule"></div>
        <p class="p-meta">side a<br>run time: <span data-f="time">00:00</span><br><span data-f="by">by afterglow</span></p>
      </div>
      <div class="cd__band"></div>
      <div class="cd__hub"></div>
    </div>
  </div>
  <div class="cd__sheen"></div>`;
}

export function createCD(container) {
  const el = document.createElement('div');
  el.className = 'cd';
  el.innerHTML = html();
  container.appendChild(el);
  const inst = { el, container, img: el.querySelector('.cd__art img') };
  instances.push(inst);
  render(inst);
  return inst;
}

function dateLabel() {
  return new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase();
}

function render(inst) {
  const { disc, track, playback, session } = { disc: store.get('disc'), track: store.get('track'), playback: store.get('playback'), session: store.get('session') };
  const el = inst.el;
  el.classList.toggle('has-art', !!disc.artworkUrl);
  if (disc.artworkUrl) { if (inst.img.getAttribute('src') !== disc.artworkUrl) inst.img.src = disc.artworkUrl; }
  else inst.img.removeAttribute('src');
  const max = ((disc.zoom - 1) / 2) * 100;
  el.style.setProperty('--ax', Math.max(-max, Math.min(max, disc.x)) + '%');
  el.style.setProperty('--ay', Math.max(-max, Math.min(max, disc.y)) + '%');
  el.style.setProperty('--az', disc.zoom);
  el.classList.toggle('is-spinning', playback.playing);          // the rotation rule

  const set = (f, v) => { const n = el.querySelector(`[data-f="${f}"]`); if (n && n.textContent !== v) n.textContent = v; };
  set('title', `"${(track.title || 'afterglow tapes').toLowerCase()}"`);
  set('by', track.artist ? 'by ' + track.artist.toLowerCase() : 'play it on repeat');
  set('time', formatTime(playback.duration).padStart(4, '0'));
  set('no', String(session.no).padStart(2, '0'));
  set('date', dateLabel());
}
function renderAll() { instances.forEach(render); }

/* ---------- artwork ---------- */
export async function setArtworkFile(file) {
  const blob = await normalizeImage(file, 1200);          // validates + downsizes; throws readable errors
  const url = urls.replace('art', blob);
  store.set('disc', { artworkUrl: url, x: 0, y: 0, zoom: 1 });
}
/** Use an image that already lives on the site (song templates). No blob URL involved. */
export function setArtworkUrl(url) {
  urls.release('art');
  store.set('disc', { artworkUrl: url, x: 0, y: 0, zoom: 1 });
}
export function resetArtwork() {
  urls.release('art');
  store.set('disc', { artworkUrl: null, x: 0, y: 0, zoom: 1 });
}
export function setTransform(patch) {
  const d = { ...store.get('disc'), ...patch };
  const max = ((d.zoom - 1) / 2) * 100;
  d.x = Math.max(-max, Math.min(max, d.x)); d.y = Math.max(-max, Math.min(max, d.y));
  store.set('disc', d);
}

/** Drag / arrow-key panning on a disc preview element. */
export function enablePanning(host) {
  let start = null;
  host.addEventListener('pointerdown', (e) => {
    const d = store.get('disc'); if (!d.artworkUrl) return;
    start = { px: e.clientX, py: e.clientY, x: d.x, y: d.y, size: host.getBoundingClientRect().width };
    host.setPointerCapture(e.pointerId); host.classList.add('is-dragging');
  });
  host.addEventListener('pointermove', (e) => {
    if (!start) return;
    setTransform({ x: start.x + ((e.clientX - start.px) / start.size) * 100, y: start.y + ((e.clientY - start.py) / start.size) * 100 });
  });
  const end = () => { start = null; host.classList.remove('is-dragging'); };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  host.addEventListener('keydown', (e) => {
    const d = store.get('disc'); if (!d.artworkUrl) return;
    const step = 3, m = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (m) { e.preventDefault(); setTransform({ x: d.x + m[0], y: d.y + m[1] }); }
  });
}

export function init() {
  store.on('disc', renderAll); store.on('track', renderAll); store.on('playback', renderAll); store.on('session', renderAll);
}
