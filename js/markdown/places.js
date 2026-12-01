/* ============================================================
   Adding a "^@" place — the popup at the caret (docs/FEATURES.md § S).

   While a place without coordinates is being written, a small
   popup offers to look it up. The proposals are listed under it,
   the one clicked is shown on a map, and OK writes its
   coordinates after the name — "^@Castelul Peleș (45.35998,
   25.54264)" — which is what links it to that exact point on the
   map page: nothing is looked up again.

   The look-up is asked for (Enter, or the 🔎 row), never sent as
   somebody types: Nominatim's usage policy forbids search-as-you-
   type, and half a word is nobody's business.
   ============================================================ */
const GEO_PICK_LIMIT = 6, GEO_PICK_GAP_MS = 1100, GEO_PICK_TILE = 256;
const geoPick = {
  open: false, state: 'idle',        // idle · busy · list · none · fail
  mark: null, query: '', hits: [], sel: -1, zoom: 14,
  dismissed: -1, lastCall: 0, cache: new Map()
};
const geoPickEl = document.getElementById('geo-pick');

/* The unlinked place the caret is writing: { index, text, query, at }, `at`
   being where its coordinates go — after the name, before a note, before the
   emphasis that closes around it. Null when there is nothing to propose. */
function geoPickMark() {
  if (!window.ScuLaGeo || editor.selectionStart !== editor.selectionEnd) return null;
  const v = editor.value, caret = editor.selectionStart;
  const from = v.lastIndexOf('\n', caret - 1) + 1;
  const end = v.indexOf('\n', caret), line = v.slice(from, end < 0 ? v.length : end);
  if (line.indexOf('^@') < 0) return null;
  const hit = ScuLaGeo.findMarks(line).filter(h => from + h.index <= caret).pop();
  if (!hit || hit.place.lat != null) return null;
  const index = from + hit.index;
  if (v.slice(index + hit.length, caret).trim()) return null;
  const bar = hit.text.indexOf('|');
  if (bar >= 0 && caret > index + bar) return null;                 // writing the note
  const name = (bar < 0 ? hit.text : hit.text.slice(0, bar)).replace(/[\s,;]+$/, '').replace(/[*_~]+$/, '');
  const place = ScuLaGeo.read(name.slice(2));
  if (!place || !/\p{L}{2}/u.test(place.query)) return null;        // coordinates being typed
  if ((v.slice(0, from).match(/^\s*```/gm) || []).length % 2) return null;
  return { index, text: hit.text, query: place.query, at: index + name.length };
}

function closeGeoPick() {
  geoPick.open = false;
  geoPick.mark = null;
  geoPickEl.classList.remove('open');
}
// Closed on purpose: not offered again for this place until the caret leaves it.
function dismissGeoPick() {
  geoPick.dismissed = geoPick.mark ? geoPick.mark.index : -1;
  closeGeoPick();
}

function maybeGeoPick() {
  const mark = wikiSuggest.open || mcActive() ? null : geoPickMark();
  if (!mark) { geoPick.dismissed = -1; closeGeoPick(); return; }
  if (mark.index === geoPick.dismissed || !String(ScuLaGeo.settings().geocoder || '').trim()) return;
  const fresh = !geoPick.open || mark.query !== geoPick.query;
  geoPick.open = true;
  geoPick.mark = mark;
  if (fresh) {
    geoPick.query = mark.query;
    const known = geoPick.cache.get(mark.query);
    if (known) geoPickTake(known); else { geoPick.state = 'idle'; geoPick.hits = []; geoPick.sel = -1; }
  }
  renderGeoPick();
}
function geoPickTake(hits) {
  geoPick.hits = hits;
  geoPick.sel = -1;
  geoPick.state = hits.length ? 'list' : 'none';
}

async function geoPickSearch() {
  const q = geoPick.query;
  const tpl = String(ScuLaGeo.settings().geocoder || '').trim().replace(/([?&]limit=)\d+/, '$1' + GEO_PICK_LIMIT);
  if (!geoPick.open || !tpl || geoPick.state === 'busy') return;
  geoPick.state = 'busy';
  renderGeoPick();
  const current = () => geoPick.open && geoPick.query === q && geoPick.state === 'busy';
  let hits = null;
  try {
    const wait = geoPick.lastCall + GEO_PICK_GAP_MS - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    if (!current()) return;                     // rewritten or closed while waiting
    geoPick.lastCall = Date.now();
    const url = tpl.includes('{q}') ? tpl.replace('{q}', () => encodeURIComponent(q)) : tpl + encodeURIComponent(q);
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    hits = ScuLaGeo.results(await res.json()).slice(0, GEO_PICK_LIMIT);
    geoPick.cache.set(q, hits);
  } catch (e) {}
  if (!current()) return;
  if (hits) geoPickTake(hits); else geoPick.state = 'fail';
  renderGeoPick();
}

function geoPickSelect(i) {
  if (i !== geoPick.sel) geoPick.zoom = 14;
  geoPick.sel = i;
  renderGeoPick();
}

/* OK: the chosen point written into the marker, one undo step. The text is
   checked first — it may have been replaced under the popup. */
function acceptGeoPick() {
  const hit = geoPick.hits[geoPick.sel], mark = geoPick.mark;
  if (!hit || !mark) return;
  closeGeoPick();
  if (editor.value.slice(mark.index, mark.index + mark.text.length) !== mark.text) return;
  editor.focus();
  editor.setRangeText(' (' + hit.lat.toFixed(5) + ', ' + hit.lon.toFixed(5) + ')', mark.at, mark.at, 'end');
  updatePreview(); updateStatus(); scheduleAutosave();
}

function renderGeoPick() {
  const list = geoPickEl.querySelector('.gp-list');
  list.textContent = '';
  const ask = geoPickEl.querySelector('.gp-ask');
  ask.textContent = t(geoPick.state === 'busy' ? 'geoPickBusy' : geoPick.state === 'none' ? 'geoPickNone'
    : geoPick.state === 'fail' ? 'geoPickFail' : 'geoPickAsk', geoPick.query);
  ask.disabled = geoPick.state !== 'idle' && geoPick.state !== 'fail';
  ask.hidden = geoPick.state === 'list';
  geoPick.hits.forEach((h, i) => {
    const row = document.createElement('div');
    row.className = 'ws-item' + (i === geoPick.sel ? ' sel' : '');
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', i === geoPick.sel ? 'true' : 'false');
    const name = document.createElement('span');
    name.className = 'gp-name';
    name.textContent = h.label || h.lat.toFixed(5) + ', ' + h.lon.toFixed(5);
    row.appendChild(name);
    row.addEventListener('click', () => geoPickSelect(i));
    list.appendChild(row);
  });
  list.hidden = !geoPick.hits.length;
  geoPickEl.querySelector('.gp-ok').disabled = geoPick.sel < 0;
  geoPickEl.classList.add('open');
  geoPickMap();
  placeGeoPick();
  const sel = list.querySelector('.sel');
  if (sel) sel.scrollIntoView({ block: 'nearest' });
}

/* The chosen place in the middle of a small still map, drawn with the map
   page's own tiles. No tile address leaves the pin on an empty field. */
function geoPickMap() {
  const map = geoPickEl.querySelector('.gp-map'), hit = geoPick.hits[geoPick.sel];
  map.hidden = !hit;
  if (!hit) return;
  const s = ScuLaGeo.settings(), tpl = String((s.satellite ? s.satelliteTiles : s.tiles) || '').trim();
  const tiles = map.querySelector('.gp-tiles');
  tiles.textContent = '';
  map.querySelector('.gp-attrib').textContent = !tpl ? '' :
    /openstreetmap\.org/i.test(tpl) ? '© OpenStreetMap' : /arcgisonline\.com/i.test(tpl) ? 'Tiles © Esri' : '';
  if (!tpl) return;
  const w = map.clientWidth, h = map.clientHeight, n = Math.pow(2, geoPick.zoom), size = n * GEO_PICK_TILE;
  const sin = Math.sin(Math.max(-85.05112878, Math.min(85.05112878, hit.lat)) * Math.PI / 180);
  const x = (hit.lon + 180) / 360 * size - w / 2;
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size - h / 2;
  for (let ty = Math.max(0, Math.floor(y / GEO_PICK_TILE)); ty <= Math.min(n - 1, Math.floor((y + h) / GEO_PICK_TILE)); ty++) {
    for (let tx = Math.floor(x / GEO_PICK_TILE); tx <= Math.floor((x + w) / GEO_PICK_TILE); tx++) {
      const wx = ((tx % n) + n) % n;                 // the world wraps east-west
      const img = new Image();
      img.alt = '';
      img.addEventListener('error', () => { img.style.visibility = 'hidden'; });
      img.style.left = Math.round(tx * GEO_PICK_TILE - x) + 'px';
      img.style.top = Math.round(ty * GEO_PICK_TILE - y) + 'px';
      img.src = tpl.replace('{z}', geoPick.zoom).replace('{x}', wx).replace('{y}', ty)
        .replace('{s}', 'abc'[(wx + ty) % 3]);
      tiles.appendChild(img);
    }
  }
}
function geoPickZoom(by) {
  geoPick.zoom = Math.max(2, Math.min(18, geoPick.zoom + by));
  geoPickMap();
}

// Under the caret, above its line when there is no room, and always inside
// what the phone keyboard leaves of the screen.
function placeGeoPick() {
  const p = wikiCaretPoint(), vv = window.visualViewport;
  const top = vv ? vv.offsetTop : 0, bar = document.getElementById('mobile-keys');
  let bottom = top + (vv ? vv.height : window.innerHeight);
  if (bar && !bar.hidden) bottom = Math.min(bottom, bar.getBoundingClientRect().top);
  geoPickEl.style.maxHeight = Math.max(120, bottom - top - 12) + 'px';
  const h = geoPickEl.offsetHeight, lh = editorMirrorAt(editor.selectionStart).lineHeight;
  let y = p.y + 2;
  if (y + h > bottom - 6) y = p.y - lh - h - 2 >= top + 6 ? p.y - lh - h - 2 : bottom - h - 6;
  geoPickEl.style.top = Math.max(top + 6, y) + 'px';
  geoPickEl.style.left = Math.max(6, Math.min(window.innerWidth - geoPickEl.offsetWidth - 6, p.x)) + 'px';
}

editor.addEventListener('input', maybeGeoPick);
// The caret moved off the place: what is on screen is no longer about it.
function geoPickFollow() {
  if (!geoPick.open && geoPick.dismissed < 0) return;
  const mark = geoPickMark();
  if (mark && mark.index === (geoPick.open ? geoPick.mark.index : geoPick.dismissed)) return;
  geoPick.dismissed = -1;
  closeGeoPick();
}
editor.addEventListener('keyup', geoPickFollow);
editor.addEventListener('click', geoPickFollow);
editor.addEventListener('blur', () => setTimeout(() => {
  if (document.activeElement !== editor && !geoPickEl.contains(document.activeElement)) closeGeoPick();
}, 120));
editor.addEventListener('scroll', () => { if (geoPick.open) placeGeoPick(); });
window.addEventListener('resize', () => { if (geoPick.open) placeGeoPick(); });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (geoPick.open) placeGeoPick(); });
// The caret stays in the text while the popup is used.
geoPickEl.addEventListener('mousedown', e => e.preventDefault());
// Capture: the list-continuation Enter and the dialogs' Escape come after this.
editor.addEventListener('keydown', e => {
  if (!geoPick.open || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  const take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.key === 'Escape') { take(); dismissGeoPick(); return; }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && geoPick.state === 'list') {
    take();
    const n = geoPick.hits.length;
    geoPickSelect(e.key === 'ArrowDown' ? (geoPick.sel + 1) % n : (Math.max(geoPick.sel, 0) + n - 1) % n);
    return;
  }
  if (e.key !== 'Enter') return;
  if (geoPick.state === 'idle') { take(); geoPickSearch(); }
  else if (geoPick.sel >= 0) { take(); acceptGeoPick(); }
  else dismissGeoPick();                         // nothing chosen: Enter is a new line
}, true);
