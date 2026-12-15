/* Sketches, drawn in Mazgaleste (editor.html). ✏ Schiță opens it on a new
   canvas and the drawing comes back as a picture at the caret; the ✎ on any
   picture in the preview opens it on that picture, and the drawing comes back
   over that picture. No library — docs/FEATURES.md § U. */

const skEl = id => document.getElementById(id);
const sk = { loading: false, hover: null };

/* Every picture token in the text, outside fenced code: ![alt](src "title")
   and ![[name.ext]] / ![[name.ext|…]] → {start, end, src, alt, embed}. */
function skImageTokens(text) {
  const out = [];
  let pos = 0, fenced = false;
  text.split('\n').forEach(line => {
    if (/^```/.test(line)) fenced = !fenced;
    else if (!fenced) {
      const re = /!\[\[([^\]|]+\.(?:png|jpe?g|gif|webp|svg|bmp|avif))(?:\|[^\]]*)?\]\]|!\[([^\]]*)\]\(([^)\s"]+)(?:\s+"[^"]*")?\)/gi;
      let m;
      while ((m = re.exec(line))) {
        out.push(m[1] !== undefined
          ? { start: pos + m.index, end: pos + m.index + m[0].length, src: m[1], alt: m[1].replace(/^.*\//, '').replace(/\.[^.]+$/, ''), embed: true }
          : { start: pos + m.index, end: pos + m.index + m[0].length, src: m[3], alt: m[2], embed: false });
      }
    }
    pos += line.length + 1;
  });
  return out;
}
// Does token `tk` render as the preview <img src="src">?
function skSameSrc(tk, src) {
  if (tk.src === src) return true;
  try { if (typeof resolveImageSrc === 'function' && resolveImageSrc(tk.src, false) === src) return true; } catch (e) {}
  return tk.embed && decodeURIComponent(src).endsWith(tk.src);
}
// The token behind a preview picture: the k-th <img> with that src ↔ the k-th token with it.
function skTokenFor(src, k) {
  const all = skImageTokens(editor.value).filter(tk => skSameSrc(tk, src));
  return all.length ? all[Math.min(k, all.length - 1)] : null;
}

function skLoadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
const skDgOpen = () => typeof dgIsOpen === 'function' && dgIsOpen();

/* A preview picture as a data: URL for the ticket: PNG, or JPEG when the PNG
   would not fit the browser's storage. Throws when the canvas may not read it
   (a file:// path, another site without CORS). */
const SK_BASE_MAX = 4e6;   // characters; sessionStorage holds about 5 million
function skPictureUrl(pic) {
  const long = Math.max(pic.naturalWidth, pic.naturalHeight) || 1, s = Math.min(1, 4096 / long);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(pic.naturalWidth * s)); c.height = Math.max(1, Math.round(pic.naturalHeight * s));
  c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height);
  const png = c.toDataURL('image/png');   // a tainted canvas throws here
  return png.length <= SK_BASE_MAX ? png : c.toDataURL('image/jpeg', 0.92);
}

/* ── Saving: one picture, one markdown undo step ──
   Like a pasted picture (handleEditorPaste, editor.js): with a 📁 folder and
   a saved chapter the PNG becomes a file beside the chapter and the markdown
   holds only its link; otherwise it is embedded as a data: URL. */
async function skStore(blob) {
  const home = pasteImageHome();
  const name = pasteImageFileName(blob, 'image').replace(/^img-/, 'schita-');
  let saved = null;
  try { saved = await pasteImageToFolder(blob, name, home); } catch (e) { saved = null; }
  if (!saved) return { src: await imageBlobToDataUrl(blob), saved: null };
  mdFolderImagePrime(saved.link, blob);   // the preview shows it at once
  return { src: saved.link, saved, dirs: [home.book, home.dir] };
}
// After the file is written: the NAS copy and the toast, as for a paste.
function skStored(r, msg) {
  if (r.saved && window.ScuLaNas && ScuLaNas.queue)
    ScuLaNas.queue(ScuLaFolder.subdir(), r.dirs, r.saved.name, r.blob, { copy: true });
  if (window.ScuLaFolder && (msg || r.saved)) ScuLaFolder.toast(msg || t('imageSaved', r.saved.path));
}
/* A drawing over a picture that is already a file in the folder
   (`Capitol/x.png`) is written over that file, in the file's own format, and
   the text stays as it is. A picture not in the folder (data:, a web link,
   a file that is not there) or in a format the canvas cannot write gets a
   new file instead (skStore). */
const SK_OVERWRITE_TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
function skOverwriteType(src) {
  if (!wbFolderMode() || !mdFolderImageKey(src)) return null;
  const ext = (src.split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i) || [])[1];
  return ext ? SK_OVERWRITE_TYPES[ext.toLowerCase()] || null : null;
}
async function skOverwrite(src, blob) {
  try {
    const md = await ScuLaFolder.dir(true);
    if (!md) return null;
    const key = mdFolderImageKey(src), dirs = key.split('/'), name = dirs.pop();
    let d = md;
    for (const p of dirs) d = await d.getDirectoryHandle(p);   // never created: the file must be there
    const fh = await d.getFileHandle(name);
    const w = await fh.createWritable();
    try { await w.write(blob); await w.close(); }
    catch (e) { try { await w.abort(); } catch (_) {} throw e; }
    await wbWholeFile(d, name, fh, blob);
    mdFolderImagePrime(src, blob);
    return { saved: { name, path: ScuLaFolder.name() + '/' + ScuLaFolder.subdir() + '/' + key }, dirs, blob };
  } catch (e) { return null; }
}
// The drawing (a PNG blob) in another format, for writing over a .jpg / .webp file.
async function skEncode(blob, type) {
  if (blob.type === type) return blob;
  const pic = await skLoadImage(URL.createObjectURL(blob));
  try {
    const c = document.createElement('canvas');
    c.width = pic.naturalWidth; c.height = pic.naturalHeight;
    c.getContext('2d').drawImage(pic, 0, 0);
    return await new Promise(res => c.toBlob(res, type, 0.92));
  } finally { URL.revokeObjectURL(pic.src); }
}
function skWrite(text, start, end) {
  editor.focus();
  editor.setRangeText(text, start, end, 'end');
  updatePreview(); updateStatus(); scheduleAutosave();
}
// ![Schiță n](url) on its own line at [start, end]; n counts the sketches already there.
function skInsertAt(url, start, end) {
  const val = editor.value, alt = t('skAlt');
  const n = 1 + skImageTokens(val).filter(tk => !tk.embed && tk.alt.startsWith(alt)).length;
  let text = `![${alt} ${n}](${url})`;
  if (start > 0 && val[start - 1] !== '\n') text = '\n' + text;
  if (end >= val.length || val[end] !== '\n') text += '\n';
  skWrite(text, start, end);
}

/* ── The trip to Mazgaleste and back ──
   The ticket remembers the chapter and the caret, and for ✎ the picture
   (`base`, a data: URL) and where its token is (`target`: start/end in the
   chapter as flushed to disk). editor.html opens the picture (or the New
   canvas menu), puts the PNG on the ticket instead of `base` and comes back
   here, where boot (startup.js) calls skTakeDrawing. */
const SK_TICKET = 'scula:schita';
async function skToMazgaleste(opts) {
  if (sk.loading || skDgOpen()) return;   // one full-screen modal at a time
  const ticket = { chapter: wbCurrentId || '', start: editor.selectionStart, end: editor.selectionEnd };
  const el = opts && opts.img;
  if (el) {
    const src = el.getAttribute('src') || '';
    const same = [...document.querySelectorAll('#preview img')].filter(i => !i.closest('.md-diagram') && i.getAttribute('src') === src);
    const tk = skTokenFor(src, Math.max(0, same.indexOf(el)));
    sk.loading = true;
    try { ticket.base = skPictureUrl(await skLoadImage(el.currentSrc || el.src)); }
    catch (e) { if (window.ScuLaFolder) ScuLaFolder.toast(t('skImgBlocked')); return; }
    finally { sk.loading = false; }
    if (skDgOpen()) return;   // the diagram opened while the picture was loading
    if (tk) ticket.target = { start: tk.start, end: tk.end };
  }
  try { sessionStorage.setItem(SK_TICKET, JSON.stringify(ticket)); }
  catch (e) { if (window.ScuLaFolder) ScuLaFolder.toast(t(el ? 'skImgTooBig' : 'skNoStorage')); return; }
  await flushChapter();   // the chapter on disk is the text the caret points into
  location.href = 'editor.html?schita';
}
async function skTakeDrawing() {
  let ticket = null;
  try { ticket = JSON.parse(sessionStorage.getItem(SK_TICKET) || 'null'); } catch (e) {}
  try { sessionStorage.removeItem(SK_TICKET); } catch (e) {}   // a trip back without a drawing ends here too
  if (!ticket || typeof ticket.png !== 'string' || !ticket.png.startsWith('data:image/png;base64,')) return;
  if (ticket.chapter && wbChapter(ticket.chapter) && wbCurrentId !== ticket.chapter) await openChapter(ticket.chapter);
  const same = (ticket.chapter || '') === (wbCurrentId || '');
  const bin = atob(ticket.png.slice(ticket.png.indexOf(',') + 1)), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type: 'image/png' });
  const tg = ticket.target;
  const tk = same && tg ? skImageTokens(editor.value).find(k => k.start === tg.start && k.end === tg.end) : null;
  if (tk) {   // ✎: over the picture it was drawn on
    const type = skOverwriteType(tk.src);
    if (type) {
      const own = await skEncode(blob, type).catch(() => null);
      const r = own && own.type === type ? await skOverwrite(tk.src, own) : null;
      if (r) { updatePreview(); skStored(r); return; }
    }
    const r = await skStore(blob);
    r.blob = blob;
    skWrite(`![${tk.alt}](${r.src})`, tk.start, tk.end);
    skStored(r);
    return;
  }
  const r = await skStore(blob);
  r.blob = blob;
  const len = editor.value.length, clamp = v => Math.max(0, Math.min(len, Number.isInteger(v) ? v : len));
  const start = same ? clamp(ticket.start) : editor.selectionStart, end = same ? Math.max(start, clamp(ticket.end)) : editor.selectionEnd;
  skInsertAt(r.src, start, end);
  skStored(r, tg ? t('skImgMoved') : '');
}

/* ── ✎ on a picture in the preview ── */
function skDrawBtnHide() { const b = skEl('img-draw-btn'); if (b) { b.hidden = true; sk.hover = null; } }
function skDrawBtnShow(img) {
  const b = skEl('img-draw-btn'), r = img.getBoundingClientRect();
  sk.hover = img;
  b.hidden = false;
  b.style.left = (r.right - b.offsetWidth - 6) + 'px';
  b.style.top = (r.top + 6) + 'px';
}
function skPicture(el) { const img = el && el.closest && el.closest('#preview img'); return img && !img.closest('.md-diagram') ? img : null; }

function skInit() {
  const pv = skEl('preview'), btn = skEl('img-draw-btn');
  if (!pv || !btn) return;
  const touch = window.matchMedia('(hover: none)').matches;
  pv.addEventListener(touch ? 'click' : 'mouseover', e => { const img = skPicture(e.target); if (img) skDrawBtnShow(img); });
  pv.addEventListener('mouseleave', e => { if (e.relatedTarget !== btn) skDrawBtnHide(); });
  btn.addEventListener('mouseleave', e => { if (!skPicture(e.relatedTarget)) skDrawBtnHide(); });
  window.addEventListener('scroll', skDrawBtnHide, true);   // the preview or the pane around it
  // The preview is rebuilt on every keystroke (updatePreview): the picture under the ✎ is gone.
  new MutationObserver(skDrawBtnHide).observe(pv, { childList: true });
  btn.addEventListener('click', () => { const img = sk.hover; skDrawBtnHide(); if (img) skToMazgaleste({ img }); });
}
skInit();
