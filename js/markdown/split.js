/* ── Source | Preview split (desktop and tablet, wider than 700px) ──
   The line between the two panes (#pane-divider) can be dragged; a drag
   to within EDGE px of a side hides the pane on that side, and dragging
   back out brings it back. Double-click on the line: equal halves again.
   The ‹ / › on the line push it one step left / right
   (source only → both → preview only). The ⤢ in each pane header shows
   only that pane, and ◫ in the same place shows both again. Ctrl+\ cycles
   both → source → preview. With the line focused: ←/→ move it, Home/End
   hide a side, Enter equal halves.
   Phones keep the ✎ / 👁 tabs (setView) — the classes set here only take
   effect in the @media (min-width: 701px) block of index.html.
   Per browser, in localStorage under SPLIT_KEY, like the workbook panel. */
const SPLIT_KEY = 'scula:md-split';
const SPLIT_MIN_PX = 160;   // narrowest a pane can be dragged to
const SPLIT_EDGE_PX = 80;   // closer to a side than this hides that pane
const SPLIT_STEP = 0.05;    // one arrow key press
const split = { r: 0.5, solo: '' };   // r: share of the source; solo: '' | 'source' | 'preview'

function splitSave() {
  try { localStorage.setItem(SPLIT_KEY, JSON.stringify(split)); } catch (e) {}
}

function splitPaint() {
  const main = document.querySelector('.main');
  const div = document.getElementById('pane-divider');
  if (!main || !div) return;
  main.style.setProperty('--split', split.r.toFixed(4));
  main.classList.toggle('solo-source', split.solo === 'source');
  main.classList.toggle('solo-preview', split.solo === 'preview');
  const pct = split.solo === 'source' ? 100 : split.solo === 'preview' ? 0 : Math.round(split.r * 100);
  div.setAttribute('aria-valuenow', String(pct));
  div.title = t('splitDividerTip');
  div.setAttribute('aria-label', t('splitDividerLabel'));
  const left = document.getElementById('pd-left'), right = document.getElementById('pd-right');
  left.title = split.solo === 'source' ? t('splitBothTip') : t('splitHideSourceTip');
  right.title = split.solo === 'preview' ? t('splitBothTip') : t('splitHidePreviewTip');
  left.setAttribute('aria-label', left.title);
  right.setAttribute('aria-label', right.title);
  [['source', 'focus-source-btn', 'splitOnlySourceTip'], ['preview', 'focus-preview-btn', 'splitOnlyPreviewTip']].forEach(([side, id, key]) => {
    const b = document.getElementById(id);
    const on = split.solo === side;
    b.textContent = on ? '◫' : '⤢';
    b.title = on ? t('splitBothTip') : t(key);
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function splitSet(r, solo) {
  if (typeof r === 'number' && isFinite(r)) split.r = Math.min(0.9, Math.max(0.1, r));
  if (solo !== undefined) split.solo = solo;
  splitPaint();
  splitSave();
  // The multi-cursor overlay and the search layer follow the editor's width.
  window.dispatchEvent(new Event('resize'));
}

// ⤢ / ◫ in a pane header: only this pane, or both again.
function splitToggleFocus(side) {
  splitSet(null, split.solo === side ? '' : side);
  if (split.solo !== 'preview') editor.focus();
}

// ‹ / › on the line: one step that way.
function splitStep(dir) {
  const order = ['source', '', 'preview'];   // the line at the right edge, middle, left edge
  const i = order.indexOf(split.solo);
  splitSet(null, order[Math.max(0, Math.min(2, i + (dir < 0 ? 1 : -1)))]);
}

// Ctrl+\ — both → source only → preview only → both.
function splitCycle() {
  splitSet(null, split.solo === '' ? 'source' : split.solo === 'source' ? 'preview' : '');
  if (split.solo === 'source') editor.focus();
}

// Something is about to be shown in a pane the split hides (a search hit in
// the source, a wikilink target in the preview): give both panes back.
function splitReveal(side) {
  if (isMobile() || !split.solo || split.solo === side) return;
  splitSet(null, '');
}

function initSplit() {
  try {
    const s = JSON.parse(localStorage.getItem(SPLIT_KEY) || 'null');
    if (s && typeof s.r === 'number') split.r = Math.min(0.9, Math.max(0.1, s.r));
    if (s && (s.solo === 'source' || s.solo === 'preview')) split.solo = s.solo;
  } catch (e) {}
  const main = document.querySelector('.main');
  const div = document.getElementById('pane-divider');
  if (!main || !div) return;
  splitPaint();

  let dragging = false, moved = false;
  function at(x) {
    const box = main.getBoundingClientRect();
    const px = x - box.left;
    if (px < SPLIT_EDGE_PX) return { solo: 'preview' };
    if (box.width - px < SPLIT_EDGE_PX) return { solo: 'source' };
    const min = Math.min(SPLIT_MIN_PX, box.width / 2);
    return { solo: '', r: Math.min(box.width - min, Math.max(min, px)) / box.width };
  }
  div.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('.pd-btn')) return;
    dragging = true; moved = false;
    div.setPointerCapture(e.pointerId);
    div.classList.add('dragging');
    document.body.classList.add('pane-resizing');
    e.preventDefault();
  });
  div.addEventListener('pointermove', e => {
    if (!dragging) return;
    moved = true;
    const p = at(e.clientX);
    if (p.r !== undefined) split.r = p.r;
    split.solo = p.solo;
    splitPaint();   // live, without saving on every pixel
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    div.classList.remove('dragging');
    document.body.classList.remove('pane-resizing');
    if (moved) splitSet();
  };
  div.addEventListener('pointerup', end);
  div.addEventListener('pointercancel', end);
  div.addEventListener('lostpointercapture', end);
  div.addEventListener('dblclick', e => {
    if (e.target.closest('.pd-btn')) return;
    splitSet(0.5, '');
  });
  div.addEventListener('keydown', e => {
    if (e.target !== div) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const dir = e.key === 'ArrowLeft' ? -1 : 1;
      if (split.solo === 'source' && dir < 0) splitSet(0.9, '');
      else if (split.solo === 'preview' && dir > 0) splitSet(0.1, '');
      else if (!split.solo) {
        const r = split.r + dir * SPLIT_STEP;
        splitSet(r, r < 0.1 ? 'preview' : r > 0.9 ? 'source' : '');
      }
    } else if (e.key === 'Home') splitSet(null, 'preview');
    else if (e.key === 'End') splitSet(null, 'source');
    else if (e.key === 'Enter' || e.key === ' ') splitSet(0.5, '');
    else return;
    e.preventDefault();
  });
}
