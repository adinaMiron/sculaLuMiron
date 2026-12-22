/* ✨ Animate — choosing the animations of ▶ Present in the preview
   (docs/FEATURES.md § AA, docs/tasks/markdown-present/).

   While it is on, a click on a block of the preview (or arrows and Enter)
   opens #anim-pop with its entrance, emphasis and exit. The choice is written
   into the chapter as the same markers one can type (anim.js), each change
   through one editor.setRangeText(): one undo step, autosaved. Every block
   knows its source line (data-src-line, mdSourceLine() in markdown.js), so it
   works in a filtered preview too; the markers are always read from the source. */
const AP_KINDS = { in: AM_IN, em: AM_EM, out: AM_OUT };
const ap = { on: false, sel: null, line: -1, text: '', own: false, runs: [], frame: 0 };   // sel: { line, node, whole }
const apPop = document.getElementById('anim-pop');
const apBar = document.getElementById('anim-bar');
const apSel = (kind, start) => document.getElementById('ap-' + kind + (start ? '-start' : ''));

/* ── The markers of one block, in the source ── */
const apOwnLine = line => { const m = mdAnimTake(line); return !m.text.trim() && m.anim; };   // "{fade}" and nothing else
const apListKind = line => { const s = mdAnimStrip(line); return /^\d+\.\s+/.test(s) ? 'ol' : /^[-*+]\s+/.test(s) ? 'ul' : ''; };

// Where the markers of `sel` are: the lines from..line, on the line itself or
// (above) on a line of their own over a table, a diagram, a whole list …
function apPlace(sel) {
  const lines = editor.value.split('\n');
  if (sel.node === 'HR') {
    const fx = (MD_BREAK_RE.exec(lines[sel.line]) || [])[1];
    return { lines, from: sel.line, line: sel.line, above: false, marks: fx ? [{ fx, start: '' }] : [] };
  }
  let line = sel.line, above = sel.whole || /^(TABLE|FIGURE|PRE)$/.test(sel.node);
  if (sel.whole && sel.node === 'LI') {
    // A filtered preview may start the list further down than the chapter does.
    const kind = apListKind(lines[line]);
    while (kind && line > 0 && apListKind(lines[line - 1]) === kind) line--;
  }
  const text = mdAnimStrip(lines[line]).trim();
  if (sel.node === 'P' && /^\|.*\|$/.test(text)) above = true;                      // a table not finished yet
  if (sel.node === 'DIV' && /^(\$\$|\\\[|```.*)$/.test(text)) above = true;         // an equation on several lines
  let from = line;
  // A line of its own goes to the block below, never to one item of a list.
  if (sel.node !== 'LI' || sel.whole) {
    for (let i = line - 1; i >= 0 && (!lines[i].trim() || apOwnLine(lines[i])); i--) if (apOwnLine(lines[i])) from = i;
  }
  const marks = lines.slice(from, line).map(apOwnLine).concat(above ? [] : mdAnimTake(lines[line]).anim)
    .filter(Boolean).join(' ').split(' ').filter(Boolean).map(x => { const [fx, start] = x.split(':'); return { fx, start: start || '' }; });
  return { lines, from, line, above, marks };
}

function apWrite(marks) {
  const { lines, from, line, above } = apPlace(ap.sel);
  const text = marks.map(m => `{${m.fx}${m.start ? ' ' + m.start : ''}}`).join(' ');
  const next = lines.slice(from, line).filter(l => !apOwnLine(l));
  if (above) next.push(...(text ? [text] : []), lines[line]);
  else {
    // A "^block" name stays last, where links look for it.
    const [, body, id] = /^(.*?)(\s\^[A-Za-z0-9][A-Za-z0-9-]*)?\s*$/.exec(mdAnimStrip(lines[line]));
    next.push(text ? body + ' ' + text + (id || '') : mdAnimStrip(lines[line]));
  }
  apPut(lines, from, line, next);
}
// The lines from..to of the chapter become `next`: one edit, one undo step.
function apPut(lines, from, to, next) {
  const old = lines.slice(from, to + 1).join('\n');
  if (next.join('\n') === old) return;
  const at = lines.slice(0, from).reduce((n, l) => n + l.length + 1, 0);
  editor.setRangeText(next.join('\n'), at, at + old.length, 'preserve');
  ap.sel.line += next.length - (to + 1 - from);
  ap.line = ap.sel.line;
  ap.own = true;
  try { updatePreview(); updateStatus(); scheduleAutosave(); } finally { ap.own = false; }
}

/* ── A separator line: the transition of the slide it starts ── */
// Every separator of the chapter, also those a filtered preview leaves out.
function apBreaks() {
  const tpl = document.createElement('template');
  tpl.innerHTML = parseMarkdown(editor.value, { lines: true });
  return [...tpl.content.querySelectorAll('hr.md-break')].map(hr => +hr.dataset.srcLine);
}
function apTransition(fx, all) {
  const lines = editor.value.split('\n'), at = all ? apBreaks() : [ap.sel.line];
  const next = lines.slice();
  at.forEach(i => { next[i] = lines[i].match(/^-+/)[0] + (fx ? ` {${fx}}` : ''); });
  const from = at[0], to = at[at.length - 1];
  apPut(lines, from, to, next.slice(from, to + 1));
}

/* ── The blocks in the preview ── */
const apTargets = () => [...preview.querySelectorAll('.ap-target')];
const apFind = sel => apTargets().find(el => mdSourceLine(el) === sel.line && el.nodeName === sel.node);
// The elements that move together: a list, a table with its chart.
function apEls(sel) {
  const el = apFind(sel);
  if (!el) return [];
  if (sel.whole && sel.node === 'LI') return [el.closest('.md-timeline') || el.parentNode];
  if (!el.matches('table, .md-chart')) return [el];
  return apTargets().filter(x => x.matches('table, .md-chart') && x.dataset.srcLine === el.dataset.srcLine);
}

// After every new preview: the blocks that can be chosen, and the chosen one.
function apRefresh() {
  if (!ap.on) return;
  apStop();
  if (ScuLaCourse.is(editor.value)) { apToggle(false); return; }
  preview.querySelectorAll('[data-src-line]').forEach(el => {
    if (el.matches('ul, ol, .md-notes')) return;   // a list is chosen through its items; notes are not on the slides
    el.classList.add('ap-target');
    el.tabIndex = -1;
  });
  // Another text: its line may be another one now. A redraw alone changes nothing.
  if (!ap.own && ap.sel && (editor.value !== ap.text || !apEls(ap.sel).length)) apClose();
  ap.text = editor.value;
  const all = apTargets(), now = all.find(el => mdSourceLine(el) === ap.line) || all[0];
  if (now) now.tabIndex = 0;
  apPaint();
}
function apCurrent(el) {
  apTargets().forEach(x => { x.tabIndex = x === el ? 0 : -1; });
  ap.line = mdSourceLine(el);
}

function apToggle(on) {
  on = on === undefined ? !ap.on : on;
  if (on === ap.on) return;
  if (on && ScuLaCourse.is(editor.value)) { ScuLaFolder.toast(t('animCourse')); return; }
  const inside = preview.contains(document.activeElement) || apBar.contains(document.activeElement) || apPop.contains(document.activeElement);
  if (!on) { apClose(); apStop(); }
  ap.on = on;
  preview.classList.toggle('ap-pick', on);
  document.body.classList.toggle('ap-on', on);
  window.dispatchEvent(new Event('resize'));     // a phone hides its bars meanwhile: pinNavOnTouch() gives their room back
  apBar.hidden = !on;
  ['anim-btn', 'btn-anim'].forEach(id => document.getElementById(id).setAttribute('aria-pressed', String(on)));
  if (!on) {
    apTargets().forEach(el => { el.classList.remove('ap-target'); el.removeAttribute('tabindex'); });
    const back = ['anim-btn', 'btn-anim'].map(id => document.getElementById(id)).find(b => b.getClientRects().length);
    if (inside && back) back.focus({ preventScroll: true });
    return;
  }
  if (isMobile()) { setView('preview'); closeAllPanels(); } else splitReveal('preview');
  ap.line = -1;
  apRefresh();
  const top = preview.getBoundingClientRect().top;
  const first = apTargets().find(el => el.getBoundingClientRect().bottom > top + 10);
  if (first) { apCurrent(first); first.focus({ preventScroll: true }); }
}

/* ── The window with the effects ── */
function apOpen(el) {
  ap.text = editor.value;
  apCurrent(el);
  ap.sel = { line: ap.line, node: el.nodeName, whole: el.matches('.md-timeline') };
  // An item with nothing of its own, in a list that is animated: that is the list's.
  if (el.nodeName === 'LI' && !apPlace(ap.sel).marks.length && apPlace({ ...ap.sel, whole: true }).marks.length) ap.sel.whole = true;
  apPop.hidden = false;
  preview.classList.add('ap-sheet');
  apPaint();
  const keys = document.getElementById('mobile-keys');       // the phone's key bar stays under the window
  apPop.style.setProperty('--ap-bottom', (keys && !keys.hidden ? keys.offsetHeight : 0) + 'px');
  if (apIsSheet()) {
    const r = el.getBoundingClientRect(), p = preview.getBoundingClientRect(), end = apPop.getBoundingClientRect().top;
    if (r.bottom > end - 12 || r.top < p.top) preview.scrollTop += r.top - p.top - Math.max(12, Math.min(60, end - p.top - r.height - 12));
  } else el.scrollIntoView({ block: 'nearest' });
  apSel(ap.sel.node === 'HR' ? 'fx' : 'in').focus({ preventScroll: true });
}
function apClose(refocus) {
  if (!ap.sel) return;
  const el = apFind(ap.sel);
  ap.sel = null;
  apPop.hidden = true;
  preview.classList.remove('ap-sheet');
  apPaint();
  if (refocus) (el || preview).focus({ preventScroll: true });
}
// A phone held upright: the window covers the bottom of the preview.
const apIsSheet = () => isMobile() && !window.matchMedia('(max-height: 500px) and (orientation: landscape)').matches;

function apPaint() {
  preview.querySelectorAll('.ap-chosen').forEach(el => el.classList.remove('ap-chosen'));
  if (!ap.sel) return;
  const els = apEls(ap.sel), { marks } = apPlace(ap.sel);
  els.forEach(el => el.classList.add('ap-chosen'));
  const scope = document.getElementById('ap-scope');
  scope.hidden = ap.sel.node !== 'LI';
  scope.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!!b.dataset.whole === ap.sel.whole)));
  const hr = ap.sel.node === 'HR';
  apPop.querySelectorAll('.ap-row').forEach(row => { row.hidden = (row.id === 'ap-fx-row') !== hr; });
  if (hr) {
    const fx = marks.length ? marks[0].fx : '', { lines } = apPlace(ap.sel);
    apSel('fx').value = fx;
    document.getElementById('ap-fx-all').disabled = apBreaks().every(i => (MD_BREAK_RE.exec(lines[i])[1] || '') === fx);
  }
  Object.keys(AP_KINDS).forEach(kind => {
    const mark = marks.find(m => AP_KINDS[kind].includes(m.fx));
    apSel(kind).value = mark ? mark.fx : '';
    apSel(kind, true).value = mark ? mark.start : '';
    apSel(kind, true).hidden = !mark;
  });
  document.getElementById('ap-remove').disabled = !marks.length;
  document.getElementById('ap-play').hidden = amReduced();
  document.getElementById('ap-play').disabled = !marks.length;
  apMove();
}
// Under the element, or above it where there is more room.
function apMove() {
  const el = ap.sel && apEls(ap.sel)[0];
  if (!el) return;
  const r = el.getBoundingClientRect(), p = preview.getBoundingClientRect(), h = apPop.offsetHeight, w = apPop.offsetWidth;
  const under = r.bottom + 8, over = r.top - h - 8;
  const top = under + h <= window.innerHeight - 8 ? under : over >= 8 ? over : window.innerHeight - h - 8;
  apPop.style.top = Math.max(8, top) + 'px';
  apPop.style.left = Math.max(8, Math.min(Math.max(r.left, p.left + 8), window.innerWidth - w - 8)) + 'px';
}

// A new choice for one kind; the other kinds of the block stay as they are.
function apChange(kind) {
  const { marks } = apPlace(ap.sel), names = AP_KINDS[kind], fx = apSel(kind).value;
  const at = marks.findIndex(m => names.includes(m.fx));
  const mark = fx && { fx, start: at < 0 ? '' : apSel(kind, true).value };
  const next = marks.filter(m => !names.includes(m.fx));
  if (mark) {
    const order = Object.keys(AP_KINDS), rank = m => order.findIndex(k => AP_KINDS[k].includes(m.fx));
    const after = at < 0 ? next.findIndex(m => rank(m) > rank(mark)) : marks.slice(0, at).filter(m => !names.includes(m.fx)).length;
    next.splice(after < 0 ? next.length : after, 0, mark);
  }
  apWrite(next);
  if (mark) apPlay(kind);
}
function apRemove() {
  const hr = ap.sel.node === 'HR';
  if (hr) apTransition(''); else apWrite([]);
  apSel(hr ? 'fx' : 'in').focus({ preventScroll: true });
}

/* ── Playing it in the preview ── */
function apStop() {
  ap.runs.forEach(run => run.cancel());
  ap.runs = [];
  preview.classList.remove('ap-playing');
}
// All the effects of the chosen block, or only one kind. What leaves comes back.
function apPlay(only) {
  apStop();
  if (!ap.sel || amReduced()) return;
  const { marks } = apPlace(ap.sel), els = apEls(ap.sel), moved = new Set();
  const runs = [];
  let at = 0;
  if (ap.sel.node === 'HR' && marks.length && els.length) {
    // The slide that starts here comes in, as much of it as is in sight.
    const p = preview.getBoundingClientRect(), fx = marks[0].fx === 'push' ? 'fly-left' : marks[0].fx;
    for (let el = els[0].nextElementSibling; el && !el.matches('hr.md-break'); el = el.nextElementSibling) {
      const r = el.getBoundingClientRect();
      if (r.top > p.bottom) break;
      if (r.bottom > p.top && !el.matches('br, .md-notes')) runs.push([el, amMotion({ el, kind: 'in', fx }, true, preview), 0, 'in', false]);
    }
  }
  Object.keys(AP_KINDS).filter(kind => !only || kind === only).forEach(kind => marks.filter(m => AP_KINDS[kind].includes(m.fx)).forEach(m => {
    // A list enters item by item, as on the stage, only quicker.
    const list = kind === 'in' && els.length === 1 && els[0].matches('ul, ol') ? [...els[0].children] : els;
    const step = list === els ? 0 : Math.min(200, 2400 / list.length);
    let end = at;
    list.forEach((el, i) => {
      const motion = amMotion({ el, kind, fx: m.fx }, true, preview);
      runs.push([el, motion, at + i * step, kind, moved.has(els[0])]);
      end = Math.max(end, at + i * step + motion.duration);
    });
    moved.add(els[0]);
    at = end;
  }));
  if (!runs.length) return;
  preview.classList.add('ap-playing');
  ap.runs = runs.map(([el, motion, delay, kind, again]) => el.animate(motion.frames,
    { duration: motion.duration, delay, easing: motion.easing, fill: again ? 'forwards' : 'both', endDelay: kind === 'out' ? 500 : 0 }));
  const mine = ap.runs;
  Promise.all(mine.map(run => run.finished)).then(() => { if (ap.runs === mine) apStop(); }, () => {});
}

/* ── Wiring ── */
Object.keys(AP_KINDS).forEach(kind => {
  const option = (value, key) => { const o = new Option(t(key), value); o.dataset.i = key; return o; };
  apSel(kind).append(option('', 'animNone'), ...AP_KINDS[kind].map(fx => option(fx, 'animFx_' + fx.replace('out-', ''))));
  apSel(kind, true).append(option('', 'animClick'), option('with', 'animWith'), option('after', 'animAfter'));
  [false, true].forEach(start => apSel(kind, start).addEventListener('change', () => { if (ap.sel) apChange(kind); }));
});
apSel('fx').append(...['', ...MD_BREAK_FX].map(fx => { const o = new Option('', fx); o.dataset.i = fx ? 'animFx_' + fx : 'animNone'; o.text = t(o.dataset.i); return o; }));
apSel('fx').addEventListener('change', () => { if (ap.sel) { apTransition(apSel('fx').value); apPlay(); } });
document.getElementById('ap-fx-all').addEventListener('click', () => {
  if (!ap.sel) return;
  apTransition(apSel('fx').value, true);
  apSel('fx').focus({ preventScroll: true });
});
document.getElementById('ap-scope').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && ap.sel) { ap.sel.whole = !!b.dataset.whole; apStop(); apPaint(); }
});

// In the capture phase: while choosing, links, tasks, cards and code are blocks like any other.
['click', 'dblclick'].forEach(type => preview.addEventListener(type, e => {
  if (!ap.on) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const el = e.target.closest('.ap-target');
  if (type === 'click') { if (el) apOpen(el); else apClose(); }
}, true));
preview.addEventListener('scroll', () => {
  if (!ap.sel || ap.frame) return;
  ap.frame = requestAnimationFrame(() => { ap.frame = 0; apMove(); });
});
window.addEventListener('resize', () => { if (ap.sel) apMove(); });

window.addEventListener('keydown', e => {
  if (!ap.on || pr.open || document.querySelector('.image-modal.open')) return;
  const at = document.activeElement, take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  const inPop = apPop.contains(at), inPreview = preview.contains(at);
  if (e.key === 'Escape') {
    if (!inPop && !inPreview && !apBar.contains(at) && at !== document.body && !/^(anim-btn|btn-anim)$/.test(at.id)) return;
    take();
    if (ap.sel) apClose(true); else apToggle(false);
    return;
  }
  if (inPop) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[zy]$/i.test(e.key)) {
      take();
      if (e.shiftKey || /y/i.test(e.key)) redoEdit(); else undoEdit();   // closes the window: its line may have moved
      const el = preview.querySelector('.ap-target[tabindex="0"]');
      if (el) el.focus({ preventScroll: true });
    }
    return;
  }
  if (!inPreview || e.ctrlKey || e.metaKey || e.altKey) return;
  const all = apTargets(), i = all.indexOf(at.closest('.ap-target'));
  const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
  if (to !== undefined) {
    take();
    const el = all[Math.max(0, Math.min(all.length - 1, to))];
    if (!el) return;
    apCurrent(el);
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  } else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) { take(); apOpen(all[i]); }
}, true);
