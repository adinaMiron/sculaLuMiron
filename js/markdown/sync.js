/* ── Source, preview and ☰ navigation kept on the same place ──
   Headings and top-level tasks are the points the source and the preview
   share (syncPoints); between two of them a position is a share of the way.
   Scrolling one pane scrolls the other, a caret move brings the preview along
   when its place is off screen, and the panel highlights the heading or task
   the person is at: the caret's while it is on screen, else the clicked one,
   else the one at the reading line (syncReadY).
   `sync.pane` is the pane being used. Only its scroll events count, so the
   scroll made here in the other one never comes back as an echo.
   docs/FEATURES.md § E, tests/mdsync.js */
const sync = {
  pane: 'source',     // the pane last used: 'source' | 'preview'
  held: 0,            // until then a jump is on its way: leave the panes to it
  solo: '',           // the only pane on screen, '' while both are
  points: null,       // syncPoints() cache
  tops: null,         // source measurements cache
  clicked: -1,        // the preview's scrollTop at a click, until it moves on
  frame: 0, timer: 0
};
const SYNC_NEAR = 8;  // px under the reading line that still count as "at" it

const syncEl = pane => pane === 'source' ? editor : preview;
const syncShown = pane => syncEl(pane).clientHeight > 0;
const syncOther = pane => pane === 'source' ? 'preview' : 'source';
const syncCaretLine = () => editor.value.slice(0, editor.selectionStart).split('\n').length - 1;

// The headings and tasks that are in both panes, in order: { line, el }.
function syncPoints() {
  const text = editor.value, map = wbPreviewLineMap, was = sync.points;
  if (was && was.text === text && was.map === map && was.list.every(p => p.el.isConnected)) return was.list;
  const lines = text.split('\n');
  const heads = new Map([...preview.querySelectorAll('h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]')].map(h => [h.id, h]));
  const tasks = new Map([...preview.querySelectorAll('.task-checkbox[data-line]')].map(b => [+b.dataset.line, b.closest('li')]));
  // A narrowed preview numbers its own lines and makes its own slugs.
  const list = navScan(map ? map.map(i => lines[i]) : lines)
    .map(en => ({ line: map ? map[en.line] : en.line, el: en.task ? tasks.get(en.line) : heads.get(en.slug) }))
    .filter(p => p.el);
  sync.points = { text, map, list };
  return list;
}

// How far down its pane each point is, the start and the end included.
function syncTops(pane) {
  const list = syncPoints();
  let tops;
  if (pane === 'preview') {
    const from = preview.getBoundingClientRect().top - preview.scrollTop;
    tops = list.map(p => p.el.getBoundingClientRect().top - from);
  } else {
    const key = editor.clientWidth + ' ' + getComputedStyle(editor).fontSize;
    if (!sync.tops || sync.tops.list !== list || sync.tops.key !== key) sync.tops = { list, key, tops: syncLineTops(list.map(p => p.line)) };
    tops = sync.tops.tops;
  }
  const out = [0];
  tops.forEach(y => out.push(Math.max(out[out.length - 1], y)));
  out.push(Math.max(out[out.length - 1], syncEl(pane).scrollHeight));
  return out;
}

// Every line's top in one layout of the editor's mirror (wikilinks.js).
function syncLineTops(lines) {
  editorMirrorAt(0);                   // creates it and gives it the editor's metrics
  const mirror = editorMirror.el, text = editor.value, all = text.split('\n');
  const marks = [];
  let line = 0, at = 0, from = 0;
  lines.forEach(want => {
    while (line < want) at += all[line++].length + 1;
    const mark = document.createElement('span');
    mark.textContent = '\u200b';
    mirror.append(text.slice(from, at), mark);
    marks.push(mark);
    from = at;
  });
  const tops = marks.map(m => m.offsetTop);
  mirror.textContent = '';
  return tops;
}

// A height in one pane ↔ a place both understand: after point i, t of the way on.
function syncPlaceAt(pane, y) {
  const tops = syncTops(pane);
  let i = 0;
  while (i < tops.length - 2 && tops[i + 1] <= y) i++;
  const room = tops[i + 1] - tops[i];
  return { i, t: room > 0 ? Math.max(0, Math.min(1, (y - tops[i]) / room)) : 0 };
}
function syncYOf(pane, place) {
  const tops = syncTops(pane);
  return tops[place.i] + place.t * (tops[place.i + 1] - tops[place.i]);
}

// The reading line: the top of the pane, sliding to its bottom over the last
// screenful, so that the last headings are reached too. And its inverse.
function syncReadY(pane) {
  const el = syncEl(pane), s = el.scrollTop, h = el.clientHeight, max = el.scrollHeight - h;
  if (max <= 0) return 0;
  return s + (max >= h ? Math.max(0, h - (max - s)) : s / max * h);
}
function syncScrollTo(pane, y) {
  const el = syncEl(pane), h = el.clientHeight, max = el.scrollHeight - h;
  if (max <= 0) return;
  const knee = max - h;
  el.scrollTop = max < h ? y * max / (max + h) : y <= knee ? y : knee + (y - knee) / 2;
}

function syncHighlightAt(pane, y) {
  const p = syncPoints()[syncPlaceAt(pane, y + SYNC_NEAR).i - 1];
  navHighlightAt(p ? p.line : -1);
}

// Where the caret is, when the person can see it there; null otherwise.
function syncCaretY() {
  if (document.activeElement !== editor || !syncShown('source')) return null;
  const at = editorMirrorAt(editor.selectionStart);
  const y = at.top - editor.scrollTop;
  return y > -at.lineHeight && y < editor.clientHeight ? at.top : null;
}

// The pane in use was scrolled: the other one follows.
function syncScrolled() {
  const pane = sync.pane;
  if (Date.now() < sync.held || !syncShown(pane)) return;
  const y = syncReadY(pane);
  if (syncShown(syncOther(pane))) syncScrollTo(syncOther(pane), syncYOf(syncOther(pane), syncPlaceAt(pane, y)));
  if (pane === 'source' && syncCaretY() !== null) navHighlightAt(syncCaretLine());
  else syncHighlightAt(pane, y);
}

// The person is at height y of a pane: show the same place in the other one,
// at the same height on screen. Left alone when it can already be seen.
function syncFollow(pane, y) {
  const other = syncOther(pane);
  if (Date.now() < sync.held || !syncShown(pane) || !syncShown(other)) return;
  const el = syncEl(other), to = syncYOf(other, syncPlaceAt(pane, y));
  if (to >= el.scrollTop && to <= el.scrollTop + el.clientHeight - 40) return;
  el.scrollTop = to - (y - syncEl(pane).scrollTop);
}

function syncCaretMoved() {
  if (document.activeElement !== editor || sync.pane !== 'source') return;
  navHighlightAt(syncCaretLine());
  clearTimeout(sync.timer);            // measuring waits for a pause in the typing
  sync.timer = setTimeout(() => {
    const y = sync.pane === 'source' ? syncCaretY() : null;
    if (y !== null) syncFollow('source', y);
  }, 80);
}

// The preview is being scrolled to `el` (gotoPreviewEl). `line` is the source
// line it was reached by; without one (a [[link]], the graph) it is worked out
// and highlighted. The source lands at the height `el` is going to have.
function syncJump(el, line) {
  sync.held = Date.now() + 1200;       // the smooth scroll
  if (!el || !syncShown('preview')) return;
  const y = el.getBoundingClientRect().top - preview.getBoundingClientRect().top + preview.scrollTop;
  if (line === undefined) syncHighlightAt('preview', y);
  if (!syncShown('source')) return;
  const lands = Math.max(0, Math.min(y, preview.scrollHeight - preview.clientHeight));
  const from = line === undefined ? syncYOf('source', syncPlaceAt('preview', y)) : syncLineTops([line])[0];
  // The first line keeps the margin above it.
  editor.scrollTop = from <= syncLineTops([0])[0] ? 0 : from - (y - lands);
}

// Phones show one pane at a time: the one switched to opens where the other was.
function syncSwitch(change) {
  const from = ['source', 'preview'].find(syncShown);
  const place = from && syncPlaceAt(from, syncReadY(from));
  change();
  const to = from && syncOther(from);
  if (!to || syncShown(from) || !syncShown(to)) return;
  sync.pane = to;
  syncScrollTo(to, syncYOf(to, place));
}

// Another chapter is in the editor: nothing of the old one's place is left.
function syncChapterOpened() {
  navActiveLine = -1;
  sync.held = 0;
  if (!syncShown(sync.pane)) sync.pane = syncOther(sync.pane);
  syncScrolled();
}

['source', 'preview'].forEach(pane => {
  const el = syncEl(pane);
  ['wheel', 'touchstart', 'pointerdown', 'keydown', 'beforeinput'].forEach(type =>
    el.addEventListener(type, () => { sync.pane = pane; sync.held = 0; }, { passive: true }));
  el.addEventListener('scroll', () => {
    if (sync.pane !== pane || sync.frame) return;
    if (pane === 'preview' && preview.scrollTop === sync.clicked) return;   // late news of a scroll before the click
    sync.clicked = -1;
    sync.frame = requestAnimationFrame(() => { sync.frame = 0; syncScrolled(); });
  });
});
editor.addEventListener('focus', () => { sync.pane = 'source'; });
['keyup', 'click', 'input'].forEach(type => editor.addEventListener(type, syncCaretMoved));
document.addEventListener('selectionchange', syncCaretMoved);

preview.addEventListener('click', e => {
  if (e.target.closest('a, .wikilink, .md-tag, .md-imp, .md-geo, [data-cr-href], .cr-issue')) return;   // these go somewhere
  cancelAnimationFrame(sync.frame);    // a scroll just before must not outvote the click
  sync.frame = 0;
  sync.clicked = preview.scrollTop;
  const y = e.clientY - preview.getBoundingClientRect().top + preview.scrollTop;
  syncHighlightAt('preview', y);
  syncFollow('preview', y);
});

// splitSet() sends a resize too: a pane that was hidden comes back in place.
window.addEventListener('resize', () => {
  const shown = ['source', 'preview'].filter(syncShown);
  if (shown.length === 2 && sync.solo) { sync.pane = sync.solo; syncScrolled(); }
  sync.solo = shown.length === 1 ? shown[0] : '';
});
