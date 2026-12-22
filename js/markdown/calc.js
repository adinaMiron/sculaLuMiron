/* The calculator — ```calc blocks — docs/FEATURES.md § Y (Calculator).

     ```calc
     The price of a room
     $tva = 19%
     $lungime = 4,5 m
     $latime = 3 m
     $aria = $lungime * $latime
     = $aria * 45 =
     = IF($aria > 12 AND $lungime < 5, "mare", "mică") =

     | Produs | Bucăți | Preț | Total  |
     |--------|--------|------|--------|
     | Parchet | 14    | 60   | =B2*C2*(1+$tva) |
     = SUM(D2:D2) + $aria =
     ```

   "$name = …" names a value or a formula; a line that starts with "=" is a
   formula, and the preview writes its result after its last "=". The rest is
   text, and a table there has formula cells that may use the names. Lines are
   worked out from top to bottom, so a name holds from its line down, in the
   chapter's later ```calc blocks too, and may be given a new value. The source
   keeps only what was typed.

   The engine is sheet.js's (shParse, shSheet, SH_FN); loaded right after it. */

const CALC_VAR_RE = /^\s*\$([\p{L}_][\p{L}\p{M}\p{N}_]*)\s*=(?!=)\s*(.*)$/u;
const CALC_LINE_RE = /^\s*=(?![=>])\s*(\S.*)$/;
// A value as people type it: "120", "2,5 lei", "€ 3", "19%". Anything else
// that is not a date or a time is a formula ("5*$x", "B2").
const CALC_NUM_RE = /^(?:\p{Sc}\s?|\p{L}{1,4}\s)?[-+]?\d+(?:[.,]\d+)?\s*(?:%|[\p{L}\p{Sc}°²³]{1,4})?$/u;

const calcTrimEq = s => s.replace(/\s*=\s*$/, '').trim();

// The lines (HTML-escaped) as parts: { t: 'var' | 'calc' | 'text' | 'table' | 'gap' }.
function calcParse(lines) {
  const parts = [];
  const isRow = s => /^\s*\|.*\|\s*$/.test(s || '');
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i], line = mdUnescape(raw).normalize('NFC');
    let m;
    if (!line.trim()) { parts.push({ t: 'gap' }); continue; }
    if (isRow(raw) && isRow(lines[i + 1])) {
      const sep = mdTableCells(lines[i + 1].trim());
      if (sep.every(c => /^:?-+:?$/.test(c))) {
        const grid = [mdTableCells(raw.trim())];
        for (i += 2; isRow(lines[i]); i++) grid.push(mdTableCells(lines[i].trim()));
        i--;
        parts.push({ t: 'table', grid, sep });
        continue;
      }
    }
    if ((m = CALC_VAR_RE.exec(line))) {
      const src = calcTrimEq(m[2]);
      parts.push({ t: 'var', name: m[1], src, typed: CALC_NUM_RE.test(src) || !!shTimeOf(src) });
    } else if ((m = CALC_LINE_RE.exec(line)) && calcTrimEq(m[1])) parts.push({ t: 'calc', src: calcTrimEq(m[1]) });
    else parts.push({ t: 'text', raw });
  }
  return parts;
}

// "$a * 2" with its names marked; text in quotes is left as it is.
function calcSrcHtml(src) {
  return src.split(/("(?:[^"]|"")*"|\$[\p{L}_][\p{L}\p{N}_]*)/u).map((s, i) =>
    i % 2 && s[0] === '$' ? `<span class="calc-name">${attrEsc(s)}</span>` : attrEsc(s)).join('');
}

function calcResultHtml(v, src) {
  let err = v instanceof ShErr ? v : null, text;
  if (!err) try { text = shStr(v); } catch (e) { if (!(e instanceof ShErr)) throw e; err = e; }
  return err
    ? `<span class="calc-out md-calc-err" title="${attrEsc(src + ' — ' + t(SH_ERR_TIP[err.code]))}">${err.code}</span>`
    : `<span class="calc-out">${attrEsc(text)}</span>`;
}

// scope: what the chapter's blocks share, one object per parseMarkdown() —
// vars, a Map of shVarKey(name) → value or ShErr, and typed, the typed values.
function calcBlockHtml(lines, opts, scope = { vars: new Map(), typed: [] }) {
  const parts = calcParse(lines);
  // One decimal mark and one date shape for the block's results; the values
  // typed in the blocks above count too, after its own.
  const typed = p => p.t === 'var' && p.typed ? [attrEsc(p.src)] : [];
  shSetFmt([].concat(...parts.map(p => p.t === 'table' ? [].concat(...p.grid) : typed(p)), scope.typed));
  scope.typed.push(...[].concat(...parts.map(typed)));
  const vars = scope.vars;
  let sheet = shSheet([], vars);            // "B2" is a cell of the last table above, in this block
  const work = src => {
    try {
      const tree = shParse(src, true);
      return { v: sheet.ev(tree), plain: tree.t === 'val' };
    } catch (e) { if (!(e instanceof ShErr)) throw e; return { v: e }; }
  };
  const row = (src, out) => `<div class="calc-row">${src}${out ? ` = ${out}` : ''}</div>`;
  const outer = mdDurSink;
  mdDurSink = { min: 0, n: 0 };             // its hours are not the section's
  try {
    const html = parts.map(p => {
      if (p.t === 'gap') return '<div class="calc-gap"></div>';
      if (p.t === 'text') return `<div class="calc-text">${applyInline(p.raw, opts)}</div>`;
      if (p.t === 'table') {
        sheet = shSheet(p.grid, vars);
        return mdTableHtml(p.grid[0], mdTableAligns(p.sep), p.grid.slice(1), sheet.results(), opts).join('');
      }
      if (p.t === 'calc') return row('= ' + calcSrcHtml(p.src), calcResultHtml(work(p.src).v, p.src));
      const r = p.typed ? { v: shTyped(p.src), plain: true } : work(p.src);
      vars.set(shVarKey(p.name), r.v);
      // A typed value is its own result; a range ($x = B2:B5) has none to show.
      const shown = r.plain || Array.isArray(r.v) ? '' : calcResultHtml(r.v, p.src);
      return row(`<span class="calc-name">$${attrEsc(p.name)}</span> = ${calcSrcHtml(p.src)}`, shown);
    }).join('');
    return `<div class="md-calcbox">${html}</div>`;
  } finally { mdDurSink = outer; }
}

// The toolbar's 🧮: an example block, or the selected lines as a block.
function insertCalc() {
  const start = editor.selectionStart, end = editor.selectionEnd;
  const body = editor.value.substring(start, end).replace(/^\n+|\n+$/g, '') || t('calcExample');
  const before = start > 0 && editor.value[start - 1] !== '\n' ? '\n' : '';
  const after = end < editor.value.length && editor.value[end] === '\n' ? '' : '\n';
  insertAtCursor(before + '```calc\n' + body + '\n```' + after);
}
