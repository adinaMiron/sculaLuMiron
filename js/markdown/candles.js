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
   Romanian words work too. Loaded right after diagram.js. */

const CK_UP = '#16A34A', CK_DOWN = '#DC2626', CK_LEVEL = '#D97706', CK_ARROW = '#3B82F6', CK_INNER = '#111827';
const CK_TITLE_RE = /^title\s+([^|]+?)$/i;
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

const ckNum = s => parseFloat(String(s).replace(',', '.'));
// A number as short as it can be written: 2.5, 104, 0.125.
const ckFmt = n => String(+(+n).toFixed(4));

/* ── Parser: text → { title, axis, up, down, candles, levels, extra, body } ── */
function ckParse(text) {
  const m = { title: '', axis: false, up: CK_UP, down: CK_DOWN, candles: [], levels: [], extra: [], body: String(text || '') };
  m.body.split('\n').forEach(raw => {
    const line = raw.trim();
    if (!line) return;
    let r;
    if ((r = line.match(CK_TITLE_RE))) { m.title = dgDecode(r[1]); return; }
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
  const show = new Set(), text = {};
  let side = null, values = false, ok = true;
  spec.split(',').forEach(tok => {
    const s = tok.trim();
    if (!s) return;
    const eq = s.indexOf('=');
    const name = (eq < 0 ? s : s.slice(0, eq)).trim().toLowerCase();
    const key = CK_PART_RO[name] || name;
    if (eq < 0 && CK_GROUPS[key]) { CK_GROUPS[key].forEach(p => show.add(p)); return; }
    if (eq < 0 && CK_FLAGS[key]) { if (CK_FLAGS[key] === 'values') values = true; else side = CK_FLAGS[key]; return; }
    if (CK_PARTS.includes(key)) { show.add(key); if (eq >= 0) text[key] = dgDecode(s.slice(eq + 1).trim()); return; }
    ok = false;
  });
  if (!ok) return null;
  return { label: dgDecode(label), o, h, l, c, raw, show, text, side, values };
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

function ckSvg(model) {
  const C = model.candles;
  if (!C.length) return { svg: '', box: null };
  const many = C.length > 6;
  const BW = many ? 16 : 36, GAP = many ? 12 : 40, PH = 260, ARM = 44;
  const LS = 13, LF = LS + 'px ' + DG_FAMILY, CS = many ? 12 : 15, CF = (model.axis ? '' : 'bold ') + CS + 'px ' + DG_FAMILY;
  let lo = Infinity, hi = -Infinity;
  C.forEach(c => { lo = Math.min(lo, c.l); hi = Math.max(hi, c.h); });
  model.levels.forEach(v => { lo = Math.min(lo, v.p); hi = Math.max(hi, v.p); });
  if (hi === lo) { hi += 1; lo -= 1; }
  const Y = p => (hi - p) / (hi - lo) * PH;
  const b = dgBounds(), parts = [], texts = [];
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
  model.levels.forEach(v => {
    const y = Y(v.p), s = (v.label ? v.label + ' ' : '') + v.raw;
    parts.push(`<line class="ck-level" x1="${dgF(X0)}" y1="${dgF(y)}" x2="${dgF(X1)}" y2="${dgF(y)}" stroke="${v.color}" stroke-width="1.5" stroke-dasharray="6 4"/>`);
    texts.push(ckText([s], X1 + 6, y, 'start', 12, '600', 'ck-level-text', v.color));
    b.add(X0, y - 8, X1 - X0 + 8 + dgMeasure(s, '600 12px ' + DG_FAMILY), 16);
  });

  lay.forEach(L => {
    const { c, cx } = L, up = c.c >= c.o, color = up ? model.up : model.down;
    const yT = Y(Math.max(c.o, c.c)), yB = Y(Math.min(c.o, c.c)), yH = Y(c.h), yL = Y(c.l);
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
    if (c.show.has('high')) {
      const ls = ckPartText(c, 'high'), cy = yH - 8 - (ls.length - 1) * 16 / 2 - 4;
      texts.push(ckText(ls, cx, cy, 'middle', LS, '', 'dg-label'));
      b.add(cx - ckWidth(ls, LF) / 2, cy - ls.length * 8 - 2, ckWidth(ls, LF), ls.length * 16);
    }
    if (c.show.has('low')) {
      const ls = ckPartText(c, 'low'), cy = yL + 8 + (ls.length - 1) * 16 / 2 + 4;
      texts.push(ckText(ls, cx, cy, 'middle', LS, '', 'dg-label'));
      b.add(cx - ckWidth(ls, LF) / 2, cy - ls.length * 8 - 2, ckWidth(ls, LF), ls.length * 16);
    }
    if (c.label) {
      const w = dgMeasure(c.label, CF);
      // On top, in the candle's colour (a doji's in the text colour); under an axis, like a date.
      texts.push(capTop && c.c !== c.o ? ckText([c.label], cx, capY, 'middle', CS, 'bold', 'ck-cap', color)
        : ckText([c.label], cx, capY, 'middle', CS, capTop ? 'bold' : '', 'dg-label'));
      b.add(cx - w / 2, capY - CS / 2 - 2, w, CS + 4);
    }
    // The names beside the candle, each with an arrow to its part; pushed apart so none overlap.
    const sign = L.where === 'left' ? -1 : 1;
    const anchor = { close: [BW / 2, Y(c.c)], open: [BW / 2, Y(c.o)], body: [BW / 2, (yT + yB) / 2], upper: [1, (yH + yT) / 2], lower: [1, (yB + yL) / 2] };
    const items = L.items.map(i => ({ ...i, ax: cx + sign * (anchor[i.p][0] + 2), ay: anchor[i.p][1], h: i.lines.length * 16 })).sort((a, b) => a.ay - b.ay);
    items.forEach((it, k) => { it.ty = k ? Math.max(it.ay, items[k - 1].ty + items[k - 1].h / 2 + it.h / 2 + 4) : it.ay; });
    const tx = cx + sign * (BW / 2 + ARM);
    items.forEach(it => {
      const fx = tx + sign * -2, h = dgHead(it.ax, it.ay, fx, it.ty), w = ckWidth(it.lines, LF);
      parts.push(`<g class="ck-part" data-part="${it.p}"><line x1="${dgF(fx)}" y1="${dgF(it.ty)}" x2="${dgF(h.bx)}" y2="${dgF(h.by)}" stroke="${CK_ARROW}" stroke-width="1.5"/><path d="${h.d}" fill="${CK_ARROW}"/></g>`);
      texts.push(ckText(it.lines, tx + sign * 4, it.ty, sign < 0 ? 'end' : 'start', LS, '', 'dg-label'));
      b.add(sign < 0 ? tx - 4 - w : tx + 4, it.ty - it.h / 2, w, it.h);
    });
  });
  if (model.title) {
    const w = dgMeasure(model.title, 'bold 20px ' + DG_FAMILY), top = Math.min(b.y0, capTop ? capY - CS : 0);
    const cy = top - 24, mid = (lay[0].x0 + lay[lay.length - 1].x1) / 2;
    texts.push(ckText([model.title], mid, cy, 'middle', 20, 'bold', 'dg-label'));
    b.add(mid - w / 2, cy - 12, w, 24);
  }
  return { svg: parts.join('') + texts.join(''), box: b.box(DG_PAD.candles) };
}
