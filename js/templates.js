/**
 * AFTERGLOW — templates.js
 * The template REGISTRY. To add a strip design, add one object to TEMPLATES.
 * The camera flow and the renderer read these fields, nothing is hard-coded
 * to 4 or 5 photos.
 *
 *   id, name         unique id + display name
 *   photoCount       how many photos the camera session takes
 *   width, height    canvas size in pixels
 *   slots[]          { x, y, width, height } for each photo (must be photoCount long)
 *   paper            background colour or [top, bottom] gradient
 *   ink              text colour for the footer
 *   look             'bw' | 'sepia' | 'warm' | 'none'  (colour treatment of the photos)
 *   border           { width, color } drawn around each photo
 *   crop             { focusX, focusY } 0..1 where the crop is anchored (0.5,0.4 keeps heads in)
 *   footer           { text, y, size, spacing, date }
 *   stars            true = little stars between photos
 *   lace             false = no lace frame while developing (default: lace on)
 *   image            optional path to a TRANSPARENT PNG (same size as width x height)
 *                    drawn on top of the photos. If the file is missing the renderer
 *                    falls back to the generated design and shows a notice.
 */

/** Helper: stack `count` equal photos vertically. */
function stack(count, { left, top, w, h, gap }) {
  return Array.from({ length: count }, (_, i) => ({ x: left, y: top + i * (h + gap), width: w, height: h }));
}

export const TEMPLATES = [
  {
    id: 'afterglow-classic', name: 'classic cream', photoCount: 4, width: 640, height: 2342,
    slots: stack(4, { left: 40, top: 40, w: 560, h: 520, gap: 24 }),
    paper: ['#f1e9da', '#e6dcc8'], ink: '#4a0a15', look: 'bw',
    border: { width: 2, color: 'rgba(0,0,0,.28)' }, crop: { focusX: 0.5, focusY: 0.4 },
    footer: { text: 'AFTERGLOW photobooth', y: 2262, size: 28, spacing: 7, date: true },
    stars: false, image: null,
  },
  {
    id: 'afterglow-maroon', name: 'velvet maroon', photoCount: 4, width: 640, height: 2390,
    slots: stack(4, { left: 40, top: 40, w: 560, h: 520, gap: 40 }),
    paper: ['#661a30', '#3d0c19'], ink: '#f5ebdd', look: 'sepia',
    border: { width: 6, color: '#e8c9c5' }, crop: { focusX: 0.5, focusY: 0.4 },
    footer: { text: 'AFTERGLOW photobooth', y: 2310, size: 28, spacing: 7, date: true },
    stars: true, image: null,
  },
  {
    id: 'lace-five', name: 'five frame', photoCount: 5, width: 672, height: 3900,
    slots: stack(5, { left: 30, top: 30, w: 612, h: 735, gap: 18 }),
    paper: ['#f0e8d9', '#e8dfcc'], ink: '#5a5148', look: 'bw',
    border: { width: 3, color: 'rgba(255,255,255,.55)' }, crop: { focusX: 0.5, focusY: 0.38 },
    footer: { text: 'AFTERGLOW photobooth', y: 3842, size: 26, spacing: 6, date: false },
    stars: false, image: null,
  },
  {
    id: 'blush-trio', name: 'blush trio', photoCount: 3, width: 640, height: 2182,
    slots: stack(3, { left: 40, top: 40, w: 560, h: 640, gap: 36 }),
    paper: ['#efd3cf', '#e2bdb9'], ink: '#70243b', look: 'warm',
    border: { width: 14, color: '#fffaf2' }, crop: { focusX: 0.5, focusY: 0.38 },
    footer: { text: 'afterglow', y: 2104, size: 34, spacing: 9, date: true },
    stars: true, image: null,
  },
];

export const DEFAULT_TEMPLATE_ID = 'afterglow-classic';

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

/** Returns a list of problems (empty array = template is valid). */
export function validateTemplate(t) {
  const problems = [];
  if (!t || typeof t !== 'object') return ['not an object'];
  if (!t.id) problems.push('missing id');
  if (!t.name) problems.push('missing name');
  if (!(t.width > 0 && t.height > 0)) problems.push('bad canvas size');
  if (!Number.isInteger(t.photoCount) || t.photoCount < 1) problems.push('bad photoCount');
  if (!Array.isArray(t.slots) || t.slots.length !== t.photoCount) problems.push('slots.length must equal photoCount');
  else t.slots.forEach((s, i) => {
    if (!(s.width > 0 && s.height > 0)) problems.push(`slot ${i}: bad size`);
    if (s.x < 0 || s.y < 0 || s.x + s.width > t.width || s.y + s.height > t.height) problems.push(`slot ${i}: outside canvas`);
  });
  return problems;
}
