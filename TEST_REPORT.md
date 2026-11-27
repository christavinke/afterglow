# TEST_REPORT.md — AFTERGLOW 1.2.0

Honest status. **Tested** = I ran it. **Not tested** = I could not, do not assume it works.

## Environment actually used
Google Chrome (headless, Linux), driven by Playwright, served by a static server **with HTTP Range support** (like Live Server/Vercel). Chrome's *fake camera* (a moving test pattern, not a real face) and fake permission prompt. Test script files are not shipped.

## Automated results
- `tests.html` unit tests: **ALL PASSED (41 checks)**; includes new checks for same-timestamp LRC merge and song config validation. Earlier list:  (LRC parsing incl. offset, multi-timestamp, word tags, BOM/CRLF, invalid; manual spread; binary search; all templates valid; invalid templates rejected; renderer for every template; too-few-photos rejected).
- Functional suite: **34 / 34 PASS** (list below).
- Full camera runs: 4-photo template at 1440×900, 5-photo template at 390×844 and at 1918×826: capture → developing → result → PNG + JPG download → close, no console errors, camera stream released at the end.

| Area | Verified |
|---|---|
| CD rotation | not spinning before play; spins while playing; stops on pause; stops when audio ends |
| LRC sync | seek forward/back while playing; seek while paused; offset tag; multi-timestamp line |
| Manual lyrics | 4 lines spread over track and followed `currentTime` |
| MP3 | invalid file → readable error and old track kept; valid file → title from filename, demo lyrics cleared; volume slider |
| Artwork | upload, zoom + drag pan, applied to stage and preview CD, spins with disc, replace resets position, reset restores default, invalid image → error |
| Templates | 3-, 4-, 5-photo flows; photo count = template; too few uploaded photos → message |
| Upload fallback | 3 photos for the 3-photo template → result, camera never started |
| Retake | resets dashes/stage/URLs and restarts the camera; Esc stops session and releases camera |
| Errors | camera blocked/unavailable → error UI with options; missing template overlay → fallback + notice; no uncaught errors |
| Layout | no horizontal overflow and main buttons inside the viewport at 1366×768, 820×1180, 390×844, 360×800, 844×390; setup "next/begin" visible in all |
| Visual vs reference | 50 % overlay of our 1918×826 landing on the reference screenshot: polaroid, CD and start pill coincide within a few pixels (header text offset corrected afterwards). Colours, grain, fonts and the printed label are close but **not pixel-identical** |

## Song template library (1.1.0) — what was run
Chrome headless + Playwright, Range-capable server, 65 checks, all passed:
- For each of the 3 songs: correct audio file, matching cover on the disc, title/artist, lyric count, card selected (only one), audio plays; paused seek to first/middle/last line shows the right line; during live playback the shown line equals the line for `audio.currentTime`; pause holds the line; resume continues.
- Same-timestamp pair in "Neon Hour" shows both lines together. Replay after the song ended restarts correctly.
- Switching songs leaves no stale audio or lyrics. Four fast clicks in a row: the last card wins everywhere, no card stuck in loading.
- Failure injection (response overridden in the browser): LRC without timestamps, LRC 404, cover 404, audio 404 → message shown and track, lyrics, artwork and selected card unchanged; a later good click works and clears the message.
- Custom MP3 after a template: card deselected, template lyrics and artwork removed. "use demo track": demo lyrics return. Editing the title keeps the template selected. No leftover blob URLs.
- A real booth session with a template: lyrics ticker followed the audio, CD spinning, cover on the disc.
- Regression: unit tests, 34 functional checks, full capture → result → PNG/JPG flow at 1440×900 and 390×844, layout checks at 5 viewport sizes (no overflow; setup buttons visible).
- Fixed during testing: the gallery widened the setup sheet on phones (cards were cut off) → gallery is now sized independently and scrolls inside itself.

## Sticker & emoji editor (1.2.0) — what was run
Chrome headless + Playwright (desktop mouse; phone emulation with touch events sent through the DevTools protocol), 47 checks, all passed:
- Panel opens on the result screen, strip and panel fit without overlap (1440×900, 844×390, 820×1180, 360×640, 390×844).
- Place built-in sticker, emoji (typed family/skin-tone/symbol/text and picker), independent items; drag, handle resize+rotate, select / deselect, forward / back / duplicate / delete (button, × handle).
- Personal stickers: png, webp, jpg and safe svg accepted; non-image, txt, 8×8 px, 9 MB and a script-containing SVG rejected with a message; reuse without re-upload; persisted after reopening the page (IndexedDB); delete.
- Export: with no decorations the download is byte-identical to the original strip; with decorations the PNG matches a screenshot of the on-screen strip (mean difference <6/255 after scaling), differs from the plain strip, JPG works, layer order changes the exported picture.
- Phone emulation: touch drag moves an item without scrolling the page, touch handle works, tap × deletes, download works, *take again* clears decorations, no console errors.
- Regression: unit tests (46 checks), 34 functional checks, full capture → result → PNG/JPG at 1440×900 and 390×844, layout checks, song library 65 checks.
- Found and fixed while testing: handles covered tiny items on narrow strips (default sizes enlarged, *hide list* added).

## Not tested / limits (please check these yourself)
- **Real phones**: iPhone Safari and Android Chrome (real camera, audio unlock, safe areas, share sheet). Mobile checks were Chromium viewport emulation only.
- Safari, Firefox, Edge desktop.
- A real face on the camera (the fake test pattern was used), front/back camera switching (needs 2 cameras), orientation change on a device.
- Web Share with files (Chromium headless reports it unsupported, so only the "hidden when unsupported" path ran).
- Real MP3s other than the generated demo; very large files; LRC files from other tools beyond the cases in the unit tests.
- Performance was **not measured** (no profiler run). Design choices: transforms only for animation, one rAF loop only while playing, canvas rendering in one pass per strip.
- `prefers-reduced-motion` and keyboard-only navigation were implemented but not tested.
- 1440×900 landing/welcome and the 1366×768 flow: screenshots reviewed for layout; the full flow was run at 1440×900.
- Reference parts unobserved (hover states, exact timings, share/save-image/take-again of the original, original mobile layout) were designed by us and are labelled in `docs/RECONSTRUCTION_SPEC.md`.
- Song library: not tried on real phones/Safari/Firefox; autoplay after a card tap depends on the browser (if blocked, press play); the 3 songs are short synthesized samples (~40 s), not full-length tracks; long songs and slow networks were not tested (a card gives up after 12 s with a message); lyrics from other LRC tools only covered by unit tests; keyboard arrows in the gallery were implemented but not tested.
- Sticker editor: not tried on real iPhone/Android, Safari or Firefox (emoji look depends on each device's emoji font, so an emoji in the downloaded file uses the font of the device that exports it); touch checks used emulated touch events; pinch-to-zoom/rotate with two fingers is not implemented (use the corner handle); no undo; IndexedDB in some private-browsing modes is unavailable (personal stickers then last only until the page closes, and a note says so); 5-photo strips are narrow on phones, so decorations are small there unless you use *hide list*.
- Not deployed.

## Known issues / notes
- Opening `index.html` by double-click (file://) blocks JavaScript modules in some browsers; use Live Server.
- If an MP3 cannot be seeked (server without Range support) lyrics will not jump on seeking; Live Server and Vercel support Range.
- The disc artwork replaces the printed label while shown (by design).
