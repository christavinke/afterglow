/**
 * AFTERGLOW — songs.js   (THE SONG TEMPLATE LIST)
 *
 * This is the ONLY file you edit to add a ready-made song to the gallery.
 *
 * HOW TO ADD A SONG (3 steps)
 *   1. Make a folder  assets/songs/<your-id>/  and put three files in it:
 *        audio.mp3    the song
 *        cover.jpg    square artwork for the CD (800x800 or more; .png/.webp also fine)
 *        lyrics.lrc   timed lyrics, e.g.  [00:12.50]first line
 *   2. Copy one block below, paste it at the end of the list, change the values.
 *   3. Save and refresh. No HTML, CSS or other JavaScript needs to change.
 *
 * FIELDS
 *   id           unique, short, no spaces (letters, numbers, dashes). Must not repeat.
 *   title        shown on the card and printed on the CD.
 *   artist       shown on the card and printed on the CD.
 *   audio        path to the audio file.                         (required)
 *   art          path to the cover image.                        (required)
 *   lrc          path to the .lrc lyrics file.                   (optional — leave out for a song without lyrics)
 *   attribution  credit / license text, shown under the gallery. (optional)
 *
 * Paths are relative to index.html and must point at files on THIS site
 * (the browser can only read the timing of local files reliably).
 *
 * A song with a missing or broken file is skipped when selected: AFTERGLOW shows
 * a message and keeps whatever song and lyrics were playing before.
 */
export const SONGS = [
  {
    id: 'a-couple-minutes',
    title: 'A Couple Minutes',
    artist: 'Olivia Dean',
    audio: 'assets/songs/a-couple-minutes/audio.mp3',
    art: 'assets/songs/a-couple-minutes/cover.jpg',
    lrc: 'assets/songs/a-couple-minutes/lyrics.lrc',
    attribution: 'This is good....',
  },
  {
    id: 'my-moon-my-man',
    title: 'My Moon, My Man',
    artist: 'FINNEAS',
    audio: 'assets/songs/my-moon-my-man/audio.mp3',
    art: 'assets/songs/my-moon-my-man/cover.jpg',
    lrc: 'assets/songs/my-moon-my-man/lyrics.lrc',
    attribution: 'You might love this one.....',
  },
  {
    id: 'street',
    title: 'Street',
    artist: 'Doja Cat',
    audio: 'assets/songs/street/audio.mp3',
    art: 'assets/songs/street/cover.jpg',
    lrc: 'assets/songs/street/lyrics.lrc',
    attribution: 'Dayummm...',
  },
  {
    id: 'nicole',
    title: 'Nicole Kidman',
    artist: 'Adéla',
    audio: 'assets/songs/nicole/audio.mp3',
    art: 'assets/songs/nicole/cover.jpg',
    lrc: 'assets/songs/nicole/lyrics.lrc',
    attribution: 'Dayummm...',
  },
];
