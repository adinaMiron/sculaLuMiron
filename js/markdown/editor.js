const editor = document.getElementById('editor');
// After 🗑 (forget.js), text the browser restored into the editor is old data too.
if (forgetDone) editor.value = editor.defaultValue;
const preview = document.getElementById('preview');
let savedRange = null;

/* ── Selection helpers ── */
function saveSelection() {
  savedRange = { start: editor.selectionStart, end: editor.selectionEnd };
}
function restoreSelection() {
  if (savedRange) { editor.focus(); editor.setSelectionRange(savedRange.start, savedRange.end); }
}
/* ── Undo / redo ─────────────────────────────────────────────────
   The textarea's own history is unusable here: every toolbar action
   edits through setRangeText (which Chrome does not record) and
   opening a chapter replaces .value outright, so the native stack is
   either empty or still full of the previous file's states. The editor
   keeps its own stack of {value, start, end} snapshots instead.

   Two hooks catch every edit there is: `beforeinput` (typing, paste,
   cut, drag) and the setRangeText override below — which is what makes
   this cover every toolbar action, the line moves, Tab, the [[ ]]
   suggester and dictation without any of them having to remember to
   record. A whole-document replacement (opening a chapter, New, an
   import) calls undoReset() instead: that history belongs to a file
   that is no longer on screen. */
const UNDO_LIMIT = 200;         // snapshots kept, not keystrokes
const UNDO_COALESCE_MS = 700;   // one burst of typing is one undo step
let undoStack = [], redoStack = [], undoTime = 0, undoApplying = false;

function undoSnap() {
  return { value: editor.value, start: editor.selectionStart, end: editor.selectionEnd };
}
/* Called *before* the edit lands, so the snapshot is the state to come
   back to. `coalesce` folds this edit into the burst already recorded. */
function undoMark(coalesce) {
  if (undoApplying) return;
  const top = undoStack[undoStack.length - 1];
  const near = coalesce && top && (Date.now() - undoTime) < UNDO_COALESCE_MS;
  undoTime = Date.now();
  redoStack.length = 0;                        // a new edit forks the history
  if (!near && !(top && top.value === editor.value)) {
    undoStack.push(undoSnap());
    if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  }
  paintUndo();
}
function undoReset() {
  undoStack = []; redoStack = []; undoTime = 0; paintUndo();
  if (typeof mcClear === 'function') mcClear();
}
function undoScrollToCaret() {
  const at = editorMirrorAt(editor.selectionStart);
  if (at.top < editor.scrollTop || at.top > editor.scrollTop + editor.clientHeight - at.lineHeight)
    editor.scrollTop = Math.max(0, at.top - editor.clientHeight / 2);
}
function undoApply(s) {
  if (typeof mcClear === 'function') mcClear();   // extra cursors belong to the text being replaced
  undoApplying = true;
  editor.value = s.value;
  editor.focus();
  editor.setSelectionRange(s.start, s.end);
  undoApplying = false;
  undoScrollToCaret();
  updatePreview(); updateStatus(); scheduleAutosave();
  paintUndo();
}
function undoEdit() {
  if (!undoStack.length) return;
  redoStack.push(undoSnap());
  undoApply(undoStack.pop());
  undoTime = 0;                 // the next keystroke starts a fresh burst
}
function redoEdit() {
  if (!redoStack.length) return;
  undoStack.push(undoSnap());
  undoApply(redoStack.pop());
  undoTime = 0;
}
function paintUndo() {
  const u = document.getElementById('btn-undo'), r = document.getElementById('btn-redo');
  if (u) u.disabled = !undoStack.length;
  if (r) r.disabled = !redoStack.length;
}

/* Typing, paste, cut, drops — plus the browser's own history events, so a
   context-menu Undo lands in the same stack Ctrl+Z uses. Typing and single
   deletions coalesce; a newline, a paste or a cut each start their own step. */
editor.addEventListener('beforeinput', e => {
  if (e.inputType === 'historyUndo') { e.preventDefault(); undoEdit(); return; }
  if (e.inputType === 'historyRedo') { e.preventDefault(); redoEdit(); return; }
  undoMark((e.inputType === 'insertText' && !/\n/.test(e.data || '')) ||
           e.inputType === 'deleteContentBackward' ||
           e.inputType === 'deleteContentForward');
});

/* Every programmatic edit in this file goes through setRangeText, so one
   override records and autosaves them all. Native setRangeText emits no input
   event; updateStatus also journals edits such as Tab indentation. */
const editorSetRangeText = editor.setRangeText.bind(editor);
editor.setRangeText = function (...args) {
  undoMark(false);
  const result = editorSetRangeText(...args);
  updateStatus();
  scheduleAutosave();
  return result;
};

function insertAtCursor(text) {
  editor.focus();
  const s = editor.selectionStart, e = editor.selectionEnd;
  editor.setRangeText(text, s, e, 'end');
  updatePreview(); updateStatus();
}

function insertImportanceAtCursor(marker) {
  const select = document.getElementById('importance-insert-select');
  if (!marker) return;
  insertAtCursor(marker);
  select.value = '';
}

/* ── ⊞+ Row: a new table row stamped with the current date and time ──
   Below the caret row when the caret is in a table, otherwise after the
   last row of the table nearest above the caret (else the first one below).
   Each date/time cell copies the format of the same column in the caret
   row or the rows above it: "@2026-11-13 10:28", "13.11.2026 10:28:05",
   a date alone or a time alone. Tables in fenced code are ignored. */
const TABLE_ROW_DATE_RE = /^(@?)(?:(\d{1,4})([-./])(\d{1,2})\3(\d{1,4}))?([ T]+)?(?:(\d{1,2}):(\d{2})(?::(\d{2}))?)?(?:\s*-\s*\d{1,2}:\d{2}(?::\d{2})?)?$/;

// A function writing `now` the way `cell` writes its date/time, or null.
function tableRowDateFormat(cell) {
  const m = cell.match(TABLE_ROW_DATE_RE);
  if (!m) return null;
  const [, at, d1, dSep, d2, d3, gap, hh, mm, ss] = m;
  const hasDate = d1 !== undefined, hasTime = hh !== undefined;
  if (!hasDate && !hasTime) return null;
  if (hasDate && hasTime && !gap) return null;
  if (hasTime && (+hh > 23 || +mm > 59 || (ss !== undefined && +ss > 59))) return null;
  let ymd = false;
  if (hasDate) {
    if (d1.length === 4 && d3.length <= 2) ymd = true;
    else if (!(d1.length <= 2 && d3.length === 4)) return null;
  }
  const part = (n, sample) => sample.length >= 2 ? String(n).padStart(2, '0') : String(n);
  return now => {
    let out = at;
    if (hasDate) {
      const y = String(now.getFullYear()), mo = now.getMonth() + 1, d = now.getDate();
      out += ymd ? y + dSep + part(mo, d2) + dSep + part(d, d3)
                 : part(d, d1) + dSep + part(mo, d2) + dSep + y;
    }
    if (hasDate && hasTime) out += gap;
    if (hasTime) {
      out += part(now.getHours(), hh) + ':' + part(now.getMinutes(), mm);
      if (ss !== undefined) out += ':' + part(now.getSeconds(), ss);
    }
    return out;
  };
}

// Tables of the text: { header, sep, last } line indexes, outside code fences.
function tableRowFindTables(lines) {
  const tables = [];
  const isRow = l => { const s = l.trim(); return s.length > 1 && s.startsWith('|') && s.endsWith('|'); };
  const isSep = l => isRow(l) && mdTableCells(l.trim()).every(c => /^:?-+:?$/.test(c));
  let inCode = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*```/.test(lines[i])) { inCode = !inCode; continue; }
    if (inCode || !isRow(lines[i]) || i + 1 >= lines.length || !isSep(lines[i + 1])) continue;
    let last = i + 1;
    while (last + 1 < lines.length && isRow(lines[last + 1])) last++;
    tables.push({ header: i, sep: i + 1, last });
    i = last;
  }
  return tables;
}

// ⊞+ Row is only offered while the open chapter has a table.
// The select beside it picks where the row goes; the choice is remembered per
// chapter in the IndexedDB meta store ("tableRowModes": { chapterId: mode }).
const TABLE_ROW_MODES = ['cursor', 'heading', 'end'];
let tableRowModes = null, tableRowModesLoading = false, tableRowShownFor;

function tableRowMode() {
  const sel = document.getElementById('table-row-mode');
  return sel && TABLE_ROW_MODES.includes(sel.value) ? sel.value : 'cursor';
}

function tableRowShowMode() {
  const sel = document.getElementById('table-row-mode');
  if (!sel) return;
  const m = tableRowModes && wbCurrentId ? tableRowModes[wbCurrentId] : null;
  sel.value = TABLE_ROW_MODES.includes(m) ? m : 'cursor';
  tableRowShownFor = wbCurrentId;
}

async function tableRowModeChanged() {
  if (!wbCurrentId) return;
  const id = wbCurrentId, mode = tableRowMode();
  try {
    const stored = (await wbMetaGet('tableRowModes')) || {};
    stored[id] = mode;
    tableRowModes = stored;
    await wbMetaSet('tableRowModes', stored);
  } catch (e) {}
}

async function tableRowLoadModes() {
  if (tableRowModes || tableRowModesLoading) return;
  tableRowModesLoading = true;
  try { tableRowModes = (await wbMetaGet('tableRowModes')) || {}; } catch (e) { tableRowModes = {}; }
  tableRowModesLoading = false;
  tableRowShowMode();
}

// ⊞+ Row is only offered while the open chapter has a table.
function tableRowBtnRefresh() {
  const btn = document.getElementById('btn-table-row');
  const sel = document.getElementById('table-row-mode');
  const none = !tableRowFindTables(editor.value.split('\n')).length;
  if (btn) btn.hidden = none;
  if (sel) sel.hidden = none;
  if (!tableRowModes) tableRowLoadModes();
  else if (tableRowShownFor !== wbCurrentId) tableRowShowMode();
}

function addTableRow(now) {
  now = now instanceof Date ? now : new Date();
  const val = editor.value;
  const lines = val.split('\n');
  const tables = tableRowFindTables(lines);
  if (!tables.length) {
    if (window.ScuLaFolder) ScuLaFolder.toast(t('tableRowNone'));
    return false;
  }
  const caret = editor.selectionStart;
  const caretLine = val.slice(0, caret).split('\n').length - 1;
  let table = tables.find(tb => caretLine >= tb.header && caretLine <= tb.last);
  const mode = tableRowMode();
  let after;
  if (table) {
    after = Math.max(caretLine, table.sep);
  } else {
    const above = tables.filter(tb => tb.last < caretLine);
    table = above.length ? above[above.length - 1] : tables[0];
    after = table.last;
  }
  if (mode === 'heading') after = table.sep;
  else if (mode === 'end') after = table.last;
  const cols = mdTableCells(lines[table.header].trim()).length;
  // The date format of a column comes from the row the new one follows, then
  // the rows above it, then the rows below: the newest entries win.
  const order = [];
  for (let r = after; r > table.sep; r--) order.push(r);
  for (let r = after + 1; r <= table.last; r++) order.push(r);
  const cells = [];
  for (let c = 0; c < cols; c++) {
    let text = '';
    for (const r of order) {
      const fmt = tableRowDateFormat(mdTableCells(lines[r].trim())[c] || '');
      if (fmt) { text = fmt(now); break; }
    }
    cells.push(text);
  }
  const model = lines[order.length ? order[0] : table.header];
  const indent = model.match(/^[ \t]*/)[0];
  const row = indent + '| ' + cells.join(' | ') + ' |';
  // Insert at the end of the line `after`; the caret lands in the first empty cell.
  let at = 0;
  for (let i = 0; i <= after; i++) at += lines[i].length + (i < after ? 1 : 0);
  editor.focus();
  editor.setRangeText('\n' + row, at, at, 'end');
  const empty = cells.findIndex(c => !c);
  let pos = at + 1 + row.length;
  if (empty !== -1) {
    pos = at + 1 + indent.length + 2;
    for (let c = 0; c < empty; c++) pos += cells[c].length + 3;
  }
  editor.setSelectionRange(pos, pos);
  updatePreview(); updateStatus(); scheduleAutosave();
  return true;
}

/* ── Toolbar actions ── */
function wrapSelection(before, after) {
  editor.focus();
  if (before === after && (before === '**' || before === '*') && toggleEmphasis(before.length)) return;
  const start = editor.selectionStart, end = editor.selectionEnd;
  const sel = editor.value.substring(start, end);
  const replacement = before + (sel || 'text') + after;
  editor.setRangeText(replacement, start, end, 'select');
  if (!sel) editor.setSelectionRange(start + before.length, start + before.length + 4);
  updatePreview(); updateStatus();
}

// Bold (k = 2) and italic (k = 1) toggle on the "*" runs around the selected
// text: inside the selection, right next to it, or outside the color/size
// spans that enclose it, so styles combine in any order without "****".
// With onlyAdd, text that already has the style is left as it is.
function toggleEmphasis(k, onlyAdd) {
  const r = mdEmphasisEdit(editor.value, editor.selectionStart, editor.selectionEnd, k, onlyAdd);
  if (!r) return false;
  if (r.noop) return true;
  editor.setRangeText(r.text, r.start, r.end, 'preserve');
  editor.setSelectionRange(r.selStart, r.selEnd);
  updatePreview(); updateStatus();
  return true;
}

// The edit toggleEmphasis makes, on any text (the diagram's cards source uses
// it too): null when the selection cannot take it, {noop} when onlyAdd finds
// the style already there, else the range to replace and the new selection.
function mdEmphasisEdit(val, start, end, k, onlyAdd) {
  let s = start, e = end;
  while (s < e && val[s] === '*') s++;
  while (e > s && val[e - 1] === '*') e--;
  const text = val.slice(s, e);
  if (!text || text.includes('*')) return null;
  let a = start, b = end;
  for (;;) {
    while (a > 0 && val[a - 1] === '*') a--;
    while (b < val.length && val[b] === '*') b++;
    const open = val.slice(0, a).match(/<span style="[^"]*">$/);
    if (!open || !val.startsWith('</span>', b)) break;
    a -= open[0].length; b += '</span>'.length;
  }
  let left = val.slice(a, s), right = val.slice(e, b);
  const stars = str => (str.match(/\*/g) || []).length;
  const n = Math.min(stars(left), stars(right));
  const on = k === 2 ? n >= 2 : n % 2 === 1;
  if (on && onlyAdd) return { noop: true };
  if (on) {
    // Drop the k stars nearest the text on each side.
    for (let i = 0; i < k; i++) {
      const l = left.lastIndexOf('*'), r = right.indexOf('*');
      left = left.slice(0, l) + left.slice(l + 1);
      right = right.slice(0, r) + right.slice(r + 1);
    }
  } else {
    left += '*'.repeat(k); right = '*'.repeat(k) + right;
  }
  // Select the text with the star runs directly around it, as wrapSelection does.
  const textStart = a + left.length;
  const lead = left.match(/\**$/)[0].length, trail = right.match(/^\**/)[0].length;
  return { start: a, end: b, text: left + text + right,
    selStart: textStart - lead, selEnd: textStart + text.length + trail };
}

function applyTextColor(color) {
  applyInlineColor('color', color);
}

function applyHighlightColor(color) {
  applyInlineColor('background-color', color);
}

function applyInlineColor(property, color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return;
  applyInlineStyle(property, color);
}

// Toolbar "A B" button and Ctrl+Shift+B: the text-color palette's current
// colour plus bold, as one undo step. Bold is only added, never toggled off,
// so pressing it again on the same text just updates the colour.
function applyColorAndBold() {
  const c = document.querySelector('input[aria-label="Text color"]');
  if (!c || !/^#[0-9a-f]{6}$/i.test(c.value)) return;
  const steps = undoStack.length;
  applyInlineStyle('color', c.value);
  toggleEmphasis(2, true);
  if (undoStack.length === steps + 2) undoStack.pop();
}

// Each colour button opens a panel around the browser's palette that lists
// the #HEX and HSL codes, one click to copy. Skipped when the markup is not
// there (a cached older index.html), so it cannot stop the rest of this file.
['tb-text-color', 'tb-highlight-color'].forEach(id => {
  const control = document.getElementById(id);
  const pop = control && control.nextElementSibling;
  if (!pop || !pop.classList.contains('tb-color-pop') || !window.ScuLaColorCodes) return;
  ScuLaColorCodes.wrap(control, pop,
    (copied, code) => ScuLaFolder.toast(t(copied ? 'colorCopied' : 'colorCopyFailed', code)));
});

function applyInlineStyle(property, value) {
  const props = Array.isArray(property) ? property : [[property, value]];
  editor.focus();
  const r = mdStyleEdit(editor.value, editor.selectionStart, editor.selectionEnd, props);
  editor.setRangeText(r.text, r.start, r.end, 'select');
  editor.setSelectionRange(r.selStart, r.selEnd);
  updatePreview(); updateStatus();
}

// The edit applyInlineStyle makes, on any text: props ([[property, value]…])
// set on the span around the selection, or on a new one.
function mdStyleEdit(source, start, end, props) {
  let selected = source.slice(start, end) || 'text';
  let existing = null;
  // A second toolbar action on the same selected text updates its span.
  // Selecting the whole span markup works the same as selecting its text.
  const whole = selected.match(/^<span style="([^"]*)">([^<]*)<\/span>$/);
  const opening = source.slice(0, start).match(/<span style="([^"]*)">$/);
  if (whole) {
    existing = whole[1]; selected = whole[2];
  } else if (opening && source.slice(end).startsWith('</span>') &&
      !selected.includes('<span') && !selected.includes('</span>')) {
    existing = opening[1];
    start -= opening[0].length; end += '</span>'.length;
  }
  let styles = existing === null ? [] :
    existing.split(';').map(s => s.trim()).filter(Boolean);
  for (const [p, v] of props) {
    styles = styles.filter(s => s.split(':', 1)[0].trim() !== p);
    styles.push(`${p}:${v}`);
  }
  const replacement = `<span style="${styles.join(';')}">${selected}</span>`;
  const textStart = start + replacement.indexOf('>') + 1;
  return { start, end, text: replacement, selStart: textStart, selEnd: textStart + selected.length };
}

function insertHeading(level) {
  if (!level) return;
  editor.focus();
  const start = editor.selectionStart, val = editor.value;
  const lineStart = val.lastIndexOf('\n', start - 1) + 1;
  const lineEnd = val.indexOf('\n', start);
  const end = lineEnd === -1 ? val.length : lineEnd;
  const stripped = val.substring(lineStart, end).replace(/^#{1,6}\s*/, '');
  editor.setRangeText('#'.repeat(parseInt(level)) + ' ' + stripped, lineStart, end, 'end');
  document.getElementById('heading-select').value = '';
  updatePreview(); updateStatus();
}

function insertList() {
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const sel = editor.value.substring(start, end);
  if (sel) {
    editor.setRangeText(sel.split('\n').map(l => '- ' + l).join('\n'), start, end, 'end');
  } else {
    const val = editor.value;
    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    const lineEnd = val.indexOf('\n', start);
    const lineEndPos = lineEnd === -1 ? val.length : lineEnd;
    const line = val.substring(lineStart, lineEndPos);
    if (!line.startsWith('- ')) editor.setRangeText('- ' + line, lineStart, lineEndPos, 'end');
    else insertAtCursor('\n- ');
  }
  updatePreview(); updateStatus();
}

function insertOrderedList() {
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const sel = editor.value.substring(start, end);
  if (sel) {
    const lines = sel.split('\n').map((l, i) => `${i + 1}. ${l}`).join('\n');
    editor.setRangeText(lines, start, end, 'end');
  } else {
    const val = editor.value;
    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    const lineEnd = val.indexOf('\n', start);
    const lineEndPos = lineEnd === -1 ? val.length : lineEnd;
    const line = val.substring(lineStart, lineEndPos);
    if (!/^\d+\.\s/.test(line)) {
      // find what number to continue from by looking at the line above
      const prevText = val.substring(0, lineStart);
      const prevLines = prevText.split('\n');
      let nextNum = 1;
      for (let i = prevLines.length - 1; i >= 0; i--) {
        const m = prevLines[i].match(/^(\d+)\.\s/);
        if (m) { nextNum = parseInt(m[1]) + 1; break; }
        if (prevLines[i].trim() !== '') break;
      }
      editor.setRangeText(`${nextNum}. ${line}`, lineStart, lineEndPos, 'end');
    } else {
      const m = line.match(/^(\d+)\./);
      const nextNum = m ? parseInt(m[1]) + 1 : 1;
      insertAtCursor(`\n${nextNum}. `);
    }
  }
  updatePreview(); updateStatus();
}

function insertTodoList() {
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const sel = editor.value.substring(start, end);
  if (sel) {
    editor.setRangeText(sel.split('\n').map(l => '- [ ] ' + l).join('\n'), start, end, 'end');
  } else {
    const val = editor.value;
    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    const lineEnd = val.indexOf('\n', start);
    const lineEndPos = lineEnd === -1 ? val.length : lineEnd;
    const line = val.substring(lineStart, lineEndPos);
    if (!/^[-*+]\s+\[[ xX]\]\s/.test(line)) editor.setRangeText('- [ ] ' + line, lineStart, lineEndPos, 'end');
    else insertAtCursor('\n- [ ] ');
  }
  updatePreview(); updateStatus();
}

// The three middle states stay plain Markdown markers after an unchecked
// task box. A checked box is always done; an unmarked open box is to do.
const TASK_STATUS_MARKERS = { inwork: '~inwork', onhold: '~onhold', blocked: '~blocked' };
const TASK_STATUS_LEAD_RE = /^(~(?:inwork|onhold|blocked))(?:[ \t]+|$)/;
const TASK_LINE_RE = /^([ \t]*[-*+][ \t]+)\[([ xX])\]([ \t]+|$)(.*)$/;
function taskSetLineStatus(line, status) {
  const match = line.match(TASK_LINE_RE);
  if (!match) return line;
  const body = match[4].replace(TASK_STATUS_LEAD_RE, '');
  const marker = TASK_STATUS_MARKERS[status];
  return match[1] + (status === 'done' ? '[x]' : '[ ]') + (match[3] || (marker ? ' ' : ''))
    + (marker ? marker + (body ? ' ' : '') : '') + body;
}

// The one reading of a task line's state: a checked box is done, a ~marker
// names a middle state, an open box without one is to do. Null for prose.
function taskLineStatus(line) {
  const match = String(line).match(TASK_LINE_RE);
  if (!match) return null;
  if (match[2].toLowerCase() === 'x') return 'done';
  const marker = match[4].match(TASK_STATUS_LEAD_RE);
  return marker ? marker[1].slice(1) : 'todo';
}
const TASK_STATUS_ICONS = { todo: '☐', inwork: '◐', onhold: 'Ⅱ', blocked: '⛔', done: '☑' };
// Ctrl+Shift+7 / 8 / 9 — events.js; the help and the tooltips name them too.
const TASK_SHORTCUTS = { Digit7: 'todo', Digit8: 'inwork', Digit9: 'done' };

function taskCreateLineStatus(line, status) {
  const match = line.match(/^([ \t]*)(?:([-*+])[ \t]+)?(.*)$/);
  const marker = TASK_STATUS_MARKERS[status];
  return match[1] + (match[2] || '-') + (status === 'done' ? ' [x]' : ' [ ]')
    + (marker ? ' ' + marker : '') + (match[3] ? ' ' + match[3] : '');
}

// Change existing tasks, or make the line(s) at the caret into tasks.
function setTaskStatus(status) {
  const select = document.getElementById('task-status-select');
  if (select) select.value = '';
  if (!['todo', 'inwork', 'onhold', 'blocked', 'done'].includes(status)) return;
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const val = editor.value;
  const from = val.lastIndexOf('\n', start - 1) + 1;
  const nl = val.indexOf('\n', end);
  const to = nl === -1 ? val.length : nl;
  const old = val.slice(from, to);
  const lines = old.split('\n');
  const hasTask = lines.some(line => TASK_LINE_RE.test(line));
  const next = lines.map(line => hasTask ? taskSetLineStatus(line, status)
    : (line.trim() || lines.length === 1 ? taskCreateLineStatus(line, status) : line)).join('\n');
  if (next === old) return;
  // A caret stays on the same word: the edit only touches the start of the
  // line, so its distance from the line end is what survives. A selection
  // keeps covering the lines it changed, ready for another state.
  const fromEnd = to - end;
  editor.setRangeText(next, from, to, start === end ? 'end' : 'select');
  if (start === end) {
    const caret = Math.max(from, from + next.length - fromEnd);
    editor.setSelectionRange(caret, caret);
  }
  updatePreview(); updateStatus(); scheduleAutosave();
}

function insertLineBelow() {
  editor.focus();
  const start = editor.selectionStart;
  const val = editor.value;
  const lineEnd = val.indexOf('\n', start);
  const lineEndPos = lineEnd === -1 ? val.length : lineEnd;
  editor.setRangeText('\n', lineEndPos, lineEndPos, 'end');
  updatePreview(); updateStatus();
}
function insertLineAbove() {
  editor.focus();
  const start = editor.selectionStart;
  const val = editor.value;
  const lineStart = val.lastIndexOf('\n', start - 1) + 1;
  editor.setRangeText('\n', lineStart, lineStart, 'start');
  updatePreview(); updateStatus();
}

function moveLineDown() {
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const val = editor.value;
  const lineStart = val.lastIndexOf('\n', start - 1) + 1;
  const nl = val.indexOf('\n', start);
  const lineEnd = nl === -1 ? val.length : nl;
  if (lineEnd === val.length) return; // already the last line
  const nextNl = val.indexOf('\n', lineEnd + 1);
  const nextLineEnd = nextNl === -1 ? val.length : nextNl;
  const currentLine = val.slice(lineStart, lineEnd);
  const nextLine = val.slice(lineEnd + 1, nextLineEnd);
  editor.setRangeText(nextLine + '\n' + currentLine, lineStart, nextLineEnd, 'select');
  const shift = nextLine.length + 1;
  editor.setSelectionRange(start + shift, end + shift);
  updatePreview(); updateStatus();
}
function moveLineUp() {
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const val = editor.value;
  const lineStart = val.lastIndexOf('\n', start - 1) + 1;
  if (lineStart === 0) return; // already the first line
  const nl = val.indexOf('\n', start);
  const lineEnd = nl === -1 ? val.length : nl;
  const prevLineStart = val.lastIndexOf('\n', lineStart - 2) + 1;
  const prevLineEnd = lineStart - 1;
  const currentLine = val.slice(lineStart, lineEnd);
  const prevLine = val.slice(prevLineStart, prevLineEnd);
  editor.setRangeText(currentLine + '\n' + prevLine, prevLineStart, lineEnd, 'select');
  const shift = prevLine.length + 1;
  editor.setSelectionRange(start - shift, end - shift);
  updatePreview(); updateStatus();
}

/* Ctrl+L — select the current line. Press again (line already fully
   selected) to widen to the whole paragraph: the run of non-blank lines
   the caret sits in. */
function selectLineOrParagraph() {
  editor.focus();
  const val = editor.value;
  const start = editor.selectionStart, end = editor.selectionEnd;
  const lineStart = val.lastIndexOf('\n', start - 1) + 1;
  const nl = val.indexOf('\n', end);
  const lineEnd = nl === -1 ? val.length : nl;

  if (start === lineStart && end === lineEnd && lineStart !== lineEnd) {
    // line already selected → grow to the paragraph
    let pStart = lineStart;
    while (pStart > 0) {
      const prevStart = val.lastIndexOf('\n', pStart - 2) + 1;
      if (val.slice(prevStart, pStart - 1).trim() === '') break;
      pStart = prevStart;
    }
    let pEnd = lineEnd;
    while (pEnd < val.length) {
      const nextNl = val.indexOf('\n', pEnd + 1);
      const nextEnd = nextNl === -1 ? val.length : nextNl;
      if (val.slice(pEnd + 1, nextEnd).trim() === '') break;
      pEnd = nextEnd;
    }
    editor.setSelectionRange(pStart, pEnd);
  } else {
    editor.setSelectionRange(lineStart, lineEnd);
  }
  updateStatus();
}

/* Ctrl+Shift+/ — select and copy the block containing the caret, from its
   heading or task through the text before the next heading or task.
   Blank lines do not end a block; markers inside fenced code are content. */
function selectAndCopySectionText() {
  const val = editor.value;
  const caret = editor.selectionStart;
  let bodyStart = 0, bodyEnd = val.length, offset = 0, fence = null;
  for (const line of val.split('\n')) {
    const fenceMarker = line.match(/^[ \t]*(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (fenceMarker && fenceMarker[1][0] === fence[0] &&
          fenceMarker[1].length >= fence.length && !fenceMarker[2].trim()) fence = null;
    } else if (fenceMarker) {
      fence = fenceMarker[1];
    } else {
      const task = line.match(TASK_LINE_RE);
      const heading = line.match(/^[ \t]*#{1,6}(?:[ \t]+|$)/);
      if (task || heading) {
        if (offset > caret) { bodyEnd = offset; break; }
        // Keep the existing plain opening label, including task status removal.
        let prefix = heading ? heading[0].length : line.length - task[4].length;
        if (task) {
          const status = task[4].match(TASK_STATUS_LEAD_RE);
          if (status) prefix += status[0].length;
        }
        bodyStart = offset + prefix;
      }
    }
    offset += line.length + 1;
  }
  while (bodyStart < bodyEnd && /\s/.test(val[bodyStart])) bodyStart++;
  while (bodyEnd > bodyStart && /\s/.test(val[bodyEnd - 1])) bodyEnd--;
  if (bodyStart === bodyEnd) return false;
  editor.focus();
  editor.setSelectionRange(bodyStart, bodyEnd);
  updateStatus();
  // A synchronous copy works when the page is opened from file:// as well.
  // Keep the selection if the browser refuses clipboard access.
  let copied = false;
  try { copied = document.execCommand('copy'); } catch (e) {}
  if (!copied && navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(val.slice(bodyStart, bodyEnd)).catch(() => {});
  return true;
}

function toggleTodoDone() {
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const val = editor.value;
  const toggleLine = l => {
    const task = l.match(TASK_LINE_RE);
    if (task) {
      return taskSetLineStatus(l, task[2] === ' ' ? 'done' : 'todo');
    }
    if (/^\s*[-*+]\s+/.test(l)) {
      return l.replace(/^(\s*[-*+]\s+)/, '$1[ ] ');
    }
    return l;
  };
  if (start !== end) {
    const sel = val.substring(start, end);
    editor.setRangeText(sel.split('\n').map(toggleLine).join('\n'), start, end, 'end');
  } else {
    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    const lineEnd = val.indexOf('\n', start);
    const lineEndPos = lineEnd === -1 ? val.length : lineEnd;
    const line = val.substring(lineStart, lineEndPos);
    editor.setRangeText(toggleLine(line), lineStart, lineEndPos, 'end');
  }
  updatePreview(); updateStatus(); scheduleAutosave();
}

function insertFontSize(size) {
  if (!size) return;
  applyInlineStyle('font-size', `${size}px`);
  document.getElementById('size-select').value = '';
}

/* Ordinary dialogs share focus ownership and hide the covered page (all but
   the shared toast) from keyboard and assistive-technology navigation. Higher
   fullscreen dialogs keep their own key handlers when they cover an ordinary
   dialog. */
const ordinaryDialogs = [];
const dialogInertState = new Map();
let activeOrdinaryLayer = null;
function dialogTabStops(modal) {
  return [...modal.querySelectorAll('button, input, select, textarea, a[href], [tabindex], [contenteditable="true"]')]
    .filter(el => el.tabIndex >= 0 && !el.disabled && !el.closest('[inert]') &&
      el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
}
function refreshOrdinaryDialogs() {
  const open = ordinaryDialogs.filter(entry => entry.modal.classList.contains('open'));
  let top = open.length ? open[open.length - 1].modal : null;
  if (top) {
    // Follow the visible stacking order, including graph/diagram UI.
    for (const layer of document.body.children) {
      if (layer.matches('[role="dialog"][aria-modal="true"]') && layer.getClientRects().length &&
          +getComputedStyle(layer).zIndex > +getComputedStyle(top).zIndex) top = layer;
    }
    for (const child of document.body.children) {
      // The shared toast sits above every layer; its button (a phone's
      // "tap to save") must stay usable while a dialog is open.
      if (child.matches('script, style, #scula-toast')) continue;
      if (!dialogInertState.has(child)) dialogInertState.set(child, child.inert);
      child.inert = child === top ? dialogInertState.get(child) : true;
    }
  } else {
    for (const [child, inert] of dialogInertState) child.inert = inert;
    dialogInertState.clear();
  }
  activeOrdinaryLayer = top;
  if (top && !top.contains(document.activeElement)) {
    (dialogTabStops(top)[0] || top).focus();
  }
  return top;
}
function openOrdinaryDialog(id, focusId) {
  const modal = document.getElementById(id);
  if (!modal.classList.contains('open')) {
    ordinaryDialogs.push({ modal, invoker: document.activeElement, zIndex: modal.style.zIndex });
    // Newly opened siblings must also appear above older ordinary dialogs.
    ordinaryDialogs.forEach((entry, index) => { entry.modal.style.zIndex = String(100 + (index + 1) / 10); });
    modal.classList.add('open');
  }
  refreshOrdinaryDialogs();
  if (activeOrdinaryLayer === modal) {
    (document.getElementById(focusId) || dialogTabStops(modal)[0] || modal).focus();
  }
}
function closeOrdinaryDialog(id) {
  const index = ordinaryDialogs.findIndex(entry => entry.modal.id === id);
  const modal = document.getElementById(id);
  modal.classList.remove('open');
  if (index < 0) return;
  const [entry] = ordinaryDialogs.splice(index, 1);
  modal.style.zIndex = entry.zIndex;
  const ownedFocus = activeOrdinaryLayer === modal;
  const top = refreshOrdinaryDialogs();
  if (ownedFocus && entry.invoker.isConnected && !entry.invoker.closest('[inert]') &&
      (!top || top.contains(entry.invoker))) entry.invoker.focus();
}
const ordinaryDialogClosers = {
  'image-modal': 'closeImageModal', 'workbook-modal': 'closeWorkbookModal',
  'idea-modal': 'closeIdeaModal', 'link-modal': 'closeLinkModal',
  'table-modal': 'closeTableModal', 'wiki-modal': 'closeWikiModal',
  'gantt-modal': 'closeGantt', 'forget-modal': 'closeForgetModal',
  'share-modal': 'closeShareModal', 'share-in-modal': 'closeShareInModal'
};
document.addEventListener('keydown', e => {
  const top = refreshOrdinaryDialogs();
  if (!top || !ordinaryDialogClosers[top.id]) return;
  if (e.key === 'Escape') {
    e.preventDefault(); e.stopImmediatePropagation();
    window[ordinaryDialogClosers[top.id]]();
  } else if (e.key === 'Tab') {
    const stops = dialogTabStops(top);
    const index = stops.indexOf(document.activeElement);
    if (!stops.length || index < 0 || (e.shiftKey ? index === 0 : index === stops.length - 1)) {
      e.preventDefault();
      (stops[e.shiftKey ? stops.length - 1 : 0] || top).focus();
    }
  }
}, true);
document.addEventListener('focusin', () => {
  if (activeOrdinaryLayer) refreshOrdinaryDialogs();
});
// Fullscreen UI can open/close through its own controls while dialogs are
// stacked. Observe only page layers, not the changing editor/preview content.
const ordinaryDialogObserver = new MutationObserver(() => refreshOrdinaryDialogs());
for (const layer of document.body.children) {
  ordinaryDialogObserver.observe(layer, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
}
ordinaryDialogObserver.observe(document.body, { childList: true });

/* ── Image URL modal ── */
function openImageModal() {
  saveSelection();
  openOrdinaryDialog('image-modal', 'img-url');
}
function closeImageModal() {
  closeOrdinaryDialog('image-modal');
  ['img-url','img-alt','img-title'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('pick-name').textContent = t('noFileChosen');
  const thumb = document.getElementById('img-thumb');
  thumb.style.display = 'none'; thumb.src = '';
  document.getElementById('img-local-input').value = '';
}
function handleLocalImage(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const dataUrl = e.target.result;
    document.getElementById('img-url').value = dataUrl;
    document.getElementById('pick-name').textContent = file.name;
    if (!document.getElementById('img-alt').value)
      document.getElementById('img-alt').value = file.name.replace(/\.[^.]+$/, '');
    const thumb = document.getElementById('img-thumb');
    thumb.src = dataUrl; thumb.style.display = 'block';
  };
  reader.readAsDataURL(file);
}
function insertImage() {
  const url = document.getElementById('img-url').value.trim();
  const alt = document.getElementById('img-alt').value.trim() || 'image';
  const title = document.getElementById('img-title').value.trim();
  if (!url) { document.getElementById('img-url').focus(); return; }
  const md = title ? `![${alt}](${url} "${title}")` : `![${alt}](${url})`;
  closeImageModal(); restoreSelection(); insertAtCursor(md);
}

/* ── Paste an image from the clipboard ──
   With a 📁 folder chosen, Ctrl+V saves the picture as its own file beside
   the chapter, <folder>/markdown/<caiet>/<capitol>/<name>.<ext>, and writes
   a relative link to it: ![alt](<capitol>/<name>.<ext>). Any markdown viewer
   opened on the folder resolves it the same way, and the preview reads it
   back through the folder (mdFolderImageSrc). A page cannot learn the
   folder's absolute path, and a file:// address would not survive moving
   the folder or a sync, so the link is relative to the .md file.
   Without a folder (a phone, a fresh browser) there is nowhere to put a
   second file: the picture goes into the text as a data: URI. That is text
   in a textarea that autosaves on every keystroke, so anything past
   PASTE_KEEP_BYTES is downscaled before it goes in. */
const PASTE_MAX_DIM = 1600;             // px on the long edge after shrinking
const PASTE_KEEP_BYTES = 512 * 1024;    // below this, keep the original bytes
const PASTE_JPEG_Q = 0.85;

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error || new Error('read failed'));
    r.readAsDataURL(blob);
  });
}
function imageFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode failed')); };
    img.src = url;
  });
}
// Transparency only survives PNG; without it JPEG is several times smaller.
function canvasHasAlpha(ctx, w, h) {
  try {
    const d = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return true;
    return false;
  } catch (e) { return true; }   // tainted canvas — assume the worst, keep PNG
}
async function imageBlobToDataUrl(blob) {
  // Small enough, or a vector we would only ruin by rasterising: keep as-is.
  if (blob.size <= PASTE_KEEP_BYTES || blob.type === 'image/svg+xml')
    return blobToDataUrl(blob);
  let img;
  try { img = await imageFromBlob(blob); }
  catch (e) { return blobToDataUrl(blob); }   // not decodable here — paste raw
  const long = Math.max(img.naturalWidth, img.naturalHeight) || 1;
  const scale = Math.min(1, PASTE_MAX_DIM / long);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const shrunk = canvasHasAlpha(ctx, w, h)
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', PASTE_JPEG_Q);
  const original = await blobToDataUrl(blob);
  return shrunk.length < original.length ? shrunk : original;
}
// The picture on the clipboard, whichever way it got there: a file copied in
// the file manager (dt.files) or a screenshot / "Copy image" (dt.items).
function clipboardImage(dt) {
  if (!dt) return null;
  const file = Array.from(dt.files || []).find(f => /^image\//i.test(f.type));
  if (file) return file;
  const item = Array.from(dt.items || [])
    .find(i => i.kind === 'file' && /^image\//i.test(i.type));
  return item ? item.getAsFile() : null;
}
// The open chapter's workbook folder and the folder its pictures go in:
// "Capitol.md" keeps them in "Capitol/".
function pasteImageHome() {
  const ch = wbCurrentId ? wbChapter(wbCurrentId) : null;
  const book = ch ? wbBook(ch.workbookId) : null;
  const base = ch && ch.file ? ch.file.replace(/\.[^.]+$/, '') : '';
  if (!book || !book.folder || !base || base === ch.file) return null;
  return { book: book.folder, dir: base };
}
const PASTE_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp',
  'image/avif': 'avif', 'image/bmp': 'bmp', 'image/svg+xml': 'svg', 'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico', 'image/tiff': 'tif' };
// A copied file keeps its name; a screenshot or "Copy image" arrives as a
// nameless "image.png" and is named after the moment instead.
function pasteImageFileName(blob, own) {
  const ext = PASTE_EXT[(blob.type || '').toLowerCase()] ||
    ((blob.name || '').match(/\.([a-z0-9]{1,5})$/i) || [, 'png'])[1].toLowerCase();
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const stamp = 'img-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  return (/^image$/i.test(own) ? stamp : wbSlug(own, stamp)) + '.' + ext;
}
// One path segment as it can stand inside ![…](…): no space, quote or ")".
function mdPathSegment(s) {
  return s.replace(/[\s%()"#?<>]/g, c => c === '(' ? '%28' : c === ')' ? '%29' : encodeURIComponent(c));
}
// Saves the picture into the folder; resolves to { link, path } or null when
// there is no folder to save into (the caller embeds the picture instead).
async function pasteImageToFolder(blob, name, home) {
  if (!home || !wbFolderMode()) return null;
  if (!await ScuLaFolder.dir(true)) return null;
  // The stream form never falls back to a download or the share sheet; the
  // NAS copy waits until the link is really in the chapter (handleEditorPaste).
  const r = await ScuLaFolder.save(name, { size: blob.size, type: blob.type, stream: () => blob.stream() },
    { directories: [home.book, home.dir], quiet: true, requireFolder: true, nas: false });
  if (!r || !r.saved || r.via !== 'folder') return null;
  return { name: r.name, path: r.path, link: mdPathSegment(home.dir) + '/' + mdPathSegment(r.name) };
}
// A paste cancelled after its file was written leaves no file behind.
async function pasteImageForget(home, name) {
  try {
    const md = await ScuLaFolder.dir(false);
    const d = await (await md.getDirectoryHandle(home.book)).getDirectoryHandle(home.dir);
    await d.removeEntry(name);
  } catch (e) {}
}
async function handleEditorPaste(e) {
  const dt = e.clipboardData;
  // Text wins whenever the clipboard carries any: a copy out of a word
  // processor brings both, and there the text is what was meant.
  if (dt && dt.getData('text/plain').trim()) return;
  const blob = clipboardImage(dt);
  if (!blob) return;
  e.preventDefault();
  // Saving or decoding may finish after navigation, editing or moving the selection.
  const destination = wbEditorDestination, chapter = wbCurrentId, text = editor.value;
  const start = editor.selectionStart, end = editor.selectionEnd;
  const direction = editor.selectionDirection;
  const own = (blob.name || '').replace(/\.[^.]+$/, '').replace(/[\[\]]/g, '').trim();
  const alt = own && !/^image$/i.test(own) ? own : t('pastedImageAlt');
  const home = pasteImageHome();
  const stale = () => wbEditorDestination !== destination || wbCurrentId !== chapter || editor.value !== text ||
    editor.selectionStart !== start || editor.selectionEnd !== end || editor.selectionDirection !== direction;
  try {
    let saved = null;
    try { saved = await pasteImageToFolder(blob, pasteImageFileName(blob, own), home); } catch (err) { saved = null; }
    const src = saved ? saved.link : await imageBlobToDataUrl(blob);
    if (stale()) {
      if (saved) await pasteImageForget(home, saved.name);
      if (typeof ScuLaFolder !== 'undefined') ScuLaFolder.toast(t('imagePasteStale'));
      return;
    }
    // The preview shows the picture at once instead of reading it back.
    if (saved) mdFolderImagePrime(saved.link, blob);
    editor.focus();
    editor.setRangeText(`![${alt}](${src})`, start, end, 'end');
    updatePreview(); updateStatus(); scheduleAutosave();
    if (saved && window.ScuLaNas && ScuLaNas.queue)
      ScuLaNas.queue(ScuLaFolder.subdir(), [home.book, home.dir], saved.name, blob, { copy: true });
    if (typeof ScuLaFolder !== 'undefined')
      ScuLaFolder.toast(saved ? t('imageSaved', saved.path)
        : t('imagePasted', Math.max(1, Math.round(src.length / 1024))));
  } catch (err) {
    if (typeof ScuLaFolder !== 'undefined') ScuLaFolder.toast(t('imagePasteFailed'));
  }
}
editor.addEventListener('paste', handleEditorPaste);

/* ── Pictures kept in the folder ──
   A relative image path in the open chapter (`Capitol/img.png`) names a
   file beside its .md in <folder>/markdown/<caiet>/. The preview cannot
   load that path itself, so the file is read through the folder handle
   once and shown through a blob: URL. resolveImageSrc() asks here for
   every preview picture; while the read is pending, or when the file is
   not in the folder, the path stays as written. */
const mdFolderImages = new Map();      // "caiet/Capitol/img.png" → blob: URL
const mdFolderImageLoads = new Map();  // key → pending read
const mdFolderImageMiss = new Map();   // key → when the file was last missing
// The folder key a relative image path names from the open chapter, or null.
function mdFolderImageKey(src) {
  if (!src || /^[a-z][a-z0-9+.-]*:/i.test(src) || /^[\/\\#?]/.test(src)) return null;
  const home = pasteImageHome();
  if (!home) return null;
  const parts = [home.book];
  for (let seg of src.split(/[?#]/)[0].split('/')) {
    try { seg = decodeURIComponent(seg); } catch (e) {}
    if (!seg || seg === '.') continue;
    if (seg === '..') { if (!parts.length) return null; parts.pop(); continue; }
    parts.push(seg);
  }
  return parts.length > 1 ? parts.join('/') : null;
}
function mdFolderImagePrime(src, blob) {
  const key = mdFolderImageKey(src);
  if (!key) return;
  if (mdFolderImages.has(key)) URL.revokeObjectURL(mdFolderImages.get(key));
  mdFolderImages.set(key, URL.createObjectURL(blob));
  mdFolderImageMiss.delete(key);
}
function mdFolderImageSrc(src) {
  const key = mdFolderImageKey(src);
  if (!key) return src;
  if (mdFolderImages.has(key)) return mdFolderImages.get(key);
  if (!wbFolderMode() || mdFolderImageLoads.has(key)) return src;
  // A file put there by hand later shows up on a later keystroke.
  if (Date.now() - (mdFolderImageMiss.get(key) || 0) < 3000) return src;
  const load = mdFolderImageRead(key).then(file => {
    mdFolderImageLoads.delete(key);
    if (!file) { mdFolderImageMiss.set(key, Date.now()); return; }
    if (!mdFolderImages.has(key)) mdFolderImages.set(key, URL.createObjectURL(file));
    const url = mdFolderImages.get(key);
    // Patch the pictures already on screen; the next render uses the URL.
    preview.querySelectorAll('img').forEach(img => {
      if (mdFolderImageKey(img.getAttribute('src')) === key) img.src = url;
    });
  });
  mdFolderImageLoads.set(key, load);
  return src;
}
async function mdFolderImageRead(key) {
  try {
    const md = await ScuLaFolder.dir(false);            // never the permission prompt
    if (!md) return null;
    const parts = key.split('/'), name = parts.pop();
    let d = md;
    for (const p of parts) d = await d.getDirectoryHandle(p);
    return await (await d.getFileHandle(name)).getFile();
  } catch (e) { return null; }
}
// Another folder: what was read from the old one no longer applies.
window.addEventListener('scula-folder', () => {
  if (!mdFolderImages.size && !mdFolderImageMiss.size) return;
  mdFolderImages.forEach(url => URL.revokeObjectURL(url));
  mdFolderImages.clear(); mdFolderImageMiss.clear();
  if (wbBooted) updatePreview();
});

/* ── Image Explorer Panel ── */
let workingFolderHandle = null;
let selectedImageEntry = null;   // { relativePath, fileHandle, objectUrl }
const IMAGE_EXTS = new Set(['.png','.jpg','.jpeg','.gif','.webp','.svg','.avif','.bmp','.ico','.tiff','.tif']);

function isImage(name) {
  const ext = name.substring(name.lastIndexOf('.')).toLowerCase();
  return IMAGE_EXTS.has(ext);
}

/* ── Overlays over the source (#editor-matches, #editor-cursors) ──
   Lay `el` exactly over the textarea's text: its box below the pane header
   (whatever height that has, or none when the header is hidden), inside the
   scrollbar, with the editor's font, line height and padding as the current
   screen size and text size set them — so every wrapped line falls in the
   same place. */
function fitOverEditor(el) {
  const cs = getComputedStyle(editor);
  ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'wordSpacing',
    'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'tabSize']
    .forEach(k => { el.style[k] = cs[k]; });
  el.style.top = (editor.offsetTop + editor.clientTop) + 'px';
  el.style.left = (editor.offsetLeft + editor.clientLeft) + 'px';
  el.style.width = editor.clientWidth + 'px';
  el.style.height = editor.clientHeight + 'px';
  return cs;
}

/* ── Responsive helpers ── */
function isSmallScreen() { return window.matchMedia('(max-width: 1024px)').matches; }
function isMobile() { return window.matchMedia('(max-width: 700px)').matches; }

function setView(view) {
  document.body.classList.remove('view-source', 'view-preview');
  document.body.classList.add('view-' + view);
  document.getElementById('tab-source').classList.toggle('active', view === 'source');
  document.getElementById('tab-preview').classList.toggle('active', view === 'preview');
}

// Every side panel, paired with the toolbar button that opens it.
const PANELS = {
  'wb-panel': 'btn-workbooks',
  'img-panel': 'btn-explorer',
  'find-panel': 'btn-find',
  'nav-panel': 'btn-nav'
};

function syncBackdrop() {
  const anyOpen = Object.keys(PANELS).some(id => !document.getElementById(id).classList.contains('collapsed'));
  document.getElementById('panel-backdrop').classList.toggle('show', anyOpen && isSmallScreen());
}

function closeAllPanels() {
  Object.keys(PANELS).forEach(id => {
    document.getElementById(id).classList.add('collapsed');
    document.getElementById(PANELS[id]).classList.remove('active');
  });
  syncBackdrop();
}

// Closes only the Caiete (workbooks) panel — used when picking a chapter
// from it, so browsing other panels (search, nav, …) is left undisturbed.
function closeWbPanel() {
  document.getElementById('wb-panel').classList.add('collapsed');
  document.getElementById(PANELS['wb-panel']).classList.remove('active');
  syncBackdrop();
}

function togglePanelById(id) {
  const panel = document.getElementById(id);
  const btn = document.getElementById(PANELS[id]);
  const willOpen = panel.classList.contains('collapsed');
  // On small screens the panels overlay the text, so only one at a time
  if (willOpen && isSmallScreen()) {
    Object.keys(PANELS).forEach(other => {
      if (other === id) return;
      document.getElementById(other).classList.add('collapsed');
      document.getElementById(PANELS[other]).classList.remove('active');
    });
  }
  const collapsed = panel.classList.toggle('collapsed');
  btn.classList.toggle('active', !collapsed);
  syncBackdrop();
  // The workbooks panel floats free on phones/tablets — give it a position
  // (saved, or a sensible default) the moment it becomes visible.
  if (id === 'wb-panel' && !collapsed) positionWbPanelIfFloating();
}

function toggleWorkbooks() { togglePanelById('wb-panel'); }
function togglePanel() { togglePanelById('img-panel'); }
function toggleNav() { togglePanelById('nav-panel'); }

const TB_COLLAPSED_KEY = 'scula:toolbar-collapsed';

const TB_COLLAPSE_MQ = '(max-width: 1024px), (pointer: coarse)';
function toolbarCollapsible() { return window.matchMedia(TB_COLLAPSE_MQ).matches; }

function setToolbarCollapsed(collapsed) {
  const bar = document.querySelector('.toolbar');
  const btn = document.getElementById('btn-toolbar-toggle');
  const groups = document.getElementById('toolbar-groups');
  if (collapsed && toolbarCollapsible() && groups.contains(document.activeElement)) btn.focus();
  bar.classList.toggle('collapsed', collapsed);
  groups.inert = collapsed && toolbarCollapsible();
  btn.classList.toggle('active', !collapsed);
  btn.setAttribute('aria-expanded', String(!groups.inert));
}

// Tablet and phone: ☰ at the start of the save/sync row hides the header
// (Caiete, file name, New…); remembered like the toolbar's ☰. The CSS hides
// it only under the same media query, so desktop always shows the header.
const HEADER_COLLAPSED_KEY = 'scula:header-collapsed';

function setHeaderCollapsed(collapsed) {
  const header = document.getElementById('app-header');
  const btn = document.getElementById('btn-header-toggle');
  const hidden = collapsed && toolbarCollapsible();
  if (hidden && header.contains(document.activeElement)) btn.focus();
  document.body.classList.toggle('header-collapsed', collapsed);
  btn.classList.toggle('active', !collapsed);
  btn.setAttribute('aria-expanded', String(!hidden));
}

function toggleHeaderCollapse() {
  const collapsed = !document.body.classList.contains('header-collapsed');
  setHeaderCollapsed(collapsed);
  if (toolbarCollapsible()) {
    try { store.set(HEADER_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch (e) {}
  }
}

// A resize can hide the header under the focused control before the
// media-query handler runs; give focus to ☰, as collapsing does.
document.getElementById('app-header').addEventListener('focusout', e => {
  if (!e.relatedTarget && toolbarCollapsible() && document.body.classList.contains('header-collapsed'))
    document.getElementById('btn-header-toggle').focus();
});

async function initHeaderCollapse() {
  if (!toolbarCollapsible()) return;
  let saved = null;
  try { saved = await store.get(HEADER_COLLAPSED_KEY); } catch (e) {}
  setHeaderCollapsed(saved === '1');
}

// Zen mode: ";;;" typed in the editor hides everything but the writing —
// the site bar, the top bar, the save/sync row, the toolbar, the status line
// and every side panel but Caiete (the CSS is under body.zen in index.html);
// ";;;" again brings them back. Typed rather than a chord, so a phone or
// tablet keyboard reaches it as well. Panels it closes come back on the way
// out (desktop only: on small screens they cover the text); meanwhile their
// shortcuts still open them. Not remembered: a reload shows the whole page.
const ZEN_TRIGGER = ';;;';
let zenPanels = [];

function setZen(on) {
  if (on === document.body.classList.contains('zen')) return;
  const show = (id, open) => {
    document.getElementById(id).classList.toggle('collapsed', !open);
    document.getElementById(PANELS[id]).classList.toggle('active', open);
  };
  if (on) {
    zenPanels = Object.keys(PANELS).filter(id => id !== 'wb-panel' &&
      !document.getElementById(id).classList.contains('collapsed'));
    zenPanels.forEach(id => show(id, false));
  } else {
    if (!isSmallScreen()) zenPanels.forEach(id => show(id, true));
    zenPanels = [];
  }
  document.body.classList.toggle('zen', on);
  syncBackdrop();
}

// The trigger leaves no trace: its three characters go, and so does the undo
// step their typing opened, so Ctrl+Z does not bring them back.
editor.addEventListener('input', e => {
  if (e.isComposing || !/;$/.test(e.data || '') || mcActive()) return;
  const end = editor.selectionStart, start = end - ZEN_TRIGGER.length;
  if (end !== editor.selectionEnd || start < 0 || editor.value.slice(start, end) !== ZEN_TRIGGER) return;
  editorSetRangeText('', start, end, 'start');
  const top = undoStack[undoStack.length - 1];
  if (top && top.value === editor.value) undoStack.pop();
  undoTime = 0;
  paintUndo();
  updatePreview(); updateStatus(); scheduleAutosave();
  setZen(!document.body.classList.contains('zen'));
});

// Desktop always shows the groups, even with a saved mobile collapse preference.
window.matchMedia(TB_COLLAPSE_MQ).addEventListener('change', () => {
  setToolbarCollapsed(document.querySelector('.toolbar').classList.contains('collapsed'));
  setHeaderCollapsed(document.body.classList.contains('header-collapsed'));
});

// A resize can hide the focused toolbar control before the media-query handler
// runs (phone groups use display:none, a saved collapse visibility:hidden),
// dropping focus to <body>; return it to ☰ as collapsing does.
document.getElementById('toolbar-groups').addEventListener('focusout', e => {
  const el = e.target;
  const shown = el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : el.getClientRects().length > 0;
  if (!e.relatedTarget && toolbarCollapsible() && !shown)
    document.getElementById('btn-toolbar-toggle').focus();
});

// Phones group the tools behind Edit/Format/Insert/Tools; one group is open at a time.
function toggleToolbarGroup(name) {
  const groups = document.getElementById('toolbar-groups');
  const next = groups.dataset.open === name ? '' : name;
  if (next) groups.dataset.open = next; else delete groups.dataset.open;
  document.querySelectorAll('#tb-group-btns [data-group]').forEach(b =>
    b.setAttribute('aria-expanded', String(b.dataset.group === next)));
}

function toggleToolbarCollapse() {
  const collapsed = !document.querySelector('.toolbar').classList.contains('collapsed');
  setToolbarCollapsed(collapsed);
  if (toolbarCollapsible()) {
    try { store.set(TB_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch (e) {}
  }
}

async function initToolbarCollapse() {
  if (!toolbarCollapsible()) return;
  let saved = null;
  try { saved = await store.get(TB_COLLAPSED_KEY); } catch (e) {}
  setToolbarCollapsed(saved === '1');
}
// Opening the search panel is always a request to search: refresh what is in
// it and put the cursor in the query box. A keyboard shortcut fired while it
// is open but not focused means the same thing, so that focuses rather than
// closes — but a click on the toolbar button or the ✕ always toggles.
function toggleFind(fromClick) {
  const q = document.getElementById('find-q');
  if (!fromClick && findIsOpen() && document.activeElement !== q) { q.focus(); q.select(); return; }
  togglePanelById('find-panel');
  if (findIsOpen()) {
    fdRefresh();
    q.focus();
    q.select();
  }
}
function findIsOpen() {
  const p = document.getElementById('find-panel');
  return !!p && !p.classList.contains('collapsed');
}

async function setWorkingFolder() {
  if (!window.showDirectoryPicker) {
    alert(t('noFsApi'));
    return;
  }
  try {
    workingFolderHandle = await window.showDirectoryPicker({ mode: 'read' });
    document.getElementById('folder-name').textContent = '📂 ' + workingFolderHandle.name;
    selectedImageEntry = null;
    document.getElementById('img-detail').classList.remove('visible');
    await buildTree();
  } catch (e) {
    if (e.name !== 'AbortError') console.error(e);
  }
}

async function buildTree() {
  const container = document.getElementById('tree-container');
  container.innerHTML = '<div class="tree-loading">' + t('scanningFolder') + '</div>';
  try {
    const root = await buildDirNode(workingFolderHandle, '');
    container.innerHTML = '';
    if (!root) {
      container.innerHTML = '<div class="tree-loading">' + t('noImagesFound') + '</div>';
      return;
    }
    container.appendChild(root);
  } catch(e) {
    container.innerHTML = '<div class="tree-loading">' + t('errorReadingFolder') + '</div>';
    console.error(e);
  }
}

async function buildDirNode(dirHandle, pathPrefix) {
  const dirEl = document.createElement('div');
  dirEl.className = 'tree-dir';

  const childrenEl = document.createElement('div');
  childrenEl.className = 'tree-children';

  let hasContent = false;

  // collect entries, sort: dirs first, then files
  const entries = [];
  for await (const [name, handle] of dirHandle.entries()) {
    entries.push({ name, handle });
  }
  entries.sort((a, b) => {
    if (a.handle.kind !== b.handle.kind) return a.handle.kind === 'directory' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  for (const { name, handle } of entries) {
    if (handle.kind === 'directory') {
      const subPath = pathPrefix ? pathPrefix + '/' + name : name;
      const subNode = await buildDirNode(handle, subPath);
      if (subNode) { childrenEl.appendChild(subNode); hasContent = true; }
    } else if (handle.kind === 'file' && isImage(name)) {
      const relPath = pathPrefix ? pathPrefix + '/' + name : name;
      const itemEl = createImageItem(name, relPath, handle);
      childrenEl.appendChild(itemEl);
      hasContent = true;
    }
  }

  if (!hasContent) return null;

  // Only add the dir label if this isn't the root (pathPrefix is empty for root)
  if (pathPrefix !== '') {
    const labelEl = document.createElement('div');
    labelEl.className = 'tree-dir-label';
    const arrow = document.createElement('span');
    arrow.className = 'tree-arrow';
    arrow.textContent = '▶';
    const nameEl = document.createElement('span');
    nameEl.className = 'tree-dir-name';
    nameEl.textContent = '📁 ' + dirHandle.name;
    labelEl.appendChild(arrow);
    labelEl.appendChild(nameEl);
    labelEl.addEventListener('click', () => {
      const open = childrenEl.classList.toggle('open');
      arrow.classList.toggle('open', open);
    });
    dirEl.appendChild(labelEl);
  } else {
    // root: auto-expand
    childrenEl.classList.add('open');
  }

  dirEl.appendChild(childrenEl);
  return dirEl;
}

function createImageItem(name, relPath, fileHandle) {
  const item = document.createElement('div');
  item.className = 'tree-img-item';

  const thumb = document.createElement('img');
  thumb.className = 'tree-thumb';
  thumb.alt = name;

  // load thumbnail lazily
  fileHandle.getFile().then(file => {
    const url = URL.createObjectURL(file);
    thumb.src = url;
    thumb.dataset.objUrl = url;
  });

  const label = document.createElement('span');
  label.className = 'tree-img-name';
  label.textContent = name;
  label.title = relPath;

  item.appendChild(thumb);
  item.appendChild(label);

  item.addEventListener('click', () => {
    // deselect previous
    document.querySelectorAll('.tree-img-item.selected').forEach(el => el.classList.remove('selected'));
    item.classList.add('selected');
    showImageDetail(name, relPath, fileHandle, thumb.dataset.objUrl || thumb.src);
  });

  item.addEventListener('dblclick', () => {
    if (selectedImageEntry) insertSelectedImage();
  });

  return item;
}

function showImageDetail(name, relPath, fileHandle, objUrl) {
  selectedImageEntry = { relPath, fileHandle, objUrl };
  const detail = document.getElementById('img-detail');
  document.getElementById('detail-img').src = objUrl;
  document.getElementById('detail-info').textContent = relPath;
  detail.classList.add('visible');
}

function insertSelectedImage() {
  if (!selectedImageEntry) return;
  if (isMobile()) {
    setView('source');
    document.getElementById('img-panel').classList.add('collapsed');
    document.getElementById('btn-explorer').classList.remove('active');
    syncBackdrop();
  }
  insertAtCursor(selectedImageEntry.relPath);
}

/* ── Tab key in editor ── */
function handleTab(e) {
  if (e.key === 'Tab') {
    if (wikiSuggest.open) return;      // the "[[" suggester takes Tab to accept
    e.preventDefault();
    const s = editor.selectionStart, end = editor.selectionEnd;
    editor.setRangeText('  ', s, end, 'end');
    updatePreview();
  }
}

/* Touch screens: the source scrolls on past its last line (pinNavOnTouch),
   so that line can be lifted toward the top with empty room under it.
   editorRoom is that room in px (0 elsewhere); editorEndTop() the scrollTop
   that shows the last line at the bottom, as it would sit without the room. */
let editorRoom = 0;
function editorEndTop() { return Math.max(0, editor.scrollHeight - editor.clientHeight - editorRoom); }

/* ── Touch devices: keep the top link row inside the visual viewport ── */
(function pinNavOnTouch() {
  const nav = document.getElementById('site-nav');
  if (!nav || !window.matchMedia || !matchMedia('(pointer: coarse)').matches) return;
  const vv = window.visualViewport;
  const spacer = document.createElement('div');
  spacer.setAttribute('aria-hidden', 'true');
  nav.parentNode.insertBefore(spacer, nav);
  nav.style.position = 'fixed';
  nav.style.left = '0';
  nav.style.right = '0';
  nav.style.zIndex = '10000';
  nav.style.boxSizing = 'border-box';
  function place() {
    nav.style.top = (vv ? vv.offsetTop : 0) + 'px';
    nav.style.left = (vv ? vv.offsetLeft : 0) + 'px';
    spacer.style.height = nav.offsetHeight + 'px';
  }
  place();
  window.addEventListener('scroll', place, { passive: true });
  window.addEventListener('resize', place);
  if (vv) { vv.addEventListener('resize', place); vv.addEventListener('scroll', place); }
  if (editor) editor.style.scrollPaddingBottom = '48px';
  if (editor) editor.addEventListener('input', () => {
    if (window.scrollY) window.scrollTo(0, 0);
    // Writing at the end keeps the last line in sight at the bottom, or
    // where the writer lifted it into the room below.
    if (editor.selectionStart === editor.value.length && editor.scrollTop < editorEndTop())
      editor.scrollTop = editorEndTop();
    place();
  });
  // The room below the last line: as tall as the editor minus three lines,
  // measured on its pane, whose height never depends on that padding.
  const pane = editor && editor.parentNode;
  function room() {
    const cs = getComputedStyle(editor), base = parseFloat(cs.paddingTop) || 0;
    const line = parseFloat(cs.lineHeight) || 24;
    const pad = Math.max(base, Math.round(pane.clientHeight - editor.offsetTop - 3 * line));
    editorRoom = pad - base;
    editor.style.paddingBottom = pad + 'px';
  }
  if (pane && window.ResizeObserver) new ResizeObserver(room).observe(pane);
})();
