/**
 * AFTERGLOW — app.js
 * Entry point: creates the stage CD, loads the demo track, wires the buttons.
 * Flow:  welcome -> (setup sheet) -> booth -> developing -> result -> welcome
 */
import * as store from './state.js';
import * as music from './music.js';
import * as lyrics from './lyrics.js';
import * as disc from './disc.js';
import * as setup from './setup.js';
import * as booth from './photobooth.js';
import * as result from './result.js';
import * as camera from './camera.js';
import * as stickerEditor from './sticker-editor.js';
import * as urls from './media-urls.js';
import { toast } from './ui.js';

const $ = (id) => document.getElementById(id);

/* screen -> <body data-screen> */
store.on('screen', (s) => { document.body.dataset.screen = s; });

/* music button in the top-right corner */
const musicBtn = $('music-btn');
store.on('playback', (p) => {
  musicBtn.setAttribute('aria-pressed', String(p.playing));
  musicBtn.setAttribute('aria-label', p.playing ? 'Pause music' : 'Play music');
  $('music-btn-label').textContent = p.playing ? 'pause' : 'play';
});
musicBtn.addEventListener('click', () => music.toggle());

/* session number in the polaroid caption */
store.on('session', (s) => { $('session-no').textContent = String(s.no).padStart(2, '0'); });

/* demo lyrics (original lines, shipped with the project) */
async function loadDemoLyrics() {
  try {
    const res = await fetch('assets/music/afterglow-demo.lrc');
    if (!res.ok) throw new Error(res.status);
    const r = lyrics.setLRC(await res.text());
    if (r.ok) store.update('lyrics', { source: 'demo' });
  } catch { /* opened without a server (file://): demo lyrics are skipped, everything else works */ }
}

/* start a camera session (called from the sheet's "begin" button = a user tap) */
function beginSession() {
  // Audio must be started synchronously inside the tap, before any await, or browsers block it.
  if (music.audio.src) { music.audio.currentTime = 0; music.play(); }
  booth.begin();
}

disc.init();
disc.createCD($('cd-slot'));
music.initVolume();
music.loadDemo();
loadDemoLyrics();
booth.init();
stickerEditor.init();
result.init({
  onAgain: () => { beginSessionAgain(); },
  onClose: () => booth.closeSession(),
});
setup.init({ begin: beginSession, uploadPhotos: (files) => { if (music.audio.src) { music.audio.currentTime = 0; music.play(); } booth.beginUpload(files); }, loadDemoLyrics });

function beginSessionAgain() { if (music.audio.src) { music.audio.currentTime = 0; music.play(); } booth.again(); }

$('start-btn').addEventListener('click', () => setup.open('strip'));
$('customize-btn').addEventListener('click', () => setup.open('disc'));

/* camera must never stay on in the background */
document.addEventListener('visibilitychange', () => { if (document.hidden && store.get('screen') !== 'booth') camera.stop(); });

/* tiny hook for tests / debugging in the console */
window.__afterglow = { store, music, lyrics, result, booth, setup, urls, stickers: stickerEditor };
