/* Cards — ```cards blocks: coloured cards with a caption, a title, text,
   tables, equations, input fields and computed values — docs/FEATURES.md § U
   (Cards). They are drawn as HTML, not SVG, so the text wraps, can be
   selected and is found by the browser's find; the 🔍 search reads the
   block's text like any other line.

     ```cards
     card bid #green | Cumpărători / Cerere
     # BID
     Cel mai mare preț pe care îl plătește un cumpărător **acum**.

     card calc #navy solid wide | Simulator
     input bid = 49.80 | Preț BID (lei)
     input ask = 51.00 | Preț ASK (lei)
     value spread = ask - bid : lei #F5C542 | Spread | {=spread/ask : %} din Ask
     > La mijloc (**{=(bid+ask)/2 : lei}**) economisești {=ask-(bid+ask)/2 : lei}.
     ```

   Formulas use sheet.js's parser and functions (shParse, SH_FN): names
   defined by `input`, `let` and `value`, the cells of the card's own table
   (B2, B2:B4, B:B) and of another card's table (bids.B2, bids.B2:B4,
   bids.B). Loaded right after diagram.js, which hands it the ```cards
   fences and opens them in its modal. */

const CD_COLORS = {
  green: '#10B981', red: '#E11D48', amber: '#D97706', yellow: '#EAB308', blue: '#3B82F6',
  violet: '#8B5CF6', teal: '#0D9488', gray: '#64748B', navy: '#1E293B', olive: '#C1BB45'
};
const CD_DEFAULT = '#C1BB45';
const CD_COLS_RE = /^\s*%%\s*columns\s*:\s*(\d+)\s*$/i;
const CD_INPUT_RE = /^input\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([^|]*?)\s*(?:\|\s?(.*))?$/;
const CD_LET_RE = /^let\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+?)\s*$/;
const CD_VALUE_RE = /^value\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([^|]+?)\s*(?:\|\s?(.*))?$/;
const CD_TILE_RE = /^tile(?:\s+(#\w+))?\s*\|\s?(.*)$/;
const CD_ROW_RE = /^\s*(!)?\s*(\|.*)$/;
const CD_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/;
// {= expression} or {= expression : format}, anywhere text is written.
const CD_TPL_RE = /\{=((?:[^{}"]|"(?:[^"]|"")*")*)\}/g;
// t.B2, t.B2:C4, t.B — another card's table — become CD_CELLS("t","B2","C4") before parsing.
const CD_XREF_RE = /(^|[^A-Za-z0-9_.$])([A-Za-z_][A-Za-z0-9_]*)\.(\$?[A-Za-z]{1,2}\$?\d*)(?::(\$?[A-Za-z]{1,2}\$?\d*))?(?![A-Za-z0-9_.(])/g;

function cdColor(tok) {
  if (/^#[0-9A-Fa-f]{6}$/.test(tok)) return tok.toUpperCase();
  return CD_COLORS[String(tok).replace(/^#/, '').toLowerCase()] || null;
}
// Light or dark text on a solid card, by the colour's luminance.
function cdOn(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#111827' : '#F8FAFC';
}
// "lei", "2", "2 lei", "%", "1 %": decimals, then a unit ("%" multiplies by 100).
function cdFmt(spec) {
  const m = String(spec || '').trim().match(/^(\d{1,2})?\s*(.*)$/);
  return { dec: m[1] != null ? Math.min(10, +m[1]) : null, unit: m[2].trim() };
}
// "expr : format" — the last " :" with a space before it, so B2:B4 stays a range.
function cdSplitFmt(s) {
  const m = String(s).match(/^(.*\S)\s+:\s*([^:"]*?)\s*$/);
  return m ? { src: m[1].trim(), fmt: cdFmt(m[2]) } : { src: String(s).trim(), fmt: cdFmt('') };
}
// "expr [: format] [#color]" of a value or a tile.
function cdHead(s) {
  let color = null;
  const c = s.match(/\s+(#\w+)\s*$/);
  if (c && cdColor(c[1])) { color = cdColor(c[1]); s = s.slice(0, c.index); }
  return Object.assign(cdSplitFmt(s), { color });
}

/* ── Parser ── */
function cdCardHead(line) {
  const m = line.match(/^card(?:\s+([^|]*?))?\s*(?:\|\s?(.*))?$/);
  if (!m) return null;
  const card = { id: '', color: CD_DEFAULT, solid: false, wide: false, caption: (m[2] || '').trim(), blocks: [] };
  for (const tok of (m[1] || '').split(/\s+/).filter(Boolean)) {
    if (tok === 'solid') card.solid = true;
    else if (tok === 'wide') card.wide = true;
    else if (tok[0] === '#' && cdColor(tok)) card.color = cdColor(tok);
    else if (!card.id && /^[A-Za-z_][A-Za-z0-9_]*$/.test(tok)) card.id = tok;
    else return null;   // "card games are fun" is a sentence, not a card
  }
  return card;
}
function cdCells(row) {
  const cells = [''];
  let s = row.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') { cells[cells.length - 1] += '|'; i++; }
    else if (s[i] === '|') cells.push('');
    else cells[cells.length - 1] += s[i];
  }
  return cells.map(c => c.trim());
}

// { columns, cards: [{id, color, solid, wide, caption, blocks}], defs: Map, tables: Map }
function cdParse(text) {
  const model = { columns: null, cards: [], defs: new Map(), tables: new Map(), calcs: [] };
  let card = null, last = null, anon = 0;
  for (const raw of String(text || '').split('\n')) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if ((m = line.match(CD_COLS_RE))) { model.columns = Math.max(1, Math.min(6, +m[1])); continue; }
    if (/^\s*%%/.test(line)) continue;
    const head = /^card\b/.test(line) && cdCardHead(line);
    if (head) { card = head; model.cards.push(card); last = null; continue; }
    if (!line.trim()) { last = null; continue; }
    if (!card) { card = cdCardHead('card'); model.cards.push(card); }
    const c = card;
    const add = b => { c.blocks.push(b); last = b; return b; };
    const run = (t, item) => { (last && last.t === t ? last : add({ t, items: [] })).items.push(item); };
    if ((m = line.match(/^(#{1,3})\s+(.*)$/))) { add({ t: 'title', level: m[1].length, text: m[2] }); last = null; }
    else if (/^\s*(?:-{3,}|\*{3,})\s*$/.test(line)) { add({ t: 'rule' }); last = null; }
    else if ((m = line.match(/^\s*\$\$(.+)\$\$\s*$/))) { add({ t: 'math', tex: m[1] }); last = null; }
    else if ((m = line.match(CD_INPUT_RE))) {
      model.defs.set(m[1].toLowerCase(), { kind: 'input', def: m[2] });
      run('inputs', { name: m[1], def: m[2], label: m[3] == null ? m[1] : m[3] });
    }
    else if ((m = line.match(CD_LET_RE))) model.defs.set(m[1].toLowerCase(), { kind: 'let', src: m[2] });
    else if ((m = line.match(CD_VALUE_RE))) {
      const h = cdHead(m[2]), [label, note] = cdPipe(m[3]);
      model.defs.set(m[1].toLowerCase(), { kind: 'let', src: h.src });
      run('tiles', { name: m[1], fmt: h.fmt, color: h.color, label, note });
    }
    else if ((m = line.match(CD_TILE_RE))) {
      const [label, rest] = cdPipe(m[2]), [big, note] = cdPipe(rest);
      run('tiles', { color: m[1] ? cdColor(m[1]) : null, label, big, note });
    }
    else if ((m = line.match(CD_ROW_RE))) {
      let tb = last && last.t === 'table' ? last : null;
      if (!tb) {
        const key = c.id && !model.tables.has(c.id.toLowerCase()) ? c.id.toLowerCase() : '\u0000' + (anon++);
        tb = add({ t: 'table', key, rows: [], align: [] });
        model.tables.set(key, tb);
      }
      if (CD_SEP_RE.test(line) && tb.rows.length === 1 && !tb.align.length)
        tb.align = cdCells(line).map(s => /^:-+:$/.test(s) ? 'center' : /-:$/.test(s) ? 'right' : /^:/.test(s) ? 'left' : '');
      else tb.rows.push({ cells: cdCells(m[2]), hi: !!m[1] });
    }
    else if ((m = line.match(/^>\s?(.*)$/))) {
      if (last && last.t === 'note') last.text += '\n' + m[1]; else add({ t: 'note', text: m[1] });
    }
    else if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) run('list', m[1]);
    else if (last && last.t === 'p') last.text += '\n' + line.trim();
    else add({ t: 'p', text: line.trim() });
  }
  model.tables.forEach(tb => { tb.grid = tb.rows.map(r => r.cells); });
  return model;
}
// "a | b | c" → ["a", "b | c"]: the first field, then the rest.
function cdPipe(s) {
  if (s == null) return ['', ''];
  const i = s.indexOf('|');
  return i < 0 ? [s.trim(), ''] : [s.slice(0, i).trim(), s.slice(i + 1).trim()];
}

/* ── Formulas ── */
const cdTreeCache = new Map();
function cdTree(src) {
  if (cdTreeCache.has(src)) { const t0 = cdTreeCache.get(src); if (t0 instanceof ShErr) throw t0; return t0; }
  const pre = String(src).split(/("(?:[^"]|"")*")/).map((part, k) => k % 2 ? part : part.replace(CD_XREF_RE,
    (m, lead, tab, a, b) => `${lead}CD_CELLS("${tab}","${a}"${b ? `,"${b}"` : ''})`)).join('');
  let tree;
  try { tree = shParse(pre); } catch (e) { if (!(e instanceof ShErr)) throw e; tree = e; }
  if (cdTreeCache.size > 500) cdTreeCache.clear();
  cdTreeCache.set(src, tree);
  if (tree instanceof ShErr) throw tree;
  return tree;
}
const cdIsFormula = s => SH_FORMULA_RE.test(s || '');

/* The values of one block. live: Map of lower-case input name → the text typed in
   its field (the block's own default when absent). Errors are ShErr values thrown
   through, as in sheet.js, and kept per name and per cell. */
function cdEngine(model, live) {
  const memo = new Map(), busy = new Set();
  function once(key, fn) {
    if (memo.has(key)) { const v = memo.get(key); if (v instanceof ShErr) throw v; return v; }
    if (busy.has(key)) shFail('#CIRC!');
    busy.add(key);
    let v;
    try { v = fn(); if (Array.isArray(v)) shFail('#VALUE!'); }
    catch (e) { if (!(e instanceof ShErr)) throw e; v = e; }
    finally { busy.delete(key); }
    memo.set(key, v);
    if (v instanceof ShErr) throw v;
    return v;
  }
  function name(id, missing) {
    const key = String(id).toLowerCase(), d = model.defs.get(key);
    if (!d) shFail(missing || '#NAME?');
    if (d.kind === 'input') return shTyped(live && live.has(key) ? live.get(key) : d.def);
    return once('n:' + key, () => ev(cdTree(d.src), null));
  }
  function table(key) { return model.tables.get(String(key).toLowerCase()) || shFail('#REF!'); }
  function cell(key, r, c) {
    const g = table(key).grid;
    if (r < 0 || r >= g.length || c < 0 || c >= g[r].length) shFail('#REF!');
    const s = g[r][c] || '';
    if (!cdIsFormula(s)) return shTyped(s.replace(/^\\=/, '='));
    return once(`c:${key}:${r}:${c}`, () => ev(cdTree(cdSplitFmt(s.slice(1)).src), key));
  }
  function range(key, r1, c1, r2, c2) {
    const out = [];
    for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
      try { out.push(cell(key, r, c)); } catch (e) { if (!(e instanceof ShErr)) throw e; out.push(e); }
    }
    return out;
  }
  // B:B — what is typed under the header, without the formulas (as in sheet.js).
  function cols(key, c1, c2) {
    const g = table(key).grid, out = [];
    for (let r = 1; r < g.length; r++) for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
      const s = g[r][c] || '';
      out.push(cdIsFormula(s) ? null : shTyped(s));
    }
    return out;
  }
  function xref(args) {
    const [tab, a, b] = args.map(x => x && x.t === 'val' ? String(x.v) : '');
    const ca = a.match(SH_CELL_RE), cb = b && b.match(SH_CELL_RE);
    const ka = a.match(SH_COL_RE), kb = b && b.match(SH_COL_RE);
    if (!b && ca) return cell(tab, +ca[2] - 1, shColIndex(ca[1]));
    if (!b && ka) return cols(tab, shColIndex(ka[1]), shColIndex(ka[1]));
    if (ca && cb) return range(tab, +ca[2] - 1, shColIndex(ca[1]), +cb[2] - 1, shColIndex(cb[1]));
    if (ka && kb) return cols(tab, shColIndex(ka[1]), shColIndex(kb[1]));
    return shFail('#REF!');
  }
  function ev(n, tab) {
    const E = a => ev(a, tab);
    switch (n.t) {
      case 'val': return n.v;
      // Outside a table "n2" is a name that looks like a cell.
      case 'ref': return tab ? cell(tab, n.r, n.c) : name(shColName(n.c) + (n.r + 1), '#REF!');
      case 'range': return tab ? range(tab, n.r1, n.c1, n.r2, n.c2) : shFail('#REF!');
      case 'cols': return tab ? cols(tab, n.c1, n.c2) : shFail('#REF!');
      case 'name': return name(n.v);
      case 'neg': {
        const x = shOperand(E(n.a));
        if (shIsDate(x)) shFail('#VALUE!');
        return x instanceof ShTime ? shDur(-x.ms) : -x;
      }
      case 'pct': return shNum(E(n.a)) / 100;
      case 'fn': {
        if (n.name === 'CD_CELLS') return xref(n.args);
        const f = SH_FN[n.name];
        return f ? f(n.args, E) : shFail('#NAME?');
      }
      case 'bin': {
        const a = E(n.a), b = E(n.b);
        switch (n.op) {
          case '+': return shAdd(a, b, 1);
          case '-': return shAdd(a, b, -1);
          case '*': return shMul(a, b);
          case '/': return shDiv(a, b);
          case '^': return Math.pow(shNum(a), shNum(b));
          case '&': return shStr(a) + shStr(b);
          default: return shCompare(a, b, n.op);
        }
      }
    }
    return shFail('#ERR!');
  }
  // One calc as shown: { text, err }.
  function show(calc) {
    try {
      let v;
      if (calc.tab != null) v = cell(calc.tab, calc.r, calc.c);
      else { v = ev(cdTree(calc.src), null); if (Array.isArray(v)) shFail('#VALUE!'); }
      return { text: cdValueText(v, calc.fmt) };
    } catch (e) {
      if (!(e instanceof ShErr)) throw e;
      return { text: e.code, err: e.code };
    }
  }
  return { show };
}

// A number in the UI language's way (1.020,00 / 1,020.00), the minus as "−".
function cdNum(n, fmt) {
  if (!isFinite(n)) shFail('#NUM!');
  const pct = fmt.unit === '%';
  const x = +(pct ? n * 100 : n).toPrecision(12);
  const dec = fmt.dec != null ? fmt.dec : fmt.unit ? 2 : null;
  const s = x.toLocaleString(typeof UI !== 'undefined' && UI === 'en' ? 'en-US' : 'ro-RO',
    dec == null ? { maximumFractionDigits: 10 } : { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return s.replace(/^-/, '−') + (pct ? '%' : fmt.unit ? ' ' + fmt.unit : '');
}
function cdValueText(v, fmt) {
  if (v instanceof ShErr) throw v;
  if (typeof v === 'number') return cdNum(v, fmt || cdFmt(''));
  if (v instanceof ShTime) return shTimeText(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (v == null) return '';
  if (Array.isArray(v)) shFail('#VALUE!');
  return String(v);
}

/* ── HTML ── */
const cdModels = new Map();   // data-cd-key → model, for the live fields
const cdLive = new Map();     // data-cd-key → Map(lower name → { def, text })

function cdCalcHtml(R, calc) {
  const k = R.model.calcs.push(calc) - 1, r = R.engine.show(calc);
  const why = r.err ? ' — ' + t(SH_ERR_TIP[r.err]) : '';
  return `<span class="cd-calc${r.err ? ' cd-err' : ''}" data-cdk="${k}" title="${attrEsc(calc.title + why)}">${attrEsc(r.text)}</span>`;
}
// Inline text: {= … } first (set aside), then the toolbar's colour spans and the preview's
// own inline rules and equations.
function cdInline(raw, R) {
  const parts = [];
  const s = String(raw || '').replace(CD_TPL_RE, (m, inner) => {
    const f = cdSplitFmt(inner);
    parts.push(cdCalcHtml(R, { src: f.src, fmt: f.fmt, title: '=' + f.src }));
    return '\u0001' + (parts.length - 1) + '\u0001';
  });
  const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');   // as parseMarkdown escapes
  return applyInline(mdRestoreSpans(esc), R.opts).replace(/\u0001(\d+)\u0001/g, (m, k) => parts[+k] || '');
}
const cdLines = (raw, R) => String(raw).split('\n').map(l => cdInline(l, R)).join('<br>');

function cdTableHtml(tb, R) {
  const rows = tb.rows, n = Math.max(0, ...rows.map(r => r.cells.length));
  const align = [];
  for (let c = 0; c < n; c++) {
    let numeric = rows.length > 1;
    for (let r = 1; r < rows.length; r++) {
      const s = rows[r].cells[c] || '';
      if (s && !cdIsFormula(s) && typeof shTyped(s) !== 'number') numeric = false;
    }
    align.push(tb.align[c] || (numeric ? 'right' : ''));
  }
  const cellHtml = (s, r, c) => {
    if (!cdIsFormula(s)) return cdInline(s.replace(/^\\=/, '='), R);
    return cdCalcHtml(R, { tab: tb.key, r, c, fmt: cdSplitFmt(s.slice(1)).fmt, title: shColName(c) + (r + 1) + ' ' + s });
  };
  const row = (cells, r, tag, cls) => `<tr${cls ? ` class="${cls}"` : ''}>` + Array.from({ length: n }, (_, c) =>
    `<${tag}${align[c] ? ` style="text-align:${align[c]}"` : ''}>${cellHtml(cells[c] || '', r, c)}</${tag}>`).join('') + '</tr>';
  const head = rows.length ? `<thead>${row(rows[0].cells, 0, 'th', '')}</thead>` : '';
  const body = rows.slice(1).map((rw, i) => row(rw.cells, i + 1, 'td', rw.hi ? 'cd-hi' : '')).join('');
  return `<div class="cd-tablewrap"><table class="cd-table">${head}<tbody>${body}</tbody></table></div>`;
}

function cdCardHtml(card, R) {
  const hasInputs = card.blocks.some(b => b.t === 'inputs');
  const flush = card.blocks.length === 1 && card.blocks[0].t === 'table' && !card.caption;
  const cls = ['cd-card', card.solid ? 'cd-solid' : '', card.wide ? 'cd-wide' : '', flush ? 'cd-flush' : ''].filter(Boolean).join(' ');
  let h = `<section class="${cls}" style="--cd:${card.color};--cd-on:${cdOn(card.color)}"${card.id ? ` data-cd-id="${attrEsc(card.id)}"` : ''}>`;
  if (hasInputs && !R.forExport) h += `<button type="button" class="cd-reset" data-i="cdReset" data-i-title="cdResetTip" title="${attrEsc(t('cdResetTip'))}">${attrEsc(t('cdReset'))}</button>`;
  if (card.caption) h += `<div class="cd-cap">${cdInline(card.caption, R)}</div>`;
  for (const b of card.blocks) {
    if (b.t === 'title') h += `<div class="cd-title cd-title-${b.level}">${cdInline(b.text, R)}</div>`;
    else if (b.t === 'p') h += `<div class="cd-p">${cdLines(b.text, R)}</div>`;
    else if (b.t === 'note') h += `<div class="cd-note">${cdLines(b.text, R)}</div>`;
    else if (b.t === 'rule') h += '<hr class="cd-rule">';
    else if (b.t === 'math') h += `<div class="md-math cd-math">${mathToMathML(b.tex, true)}</div>`;
    else if (b.t === 'list') h += `<ul class="cd-list">${b.items.map(it => `<li>${cdInline(it, R)}</li>`).join('')}</ul>`;
    else if (b.t === 'table') h += cdTableHtml(b, R);
    else if (b.t === 'inputs') h += '<div class="cd-fields">' + b.items.map(it => {
      const lv = R.live.get(it.name.toLowerCase());
      return `<label class="cd-field"><span class="cd-field-l">${cdInline(it.label, R)}</span>` +
        `<input type="text" class="cd-input" inputmode="decimal" spellcheck="false" autocomplete="off" data-cd-name="${attrEsc(it.name)}" data-cd-def="${attrEsc(it.def)}" value="${attrEsc(lv == null ? it.def : lv)}"${R.forExport ? ' readonly' : ''}></label>`;
    }).join('') + '</div>';
    else if (b.t === 'tiles') h += '<div class="cd-tiles">' + b.items.map(it => {
      const big = it.name ? cdCalcHtml(R, { src: it.name, fmt: it.fmt, title: '=' + it.name + ' = ' + R.model.defs.get(it.name.toLowerCase()).src }) : cdInline(it.big, R);
      return `<div class="cd-tile"${it.color ? ` style="--cd-v:${it.color}"` : ''}>` +
        (it.label ? `<div class="cd-tile-l">${cdInline(it.label, R)}</div>` : '') +
        `<div class="cd-tile-v">${big}</div>` +
        (it.note ? `<div class="cd-tile-n">${cdInline(it.note, R)}</div>` : '') + '</div>';
    }).join('') + '</div>';
  }
  return h + '</section>';
}

// The live text typed in a block's fields, kept while each field's default is unchanged.
function cdLiveFor(key, model) {
  const out = new Map(), kept = cdLive.get(key);
  if (!kept) return out;
  kept.forEach((v, name) => {
    const d = model.defs.get(name);
    if (d && d.kind === 'input' && d.def === v.def) out.set(name, v.text);
  });
  return out;
}

/* The cards grid of a block: key names it for the live fields ('' in the HTML export,
   where the fields are read-only and show the block's own values). */
function cdHtml(text, key, opts) {
  const forExport = !!(opts && opts.forExport);
  const model = cdParse(text);
  if (!model.cards.length) return `<p class="dg-empty">${dgEsc(t('dgEmpty'))}</p>`;
  const live = key ? cdLiveFor(key, model) : new Map();
  const R = { model, live, opts, forExport, engine: cdEngine(model, live) };
  const cols = model.columns ? ` style="--cd-cols:${model.columns}"` : '';
  const html = `<div class="md-cards${model.columns ? ' cd-cols' : ''}"${cols}${key ? ` data-cd-key="${attrEsc(key)}"` : ''}>` +
    model.cards.map(c => cdCardHtml(c, R)).join('') + '</div>';
  if (key) {
    cdModels.delete(key); cdModels.set(key, model);
    if (cdModels.size > 60) cdModels.delete(cdModels.keys().next().value);
  }
  return html;
}

// Called by renderDiagramBlock: the figure, with ✎ Edit under the cards (no downloads).
function cdBlockHtml(text, lineIdx, opts) {
  const forExport = !!(opts && opts.forExport);
  let html = `<figure class="md-diagram md-diagram-cards"${forExport ? '' : ` data-line="${lineIdx}"`}>` + cdHtml(text, forExport ? '' : 'p' + lineIdx, opts);
  if (!forExport) html += `<div class="dg-actions"><button type="button" class="dg-edit" data-i="dgEdit" data-i-title="cdEditTip" title="${dgEsc(t('cdEditTip'))}">${dgEsc(t('dgEdit'))}</button></div>`;
  return html + '</figure>';
}

/* ── Live fields: typing recomputes every value of the block in place ── */
function cdRecalc(root) {
  const model = cdModels.get(root.dataset.cdKey);
  if (!model) return;
  const live = new Map();
  root.querySelectorAll('.cd-input').forEach(inp => live.set(inp.dataset.cdName.toLowerCase(), inp.value));
  const engine = cdEngine(model, live);
  root.querySelectorAll('[data-cdk]').forEach(el => {
    const calc = model.calcs[+el.dataset.cdk];
    if (!calc) return;
    const r = engine.show(calc);
    el.textContent = r.text;
    el.classList.toggle('cd-err', !!r.err);
    el.title = calc.title + (r.err ? ' — ' + t(SH_ERR_TIP[r.err]) : '');
  });
}
function cdRemember(root, inp) {
  const key = root.dataset.cdKey, name = inp.dataset.cdName.toLowerCase();
  if (!cdLive.has(key)) cdLive.set(key, new Map());
  if (inp.value === inp.dataset.cdDef) cdLive.get(key).delete(name);
  else cdLive.get(key).set(name, { def: inp.dataset.cdDef, text: inp.value });
}
document.addEventListener('input', e => {
  const inp = e.target.closest && e.target.closest('.cd-input');
  const root = inp && inp.closest('[data-cd-key]');
  if (!root || inp.readOnly) return;
  cdRemember(root, inp);
  cdRecalc(root);
});
// ↺ puts the card's fields back to the values written in the block.
document.addEventListener('click', e => {
  const btn = e.target.closest && e.target.closest('.cd-reset');
  const root = btn && btn.closest('[data-cd-key]');
  if (!root) return;
  e.preventDefault();
  btn.closest('.cd-card').querySelectorAll('.cd-input').forEach(inp => { inp.value = inp.dataset.cdDef; cdRemember(root, inp); });
  cdRecalc(root);
});
