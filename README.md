# AFTERGLOW ✷

An interactive, customizable **music photobooth**. Put your own artwork on the disc, play your own MP3 with synced lyrics, pick a photo-strip design, take the photos, and save the strip.
Everything happens **in your browser**: photos, music, artwork and lyrics are never uploaded.

## Run it (VS Code + Live Server)

1. Open the `AFTERGLOW` folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` → **Open with Live Server**.

> Use Live Server (or Vercel), not a double-click on `index.html`: the page uses JavaScript modules, and the camera only works on `http://localhost` or `https://`.

Check that the logic works: open `tests.html` with Live Server. It should say **ALL PASSED**.

## How to use

1. **start ✷** → choose a strip → **begin**. Allow the camera when the browser asks.
2. A 3-second countdown runs before each photo. The number of photos comes from the strip you picked.
3. Watch the strip develop, then optionally **decorate ✦** (stickers and emoji, see below), then **save this strip** (PNG or JPG), **share** (where supported), **take again** or **close**.
4. **customize** (top right) opens the setup first:
   - **01 disc**: upload artwork, drag to reposition, zoom, replace or reset.
   - **02 music**: pick a **ready-made song** (title, artist, cover and synced lyrics load in one click) or upload an MP3, set title/artist, preview with play/seek/volume, add lyrics:
     - *type lyrics*: one line per row, spread evenly across the song;
     - *upload .lrc*: timestamped lyrics that follow the audio exactly (seek and pause work).
   - **03 strip**: pick a template (3, 4 or 5 photos), set the timer, or **upload photos instead** of using the camera.

The CD spins only while music is really playing.

## Sticker & emoji editor

On the result screen press **decorate ✦**. Pick a sticker (or the *emoji* tab), then drag it on the strip. Tap a decoration to select it: drag to move, the **↻** corner handle rotates and resizes, **×** deletes; *duplicate / forward / back / delete* are in the toolbar. **hide list** gives the strip more room on phones. **done** closes the editor; **save** / **share** then include everything you added (PNG and JPG).

- **Emoji**: type or paste anything (emoji combos, skin tones, symbols, plain text) and press add, or tap one in the picker.
- **Your own stickers**: *upload sticker* (PNG, WebP, JPG or SVG, up to 8 MB, 16–8000 px). They are shrunk to 1024 px, kept in this browser (IndexedDB) and marked *mine*; the × on a card removes it. SVGs are rejected if they contain scripts and are converted to PNG, never stored as SVG.
- **Built-in stickers**: put the image in `assets/stickers/` (one folder, no sub-folders) and add one line to `js/stickers.js`: `{ file: 'my-sticker.png', name: 'my sticker' },`. That is all; the site is static, so folders are not scanned automatically.

## Add a ready-made song (song template)

Everything is in `js/songs.js` (the only file you edit):

1. Create a folder `assets/songs/my-song/` and put in it `audio.mp3`, `cover.jpg` (square, 800×800 or larger) and `lyrics.lrc` (lines like `[00:12.50]first line`).
2. Copy one block in the `SONGS` list of `js/songs.js` and change `id` (unique, no spaces), `title`, `artist`, the three paths and, if you want, `attribution`.
3. Save and refresh. A new card appears in **customize → 02 music**. No HTML, CSS or other JavaScript changes.

Notes: `lrc` and `attribution` are optional; only use music, artwork and lyrics you have the right to use (the three included songs are original and CC0). Two lines with the same timestamp show together (for example a lyric and its translation). If a file is missing or the `.lrc` has no timestamps, AFTERGLOW shows a message and keeps the current song, artwork and lyrics unchanged.

## Add your own strip template

Open `js/templates.js` and add one object to `TEMPLATES` (the fields are explained at the top of the file). Everything else (gallery card, number of photos, export) adapts automatically.
To use artwork you designed (for example from your Pinterest inspiration, only if you have the right to use it): export a **transparent PNG** with the same width × height as the template, put it in `assets/templates/`, and set `image: 'assets/templates/your-file.png'`. If the file is missing the app falls back to the generated design.

## Folder map

```
index.html        page
css/              main.css (stage) · setup.css (sheet) · result.css (developing/result)
js/               see docs/AFTERGLOW_ARCHITECTURE.md
assets/fonts      Courier Prime + Inter (SIL Open Font License)
assets/music      demo track + demo lyrics (original, made for this project)
assets/stickers   built-in stickers (list: js/stickers.js)
assets/songs      ready-made songs: one folder each with audio, cover, lyrics (list: js/songs.js)
docs/             reference analysis, spec, architecture, plan
tests.html        unit tests
CHANGELOG.md  TEST_REPORT.md
```

## Deploy to Vercel (when you want to)

It is a static site: push the folder to GitHub, import the repo in Vercel, framework preset **Other**, no build command, output directory = project root. Not done for you.

## Privacy

No server, no analytics, no external requests (fonts are bundled). The camera is requested only after you press **begin** and is switched off when the session ends. Uploaded files become temporary `blob:` URLs that are released when replaced or when you close the strip. Only the music volume is saved in `localStorage`.

## Credits and licences

Fonts: Courier Prime and Inter, SIL OFL 1.1 (licence files in `assets/fonts`). Demo music and lyrics, the built-in stickers, and the three song templates (audio, covers, lyrics): original, synthesized for AFTERGLOW, CC0. Visual composition is an independent reconstruction inspired by the PRIMA photobooth; no PRIMA code, text or image assets are used.
