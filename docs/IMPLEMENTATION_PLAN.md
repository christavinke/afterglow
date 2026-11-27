# IMPLEMENTATION_PLAN.md  (status 2026-11-25)

| Phase | Scope | Status |
|---|---|---|
| 1 | Audit, backup, fonts, tooling, demo assets | Done |
| 2 | Reference composition (E5/E6 measurements) | Done; overlay-checked at 1918×826 (see TEST_REPORT) |
| 3 | Responsive: desktop, tablet, phone, short landscape | Done; verified at 5 viewports in Chromium |
| 4 | Music, lyrics (manual + LRC), CD artwork | Done |
| 5 | Template gallery (3, 4, 5-photo templates) | Done |
| 6 | Camera, countdown, capture, retake, upload fallback | Done (Chromium fake camera) |
| 7 | Strip render, developing animation, PNG/JPG, share | Done (share only where the browser supports file sharing) |
| 8 | QA and fixes | Done in headless Chromium; real iOS/Android/Safari/Firefox **not tested** |
| — | Deploy to GitHub/Vercel | **Not done** (needs your permission) |

## Still open / ideas
- Real-device test on iPhone Safari and Android Chrome (camera, audio autoplay, share sheet).
- Reference behaviours still unobserved: hover states, exact animation timings, original share/save-image/take-again, original mobile layout.
- Your own template artwork (PNG overlays) when you choose designs from Pinterest.
- Optional: lace frame as a per-template image, ID3 cover-art extraction, more looks.
