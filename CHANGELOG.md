# Changelog

## 1.2.0 — 2026-11-25 — sticker & emoji editor

**Added**
- *decorate ✦* on the result screen opens an editor: place, drag, resize + rotate (corner handle), delete, duplicate, bring forward / send back, select / deselect; mouse and touch.
- Emoji input (any emoji, combinations, skin tones, symbols, text) plus a picker of ~120.
- Personal stickers (PNG/WebP/JPG/safe SVG) saved in IndexedDB, reusable, deletable, shown with the built-in ones in one library.
- One unified built-in folder `assets/stickers/` with one registry, `js/stickers.js`; six original stickers (CC0).
- Downloads (PNG/JPG) and share include the decorations: the same draw function renders the preview overlay and the exported canvas.

**Files**: new `js/stickers.js`, `js/sticker-store.js`, `js/sticker-render.js`, `js/sticker-editor.js`, `css/stickers.css`, `assets/stickers/*`. Small edits: `js/result.js` (compositor hook for save/share; strip sizing leaves room for the panel), `js/app.js` (init + test hook), `index.html` (button, panel, stylesheet), `tests.html`.
Camera, countdown, capture, strip templates/renderer, music, lyrics, CD, Song Template Library were not changed. With no decorations the download is byte-identical to before (checked).

## 1.1.0 — 2026-11-25 — song template library

**Added**
- Ready-made song gallery at the top of *customize → 02 music*: card with cover, title and artist, selected state, loading spinner, error message. One click loads audio + matching CD artwork + title/artist + synced lyrics.
- `js/songs.js`: the single, commented list where songs are registered. `js/song-library.js`: validation, atomic loading, gallery.
- Three original synthesized songs in `assets/songs/` (audio, cover, LRC; CC0).
- LRC lines with the same timestamp are shown together (one entry, stacked lines).

**Behaviour**
- Loading is all-or-nothing: if audio, cover or lyrics fail, nothing changes (previous song, artwork and lyrics stay) and a message explains why.
- Clicking several cards quickly: only the last click applies.
- Uploading your own MP3 or using the demo track deselects the card and removes the template's lyrics and artwork (artwork you uploaded yourself is kept).

**Files changed outside the new feature files (small hooks, see below)**
`js/music.js` (+`loadSrc`), `js/disc.js` (+`setArtworkUrl`), `js/lrc-parser.js` (same-timestamp merge), `js/setup.js` (mount gallery; clear template lyrics on custom MP3), `index.html` (gallery container), `css/setup.css` (gallery styles), `css/main.css` (`white-space: pre-line` on `.lyric` so stacked lines show), `tests.html` (new tests).
Camera, countdown, capture, strip templates/renderer, result, download, navigation, palette and layouts were not touched.

## 1.0.0 — 2026-11-25 — full rebuild

Rebuilt from scratch from the Phase-1 shell (your original ZIP is untouched; a backup copy was also made during the work). Reasons: the old layout (three columns + player bar + modal) conflicted with the reference composition and its `lyrics.js` used `setInterval`.

**Reconstructed from the reference (observed)**
- Pinstripe crimson stage, tilted polaroid with live feed, CD behind it, start pill, typewriter lyric line, five-style dashes, countdown numerals, developing lace strip, result with save/close.
- Measurements taken from the 1918×826 landing screenshot and the 1080×1920 strip screenshot.

**New for AFTERGLOW (own design)**
- Portrait composition for phones/tablets (disc halo, bottom sheet, thumb-reach buttons, safe areas).
- Setup sheet: disc artwork (upload, pan, zoom, reset), MP3 + title/artist, manual lyrics, LRC upload, template gallery, timer.
- Template registry with 3-, 4- and 5-photo strips; renderer shared by thumbnails, preview and download.
- Real audio engine; lyrics follow `audio.currentTime`; CD spin follows real audio state.
- Photo-upload fallback, camera switching, take again, PNG/JPG export, Web Share when supported.
- Original demo loop + demo lyrics.

**Inferred (not observed in the original)**
- Meaning of the five dashes (we use photo progress), shutter flash, ~1 s per countdown digit, animation timings, lace not included in the exported file.

**Fixed during QA**
- Lace overlay (invisible) intercepted clicks on result buttons in portrait.
- Setup sheet taller than the screen on short landscape phones.
- Added favicon (removed a 404).

**Not done**
- Real-device tests (iOS Safari, Android), Firefox/Safari desktop, deployment. See TEST_REPORT.md.
