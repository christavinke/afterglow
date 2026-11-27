# REFERENCE_ANALYSIS.md — PRIMA photobooth (reference for AFTERGLOW)

Status: Stage 1 reconnaissance. No project files were modified.

## 0. Evidence actually available (read this first)

| # | Source | What I could do with it | Limitation |
|---|---|---|---|
| E1 | Live site `https://maddykim-prima-photobooth.vercel.app/` | Fetched through a text-extraction tool. It returned only: page title "PRIMA photobooth", viewport meta `width=device-width, initial-scale=1, viewport-fit=cover`, and visible text "PRIMA photobooth", "PRIMA photobooth no. 01", "start ✷". | I could **not** open it in a browser. No DOM, computed styles, network list, CSS/JS, fonts, breakpoints or hover states were observable. A direct shell request to the host was refused (allowlist). The extractor listed no script/stylesheet/image URLs; I cannot confirm whether that means none exist or the tool stripped them. |
| E2 | Screenshot (1834×~790 viewport, Windows, Chrome, 11/24/2026) | One state: camera live, countdown "3" over the polaroid. Pixel estimates possible. | One state, one viewport. Header text is clipped at the top-left. |
| E3 | Phone video of a MacBook, 720×1280, 18.1 s, with audio | Frames extracted at 1 fps. Shows the capture → strip → result sequence. | Filmed off a screen at an angle, so colors and sizes are distorted. The browser path bar reads `…/prima-photobooth/index.html`, so this was a **local copy**, which may differ from the live Vercel site. Hover and timing are only approximate. |
| E4 | Existing AFTERGLOW ZIP | Read all HTML/CSS/JS. | Phase-1 visual shell only. |

Per the brief, I am not inventing what E1 would have shown. Anything marked **UNKNOWN** below needs a browser session or a screen recording from you.

Confidence labels: **Observed** (seen directly), **Inferred** (reasonable reading of what was seen), **Unknown**.

---

## A. Screen inventory

### A1. Landing (Observed text only, E1)
- Purpose: entry. Visible text: "PRIMA photobooth" (title/header), "PRIMA photobooth no. 01" (caption), "start ✷" (the start control).
- Layout, visuals, whether the CD and polaroid already show before Start: **Unknown** from E1. E3 and E2 show the composition after Start, so the landing probably shares it (Inferred).
- Exit: pressing "start ✷" (Inferred; click result not verified).

### A2. Live capture ("booth") screen (Observed, E2 + E3)
- Purpose: take the photos. Not a separate page: the same stage, with the polaroid acting as the viewfinder.
- Elements:
  - Full-viewport dark-red background with fine vertical stripes.
  - Small monospace header at top-left, wide letter-spacing, reading "…MA photobooth" (clipped; presumably "PRIMA photobooth").
  - A cream polaroid-style card, slightly tilted/offset, containing a **live, desaturated (grayscale/sepia) camera feed**, with caption "PRIMA photobooth no. 01" in spaced monospace.
  - A large white sans numeral (the countdown) centered over the feed (E2 shows "3", E3 frame 1 shows "1").
  - A rotating cream compact disc partly behind the polaroid, offset right, cropped by the top edge of the viewport. Printed label type: "PRIMA ✷ photobooth", "NO. 05", "NOV 2026", small curated/credits text.
  - Below: one line of lowercase typewriter-style text (a lyric line, changing over time) and **five short horizontal dashes** under it (progress, Inferred, see D).
- Controls: none visible during capture.
- Entry: after start. Exit: after the final shot.

### A3. Shutter / transition moment (Observed, one frame)
- E3 frame 13 shows the polaroid washed out toward white and the whole stage lighter. Inferred: shutter flash at capture.

### A4. Strip "developing" (Observed, E3 frames 16–17)
- A tall **lace/doily-bordered photo strip** appears where the polaroid was, left of the CD. It starts empty (frame 16) and then shows **five stacked frames** (frame 17). A tiny caption below reads approximately "developing your strip." (low-res, partially legible).
- The polaroid is no longer visible in these frames.

### A5. Result screen (Observed, E3 frame 18)
- Background dims to deeper maroon with a translucent, enlarged, blurred CD ghost behind.
- The finished vertical strip (five frames, cream border; lace not visible in this crop) sits left of center.
- Two pill buttons to its right: **"save this strip"** (filled cream) and **"close"** (outlined). The cursor was over "close".
- Exit: "close" (destination not observed; Inferred: back to A1/A2).

### States named in the brief but NOT observed
"Share", "save image", "take again": none appear in E2/E3. **Unknown.** They may exist on the live site (E1) or in another version. Do not assume they work.

---

## B. Interaction inventory

| Element | Initial state | User action | Observed result | Confidence |
|---|---|---|---|---|
| "start ✷" | Visible on landing (E1 text) | Click | Not observed. Camera/countdown is already running in E2/E3, so Start presumably triggers permission + countdown | Inferred |
| Camera permission | n/a | n/a | Not observed. E2/E3 start with the feed already live | Unknown |
| Polaroid live feed | Live B&W/sepia | Passive | Mirrors the user; a countdown numeral overlays it | Observed |
| Countdown numeral | Hidden/visible per shot | Automatic | Large white digit over feed ("3", "1" seen). Digits 3→2→1 inferred | Observed (3, 1) / Inferred (sequence) |
| Capture | n/a | Automatic after countdown | Polaroid whitens briefly; five shots end up in the strip | Inferred |
| Lyric ticker | One line shown | Passive | Line changes about every 3–4 s during the video | Observed |
| Five dashes | One may be highlighted | Passive | Probably a progress indicator for shots or lyrics. Which one is **Unknown** (they look equal at this resolution) | Unknown |
| CD | Rotating | Passive | Continuous rotation, label text readable at different angles in E3 | Observed |
| Strip reveal | Empty lace strip | Automatic | Photos populate, caption "developing your strip." | Observed |
| "save this strip" | Visible on result | Click | Not observed (likely downloads an image) | Unknown |
| "close" | Visible on result | Click | Not observed; the cursor is on it in the last frame | Unknown |
| Hover/active states | n/a | n/a | Not observable | Unknown |
| Share / save image / take again | n/a | n/a | Not seen anywhere | Unknown |

## C. Visual inventory

Measurements are estimates from E2 (1834 px wide capture), not from the DOM.

- **Background**: saturated crimson to deep maroon, with a fine vertical pinstripe (stripe period ≈ 4–6 px) and darker vignette toward the edges. In E3 it reads brighter red (camera exposure). Likely CSS repeating gradient or a tiled image (Inferred).
- **Palette** (eyeballed): background ≈ `#5a0f1c`–`#7a1424` striped; polaroid paper ≈ `#efe6d6`; CD ≈ `#ede8dc`; CD outer rim lilac-gray; ink black/charcoal; countdown white. Exact values: Unknown.
- **Typography**: all UI text is a **typewriter-style monospace** with wide letter-spacing, lowercase for lyrics/caption. The CD label mixes bold slab "PRIMA" with typewriter text. The countdown uses a heavy sans numeral. The actual font files: **Unknown**.
- **Polaroid** (E2): ≈ 400 × 515 px at x 675–1075, y 40–555. Photo window ≈ 355 × 425 px inset ≈ 20 px at top/sides, with a thicker bottom caption margin (~70 px). Slight rotation (≤2°). Soft drop shadow.
- **CD** (E2): center ≈ (1145, 255); right edge at x ≈ 1418 → radius ≈ 270 px, diameter ≈ 540 px. Hub hole ≈ 60 px dia., translucent ring ≈ 130 px, black data band ≈ 200 px dia. Top of the disc is cropped by the viewport. It sits behind the polaroid, offset right about 40% of its width.
- **Lyric line**: centered under the polaroid, ≈ 26 px type (E2), cream on dark red. Five dashes ≈ 80 px wide each, 1–2 px thick, ≈ 12 px gap, centered, ≈ 50 px below the lyric.
- **Strip** (E3): aspect ≈ 1 : 4.6 in the result frame; lace scalloped border on both sides at the "developing" stage; frames are sepia/B&W portraits with a cream gutter.
- **Buttons**: pill-shaped, monospace lowercase; one filled cream with dark text, one transparent with a cream outline. Size ≈ 130 × 28 px in the video (scale uncertain).
- Border radius, exact shadows, modal dimensions: **Unknown** (no modal observed; the result is a full-stage overlay).

## D. Animation inventory

| Element | Trigger | Description | Duration / easing | Loop | End state | Confidence |
|---|---|---|---|---|---|---|
| CD | Always (E2/E3) | Continuous rotation | Period Unknown (not measured from frames; text orientation changes between 1-s frames, so it is slow-to-medium) | Infinite | n/a | Observed / timing Unknown |
| Countdown digit | Each shot | Numeral over feed | ≈ 1 s per digit (Inferred) | Per shot | Hidden | Inferred |
| Shutter flash | Capture | Polaroid/stage whitens | < 1 s (estimate) | Per shot | Normal | Inferred |
| Lyric ticker | Time | Line replaced by next line | Fade/typewriter? Unknown | Continues | n/a | Observed (change) |
| Lace strip appear | After last shot | Strip enters at left of CD; fills frame by frame | ≈ 2–3 s (estimate) | Once | Filled | Observed |
| Result transition | After developing | Stage dims, CD blurs, strip repositions, buttons appear | ≈ 1–2 s (estimate) | Once | Static | Observed |

All durations are estimates. 1 fps frames cannot resolve easing.

## E. Asset inventory

| Asset | Observed? | Reuse decision |
|---|---|---|
| Red pinstripe background | Look only | Recreate independently (CSS repeating gradient) |
| Polaroid frame | Look only | Recreate in CSS |
| CD with printed typographic label | Look only | Recreate as SVG/CSS with AFTERGLOW branding. Do not copy the PRIMA wordmark or text |
| Lace strip border | Look only | Draw our own scalloped border (SVG mask) |
| Fonts | Unknown | Pick open-license (OFL) typewriter faces, e.g. Courier Prime, Special Elite, Cutive Mono (Inferred match, not verified) |
| User's `red-curtain.jpg` (in ZIP) | n/a | Your own photo, 736×552: too low-res for full-bleed, and a curtain photo does not match the reference's pinstripe |
| Lyrics shown in E3 | Yes | They are a third-party song's lyrics. AFTERGLOW should only display lyrics the user supplies, never bundle them |
| Music in E3 audio track | Present | Not extracted or reused |

Nothing was downloaded from the original site. "Can legally reuse" for any original asset: **none confirmed**. Treat all as recreate-only.

## F. Responsive inventory

- Desktop wide (E2): composition as above.
- Phone footage (E3): the video is *of a laptop*, not of a phone layout.
- Tablet and mobile layouts of the original: **Unknown.** The viewport meta (`viewport-fit=cover`) suggests it was built to work on phones with notches (Inferred). Do not assume mobile is a scaled desktop layout; it needs observation. Request: screenshots of the live site at ~390 px and ~820 px widths.

## G. Inconsistencies and open points

1. **Photo count**: the reference strip shows **five** frames (E3 f17–f18; five dashes in E2). Your locked agreement for AFTERGLOW's default template is **four**. Not resolved; see the approval questions in the summary.
2. **E3 is a local copy**, which may differ from the live site.
3. Existing AFTERGLOW uses a three-column layout, player bar and modal. The reference is a single centered stage with no player chrome. See RECONSTRUCTION_SPEC.md §1.
4. Share / save image / take again: unobserved.
5. Whether music plays during capture: the video has an audio track and the lyric ticker advances, which suggests a song plays (Inferred). Not verified.

## H. What I need to close the gaps

- A screen recording of the **live** site from Start to Close, including the landing screen and hover on buttons.
- One screenshot each of landing, result and the share/save UI, at ~390 px, ~820 px and ~1440 px widths.
- Optional: DevTools "Computed" values for the polaroid, CD and background if you can copy them.


---

# ADDENDUM — 2026-11-25 (new evidence)

Two further screenshots were supplied. They are now the **primary** measurement source for desktop.

| # | Source | Observed |
|---|---|---|
| E5 | Landing screenshot, **1918 × 826** viewport | The real landing/welcome state. Header "PRIMA photobooth" at top-left (x≈38, y≈44, small spaced monospace). Polaroid at x 760–1160, y 78–594 (**400 × 515**), rotated about −0.7°, centered horizontally in the viewport. Live (grayscale, soft) camera image inside; overlay text "press start when you're ready"; caption "PRIMA photobooth no. 01". CD behind it: center ≈ (1231, 294), diameter ≈ 548, right edge x ≈ 1505. Black data band ≈ 200 px, translucent hub ring ≈ 125 px, hole ≈ 55 px. A cream pill button "start ✷" at x 850–1070, y 635–698 (220 × 64), dark-maroon bold monospace text. Background: fine vertical crimson pinstripes with vignette. |
| E6 | Strip screenshot, **1080 × 1920** viewport | The developed strip inside a **lace frame**: cream, scalloped (3 scallops top and bottom), halftone-dot lattice band, dotted/solid inner rule lines, 3 maroon rosettes on each scalloped end. Frame ≈ 460 × 1540; inner cream strip ≈ 224 × 1300 with **five** photos (≈ 204 × 246 each, ≈ 6 px gaps), small footer text "PRIMA photobooth" on the strip. CD label visible behind it, partly covered. A footer "PRIMA photobooth" is centered at the bottom of the page. |

New facts that change earlier [UNK] items:
- Landing = the composition itself with a start pill under the polaroid (was Unknown).
- The "start ✷" pill sits where the lyric line and dashes appear during the session (inferred from E3 + E5 positions).
- CD printed label text (E5/E6): "PRIMA ✷ photobooth", "NO. 05" in an outlined pill, "NOV 2026", a quoted title with an underline, "SIDE A", "RUN TIME: 00:00:15", a final tagline line.
- Lace is a decoration of the developing/result presentation, and the "save" result in E3 shows a plain strip, so **the lace is not part of the exported image** (inference).

Still unknown after E5/E6: hover states, exact animation timings, real behaviour of share / save image / take again, mobile layout of the original (the user reports it is broken), what the five dashes mean.
