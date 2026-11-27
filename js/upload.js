/**
 * AFTERGLOW — upload.js
 * Photo-upload fallback (used when the camera is blocked/unavailable, or by choice)
 * and the shared image-downscaling helper.
 */

/** Read an image File and return a JPEG Blob no larger than maxEdge px. Throws if it is not a readable image. */
export async function normalizeImage(file, maxEdge = 1600) {
  if (!file || !(file.type || '').startsWith('image/')) throw new Error('That file is not an image.');
  if (file.size > 25 * 1024 * 1024) throw new Error('That image is over 25 MB. Please choose a smaller one.');
  let bmp;
  try { bmp = await createImageBitmap(file); }
  catch { throw new Error('This image could not be read. Try a JPG or PNG.'); }
  const k = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close && bmp.close();
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not process that image.'))), 'image/jpeg', 0.9));
}

/** Turn selected files into exactly `count` photo Blobs. Returns { photos, error }. */
export async function photosFromFiles(files, count) {
  const list = [...files];
  if (list.length < count) return { photos: null, error: `This strip needs ${count} photos. You chose ${list.length}.` };
  try {
    const photos = [];
    for (const f of list.slice(0, count)) photos.push(await normalizeImage(f));
    return { photos, error: '' };
  } catch (e) {
    return { photos: null, error: e.message };
  }
}
