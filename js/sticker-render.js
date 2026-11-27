/**
 * AFTERGLOW — sticker-render.js
 * Draws decorations (emoji / stickers) on a 2D canvas. The SAME function draws the
 * live preview and the exported file, so what you see is what you download.
 *
 * Item = { id, type:'emoji'|'img', text?, img?, ar?, s, x, y, r }
 *   x, y  centre, in strip pixels (template coordinates)
 *   s     emoji: font size · image: width
 *   ar    image height / width
 *   r     rotation in radians
 * Order in the array = layer order (last is on top).
 */
export const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
const PICTO = /\p{Extended_Pictographic}|️/u;
let mctx = null;

export function isEmojiText(t) { return PICTO.test(t); }

/** Width/height of an item in strip pixels. */
export function sizeOf(item) {
  if (item.type === 'emoji') {
    mctx = mctx || document.createElement('canvas').getContext('2d');
    mctx.font = `${item.s}px ${EMOJI_FONT}`;
    return { w: Math.max(item.s * 0.6, mctx.measureText(item.text).width), h: item.s * 1.2 };
  }
  return { w: item.s, h: item.s * item.ar };
}

export function drawItem(ctx, item) {
  const { w, h } = sizeOf(item);
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.r);
  if (item.type === 'emoji') {
    ctx.font = `${item.s}px ${EMOJI_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!isEmojiText(item.text)) {                      // plain text/symbols: cream with a maroon edge so it reads on photos
      ctx.lineJoin = 'round'; ctx.lineWidth = item.s * 0.09; ctx.strokeStyle = 'rgba(60,4,16,.9)';
      ctx.strokeText(item.text, 0, item.s * 0.04);
      ctx.fillStyle = '#f5ebdd';
    }
    ctx.fillText(item.text, 0, item.s * 0.04);
  } else {
    ctx.drawImage(item.img, -w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

export function drawAll(ctx, items) { items.forEach((it) => drawItem(ctx, it)); }

/** Is the point (px,py) in strip pixels inside the (rotated) item? */
export function hitTest(item, px, py, pad = 0) {
  const { w, h } = sizeOf(item);
  const dx = px - item.x, dy = py - item.y, c = Math.cos(-item.r), s = Math.sin(-item.r);
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  return Math.abs(lx) <= w / 2 + pad && Math.abs(ly) <= h / 2 + pad;
}

/** Copy of the base strip canvas with all items drawn on top (used for download/share). */
export function composite(baseCanvas, items) {
  const out = document.createElement('canvas');
  out.width = baseCanvas.width; out.height = baseCanvas.height;
  const ctx = out.getContext('2d');
  ctx.drawImage(baseCanvas, 0, 0);
  drawAll(ctx, items);
  return out;
}
