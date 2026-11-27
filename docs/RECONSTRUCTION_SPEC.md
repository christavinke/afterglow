# RECONSTRUCTION_SPEC.md — AFTERGLOW

Evidence tags: **[OBS]** direct observation (screenshot/video) · **[EST]** pixel estimate from screenshot · **[INF]** reasonable inference · **[REQ]** user requirement from the brief · **[UNK]** unknown, needs confirmation.
Source documents: REFERENCE_ANALYSIS.md (E1–E4).

## 1. Key decision: the existing layout must change

The existing Phase-1 page has a header wordmark, three columns (lyrics, CD+photo, photobooth entry), a bottom music-player bar and a photobooth modal. The reference has none of that chrome: one centered stage with polaroid + CD, one lyric line, five dashes, and the camera lives *inside* the polaroid [OBS]. Per the brief's priority order (live site > video > screenshots > existing code), the reference wins. So `index.html` and most of `main.css` get restructured; JS patterns are reused.

## 2. Page structure

Single page, one `<main class="stage">`, with screens switched by a `data-screen` attribute on `<body>` (no page reloads) [INF].

```
body[data-screen="welcome|personalize|templates|booth|developing|result"]
├─ header.brand             small monospace wordmark, top-left            [OBS]
├─ main.stage
│  ├─ figure.polaroid       viewfinder / poster photo / caption           [OBS]
│  ├─ div.cd                rotating disc behind polaroid                 [OBS]
│  ├─ div.lyrics            one line + 5 progress dashes                  [OBS]
│  └─ button.start          "start ✷"                                     [OBS text]
├─ section.personalize      drawer/overlay (AFTERGLOW addition)           [REQ]
├─ section.templates        gallery overlay (AFTERGLOW addition)          [REQ]
├─ section.strip-stage      lace strip + "developing…" caption            [OBS]
└─ section.result           dim scrim, strip, [save this strip] [close]   [OBS]
```
Personalize and templates are **overlays on the same stage**, not new pages, so the reference composition stays visible behind them [REQ: "do not let customization panels dominate"].

## 3. Layout specifications

Desktop reference at ~1834 px wide [EST]:
- Polaroid ≈ 400×515, center-left of the viewport, rotation ≤ 2° [EST/INF].
- CD diameter ≈ 540, center ≈ 1145,255; ~60% overlapped by polaroid's right side; top cropped by viewport [EST].
- Lyric line ≈ 50–60 px below polaroid, centered on the polaroid; dashes ≈ 50 px below it [EST].
- Use `vmin`-based sizing (`--unit: min(1vw, 1.6vh)`) so the composition scales, rather than fixed px [INF].

Mobile/tablet: **[UNK]**. Proposed (to be validated once reference screenshots exist): stack polaroid over CD (CD peeks from behind at right/bottom), lyric and dashes beneath, buttons at thumb reach, safe-area padding (`env(safe-area-inset-*)`) since the reference sets `viewport-fit=cover` [E1].

## 4. Component hierarchy and responsibilities

| Component | Module | Notes |
|---|---|---|
| Stage composition | `reference-layout.js` (optional) + CSS | Only if layout needs JS; otherwise CSS only |
| Disc | `disc.js` | Artwork on label, rotation bound to audio events |
| Music | `music.js` | `<audio>` element, object URL, volume, seek, time |
| Lyrics | `lyrics.js` | Manual list, LRC parse, active-line from `audio.currentTime` |
| Templates | `templates.js` | Registry + gallery UI |
| Camera | `camera.js` | getUserMedia, device switch, stop tracks |
| Booth | `photobooth.js` | Countdown, capture loop, state machine |
| Strip render | `canvas.js` | Template-driven composition + export |
| Orchestration | `app.js` | Screen routing, shared state |

## 5. Application states (proposed, adapted to observation)

```
welcome ──start──▶ personalize (optional, skippable) ──▶ templates ──confirm──▶ camera-permission
camera-permission ──granted──▶ camera-ready ──auto/tap──▶ countdown ──▶ capturing ──┐
      │denied/unavailable ▶ error (retry | upload photos instead)                    │
      └────────────────────────────── repeat per slot ◀───────────────────────────────┘
last slot ──▶ developing ──▶ preview/result ──save──▶ (stay)   ──retake──▶ camera-ready (state reset)
                                              ──close──▶ welcome (cleanup)
error ──▶ back to the previous screen
```
Observed in reference: capture→developing→result→close [OBS]. Observed order of welcome/start/permission: **[UNK]**; the rest are product decisions [REQ].

Open question on **flow order**: your brief puts Personalization and Templates *before* the camera. The reference goes Start → camera with no pre-steps [INF]. Proposal: Start opens a lightweight "setup" overlay (artwork, music, template) with defaults pre-selected so the user can press one button and match the reference's speed.

## 6. Interaction behavior

| Interaction | Spec | Evidence |
|---|---|---|
| Start | Opens setup (or goes straight to camera when defaults accepted). Camera permission requested **only on this user gesture** | [REQ] |
| Countdown | Default 3 s, large white numeral centered over the viewfinder, 1 s per digit | [OBS 3, 1] / [INF] |
| Capture | Canvas grab from `<video>`, mirrored, grayscale/sepia filter in-preview to match reference; shutter flash on polaroid | [OBS look] / [INF flash] |
| Between shots | Brief pause (~1 s) then next countdown | [UNK] (set 1 s, tunable) |
| Developing | Lace strip enters, frames fill one by one, caption "developing your strip." | [OBS] |
| Result | Scrim over stage, strip + two pill buttons | [OBS] |
| Save | "save this strip" downloads PNG (JPG option in the secondary action) | [OBS label] / [REQ PNG+JPG] |
| Share | Web Share API with file when `navigator.canShare({files})`; otherwise hidden | [REQ]; original **[UNK]** |
| Retake / take again | Resets index, photos, revokes URLs, returns to camera-ready without reload | [REQ]; original **[UNK]** |
| Close | Stops camera, revokes URLs, returns to welcome | [OBS button] / [INF target] |
| Escape key | Closes overlays | [INF] |

## 7. Animation behavior

All values are estimates **[EST]**; calibrate by overlay once live-site video exists.
- CD: `rotate 360°` linear infinite. Reference rotates continuously [OBS]. **AFTERGLOW rule [REQ]**: rotation runs only while `audio` is playing (toggle `animation-play-state` from `play`/`pause`/`ended`). Initial period 12 s per turn (placeholder).
- Countdown digit: scale 1.15→1, opacity 0→1, 250 ms ease-out, hold, fade 150 ms.
- Flash: white overlay opacity 0→0.9→0, 180 ms.
- Strip entrance: translateX from right/left with opacity, 600 ms ease-out; frames fade in 300 ms staggered.
- Result: scrim opacity to 0.6 + CD blur, 500 ms.
- Respect `prefers-reduced-motion`: disable spin and slides [INF, accessibility].

## 8. Visual specification

- Background: dark crimson with 4–6 px vertical pinstripes via `repeating-linear-gradient`, vignette via radial gradient [OBS/INF]. The existing `red-curtain.jpg` (736×552) is **not** used as full-bleed (too small, different look) unless you want it kept as an alternative.
- Palette: keep your existing maroon tokens (`#481525`, `#70243B`, `#A34C61`, `#E8C9C5`, `#F5EBDD`) for UI; brighten the stage background toward the reference's crimson [OBS]; confirm with you.
- Type: typewriter monospace OFL font for stage text; heavy sans numerals for the countdown [OBS]. Existing Playfair/DM Sans stay only for the setup overlays if you want editorial contrast [INF]; confirm.
- Polaroid: cream paper, thicker bottom margin with caption "AFTERGLOW photobooth no. 01" (own branding) [OBS/REQ].
- CD: cream disc, black data band, translucent hub ring, printed typographic label. The label carries AFTERGLOW text, not PRIMA. Center label shows the **user artwork** clipped to a circle between hub and printed ring so it still reads as a CD, not a vinyl [REQ].
- Buttons: lowercase monospace pills, one filled cream, one outlined [OBS].

## 9. CD artwork (Feature 1) [REQ]

- Upload (`image/*`), preview on center label, drag-to-reposition + zoom slider (crop within circle), replace, reset to default.
- Artwork lives in a child element that rotates *with* the disc (same transform parent), so alignment stays correct during rotation.
- Render from `URL.createObjectURL`; revoke on replace/reset.
- Limit: reject non-images, warn above ~10 MB, downscale to ≤1024 px via canvas before display.

## 10. Music and lyrics (Feature 2) [REQ]

- MP3 via object URL; title, artist, optional cover; play/pause, volume, seek, elapsed/total.
- Manual lyrics: one line per row, displayed in order; mode = "advance with a tap/auto-spaced across duration" (user choice).
- LRC: parse `[mm:ss.xx]` (multiple timestamps per line, offset tag), sort, binary-search the active line on `timeupdate` and `requestAnimationFrame` while playing, always from `audio.currentTime`. Seeking and pausing work naturally. **No `setInterval` lyric timer** (the existing `lyrics.js` has one; it is replaced).
- Display: reference-style single typewriter line, optional faint previous/next lines.
- Where is the player UI? The reference shows **no player controls** [OBS]. Proposal: controls live in the setup overlay and in a minimal floating pill (play/pause + progress dashes) during the session. To be confirmed.
- Five dashes under the lyric: in AFTERGLOW they show **track/lyric progress** or **photo progress**; the reference's meaning is **[UNK]**.

## 11. Template gallery (Feature 3) [REQ]

- `templates/registry.js` exports an array of configs: `id, name, image, photoCount, width, height, slots[]`, plus optional `lace`/`border` flags.
- The gallery shows previews and "N photos". Selecting sets `state.template`; Confirm proceeds. Back returns.
- Booth reads `template.photoCount`; renderer reads `template.slots`. Nothing hardcoded.
- **Default template**: 4 photos per your agreement [REQ] vs **5 in the reference** [OBS]. Ship both: "Classic 4" (default) and "Reference 5" (matches the original). Needs your decision.
- Templates are drawn by us (SVG/PNG). Pinterest images are not downloaded. Placeholder templates are generated programmatically until you supply artwork.
- Missing template image: fall back to a plain generated border and show a notice.

## 12. Error handling

| Case | Behavior |
|---|---|
| Camera denied / unavailable / insecure context | Explain, offer "upload photos instead" (`upload.js`) |
| Camera lost mid-session | Pause, show retry |
| Invalid MP3 (`audio.error`, not audio/*) | Inline message, keep previous state |
| Invalid image | Inline message, keep default artwork |
| Invalid LRC | Parse what is valid, report skipped line count; if none, fall back to manual mode |
| Missing template asset | Fallback border + notice |
| Capture incomplete (closed early) | Discard, stop camera |
| Render failure | Message + retry button |

## 13. Privacy and resources [REQ]

Everything is local. No upload, no analytics. `getUserMedia` only after a click. Stop all `MediaStreamTrack`s on close/finish/`pagehide`. Revoke every object URL on replace/reset/close. No base64 in `localStorage`; at most small settings (volume, last template id).

## 14. Acceptance criteria (testable)

1. With defaults, Start → camera → N captures → result takes no additional clicks other than permission.
2. Side-by-side at the same viewport, polaroid/CD/lyric/dashes positions are within ±3% of the reference screenshot (E2) — measured by overlay, reported honestly.
3. CD rotation: running ⇔ `!audio.paused && !audio.ended`; verified by pausing, ending, seeking.
4. Uploaded artwork stays centered during rotation (screenshot at 0°/90°/180°).
5. LRC active line changes within one animation frame of `currentTime` crossing a timestamp; seeking backwards re-highlights correctly.
6. Photo count equals `template.photoCount` for templates with 3, 4 and 5 slots.
7. Retake leaves no stale photos, URLs or camera tracks; no reload.
8. PNG and JPG downloads open correctly and match the on-screen strip.
9. No network requests carry user media (DevTools check).
10. Layout usable at 390, 820, 1440 px widths.
11. Every [UNK] in this document is either confirmed, or the shipped behavior is labeled as our own decision.


---

# ADDENDUM — final decisions (2026-11-25)

Implemented in the delivered project. Tags as above. See CHANGELOG.md and TEST_REPORT.md.

| Decision | Choice | Evidence |
|---|---|---|
| Sizing | One unit `--u` (1 unit = 1 reference pixel from E5), scaled with `min(100vh/826, 100vw/1160)` on landscape | [EST from E5] |
| Landscape composition | Polaroid centered in the viewport, CD protruding right, pill/lyric/dashes under polaroid | [OBS E5] |
| Portrait composition (phones, upright tablets) | **New design**: polaroid ≤ 82 vw (max 520 px), disc rises behind it like a halo, ticker + button stack below, safe-area aware, bottom-sheet setup, strip on top with a 2×2 button grid | [REQ: better mobile]; own design |
| Flow | welcome → *start* opens setup sheet at the **strip** step (disc and music already have defaults; tabs allow going back) → *begin* → camera → capture → developing → result. A separate *customize* button opens the sheet at step 1 | [REQ]; own design |
| Photo count | Default template **4 photos**; "five frame" template reproduces the reference's five-frame strip; also 3-photo template; count always from `template.photoCount` | [REQ] / [OBS E6] |
| Five dashes | Show **photo progress** (one dash per photo of the chosen template) | [INF] meaning unknown in the original; own decision |
| Lyric line | Typewriter reveal (CSS clip-path steps). Shows lyric when present, otherwise a status text ("get ready", "photo 2 of 4") | [OBS typewriter look]; own design |
| Disc artwork | Image fills the printed face of the disc (between rim and black band), pan by drag/arrow keys + zoom 1–3×. Printed text is hidden while artwork is shown. Black band, hole and rim stay, so it still reads as a CD | [REQ]; "center label" interpreted as the printed label face |
| Cover art for the track | The disc artwork doubles as cover art (no separate cover upload) | own decision |
| Manual lyrics display | Lines are spread evenly over the track and follow `audio.currentTime` | own decision |
| Lace frame | Drawn in code (SVG); shown while developing for all templates (`lace:false` per template turns it off); not in the exported file | [OBS E6] / [INF] |
| Camera look | Live preview filtered grayscale/sepia; the same look is applied to the saved photos (per template `look`) | [OBS E2/E5] |
| Music on session start | Song restarts from 0:00 on *begin* so lyrics line up; plays through, CD spins only while playing | [REQ] |
| Branding | AFTERGLOW wordmark and label; no PRIMA text or assets | [REQ] |
| Fonts | Courier Prime (typewriter) + Inter 800 (countdown numerals), self-hosted, SIL OFL | [REQ] free fonts |
| Bundled audio | One original instrumental loop + 8 original lyric lines generated for this project (no third-party music or lyrics) | own decision |

Acceptance criteria 1–11 above: see TEST_REPORT.md for which were verified and which were not.
