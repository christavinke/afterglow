/**
 * AFTERGLOW — lrc-parser.js
 * Pure functions (no DOM) so they are easy to test: open tests.html.
 *
 * parseLRC(text) -> { lines: [{t, text}], meta, skipped }
 *   Supports [mm:ss.xx] [mm:ss.xxx] [mm:ss] [m:ss:xx], several timestamps
 *   on one line, [offset:+/-ms], and ignores <mm:ss.xx> word timestamps.
 * parseManual(text) -> string[]   (one non-empty line per row)
 * spreadLines(texts, duration) -> [{t, text}]  (even spacing across a song)
 */
const TS = /^\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/;
const TAG = /^\[([a-zA-Z#]+):(.*)\]$/;

export function parseLRC(input) {
  const lines = [];
  const meta = {};
  let skipped = 0;
  const text = String(input || '').replace(/^﻿/, '');

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    let rest = line;
    const times = [];
    let m;
    while ((m = TS.exec(rest))) {
      const frac = m[3] ? parseInt(m[3].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0;
      times.push(parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + frac);
      rest = rest.slice(m[0].length);
    }
    if (times.length) {
      const lyric = rest.replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '').trim();
      times.forEach((t) => lines.push({ t, text: lyric }));
      continue;
    }
    const tag = TAG.exec(line);
    if (tag) { meta[tag[1].toLowerCase()] = tag[2].trim(); continue; }
    skipped++;
  }

  const offsetMs = parseInt(meta.offset, 10);
  if (Number.isFinite(offsetMs) && offsetMs !== 0) {
    lines.forEach((l) => { l.t = Math.max(0, l.t - offsetMs / 1000); });   // +offset = lyrics appear sooner
  }
  lines.sort((a, b) => a.t - b.t);
  return { lines: mergeSameTime(lines), meta, skipped };
}

/**
 * Lines that share the exact same timestamp (e.g. a lyric plus its translation)
 * become ONE entry with the texts joined by a newline, so both show together.
 * Empty "gap" lines are never merged into real ones.
 */
function mergeSameTime(sorted) {
  const out = [];
  for (const l of sorted) {
    const last = out[out.length - 1];
    if (last && last.t === l.t && last.text && l.text) last.text += '\n' + l.text;
    else out.push({ ...l });
  }
  return out;
}

export function parseManual(input) {
  return String(input || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

/** Give each manual line a time so it can follow audio.currentTime. */
export function spreadLines(texts, duration) {
  const n = texts.length;
  if (!n) return [];
  const span = duration > 0 ? duration : n * 4;       // no audio yet: assume 4 s per line
  const step = span / n;
  return texts.map((text, i) => ({ t: i * step, text }));
}

/** Index of the last line whose time is <= t (binary search). -1 before the first line. */
export function indexAt(lines, t) {
  let lo = 0, hi = lines.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].t <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}
