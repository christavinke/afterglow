/**
 * AFTERGLOW — lace.js
 * Builds the scalloped, halftone-lace frame (inline SVG) that surrounds the
 * strip while it "develops". Drawn by us, in code: no image files needed.
 *
 *   W, H   outer size in px     pad  lace margin around the strip in px
 */
export function laceSVG(W, H, pad) {
  const n = 3;                                  // scallops across the top/bottom
  const sw = W / n;                             // scallop width
  const bump = Math.max(8, W * 0.075);          // scallop height
  const top = bump, bot = H - bump;

  // outline: scallops along the top and bottom, straight sides
  let d = `M0,${top}`;
  for (let i = 0; i < n; i++) d += ` A${sw / 2},${bump} 0 0 1 ${(i + 1) * sw},${top}`;
  d += ` L${W},${bot}`;
  for (let i = n; i > 0; i--) d += ` A${sw / 2},${bump} 0 0 1 ${(i - 1) * sw},${bot}`;
  d += ' Z';

  const band = pad * 0.64;                      // width of the halftone band
  const r1 = pad * 0.7, r2 = pad * 0.78, r3 = pad * 0.86;   // inner rule lines (inset from outline)
  const flowerR = Math.max(6, W * 0.052);
  let flowers = '';
  for (let i = 0; i < n; i++) {
    const cx = sw * (i + 0.5);
    flowers += `<use href="#lf" x="${cx}" y="${top * 0.15 + pad * 0.3}" />`;
    flowers += `<use href="#lf" x="${cx}" y="${H - top * 0.15 - pad * 0.3}" />`;
  }

  const dot = Math.max(3, pad / 14);
  const inset = (k) => `x="${k}" y="${k + bump * 0.6}" width="${W - 2 * k}" height="${H - 2 * k - bump * 1.2}"`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="presentation">
  <defs>
    <pattern id="ldots" width="${dot * 2}" height="${dot * 2}" patternUnits="userSpaceOnUse">
      <circle cx="${dot / 2}" cy="${dot / 2}" r="${dot * 0.42}" fill="#7d705b" opacity=".62"/>
      <circle cx="${dot * 1.5}" cy="${dot * 1.5}" r="${dot * 0.42}" fill="#7d705b" opacity=".62"/>
    </pattern>
    <clipPath id="lclip"><path d="${d}"/></clipPath>
    <g id="lf">
      ${[0, 45, 90, 135].map((a) => `<ellipse rx="${flowerR}" ry="${flowerR * 0.36}" fill="#5c1426" transform="rotate(${a})"/>`).join('')}
      <circle r="${flowerR * 0.3}" fill="#e9e0cc"/>
    </g>
  </defs>
  <path d="${d}" fill="#e9e0cc"/>
  <g clip-path="url(#lclip)">
    <rect width="${W}" height="${H}" fill="url(#ldots)"/>
    <rect ${inset(band)} fill="#e9e0cc"/>
  </g>
  <rect ${inset(r1)} fill="none" stroke="#7d705b" stroke-width="1.4" stroke-dasharray="${dot} ${dot}" opacity=".85"/>
  <rect ${inset(r2)} fill="none" stroke="#7d705b" stroke-width="1.1" opacity=".7"/>
  <rect ${inset(r3)} fill="none" stroke="#7d705b" stroke-width="1.4" stroke-dasharray="${dot * 0.6} ${dot * 0.9}" opacity=".85"/>
  <path d="${d}" fill="none" stroke="#c9bda4" stroke-width="1.5"/>
  ${flowers}
</svg>`;
}
