/* Candlesticks — ```candles blocks: trading candles (open, high, low, close)
   with their parts named beside them, price levels and a price axis —
   docs/FEATURES.md § U (Candlesticks). Drawn as SVG through diagram.js
   (dgParseKind / dgSvgFor), so the preview, the modal's stage, ⤢ Fit, the
   margin and the SVG/PNG downloads work as for the other diagrams; the text
   is the model, edited in the modal's source panel.

     ```candles
     title Candlestick Components
     Bullish Candlestick | bull | all
     Bearish Candlestick | bear | high, low, close=Closing Price {v}, body
     level 90 | Resistance
     axis
     ```

   A candle is `name | values | parts`: values are `O H L C` (four numbers)
   or a shape (bull, bear, doji, hammer, star); parts, separated by commas,
   are high, low, open, close, body, upper, lower (or all, wicks, prices),
   each optionally `=its own text` ({v} = its value), plus left / right
   (which side the names go) and values (the price after each name).
   A part moved by hand is `close@12:-8` (dx,dy from its place; `name@dx:dy`
   moves the candle's own name, `title@dx:dy Text` the title), a bare #RRGGBB
   colours that candle. In the modal the drawing is edited by hand — select,
   drag the names, the wick ends and the body edges, show or hide parts — and
   written back with ckSerialize. Romanian words work too. Loaded right after
   diagram.js. */

const CK_UP = '#16A34A', CK_DOWN = '#DC2626', CK_LEVEL = '#D97706', CK_ARROW = '#3B82F6', CK_INNER = '#111827';
const CK_TITLE_RE = /^title(?:@(-?\d+):(-?\d+))?\s+([^|]+?)$/i;
const CK_AXIS_RE = /^axis$/i;
const CK_COLORS_RE = /^colou?rs?\s+(#[0-9a-fA-F]{6})\s+(#[0-9a-fA-F]{6})$/i;
const CK_LEVEL_RE = /^level\s+(-?\d+(?:[.,]\d+)?)\s*(#[0-9a-fA-F]{6})?\s*(?:\|\s?(.*))?$/i;
const CK_NUM_RE = /^-?\d+(?:[.,]\d+)?$/;
// Shapes on a 0–100 scale: [open, high, low, close].
const CK_SHAPES = { bull: [35, 100, 0, 80], bear: [80, 100, 0, 35], doji: [50, 100, 0, 50], hammer: [70, 82, 0, 80], star: [18, 100, 8, 10] };
const CK_SHAPE_RO = { 'creștere': 'bull', crestere: 'bull', 'scădere': 'bear', scadere: 'bear', ciocan: 'hammer', stea: 'star' };
const CK_PARTS = ['high', 'low', 'open', 'close', 'body', 'upper', 'lower'];
const CK_PART_RO = { max: 'high', maxim: 'high', min: 'low', minim: 'low', deschidere: 'open', 'închidere': 'close', inchidere: 'close', corp: 'body', sus: 'upper', jos: 'lower' };
const CK_GROUPS = {
  all: CK_PARTS, toate: CK_PARTS, wicks: ['upper', 'lower'], fitile: ['upper', 'lower'],
  prices: ['high', 'low', 'open', 'close'], 'prețuri': ['high', 'low', 'open', 'close'], preturi: ['high', 'low', 'open', 'close']
};
const CK_FLAGS = { left: 'left', 'stânga': 'left', stanga: 'left', right: 'right', dreapta: 'right', values: 'values', valori: 'values' };
const CK_KEY = { high: 'ckHigh', low: 'ckLow', open: 'ckOpen', close: 'ckClose', body: 'ckBody', upper: 'ckUpper', lower: 'ckLower' };

// An own text may hold commas (the parts are split on them): `\,`, and `\n`, `\\` as elsewhere.
const ckEsc = s => dgEncode(s).replace(/,/g, '\\,');
const ckUnesc = s => String(s || '').replace(/\\(\\|n|,)/g, (_, c) => c === 'n' ? '\n' : c);
function ckSplit(spec) {
  const out = [];
  let cur = '';
  for (let i = 0; i < spec.length; i++) {
    const ch = spec[i];
    if (ch === '\\' && i + 1 < spec.length) { cur += ch + spec[++i]; continue; }
    if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}
const ckNum = s => parseFloat(String(s).replace(',', '.'));
// A number as short as it can be written: 2.5, 104, 0.125.
const ckFmt = n => String(+(+n).toFixed(4));

/* ── Parser: text → { title, axis, up, down, candles, levels, extra, body } ── */
function ckParse(text) {
  const m = { title: '', titleOff: null, axis: false, up: CK_UP, down: CK_DOWN, candles: [], levels: [], extra: [], body: String(text || '') };
  m.body.split('\n').forEach(raw => {
    const line = raw.trim();
    if (!line) return;
    let r;
    if ((r = line.match(CK_TITLE_RE))) { m.title = dgDecode(r[3]); m.titleOff = r[1] != null ? [+r[1], +r[2]] : null; return; }
    if (CK_AXIS_RE.test(line)) { m.axis = true; return; }
    if ((r = line.match(CK_COLORS_RE))) { m.up = r[1].toUpperCase(); m.down = r[2].toUpperCase(); return; }
    if ((r = line.match(CK_LEVEL_RE))) {
      m.levels.push({ p: ckNum(r[1]), raw: r[1], color: r[2] ? r[2].toUpperCase() : CK_LEVEL, label: dgDecode(r[3] || '') });
      return;
    }
    const c = ckCandle(line);
    if (c) m.candles.push(c); else m.extra.push(raw);
  });
  return m;
}
// `name | values | parts`, `values | parts` is not allowed (the name may be empty: `| bull`),
// `values` alone is a candle with no name. Null when any piece is not understood.
function ckCandle(line) {
  const seg = line.split('|');
  const label = seg.length > 1 ? seg[0].trim() : '';
  const vals = (seg.length > 1 ? seg[1] : seg[0]).trim();
  const spec = seg.slice(2).join('|');
  const word = vals.toLowerCase();
  const shape = CK_SHAPES[CK_SHAPE_RO[word] || word];
  let raw;
  if (shape) raw = shape.map(String);
  else {
    raw = vals.split(/\s+/);
    if (raw.length !== 4 || !raw.every(x => CK_NUM_RE.test(x))) return null;
  }
  let [o, h, l, c] = raw.map(ckNum);
  h = Math.max(h, o, c); l = Math.min(l, o, c);
  const show = new Set(), text = {}, off = {};
  let side = null, values = false, color = null, ok = true;
  ckSplit(spec).forEach(tok => {
    const s = tok.trim();
    if (!s) return;
    if (/^#[0-9a-f]{6}$/i.test(s)) { color = s.toUpperCase(); return; }
    const eq = s.indexOf('=');
    let name = (eq < 0 ? s : s.slice(0, eq)).trim().toLowerCase();
    const at = name.match(/^(.+?)@(-?\d+):(-?\d+)$/);
    if (at) name = at[1].trim();
    const key = CK_PART_RO[name] || name;
    if (at) {
      if (key !== 'name' && !CK_PARTS.includes(key)) { ok = false; return; }
      off[key] = [+at[2], +at[3]];
      if (key === 'name') return;
    }
    if (eq < 0 && !at && CK_GROUPS[key]) { CK_GROUPS[key].forEach(p => show.add(p)); return; }
    if (eq < 0 && !at && CK_FLAGS[key]) { if (CK_FLAGS[key] === 'values') values = true; else side = CK_FLAGS[key]; return; }
    if (CK_PARTS.includes(key)) { show.add(key); if (eq >= 0) text[key] = ckUnesc(s.slice(eq + 1).trim()); return; }
    ok = false;
  });
  if (!ok) return null;
  return { label: dgDecode(label), o, h, l, c, raw, shape: shape ? CK_SHAPE_RO[word] || word : null, show, text, off, color, side, values };
}

/* ── Writing the model back as text (the modal's own edits) ── */
const ckPos = o => o && (o[0] || o[1]) ? `@${o[0]}:${o[1]}` : '';
function ckCandleLine(c) {
  const spec = [], tok = p => p + ckPos(c.off[p]) + (c.text[p] != null ? '=' + ckEsc(c.text[p]) : '');
  const plain = CK_PARTS.every(p => c.show.has(p) && c.text[p] == null && !ckPos(c.off[p]));
  if (plain) spec.push('all'); else CK_PARTS.forEach(p => { if (c.show.has(p)) spec.push(tok(p)); });
  if (ckPos(c.off.name)) spec.push('name' + ckPos(c.off.name));
  if (c.color) spec.push(c.color);
  if (c.side) spec.push(c.side);
  if (c.values) spec.push('values');
  const vals = c.shape || [c.o, c.h, c.l, c.c].map(ckFmt).join(' ');
  return `${dgEncode(c.label).replace(/\|/g, '/')} | ${vals}${spec.length ? ' | ' + spec.join(', ') : ''}`;
}
function ckSerialize(m) {
  const out = [];
  if (m.title) out.push('title' + ckPos(m.titleOff) + ' ' + dgEncode(m.title).replace(/\|/g, '/'));
  if (m.axis) out.push('axis');
  if (m.up !== CK_UP || m.down !== CK_DOWN) out.push(`colors ${m.up} ${m.down}`);
  m.levels.forEach(v => out.push('level ' + v.raw + (v.color !== CK_LEVEL ? ' ' + v.color : '') + (v.label ? ' | ' + dgEncode(v.label) : '')));
  m.candles.forEach(c => out.push(ckCandleLine(c)));
  m.extra.forEach(x => out.push(x.trim()));
  return out.join('\n');
}
// New open / high / low / close for a candle: widened to hold the body, written out as numbers.
function ckSetOHLC(c, o, h, l, cl) {
  const f = v => +ckFmt(v);
  c.o = f(o); c.c = f(cl); c.h = f(Math.max(h, o, cl)); c.l = f(Math.min(l, o, cl));
  c.raw = [c.o, c.h, c.l, c.c].map(ckFmt); c.shape = null;
}

/* ── Drawing ── */
function ckText(lines, x, cy, anchor, size, weight, cls, fill) {
  const lh = size + 3, y0 = cy - (lines.length - 1) * lh / 2;
  const spans = lines.map((l, i) => `<tspan x="${dgF(x)}" dy="${i ? lh : '0.35em'}">${dgEsc(l)}</tspan>`).join('');
  return `<text class="${cls}" x="${dgF(x)}" y="${dgF(y0)}" text-anchor="${anchor}" font-size="${size}"` +
    `${weight ? ` font-weight="${weight}"` : ''} font-family="${DG_FAMILY}"${fill ? ` fill="${fill}"` : ''}>${spans}</text>`;
}
const ckWidth = (lines, font) => Math.max(0, ...lines.map(l => dgMeasure(l, font)));
// The text of one named part: its own (with {v}) or the default, and with `values` its price.
function ckPartText(c, part) {
  const top = Math.max(c.o, c.c), bot = Math.min(c.o, c.c);
  const v = { high: c.raw[1], low: c.raw[2], open: c.raw[0], close: c.raw[3],
    body: ckFmt(top - bot), upper: ckFmt(c.h - top), lower: ckFmt(bot - c.l) }[part];
  let s = c.text[part] != null ? c.text[part].replace(/\{v\}/g, v) : t(CK_KEY[part]);
  if (c.values && c.text[part] == null) s += (/\n/.test(s) ? '\n' : ': ') + v;
  return s.split('\n');
}
// A step of 1, 2, 2.5 or 5 × 10ⁿ giving about five ticks.
function ckStep(range) {
  const rough = range / 5, mag = Math.pow(10, Math.floor(Math.log10(rough)));
  return [1, 2, 2.5, 5, 10].find(s => s * mag >= rough) * mag;
}

// In the modal (sel given, even null) every part has an invisible hit area (data-ck) and the selection
// is outlined; sel = { k: 'candle' | 'part' | 'cap' | 'level' | 'title', i, part }. In the preview, none.
function ckSvg(model, sel) {
  const C = model.candles;
  if (!C.length) return { svg: '', box: null };
  const live = sel !== undefined, hits = [], over = [];
  const many = C.length > 6;
  const BW = many ? 16 : 36, GAP = many ? 12 : 40, PH = 260, ARM = 44;
  const LS = 13, LF = LS + 'px ' + DG_FAMILY, CS = many ? 12 : 15, CF = (model.axis ? '' : 'bold ') + CS + 'px ' + DG_FAMILY;
  let lo = Infinity, hi = -Infinity;
  C.forEach(c => { lo = Math.min(lo, c.l); hi = Math.max(hi, c.h); });
  model.levels.forEach(v => { lo = Math.min(lo, v.p); hi = Math.max(hi, v.p); });
  if (hi === lo) { hi += 1; lo -= 1; }
  if (model.lock) { lo = model.lock.lo; hi = model.lock.hi; }   // a drag in progress keeps its scale
  const Y = p => (hi - p) / (hi - lo) * PH;
  const b = dgBounds(), parts = [], texts = [];
  const pick = (k, i, part) => !!(sel && sel.k === k && sel.i === i && (part == null || sel.part === part));
  // A name's hit area (and outline when selected), from where its text is anchored.
  const textBox = (lines, x, cy, anchor, font, key, on, lh) => {
    const w = ckWidth(lines, font), h = lines.length * (lh || 16), x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    b.add(x0, cy - h / 2, w, h);
    if (!live) return;
    hits.push(`<rect class="ck-hit" data-ck="${key}" x="${dgF(x0 - 3)}" y="${dgF(cy - h / 2 - 2)}" width="${dgF(w + 6)}" height="${dgF(h + 4)}" fill="transparent"/>`);
    if (on) over.push(dgOutline(x0, cy - h / 2, w, h));
  };
  const anyHigh = C.some(c => c.show.has('high')), anyLow = C.some(c => c.show.has('low'));
  const capTop = !model.axis, capY = capTop ? -12 - (anyHigh ? 22 : 0) - 6 : PH + 12 + (anyLow ? 22 : 0) + 6;
  // The first candle with names beside it puts them on the left, the others on the right.
  let firstSide = true, x = 0;
  const lay = C.map(c => {
    const side = ['upper', 'close', 'open', 'body', 'lower'].filter(p => c.show.has(p));
    const where = side.length ? (c.side || (firstSide ? 'left' : 'right')) : null;
    if (side.length) firstSide = false;
    const items = side.map(p => ({ p, lines: ckPartText(c, p) }));
    const sideW = items.length ? ckWidth(items.flatMap(i => i.lines), LF) + ARM + 6 : 0;
    const capW = c.label ? dgMeasure(c.label, CF) : 0;
    const hlW = Math.max(c.show.has('high') ? ckWidth(ckPartText(c, 'high'), LF) : 0, c.show.has('low') ? ckWidth(ckPartText(c, 'low'), LF) : 0);
    const col = Math.max(BW, capW, hlW) / 2;
    const eL = Math.max(col, BW / 2 + (where === 'left' ? sideW : 0)), eR = Math.max(col, BW / 2 + (where === 'right' ? sideW : 0));
    const cx = x + eL;
    x += eL + eR + GAP;
    return { c, cx, where, items, x0: cx - eL, x1: cx + eR };
  });
  const X0 = lay[0].x0 - 8, X1 = lay[lay.length - 1].x1 + 8;

  // The axis on the left: ticks with light lines across.
  if (model.axis) {
    const step = ckStep(hi - lo), dec = Math.max(0, -Math.floor(Math.log10(step))) + (String(step / Math.pow(10, Math.floor(Math.log10(step)))).includes('.') ? 1 : 0);
    for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) {
      const y = Y(v);
      parts.push(`<line class="ck-grid" x1="${dgF(X0)}" y1="${dgF(y)}" x2="${dgF(X1)}" y2="${dgF(y)}" stroke-width="1"/>`);
      const s = v.toFixed(dec);
      texts.push(ckText([s], X0 - 6, y, 'end', 11, '', 'dg-label'));
      b.add(X0 - 6 - dgMeasure(s, '11px ' + DG_FAMILY), y - 7, 6, 14);
    }
    b.add(X0, 0, X1 - X0, PH);
  }
  // Levels: a dashed line across, its name and price at the right.
  model.levels.forEach((v, i) => {
    const y = Y(v.p), s = (v.label ? v.label + ' ' : '') + v.raw;
    parts.push(`<line class="ck-level" x1="${dgF(X0)}" y1="${dgF(y)}" x2="${dgF(X1)}" y2="${dgF(y)}" stroke="${v.color}" stroke-width="1.5" stroke-dasharray="6 4"/>`);
    texts.push(ckText([s], X1 + 6, y, 'start', 12, '600', 'ck-level-text', v.color));
    const w = dgMeasure(s, '600 12px ' + DG_FAMILY);
    b.add(X0, y - 8, X1 - X0 + 8 + w, 16);
    if (live) {
      hits.push(`<line class="ck-hit ck-hit-level" data-ck="level:${i}" x1="${dgF(X0)}" y1="${dgF(y)}" x2="${dgF(X1 + 8 + w)}" y2="${dgF(y)}" stroke="transparent" stroke-width="14"/>`);
      if (pick('level', i)) over.push(dgOutline(X0, y - 8, X1 - X0 + 8 + w, 16));
    }
  });

  lay.forEach((L, ci) => {
    const { c, cx } = L, up = c.c >= c.o, color = c.color || (up ? model.up : model.down);
    const yT = Y(Math.max(c.o, c.c)), yB = Y(Math.min(c.o, c.c)), yH = Y(c.h), yL = Y(c.l);
    const off = p => c.off[p] || [0, 0];
    let s = `<g class="ck-candle" data-up="${up}">`;
    s += `<line class="ck-wick" x1="${dgF(cx)}" y1="${dgF(yH)}" x2="${dgF(cx)}" y2="${dgF(yL)}" stroke-width="2"/>`;
    if (yB - yT < 2) s += `<rect class="ck-doji" x="${dgF(cx - BW / 2)}" y="${dgF((yT + yB) / 2 - 1)}" width="${BW}" height="2"/>`;
    else s += `<rect class="ck-body" x="${dgF(cx - BW / 2)}" y="${dgF(yT)}" width="${BW}" height="${dgF(yB - yT)}" fill="${color}"/>`;
    // With the body named, a dashed arrow inside it shows the way the price went.
    if (c.show.has('body') && yB - yT >= 40 && c.c !== c.o) {
      const [ya, yb] = up ? [yB - 8, yT + 8] : [yT + 8, yB - 8], h = dgHead(cx, yb, cx, ya);
      s += `<line x1="${dgF(cx)}" y1="${dgF(ya)}" x2="${dgF(cx)}" y2="${dgF(h.by)}" stroke="${CK_INNER}" stroke-width="1.5" stroke-dasharray="4 3"/><path d="${h.d}" fill="${CK_INNER}"/>`;
    }
    parts.push(s + '</g>');
    b.add(cx - BW / 2, yH, BW, yL - yH);
    if (live) {
      hits.push(`<rect class="ck-hit ck-hit-candle" data-ck="candle:${ci}" x="${dgF(cx - BW / 2 - 4)}" y="${dgF(yH)}" width="${BW + 8}" height="${dgF(Math.max(4, yL - yH))}" fill="transparent"/>`);
      if (pick('candle', ci)) {
        over.push(dgOutline(cx - BW / 2, yH, BW, yL - yH));
        // The four values, by hand: the wick ends move high and low, the body's edges open and close.
        [['h', cx, yH], ['l', cx, yL], ['o', cx - BW / 2, Y(c.o)], ['c', cx + BW / 2, Y(c.c)]].forEach(([f, hx, hy]) =>
          over.push(`<circle class="ck-handle" data-ck="handle:${ci}:${f}" cx="${dgF(hx)}" cy="${dgF(hy)}" r="6"/>`));
      }
    }
    // High and low: above and below the wick.
    ['high', 'low'].forEach(p => {
      if (!c.show.has(p)) return;
      const ls = ckPartText(c, p), [dx, dy] = off(p);
      const cy = (p === 'high' ? yH - 8 - (ls.length - 1) * 16 / 2 - 4 : yL + 8 + (ls.length - 1) * 16 / 2 + 4) + dy;
      texts.push(ckText(ls, cx + dx, cy, 'middle', LS, '', 'dg-label'));
      textBox(ls, cx + dx, cy, 'middle', LF, `part:${ci}:${p}`, pick('part', ci, p));
    });
    if (c.label) {
      const [dx, dy] = off('name');
      // On top, in the candle's colour (a doji's in the text colour); under an axis, like a date.
      texts.push(capTop && c.c !== c.o ? ckText([c.label], cx + dx, capY + dy, 'middle', CS, 'bold', 'ck-cap', color)
        : ckText([c.label], cx + dx, capY + dy, 'middle', CS, capTop ? 'bold' : '', 'dg-label'));
      textBox([c.label], cx + dx, capY + dy, 'middle', CF, `cap:${ci}`, pick('cap', ci));
    }
    // The names beside the candle, each with an arrow to its part; pushed apart so none overlap.
    const sign = L.where === 'left' ? -1 : 1;
    const anchor = { close: [BW / 2, Y(c.c)], open: [BW / 2, Y(c.o)], body: [BW / 2, (yT + yB) / 2], upper: [1, (yH + yT) / 2], lower: [1, (yB + yL) / 2] };
    const items = L.items.map(i => ({ ...i, ax: cx + sign * (anchor[i.p][0] + 2), ay: anchor[i.p][1], h: i.lines.length * 16 })).sort((a, b) => a.ay - b.ay);
    items.forEach((it, k) => { it.ty = k ? Math.max(it.ay, items[k - 1].ty + items[k - 1].h / 2 + it.h / 2 + 4) : it.ay; });
    const tx = cx + sign * (BW / 2 + ARM);
    items.forEach(it => {
      const [dx, dy] = off(it.p), ty = it.ty + dy, ux = tx + dx;
      const fx = ux + sign * -2, h = dgHead(it.ax, it.ay, fx, ty);
      parts.push(`<g class="ck-part" data-part="${it.p}"><line x1="${dgF(fx)}" y1="${dgF(ty)}" x2="${dgF(h.bx)}" y2="${dgF(h.by)}" stroke="${CK_ARROW}" stroke-width="1.5"/><path d="${h.d}" fill="${CK_ARROW}"/></g>`);
      texts.push(ckText(it.lines, ux + sign * 4, ty, sign < 0 ? 'end' : 'start', LS, '', 'dg-label'));
      textBox(it.lines, ux + sign * 4, ty, sign < 0 ? 'end' : 'start', LF, `part:${ci}:${it.p}`, pick('part', ci, it.p));
    });
  });
  if (model.title) {
    const [dx, dy] = model.titleOff || [0, 0];
    const top = Math.min(b.y0, capTop ? capY - CS : 0);
    const cy = top - 24 + dy, mid = (lay[0].x0 + lay[lay.length - 1].x1) / 2 + dx;
    texts.push(ckText([model.title], mid, cy, 'middle', 20, 'bold', 'dg-label'));
    textBox([model.title], mid, cy, 'middle', 'bold 20px ' + DG_FAMILY, 'title', sel && sel.k === 'title', 24);
  }
  return { svg: parts.join('') + texts.join('') + hits.join('') + over.join(''), box: b.box(DG_PAD.candles),
    lay: { hi, lo, PH, xs: lay.map(L => L.cx) } };
}

/* ── The modal: select, drag, show or hide, edit ──
   dg.sel = { type: 'ck', k: 'candle' | 'part' | 'cap' | 'level' | 'title', i, part }. The text stays the model:
   every committed edit is one undo step and rewrites it with ckSerialize; a text never touched by hand is left as typed. */
const ckEl = id => document.getElementById(id);
const ckSel = (k, i, part) => ({ type: 'ck', k, i, part });
const ckIsSel = (s, k, i, part) => !!(s && s.type === 'ck' && s.k === k && s.i === i && (part == null || s.part === part));
function ckSelValid(sel) {
  const m = dg.ck, c = m && m.candles[sel.i];
  if (sel.k === 'title') return !!(m && m.title);
  if (sel.k === 'level') return !!(m && m.levels[sel.i]);
  if (!c) return false;
  return sel.k === 'part' ? c.show.has(sel.part) : sel.k === 'cap' ? !!c.label : sel.k === 'candle';
}
// The candle a selection belongs to (null for a level, the title, or nothing).
const ckCandleOf = s => s && s.type === 'ck' && s.k !== 'level' && s.k !== 'title' ? dg.ck.candles[s.i] || null : null;
const ckOffKey = s => s.k === 'cap' ? 'name' : s.part;
const ckOffGet = s => (s.k === 'title' ? dg.ck.titleOff : dg.ck.candles[s.i].off[ckOffKey(s)]) || [0, 0];
function ckOffSet(s, o) {
  const v = o[0] || o[1] ? o : null;
  if (s.k === 'title') { dg.ck.titleOff = v; return; }
  const off = dg.ck.candles[s.i].off, k = ckOffKey(s);
  if (v) off[k] = v; else delete off[k];
}
function ckSync() { dg.ck.body = ckSerialize(dg.ck); dg.dirty = true; }
// One committed edit: an undo step, the text rewritten from the model, the drawing redrawn.
function ckEdit(fn) {
  dgSourceFlush();
  dgPush();
  fn(dg.ck);
  ckSync();
  dg.sel = dgSelValid(dg.sel) ? dg.sel : null;
  dgRender();
}
function ckDelete(s) {
  ckEdit(m => {
    const c = m.candles[s.i];
    if (s.k === 'level') m.levels.splice(s.i, 1);
    else if (s.k === 'title') { m.title = ''; m.titleOff = null; }
    else if (s.k === 'part') c.show.delete(s.part);   // a part is hidden, not lost: its chip brings it back
    else if (s.k === 'cap') { c.label = ''; delete c.off.name; }
    else m.candles.splice(s.i, 1);
    dg.sel = null;
  });
}
// Arrow keys move the selected name 10 px (Shift: 1 px); a quick run of presses is one undo step.
function ckNudge(key, step) {
  const s = dg.sel, v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
  if (!v || !s || s.type !== 'ck' || !['part', 'cap', 'title'].includes(s.k)) return false;
  const now = Date.now(), run = dg.nudge && dg.nudge.ck && now - dg.nudge.t < 1000;
  if (!run) { dgSourceFlush(); dgPush(); }
  dg.nudge = { ck: true, t: now };
  const o = ckOffGet(s);
  ckOffSet(s, [o[0] + v[0] * step, o[1] + v[1] * step]);
  ckSync(); dgRender();
  return true;
}
// Enter / F2 / a double-click: into the field of what is selected.
function ckFocusField() {
  const s = dg.sel;
  if (!s || s.type !== 'ck') return;
  const el = ckEl(s.k === 'part' ? 'dg-ck-text' : s.k === 'level' ? 'dg-ck-lprice' : s.k === 'title' ? 'dg-ck-title' : 'dg-ck-name');
  if (el && !el.hidden) { el.focus(); el.select(); }
}

/* Pointers on the stage. A press selects; a drag moves the name (its offset), a wick end or body edge
   (the value, on a scale kept for the drag), a level (its price) or the candle (its place in the row). */
function ckPointerDown(e, pan) {
  dgSourceFlush();
  const el = e.target.closest && e.target.closest('[data-ck]');
  if (!el) { if (dg.sel) { dg.sel = null; dgRender(); } pan(); return; }
  const [kind, a, b] = el.dataset.ck.split(':'), i = +a, sx = e.clientX, sy = e.clientY;
  const m = dg.ck, L = dg.lay, base = { sx, sy, before: dgCanon(), ser0: ckSerialize(m), moved: false };
  const per = L ? (L.hi - L.lo) / L.PH : 0, dec = L ? Math.min(6, Math.max(0, 2 - Math.floor(Math.log10(L.hi - L.lo)))) : 2;
  const lock = L ? { lo: L.lo, hi: L.hi } : null;
  if (kind === 'handle') {
    const c = m.candles[i];
    dg.drag = { ...base, type: 'ckvalue', i, f: b, per, dec, lock, v0: [c.o, c.h, c.l, c.c] };
    return;
  }
  const want = kind === 'part' ? ckSel('part', i, b) : kind === 'title' ? ckSel('title', 0) : ckSel(kind, i);
  if (!ckIsSel(dg.sel, want.k, want.i, want.part)) { dg.sel = want; dgRender(); }
  if (kind === 'candle') dg.drag = { ...base, type: 'ckcandle', i };
  else if (kind === 'level') dg.drag = { ...base, type: 'cklevel', i, per, dec, lock, p0: m.levels[i].p };
  else dg.drag = { ...base, type: 'ckoff', s: want, o0: ckOffGet(want) };
}
function ckPointerMove(d, e) {
  if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 3) return;
  d.moved = true;
  const m = dg.ck, dx = (e.clientX - d.sx) / dg.zoom, dy = (e.clientY - d.sy) / dg.zoom, rnd = v => +v.toFixed(d.dec);
  if (d.type === 'ckoff') ckOffSet(d.s, [Math.round(d.o0[0] + dx), Math.round(d.o0[1] + dy)]);
  else if (d.type === 'cklevel') {
    m.lock = d.lock;
    const lv = m.levels[d.i];
    lv.p = rnd(d.p0 - dy * d.per); lv.raw = ckFmt(lv.p);
  } else if (d.type === 'ckvalue') {
    m.lock = d.lock;
    const c = m.candles[d.i], v = rnd(d.v0[{ o: 0, h: 1, l: 2, c: 3 }[d.f]] - dy * d.per), [o, h, l, cl] = d.v0;
    ckSetOHLC(c, d.f === 'o' ? v : o, d.f === 'h' ? v : h, d.f === 'l' ? v : l, d.f === 'c' ? v : cl);
  } else {
    // The candle follows the pointer along the row: it swaps with a neighbour once past its centre.
    const x = dgToWorld(e.clientX, e.clientY).x, xs = dg.lay.xs;
    let i = d.i;
    while (i + 1 < xs.length && x > xs[i + 1]) { m.candles.splice(i + 1, 0, m.candles.splice(i, 1)[0]); i++; xs.splice(i, 0, xs.splice(i - 1, 1)[0]); }
    while (i > 0 && x < xs[i - 1]) { m.candles.splice(i - 1, 0, m.candles.splice(i, 1)[0]); i--; xs.splice(i, 0, xs.splice(i + 1, 1)[0]); }
    if (i === d.i) return;
    d.i = i; dg.sel = ckSel('candle', i);
  }
  dgRender();
}
function ckPointerUp(d) {
  if (!d.moved) return;
  const m = dg.ck;
  delete m.lock;
  const now = ckSerialize(m);
  if (now !== d.ser0) { m.body = now; dgPush(d.before); }
  dgRender();
}
function ckCancelDrag(d) {
  const sel = dg.sel;
  dgLoad('candles', d.before);
  dg.sel = dgSelValid(sel) ? sel : null;
  dgRender();
}

/* The bar: what is selected decides what it offers. */
function ckBarState() {
  const m = dg.ck, s = dg.sel && dg.sel.type === 'ck' ? dg.sel : null;
  if (!m) return;
  const c = ckCandleOf(s), lv = s && s.k === 'level' ? m.levels[s.i] : null, targets = c ? [c] : m.candles;
  const setEl = (el, v) => { if (document.activeElement !== el) el.value = v; }, set = (id, v) => setEl(ckEl(id), v);
  set('dg-ck-title', m.title); set('dg-ck-up', m.up.toLowerCase()); set('dg-ck-down', m.down.toLowerCase());
  ckEl('dg-ck-axis').setAttribute('aria-pressed', String(m.axis));
  ckEl('dg-ck-axis').classList.toggle('active', m.axis);
  ckEl('dg-ck-parts').querySelectorAll('button').forEach(b => {
    const on = targets.length > 0 && targets.every(x => b.dataset.flag ? x.values : x.show.has(b.dataset.part));
    b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); b.disabled = !targets.length;
  });
  ckEl('dg-ck-candle').hidden = !c;
  if (c) {
    set('dg-ck-name', c.label);
    document.querySelectorAll('#dg-ck-candle [data-ck-f]').forEach(inp => setEl(inp, c[inp.dataset.ckF]));
    set('dg-ck-ccolor', (c.color || (c.c >= c.o ? m.up : m.down)).toLowerCase());
    set('dg-ck-side', c.side || '');
    ckEl('dg-ck-cauto').disabled = !c.color;
  }
  const part = s && s.k === 'part';
  ckEl('dg-ck-text').hidden = !part;
  if (part) set('dg-ck-text', c.text[s.part] != null ? dgEncode(c.text[s.part]) : '');
  ckEl('dg-ck-level').hidden = !lv;
  if (lv) { set('dg-ck-lprice', lv.raw.replace(',', '.')); set('dg-ck-llabel', lv.label); set('dg-ck-lcolor', lv.color.toLowerCase()); }
  const moved = s && ['part', 'cap', 'title'].includes(s.k) && !(s.k === 'title' && !m.title) && ckPos(ckOffGet(s));
  ckEl('dg-ck-pos').hidden = !moved;
}
const ckNumField = raw => { const v = ckNum(raw); return raw !== '' && isFinite(v) ? v : null; };
function ckInit() {
  if (!ckEl('dg-ck-bar')) return;
  const stage = ckEl('dg-stage'), back = fn => (...a) => { fn(...a); if (!dg.label) stage.focus(); };
  const cur = () => ckCandleOf(dg.sel);
  // Enter commits a field and gives the keys back to the stage (its blur is the change).
  ckEl('dg-ck-bar').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input[type="text"], input[type="number"]')) { e.preventDefault(); stage.focus(); }
  });
  ckEl('dg-ck-add').addEventListener('click', back(() => ckEdit(m => {
    const last = m.candles[m.candles.length - 1], r = last ? last.h - last.l || 1 : 0;
    const c = last ? { label: '', o: 0, h: 0, l: 0, c: 0, raw: [], shape: null, show: new Set(), text: {}, off: {}, color: null, side: null, values: false }
      : ckCandle('bull');
    if (last) ckSetOHLC(c, last.c, last.c + r * 0.35, last.c - r * 0.1, last.c + r * 0.25);
    m.candles.push(c);
    dg.sel = ckSel('candle', m.candles.length - 1);
  })));
  ckEl('dg-ck-addlevel').addEventListener('click', back(() => ckEdit(m => {
    let lo = Infinity, hi = -Infinity;
    m.candles.forEach(c => { lo = Math.min(lo, c.l); hi = Math.max(hi, c.h); });
    const p = m.candles.length ? +ckFmt((lo + hi) / 2) : 0;
    m.levels.push({ p, raw: ckFmt(p), color: CK_LEVEL, label: '' });
    dg.sel = ckSel('level', m.levels.length - 1);
  })));
  ckEl('dg-ck-axis').addEventListener('click', back(() => ckEdit(m => { m.axis = !m.axis; })));
  ckEl('dg-ck-title').addEventListener('change', e => {
    const v = e.target.value.replace(/\|/g, '/').trim();
    if (v !== dg.ck.title) ckEdit(m => { m.title = v; if (!v) m.titleOff = null; });
  });
  [['dg-ck-up', 'up'], ['dg-ck-down', 'down']].forEach(([id, k]) => ckEl(id).addEventListener('change', e => {
    const v = e.target.value.toUpperCase();
    if (v !== dg.ck[k]) ckEdit(m => { m[k] = v; });
  }));
  // The chips act on the chosen candle, or on every candle when none is chosen.
  ckEl('dg-ck-parts').querySelectorAll('button').forEach(b => b.addEventListener('click', back(() => ckEdit(m => {
    const t = cur() ? [cur()] : m.candles, flag = b.dataset.flag, p = b.dataset.part;
    const on = t.every(c => flag ? c.values : c.show.has(p));
    t.forEach(c => { if (flag) c.values = !on; else if (on) c.show.delete(p); else c.show.add(p); });
  }))));
  ckEl('dg-ck-name').addEventListener('change', e => {
    const c = cur(), v = e.target.value.replace(/\|/g, '/').trim();
    if (c && v !== c.label) ckEdit(() => { c.label = v; if (!v) delete c.off.name; });
  });
  document.querySelectorAll('#dg-ck-candle [data-ck-f]').forEach(inp => inp.addEventListener('change', () => {
    const c = cur(), v = ckNumField(inp.value);
    if (!c || v === null) { dgState(); return; }
    if (v !== c[inp.dataset.ckF]) ckEdit(() => {
      const n = { o: c.o, h: c.h, l: c.l, c: c.c };
      n[inp.dataset.ckF] = v;
      ckSetOHLC(c, n.o, n.h, n.l, n.c);
    });
  }));
  ckEl('dg-ck-ccolor').addEventListener('change', e => {
    const c = cur(), v = e.target.value.toUpperCase();
    if (c && v !== c.color) ckEdit(() => { c.color = v; });
  });
  ckEl('dg-ck-cauto').addEventListener('click', back(() => { const c = cur(); if (c && c.color) ckEdit(() => { c.color = null; }); }));
  ckEl('dg-ck-side').addEventListener('change', back(e => {
    const c = cur(), v = e.target.value || null;
    if (c && v !== c.side) ckEdit(() => { c.side = v; });
  }));
  ckEl('dg-ck-text').addEventListener('change', e => {
    const c = cur(), s = dg.sel, v = dgDecode(e.target.value.trim());
    if (c && s.k === 'part' && v !== (c.text[s.part] || '')) ckEdit(() => { if (v) c.text[s.part] = v; else delete c.text[s.part]; });
  });
  ckEl('dg-ck-pos').addEventListener('click', back(() => { const s = dg.sel; if (s) ckEdit(() => ckOffSet(s, [0, 0])); }));
  const level = () => dg.sel && dg.sel.type === 'ck' && dg.sel.k === 'level' ? dg.ck.levels[dg.sel.i] : null;
  ckEl('dg-ck-lprice').addEventListener('change', e => {
    const lv = level(), v = ckNumField(e.target.value);
    if (!lv || v === null) { dgState(); return; }
    if (v !== lv.p) ckEdit(() => { lv.p = v; lv.raw = ckFmt(v); });
  });
  ckEl('dg-ck-llabel').addEventListener('change', e => {
    const lv = level(), v = e.target.value.trim();
    if (lv && v !== lv.label) ckEdit(() => { lv.label = v; });
  });
  ckEl('dg-ck-lcolor').addEventListener('change', e => {
    const lv = level(), v = e.target.value.toUpperCase();
    if (lv && v !== lv.color) ckEdit(() => { lv.color = v; });
  });
}
ckInit();
