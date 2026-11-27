# AFTERGLOW_ARCHITECTURE.md  (final — as built)

The project was rebuilt from scratch (the Phase-1 ZIP was a visual shell with a layout that conflicted with the reference). Your original ZIP is untouched (a backup copy was also made during the work). From it we kept: the maroon colour tokens, the idea of a CD built from CSS layers, the accessibility approach (aria labels, Escape closes dialogs, focus return) and the folder names.

## Stack
HTML5 + CSS3 + vanilla JavaScript **ES modules**. No framework, no build step, no dependencies. Works with VS Code Live Server, GitHub and Vercel (static). Modules need http:// (Live Server), not double-clicking `index.html`; the camera needs https:// or localhost anyway.

## Files
```
index.html            page + SVG icon sprite + setup sheet markup
css/main.css          tokens, background, polaroid, CD, ticker, buttons, portrait layout
css/setup.css         setup sheet (desktop card / mobile bottom sheet), gallery
css/result.css        developing + result screens
js/app.js             wiring, demo track, screen switch      (entry point)
js/state.js           one shared state object + subscribe
js/media-urls.js      every blob: URL goes through here and is revoked on replace
js/music.js           the single <audio> element (source of truth)
js/lrc-parser.js      pure LRC/manual parsing (unit tested)
js/lyrics.js          current line from audio.currentTime (rAF while playing)
js/disc.js            CD markup + label + artwork + spin rule
js/templates.js       template registry + validation
js/canvas.js          strip renderer (preview == download) + export/share
js/lace.js            SVG lace frame
js/camera.js          getUserMedia, devices, frame grab, error explanations
js/upload.js          photo-upload fallback + image normalising
js/photobooth.js      session: permission → countdown → capture ×N → developing
js/result.js          developing animation + save/share/again/close
js/setup.js           setup sheet logic
js/ui.js              toast + sleep
tests.html            browser unit tests (open with Live Server)
assets/               fonts (OFL), demo mp3 + lrc (original), template overlay folder
```

## State and rules
- `state.js` holds `screen, track, playback, lyrics, disc, templateId, timer, session`.
- `playback` is only ever written from the audio element's own events. The CD `is-spinning` class, the lyric loop and every button read from it.
- A "run id" cancels async capture steps, so Stop/Esc/Close/Take again never leave a stale countdown.
- Camera tracks are stopped on: finish, cancel, close, take again (before restart), error, `pagehide`.
- Photos are JPEG Blobs, not base64. Object URLs: strip, art, audio, all via `media-urls.js`.

## Adding a template
Add one object to `TEMPLATES` in `js/templates.js` (fields documented at the top of the file). The gallery, capture count, developing animation and export pick it up automatically. Optional transparent PNG overlay: `image: 'assets/templates/my.png'` (same width×height); if the file is missing the generated design is used and a notice is shown.

## Responsive strategy
`--u` unit + `@media (orientation: portrait)` switches to the stacked composition. `100dvh` and `env(safe-area-inset-*)` handle mobile browser bars and notches.

## Known limits
See TEST_REPORT.md → Not tested / Known limitations.
