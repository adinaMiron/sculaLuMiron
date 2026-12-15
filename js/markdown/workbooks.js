/* ============================================================
   Workbooks — a workbook holds chapters; one chapter is one
   markdown file, the way OneNote holds pages in a notebook.

   IndexedDB (`scula-md`) is the source of truth and works on
   every device, phones included. Where a default folder exists
   (desktop, see docs/FEATURES.md § D) the same chapters are
   mirrored to <folder>/markdown/<workbook>/<chapter>.md, and
   every record keeps the folder + file name it owns — that
   record *is* the correspondence between the UI and the folder.

   Full description: docs/FEATURES.md § E.
   ============================================================ */
const WB_DB = 'scula-md', WB_VER = 2;
const WB_BOOKS = 'workbooks', WB_CHAPTERS = 'chapters', WB_META = 'meta', WB_PENDING = 'pending';

var wbBooted = false;        // var: applyUILang() reads it before this runs
let wbBooks = [];            // [{ id, name, folder, created, updated, order }]
let wbChapters = [];         // [{ id, workbookId, title, file, content, … }]
let wbCurrentId = null;      // open chapter, or null for a loose file
const WB_PAGE_TITLE = document.title;   // the tab title when no chapter is open
let wbEditorDestination = 0; // distinguishes replaced loose drafts for dictation
let wbDirty = false;
let wbSaveTimer = 0;
let wbFlushPromise = null;   // serialize writes, including a switch during autosave
const wbChapterVersions = new Map(); // immutable versions this tab actually read/wrote
const wbConflictCopies = new Map();
let wbStoreWrites = 0;       // this tab's read/write transactions still open
let wbStoreGen = 0;          // bumped when one of them ends — see wbSyncFromStore()
function wbChapterVersion(ch) {
  return ch ? JSON.stringify([ch.updated, ch.content || '', ch.workbookId, ch.file, ch.title, ch.order]) : null;
}
let wbUserEdited = false;    // has anyone actually typed since this page loaded?
// The browser's own "Edit files?" permission prompt is asked at most once per
// page load: past that, a granted handle needs no more asking, and a denied
// or dismissed one should not be re-asked on every autosave tick. Re-picking
// the folder (scula-folder event) is the one thing that earns a fresh ask.
let wbMirrorAsked = false;
// What the textarea already held when the script ran. A browser that restores
// form state — a reload, or a tab the browser discarded while it sat idle and
// reloaded on return — puts the old text back before any script runs. That is
// not work in progress, and mistaking it for work in progress is what used to
// keep a chapter out of its own editor. See loadWorkbooks().
const wbBootText = editor.value;
const wbOpenBooks = new Set();   // which workbooks are expanded in the panel
const wbPendingIds = new Set();  // chapters edited but not yet written to their .md file — see docs/FEATURES.md § E
const wbTodoOnly = new Set();    // TODO-titled workbooks currently filtered to chapters with an open "- [ ]"
let wbTaskStatusFilter = '';      // toolbar filter; empty means all task states
let wbImportanceFilter = '';     // selected importance level; empty shows all tasks
let wbResponsibleFilter = '';    // normalized name chosen in the toolbar; empty means all
let wbPreviewLineMap = null;     // filtered preview line -> original editor line (task checkbox clicks)
let wbPreviewTreeState = '';
let wbResponsibleOptions = '';
const wbResponsibleSeen = new Map(); // names already recorded in IndexedDB, keyed without case
const wbResponsibleScanCache = new Map();
let wbResponsibleWrite = Promise.resolve();

// Read both assignee forms wherever the renderer recognizes them. Code fences
// are skipped because their contents are displayed literally.
const WB_RESPONSIBLE_RE = new RegExp(
  '^[ \\t]*(?:[-*+][ \\t]+(?:\\[[ xX]\\][ \\t]+(?:~(?:inwork|onhold|blocked)[ \\t]+)?)?|\\d+\\.[ \\t]+|#{1,6}[ \\t]+|>[ \\t]+)?' +
  `(${ASSIGNEE_WORD}(?:[ \\t]+${ASSIGNEE_WORD}){0,3})[ \\t]?>>(?=[ \\t])`, 'u'
);
const WB_INLINE_RESPONSIBLE_RE = new RegExp(
  '>>(' + INLINE_ASSIGNEE_WORD + ')(?![\\p{L}\\p{N}_\'-])', 'gu'
);
function wbResponsibleKey(name) { return name.normalize('NFC').toLowerCase(); }
function wbLineResponsibles(line) {
  const names = [];
  const lead = line.match(WB_RESPONSIBLE_RE);
  if (lead) names.push(lead[1].replace(/[ \t]+/g, ' '));
  for (const match of line.matchAll(WB_INLINE_RESPONSIBLE_RE)) names.push(match[1]);
  return names;
}
function wbWalkResponsibleLines(text, visit) {
  let fenced = false;
  String(text || '').split('\n').forEach((line, index) => {
    if (/^[ \t]*```/.test(line)) { fenced = !fenced; return; }
    if (fenced) return;
    wbLineResponsibles(line).forEach(name => visit(name, line, index));
  });
}
function wbNamesIn(text) {
  const names = new Map();
  wbWalkResponsibleLines(text, name => {
    const key = wbResponsibleKey(name);
    if (!names.has(key)) names.set(key, name);
  });
  return names;
}
function wbNamesForChapter(ch) {
  const text = ch.id === wbCurrentId ? editor.value : ch.content || '';
  const cached = wbResponsibleScanCache.get(ch.id);
  if (cached && cached.text === text) return cached.names;
  const names = wbNamesIn(text);
  wbResponsibleScanCache.set(ch.id, { text, names });
  return names;
}

// The meta record only grows when a saved chapter introduces a new name.
// Serializing writes keeps simultaneous autosaves/imports from losing names.
function wbRecordResponsibles(text) {
  let added = false;
  wbNamesIn(text).forEach((name, key) => {
    if (!wbResponsibleSeen.has(key)) { wbResponsibleSeen.set(key, name); added = true; }
  });
  if (added) {
    wbResponsibleWrite = wbResponsibleWrite.then(() =>
      wbMetaSet('responsibles', Array.from(wbResponsibleSeen.values()))
    ).catch(() => {});
  }
}

// Options reflect names still present in chapters; the IndexedDB list keeps
// names once recorded even if their last marker is later removed.
function wbPaintResponsibleSelect() {
  if (!wbBooted) return false;
  const select = document.getElementById('responsible-select');
  if (!select) return false;
  const names = new Map();
  wbChapters.forEach(ch => {
    wbNamesForChapter(ch).forEach((name, key) => { if (!names.has(key)) names.set(key, name); });
  });
  const sorted = Array.from(names, ([key, name]) => ({ key, name }))
    .sort((a, b) => a.name.localeCompare(b.name, UI));
  const signature = JSON.stringify(sorted);
  let changed = false;
  if (signature !== wbResponsibleOptions) {
    wbResponsibleOptions = signature;
    select.replaceChildren(select.firstElementChild);
    sorted.forEach(({ key, name }) => {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = name;
      select.appendChild(option);
    });
    changed = true;
  }
  select.hidden = !sorted.length;
  if (wbResponsibleFilter && !names.has(wbResponsibleFilter)) {
    wbResponsibleFilter = '';
    changed = true;
  }
  select.value = wbResponsibleFilter;
  return changed;
}
function selectResponsible(value) {
  wbResponsibleFilter = value;
  renderWorkbooks();
  updatePreview();
}
function filterImportance(value) {
  wbImportanceFilter = IMP_LEVELS.includes(value) ? value : '';
  document.getElementById('importance-select').value = wbImportanceFilter;
  renderWorkbooks();
  updatePreview();
}

// Match checklist task lines using the marker boundaries of the renderer.
// Ignore fenced examples rather than treating them as tasks.
function wbTaskHasImportance(line, level) {
  if (!TASK_LINE_RE.test(line)) return false;
  for (const marker of line.matchAll(IMP_RE)) {
    if (marker[2] === level) return true;
  }
  return false;
}
function wbChapterHasImportanceTask(text, level, openOnly = false, responsible = '', status = '') {
  let fenced = false;
  for (const line of String(text || '').split('\n')) {
    if (/^[ \t]*```/.test(line)) { fenced = !fenced; continue; }
    if (fenced || !wbTaskHasImportance(line, level)) continue;
    if (status && !wbTaskHasStatus(line, status)) continue;
    if (openOnly && !WB_OPEN_TASK_RE.test(line)) continue;
    if (responsible) {
      if (!wbLineResponsibles(line).some(name => wbResponsibleKey(name) === responsible)) continue;
    }
    return true;
  }
  return false;
}

// Keep the original line numbers so a checkbox in a narrowed preview still
// toggles the corresponding task in the unfiltered editor text.
function wbPreviewFilteredText(text) {
  if (!wbTaskStatusFilter && !wbResponsibleFilter && !wbImportanceFilter) return { text, lineMap: null };
  const keep = [];
  const lineMap = [];
  let fenced = false;
  String(text || '').split('\n').forEach((line, index) => {
    if (/^[ \t]*```/.test(line)) { fenced = !fenced; return; }
    if (fenced) return;
    if (wbTaskStatusFilter && !wbTaskHasStatus(line, wbTaskStatusFilter)) return;
    if (wbImportanceFilter && !wbTaskHasImportance(line, wbImportanceFilter)) return;
    if (wbResponsibleFilter) {
      if (!wbLineResponsibles(line).some(name => wbResponsibleKey(name) === wbResponsibleFilter)) return;
    }
    keep.push(line);
    lineMap.push(index);
  });
  return { text: keep.join('\n'), lineMap };
}

/* A chapter "has an open task" when a line reads "- [ ]" (optionally indented,
   any of - * + as the bullet). Used only by the TODO filter button. */
const WB_OPEN_TASK_RE = /^[ \t]*[-*+] \[ \]/m;
function wbTaskHasStatus(line, status) {
  return taskLineStatus(line) === status;
}
function wbChapterHasTaskStatus(content, status) {
  let fenced = false;
  for (const line of String(content || '').split('\n')) {
    if (/^[ \t]*```/.test(line)) { fenced = !fenced; continue; }
    if (!fenced && wbTaskHasStatus(line, status)) return true;
  }
  return false;
}
function wbChapterHasOpenTask(ch, content) {
  return !!ch && WB_OPEN_TASK_RE.test(content === undefined ? ch.content || '' : content);
}
function wbIsTodoBook(book) { return !!book && /todo/i.test(book.name || ''); }
/* Same regex, applied line by line to the open chapter's own text: what the
   preview shows while "▣ Tasks only" is on — every unchecked "- [ ]" line
   and nothing else (no "- [x]", no surrounding prose). */
function wbOpenTasksOnly(text) {
  return (text || '').split('\n').filter(line => WB_OPEN_TASK_RE.test(line)).join('\n');
}

/* Toolbar status select filters every workbook and the open chapter preview. */
function filterTodoByStatus(status) {
  wbTaskStatusFilter = ['todo', 'inwork', 'onhold', 'blocked', 'done'].includes(status) ? status : '';
  renderWorkbooks();
  updatePreview();
  updateNav();
}

/* ── IndexedDB plumbing ── */
function wbDb() {
  return new Promise((res, rej) => {
    let r;
    try { r = indexedDB.open(WB_DB, WB_VER); } catch (e) { rej(e); return; }
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains(WB_BOOKS)) db.createObjectStore(WB_BOOKS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(WB_CHAPTERS)) {
        db.createObjectStore(WB_CHAPTERS, { keyPath: 'id' }).createIndex('byWorkbook', 'workbookId');
      }
      if (!db.objectStoreNames.contains(WB_META)) db.createObjectStore(WB_META);
      if (!db.objectStoreNames.contains(WB_PENDING)) db.createObjectStore(WB_PENDING, { keyPath: 'chapterId' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function wbTx(store, mode, run, scope) {
  const writing = mode === 'readwrite';
  const shared = writing && store !== WB_META;
  if (writing) wbStoreWrites++;
  const done = () => { if (writing) { wbStoreWrites--; wbStoreGen++; } };
  return wbDb().then(db => new Promise((res, rej) => {
    // Chapter saves can commit their mirror retry marker in the same write.
    const stores = scope || (store === WB_CHAPTERS && writing ? [WB_CHAPTERS, WB_PENDING] : store);
    const tx = db.transaction(stores, mode);
    let req;
    tx.oncomplete = () => { db.close(); done(); if (shared) wbAnnounce(); res(req ? req.result : undefined); };
    tx.onerror = () => { db.close(); rej(tx.error); };
    tx.onabort = () => { db.close(); done(); rej(tx.error); };
    try { req = run(tx.objectStore(store)); }
    catch (e) { tx.abort(); db.close(); rej(e); }
  }), e => { done(); throw e; });
}
const wbAll = store => wbTx(store, 'readonly', s => s.getAll());
const wbPut = async (store, v) => {
  const version = store === WB_CHAPTERS ? wbChapterVersion(v) : null;
  const result = await wbTx(store, 'readwrite', s => s.put(v));
  if (store === WB_CHAPTERS) wbChapterVersions.set(v.id, version);
  return result;
};
const wbDrop = async (store, k) => {
  await wbTx(store, 'readwrite', s => s.delete(k));
  if (store === WB_CHAPTERS) {
    wbChapterVersions.delete(k);
    wbConflictCopies.delete(k);
  }
};
// The meta store has no keyPath — put(value, key), get(key).
const wbMetaGet = k => wbTx(WB_META, 'readonly', s => s.get(k));
const wbMetaSet = (k, v) => wbTx(WB_META, 'readwrite', s => s.put(v, k));

// `merge`: when another tab changed the record meanwhile, combine both edits
// if they touch different lines (wbMergeRecord) and hand the result back in
// `value`; only overlapping edits fall through to a conflict copy.
async function wbPersist(store, value, pending = false, merge = false) {
  try {
    if (store !== WB_CHAPTERS) { await wbPut(store, value); return true; }
    const saved = { ...value };
    const expected = wbChapterVersions.get(saved.id) || null;
    let conflict = null;
    let createdConflict = false;
    let merged = false;
    const conflictVersion = wbChapterVersion({ ...saved, updated: 0 });
    // IndexedDB serializes read/write transactions across tabs. Comparing
    // inside the write transaction also catches simultaneous autosaves.
    await wbTx(WB_CHAPTERS, 'readwrite', chapters => {
      const req = chapters.get(saved.id);
      req.onsuccess = () => {
        const combined = wbChapterVersion(req.result) === expected ? null
          : merge && req.result && expected && wbMergeRecord(expected, saved, req.result);
        if (combined) { Object.assign(saved, combined); merged = true; }
        if (combined || wbChapterVersion(req.result) === expected) {
          chapters.put(saved);
          if (pending) chapters.transaction.objectStore(WB_PENDING).put(wbPendingRecord(saved));
          return;
        }
        const previous = wbConflictCopies.get(saved.id);
        if (previous && previous.version === conflictVersion) conflict = previous.chapter;
        else {
          const id = wbNewId('ch_'), title = t('wbConflictTitle', saved.title);
          conflict = {
            ...saved, id, title,
            // Other tabs may already own the same visible conflict title.
            file: wbSlug(title, 'conflict').slice(0, 40) + '-' + id + '.md',
            created: Date.now(), updated: Date.now(), order: wbChaptersOf(saved.workbookId).length
          };
        }
        // Preserve both texts before reporting failure, even if this tab closes.
        createdConflict = conflict !== (previous && previous.chapter);
        if (createdConflict) {
          chapters.add(conflict);
          chapters.transaction.objectStore(WB_PENDING).put(wbPendingRecord(conflict));
        }
      };
      return req;
    });
    if (conflict) {
      wbConflictCopies.set(saved.id, { version: conflictVersion, chapter: conflict });
      if (createdConflict) {
        wbChapters.push({ ...conflict });
        wbChapterVersions.set(conflict.id, wbChapterVersion(conflict));
        wbPendingIds.add(conflict.id);
      }
      renderWorkbooks();
      wbDraftWrite();
      if (!merge) wbSay(t('wbConflict'), true);   // flushChapter() reports its own
      return false;
    }
    if (merged) Object.assign(value, saved);
    wbChapterVersions.set(saved.id, wbChapterVersion(saved));
    if (pending) wbPendingIds.add(saved.id);
    wbRecordResponsibles(saved.content);
    return true;
  }
  catch (e) { wbSay(t('wbStoreFailed'), true); return false; }
}

/* ── Two tabs, one chapter ──
   Each side's edit since the shared base is reduced to the span between its
   common prefix and suffix, widened to whole lines. Edits on different lines
   combine; the same edit on both sides is taken once; anything else is a
   conflict (null). Autosave runs every 800 ms, so one span per side is the
   normal case. */
function wbMerge3(base, mine, theirs) {
  if (mine === theirs || theirs === base) return mine;
  if (mine === base) return theirs;
  const span = text => {
    const max = Math.min(base.length, text.length);
    let p = 0, s = 0;
    while (p < max && base[p] === text[p]) p++;
    while (s < max - p && base[base.length - 1 - s] === text[text.length - 1 - s]) s++;
    const from = base.lastIndexOf('\n', p - 1) + 1;
    const end = base.indexOf('\n', base.length - s);
    const to = end < 0 ? base.length : end;
    return { from, to, text: base.slice(from, p) + text.slice(p, text.length - s) + base.slice(base.length - s, to) };
  };
  const a = span(mine), b = span(theirs);
  if (a.from === b.from && a.to === b.to && a.text === b.text) return mine;
  if (!(a.to < b.from || b.to < a.from)) return null;
  const [first, last] = a.from < b.from ? [a, b] : [b, a];
  return base.slice(0, first.from) + first.text + base.slice(first.to, last.from) + last.text + base.slice(last.to);
}
// `expected` is the version string this tab last read (wbChapterVersion), so
// it carries the base text and metadata; `stored` is what another tab wrote.
function wbMergeRecord(expected, saved, stored) {
  let base;
  try { base = JSON.parse(expected); } catch (e) { return null; }
  if (!Array.isArray(base) || typeof base[1] !== 'string') return null;
  const content = wbMerge3(base[1], saved.content || '', stored.content || '');
  if (content == null) return null;
  const out = { ...stored, content, updated: Math.max(saved.updated || 0, (stored.updated || 0) + 1) };
  const same = (x, y) => (x ?? null) === (y ?? null);
  const fields = ['workbookId', 'file', 'title', 'order'];
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i], was = base[i + 2];
    if (same(saved[f], was) || same(saved[f], stored[f])) continue;
    if (!same(stored[f], was)) return null;      // both tabs renamed/moved it
    out[f] = saved[f];
  }
  return out;
}

/* ── Other tabs ──
   Every tab holds its own copy of the tree. Each write to the shared store
   is announced through localStorage (the `storage` event reaches the other
   tabs, also on file://), and they reread the store: other chapters are
   replaced, and the open one is too while it has no unsaved typing. That is
   what keeps two tabs on different chapters from ever looking stale to each
   other. Focus and visibility re-check in case an announcement was missed. */
const WB_CHANGE_KEY = 'scula:md:change';
function wbAnnounce() {
  try { localStorage.setItem(WB_CHANGE_KEY, Date.now() + ':' + Math.random().toString(36).slice(2)); } catch (e) {}
}
const wbKnownBooks = new Set();  // workbook ids seen in the store by this tab
let wbSyncRunning = null, wbSyncAgain = false, wbSyncTimer = 0;
async function wbSyncFromStore() {
  if (!wbBooted || !wbDraftReady) return;
  if (wbSyncRunning) { wbSyncAgain = true; return wbSyncRunning; }
  wbSyncRunning = (async () => {
    do { wbSyncAgain = false; await wbSyncOnce(); } while (wbSyncAgain);
  })();
  try { await wbSyncRunning; } finally { wbSyncRunning = null; }
}
function wbSyncLater() {
  clearTimeout(wbSyncTimer);
  wbSyncTimer = setTimeout(() => wbSyncFromStore(), 150);
}
async function wbSyncOnce() {
  // This tab's own writes update memory after they commit; wait for them.
  if (wbStoreWrites || wbFlushPromise) { wbSyncLater(); return; }
  const gen = wbStoreGen;
  let books, chapters, pending;
  try {
    [books, chapters, pending] = await Promise.all([wbAll(WB_BOOKS), wbAll(WB_CHAPTERS), wbAll(WB_PENDING)]);
  } catch (e) { return; }
  if (gen !== wbStoreGen || wbStoreWrites || wbFlushPromise) { wbSyncLater(); return; }
  let changed = false, openChanged = false;
  const storedBooks = new Map((books || []).map(b => [b.id, b]));
  const sameRecord = (x, y) => {
    const keys = Object.keys(x);
    return keys.length === Object.keys(y).length && keys.every(k => JSON.stringify(x[k]) === JSON.stringify(y[k]));
  };
  for (const b of storedBooks.values()) {
    const mine = wbBook(b.id);
    if (!mine) { wbBooks.push({ ...b }); changed = true; }
    else if (!sameRecord(mine, b)) {
      Object.keys(mine).forEach(k => { if (!(k in b)) delete mine[k]; });
      Object.assign(mine, b); changed = true;
    }
  }
  // Drop only what this tab once saw stored: a book or chapter it created a
  // moment ago may not have reached the store yet.
  wbBooks = wbBooks.filter(b => {
    const keep = storedBooks.has(b.id) || !wbKnownBooks.has(b.id);
    if (!keep) changed = true;
    return keep;
  });
  wbKnownBooks.clear();
  storedBooks.forEach((b, id) => wbKnownBooks.add(id));
  wbBooks.sort(wbByOrder);

  const storedChapters = new Map((chapters || []).map(c => [c.id, c]));
  for (const stored of storedChapters.values()) {
    const version = wbChapterVersion(stored);
    const ch = wbChapter(stored.id);
    if (!ch) {
      wbChapters.push({ ...stored });
      wbChapterVersions.set(stored.id, version);
      changed = true;
      continue;
    }
    if (wbChapterVersions.get(stored.id) === version) continue;
    if (stored.id === wbCurrentId) {
      // Unsaved typing stays; its autosave merges with this (wbPersist).
      if (wbDirty || editor.value !== (ch.content || '')) { flushChapter(); continue; }
      openChanged = true;
    }
    Object.keys(ch).forEach(k => { if (!(k in stored)) delete ch[k]; });
    Object.assign(ch, stored);
    wbChapterVersions.set(stored.id, version);
    changed = true;
  }
  const gone = wbChapters.filter(c => !storedChapters.has(c.id) && wbChapterVersions.has(c.id));
  if (gone.length) {
    changed = true;
    wbChapters = wbChapters.filter(c => !gone.includes(c));
    gone.forEach(c => { wbChapterVersions.delete(c.id); wbPendingIds.delete(c.id); });
    // Deleted elsewhere: the text stays on screen as a loose file, flagged.
    if (gone.some(c => c.id === wbCurrentId)) detachChapter();
  }
  (pending || []).forEach(r => {
    if (r && storedChapters.has(r.chapterId) && !wbPendingIds.has(r.chapterId)) {
      wbPendingIds.add(r.chapterId); changed = true;
    }
  });
  if (openChanged) {
    const ch = wbChapter(wbCurrentId);
    wbReplaceEditorText(ch.content || '');
    wbFileLabel(ch.file);
    updatePreview(); updateStatus(); updateNav();
    wbDraftWrite();
    wbSay(t('wbTabUpdated'));
  }
  if (changed) renderWorkbooks();
}
// Replace the editor's text without moving the caret or scroll for the
// person reading it. The previous text stays one undo step away, unless
// `quiet` (the autosaved date line, which is not the person's edit).
function wbReplaceEditorText(text, quiet) {
  const old = editor.value;
  if (old === text) return;
  let p = 0;
  while (p < old.length && p < text.length && old[p] === text[p]) p++;
  const shift = at => at <= p ? at : Math.max(p, at + text.length - old.length);
  const start = shift(editor.selectionStart), end = shift(editor.selectionEnd);
  const dir = editor.selectionDirection, top = editor.scrollTop;
  if (!quiet) undoMark(false);
  editor.value = text;
  try { editor.setSelectionRange(start, end, dir); } catch (e) {}
  editor.scrollTop = top;
  // The caret remembered while this tab was in the background, too.
  if (typeof returnSnap !== 'undefined' && returnSnap) {
    returnSnap.s = shift(returnSnap.s); returnSnap.e = shift(returnSnap.e);
  }
}
// A real conflict: the competing copy now holds exactly this editor's text,
// so the editor continues there. Further typing saves into the copy instead
// of producing a new copy on every autosave.
function wbContinueInCopy(copy) {
  wbCurrentId = copy.id;
  wbDirty = editor.value !== (copy.content || '');
  wbFileLabel(copy.file);
  wbOpenBooks.add(copy.workbookId);
  wbMetaSet('last', copy.id).catch(() => {});
  wbDraftWrite();
  renderWorkbooks();
  wbSay(t('wbConflictMoved', copy.title), true);
  if (wbDirty) { clearTimeout(wbSaveTimer); wbSaveTimer = setTimeout(() => { flushChapter(); }, 800); }
  wbSyncLater();               // and pick up the other tab's version of the original
}
window.addEventListener('storage', event => { if (event.key === WB_CHANGE_KEY) wbSyncFromStore(); });
window.addEventListener('focus', () => wbSyncFromStore());
document.addEventListener('visibilitychange', () => { if (!document.hidden) wbSyncFromStore(); });

/* ── Pending edits ──
   Autosave already writes the open chapter's text straight to IndexedDB.
   wbPendingIds additionally remembers *which* chapters have changed since
   their .md file was last written — in memory and in the `pending` store,
   so the list survives a reload. A marker is dropped when that chapter's
   file is written by saveToWorkbook() or syncNow(). */
function wbPendingRecord(ch) {
  return { chapterId: ch.id, workbookId: ch.workbookId, content: ch.content, updated: ch.updated || Date.now() };
}
async function wbPendingMark(ch) {
  wbPendingIds.add(ch.id);
  try { await wbPut(WB_PENDING, wbPendingRecord(ch)); }
  catch (e) {}
}
async function wbPendingClear(id, saved) {
  if (!saved) {
    wbPendingIds.delete(id);
    try { await wbDrop(WB_PENDING, id); } catch (e) {}
    return true;
  }
  let cleared = false;
  const matches = () => {
    const current = wbChapter(id);
    return current && current.content === saved.content && current.updated === saved.updated
      && current.workbookId === saved.workbookId && current.file === saved.file
      && !(id === wbCurrentId && wbDirty && editor.value !== saved.content);
  };
  try {
    // Compare and delete in one transaction so a newer marker cannot be
    // removed between reading its version and completing the old save.
    const db = await wbDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction([WB_CHAPTERS, WB_PENDING], 'readwrite');
      const store = tx.objectStore(WB_PENDING);
      const chapterReq = tx.objectStore(WB_CHAPTERS).get(id);
      const req = store.get(id);
      req.onsuccess = () => {
        const pending = req.result;
        if (!matches() || wbChapterVersion(chapterReq.result) !== wbChapterVersion(saved)) return;
        if (pending && (pending.content !== saved.content || pending.updated !== saved.updated
          || pending.workbookId !== saved.workbookId)) return;
        store.delete(id);
        wbPendingIds.delete(id); // a later mark may re-add it while this transaction finishes
        cleared = true;
      };
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }).finally(() => db.close());
  } catch (e) {
    if (cleared) wbPendingIds.add(id);
    return false;
  }
  return cleared && matches();
}

/* ── The draft journal ──
   Autosave writes the open chapter to IndexedDB, but two moments are outside
   it: text in a loose "untitled.md" (there is no chapter to write to) and the
   gap between a keystroke and the 800 ms autosave. A tab that goes away in
   either of them takes that text with it — and browsers discard an idle tab
   after a few minutes, then reload it when you come back.

   So every change also lands in localStorage, synchronously, tagged with the
   chapter it belongs to ('' for a loose file) and its base revision. Each
   tab also keeps an isolated sessionStorage journal. Boot recovers edits
   against that base, preserving conflicts separately. § E. */
const WB_DRAFT_KEY = 'scula:md:draft';
let wbDraftTimer = 0;
let wbDraftReady = false;    // boot reconciles first; until then, nothing is written
let wbDraftFailed = false;   // the tab's reload recovery could not be updated

function wbDraftUnavailable() { return wbDraftFailed && !wbCurrentId && !!editor.value; }
function wbPaintDraftWarning() {
  const el = document.getElementById('wb-draft-warning');
  if (el) el.hidden = !wbDraftUnavailable();
}
// A direct download stays usable even when browser storage is blocked/full.
function wbExportLooseDraft() {
  const url = URL.createObjectURL(new Blob([editor.value], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = wbFileLabel() || 'untitled.md';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// The header's file name, read or written in one place.
function wbFileLabel(text) {
  const el = document.getElementById('current-file');
  if (!el) return '';
  if (text != null) el.textContent = text;
  return (el.textContent || '').trim();
}
function wbDraftWrite() {
  clearTimeout(wbDraftTimer);
  if (!wbDraftReady) return;
  const draft = JSON.stringify({
    id: wbCurrentId || '', name: wbFileLabel(), text: editor.value, at: Date.now(),
    base: wbChapterVersions.get(wbCurrentId) || null,
    dirty: wbDirty || !!(wbCurrentId && editor.value !== (wbChapter(wbCurrentId)?.content || '')),
    conflictId: wbConflictCopies.get(wbCurrentId)?.chapter.id || null, tab: true
  });
  // sessionStorage survives reload/discard and is isolated from other tabs.
  // A shared journal failure must not prevent this tab from recovering.
  try {
    sessionStorage.setItem(WB_DRAFT_KEY, draft);
    wbDraftFailed = false;
  } catch (e) { wbDraftFailed = true; }
  // Keep the shared journal for other readers, but never resume another tab's.
  try { localStorage.setItem(WB_DRAFT_KEY, draft); } catch (e) {}
  wbPaintDraftWarning();     // failure is visible without blocking editing/export
}
function wbDraftRead() {
  let own = null, shared = null;
  try { own = JSON.parse(sessionStorage.getItem(WB_DRAFT_KEY) || 'null'); } catch (e) {}
  try { shared = JSON.parse(localStorage.getItem(WB_DRAFT_KEY) || 'null'); } catch (e) {}
  const d = shared && !shared.tab && (!own || shared.at > own.at) ? shared : own;
  return d && typeof d.text === 'string' ? d : null;
}
/* Unflushed text from this tab's journal. Boot checks its base before writing
   it back; older journals without a base retain the timestamp comparison. */
function wbDraftAhead(draft, ch) {
  if (!draft || !ch || draft.id !== ch.id) return null;
  if (draft.text === (ch.content || '')) return null;
  if (draft.base) return draft.dirty ? draft.text : null;
  if ((draft.at || 0) <= (ch.updated || 0)) return null;
  return draft.text;
}
/* Every path that changes the editor ends in updateStatus(), which is why
   that is where this hangs: one hook for the journal and for the flag. */
function wbEditorChanged() {
  wbPaintAttach();
  wbPaintDraftWarning();
  if (!wbDraftReady) return;
  clearTimeout(wbDraftTimer);
  wbDraftTimer = setTimeout(wbDraftWrite, 700);
}
/* An editor holding text that belongs to no chapter is the state this bug was
   made of: autosave returns early, so the text lives only in the journal. The
   file name says it in --danger rather than looking like a saved file. */
function wbPaintAttach() {
  const el = document.getElementById('current-file');
  if (!el) return;
  const loose = !wbCurrentId && !!editor.value.trim();
  el.classList.toggle('loose', loose);
  if (loose) el.title = t('looseTip'); else el.removeAttribute('title');
}

/* ── Small helpers ── */
function wbNewId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function wbByOrder(a, b) { return (a.order || 0) - (b.order || 0) || (a.created || 0) - (b.created || 0); }
function wbBook(id) { return wbBooks.find(b => b.id === id) || null; }
function wbChapter(id) { return wbChapters.find(c => c.id === id) || null; }
function wbChaptersOf(id) { return wbChapters.filter(c => c.workbookId === id).sort(wbByOrder); }

// A name every file system accepts. Romanian diacritics survive — they are
// valid in file names everywhere the apps run, and stripping them would make
// the folder unrecognisable next to the UI it mirrors.
function wbSlug(name, fallback) {
  let s = String(name || '').trim()
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
  if (s.length > 60) s = s.slice(0, 60).replace(/-+$/, '');
  return s || fallback;
}
// Preserve cloud mirror names unless another ID already owns them here.
function wbUniqueFolder(name, exceptId, folder) {
  const base = folder || wbSlug(name, t('untitledWorkbook'));
  const taken = new Set(wbBooks.filter(b => b.id !== exceptId).map(b => b.folder.toLowerCase()));
  let n = base, i = 1;
  while (taken.has(n.toLowerCase())) n = base + '-' + (++i);
  return n;
}
function wbUniqueFile(workbookId, title, exceptId, file) {
  const dot = file ? file.lastIndexOf('.') : -1;
  const base = file ? (dot > 0 ? file.slice(0, dot) : file) : wbSlug(title, t('untitledChapter'));
  const ext = file ? (dot > 0 ? file.slice(dot) : '') : '.md';
  const taken = new Set(wbChapters.filter(c => c.workbookId === workbookId && c.id !== exceptId)
                                  .map(c => c.file.toLowerCase()));
  let n = base + ext, i = 1;
  while (taken.has(n.toLowerCase())) n = base + '-' + (++i) + ext;
  return n;
}
function wbSay(msg, alsoToast) {
  const el = document.getElementById('stat-wb');
  if (el) el.textContent = msg || '';
  if (alsoToast && msg && typeof ScuLaFolder !== 'undefined') ScuLaFolder.toast(msg);
}
// A chapter's name, read out of the text itself: the first heading, or the
// fallback the caller knows (the file name, usually).
function wbTitleFromText(text, fallback) {
  const m = String(text || '').match(/^#{1,3}\s+(.+)$/m);
  const head = m ? m[1].trim().slice(0, 80) : '';
  return head || fallback;
}
function wbGuessTitle() {
  const base = (document.getElementById('current-file').textContent || '').replace(/\.(md|txt)$/i, '');
  return wbTitleFromText(editor.value, base && base !== 'untitled' ? base : t('defaultChapterName'));
}

/* ── The folder mirror ──
   Only the "folder" route owns a directory we can write into. On the share
   and download routes the chapter still lives in IndexedDB, and a person who
   wants the file in their hands uses exportChapter() — docs/FEATURES.md § D. */
function wbFolderMode() {
  return typeof ScuLaFolder !== 'undefined' && ScuLaFolder.mode() === 'folder';
}
// How the last ☁ press's writing into the chosen folder ended, for the
// save/sync row (paintCloud, drive.js): `at` once every chapter was written,
// `error` the sentence saying why some were not. A one-chapter save that
// failed sets `error` too (wbFolderNote); choosing a folder starts afresh.
let wbFolderLast = { at: 0, error: '' };
// `why` is a write's reason for not happening (wbMirrorWrite's `out`):
// 'denied' — the browser may not write there; 'gone' — the folder cannot be
// opened; 'changed' — the chapter changed while it was written, so the next
// press writes it and it is no error; otherwise the browser's error name.
function wbFolderWhy(why, n) {
  return why === 'denied' ? t('folderDenied')
    : why === 'gone' ? t('folderGone')
    : why === 'QuotaExceededError' ? t('folderFull')
    : t('folderFailed', { n: n || 1, why: why || 'Error' });
}
function wbFolderNote(saved) {
  if (!saved.failed || saved.why === 'changed') return;
  wbFolderLast = { at: wbFolderLast.at, error: wbFolderWhy(saved.why, 1) };
  paintCloud();
}
window.addEventListener('scula-folder', () => {
  wbFolderLast = { at: 0, error: '' };
  if (typeof paintCloud === 'function') paintCloud();
});
// Some storage providers (Chrome on Android, an SMB share) write over a file
// without cutting it: a shorter body keeps the end of the old file after it.
// The file is then made again — a new one has nothing to keep. Resolves the
// handle that holds `blob`; a longer file that does not begin with it was
// written by someone else meanwhile and is left as it is. A file that cannot
// be looked at after its write closed is taken as written.
async function wbWholeFile(dir, name, fh, blob) {
  let f;
  try { f = await fh.getFile(); } catch (e) { return fh; }
  if (f.size <= blob.size) return fh;
  const there = new Uint8Array(await f.slice(0, blob.size).arrayBuffer());
  const ours = new Uint8Array(await blob.arrayBuffer());
  if (there.some((b, i) => b !== ours[i])) return fh;
  await dir.removeEntry(name);
  const fresh = await dir.getFileHandle(name, { create: true });
  const w = await fresh.createWritable();
  try { await w.write(blob); await w.close(); }
  catch (e) { try { await w.abort(); } catch (_) {} throw e; }
  return fresh;
}
async function wbMirrorWrite(book, chapter, text, validate, out) {
  if (!wbFolderMode()) return null;
  out = out || {};
  try {
    const md = await ScuLaFolder.dir(!wbMirrorAsked);           // <root>/markdown
    wbMirrorAsked = true;
    // The root still allowed means its markdown folder could not be opened.
    if (!md) { out.why = await ScuLaFolder.rootDir(false) ? 'gone' : 'denied'; return null; }
    const bookDir = await md.getDirectoryHandle(book.folder, { create: true });
    let fh = await bookDir.getFileHandle(chapter.file, { create: true });
    // A file that already holds this text is left as it is: its date keeps
    // saying when the chapter last changed, not when it was last synced (a
    // ☁ press writes every chapter).
    const blob = new Blob([text], { type: 'text/markdown' });
    let same = false;
    try { const cur = await fh.getFile(); same = cur.size === blob.size && await cur.text() === text; } catch (e) {}
    if (!same) {
      const w = await fh.createWritable();
      if (validate && !await validate()) { await w.abort(); out.why = 'changed'; return null; }
      await w.write(blob);
      if (validate && !await validate()) { await w.abort(); out.why = 'changed'; return null; }
      await w.close();
      fh = await wbWholeFile(bookDir, chapter.file, fh, blob);
    }
    // This device's own write, not an outside change (wbFolderCheck).
    try {
      const f = await fh.getFile();
      await wbSeenUpdate(seen => { seen[chapter.id] = { path: book.folder + '/' + chapter.file, tag: wbFileTag(f) }; });
    } catch (e) {}
    return ScuLaFolder.name() + '/' + ScuLaFolder.subdir() + '/' + book.folder + '/' + chapter.file;
  } catch (e) { out.why = (e && e.name) || 'Error'; return null; }
}
// Explicit saves accept a local-only route, but a requested folder write
// must keep its retry marker until the writable has closed successfully.
async function wbSaveMirror(book, chapter) {
  // A file changed outside the app is read before anything is written over it.
  await wbFolderCheckIdle();
  // Chapter objects are updated in place by autosave. Keep the exact body
  // and revision handed to this write across every asynchronous step.
  chapter = { ...chapter };
  book = { ...book };
  const folder = wbFolderMode();
  if (folder) {
    // Serialize file commits across tabs. A newer save cannot close its file
    // before an older writable and then be overwritten by that old close.
    if (!navigator.locks) {
      try { await wbMirrorPendingMark(chapter.id); } catch (e) {}
      return { path: null, failed: true, pending: true };
    }
    return navigator.locks.request(WB_DB + ':mirror:' + chapter.id, async () => {
      try { return await wbSaveMirrorVersion(book, chapter, true); }
      catch (e) { return { path: null, failed: true, pending: true, why: (e && e.name) || 'Error' }; }
    });
  }
  return wbSaveMirrorVersion(book, chapter, false);
}
// Refresh retry metadata from the durable record, never from a stale cache.
async function wbMirrorPendingMark(id) {
  const db = await wbDb();
  let current;
  await new Promise((resolve, reject) => {
    const tx = db.transaction([WB_CHAPTERS, WB_PENDING], 'readwrite');
    const req = tx.objectStore(WB_CHAPTERS).get(id);
    req.onsuccess = () => {
      current = req.result;
      if (!current) return;
      tx.objectStore(WB_PENDING).put({ chapterId: id, workbookId: current.workbookId,
        content: current.content, updated: current.updated });
      wbPendingIds.add(id);
    };
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }).finally(() => db.close());
  return current;
}
async function wbSaveMirrorVersion(book, chapter, folder) {
  const version = wbChapterVersion(chapter);
  const validate = async () => wbChapterVersion(await wbTx(WB_CHAPTERS, 'readonly', s => s.get(chapter.id))) === version;
  if (folder && wbChapterVersion(await wbMirrorPendingMark(chapter.id)) !== version) {
    return { path: null, failed: true, pending: true, why: 'changed' };
  }
  const out = {};
  const path = await wbMirrorWrite(book, chapter, chapter.content || '', folder ? validate : null, out);
  const failed = folder && !path;
  const cleared = !failed && await wbPendingClear(chapter.id, chapter);
  // A durable edit or a dirty editor during the file write still needs a
  // retry. Keep its authoritative marker instead of the captured old text.
  const current = wbChapter(chapter.id);
  if (!cleared && current) await wbMirrorPendingMark(chapter.id);
  return { path, failed, pending: !cleared, why: failed ? out.why || 'Error' : '' };
}
// Best effort, and never recursive: only files this app knows it wrote are
// removed, and an empty workbook folder is dropped only if the FS agrees it
// is empty. Nothing a person put there by hand is ever deleted.
async function wbMirrorRemove(folder, file) {
  if (!wbFolderMode()) return;
  try {
    const md = await ScuLaFolder.dir(true);
    if (!md) return;
    const bookDir = await md.getDirectoryHandle(folder);
    if (file) await bookDir.removeEntry(file);
    else await md.removeEntry(folder);
  } catch (e) { /* not there, or not empty — leave it alone */ }
}

/* ── The mirror, read back ──
   The mirror used to run one way only: records here, files there. But the
   folder is a folder — a person drops a directory of notes into
   <root>/markdown, or a .md next to the ones a workbook already owns, and
   means those to be a workbook and a chapter. So the sync pass (syncNow)
   looks before it writes, and so does the moment a folder is chosen.

   A directory whose name matches no book.folder becomes a workbook; a text
   file inside one whose name matches no chapter.file of that workbook
   becomes a chapter, carrying the file's own text and its first heading (or
   its file name) as the title. Matching is case-insensitive, because two of
   the three file systems these apps run on are.

   This pass only ever *adds*. A file a chapter already owns is left exactly
   as it is — reading it back would quietly overwrite an edit made here that
   hasn't reached disk yet — and nothing on disk is renamed or removed.
   docs/FEATURES.md § E. */
const WB_ADOPT_RE = /\.(md|markdown|txt)$/i;

// What was deleted and still stands in the folder goes (see "Deleted files"
// in drive.js), or the pass below would take it back as a new chapter. A
// file written after the delete is a new one and stays; so does a folder
// that still holds something.
async function wbSweepFolder(md) {
  for (const gone of await cloudGoneList()) {
    try {
      if (!gone.file) { await md.removeEntry(gone.folder); continue; }
      const dir = await md.getDirectoryHandle(gone.folder);
      const file = await (await dir.getFileHandle(gone.file)).getFile();
      if (file.lastModified <= gone.when) await dir.removeEntry(gone.file);
    } catch (e) { /* not there, or not empty */ }
  }
}

async function wbDirEntries(handle, kind) {
  const out = [];
  if (!handle || typeof handle.values !== 'function') return out;
  try {
    for await (const entry of handle.values()) if (entry.kind === kind) out.push(entry);
  } catch (e) { return out; }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

// One pass at a time: two that overlap (a folder just chosen, then a press)
// would both find the same file unowned and make two chapters of it.
// `quiet` never raises the browser's permission prompt — for the callers
// that are not inside a click.
let wbAdoptQueue = Promise.resolve();
function wbAdoptFromFolder(quiet) {
  const run = () => wbAdoptRun(quiet);
  return (wbAdoptQueue = wbAdoptQueue.then(run, run));
}
async function wbAdoptRun(quiet) {
  const found = { books: 0, chapters: 0 };
  if (!wbFolderMode()) return found;
  let md = null;
  try {
    md = await ScuLaFolder.dir(quiet ? false : !wbMirrorAsked);   // <root>/markdown
    if (!quiet) wbMirrorAsked = true;
  } catch (e) { return found; }
  if (!md) return found;
  await wbSweepFolder(md);

  for (const entry of await wbDirEntries(md, 'directory')) {
    if (entry.name.charAt(0) === '.') continue;           // hidden / system, not a workbook
    const folder = entry.name;
    let book = wbBooks.find(b => (b.folder || '').toLowerCase() === folder.toLowerCase());
    if (!book) {
      // The folder name is the workbook's name as well as its folder: it is
      // what the person typed, and wbSlug() would only take it further from
      // the tree it has to keep matching.
      book = {
        id: wbNewId('wb_'), name: folder, folder: folder,
        created: Date.now(), updated: Date.now(), order: wbBooks.length
      };
      wbBooks.push(book);
      if (!await wbPersist(WB_BOOKS, book)) { wbBooks.pop(); continue; }
      wbOpenBooks.add(book.id);
      found.books++;
    }

    const taken = new Set(wbChaptersOf(book.id).map(c => (c.file || '').toLowerCase()));
    let order = wbChaptersOf(book.id).length;
    for (const fileEntry of await wbDirEntries(entry, 'file')) {
      if (!WB_ADOPT_RE.test(fileEntry.name)) continue;
      if (taken.has(fileEntry.name.toLowerCase())) continue;
      let file, text;
      try { file = await fileEntry.getFile(); text = await file.text(); }
      catch (e) { continue; }
      const ch = {
        id: wbNewId('ch_'), workbookId: book.id,
        title: wbTitleFromText(text, fileEntry.name.replace(/\.[^.]+$/, '')),
        file: fileEntry.name, content: text,
        created: file.lastModified || Date.now(),
        updated: file.lastModified || Date.now(),
        order: order
      };
      wbChapters.push(ch);
      if (!await wbPersist(WB_CHAPTERS, ch)) { wbChapters.pop(); continue; }
      taken.add(ch.file.toLowerCase());
      order++;
      found.chapters++;
    }
  }
  return found;
}
// Outside a press: when a folder is chosen on this page, and on the first
// visit to a device whose folder was chosen on another page. Reads only what
// the browser already allows, says what it found, and lets Drive catch up.
async function wbAdoptQuietly() {
  if (!wbBooted) return;
  const found = await wbAdoptFromFolder(true);
  if (!found.books && !found.chapters) return;
  renderWorkbooks();
  wbSay(t('wbAdopted', found), true);
  cloudAutoSync();
}
window.addEventListener('scula-folder', ev => {
  if (ev.detail && ev.detail.mode === 'folder') wbAdoptQuietly();
});

/* ── One workbook per name ──
   A workbook is known by its id, but a folder taken in on a device whose
   store did not know it yet (a new browser, a cleared one) gets a new id,
   and every sync after that listed both: Bursa/ and Bursa-2/, on the NAS
   and in the markdown folder, the same chapters in each. So two workbooks
   whose names make the same folder name (wbTwinKey: "ai automation" and
   "ai-automation") are one. The oldest stands — the same choice on every
   device — with its name and the shortest of their folders; the others'
   chapters move into it. A chapter whose file name and text (the "last
   updated" line aside) it already has is that same chapter: the newer
   version stands and the other record goes, leaving a grave so the NAS,
   Drive and the other devices let it go too. Other text under a name it
   has is a chapter of its own and moves in under the next free name: no
   text is ever dropped, and nothing is copied aside. The syncs fold after their downloads and before
   anything goes up (nasRound, cloudSync), so a twin made on another device
   is folded before it reaches a folder. `leave(id)`: true for a workbook
   whose group waits for a later pass (a chapter of it not brought down).
   Resolves { books, chapters, moved }: the ids that went, and the chapters
   that changed workbook. docs/FEATURES.md § O, "One workbook per name". */
function wbTwinKey(name) { return wbSlug(String(name || '').normalize('NFC'), '').toLowerCase(); }
function wbTwinOf(name, exceptId) {
  const key = wbTwinKey(name);
  return key ? wbBooks.find(b => b.id !== exceptId && wbTwinKey(b.name) === key) || null : null;
}
async function wbFoldTwins(leave) {
  const out = { books: new Set(), chapters: new Set(), moved: new Set() };
  const groups = new Map();
  for (const b of wbBooks) {
    const key = wbTwinKey(b.name);
    if (key) groups.set(key, (groups.get(key) || []).concat([b]));
  }
  // A record is changed or dropped only as it was read: one saved meanwhile
  // (here, in another tab, typed in) waits for the next pass.
  const asRead = lc => {
    const base = wbChapterVersion(lc), was = lc.content || '';
    return { base, unchanged: () => wbChapterVersion(wbChapter(lc.id)) === base
      && !(lc.id === wbCurrentId && (wbDirty || editor.value !== was)) && !wbFlushPromise };
  };
  const apply = async (lc, next) => {
    const { base, unchanged } = asRead(lc);
    if (!await wbPullApply(lc.id, next, { ...lc }, base, unchanged)) return false;
    Object.assign(lc, next);
    return true;
  };
  const drop = async lc => {
    const { base, unchanged } = asRead(lc);
    let gone = false;
    await wbTx(WB_CHAPTERS, 'readwrite', s => {
      const req = s.get(lc.id);
      req.onsuccess = () => {
        if (!unchanged() || wbChapterVersion(req.result) !== base) return;
        s.delete(lc.id);
        s.transaction.objectStore(WB_PENDING).delete(lc.id);
        gone = true;
      };
      return req;
    }).catch(() => {});
    if (!gone) return false;
    wbChapterVersions.delete(lc.id); wbConflictCopies.delete(lc.id); wbPendingIds.delete(lc.id);
    wbChapters = wbChapters.filter(c => c.id !== lc.id);
    return true;
  };
  const lower = s => String(s || '').toLowerCase();
  for (const group of groups.values()) {
    if (group.length < 2 || group.some(b => leave && leave(b.id))) continue;
    // A chapter of one of them being typed in: the whole group waits until it is saved.
    const cur = wbCurrentId && wbChapter(wbCurrentId);
    if (cur && group.some(b => b.id === cur.workbookId) && (wbDirty || editor.value !== (cur.content || ''))) continue;
    group.sort((a, b) => (a.created || 0) - (b.created || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const keep = group[0], oldFolder = keep.folder;
    const was = group.flatMap(b => wbChaptersOf(b.id).map(c => ({ folder: b.folder, file: c.file })));
    const touched = new Set();
    let reopen = null;
    for (const lb of group.slice(1)) {
      for (const c of wbChaptersOf(lb.id)) {
        const twin = wbChaptersOf(keep.id).find(k => lower(k.file) === lower(c.file));
        // The same file with the same text (the "last updated" line aside) is
        // the same chapter. Other text under that name is a chapter of its
        // own — two devices may each have written one — and moves in under
        // the next free name, as two such chapters of one workbook always do.
        if (!twin || wbUnstampText(c.content) !== wbUnstampText(twin.content)) {
          const moved = { ...c, workbookId: keep.id, file: wbUniqueFile(keep.id, c.title, c.id, c.file),
                          order: wbChaptersOf(keep.id).length, updated: Date.now() };
          if (await apply(c, moved)) { out.moved.add(c.id); touched.add(c.id); }
          continue;
        }
        // Of the two, the newer version stands (its date line).
        if ((c.content || '') !== (twin.content || '') && (c.updated || 0) > (twin.updated || 0)) {
          if (!await apply(twin, { ...twin, content: c.content || '', updated: c.updated })) continue;
          touched.add(twin.id);
          if (twin.id === wbCurrentId) reopen = twin;
        }
        if (!await drop(c)) continue;
        await cloudTombstone(c.id);
        await calFoldChapter(c.id, twin.id);
        out.chapters.add(c.id);
        if (c.id === wbCurrentId) reopen = twin;
      }
      if (wbChaptersOf(lb.id).length || !await wbDeleteLocal([], lb)) continue;
      await cloudTombstone(lb.id);
      wbBooks = wbBooks.filter(b => b.id !== lb.id);
      if (wbOpenBooks.delete(lb.id)) wbOpenBooks.add(keep.id);
      out.books.add(lb.id);
    }
    const gone = group.filter(b => out.books.has(b.id));
    if (gone.length) {
      // Bursa, not Bursa-2: the shortest folder name among the workbooks
      // that went and this one. The stamp moves either way, so the NAS and
      // Drive take the folder name from here too.
      const folder = [keep].concat(gone).map(b => b.folder)
        .sort((a, b) => a.length - b.length || (a === oldFolder ? -1 : b === oldFolder ? 1 : 0))[0];
      const book = { ...keep, folder, updated: Date.now() };
      if (await wbPersist(WB_BOOKS, book)) Object.assign(keep, book);
      if (keep.folder !== oldFolder) wbChaptersOf(keep.id).forEach(c => touched.add(c.id));
    }
    if (reopen) loadChapterIntoEditor(reopen);
    if (!touched.size && !gone.length) continue;
    // The markdown folder follows: what changed is written where it now
    // belongs, then what stood under the old names goes (an emptied folder
    // too; one that still holds something stays).
    if (wbFolderMode()) {
      const live = new Set(wbChapters.map(c => { const b = wbBook(c.workbookId); return b ? lower(b.folder + '/' + c.file) : ''; }));
      for (const c of wbChaptersOf(keep.id)) if (touched.has(c.id)) await wbSaveMirror(keep, c);
      const stale = was.filter(w => !live.has(lower(w.folder + '/' + w.file)));
      for (const w of stale) await wbMirrorRemove(w.folder, w.file);
      for (const f of new Set([oldFolder].concat(gone.map(b => b.folder)))) if (lower(f) !== lower(keep.folder)) await wbMirrorRemove(f, null);
      await cloudGoneAdd(stale.map(w => [w.folder, w.file]));
    } else {
      for (const c of wbChaptersOf(keep.id)) if (touched.has(c.id)) await wbPendingMark(c);
    }
  }
  if (out.books.size || out.chapters.size) renderWorkbooks();
  return out;
}

/* ── Chapter files changed outside the app ──
   A chapter's .md edited in another program is taken back in when the page
   gets focus, at boot and at the start of a ☁ press, if the file is newer
   than the chapter's last save here. The newest version wins; nothing is
   copied aside. What this device last wrote into each file (path and
   size:lastModified, in the meta store) tells its own writes apart from an
   outside change whatever the dates say: a ☁ press writes every file, so a
   file is often newer than a chapter Drive or the NAS brings in later.
   docs/FEATURES.md § E, "Chapter files changed outside the app". */
const WB_SEEN_KEY = 'folderSeen';
function wbFileTag(file) { return file.size + ':' + file.lastModified; }
// Read and write in one transaction, so two tabs never drop each other's entries.
function wbSeenUpdate(change) {
  return wbTx(WB_META, 'readwrite', s => {
    const req = s.get(WB_SEEN_KEY);
    req.onsuccess = () => {
      const seen = req.result && typeof req.result === 'object' ? req.result : {};
      change(seen);
      s.put(seen, WB_SEEN_KEY);
    };
    return req;
  }).catch(() => {});
}
let wbFolderCheckRun = null;   // one pass at a time; a second caller joins it
function wbFolderCheck() {
  if (!wbFolderCheckRun) {
    wbFolderCheckRun = wbFolderCheckOnce().catch(() => 0).finally(() => { wbFolderCheckRun = null; });
  }
  return wbFolderCheckRun;
}
async function wbFolderCheckIdle() {
  while (wbFolderCheckRun) await wbFolderCheckRun;
}
// Resolves to the number of chapters taken from their files.
async function wbFolderCheckOnce() {
  if (!wbBooted || !wbDraftReady) return 0;
  try { await ScuLaFolder.ready; } catch (e) {}
  if (!wbFolderMode()) return 0;
  const md = await ScuLaFolder.dir(false);        // never the permission prompt
  if (!md) return 0;
  const seen = (await wbMetaGet(WB_SEEN_KEY).catch(() => null)) || {};
  const learnt = {};
  let took = 0;
  for (const book of wbBooks.slice()) {
    let dir;
    try { dir = await md.getDirectoryHandle(book.folder); } catch (e) { continue; }
    for (const ch of wbChaptersOf(book.id)) {
      let file;
      try { file = await (await dir.getFileHandle(ch.file)).getFile(); } catch (e) { continue; }
      const path = book.folder + '/' + ch.file, tag = wbFileTag(file), saw = seen[ch.id];
      if (saw && saw.path === path && saw.tag === tag) continue;   // as this device left it
      if (!(file.lastModified > (ch.updated || 0))) continue;       // the save here is newer
      const base = wbChapterVersion(ch), was = ch.content || '';
      const typing = () => ch.id === wbCurrentId && (wbDirty || editor.value !== was);
      if (typing()) continue;                                        // being typed in: newer still
      let text;
      try { text = await file.text(); } catch (e) { continue; }
      if (text === was) { learnt[ch.id] = { path, tag }; continue; }
      let next = null;
      try {
        await wbTx(WB_CHAPTERS, 'readwrite', s => {
          const req = s.get(ch.id);
          req.onsuccess = () => {
            // Changed meanwhile — here, in another tab or by a sync: the next look decides.
            if (wbChapterVersion(req.result) !== base || wbChapterVersion(wbChapter(ch.id)) !== base || typing()) return;
            next = { ...req.result, content: text, updated: file.lastModified };
            s.put(next);
            s.transaction.objectStore(WB_PENDING).delete(ch.id);   // the file already holds it
          };
          return req;
        });
      } catch (e) { continue; }
      if (!next) continue;
      Object.assign(wbChapter(ch.id) || {}, next);
      wbChapterVersions.set(ch.id, wbChapterVersion(next));
      wbPendingIds.delete(ch.id);
      wbRecordResponsibles(text);
      learnt[ch.id] = { path, tag };
      took++;
      if (ch.id === wbCurrentId) {
        wbReplaceEditorText(text);
        updatePreview(); updateStatus(); updateNav();
        wbDraftWrite();
      }
    }
  }
  const live = new Set(wbChapters.map(c => c.id));
  const gone = Object.keys(seen).filter(id => !live.has(id));
  if (gone.length || Object.keys(learnt).length) {
    await wbSeenUpdate(s => { gone.forEach(id => { delete s[id]; }); Object.assign(s, learnt); });
  }
  if (took) renderWorkbooks();
  return took;
}
// Focus and boot. A ☁ press runs its own pass and trades with Drive and the
// NAS itself; here what came in goes up to them on its own.
async function wbFolderCheckQuietly() {
  if (wbSyncBusy) return;
  const took = await wbFolderCheck();
  if (!took) return;
  wbSay(t('wbFolderNewer', took));
  if (wbSyncBusy) return;
  cloudAutoSync();
  if (typeof nasAuto === 'function') nasAuto();
}
window.addEventListener('focus', () => wbFolderCheckQuietly());
document.addEventListener('visibilitychange', () => { if (!document.hidden) wbFolderCheckQuietly(); });

/* ── Panel rendering ── */
function wbActBtn(label, title, fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'wb-act';
  b.textContent = label;
  b.title = title;
  b.setAttribute('aria-label', title);
  b.addEventListener('click', ev => { ev.stopPropagation(); fn(); });
  return b;
}
/* Inline rename for workbook / chapter names in the panel.
   Reachable by double-clicking a name, or focusing it (one click) and
   pressing F2. Enter/blur commits, Escape cancels. */
let wbNameClickTimer = null;   // debounces the single click on a name vs. a dblclick
let wbLastName = null;         // {type,id} of the last name touched — survives repaints, so F2 still targets it

function wbInlineRename(span, current, commit) {
  if (span.getAttribute('contenteditable') === 'true') return;
  const restore = span.textContent;
  span.setAttribute('contenteditable', 'true');
  span.spellcheck = false;
  span.classList.add('wb-name-editing');
  span.textContent = current;
  span.focus();
  const range = document.createRange();
  range.selectNodeContents(span);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);

  let settled = false;
  const cleanup = () => {
    span.removeAttribute('contenteditable');
    span.classList.remove('wb-name-editing');
    span.removeEventListener('keydown', onKey);
    span.removeEventListener('blur', onBlur);
  };
  const cancel = () => {
    if (settled) return;
    settled = true;
    cleanup();
    span.textContent = restore;
  };
  const save = () => {
    if (settled) return;
    settled = true;
    const val = span.textContent.replace(/\s+/g, ' ').trim();
    cleanup();
    span.textContent = restore;          // renderWorkbooks() repaints if the name really changed
    if (val && val !== current) commit(val);
  };
  const onKey = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); save(); }
    else if (e.key === 'Escape') { e.preventDefault(); cancel(); }
  };
  const onBlur = () => save();
  span.addEventListener('keydown', onKey);
  span.addEventListener('blur', onBlur);
}

function wbInlineRenameById(type, id) {
  const esc = window.CSS && CSS.escape ? CSS.escape(id) : id.replace(/"/g, '\\"');
  if (type === 'book') {
    const book = wbBook(id);
    const span = document.querySelector('.wb-book-name[data-wb-id="' + esc + '"]');
    if (book && span) wbInlineRename(span, book.name, v => renameWorkbook(id, v));
  } else {
    const ch = wbChapter(id);
    const span = document.querySelector('.wb-ch-name[data-wb-id="' + esc + '"]');
    if (ch && span) wbInlineRename(span, ch.title, v => renameChapter(id, v));
  }
}

// Wire a name <span> so a click still does its normal job (open/toggle, after a
// short delay), while a double-click renames instead. F2 is handled globally.
function wbBindName(span, type, id, singleClick) {
  span.tabIndex = 0;
  span.dataset.wbId = id;
  span.dataset.wbType = type;
  span.title = t('wbRenameHint');
  span.addEventListener('focus', () => { wbLastName = { type, id }; });
  span.addEventListener('click', (e) => {
    e.stopPropagation();
    wbLastName = { type, id };
    clearTimeout(wbNameClickTimer);
    wbNameClickTimer = setTimeout(singleClick, 230);
  });
  span.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    e.preventDefault();
    clearTimeout(wbNameClickTimer);
    wbInlineRenameById(type, id);
  });
}

let wbDraggedChapterId = null;
let wbMovingChapter = false;
let wbTouchDrag = null;
function wbClearDropHint(endDrag = false) {
  document.querySelectorAll('.wb-drop-before, .wb-drop-after, .wb-drop-append' + (endDrag ? ', .wb-dragging' : ''))
    .forEach(el => el.classList.remove('wb-drop-before', 'wb-drop-after', 'wb-drop-append', 'wb-dragging'));
}
function wbBindChapterDrop(el, bookId, targetId = null) {
  el.dataset.wbDropBook = bookId;
  if (targetId) el.dataset.wbDropChapter = targetId;
  el.addEventListener('dragover', e => {
    if (!wbDraggedChapterId || wbMovingChapter || !wbBook(bookId)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    wbClearDropHint();
    const before = targetId && e.clientY < el.getBoundingClientRect().top + el.offsetHeight / 2;
    el.classList.add(targetId ? (before ? 'wb-drop-before' : 'wb-drop-after') : 'wb-drop-append');
  });
  el.addEventListener('drop', e => {
    if (!wbDraggedChapterId || wbMovingChapter) return;
    e.preventDefault();
    e.stopPropagation();
    const before = targetId && e.clientY < el.getBoundingClientRect().top + el.offsetHeight / 2;
    const id = wbDraggedChapterId;
    wbDraggedChapterId = null;
    wbClearDropHint(true);
    wbMoveChapterTo(id, bookId, targetId, before);
  });
}

// A long press starts a chapter move on touch screens. Until then, the list
// keeps its normal tap and vertical scroll behaviour.
let wbDraggedBookId = null;
function wbBookBefore(el, y) { return y < el.getBoundingClientRect().top + el.offsetHeight / 2; }
function wbBindBookDrop(row, bookId) {
  row.dataset.wbBookRow = bookId;
  row.addEventListener('dragover', e => {
    if (!wbDraggedBookId) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    wbClearDropHint();
    row.classList.add(wbBookBefore(row, e.clientY) ? 'wb-drop-before' : 'wb-drop-after');
  });
  row.addEventListener('drop', e => {
    if (!wbDraggedBookId) return;
    e.preventDefault();
    e.stopPropagation();
    const id = wbDraggedBookId;
    const before = wbBookBefore(row, e.clientY);
    wbDraggedBookId = null;
    wbClearDropHint(true);
    moveWorkbookTo(id, bookId, before);
  });
}
function wbTouchBookAt(x, y) {
  const hit = document.elementFromPoint(x, y);
  const el = hit && hit.closest('[data-wb-book-row]');
  if (!el || !document.getElementById('wb-tree').contains(el)) return null;
  return { el, bookId: el.dataset.wbBookRow, before: wbBookBefore(el, y) };
}
function wbTouchAt(x, y) {
  const hit = document.elementFromPoint(x, y);
  const el = hit && hit.closest('[data-wb-drop-book]');
  if (!el || !document.getElementById('wb-tree').contains(el) || !wbBook(el.dataset.wbDropBook)) return null;
  const targetId = el.dataset.wbDropChapter || null;
  const before = !!targetId && y < el.getBoundingClientRect().top + el.offsetHeight / 2;
  return { el, bookId: el.dataset.wbDropBook, targetId, before };
}
function wbTouchHint(x, y) {
  wbClearDropHint();
  if (wbTouchDrag && wbTouchDrag.kind === 'book') {
    const bt = wbTouchBookAt(x, y);
    if (bt) bt.el.classList.add(bt.before ? 'wb-drop-before' : 'wb-drop-after');
    return bt;
  }
  const target = wbTouchAt(x, y);
  if (target) target.el.classList.add(target.targetId ? (target.before ? 'wb-drop-before' : 'wb-drop-after') : 'wb-drop-append');
  return target;
}
function wbTouchFor(e) {
  return wbTouchDrag && Array.from(e.changedTouches).find(touch => touch.identifier === wbTouchDrag.identifier);
}
document.addEventListener('touchstart', e => {
  if (!wbTouchDrag || e.touches.length < 2) return;
  clearTimeout(wbTouchDrag.timer);
  wbTouchDrag = null;
  wbDraggedChapterId = null;
  wbDraggedBookId = null;
  wbClearDropHint(true);
}, { passive: true });
function wbEndTouchDrag(e, cancelled = false) {
  const touch = wbTouchFor(e);
  if (!touch) return;
  const drag = wbTouchDrag;
  clearTimeout(drag.timer);
  wbTouchDrag = null;
  if (!drag.active) return;
  e.preventDefault(); // also suppresses the synthetic click after a drop
  if (drag.kind === 'book') {
    const bt = cancelled ? null : wbTouchBookAt(touch.clientX, touch.clientY);
    wbDraggedBookId = null;
    wbClearDropHint(true);
    if (bt) moveWorkbookTo(drag.id, bt.bookId, bt.before);
    return;
  }
  const target = cancelled ? null : wbTouchAt(touch.clientX, touch.clientY);
  wbDraggedChapterId = null;
  wbClearDropHint(true);
  if (target) wbMoveChapterTo(drag.id, target.bookId, target.targetId, target.before);
}
document.addEventListener('touchmove', e => {
  const touch = wbTouchFor(e);
  if (!touch) return;
  if (!wbTouchDrag.active) {
    if (Math.hypot(touch.clientX - wbTouchDrag.x, touch.clientY - wbTouchDrag.y) > 8) {
      clearTimeout(wbTouchDrag.timer);
      wbTouchDrag = null;
    }
    return;
  }
  e.preventDefault();
  wbTouchHint(touch.clientX, touch.clientY);
}, { passive: false });
document.addEventListener('touchend', e => wbEndTouchDrag(e), { passive: false });
document.addEventListener('touchcancel', e => wbEndTouchDrag(e, true), { passive: false });

// Forget the remembered name once the user clicks anywhere that isn't a name.
document.addEventListener('click', (e) => {
  if (!e.target.closest || !e.target.closest('.wb-book-name, .wb-ch-name')) wbLastName = null;
}, true);

document.addEventListener('keydown', (e) => {
  if (e.key !== 'F2') return;
  const el = document.activeElement;
  if (el && el.classList && el.classList.contains('wb-book-name')) { e.preventDefault(); wbInlineRenameById('book', el.dataset.wbId); return; }
  if (el && el.classList && el.classList.contains('wb-ch-name')) { e.preventDefault(); wbInlineRenameById('chapter', el.dataset.wbId); return; }
  if (wbLastName) {
    const tag = el && el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (el && el.isContentEditable)) return;
    e.preventDefault();
    clearTimeout(wbNameClickTimer);
    wbInlineRenameById(wbLastName.type, wbLastName.id);
  }
});

function renderWorkbooks() {
  invalidateWikiIndex();      // titles and files are what [[links]] resolve against
  const filterBeforePaint = wbResponsibleFilter;
  wbPaintResponsibleSelect();
  wbPaintStampBtn();
  const tree = document.getElementById('wb-tree');
  if (!tree) return;
  tree.textContent = '';

  if (!wbBooks.length) {
    const empty = document.createElement('div');
    empty.className = 'wb-empty';
    empty.textContent = t('wbEmpty');
    tree.appendChild(empty);
  }

  const orderedBooks = wbBooks.slice().sort(wbByOrder);
  orderedBooks.forEach((book, bookIdx) => {
    const chapters = wbChaptersOf(book.id);
    const todoBook = wbIsTodoBook(book);
    const todoFiltered = todoBook && wbTodoOnly.has(book.id);
    const shownChapters = chapters.filter(ch => {
      const content = ch.id === wbCurrentId ? editor.value : ch.content || '';
      if (wbTaskStatusFilter && !wbChapterHasTaskStatus(content, wbTaskStatusFilter)) return false;
      if (wbImportanceFilter) return wbChapterHasImportanceTask(content, wbImportanceFilter, todoFiltered, wbResponsibleFilter, wbTaskStatusFilter);
      return (!todoFiltered || wbChapterHasOpenTask(ch, content)) &&
        (!wbResponsibleFilter || wbNamesForChapter(ch).has(wbResponsibleFilter));
    });
    if ((wbTaskStatusFilter || wbResponsibleFilter || wbImportanceFilter) && !shownChapters.length) return;
    const open = wbOpenBooks.has(book.id) || ((wbTaskStatusFilter || wbResponsibleFilter || wbImportanceFilter) && shownChapters.length > 0);

    const wrap = document.createElement('div');
    wrap.className = 'wb-book' + (open ? ' open' : '');

    const row = document.createElement('div');
    row.className = 'wb-book-row' + (chapters.some(c => wbPendingIds.has(c.id)) ? ' has-modified' : '');
    row.title = book.folder + '/';
    wbBindChapterDrop(row, book.id);
    wbBindBookDrop(row, book.id);
    row.draggable = true;
    row.addEventListener('dragstart', e => {
      if (wbDraggedChapterId || e.target.closest('[contenteditable="true"]')) { e.preventDefault(); return; }
      clearTimeout(wbNameClickTimer);
      wbDraggedBookId = book.id;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', book.id);
      requestAnimationFrame(() => row.classList.add('wb-dragging'));
    });
    row.addEventListener('dragend', () => { wbDraggedBookId = null; wbClearDropHint(true); });
    row.addEventListener('contextmenu', e => { if (wbTouchDrag && wbTouchDrag.active) e.preventDefault(); });
    row.addEventListener('touchstart', e => {
      if (wbTouchDrag || wbMovingChapter || e.touches.length !== 1 || e.target.closest('.wb-acts, [contenteditable="true"]')) return;
      const touch = e.changedTouches[0];
      const drag = { kind: 'book', id: book.id, identifier: touch.identifier, x: touch.clientX, y: touch.clientY, active: false, timer: null };
      wbTouchDrag = drag;
      drag.timer = setTimeout(() => {
        if (wbTouchDrag !== drag) return;
        drag.active = true;
        clearTimeout(wbNameClickTimer);
        wbDraggedBookId = book.id;
        row.classList.add('wb-dragging');
        wbTouchHint(drag.x, drag.y);
      }, 350);
    }, { passive: true });
    row.addEventListener('click', () => {
      if (open) wbOpenBooks.delete(book.id); else wbOpenBooks.add(book.id);
      renderWorkbooks();
    });

    const twist = document.createElement('span');
    twist.className = 'wb-twist';
    twist.textContent = open ? '▼' : '▶';
    const name = document.createElement('span');
    name.className = 'wb-book-name';
    name.textContent = '📓 ' + book.name;
    wbBindName(name, 'book', book.id, () => {
      if (wbOpenBooks.has(book.id)) wbOpenBooks.delete(book.id); else wbOpenBooks.add(book.id);
      renderWorkbooks();
    });
    const count = document.createElement('span');
    count.className = 'wb-count';
    count.textContent = todoFiltered || wbResponsibleFilter || wbImportanceFilter ? shownChapters.length + '/' + chapters.length : chapters.length;

    const acts = document.createElement('div');
    acts.className = 'wb-acts';
    if (bookIdx > 0) acts.appendChild(wbActBtn('▲', t('moveWorkbookUpTip'), () => moveWorkbook(book.id, -1)));
    if (bookIdx < orderedBooks.length - 1) acts.appendChild(wbActBtn('▼', t('moveWorkbookDownTip'), () => moveWorkbook(book.id, 1)));
    acts.appendChild(wbActBtn('＋', t('addChapterTip'), () => newChapter(book.id)));
    if (todoBook) {
      const fBtn = wbActBtn('☑', t(todoFiltered ? 'filterTodoOffTip' : 'filterTodoOnTip'), () => {
        if (wbTodoOnly.has(book.id)) { wbTodoOnly.delete(book.id); }
        else { wbTodoOnly.add(book.id); wbOpenBooks.add(book.id); }
        renderWorkbooks();
      });
      if (todoFiltered) fBtn.classList.add('on');
      acts.appendChild(fBtn);
    }
    acts.appendChild(wbActBtn('✎', t('renameWorkbookTip'), () => renameWorkbook(book.id)));
    acts.appendChild(wbActBtn('🗑', t('deleteWorkbookTip'), () => deleteWorkbook(book.id)));

    row.appendChild(twist); row.appendChild(name); row.appendChild(count); row.appendChild(acts);
    wrap.appendChild(row);

    const list = document.createElement('div');
    list.className = 'wb-chapters';
    wbBindChapterDrop(list, book.id);
    if (!chapters.length) {
      const none = document.createElement('div');
      none.className = 'wb-ch-empty';
      none.textContent = t('wbNoChapters');
      list.appendChild(none);
    } else if (todoFiltered && !shownChapters.length) {
      const none = document.createElement('div');
      none.className = 'wb-ch-empty';
      none.textContent = t('wbNoOpenTasks');
      list.appendChild(none);
    }
    chapters.forEach((ch, chIdx) => {
      if (!shownChapters.includes(ch)) return;
      const chRow = document.createElement('div');
      chRow.className = 'wb-ch-row' + (ch.id === wbCurrentId ? ' current' : '') + (wbPendingIds.has(ch.id) ? ' modified' : '');
      chRow.title = book.folder + '/' + ch.file;
      chRow.draggable = true;
      chRow.addEventListener('dragstart', e => {
        if (wbMovingChapter || e.target.closest('[contenteditable="true"]')) { e.preventDefault(); return; }
        clearTimeout(wbNameClickTimer);
        wbDraggedChapterId = ch.id;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', ch.id);
        requestAnimationFrame(() => chRow.classList.add('wb-dragging'));
      });
      chRow.addEventListener('dragend', () => { wbDraggedChapterId = null; wbClearDropHint(true); });
      chRow.addEventListener('contextmenu', e => { if (wbTouchDrag && wbTouchDrag.active) e.preventDefault(); });
      chRow.addEventListener('touchstart', e => {
        if (wbTouchDrag || wbMovingChapter || e.touches.length !== 1 || e.target.closest('.wb-acts, [contenteditable="true"]')) return;
        const touch = e.changedTouches[0];
        const drag = { id: ch.id, identifier: touch.identifier, x: touch.clientX, y: touch.clientY, active: false, timer: null };
        wbTouchDrag = drag;
        drag.timer = setTimeout(() => {
          if (wbTouchDrag !== drag) return;
          drag.active = true;
          clearTimeout(wbNameClickTimer);
          wbDraggedChapterId = ch.id;
          chRow.classList.add('wb-dragging');
          wbTouchHint(drag.x, drag.y);
        }, 350);
      }, { passive: true });
      wbBindChapterDrop(chRow, book.id, ch.id);
      chRow.addEventListener('click', () => wbSelectChapter(ch.id));

      const chName = document.createElement('span');
      chName.className = 'wb-ch-name';
      chName.textContent = '📄 ' + ch.title;
      wbBindName(chName, 'chapter', ch.id, () => wbSelectChapter(ch.id));

      const chActs = document.createElement('div');
      chActs.className = 'wb-acts';
      if (chIdx > 0) chActs.appendChild(wbActBtn('▲', t('moveChapterUpTip'), () => moveChapter(ch.id, -1)));
      if (chIdx < chapters.length - 1) chActs.appendChild(wbActBtn('▼', t('moveChapterDownTip'), () => moveChapter(ch.id, 1)));
      chActs.appendChild(wbActBtn('✎', t('renameChapterTip'), () => renameChapter(ch.id)));
      chActs.appendChild(wbActBtn('⇪', t('exportChapterTip'), () => exportChapter(ch.id)));
      chActs.appendChild(wbActBtn('🗑', t('deleteChapterTip'), () => deleteChapter(ch.id)));

      chRow.appendChild(chName); chRow.appendChild(chActs);
      list.appendChild(chRow);
    });
    wrap.appendChild(list);
    tree.appendChild(wrap);
  });

  paintWorkbookWhere();
  paintWorkbookCrumb();
  if (filterBeforePaint && !wbResponsibleFilter) updatePreview();
}
function paintWorkbookWhere() {
  const el = document.getElementById('wb-where');
  if (!el) return;
  el.textContent = wbFolderMode()
    ? '📂 ' + ScuLaFolder.name() + '/' + ScuLaFolder.subdir() + '/'
    : t('wbLocalOnly');
}
function paintWorkbookCrumb() {
  const crumb = document.getElementById('wb-crumb');
  if (!crumb) return;
  const ch = wbChapter(wbCurrentId);
  const book = ch ? wbBook(ch.workbookId) : null;
  if (ch && book) {
    crumb.hidden = false;
    crumb.textContent = '📓 ' + book.name + ' › ' + ch.title;
    crumb.title = book.folder + '/' + ch.file;
  } else {
    crumb.hidden = true;
    crumb.textContent = '';
  }
  // The tab says which chapter it holds, so several open tabs can be told apart.
  document.title = ch ? ch.title : WB_PAGE_TITLE;
}

/* ── Workbook / chapter operations ── */
async function createWorkbook() {
  const name = (prompt(t('promptNewWorkbook'), t('defaultWorkbookName')) || '').trim();
  if (!name) return null;
  // One workbook per name (wbFoldTwins): the one there is opens instead.
  const twin = wbTwinOf(name);
  if (twin) { wbOpenBooks.add(twin.id); renderWorkbooks(); wbSay(t('wbNameTaken', twin.name), true); return twin; }
  const book = {
    id: wbNewId('wb_'), name, folder: wbUniqueFolder(name),
    created: Date.now(), updated: Date.now(), order: wbBooks.length
  };
  wbBooks.push(book);
  if (!await wbPersist(WB_BOOKS, book)) { wbBooks.pop(); return null; }
  wbOpenBooks.add(book.id);
  renderWorkbooks();
  wbSay(t('workbookCreated', book.name));
  return book;
}

async function renameWorkbook(id, preset) {
  const book = wbBook(id);
  if (!book) return;
  const name = (preset != null ? String(preset) : (prompt(t('promptRenameWorkbook'), book.name) || '')).trim();
  if (!name || name === book.name) return;
  if (wbTwinOf(name, book.id)) { renderWorkbooks(); wbSay(t('wbNameTaken', name), true); return; }
  const oldFolder = book.folder;
  const renamed = { ...book, name, folder: wbUniqueFolder(name, book.id), updated: Date.now() };
  if (!await wbPersist(WB_BOOKS, renamed)) return;
  Object.assign(book, { name: renamed.name, folder: renamed.folder, updated: renamed.updated });
  if (book.folder !== oldFolder && wbFolderMode()) {
    let failed = false;
    for (const ch of wbChaptersOf(book.id)) {
      const result = await wbSaveMirror(book, ch);
      if (result.failed) failed = true;
      else await wbMirrorRemove(oldFolder, ch.file);
    }
    if (failed) wbSay(t('wbMirrorFailed'), true);
    else await wbMirrorRemove(oldFolder, null);
  }
  renderWorkbooks();
}

async function deleteWorkbook(id) {
  const book = wbBook(id);
  if (!book) return;
  if (!confirm(t('confirmDeleteWorkbook', book.name))) return;
  const chapters = wbChaptersOf(book.id);
  if (!await wbDeleteLocal(chapters, book)) return;
  // A grave per record and the paths, so the delete travels instead of being
  // undone by the next sync — docs/FEATURES.md § O.
  for (const ch of chapters) await cloudTombstone(ch.id);
  await cloudTombstone(book.id);
  await cloudGoneAdd(chapters.map(ch => [book.folder, ch.file]).concat([[book.folder, '']]));
  for (const ch of chapters) {
    await wbMirrorRemove(book.folder, ch.file);
  }
  await wbMirrorRemove(book.folder, null);
  await calDropChapters(chapters);
  wbChapters = wbChapters.filter(c => c.workbookId !== book.id);
  wbBooks = wbBooks.filter(b => b.id !== book.id);
  wbOpenBooks.delete(book.id);
  if (chapters.some(c => c.id === wbCurrentId)) detachChapter();
  renderWorkbooks();
  wbSay(t('wbRemoved'));
  cloudAutoSync();
}

async function newChapter(workbookId) {
  const book = wbBook(workbookId);
  if (!book) return;
  const title = (prompt(t('promptNewChapter'), t('defaultChapterName')) || '').trim();
  if (!title) return;
  if (!canLeaveEditor()) return;
  if (!await flushChapter()) return;
  const ch = {
    id: wbNewId('ch_'), workbookId: book.id, title,
    file: wbUniqueFile(book.id, title), content: wbStampOn() ? wbStampText('') : '',
    created: Date.now(), updated: Date.now(), order: wbChaptersOf(book.id).length
  };
  wbChapters.push(ch);
  if (!await wbPersist(WB_CHAPTERS, ch)) { wbChapters.pop(); return; }
  wbOpenBooks.add(book.id);
  loadChapterIntoEditor(ch);
  if (isSmallScreen()) closeWbPanel();
  setView('source');
  editor.focus();
  editor.setSelectionRange(ch.content.length, ch.content.length);
  await wbMirrorWrite(book, ch, ch.content);
}

// Enter after a lone "@date" row turns it into "# @date" and opens the next row.
editor.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing) return;
  if (editor.selectionStart !== editor.selectionEnd) return;
  const pos = editor.selectionStart, v = editor.value;
  const start = v.lastIndexOf('\n', pos - 1) + 1;
  let end = v.indexOf('\n', pos);
  if (end === -1) end = v.length;
  if (pos !== end) return;
  const line = v.slice(start, end);
  if (!/^\s*@/.test(line)) return;
  // the fence state depends on the rows above, so convert the prefix as a whole
  const head = v.slice(0, end);
  const conv = gdDateHeadings(head, true);
  if (conv === head) return;
  e.preventDefault();
  editor.value = conv + '\n' + v.slice(end);
  const caret = conv.length + 1;
  editor.setSelectionRange(caret, caret);
  editor.dispatchEvent(new Event('input', { bubbles: true }));
});

function loadChapterIntoEditor(ch) {
  wbEditorDestination++;
  wbCurrentId = ch.id;
  wbDirty = false;
  clearTimeout(wbSaveTimer);
  editor.value = ch.content || '';
  const gardenText = gdDateHeadings(editor.value, !gdIsGardenBook(wbBook(ch.workbookId)));
  const gardenChanged = gardenText !== editor.value;
  if (gardenChanged) editor.value = gardenText;
  undoReset();                 // the old chapter's history is not this one's
  document.getElementById('current-file').textContent = ch.file;
  updatePreview(); updateStatus(); updateNav();
  renderWorkbooks();
  wbMetaSet('last', ch.id).catch(() => {});
  wbDraftWrite();              // the journal points at this chapter from now on
  wbSay(t('chapterOpened', ch.title));
  if (gardenChanged) {         // keep the converted headings: save them
    wbDirty = true;
    wbSaveTimer = setTimeout(() => { flushChapter(); }, 800);
  }
}

async function openChapter(id) {
  const ch = wbChapter(id);
  if (!ch || ch.id === wbCurrentId) return;
  if (!canLeaveEditor()) return;
  if (!await flushChapter()) return;
  loadChapterIntoEditor(ch);
  if (isSmallScreen()) closeAllPanels();
}

// Picking a chapter from the Caiete panel: select it, then close just that
// panel — but only once the switch actually went through (a pending unsaved
// loose file can refuse it via canLeaveEditor's confirm()), and only on
// phone/tablet (isSmallScreen, ≤1024px); on larger screens Caiete stays open.
async function wbSelectChapter(id) {
  await openChapter(id);
  if (wbCurrentId === id && isSmallScreen()) closeWbPanel();
}

async function renameChapter(id, preset) {
  const ch = wbChapter(id);
  if (!ch) return;
  const title = (preset != null ? String(preset) : (prompt(t('promptRenameChapter'), ch.title) || '')).trim();
  if (!title || title === ch.title) return;
  const book = wbBook(ch.workbookId);
  const oldFile = ch.file;
  const renamed = { ...ch, title, file: wbUniqueFile(ch.workbookId, title, ch.id), updated: Date.now() };
  if (!await wbPersist(WB_CHAPTERS, renamed)) return;
  Object.assign(ch, { title: renamed.title, file: renamed.file, updated: renamed.updated });
  if (book && ch.file !== oldFile && wbFolderMode()) {
    const result = await wbSaveMirror(book, ch);
    if (result.failed) wbSay(t('wbMirrorFailed'), true);
    else await wbMirrorRemove(book.folder, oldFile);
  }
  if (ch.id === wbCurrentId) {
    document.getElementById('current-file').textContent = ch.file;
    wbDraftWrite();
  }
  renderWorkbooks();
}

// Commit all local deletions before removing mirrors or publishing graves.
// A workbook failure must roll back its children and their retry markers too.
async function wbDeleteLocal(chapters, book) {
  try {
    const store = book ? WB_BOOKS : WB_CHAPTERS;
    const scope = book ? [WB_BOOKS, WB_CHAPTERS, WB_PENDING] : [WB_CHAPTERS, WB_PENDING];
    await wbTx(store, 'readwrite', s => {
      const children = s.transaction.objectStore(WB_CHAPTERS);
      const pending = s.transaction.objectStore(WB_PENDING);
      for (const ch of chapters) {
        children.delete(ch.id);
        pending.delete(ch.id);
      }
      if (book) s.delete(book.id);
    }, scope);
  } catch (e) { wbSay(t('wbStoreFailed'), true); return false; }
  for (const ch of chapters) {
    wbChapterVersions.delete(ch.id);
    wbConflictCopies.delete(ch.id);
    wbPendingIds.delete(ch.id);
  }
  return true;
}

async function deleteChapter(id) {
  const ch = wbChapter(id);
  if (!ch) return;
  if (!confirm(t('confirmDeleteChapter', ch.title))) return;
  const book = wbBook(ch.workbookId);
  const wbPanel = document.getElementById('wb-panel');
  const keepOpen = !isSmallScreen() && !wbPanel.classList.contains('collapsed');
  if (!await wbDeleteLocal([ch])) return;
  await cloudTombstone(ch.id);          // docs/FEATURES.md § O
  if (book) await cloudGoneAdd([[book.folder, ch.file]]);
  if (book) await wbMirrorRemove(book.folder, ch.file);
  await calDropChapters([ch]);
  wbChapters = wbChapters.filter(c => c.id !== ch.id);
  if (ch.id === wbCurrentId) detachChapter();
  renderWorkbooks();
  // On phone/tablet the panel is meant to close once its job is done; on
  // larger screens it stays put — a delete is not a reason to lose it, same
  // as picking a chapter (see wbSelectChapter).
  if (keepOpen && wbPanel.classList.contains('collapsed')) {
    wbPanel.classList.remove('collapsed');
    document.getElementById(PANELS['wb-panel']).classList.add('active');
  }
  wbSay(t('wbRemoved'));
  cloudAutoSync();
}

// Reorder a workbook among its siblings. Chapters keep their workbookId and
// their own per-book order, so they travel with the workbook automatically.
async function moveWorkbook(id, dir) {
  const ordered = wbBooks.slice().sort(wbByOrder);
  const i = ordered.findIndex(b => b.id === id);
  if (i < 0) return;
  const j = i + dir;
  if (j < 0 || j >= ordered.length) return;
  ordered.splice(j, 0, ordered.splice(i, 1)[0]);
  const changed = [];
  ordered.forEach((b, k) => {
    if ((b.order || 0) !== k) { b.order = k; b.updated = Date.now(); changed.push(b); }
  });
  for (const b of changed) { if (!await wbPersist(WB_BOOKS, b)) return; }
  renderWorkbooks();
}

// Drag and drop: place a workbook right before or after another one.
async function moveWorkbookTo(id, targetId, before) {
  if (id === targetId) return;
  const ordered = wbBooks.slice().sort(wbByOrder);
  const book = ordered.find(b => b.id === id);
  if (!book || !ordered.some(b => b.id === targetId)) return;
  ordered.splice(ordered.indexOf(book), 1);
  const ti = ordered.findIndex(b => b.id === targetId);
  ordered.splice(before ? ti : ti + 1, 0, book);
  const changed = [];
  ordered.forEach((b, k) => {
    if ((b.order || 0) !== k) { b.order = k; b.updated = Date.now(); changed.push(b); }
  });
  for (const b of changed) { if (!await wbPersist(WB_BOOKS, b)) return; }
  renderWorkbooks();
}

// Reorder a chapter within its workbook.
async function moveChapter(id, dir) {
  const ch = wbChapter(id);
  if (!ch) return;
  const ordered = wbChaptersOf(ch.workbookId);
  const i = ordered.findIndex(c => c.id === id);
  if (i < 0) return;
  const j = i + dir;
  if (j < 0 || j >= ordered.length) return;
  ordered.splice(j, 0, ordered.splice(i, 1)[0]);
  const changed = [];
  ordered.forEach((c, k) => {
    if ((c.order || 0) !== k) { c.order = k; c.updated = Date.now(); changed.push(c); }
  });
  for (const c of changed) { if (!await wbPersist(WB_CHAPTERS, c)) return; }
  renderWorkbooks();
}

// Drop before/after a chapter, or onto a workbook header/empty list to append.
// Persist the entire affected order in one transaction so a reload cannot see
// half a move. The chapter keeps its id, content, and open editor state.
async function wbMoveChapterTo(id, bookId, targetId, before) {
  if (wbMovingChapter) return;
  const ch = wbChapter(id), book = wbBook(bookId);
  if (!ch || !book || targetId === id) return;
  const target = targetId ? wbChapter(targetId) : null;
  if (targetId && (!target || target.workbookId !== bookId)) return;
  wbMovingChapter = true;
  try {
    if (id === wbCurrentId && !await flushChapter()) return;
    const oldBook = wbBook(ch.workbookId);
    const oldFile = ch.file;
    const changingBooks = ch.workbookId !== bookId;
    const source = wbChaptersOf(ch.workbookId).filter(c => c.id !== id);
    const destination = changingBooks ? wbChaptersOf(bookId) : source;
    const at = target ? destination.findIndex(c => c.id === targetId) + (before ? 0 : 1) : destination.length;
    if (at < 0) return;
    destination.splice(at, 0, ch);
    const now = Date.now();
    const changes = [];
    const fileTaken = changingBooks && destination.some(item => item.id !== id && item.file.toLowerCase() === ch.file.toLowerCase());
    const movedFile = fileTaken ? wbUniqueFile(bookId, ch.title, ch.id) : ch.file;
    const reindex = (items, workbookId) => items.forEach((item, order) => {
      const file = item.id === id && changingBooks ? movedFile : item.file;
      if (item.workbookId !== workbookId || item.order !== order || item.file !== file) {
        changes.push({ ...item, workbookId, order, file, updated: now });
      }
    });
    if (changingBooks) reindex(source, oldBook.id);
    reindex(destination, bookId);
    if (!changes.length) return;
    const pending = changingBooks && wbPendingIds.has(id)
      ? { chapterId: id, workbookId: bookId, content: ch.content, updated: now } : null;
    const expectedVersions = new Map(changes.map(item => [item.id, wbChapterVersions.get(item.id)]));
    let stale = false;
    try {
      const db = await wbDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(pending ? [WB_CHAPTERS, WB_PENDING] : [WB_CHAPTERS], 'readwrite');
        const chapters = tx.objectStore(WB_CHAPTERS);
        changes.forEach(item => {
          const req = chapters.get(item.id);
          req.onsuccess = () => {
            if (stale) return;
            if (wbChapterVersion(req.result) !== expectedVersions.get(item.id)) {
              stale = true;
              tx.abort();
            } else chapters.put(item);
          };
        });
        if (pending) tx.objectStore(WB_PENDING).put(pending);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }).finally(() => db.close());
    } catch (e) { wbSay(t(stale ? 'wbStaleMove' : 'wbStoreFailed'), true); return; }
    changes.forEach(item => {
      Object.assign(wbChapter(item.id), item);
      wbChapterVersions.set(item.id, wbChapterVersion(item));
    });
    wbAnnounce();
    if (changingBooks) {
      wbOpenBooks.add(bookId);
      if (id === wbCurrentId) {
        document.getElementById('current-file').textContent = ch.file;
        wbDraftWrite();
      }
      if (wbFolderMode()) {
        const saved = await wbSaveMirror(book, ch);
        if (saved.path) {
          await wbMirrorRemove(oldBook.folder, oldFile);
        }
      }
    }
    renderWorkbooks();
    cloudAutoSync();
  } finally { wbMovingChapter = false; }
}

// Hands one chapter out through the shared route: the markdown folder on
// desktop, the OS share sheet on a phone, a download otherwise.
function exportChapter(id) {
  const ch = wbChapter(id);
  if (!ch) return;
  const book = wbBook(ch.workbookId);
  const name = (book ? book.folder + '-' : '') + ch.file;
  const content = ch.id === wbCurrentId ? editor.value : ch.content || '';
  ScuLaFolder.save(name, new Blob([content], { type: 'text/markdown' }));
}

/* The ☁ button and Ctrl+Alt+S: every direction in one press, in this order —
   read the folder for workbooks and chapters that only exist there yet,
   trade with Google Drive (§ O), trade with the NAS (§ V), then write every
   chapter out into the folder. The press first looks at what is connected:
   the markdown folder, the Google account (Connect Google) and the NAS
   (Connect NAS). Each half runs only for what is — any one alone, any two,
   or all three — and with none the press still saves what is pending and
   says where it lives.

   With Drive and the NAS both connected, one press leaves them holding the
   same chapters: what Drive brought is already here when the NAS pass runs,
   and what the NAS brought goes up to Drive in one more Drive pass. A pass
   already running by itself (Drive's timer, the NAS after a save or on
   coming home) is waited for, so that it does not make the press skip
   that side.

   The cloud sits in the middle for the new device's sake. A phone that has
   just been handed a folder has nothing of its own, and what the person
   means by the press is "bring my chapters here": so what Drive holds has to
   reach IndexedDB *before* the write pass, or it would only be marked
   pending and wait for another press. Whatever the read pass adopted is in
   IndexedDB by then too, which is all the merge needs to carry it up.

   The press never links an account — that is the Connect button's job
   (cloudConnect, § O). It does renew a remembered connection whose
   hour-long token lapsed: the popup comes first thing, while the click still
   counts as a gesture. The folder's own permission prompt and a NAS folder
   whose permission lapsed (ScuLaNas.regrant, as the nav NAS button does)
   go just before it for the same reason; the popup is last because opening
   it uses the gesture up. Closing the popup is an answer: the other halves
   run anyway.
   { cloud: false } is the first-run modal's "no": the folder only.
   { note } is one more sentence for the status line (cloudPick, § O). */
let wbSyncBusy = false;
// cloudSync() and nasSync() return without running while either of them
// runs in this tab. Waited for, with a limit; the call that follows starts
// its pass before any timer can start another.
async function wbPassesIdle() {
  const until = Date.now() + 120000;
  while ((gsBusy || (typeof nasBusy !== 'undefined' && nasBusy)) && Date.now() < until)
    await new Promise(r => setTimeout(r, 150));
}
// The workbooks and chapters held here, with their save times: tells
// whether a pass changed anything on this device.
function wbSyncStamp() {
  return JSON.stringify([wbBooks.map(b => [b.id, b.updated]), wbChapters.map(c => [c.id, c.updated])]);
}
// The step a press is on, shown beside the ☁ button (paintCloud) and in the
// status bar. When the press ends the row shows its usual state again and
// the outcome goes to the status bar and the toast (wbSay).
let wbSyncStage = '';
function wbSyncStep(msg) {
  if (!wbSyncBusy) return;     // Drive's own passes report nothing here
  wbSyncStage = msg;
  const el = document.getElementById('stat-wb');
  if (el) el.textContent = msg;
  paintCloud();
}
// The file or folder a Drive or NAS pass is changing right now, with its
// whole path (drive.js, nassync.js): `act` is a syncAct… key, `to` where a
// move or copy goes. Shown beside ☁ in every pass, a press or one nobody
// asked for; during a press also in the status bar. No act: the pass ended.
let wbSyncFileNow = '';
function wbSyncFile(where, act, path, to) {
  wbSyncFileNow = act ? t('syncFile', { where: where, act: t(act), path: path, to: to || '' }) : '';
  if (wbSyncFileNow && wbSyncBusy) wbSyncStep(wbSyncFileNow);
  else paintCloud();
}
// A turning ring before the row's line while a Drive or NAS pass or a ☁
// press runs, and before the status bar during a press: one big file can
// hold the line for a long time, and the ring shows the work goes on.
// Called by paintCloud() and nasPaint(), which run whenever these change.
function wbSyncSpin() {
  const nas = typeof nasOn === 'function' && nasOn()
    && (nasBusy || ScuLaNas.status().state === 'sync');
  const where = document.getElementById('wb-cloud-where');
  if (where) where.classList.toggle('busy', wbSyncBusy || gsBusy || nas);
  const stat = document.getElementById('stat-wb');
  if (stat) stat.classList.toggle('busy', wbSyncBusy);
}
async function syncNow(opts) {
  if (wbSyncBusy) return;
  wbSyncBusy = true;
  wbSyncStep(t('syncStepStart'));   // and the ☁ button wears the press
  try {
    const folder = wbFolderMode();
    if (folder) { try { await ScuLaFolder.dir(!wbMirrorAsked); wbMirrorAsked = true; } catch (e) {} }
    await Promise.all([gsLinkReady, nasLinkReady]);   // Connect/Disconnect as remembered (drive.js, nassync.js)
    // The NAS is connected when a folder is chosen there and it was not
    // disconnected here; whether it answers is the pass's own probe.
    const nas = typeof nasSync === 'function' && nasOn();
    if (nas && ScuLaNas.status().state === 'ask' && typeof ScuLaNas.regrant === 'function') {
      try { await ScuLaNas.regrant(); } catch (e) {}
    }
    let cloud = location.protocol !== 'file:' && !(opts && opts.cloud === false) && gsConnected();
    let cloudMsg = '';
    if (cloud && !gsLive()) {
      try {
        gsInteractive = true;
        await gsAuth(true);
      } catch (e) {
        cloud = false;
        const m = (e && e.message) || String(e);
        cloudMsg = /^(cancelled|popup_closed|popup_failed_to_open|stale)$/.test(m) ? t('cloudSkipped') : t('cloudError', m);
      } finally { gsInteractive = false; paintCloud(); }
    }

    if (!await flushChapter()) return;
    if (folder) wbSyncStep(t('syncStepFolder'));
    // Chapter files changed outside the app come in first, so this press
    // carries them to Drive and the NAS too.
    await wbFolderCheckIdle();
    const newer = folder ? await wbFolderCheck() : 0;
    const found = await wbAdoptFromFolder();

    // Drive's passes of this press, counted together: { up, down }, or
    // null until one of them ran.
    let drive = null;
    const driveTrade = async adopt => {
      wbSyncStep(t('syncStepDrive', { up: 0, down: 0 }));
      await wbPassesIdle();
      try {
        const r = await cloudSync(true, { adopt });
        if (!r) { if (!drive) cloudMsg = t('cloudSyncing'); return; }
        drive = { up: (drive ? drive.up : 0) + r.up, down: (drive ? drive.down : 0) + r.down };
        cloudMsg = (drive.up || drive.down) ? t('cloudDone', drive) : t('cloudNothing');
      } catch (e) {
        cloudMsg = t('cloudError', (e && e.message) || String(e));
      }
    };
    if (cloud) await driveTrade(true);

    // The NAS folder, when it is connected (js/markdown/nassync.js). It
    // does not depend on Google: either, both or neither may be in use. Like
    // Drive's half of the press, it also takes in what was put there by hand.
    let nasMsg = '';
    if (nas) {
      wbSyncStep(t('syncStepNas'));
      await wbPassesIdle();
      const before = wbSyncStamp();
      let r = null;
      try { r = await nasSync({ adopt: true }); nasMsg = nasReport(r); }
      catch (e) { nasMsg = t('nasError', (e && e.message) || String(e)); }
      // Drive connected too: what the NAS changed here goes up to Drive now.
      if (drive && r && r.ran && wbSyncStamp() !== before) await driveTrade(false);
    }

    // What this press learnt was deleted elsewhere leaves the folder too.
    if (folder && (await cloudGoneList()).length) {
      try { const md = await ScuLaFolder.dir(false); if (md) await wbSweepFolder(md); } catch (e) {}
    }

    // With a folder every chapter is written — that is what fills one that
    // was just chosen. Without one there is no file to write: only the
    // pending markers are settled.
    for (const id of [...wbPendingIds]) if (!wbChapter(id)) await wbPendingClear(id);
    let n = 0, failed = 0, done = 0, bad = 0, why = '';
    const total = folder ? wbBooks.reduce((sum, b) => sum + wbChaptersOf(b.id).length, 0) : 0;
    for (const book of wbBooks) {
      for (const ch of wbChaptersOf(book.id)) {
        if (!folder && !wbPendingIds.has(ch.id)) continue;
        if (folder) wbSyncStep(t('syncStepWrite', { i: ++done, n: Math.max(total, done) }));
        const saved = await wbSaveMirror(book, ch);
        if (saved.path) n++;
        if (saved.failed) failed++;
        // A chapter typed into during its write waits for the next press.
        if (saved.failed && saved.why !== 'changed') { bad++; why = why || saved.why; }
      }
    }
    // The row says the folder holds every chapter, or why it does not.
    if (folder) wbFolderLast = bad ? { at: wbFolderLast.at, error: wbFolderWhy(why, bad) } : { at: Date.now(), error: '' };
    renderWorkbooks();

    const parts = [];
    if (newer) parts.push(t('wbFolderNewer', newer));
    if (found.books || found.chapters) parts.push(t('wbAdopted', found));
    if (folder) parts.push(t(failed ? 'wbSyncedSome' : 'wbSynced', n));
    if (cloudMsg) parts.push(cloudMsg);
    if (nasMsg) parts.push(nasMsg);
    if (opts && opts.note) parts.push(opts.note);
    wbSay(parts.join(' ') || t('syncLocalOnly'), true);
  } finally {
    wbSyncBusy = false;
    const el = document.getElementById('stat-wb');   // a press that stopped early
    if (el && wbSyncStage && el.textContent === wbSyncStage) el.textContent = '';
    wbSyncStage = '';
    paintCloud();
  }
}

/* ── "Last updated" line at the top of every chapter ──
   One italic first line, "*Ultima actualizare: 2026-11-19 14:05:33*" (or
   "Last updated"), then a blank line. Whether it is on is read from the
   chapters themselves, so every device agrees; while a chapter carries it,
   each save that changed the text refreshes the date and time. Lines written
   before the time was added ("…: 2026-11-19*") are still recognised. */
const WB_STAMP_RE = /^\*(?:Ultima actualizare|Last updated): \d{4}-\d{2}-\d{2}(?: \d{2}:\d{2}:\d{2})?\*[ \t]*(?:\r?\n(?:[ \t]*\r?\n)?|$)/;
function wbYmd(ms) {
  const d = new Date(ms || Date.now());
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function wbHms(ms) {
  const d = new Date(ms || Date.now());
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
}
function wbHasStamp(text) { return WB_STAMP_RE.test(String(text || '')); }
function wbUnstampText(text) { return String(text || '').replace(WB_STAMP_RE, ''); }
function wbStampText(text, ms) {
  return '*' + t('stampLabel') + ': ' + wbYmd(ms) + ' ' + wbHms(ms) + '*\n\n' + wbUnstampText(text);
}
function wbStampOn() { return wbChapters.some(c => wbHasStamp(c.content)); }
// Only a chapter that already has the line gets it refreshed, and only when
// something besides the line itself changed since the last save.
function wbRefreshStamp(text, saved) {
  if (!wbHasStamp(text) || wbUnstampText(text) === wbUnstampText(saved)) return text;
  return wbStampText(text);
}
function wbPaintStampBtn() {
  const btn = document.getElementById('wb-stamp-btn');
  if (!btn) return;
  const on = wbStampOn();
  btn.textContent = t(on ? 'stampRemoveBtn' : 'stampAddBtn');
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.disabled = !wbChapters.length;
}
async function wbToggleStamps() {
  if (!await flushChapter()) return;
  const on = wbStampOn();
  const targets = wbChapters.filter(c => wbHasStamp(c.content) === on);
  if (!targets.length) { wbPaintStampBtn(); return; }
  if (!confirm(t(on ? 'stampConfirmRemove' : 'stampConfirmAdd', targets.length))) return;
  let done = 0;
  for (const ch of targets) {
    // The date written is the chapter's own last change, not today's.
    const content = on ? wbUnstampText(ch.content) : wbStampText(ch.content, ch.updated);
    const saved = { ...ch, content, updated: Date.now() };
    if (!await wbPersist(WB_CHAPTERS, saved, true)) continue;
    Object.assign(ch, saved);
    done++;
    if (ch.id === wbCurrentId) {
      wbReplaceEditorText(content);
      wbDraftWrite();
      updatePreview(); updateStatus(); updateNav();
    }
  }
  renderWorkbooks();
  wbSay(t('stampDone', done), true);
  cloudAutoSync();
}

/* ── Autosave: the open chapter is written back to IndexedDB as you type,
   so nothing is lost on any device. Disk mirroring stays on explicit saves,
   which is where a permission prompt is allowed to happen. ── */
function scheduleAutosave() {
  // Every editor mutation the person causes comes through here, including the
  // ones with no chapter attached — which is what tells boot apart from a
  // browser that restored the old text on its own.
  wbUserEdited = true;
  if (!wbCurrentId) return;   // loose text: the journal in updateStatus() has it
  wbDirty = true;
  wbSay(t('wbEditing'));
  clearTimeout(wbSaveTimer);
  wbSaveTimer = setTimeout(() => { flushChapter(); }, 800);
}
async function flushChapter(force = false) {
  clearTimeout(wbSaveTimer);
  while (wbFlushPromise) await wbFlushPromise;
  if (!wbCurrentId || (!wbDirty && !force)) return true;
  const ch = wbChapter(wbCurrentId);
  if (!ch) return false;
  const stamped = wbRefreshStamp(editor.value, ch.content);
  if (stamped !== editor.value) { wbReplaceEditorText(stamped, true); updatePreview(); }
  const saved = { ...ch, content: editor.value, updated: Date.now() };
  wbDirty = true;
  wbDraftWrite();            // keep recovery even if the store rejects this write
  const mine = saved.content;
  wbFlushPromise = (async () => {
    const wasPending = wbPendingIds.has(ch.id);
    const before = wbConflictCopies.get(ch.id);
    if (!await wbPersist(WB_CHAPTERS, saved, true, true)) {
      const entry = wbConflictCopies.get(ch.id);   // a new entry: this save conflicted
      if (entry && entry !== before) {
        if (wbCurrentId === ch.id && entry.chapter.content === mine) wbContinueInCopy(entry.chapter);
        else wbSay(t('wbConflict'), true);
      }
      return false;
    }
    Object.assign(ch, saved);
    const merged = saved.content !== mine;
    if (merged && wbCurrentId === ch.id) {
      // Another tab's edit was combined in. Rebase typing done meanwhile.
      const now = editor.value;
      const text = now === mine ? saved.content : wbMerge3(mine, now, saved.content);
      if (text == null) {
        // Overlaps: keep it on screen; the next save sees a changed base
        // and preserves it as a conflict copy instead of dropping either.
        wbChapterVersions.set(ch.id, wbChapterVersion({ ...saved, content: mine }));
      } else {
        wbReplaceEditorText(text);
        updatePreview(); updateStatus(); updateNav();
      }
    }
    // Typing while the write was in flight still needs its own save.
    if (wbCurrentId === ch.id && editor.value === saved.content) wbDirty = false;
    wbDraftWrite();
    if (!wasPending || merged) renderWorkbooks();   // show the "modified" dot
    if (!wbDirty) wbSay(t(merged ? 'wbTabMerged' : 'wbAutosaved'));
    cloudAutoSync();                      // and, debounced, up to Drive — § O
    return wbCurrentId === ch.id && !wbDirty;
  })();
  try { return await wbFlushPromise; }
  finally { wbFlushPromise = null; }
}
function detachChapter() {
  wbEditorDestination++;
  clearTimeout(wbSaveTimer);
  wbCurrentId = null;
  wbDirty = false;
  wbMetaSet('last', '').catch(() => {});
  wbDraftWrite();              // now a loose file, and the journal says so
  wbPaintAttach();
  wbSay('');
  renderWorkbooks();
}
// Attached chapters must also pass the caller's awaited flush before leaving.
// A loose file needs confirmation because it has no chapter store.
function canLeaveEditor() {
  if (wbCurrentId) return true;
  if (!editor.value.trim()) return true;
  return confirm(t('confirmLeaveUnsaved'));
}

/* ── Saving into a workbook ── */
async function saveToWorkbook() {
  if (!wbCurrentId) { openWorkbookModal(); return; }
  const ch = wbChapter(wbCurrentId);
  const book = ch && wbBook(ch.workbookId);
  if (!ch || !book) { detachChapter(); openWorkbookModal(); return; }
  // A click that brought the page back started a folder look; it goes first.
  await wbFolderCheckIdle();
  if (!await flushChapter(true)) return;
  // Finish both IndexedDB and the local file before cloud sign-in can open.
  const saved = await wbSaveMirror(book, ch);
  wbSay(saved.failed ? t('wbMirrorFailed') : saved.pending ? t(wbDirty ? 'wbEditing' : 'wbAutosaved')
    : saved.path ? t('wbSavedTo', saved.path) : t('wbSavedLocal'), true);
  wbFolderNote(saved);
  renderWorkbooks();
  // Drive and the NAS get this chapter only; the ☁ press syncs everything.
  await cloudSyncAfterSave(ch.id);
  if (typeof nasAfterSave === 'function') await nasAfterSave(ch.id);   // and the NAS folder, at home
}

function openWorkbookModal() {
  const sel = document.getElementById('wb-select');
  sel.textContent = '';
  wbBooks.slice().sort(wbByOrder).forEach(b => {
    const o = document.createElement('option');
    o.value = b.id; o.textContent = b.name;
    sel.appendChild(o);
  });
  const fresh = document.createElement('option');
  fresh.value = '__new__'; fresh.textContent = t('optNewWorkbook');
  sel.appendChild(fresh);

  const current = wbChapter(wbCurrentId);
  sel.value = current ? current.workbookId : (wbBooks.length ? sel.options[0].value : '__new__');
  document.getElementById('wb-new-name').value = '';
  document.getElementById('wb-chapter-title').value = current ? current.title : wbGuessTitle();
  onWorkbookSelectChange();
  if (current) document.getElementById('wb-chapter-select').value = current.id;
  onChapterSelectChange();
  openOrdinaryDialog('workbook-modal', sel.value === '__new__' ? 'wb-new-name' : 'wb-chapter-title');
}
function closeWorkbookModal() {
  const modal = document.getElementById('workbook-modal');
  if (!modal.classList.contains('open')) return;
  closeOrdinaryDialog('workbook-modal');
}

function onWorkbookSelectChange() {
  const sel = document.getElementById('wb-select');
  const isNew = sel.value === '__new__';
  document.getElementById('wb-new-field').hidden = !isNew;

  const chSel = document.getElementById('wb-chapter-select');
  chSel.textContent = '';
  const fresh = document.createElement('option');
  fresh.value = '__new__'; fresh.textContent = t('optNewChapter');
  chSel.appendChild(fresh);
  if (!isNew) {
    wbChaptersOf(sel.value).forEach(c => {
      const o = document.createElement('option');
      o.value = c.id; o.textContent = c.title;
      chSel.appendChild(o);
    });
  }
  chSel.value = '__new__';
  onChapterSelectChange();
}
function onChapterSelectChange() {
  const chSel = document.getElementById('wb-chapter-select');
  document.getElementById('wb-title-field').hidden = chSel.value !== '__new__';
  paintWorkbookPathHint();
}
function paintWorkbookPathHint() {
  const hint = document.getElementById('wb-path-hint');
  if (!hint) return;
  const sel = document.getElementById('wb-select');
  const chSel = document.getElementById('wb-chapter-select');
  const book = sel.value === '__new__' ? null : wbBook(sel.value);
  const folder = book ? book.folder
    : wbSlug(document.getElementById('wb-new-name').value, t('untitledWorkbook'));
  const chosen = chSel.value === '__new__' ? null : wbChapter(chSel.value);
  const file = chosen ? chosen.file
    : wbSlug(document.getElementById('wb-chapter-title').value, t('untitledChapter')) + '.md';
  const sub = typeof ScuLaFolder !== 'undefined' ? ScuLaFolder.subdir() : 'markdown';
  hint.textContent = t('wbPathHint', sub + '/' + folder + '/' + file);
}

async function confirmSaveToWorkbook() {
  const sel = document.getElementById('wb-select');
  let book;
  if (sel.value === '__new__') {
    const name = document.getElementById('wb-new-name').value.trim();
    if (!name) { alert(t('needWorkbookName')); return; }
    book = wbTwinOf(name);          // one workbook per name: saved into the one there is
    if (!book) {
      book = {
        id: wbNewId('wb_'), name, folder: wbUniqueFolder(name),
        created: Date.now(), updated: Date.now(), order: wbBooks.length
      };
      wbBooks.push(book);
      if (!await wbPersist(WB_BOOKS, book)) { wbBooks.pop(); return; }
    }
  } else {
    book = wbBook(sel.value);
    if (!book) return;
  }

  const chSel = document.getElementById('wb-chapter-select');
  let ch;
  if (chSel.value === '__new__') {
    const title = document.getElementById('wb-chapter-title').value.trim();
    if (!title) { alert(t('needChapterTitle')); return; }
    ch = {
      id: wbNewId('ch_'), workbookId: book.id, title,
      file: wbUniqueFile(book.id, title), content: editor.value,
      created: Date.now(), updated: Date.now(), order: wbChaptersOf(book.id).length
    };
    wbChapters.push(ch);
    if (!await wbPersist(WB_CHAPTERS, ch)) { wbChapters.pop(); return; }
  } else {
    ch = wbChapter(chSel.value);
    if (!ch) return;
    ch.content = editor.value;
    ch.updated = Date.now();
    if (!await wbPersist(WB_CHAPTERS, ch)) return;
  }

  clearTimeout(wbSaveTimer);
  const looseRef = wbCurrentId ? null : calLooseRef();
  wbCurrentId = ch.id;
  wbDirty = false;
  wbOpenBooks.add(book.id);
  wbFileLabel(ch.file);
  wbMetaSet('last', ch.id).catch(() => {});
  wbDraftWrite();              // the journal follows the new attachment
  wbPaintAttach();
  closeWorkbookModal();
  renderWorkbooks();
  if (looseRef) await calMoveRef(looseRef, ch.id);
  // Cancelling the later cloud sign-in must not cancel either local write.
  const saved = await wbSaveMirror(book, ch);
  wbSay(saved.failed ? t('wbMirrorFailed') : saved.pending ? t(wbDirty ? 'wbEditing' : 'wbAutosaved')
    : saved.path ? t('wbSavedTo', saved.path) : t('wbSavedLocal'), true);
  wbFolderNote(saved);
  renderWorkbooks();
  await cloudSyncAfterSave(ch.id);
  if (typeof nasAfterSave === 'function') await nasAfterSave(ch.id);
}
