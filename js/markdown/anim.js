/* Animations for ▶ Present (docs/FEATURES.md § AA, docs/tasks/markdown-present/).

   A marker is written in the chapter: "Text {fade}" animates that line,
   "{fade}" alone on the line above animates a whole table, picture, diagram
   or list. Only the names below count, and only at the end of a line; any
   other {text} stays text. The rendered element carries them in data-anim
   ("fade out-zoom:after"). This file comes before markdown.js, which asks it
   about every line; the second half plays them on the stage of present.js. */
const AM_IN = ['appear', 'fade', 'fly-left', 'fly-right', 'fly-up', 'fly-down', 'float', 'wipe', 'zoom', 'bounce'];
const AM_EM = ['pulse', 'spin'];
const AM_OUT = ['out-fade', 'out-fly-left', 'out-fly-right', 'out-fly-up', 'out-fly-down', 'out-zoom'];
const AM_MARK = '\\{(?:' + [...AM_IN, ...AM_EM, ...AM_OUT].join('|') + ')(?:[ \\t]+(?:with|after))?\\}';
// The markers that end a line; a "^block" name may follow them.
const AM_LINE_RE = new RegExp('(?:^|[ \\t])(' + AM_MARK + '(?:[ \\t]*' + AM_MARK + ')*)([ \\t]+\\^[A-Za-z0-9][A-Za-z0-9-]*)?[ \\t\\r]*$');
const AM_EMPTY_RE = /^\s*(?:(?:[-*+]|\d+\.)(?:\s+\[[ xX]\])?|#{1,6}|>)$/;   // "- {fade}": nothing there to animate yet

// A line without its markers, and the markers as data-anim wants them.
function mdAnimTake(line) {
  const m = line.includes('}') ? AM_LINE_RE.exec(line) : null;
  if (!m) return { text: line, anim: '' };
  const text = line.slice(0, m.index).trimEnd() + (m[2] || '');
  if (AM_EMPTY_RE.test(text)) return { text: line, anim: '' };
  return { text, anim: m[1].match(/[a-z-]+(?:[ \t]+[a-z]+)?/g).map(x => x.replace(/[ \t]+/, ':')).join(' ') };
}
const mdAnimStrip = line => mdAnimTake(line).text;

// A chapter's lines without markers, code left as it is. Every character
// before a marker keeps its place, and so does a "^block" name after it.
function mdAnimLines(text) {
  let code = false;
  return String(text || '').split('\n').map(line => {
    if (/^\s*(?:```|~~~)/.test(line)) { code = !code; return line; }
    if (code) return line;
    if (MD_BREAK_RE.test(line)) return line.replace(/\s*\{.*/, '');
    const cut = mdAnimStrip(line);
    const id = cut !== line && /\s\^[A-Za-z0-9-]+\s*$/.exec(line);
    return id ? line.slice(0, cut.length - id[0].trimEnd().length).padEnd(id.index) + id[0] : cut;
  });
}

// The first tag of a piece of HTML, carrying the animation.
function mdAnimate(html, anim) {
  return !anim ? html : html.replace(/^(\s*<[a-z][a-z0-9]*)(?: data-anim="([^"]*)")?/i,
    (m, tag, has) => `${tag} data-anim="${anim}${has ? ' ' + has : ''}"`);
}
// parseMarkdownBlocks() leaves { anim } where a marker had its own line: it
// goes to the block that follows, blank lines between them included.
function mdAnimPlace(out) {
  const done = [];
  let anim = '';
  out.forEach((html, i) => {
    if (typeof html === 'object') { anim += (anim && ' ') + html.anim; return; }
    if (!anim) { done.push(html); return; }
    if (html === '<br>') return;
    if (!MD_BREAK_OUT.test(html) && !/^<(?:\/|aside\b)/.test(html)) {
      html = mdAnimate(html, anim);
      // The chart drawn from a table comes with it.
      if (/^<figure [^>]*class="md-chart"/.test(html) && /^<table\b/.test(out[i + 1])) {
        done.push(html);
        anim = anim.replace(/(^| )([a-z-]+)(?::[a-z]+)?/g, '$1$2:with');
        return;
      }
    }
    done.push(html);
    anim = '';
  });
  return done;
}

/* ── On the stage ──
   A slide's animations are its steps: step 0 plays when the slide opens (an
   animation "with" or "after" nothing), each other one at a click. A list
   animated as a whole enters item by item. What a step leaves hidden has the
   class pr-off, set at once; the movement is drawn over that and, when it
   ends or is interrupted, simply removed. */
const amReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const AM_ORDER = { in: 0, em: 1, out: 2 };
const AM_BLOCK = 1e7;      // room for the animations of one block in their numbers

// Number what can be animated in top-level block `b`, so that a place in the
// order survives a new split into slides.
function amNumber(el, b) {
  const all = [el, ...el.querySelectorAll('*')].filter(x => x.matches('[data-anim], [data-anim] > li'));
  all.forEach((x, i) => { x.dataset.prA = b * AM_BLOCK + (i + 1) * 100; });
}
function amRead(el) {
  return (el.dataset.anim || '').split(' ').filter(Boolean).map(x => {
    const [fx, start] = x.split(':');
    return { el, fx, start: start || 'click', kind: AM_OUT.includes(fx) ? 'out' : AM_EM.includes(fx) ? 'em' : 'in' };
  }).sort((a, b) => AM_ORDER[a.kind] - AM_ORDER[b.kind]);
}
// Every animation of a slide, in order.
function amActs(slide) {
  const acts = [];
  const add = (list, base) => list.forEach((a, k) => acts.push({ ...a, ord: base + k }));
  slide.querySelectorAll('[data-anim]').forEach(el => {
    if (el.parentNode.matches('ul[data-anim], ol[data-anim]')) return;   // comes with its list
    if (!el.matches('ul, ol')) { add(amRead(el), +el.dataset.prA); return; }
    const all = amRead(el), enter = all.filter(a => a.kind === 'in'), items = [...el.children];
    items.forEach(li => {
      const own = amRead(li);
      const late = li.matches('.pr-rest') || own.some(a => a.kind === 'in');
      add(late ? own : [...enter.map(a => ({ ...a, el: li })), ...own], +li.dataset.prA);
    });
    add(all.filter(a => a.kind !== 'in'), +items[items.length - 1].dataset.prA + 50);
  });
  return acts;
}
function amPlan(slide) {
  const steps = [[]];
  amActs(slide).forEach(a => { if (a.start === 'click') steps.push([a]); else steps[steps.length - 1].push(a); });
  // Without movement, a click for emphasis alone would do nothing.
  return amReduced() ? steps.filter((s, i) => !i || s.some(a => a.kind !== 'em')) : steps;
}

// The slide as it is once its first `done` clicks have played.
function amSet(slide, done) {
  const am = slide.am || (slide.am = { steps: amPlan(slide), done: 0, runs: new Set() });
  am.done = Math.min(done, am.steps.length - 1);
  const off = new Map();
  am.steps.forEach((step, i) => step.forEach(a => {
    if (a.kind === 'em') return;
    if (!off.has(a.el)) off.set(a.el, a.kind === 'in');
    if (i <= am.done) off.set(a.el, a.kind === 'out');
  }));
  off.forEach((hide, el) => el.classList.toggle('pr-off', hide));
}
function amSettle(slide) {
  if (!slide || !slide.am) return;
  slide.am.runs.forEach(run => run.cancel());
  slide.am.runs.clear();
  slide.classList.remove('pr-playing');
}

// The movement itself. The names say where things move: "fly-left" goes left.
// `box` is what they enter and leave: the stage, or the preview (animpick.js).
function amMotion(a, near, box) {
  const el = a.el, r = el.getBoundingClientRect(), d = (box || prDeck).getBoundingClientRect(), zoom = el.currentCSSZoom || 1;
  const out = a.kind === 'out', fx = a.fx.replace('out-', '');
  const text = document.createRange();
  text.selectNodeContents(el);
  const c = text.getBoundingClientRect();     // turn and grow about the text, not the width of the screen
  const transformOrigin = c.width && r.width ? ((c.left + c.width / 2 - r.left) / r.width * 100) + '% 50%' : '50% 50%';
  const px = n => Math.max(0, n) / zoom, tall = n => Math.min(px(n), near ? 120 : Infinity);
  const enter = (from, to, duration, easing) => ({ frames: [{ visibility: 'hidden', ...from }, { visibility: 'visible', ...to }], duration, easing: easing || 'cubic-bezier(.2,.7,.3,1)' });
  const leave = to => ({ frames: [{ visibility: 'visible', opacity: 1, transform: 'none', transformOrigin }, { visibility: 'hidden', transformOrigin, ...to }], duration: 450, easing: 'ease-in' });
  const seen = { opacity: 1, transform: 'none', transformOrigin };
  const fly = {
    'fly-left': () => out ? `translateX(${-px(r.right - d.left)}px)` : `translateX(${px(d.right - r.left)}px)`,
    'fly-right': () => out ? `translateX(${px(d.right - r.left)}px)` : `translateX(${-px(r.right - d.left)}px)`,
    'fly-up': () => out ? `translateY(${-px(r.bottom - d.top)}px)` : `translateY(${tall(d.bottom - r.top)}px)`,
    'fly-down': () => out ? `translateY(${px(d.bottom - r.top)}px)` : `translateY(${-tall(r.bottom - d.top)}px)`
  }[fx];
  if (out) return leave(fly ? { transform: fly(), opacity: 1 } : { opacity: 0, transform: fx === 'zoom' ? 'scale(.3)' : 'none' });
  if (fly) return enter({ transform: fly(), opacity: 0 }, seen, 600);
  switch (fx) {
    case 'appear': return enter({}, {}, 1);
    case 'float': return enter({ transform: 'translateY(1.6em)', opacity: 0 }, seen, 600);
    case 'wipe': return enter({ clipPath: 'inset(-20% 100% -20% -2em)' }, { clipPath: 'inset(-20% -2em -20% -2em)' }, 600, 'ease-in-out');
    case 'zoom': return enter({ transform: 'scale(.3)', opacity: 0, transformOrigin }, seen, 500);
    case 'bounce': return { duration: 900, easing: 'linear', frames: [
      { visibility: 'hidden', transform: 'translateY(-4em)', opacity: 0, easing: 'ease-in' },
      { visibility: 'visible', transform: 'none', opacity: 1, offset: 0.4, easing: 'ease-out' },
      { transform: 'translateY(-1.2em)', offset: 0.6, easing: 'ease-in' }, { transform: 'none', offset: 0.78, easing: 'ease-out' },
      { transform: 'translateY(-.35em)', offset: 0.89, easing: 'ease-in' }, { visibility: 'visible', transform: 'none', opacity: 1 }] };
    case 'pulse': return { duration: 700, easing: 'ease-in-out', frames: ['none', 'scale(1.12)', 'none'].map(transform => ({ visibility: 'visible', transform, transformOrigin })) };
    case 'spin': return { duration: 900, easing: 'ease-in-out', frames: ['rotate(0deg)', 'rotate(360deg)'].map(transform => ({ visibility: 'visible', transform, transformOrigin })) };
    default: return enter({ opacity: 0 }, { opacity: 1 }, 600, 'ease');
  }
}
// Play animations together, each from its own moment: [{ a, at }].
function amRun(slide, list, then) {
  const near = slide.matches('.pr-scroll'), again = new Set();
  // Decided before anything moves: what flies in from outside must not bring
  // scroll bars, but a slide taller than the screen keeps its own.
  const tall = slide.scrollHeight > slide.clientHeight + 1;
  const run = list.map(({ a, at, motion }) => {
    const anim = a.el.animate(motion.frames, { duration: motion.duration, delay: at, easing: motion.easing, fill: again.has(a.el) ? 'forwards' : 'both' });
    again.add(a.el);
    return anim;
  });
  const runs = slide.am.runs, one = { cancel: () => run.forEach(x => x.cancel()) };
  runs.add(one);
  if (!tall || near) slide.classList.add('pr-playing');
  Promise.all(run.map(x => x.finished)).then(() => {
    if (!runs.delete(one)) return;
    one.cancel();
    if (!runs.size) slide.classList.remove('pr-playing');
    if (then) then();
  }, () => {});
}
// The step the slide has just been set to.
function amPlay(slide) {
  const step = slide.am.steps[slide.am.done];
  if (!step.length) return;
  if (slide.scrollHeight > slide.clientHeight + 1) step[0].el.scrollIntoView({ block: 'nearest' });
  if (amReduced()) return;
  let from = 0, end = 0;
  amRun(slide, step.map(a => {
    const motion = amMotion(a, false);
    if (a.start === 'after') from = end;
    end = Math.max(end, from + motion.duration);
    return { a, at: from, motion };
  }));
}

/* Scroll: an element enters when it comes into view, once, and nothing
   leaves, so the whole text can be read. `seen` holds the numbers of those
   already shown; with `quiet`, what is on the screen or above it counts too. */
function amScroll(slide, seen, quiet) {
  slide.am = { runs: new Set() };
  if (amReduced()) return null;
  const parts = new Map(), bottom = prDeck.getBoundingClientRect().bottom;
  amActs(slide).forEach(a => { if (a.kind !== 'out') parts.set(a.el, [...(parts.get(a.el) || []), a]); });
  const io = new IntersectionObserver(entries => {
    let wait = 0;
    entries.filter(e => e.isIntersecting).forEach(e => {
      io.unobserve(e.target);
      const acts = parts.get(e.target);
      e.target.classList.remove('pr-off');
      let at = wait;
      wait += 120;
      amRun(slide, acts.map(a => { const motion = amMotion(a, true), from = at; at += motion.duration; return { a, at: from, motion }; }),
        () => seen.add(acts[0].ord));
    });
  }, { root: slide, rootMargin: '0px 0px -10% 0px' });
  parts.forEach((acts, el) => {
    if (quiet && el.getBoundingClientRect().top < bottom) seen.add(acts[0].ord);
    if (seen.has(acts[0].ord)) return;
    if (acts[0].kind === 'in') el.classList.add('pr-off');
    io.observe(el);
  });
  return io;
}
