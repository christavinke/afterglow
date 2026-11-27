/**
 * AFTERGLOW — canvas.js
 * Draws the finished photo strip and exports it.
 * The SAME function draws the gallery thumbnails, the on-screen result and
 * the downloaded file, so preview and download always match.
 */
import { validateTemplate } from './templates.js';

/* ---------- small helpers ---------- */
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

async function ensureFonts() {
  try {
    await Promise.all([
      document.fonts.load('700 28px "Courier Prime"'),
      document.fonts.load('400 28px "Courier Prime"'),
    ]);
  } catch { /* fonts are a nicety; fall back to system monospace */ }
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Colour treatment applied pixel by pixel (ctx.filter is not supported everywhere, e.g. older Safari). */
function applyLook(ctx, x, y, w, h, look) {
  if (look === 'none') return;
  const img = ctx.getImageData(x, y, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    if (look === 'bw' || look === 'sepia') {
      let l = 0.299 * r + 0.587 * g + 0.114 * b;
      l = ((l - 128) * 1.12 + 128) * 0.96;                       // contrast + brightness
      if (look === 'bw') { r = l * 1.063; g = l * 1.0365; b = l * 0.989; }   // sepia(.18) tint
      else               { r = l * 1.18;  g = l * 1.04;   b = l * 0.84; }    // stronger warm tone
    } else if (look === 'warm') {
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      r = l + (r - l) * 0.85; g = l + (g - l) * 0.85; b = l + (b - l) * 0.85;  // slightly desaturated
      r = r * 1.05 + 6; b = b * 0.95;                                         // warm shift
      r = (r - 128) * 1.04 + 128; g = (g - 128) * 1.04 + 128; b = (b - 128) * 1.04 + 128;
    }
    d[i] = clamp255(r); d[i + 1] = clamp255(g); d[i + 2] = clamp255(b);
  }
  ctx.putImageData(img, x, y);
}

/** Draw `img` into the box x,y,w,h like CSS object-fit: cover (anchored by focus). */
function drawCover(ctx, img, x, y, w, h, focusX = 0.5, focusY = 0.5) {
  const iw = img.width, ih = img.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale, sh = h / scale;
  const sx = (iw - sw) * focusX, sy = (ih - sh) * focusY;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/** Stand-in "photo" used for gallery thumbnails (no real photo yet). */
function drawPlaceholder(ctx, x, y, w, h, i) {
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  g.addColorStop(0, '#9a968e'); g.addColorStop(1, '#2b2a28');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0c0c0c';
  ctx.beginPath(); ctx.ellipse(x + w * (0.45 + 0.05 * (i % 3)), y + h * 0.58, w * 0.12, h * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + w * (0.45 + 0.05 * (i % 3)), y + h * 1.0, w * 0.28, h * 0.26, 0, 0, Math.PI * 2); ctx.fill();
}

function drawStar(ctx, cx, cy, r, color) {
  ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i - Math.PI / 2, rr = i % 2 ? r * 0.36 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

/** Text with manual letter-spacing (ctx.letterSpacing is not available in every browser). */
function spacedText(ctx, text, cx, y, spacing) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((ch, i) => { ctx.fillText(ch, x, y); x += widths[i] + spacing; });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('image failed to load: ' + src));
    im.src = src;
  });
}

/**
 * Render a strip.
 * @param tpl     template from templates.js
 * @param photos  array of Blobs (one per slot) or null for a preview with placeholders
 * @param opts    { scale } multiply the pixel size (gallery thumbnails use < 1)
 * @returns { canvas, notice }  notice = string when something fell back (e.g. missing overlay image)
 */
export async function renderStrip(tpl, photos, { scale = 1 } = {}) {
  const problems = validateTemplate(tpl);
  if (problems.length) throw new Error('Template "' + (tpl && tpl.id) + '" is invalid: ' + problems.join('; '));
  if (photos && photos.length < tpl.photoCount) throw new Error('Need ' + tpl.photoCount + ' photos, got ' + photos.length);

  await ensureFonts();
  const canvas = makeCanvas(tpl.width * scale, tpl.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  let notice = '';

  // paper
  const [p1, p2] = Array.isArray(tpl.paper) ? tpl.paper : [tpl.paper, tpl.paper];
  const bg = ctx.createLinearGradient(0, 0, 0, tpl.height);
  bg.addColorStop(0, p1); bg.addColorStop(1, p2);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, tpl.width, tpl.height);

  // photos
  const bitmaps = [];
  try {
    for (let i = 0; i < tpl.slots.length; i++) {
      const s = tpl.slots[i];
      if (photos) {
        const bmp = await createImageBitmap(photos[i]);
        bitmaps.push(bmp);
        drawCover(ctx, bmp, s.x, s.y, s.width, s.height, tpl.crop?.focusX, tpl.crop?.focusY);
      } else {
        drawPlaceholder(ctx, s.x, s.y, s.width, s.height, i);
      }
      // colour look on the exact device pixels of this slot
      const k = scale;
      applyLook(ctx, Math.round(s.x * k), Math.round(s.y * k), Math.max(1, Math.round(s.width * k)), Math.max(1, Math.round(s.height * k)), tpl.look || 'none');
    }
  } finally {
    bitmaps.forEach((b) => b.close && b.close());
  }

  // borders (drawn just outside each photo, like a printed frame)
  if (tpl.border && tpl.border.width) {
    const bw = tpl.border.width;
    ctx.strokeStyle = tpl.border.color; ctx.lineWidth = bw;
    tpl.slots.forEach((s) => ctx.strokeRect(s.x - bw / 2, s.y - bw / 2, s.width + bw, s.height + bw));
  }

  // stars between photos
  if (tpl.stars) {
    for (let i = 0; i < tpl.slots.length - 1; i++) {
      const a = tpl.slots[i], b = tpl.slots[i + 1];
      const cy = (a.y + a.height + b.y) / 2;
      drawStar(ctx, tpl.width / 2, cy, 11, tpl.ink);
    }
  }

  // footer
  if (tpl.footer && tpl.footer.text) {
    const f = tpl.footer;
    ctx.fillStyle = tpl.ink; ctx.textBaseline = 'middle';
    ctx.font = `700 ${f.size}px "Courier Prime", "Courier New", monospace`;
    spacedText(ctx, f.text, tpl.width / 2, f.y, f.spacing);
    if (f.date) {
      const d = new Date();
      const label = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).toUpperCase();
      ctx.font = `400 ${Math.round(f.size * 0.62)}px "Courier Prime", "Courier New", monospace`;
      ctx.globalAlpha = 0.75; spacedText(ctx, label, tpl.width / 2, f.y + f.size * 1.2, f.spacing * 0.6); ctx.globalAlpha = 1;
    }
  }

  // optional overlay artwork (transparent PNG) with graceful fallback
  if (tpl.image) {
    try {
      const overlay = await loadImage(tpl.image);
      ctx.drawImage(overlay, 0, 0, tpl.width, tpl.height);
    } catch {
      notice = 'Template artwork for "' + tpl.name + '" was not found, so a generated design was used.';
    }
  }

  return { canvas, notice };
}

/** canvas -> Blob (async, avoids giant base64 strings) */
export function canvasToBlob(canvas, type = 'image/png', quality = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode the image.'))), type, quality);
  });
}

export function stampName(ext) {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return `afterglow-strip-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${ext}`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function canShareFiles() {
  try {
    if (!navigator.canShare || !navigator.share) return false;
    return navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] });
  } catch { return false; }
}

export async function shareBlob(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  await navigator.share({ files: [file], title: 'AFTERGLOW photo strip' });
}
