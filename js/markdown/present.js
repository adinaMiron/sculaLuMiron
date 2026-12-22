/* ▶ Present — the open chapter as slides over the whole screen
   (docs/FEATURES.md § AA, docs/tasks/markdown-present/).

   A slide starts at a line with only "---": parseMarkdown() turns it into a
   top-level <hr class="md-break">, and the rendered chapter is cut there. The
   stage is a snapshot of the whole chapter, preview filters ignored, styled
   by the same rules as #preview. Where element fullscreen does not exist
   (iPhone) the stage just covers the window.

   Two modes: Slides, where whatever does not fit the screen continues on
   another slide (prFit), and Scroll, the chapter as one page. The stage is
   always built from clones of pr.source, so it can be built again for another
   screen size. A place in the chapter is { b, c }: the top-level block and the
   visible character in it (spaces not counted, prInk) — the same in both
   modes and at every size. */
const PR_MODE_KEY = 'scula:md-present';   // 'scroll', or nothing for Slides
const pr = { open: false, scroll: false, source: [], slides: [], at: 0, pos: { b: 0, c: 0 }, size: '', auto: 0,
  timer: 0, late: false, back: null, swipe: null, swiped: false,
  turn: null, refull: false, began: 0,      // the transition being played; full screen lost to the notes window; the clock
  mark: null, seen: new Set(), io: null };   // how far the animations are (js/markdown/anim.js)
const prPics = new Map();                 // picture src → [width, height], or null when it cannot be read
const prStage = document.getElementById('present-stage');
const prDeck = document.getElementById('present-deck');

// The chapter as a list of fragments, one per slide; a slide with nothing on
// it (two breaks in a row, a break at either end) is left out. Each list has
// its transition in .fx and its speaker notes in .notes; the notes of a slide
// left out go to the one before it.
function prSplit(md) {
  const tpl = document.createElement('template');
  tpl.innerHTML = parseMarkdown(md);
  const blank = n => n.nodeName === 'BR' || (n.nodeType === 3 && !n.textContent.trim());
  const slides = [];
  let nodes = [], notes = [], fx = '';
  const cut = () => {
    while (nodes.length && blank(nodes[0])) nodes.shift();
    while (nodes.length && blank(nodes[nodes.length - 1])) nodes.pop();
    if (nodes.length) { slides.push(Object.assign(nodes, { fx, notes })); notes = []; }
    else if (slides.length) { slides[slides.length - 1].notes.push(...notes); notes = []; }
    nodes = [];
  };
  [...tpl.content.childNodes].forEach(n => {
    if (n.nodeName === 'HR' && n.classList.contains('md-break')) { cut(); fx = n.dataset.fx || ''; }
    else if (n.nodeName === 'ASIDE' && n.classList.contains('md-notes')) notes.push(n);
    else nodes.push(n);
  });
  cut();
  return slides;
}

// The untouched blocks of every slide, each numbered, ready to be cloned.
function prSource(slides) {
  let b = 0;
  return slides.map(nodes => Object.assign(nodes.filter(n => n.nodeType === 1 ? !n.matches('.cr-issues') : n.nodeType === 3 && n.textContent.trim()).map(n => {
    let el = n;
    if (n.nodeType === 3) { el = document.createElement('p'); el.append(n); }
    const all = [el, ...el.querySelectorAll('*')];
    // The preview keeps the anchors: an id must stay unique on the page.
    all.forEach(x => { if (/^H[1-6]$/.test(x.nodeName) || /^block-/.test(x.id)) x.removeAttribute('id'); });
    // Shown, not worked with: tasks are ticked in the preview.
    all.forEach(x => { if (x.matches('.task-checkbox')) x.tabIndex = -1; });
    amNumber(el, b);
    el.dataset.prB = b++; el.dataset.prC = 0;
    return el;
  }), { fx: nodes.fx, notes: nodes.notes })).filter(blocks => blocks.length);
}

const prInk = text => text.replace(/\s+/g, '').length;
const prIsHead = el => /^H[1-6]$/.test(el.nodeName);
const prPictures = el => (el.matches('img, .dg-svg') ? [el] : [...el.querySelectorAll('img, .dg-svg')]);

function prClone(el) {
  const copy = el.cloneNode(true);
  prPictures(copy).forEach(img => {
    if (img.nodeName !== 'IMG') return;
    const key = mdFolderImageKey(img.getAttribute('src'));
    if (key && mdFolderImages.has(key)) img.src = mdFolderImages.get(key);
    // A size already known is given at once: the clone loads a moment later,
    // and a slide must not be measured without its picture.
    const size = prPics.get(img.src);
    if (size) { img.width = size[0]; img.height = size[1]; }
    const fig = img.closest('.cr-img');
    if (fig && size === null) fig.classList.add('is-missing');
  });
  return copy;
}

function prSlide(cls) {
  const slide = document.createElement('section');
  slide.className = 'pr-slide' + (cls || '');
  const body = document.createElement('div');
  body.className = 'pr-body';
  slide.append(body);
  prDeck.append(slide);
  const css = getComputedStyle(slide);
  return { slide, body, room: slide.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) };
}

// The largest share of its size, `min` to 1, at which it fits; false if none.
function prLargest(min, set, fits) {
  set(min);
  if (!fits()) return false;
  let lo = min, hi = 1;
  for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; set(mid); if (fits()) lo = mid; else hi = mid; }
  set(lo);
  return true;
}
function prShrinkPictures(els, min, fits) {
  const pics = els.flatMap(prPictures).map(el => ({ el, w: el.getBoundingClientRect().width, was: el.style.cssText })).filter(p => p.w > 1);
  if (!pics.length) return false;
  if (prLargest(min, r => pics.forEach(p => { p.el.style.width = p.w * r + 'px'; p.el.style.height = 'auto'; }), fits)) return true;
  pics.forEach(p => { p.el.style.cssText = p.was; });
  return false;
}
function prZoom(el, min, fits) {
  const was = el.style.zoom, base = parseFloat(was) || 1;
  if (prLargest(min, z => { el.style.zoom = z * base; }, fits)) return true;
  el.style.zoom = was;
  return false;
}
// A table or an equation wider than the screen is drawn smaller.
function prWide(el, body) {
  if (!el.matches('table, .cr-table, .md-math')) return;
  el.style.zoom = '';
  const fits = () => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().width <= body.clientWidth + 1;
  if (fits() || prZoom(el, 0.5, fits)) return;
  el.classList.add('pr-tight');             // still too wide: words break as well
  if (!fits()) prZoom(el, 0.5, fits);
}

/* ── Splitting one block at the bottom of the screen ──
   prCut(el, limit, fresh) leaves in `el` what is above `limit` (a y on the
   screen) and returns { tail, at, rep }: the rest as a block like it, the
   number of visible characters left behind, and the length of a repeated table
   header. null: the block stays whole. `fresh`: it already has a slide of its
   own, so even one item or paragraph taller than the screen is cut. */
function prCut(el, limit, fresh) {
  const css = getComputedStyle(el);
  limit -= parseFloat(css.paddingBottom) + parseFloat(css.borderBottomWidth);
  if (el.nodeName === 'PRE') return prCutText(el, limit, /\n/g) || (fresh ? prCutText(el, limit, /\s+/g) : null);
  if (el.nodeName === 'TABLE') return prCutKids(el, [...el.querySelectorAll('tbody > tr')], limit, fresh);
  if (el.matches('ul, ol, .md-timeline, .cr-table')) return prCutKids(el, [...el.children], limit, fresh);
  if (fresh && el.matches('p, li, h1, h2, h3, h4, h5, h6, blockquote, .cr-note, .cr-surse, .cr-quote')) return prCutText(el, limit, /\s+/g);
  return null;
}

function prCutKids(el, kids, limit, fresh) {
  if (!kids.length) return null;
  let i = kids.findIndex(k => k.getBoundingClientRect().bottom > limit);
  if (i < 0) i = kids.length - 1;
  const list = el.matches('ul, ol'), table = el.nodeName === 'TABLE';
  const before = node => { const r = document.createRange(); r.setStart(el, 0); r.setEndBefore(node); return prInk(r.toString()); };
  let inner = null, at = before(kids[i]);
  if (!list && !table) inner = prCut(kids[i], limit, fresh && i === 0);
  else if (list && i === 0 && fresh) inner = prCutText(kids[0], limit, /\s+/g);
  if (inner) at += inner.at;
  else if (i === 0) {
    if (!fresh || kids.length < 2 || !(list || table)) return null;
    i = 1;                                  // an item taller than the screen, alone
    at = before(kids[1]);
  }
  const tail = el.cloneNode(false);
  if (!list) tail.removeAttribute('data-anim');     // it has already entered; a list goes on by items
  const rest = inner ? [inner.tail, ...kids.slice(i + 1)] : kids.slice(i);
  let rep = inner ? inner.rep : 0;
  if (table) {
    const head = el.querySelector('thead'), body = kids[i].parentNode.cloneNode(false);
    if (head) { tail.append(head.cloneNode(true)); rep = prInk(head.textContent); }
    body.append(...rest);
    tail.append(body);
  } else tail.append(...rest);
  if (el.nodeName === 'OL') {
    tail.start = el.start + i;
    if (el.matches('.tl-list')) tail.style.counterReset = 'tl-n ' + (tail.start - 1);
  }
  if (list && inner) inner.tail.classList.add('pr-rest');   // the same item, not a new one
  return { tail, at, rep };
}

// The text nodes of a block, and where each one starts in its text.
function prTexts(el) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let text = '';
  while (walk.nextNode()) { nodes.push({ n: walk.currentNode, from: text.length }); text += walk.currentNode.data; }
  return { nodes, text };
}
function prCharAt(nodes, at) {
  let lo = 0, hi = nodes.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (nodes[mid].from <= at) lo = mid; else hi = mid - 1; }
  return { n: nodes[lo].n, o: at - nodes[lo].from };
}
function prCharRect(nodes, at) {
  const { n, o } = prCharAt(nodes, at);
  const r = document.createRange();
  r.setStart(n, o); r.setEnd(n, Math.min(o + 1, n.data.length));
  return r.getBoundingClientRect();
}
function prCutText(el, limit, gap) {
  const { nodes, text } = prTexts(el);
  // Where the text may be cut, each with the last visible character before it.
  const cuts = [];
  for (const m of text.matchAll(gap)) {
    const at = m.index + m[0].length;
    if (at >= text.length || !text.slice(at).trim()) break;
    let last = m.index - 1;
    while (last >= 0 && !text[last].trim()) last--;
    if (last < 0) continue;
    if (prCharAt(nodes, at).n.parentElement.closest('math, svg, button, .md-causal')) continue;
    cuts.push({ at, last });
  }
  limit -= parseFloat(getComputedStyle(el).fontSize) * 0.3;   // the rest of the line under the letters
  let lo = -1, hi = cuts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (prCharRect(nodes, cuts[mid].last).bottom <= limit) lo = mid; else hi = mid - 1; }
  if (lo < 0) return null;
  const { n, o } = prCharAt(nodes, cuts[lo].at);
  const range = document.createRange();
  range.setStart(n, o); range.setEnd(el, el.childNodes.length);
  const tail = el.cloneNode(false);
  tail.removeAttribute('data-anim');
  tail.append(range.extractContents());
  return { tail, at: prInk(text.slice(0, cuts[lo].at)), rep: 0 };
}

/* ── One written slide, laid out on as many as the screen needs ── */
function prFit(blocks) {
  const queue = blocks.map(prClone);
  const heads = [];                         // the headings the text is under
  let cur = prSlide();
  const fits = () => cur.body.getBoundingClientRect().height <= cur.room + 0.5;
  // Pictures give way first, when that is enough to keep the slide in one.
  if (queue.length < 40 && queue.some(el => prPictures(el).length)) {
    cur.body.append(...queue);
    queue.forEach(el => prWide(el, cur.body));
    if (fits() || prShrinkPictures(queue, 0.45, fits)) { cur.slide.hidden = true; return; }
    cur.body.replaceChildren();
  }
  const next = () => {
    const kids = [...cur.body.children];
    for (const el of kids.reverse()) { if (el.nodeName !== 'BR') break; el.remove(); }
    [...cur.body.children].forEach(el => {
      if (!prIsHead(el) || el.matches('.pr-again')) return;
      while (heads.length && heads[heads.length - 1].nodeName >= el.nodeName) heads.pop();
      heads.push(el);
    });
    cur.slide.hidden = true;
    while (queue.length && queue[0].nodeName === 'BR') queue.shift();
    if (!queue.length) return;
    cur = prSlide();
    // The heading the rest is under comes along.
    const over = prIsHead(queue[0]) ? heads.filter(h => h.nodeName < queue[0].nodeName) : heads;
    if (!over.length) return;
    const again = over[over.length - 1].cloneNode(true);
    again.classList.add('pr-again');
    again.removeAttribute('data-anim');
    cur.body.append(again);
    if (again.getBoundingClientRect().height > cur.room * 0.3) again.remove();
  };
  while (queue.length) {
    const el = queue.shift();
    cur.body.append(el);
    prWide(el, cur.body);
    if (fits()) continue;
    if (el.nodeName === 'BR') { el.remove(); continue; }
    const before = [...cur.body.children].slice(0, -1);
    const fresh = before.every(x => prIsHead(x) || x.nodeName === 'BR');
    const top = cur.body.getBoundingClientRect().top;
    const left = top + cur.room - el.getBoundingClientRect().top;
    if (el.matches('p, figure') && (fresh || left > cur.room * 0.45) && prShrinkPictures([el], 0.02, fits)) continue;
    const cut = prCut(el, top + cur.room, fresh);
    if (cut) {
      cut.tail.dataset.prC = +el.dataset.prC + cut.at - (+el.dataset.prRep || 0);
      cut.tail.dataset.prRep = cut.rep;
      if (!fits()) prShrinkPictures([el], 0.02, fits) || prZoom(el, 0.5, fits);
      queue.unshift(cut.tail);
      next();
    } else if (fresh) {
      // One thing larger than the screen: smaller, and if that is not enough
      // the slide scrolls.
      prShrinkPictures([el], 0.02, fits) || prZoom(el, 0.5, fits);
    } else {
      el.remove();
      queue.unshift(el);
      // A heading does not stay behind without its text.
      for (const h of before.reverse()) {
        if (!prIsHead(h) && h.nodeName !== 'BR') break;
        h.remove(); queue.unshift(h);
      }
      next();
    }
  }
  cur.slide.hidden = true;
}

// The whole chapter as one page; a "---" is the rule it is in the preview.
function prPage() {
  const { slide, body, room } = prSlide(' pr-scroll');
  pr.source.forEach((blocks, n) => {
    if (n) { const hr = document.createElement('hr'); hr.className = 'md-break'; body.append(hr); }
    body.append(...blocks.map(prClone));
  });
  [...body.children].forEach(el => {
    prWide(el, body);
    prPictures(el).forEach(p => { if (p.getBoundingClientRect().height > room) prShrinkPictures([p], 0.05, () => p.getBoundingClientRect().height <= room); });
  });
}

// Build the stage for the current mode and screen, at the place it was.
function prBuild() {
  const mark = pr.mark || (pr.scroll ? { ord: 0 } : prMark());
  pr.mark = null;
  prTurnEnd();
  if (pr.io) pr.io.disconnect();
  pr.io = null;
  pn.key = null;
  const typed = [...prDeck.querySelectorAll('.cd-input')].map(inp => inp.value);
  clearTimeout(pr.timer);
  pr.late = false;
  prDeck.replaceChildren();
  pr.size = prDeck.clientWidth + 'x' + prDeck.clientHeight;
  if (pr.scroll) prPage();
  else pr.source.forEach((blocks, n) => {
    const from = prDeck.children.length;
    prFit(blocks);
    // What continues on another slide comes in plainly.
    [...prDeck.children].slice(from).forEach((s, i) => { s.src = n; s.fx = i ? '' : blocks.fx; });
  });
  pr.slides = [...prDeck.children];
  // What was typed in a card stays.
  const inputs = [...prDeck.querySelectorAll('.cd-input')];
  if (typed.length === inputs.length && typed.some((v, i) => v !== inputs[i].value)) {
    inputs.forEach((inp, i) => { inp.value = typed[i]; });
    new Set(inputs.map(inp => inp.closest('[data-cd-key]'))).forEach(root => { if (root) cdRecalc(root); });
  }
  const btn = document.getElementById('present-mode');
  btn.dataset.i = pr.scroll ? 'presentSlides' : 'presentScroll';
  btn.textContent = t(btn.dataset.i);
  prShow(pr.pos, mark);
}
// Another screen size, a picture that arrived: again, a moment after the last
// one — but not under someone typing in a card (a phone's keyboard resizes).
function prRefit() {
  clearTimeout(pr.timer);
  pr.timer = setTimeout(() => {
    if (!pr.open) return;
    pr.late = !!document.activeElement.closest('#present-deck .cd-input');
    if (!pr.late) prBuild();
  }, 100);
}

/* ── The place in the chapter ── */
const prOwn = root => [...root.querySelectorAll('.pr-body > [data-pr-b]:not(.pr-again)')];
// How far the animations of this slide are: the number of the last one played.
function prMark() {
  const slide = pr.slides[pr.at], { steps, done, runs } = slide.am;
  const played = steps.slice(0, done + 1).flat(), next = steps.flat()[0];
  if (played.length) return { ord: played[played.length - 1].ord, run: runs.size > 0 || !!(pr.turn && pr.turn.then), on: true };
  return { ord: next ? next.ord - 1 : pr.pos.b * AM_BLOCK + (pr.pos.c ? AM_BLOCK - 1 : 0) };
}
function prShow(pos, mark) {
  if (!pr.scroll) {
    let at = 0;
    pr.slides.forEach((s, i) => {
      const el = prOwn(s)[0];
      if (el && (+el.dataset.prB < pos.b || (+el.dataset.prB === pos.b && +el.dataset.prC <= pos.c))) at = i;
    });
    if (mark.start) { prEnter(at, false); return; }
    // The same animations as before, wherever the new split has put them.
    const slides = pr.slides;
    while (mark.on && slides[at + 1] && (amActs(slides[at + 1])[0] || { ord: Infinity }).ord <= mark.ord) at++;
    amSet(slides[at], 0);
    const steps = slides[at].am.steps;
    amSet(slides[at], Math.max(0, steps.findLastIndex(s => s.some(a => a.ord <= mark.ord))));
    prPaint(at);
    if (mark.run) amPlay(slides[at]);
    return;
  }
  const slide = pr.slides[0], el = prOwn(slide)[pos.b];
  let top = slide.scrollHeight;
  if (el) {
    const { nodes, text } = prTexts(el);
    const ink = pos.c ? [...text.matchAll(/\S/g)][pos.c] : null;
    const rect = ink ? prCharRect(nodes, ink.index) : el.getBoundingClientRect();
    top = slide.scrollTop + rect.top - slide.getBoundingClientRect().top - parseFloat(getComputedStyle(slide).paddingTop);
  }
  if (pos.b === 0 && !pos.c) top = 0;
  slide.scrollTop = top;
  pr.auto = slide.scrollTop;                // this scroll is not the reader's
  prPaint(0);
  pr.io = amScroll(slide, pr.seen, mark.ord === Infinity);
}
// The place at the top of the page in Scroll; its end counts as the last text.
function prReadPlace() {
  const slide = pr.slides[0], els = prOwn(slide);
  if (slide.scrollTop > 0 && slide.scrollTop + slide.clientHeight >= slide.scrollHeight - 2) return { b: Infinity, c: 0 };
  const line = slide.getBoundingClientRect().top + 8;
  let lo = 0, hi = els.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (els[mid].getBoundingClientRect().bottom > line) hi = mid; else lo = mid + 1; }
  if (els[lo].getBoundingClientRect().top >= line) return { b: lo, c: 0 };
  const { nodes, text } = prTexts(els[lo]);
  const ink = [...text.matchAll(/\S/g)];
  let from = 0, to = ink.length - 1;
  while (from < to) { const mid = (from + to) >> 1; if (prCharRect(nodes, ink[mid].index).bottom > line) to = mid; else from = mid + 1; }
  return { b: lo, c: from };
}

function prPaint(i) {
  pr.at = i;
  const slide = pr.slides[i], am = !pr.scroll && slide.am;
  pr.slides.forEach((s, n) => { s.hidden = n !== i; });
  const max = slide.scrollHeight - slide.clientHeight;
  document.getElementById('present-count').textContent = pr.scroll
    ? Math.round(max > 1 ? Math.min(1, slide.scrollTop / max) * 100 : 100) + '%'
    : (i + 1) + ' / ' + pr.slides.length;
  document.getElementById('present-prev').setAttribute('aria-disabled', pr.scroll ? slide.scrollTop < 1 : i === 0 && !(am && am.done));
  document.getElementById('present-next').setAttribute('aria-disabled', pr.scroll ? slide.scrollTop > max - 2 : i === pr.slides.length - 1 && !(am && am.done < am.steps.length - 1));
  pnUpdate();
}

/* ── Transitions: "--- {push}" ──
   [the slide before, the slide after], as they move going forward; Back plays
   the same in reverse. Both are on the screen meanwhile (.pr-turning). */
const PR_FX = {
  push: [[{ transform: 'none' }, { transform: 'translateX(-100%)' }], [{ transform: 'translateX(100%)' }, { transform: 'none' }]],
  fade: [[{ opacity: 1 }, { opacity: 0 }], [{ opacity: 0 }, { opacity: 1 }]],
  wipe: [[{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }]],
  zoom: [[{ opacity: 1 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }]]
};
function prTurn(old, now, fx, back, then) {
  const pair = back ? [now, old] : [old, now];
  old.hidden = false;
  prDeck.classList.add('pr-turning');
  const runs = pair.map((s, i) => s.animate(PR_FX[fx][i], { duration: 600, easing: 'ease-in-out', fill: 'both', direction: back ? 'reverse' : 'normal' }));
  const turn = pr.turn = { runs, old, then };
  Promise.all(runs.map(r => r.finished)).then(() => {
    if (pr.turn !== turn) return;
    prTurnEnd();
    if (then) then();
  }, () => {});
}
// At once in its final state: finished, or interrupted by the next step.
function prTurnEnd() {
  const turn = pr.turn;
  if (!turn) return;
  pr.turn = null;
  turn.runs.forEach(r => r.cancel());
  turn.old.hidden = true;
  prDeck.classList.remove('pr-turning');
}
// Open a slide at its start, or `complete`, as going back finds it.
function prEnter(i, complete, fx) {
  prTurnEnd();
  const old = pr.slides[pr.at], now = pr.slides[i], top = old ? old.scrollTop : 0, back = i < pr.at;   // none: just opened, on a shorter chapter
  amSettle(old);
  amSet(now, complete ? Infinity : 0);
  prPaint(i);
  const then = complete ? null : () => amPlay(now);
  if (fx && old && old !== now && !amReduced()) { prTurn(old, now, fx, back, then); old.scrollTop = top; }
  else if (then) then();
}
function prGo(i, complete) {
  i = Math.max(0, Math.min(pr.slides.length - 1, i));
  const el = prOwn(pr.slides[i])[0];
  pr.pos = { b: +el.dataset.prB, c: +el.dataset.prC };
  pr.slides[i].scrollTop = 0;
  // Between neighbours only; the transition is that of the later one.
  prEnter(i, complete, Math.abs(i - pr.at) === 1 ? pr.slides[Math.max(i, pr.at)].fx : '');
  if (prDeck.contains(document.activeElement)) prStage.focus({ preventScroll: true });   // it was on the slide just left
}
// One animation or slide on or back; in Scroll, most of a screen.
function prStep(dir) {
  if (pr.scroll) { pr.slides[0].scrollTop += dir * pr.slides[0].clientHeight * 0.85; return; }
  const slide = pr.slides[pr.at], done = slide.am.done + dir;
  if (done >= 0 && done < slide.am.steps.length) {
    prTurnEnd();
    amSettle(slide);
    amSet(slide, done);
    prPaint(pr.at);
    if (dir > 0) amPlay(slide);
  } else if (pr.slides[pr.at + dir]) prGo(pr.at + dir, dir < 0);
}
function prToggleMode() {
  pr.scroll = !pr.scroll;
  pr.mark = { ord: Infinity };              // what was on the screen stays there
  pr.seen.clear();
  try { if (pr.scroll) localStorage.setItem(PR_MODE_KEY, 'scroll'); else localStorage.removeItem(PR_MODE_KEY); } catch (e) {}
  if (prDeck.contains(document.activeElement)) prStage.focus({ preventScroll: true });
  prBuild();
}

prDeck.addEventListener('scroll', e => {
  if (!pr.open || !pr.scroll || e.target !== pr.slides[0]) return;
  if (pr.size !== prDeck.clientWidth + 'x' + prDeck.clientHeight) return;   // the screen turned; prRefit() follows
  if (Math.abs(e.target.scrollTop - pr.auto) > 1.5) { pr.pos = prReadPlace(); pr.auto = -9; }
  prPaint(0);
}, true);
new ResizeObserver(() => {
  if (pr.open && pr.size !== prDeck.clientWidth + 'x' + prDeck.clientHeight) prRefit();
}).observe(prDeck);
// load and error do not bubble. Only a picture of unknown size changes the slides.
['load', 'error'].forEach(type => prDeck.addEventListener(type, e => {
  const img = e.target;
  if (img.nodeName !== 'IMG') return;
  const size = type === 'load' ? [img.naturalWidth, img.naturalHeight] : null, was = prPics.get(img.src);
  if (was !== undefined && String(was) === String(size)) return;
  prPics.set(img.src, size);
  prRefit();
}, true));
prDeck.addEventListener('focusout', () => { if (pr.late) prRefit(); });
// After a click on a button the keys belong to the slides again.
document.getElementById('present-bar').addEventListener('click', e => {
  if (pr.open && e.detail && !e.target.closest('#present-notes')) prStage.focus({ preventScroll: true });
});

function prFullscreenEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
function prExitFullscreen() {
  if (prFullscreenEl() !== prStage) return;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  try { const p = exit.call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}

function prFull() {
  pr.refull = false;
  const enter = prStage.requestFullscreen || prStage.webkitRequestFullscreen;
  if (!enter) return;
  try {
    const p = enter.call(prStage);
    // Closed while the browser was still switching: do not stay fullscreen.
    if (p && p.then) p.then(() => { if (!pr.open) prExitFullscreen(); }, () => {});
  } catch (e) {}
}

function openPresent() {
  if (pr.open) return;
  pr.source = prSource(prSplit(editor.value));
  if (!pr.source.length) { ScuLaFolder.toast(t('presentEmpty')); return; }
  pr.back = { focus: document.activeElement, editor: editor.scrollTop, preview: preview.scrollTop };
  pr.open = true;
  prStage.hidden = false;
  pr.pos = { b: 0, c: 0 };
  pr.mark = { start: true };
  pr.began = Date.now();
  pr.seen.clear();
  prPics.clear();                           // a picture that was missing may be there now
  try { pr.scroll = localStorage.getItem(PR_MODE_KEY) === 'scroll'; } catch (e) {}
  prBuild();
  if (document.fonts && document.fonts.status === 'loading') document.fonts.ready.then(() => { if (pr.open) prRefit(); });
  prStage.focus({ preventScroll: true });
  prFull();
}

function closePresent() {
  if (!pr.open) return;
  pr.open = false;
  pr.refull = false;
  pnClose();
  prTurnEnd();
  prExitFullscreen();
  prStage.hidden = true;
  if (pr.io) pr.io.disconnect();
  pr.io = null;
  prDeck.replaceChildren();
  pr.slides = [];
  pr.source = [];
  clearTimeout(pr.timer);
  prRestore();
  if (!prFullscreenEl()) pr.back = null;
}

// The place in the editor, as it was. While the stage is still fullscreen the
// browser refuses the focus to anything behind it, so closePresent() runs this
// at once and fullscreenchange runs it again.
function prRestore() {
  const back = pr.back;
  if (!back) return;
  if (back.focus && back.focus.isConnected && back.focus !== document.body) back.focus.focus({ preventScroll: true });
  editor.scrollTop = back.editor;
  preview.scrollTop = back.preview;
}

// Escape in fullscreen belongs to the browser: only this event reports it.
['fullscreenchange', 'webkitfullscreenchange'].forEach(type => document.addEventListener(type, () => {
  if (prFullscreenEl()) return;
  // Browsers leave full screen when the notes window opens: the slides stay,
  // and the next click or key on them brings it back.
  if (pr.open && pnJustOpened()) pr.refull = true;
  else if (pr.open) closePresent();
  else { prRestore(); pr.back = null; }
}));

// On window and in the capture phase, so no editor shortcut acts on the
// chapter behind the stage.
window.addEventListener('keydown', e => {
  if (!pr.open) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closePresent(); return; }
  if (pr.refull && !/^(Control|Alt|Shift|Meta|Tab)$/.test(e.key)) prFull();
  if (e.key === 'Tab') {
    e.stopImmediatePropagation();
    const stops = [...prStage.querySelectorAll('a[href], [tabindex="0"], button, input:not(.task-checkbox), select, textarea')]
      .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    const i = stops.indexOf(document.activeElement);
    e.preventDefault();
    if (stops.length) stops[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + stops.length) % stops.length].focus();
    return;
  }
  // A card's field keeps its own keys; the listener below holds them here.
  if (e.target.closest && e.target.closest('#present-stage :is(input:not(.task-checkbox), select, textarea)')) return;
  e.stopImmediatePropagation();
  if (e.ctrlKey || e.metaKey || e.altKey) {
    if (e.key.toLowerCase() === 's') e.preventDefault();   // not the browser's "save page"
    return;
  }
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('#present-stage :is(button, a[href])')) return;
  prKey(e);
}, true);
// The keys that move the presentation, here or in the notes window.
function prKey(e) {
  const slide = pr.slides[pr.at];
  const room = slide.scrollHeight - slide.clientHeight - slide.scrollTop;
  switch (e.key) {
    case 'ArrowRight': case 'PageDown': case 'Enter': prStep(1); break;
    case 'ArrowLeft': case 'PageUp': case 'Backspace': prStep(-1); break;
    case ' ': prStep(e.shiftKey ? -1 : 1); break;
    // A slide taller than the screen is read to its end first.
    case 'ArrowDown': if (pr.scroll || room > 1) slide.scrollTop += slide.clientHeight * (pr.scroll ? 0.15 : 0.4); else prStep(1); break;
    case 'ArrowUp': if (pr.scroll || slide.scrollTop > 1) slide.scrollTop -= slide.clientHeight * (pr.scroll ? 0.15 : 0.4); else prStep(-1); break;
    case 'Home': if (pr.scroll) slide.scrollTop = 0; else prGo(0); break;
    case 'End': if (pr.scroll) slide.scrollTop = slide.scrollHeight; else prGo(pr.slides.length - 1); break;
    case 's': case 'S': if (!e.repeat) prToggleMode(); break;
    case 'n': case 'N': if (!e.repeat) pnOpen(); break;
    default: return;
  }
  e.preventDefault();
}
prStage.addEventListener('keydown', e => e.stopPropagation());
prStage.addEventListener('click', e => { if (pr.refull && !e.target.closest('#present-notes, #present-close')) prFull(); }, true);

prDeck.addEventListener('click', e => {
  if (e.target.closest('.task-checkbox')) e.preventDefault();
  else if (e.target.closest('a')) {
    // Web links open in their tab; note links and tags have no page to go to.
    if (!e.target.closest('a[href]')) e.preventDefault();
    return;
  } else if (e.target.closest('button, input, select, textarea, label')) return;
  if (pr.swiped) { pr.swiped = false; return; }
  if (pr.scroll) return;                          // a page is scrolled, not clicked through
  const sel = window.getSelection();
  if (sel && !sel.isCollapsed) return;            // the end of a text selection
  prStep(1);
});
prDeck.addEventListener('pointerdown', e => {
  pr.swiped = false;
  pr.swipe = !pr.scroll && e.pointerType !== 'mouse' && e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
});
prDeck.addEventListener('pointerup', e => {
  const from = pr.swipe;
  pr.swipe = null;
  if (!from || !e.isPrimary) return;
  const dx = e.clientX - from.x, dy = e.clientY - from.y;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  pr.swiped = true;
  prStep(dx < 0 ? 1 : -1);
});
prDeck.addEventListener('pointercancel', () => { pr.swipe = null; });
