/* The speaker's window of ▶ Present: the notes of the current slide, the next
   slide and the time (docs/FEATURES.md § AA, docs/tasks/markdown-present/).

   N opens it with window.open(); it is a blank page of this same origin,
   written from here, so it works from file:// too. present.js calls
   pnUpdate() whenever the slide changes, and the keys and buttons there act on
   the presentation here. The next slide is drawn in an iframe as large as the
   stage, scaled down: its vw, vh and media queries are those of the stage. */
const pn = { win: null, opened: 0, key: null, tick: 0 };

const pnOn = () => !!(pn.win && !pn.win.closed);
const pnJustOpened = () => pnOn() && Date.now() - pn.opened < 2000;
const pnEl = id => pn.win.document.getElementById(id);

// The theme and the rules of this page, for a document of ours.
function pnWrite(doc, body) {
  const root = document.documentElement;
  doc.open();
  doc.write('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>');
  doc.close();
  [...root.attributes].forEach(a => doc.documentElement.setAttribute(a.name, a.value));
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach(s => doc.head.append(doc.importNode(s, true)));
  doc.body.innerHTML = body;
}

function pnOpen() {
  if (!pr.open) return;
  if (pnOn()) { pn.win.focus(); return; }
  prStage.focus({ preventScroll: true });
  pn.opened = Date.now();
  let win = null;
  try { win = window.open('', '_blank', 'popup=yes,width=1000,height=620'); } catch (e) {}
  if (!win) { pnBlocked(); return; }
  pn.win = win;
  pn.key = null;
  pnWrite(win.document, `<main id="pn">
    <section id="pn-notes" tabindex="0" aria-live="polite"></section>
    <section id="pn-side">
      <div id="pn-bar"><button type="button" id="pn-time"></button><span id="pn-count"></span>
        <button type="button" id="pn-prev">‹</button><button type="button" id="pn-next">›</button></div>
      <h2 id="pn-label"></h2>
      <div id="pn-frame"><iframe id="pn-slide" tabindex="-1" aria-hidden="true"></iframe></div>
    </section></main>`);
  win.document.title = t('notesTitle');
  pnEl('pn-label').textContent = t('notesNext');
  [['pn-time', 'notesReset'], ['pn-prev', 'presentPrev'], ['pn-next', 'presentNext']].forEach(([id, key]) => { pnEl(id).title = t(key); });
  pnEl('pn-prev').onclick = () => prStep(-1);
  pnEl('pn-next').onclick = pnEl('pn-frame').onclick = () => prStep(1);
  pnEl('pn-time').onclick = () => { pr.began = Date.now(); pnTime(); };
  pnWrite(pnEl('pn-slide').contentDocument, '<div id="present-stage"><div id="present-deck"></div></div>');
  win.addEventListener('keydown', pnKey);
  win.addEventListener('resize', pnScale);
  win.addEventListener('pagehide', () => { if (pn.win === win) { win.clearInterval(pn.tick); pn.win = null; } });
  // Nothing may take this window to another page.
  win.document.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.target !== '_blank') e.preventDefault(); });
  pn.tick = win.setInterval(pnTime, 500);
  pnUpdate();
  win.focus();
}
function pnClose() {
  if (pnOn()) pn.win.close();
  pn.win = null;
}
function pnBlocked() {
  const msg = document.getElementById('present-msg');
  msg.textContent = t('notesBlocked');
  setTimeout(() => { msg.textContent = ''; }, 8000);
}

function pnKey(e) {
  if (!pr.open) return;
  if (e.key === 'Escape') { e.preventDefault(); closePresent(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^n$/i.test(e.key)) { e.preventDefault(); if (!e.repeat) pnClose(); return; }
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button, a[href]')) return;
  prKey(e);
}

function pnTime() {
  if (!pnOn()) return;
  const s = Math.floor((Date.now() - pr.began) / 1000), two = n => String(n).padStart(2, '0');
  const text = (s >= 3600 ? Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60);
  if (pnEl('pn-time').textContent !== text) pnEl('pn-time').textContent = text;
}
function pnScale() {
  if (!pnOn() || !prDeck.clientWidth) return;
  const box = pnEl('pn-frame'), frame = pnEl('pn-slide'), w = prDeck.clientWidth, h = prDeck.clientHeight;
  frame.style.width = w + 'px';
  frame.style.height = h + 'px';
  const k = Math.min((pnEl('pn-bar').clientWidth - 2) / w, pn.win.innerHeight * 0.6 / h);
  frame.style.transform = `scale(${k})`;
  box.style.width = w * k + 'px';
  box.style.height = h * k + 'px';
}

// The written slide the presentation is at.
function pnSource() {
  if (!pr.scroll) return pr.slides[pr.at].src;
  return Math.max(0, pr.source.findLastIndex(blocks => +blocks[0].dataset.prB <= pr.pos.b));
}
// From file:// a blank page gets no pictures from the disk: they are drawn
// from the ones already loaded here.
function pnPictures(root) {
  root.querySelectorAll('img').forEach(img => {
    const from = [...document.images].find(x => x.src === img.src && x.naturalWidth);
    if (!from) return;
    const copy = root.ownerDocument.createElement('canvas'), k = Math.min(1, 1600 / from.naturalWidth);
    copy.width = Math.max(1, from.naturalWidth * k);
    copy.height = Math.max(1, from.naturalHeight * k);
    copy.className = 'pn-img';
    copy.style.cssText = img.style.cssText;
    copy.getContext('2d').drawImage(from, 0, 0, copy.width, copy.height);
    img.replaceWith(copy);
  });
}
// What comes after what is on the screen, complete; null at the end.
function pnNext(n) {
  let slide = null;
  if (!pr.scroll) slide = pr.slides[pr.at + 1] ? pr.slides[pr.at + 1].cloneNode(true) : null;
  else if (pr.source[n + 1]) {
    slide = document.createElement('section');
    slide.className = 'pr-slide';
    slide.innerHTML = '<div class="pr-body"></div>';
    slide.firstChild.append(...pr.source[n + 1].map(prClone));
  }
  if (slide) {
    slide.hidden = false;
    slide.style.overflow = 'hidden';
    slide.querySelectorAll('.pr-off').forEach(el => el.classList.remove('pr-off'));
  }
  return slide;
}
function pnUpdate() {
  if (!pnOn() || !pr.open) return;
  const n = pnSource(), key = pr.scroll ? 's' + n : String(pr.at);
  pnTime();
  pnEl('pn-count').textContent = document.getElementById('present-count').textContent;
  if (pn.key === key) return;
  pn.key = key;
  const doc = pn.win.document, box = pnEl('pn-notes'), notes = pr.source[n].notes;
  box.replaceChildren(...notes.flatMap(x => [...x.children].filter(c => !c.matches('.md-notes-head'))).map(c => doc.importNode(c, true)));
  if (!notes.length) { const p = doc.createElement('p'); p.className = 'pn-none'; p.textContent = t('notesNone'); box.append(p); }
  pnPictures(box);
  box.scrollTop = 0;
  const next = pnNext(n), inner = pnEl('pn-slide').contentDocument;
  pnEl('pn-label').textContent = t(next ? 'notesNext' : 'notesEnd');
  pnEl('pn-frame').hidden = !next;
  inner.getElementById('present-stage').style.fontSize = getComputedStyle(prStage).fontSize;
  const deck = inner.getElementById('present-deck');
  deck.replaceChildren(...(next ? [inner.importNode(next, true)] : []));
  pnPictures(deck);
  pnScale();
}
window.addEventListener('pagehide', pnClose);
