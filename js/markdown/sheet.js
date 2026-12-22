/* Formulas in table cells, the way a spreadsheet has them — docs/FEATURES.md § Y.

     | Produs | Cantitate | Preț | Total       |
     |--------|-----------|------|-------------|
     | Mere   | 3         | 2.5  | =B2*C2      |
     | Pere   | 2         | 4    | =B3*C3      |
     | Total  |           |      | =SUM(D2:D3) |

   A cell that starts with "=" is a formula; the preview shows its result and
   keeps the formula in the cell's tooltip. Columns are letters (A is the
   first), rows are numbers with the header as row 1, like a sheet pasted
   with its header. The source stays the formula, so the table still reads,
   edits and copies the way any table does.

   Dates and times are values of their own (ShTime), so they subtract, add
   and sum the way they read:

     | Început          | Sfârșit          | Durată  |
     |------------------|------------------|---------|
     | 2026-12-01 08:30 | 2026-12-01 17:15 | =B2-A2  |   → 8:45
     | 2026-12-01       | 2026-12-25       | =B3-A3  |   → 24 (days)

   Loaded right after markdown.js and math.js; markdown.js's flushTable()
   calls shTable(). calc.js runs the same engine over a ```calc block, with
   its $variables (shSheet, shParse's calc flag). */

// One error value. Thrown through the evaluator and caught per cell, so an
// error in a referenced cell shows in every cell that uses it.
function ShErr(code) { this.code = code; }
const SH_ERR_TIP = { '#DIV/0!': 'calcErrDiv', '#REF!': 'calcErrRef', '#NAME?': 'calcErrName',
  '#VALUE!': 'calcErrValue', '#NUM!': 'calcErrNum', '#CIRC!': 'calcErrCirc', '#ERR!': 'calcErrSyntax' };
const shFail = code => { throw new ShErr(code); };

/* A date ('date'), a date with a time ('dt'), or a time with no date
   ('time': a time of day, which is also a length of time — "9:00" is nine
   hours after midnight). ms counts from 1970-01-01 00:00 for the first two,
   from zero for a time. Every date is read and written in UTC, so a day is
   always 24 hours and a summer-time change never moves a difference. */
function ShTime(ms, kind) { this.ms = ms; this.kind = kind; }
const SH_DAY = 86400000;
const shDur = ms => new ShTime(ms, 'time');
// A moment: still a plain date when it was one and no time of day was added.
const shAt = (ms, wasDate) => {
  const r = Math.round(ms / 1000) * 1000;
  return new ShTime(ms, wasDate && ((r % SH_DAY) + SH_DAY) % SH_DAY === 0 ? 'date' : 'dt');
};
const shIsDate = v => v instanceof ShTime && v.kind !== 'time';

// "=" then anything but "=" or ">", so "==" and "=> next" stay text.
const SH_FORMULA_RE = /^=(?![=>])\s*\S/;
// A typed number: an optional short prefix ("€", "lei "), the number with a
// point or a comma, then "%" or a short unit ("12 kg"). Thousands separators
// are not read.
const SH_NUM_RE = /^([^\d\s+\-.,%]{1,4}\s?)?([-+]?\d+(?:([.,])\d+)?)\s*(%|[^\d\s]{1,4})?$/;
// A typed date: "2026-11-08", "08.11.2026" or "08/11/2026" (day first), with
// the calendar's "@" allowed in front and a time after it ("10:28", "10:28:05").
const SH_DATE_RE = /^@?(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})([./])(\d{1,2})\5(\d{4}))(?:[ T]+(\d{1,2}):([0-5]\d)(?::([0-5]\d))?)?$/;
// A typed time or length of time: "7:30", "51:15", "-0:45", "1:02:03".
const SH_CLOCK_RE = /^(-)?(\d+):([0-5]\d)(?::([0-5]\d))?$/;
// A time range, as the preview's ⏱ reads it: "9:00 - 17:30" is 8:30, and an
// end before the start is past midnight ("22:00 - 6:00" is 8:00).
const SH_SPAN_RE = /^([01]?\d|2[0-3]):([0-5]\d)\s*-\s*([01]?\d|2[0-3]):([0-5]\d)$/;

const shColName = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
const shColIndex = s => { s = s.toUpperCase(); return s.length === 1 ? s.charCodeAt(0) - 65 : (s.charCodeAt(0) - 64) * 26 + s.charCodeAt(1) - 65; };

// The date as ms, or null when there is no such day ("31.02.2026").
function shDateMs(y, mo, d, h, mi, s) {
  const ms = Date.UTC(y, mo - 1, d, h, mi, s), t = new Date(ms);
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d && h < 24 ? ms : null;
}
function shTimeOf(s) {
  let m = s.match(SH_DATE_RE);
  if (m) {
    const ms = shDateMs(+(m[1] || m[7]), +(m[2] || m[6]), +(m[3] || m[4]), +(m[8] || 0), +(m[9] || 0), +(m[10] || 0));
    return ms === null ? null : new ShTime(ms, m[8] !== undefined ? 'dt' : 'date');
  }
  if ((m = s.match(SH_SPAN_RE))) {
    const a = (+m[1] * 60 + +m[2]) * 60000;
    let b = (+m[3] * 60 + +m[4]) * 60000;
    if (b < a) b += SH_DAY;
    return shDur(b - a);
  }
  if ((m = s.match(SH_CLOCK_RE))) {
    const ms = ((+m[2] * 60 + +m[3]) * 60 + +(m[4] || 0)) * 1000;
    return shDur(m[1] ? -ms : ms);
  }
  return null;
}

// The value a typed (not computed) cell holds: a number, a date or time, a
// string, or null.
function shTyped(text) {
  const plain = text.replace(/^[*_`~]+|[*_`~]+$/g, '').trim();
  if (!plain) return null;
  const tm = shTimeOf(plain);
  if (tm) return tm;
  const m = plain.match(SH_NUM_RE);
  if (!m) return plain;
  const n = parseFloat(m[2].replace(',', '.'));
  return m[4] === '%' ? n / 100 : n;
}

/* ── Reading the formula ── */

// A variable of a ```calc block, "$name"; the letters may have diacritics.
const SH_VAR_RE = /^\$([\p{L}_][\p{L}\p{N}_]*)/u;
const shVarKey = name => name.normalize('NFC').toLowerCase();

// calc: the formula belongs to a ```calc block — "$name" is a variable there
// (not a column), and && || ! are read as AND OR NOT.
function shTokens(src, calc) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    let m;
    const rest = src.slice(i);
    if ((m = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?/.exec(rest))) { out.push({ k: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
    if (ch === '"') {
      let j = i + 1, s = '';
      for (;;) {
        if (j >= src.length) shFail('#ERR!');
        if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue; } break; }
        s += src[j++];
      }
      out.push({ k: 'str', v: s }); i = j + 1; continue;
    }
    if (calc && (m = SH_VAR_RE.exec(rest))) { out.push({ k: 'var', v: shVarKey(m[1]) }); i += m[0].length; continue; }
    if (calc && (m = /^(?:&&|\|\||!(?!=))/.exec(rest))) { out.push({ k: 'op', v: { '&&': 'AND', '||': 'OR', '!': 'NOT' }[m[0]] }); i += m[0].length; continue; }
    if ((m = /^\$?[A-Za-z_][A-Za-z0-9_.]*(?:\$\d+)?/.exec(rest))) { out.push({ k: 'id', v: m[0] }); i += m[0].length; continue; }
    if ((m = /^(?:<=|>=|<>|!=|[-+*/^%&=<>(),;:×÷≤≥≠])/.exec(rest))) {
      const op = { '!=': '<>', '≠': '<>', '≤': '<=', '≥': '>=', '×': '*', '÷': '/', ';': ',' }[m[0]] || m[0];
      out.push({ k: 'op', v: op }); i += m[0].length; continue;
    }
    shFail('#ERR!');
  }
  return out;
}

const SH_CELL_RE = /^\$?([A-Za-z]{1,2})\$?(\d+)$/;
const SH_COL_RE = /^\$?([A-Za-z]{1,2})$/;

// Recursive descent, Excel's precedence: comparison < & < + - < * / < ^ <
// a leading minus < %. In a ```calc block (calc) OR < AND < NOT come below
// the comparisons: $a > 1 AND $b > 1.
function shParse(src, calc) {
  const toks = shTokens(src, calc);
  let p = 0;
  const peek = v => toks[p] && toks[p].k === 'op' && toks[p].v === v;
  const take = v => (peek(v) ? (p++, true) : false);
  const need = v => { if (!take(v)) shFail('#ERR!'); };
  const binary = (next, ops) => () => {
    let a = next();
    for (;;) {
      const op = ops.find(o => peek(o));
      if (!op) return a;
      p++;
      a = { t: 'bin', op, a, b: next() };
    }
  };
  function primary() {
    const tk = toks[p++];
    if (!tk) shFail('#ERR!');
    if (tk.k === 'num') return { t: 'val', v: tk.v };
    if (tk.k === 'str') return { t: 'val', v: tk.v };
    if (tk.k === 'var') return { t: 'var', v: tk.v };
    if (tk.k === 'op') {
      if (tk.v === '(') { const e = expr(); need(')'); return e; }
      shFail('#ERR!');
    }
    const id = tk.v;
    if (peek('(')) {
      p++;
      const args = [];
      if (!take(')')) {
        do args.push(peek(',') || peek(')') ? { t: 'val', v: null } : expr()); while (take(','));
        need(')');
      }
      return { t: 'fn', name: id.toUpperCase(), args };
    }
    const up = id.toUpperCase();
    if (up === 'TRUE' || up === 'FALSE') return { t: 'val', v: up === 'TRUE' };
    if (take(':')) {
      const end = toks[p++];
      const a = id.match(SH_CELL_RE), b = end && end.k === 'id' && end.v.match(SH_CELL_RE);
      if (a && b) return { t: 'range', c1: shColIndex(a[1]), r1: +a[2] - 1, c2: shColIndex(b[1]), r2: +b[2] - 1 };
      const ca = id.match(SH_COL_RE), cb = end && end.k === 'id' && end.v.match(SH_COL_RE);
      if (ca && cb) return { t: 'cols', c1: shColIndex(ca[1]), c2: shColIndex(cb[1]) };
      shFail('#ERR!');
    }
    const c = id.match(SH_CELL_RE);
    if (c) return { t: 'ref', c: shColIndex(c[1]), r: +c[2] - 1 };
    return { t: 'name', v: id };
  }
  function percent() { let a = primary(); while (take('%')) a = { t: 'pct', a }; return a; }
  function unary() {
    if (take('-')) return { t: 'neg', a: unary() };
    if (take('+')) return unary();
    return percent();
  }
  const power = binary(unary, ['^']);
  const product = binary(power, ['*', '/']);
  const sum = binary(product, ['+', '-']);
  const concat = binary(sum, ['&']);
  const compare = binary(concat, ['<=', '>=', '<>', '=', '<', '>']);
  const takeWord = w => {
    const tk = toks[p];
    if (!tk || !(peek(w) || (tk.k === 'id' && tk.v.toUpperCase() === w))) return false;
    p++;
    return true;
  };
  function not() {
    const call = toks[p] && toks[p].k === 'id' && toks[p + 1] && toks[p + 1].v === '(';   // NOT(…), the function
    return !call && takeWord('NOT') ? { t: 'fn', name: 'NOT', args: [not()] } : compare();
  }
  const logic = (next, w) => () => {
    let a = next();
    while (takeWord(w)) a = { t: 'fn', name: w, args: [a, next()] };
    return a;
  };
  const expr = calc ? logic(logic(not, 'AND'), 'OR') : compare;
  const tree = expr();
  if (p < toks.length) shFail('#ERR!');
  return tree;
}

/* ── Values ── */

// How results are written: the table's decimal mark and date shape, set by
// shTable() for the table it is working out.
let shFmt = { dec: '.', date: '-' };

// A value for arithmetic: a number or a ShTime. Text that reads as one counts,
// so ="2026-12-25"-TODAY() works.
function shOperand(v) {
  if (v instanceof ShErr) throw v;
  if (v instanceof ShTime || typeof v === 'number') return v;
  if (v === null || v === '') return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (Array.isArray(v)) shFail('#VALUE!');
  const x = shTyped(String(v));
  return typeof x === 'number' || x instanceof ShTime ? x : shFail('#VALUE!');
}
function shNum(v) {
  const x = shOperand(v);
  return x instanceof ShTime ? shFail('#VALUE!') : x;
}
function shStr(v) {
  if (v instanceof ShErr) throw v;
  if (v === null) return '';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return shFormat(v);
  if (v instanceof ShTime) return shTimeText(v);
  if (Array.isArray(v)) shFail('#VALUE!');
  return String(v);
}
function shBool(v) {
  if (typeof v === 'string') {
    const up = v.toUpperCase();
    if (up === 'TRUE' || up === 'FALSE') return up === 'TRUE';
  }
  return shNum(v) !== 0;
}
// Twelve significant digits hide the float noise (0.1 + 0.2 is 0.3); the
// decimal mark is the table's own.
function shFormat(n) {
  if (!isFinite(n)) shFail('#NUM!');
  const s = String(+n.toPrecision(12));
  return shFmt.dec === ',' ? s.replace('.', ',') : s;
}
const shP2 = n => String(n).padStart(2, '0');
// A time as hours:minutes, counting past 24 ("37:30"), seconds only when
// there are some; a date in the shape the table's own dates have.
function shTimeText(v) {
  if (!isFinite(v.ms)) shFail('#NUM!');
  if (v.kind === 'time') {
    const s = Math.round(Math.abs(v.ms) / 1000), sec = s % 60;
    return (v.ms < 0 && s ? '-' : '') + Math.floor(s / 3600) + ':' + shP2(Math.floor(s / 60) % 60) + (sec ? ':' + shP2(sec) : '');
  }
  const d = new Date(Math.round(v.ms / 1000) * 1000);
  const y = d.getUTCFullYear(), mo = shP2(d.getUTCMonth() + 1), da = shP2(d.getUTCDate()), sep = shFmt.date;
  const day = sep === '-' ? `${y}-${mo}-${da}` : da + sep + mo + sep + y;
  if (v.kind === 'date') return day;
  return day + ' ' + shP2(d.getUTCHours()) + ':' + shP2(d.getUTCMinutes()) + (d.getUTCSeconds() ? ':' + shP2(d.getUTCSeconds()) : '');
}

/* ── Arithmetic with dates and times ── */

// a + b, or a − b with sign −1. A number beside a date or a time is days, as
// in a spreadsheet: a date + 7 is a week later.
function shAdd(a, b, sign) {
  a = shOperand(a); b = shOperand(b);
  const ta = a instanceof ShTime, tb = b instanceof ShTime;
  if (!ta && !tb) return a + sign * b;
  const bms = tb ? b.ms : b * SH_DAY;
  if (!ta) {                                          // number ± time
    if (b.kind === 'time') return shDur(a * SH_DAY + sign * b.ms);
    return sign > 0 ? shAt(b.ms + a * SH_DAY, b.kind === 'date') : shFail('#VALUE!');
  }
  if (a.kind === 'time') {
    if (!tb || b.kind === 'time') return shDur(a.ms + sign * bms);
    return sign > 0 ? shAt(b.ms + a.ms, b.kind === 'date') : shFail('#VALUE!');
  }
  if (!tb || b.kind === 'time') return shAt(a.ms + sign * bms, a.kind === 'date' && (!tb || b.ms % SH_DAY === 0));
  // date − date: whole days between two plain dates, otherwise a length of time
  if (sign > 0) shFail('#VALUE!');
  return a.kind === 'date' && b.kind === 'date' ? Math.round((a.ms - b.ms) / SH_DAY) : shDur(a.ms - b.ms);
}
function shMul(a, b) {
  a = shOperand(a); b = shOperand(b);
  if (shIsDate(a) || shIsDate(b) || (a instanceof ShTime && b instanceof ShTime)) shFail('#VALUE!');
  if (a instanceof ShTime) return shDur(a.ms * b);
  if (b instanceof ShTime) return shDur(b.ms * a);
  return a * b;
}
// A time ÷ a number is a time; a time ÷ a time is a number ("8:00"/"0:30" is 16).
function shDiv(a, b) {
  a = shOperand(a); b = shOperand(b);
  if (shIsDate(a) || shIsDate(b)) shFail('#VALUE!');
  const d = b instanceof ShTime ? b.ms : b;
  if (d === 0) shFail('#DIV/0!');
  if (a instanceof ShTime) return b instanceof ShTime ? a.ms / d : shDur(a.ms / d);
  return b instanceof ShTime ? shFail('#VALUE!') : a / d;
}
function shCompare(a, b, op) {
  if (Array.isArray(a) || Array.isArray(b)) shFail('#VALUE!');
  if (a instanceof ShErr) throw a;
  if (b instanceof ShErr) throw b;
  // Text against a date or time is read as one first: =A2>"2026-01-01".
  const asTime = x => (typeof x === 'string' ? shTimeOf(x.trim()) || x : x);
  if (a instanceof ShTime || b instanceof ShTime) { a = asTime(a); b = asTime(b); }
  const num = x => typeof x === 'number' || x === null || typeof x === 'boolean';
  let x, y;
  if (a instanceof ShTime && b instanceof ShTime && (a.kind === 'time') === (b.kind === 'time')) { x = a.ms; y = b.ms; }
  else if (num(a) && num(b)) { x = shNum(a); y = shNum(b); }
  else { x = shStr(a).toLowerCase(); y = shStr(b).toLowerCase(); }
  return { '=': x === y, '<>': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[op];
}

/* ── Functions ── */

// The values in a function's arguments: a range gives the numbers, dates and
// times in it (text and empty cells are skipped), a single value must be one.
function shValues(args, ev) {
  const out = [];
  args.forEach(a => {
    const v = ev(a);
    if (Array.isArray(v)) v.forEach(x => { if (x instanceof ShErr) throw x; if (typeof x === 'number' || x instanceof ShTime) out.push(x); });
    else if (v !== null) out.push(shOperand(v));
  });
  return out;
}
const shNumbers = (args, ev) => shValues(args, ev).map(shNum);
// f over the values: numbers give a number, times a time and — when the
// function allows it (MIN, MAX, AVERAGE, MEDIAN) — dates a date. A mix is
// #VALUE!.
function shAgg(vals, f, dates) {
  const times = vals.filter(v => v instanceof ShTime);
  if (!times.length) return f(vals);
  const isDur = times[0].kind === 'time';
  if (times.length !== vals.length || times.some(v => (v.kind === 'time') !== isDur)) shFail('#VALUE!');
  const r = f(times.map(v => v.ms));
  if (isDur) return shDur(r);
  return dates ? shAt(r, times.every(v => v.kind === 'date')) : shFail('#VALUE!');
}
const shList = v => (Array.isArray(v) ? v : [v]);

// ">5", "<>0", ">=2026-01-01", "=mere" or just "mere" / 5 / a date, as
// COUNTIF and SUMIF read them.
function shCriterion(crit) {
  let op = '=', val = crit;
  if (typeof crit === 'string') {
    const m = crit.match(/^(<=|>=|<>|=|<|>)(.*)$/);
    if (m) { op = m[1]; val = m[2]; }
    const n = shTyped(val);
    if (typeof n === 'number' || n instanceof ShTime) val = n;
  }
  const cmp = (n, w) => ({ '=': n === w, '<>': n !== w, '<': n < w, '>': n > w, '<=': n <= w, '>=': n >= w }[op]);
  return x => {
    const k = typeof x === 'string' ? shTyped(x) : x;
    if (val instanceof ShTime) {
      return k instanceof ShTime && (k.kind === 'time') === (val.kind === 'time') ? cmp(k.ms, val.ms) : op === '<>';
    }
    if (typeof val === 'number') return typeof k === 'number' ? cmp(k, val) : op === '<>';
    const a = String(x == null ? '' : x).toLowerCase(), b = String(val).toLowerCase();
    return op === '<>' ? a !== b : op === '=' ? a === b : false;
  };
}

const shRound = (x, d, how) => {
  const f = Math.pow(10, d), y = Math.abs(x) * f;
  const r = how === 'up' ? Math.ceil(y - 1e-9) : how === 'down' ? Math.floor(y + 1e-9) : Math.round(y + 1e-9);
  return Math.sign(x) * r / f;
};

const shDateArg = v => { const x = shOperand(v); return shIsDate(x) ? x : shFail('#VALUE!'); };
const shTimeArg = v => { const x = shOperand(v); return x instanceof ShTime ? x : shFail('#VALUE!'); };
const shDayNo = ms => Math.floor(ms / SH_DAY);          // whole days since 1970
const shYMD = ms => { const d = new Date(ms); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
const shMonthEnd = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();   // m is 1–12
// The same day n months on, or the month's last day when it is shorter.
function shAddMonths(v, n) {
  const [y, m, d] = shYMD(v.ms), tod = ((v.ms % SH_DAY) + SH_DAY) % SH_DAY;
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const ty = t.getUTCFullYear(), tm = t.getUTCMonth() + 1;
  return new ShTime(Date.UTC(ty, tm - 1, Math.min(d, shMonthEnd(ty, tm))) + tod, v.kind);
}
// 0 Sunday … 6 Saturday
const shWeekday = ms => (shDayNo(ms) % 7 + 11) % 7;
const shHolidays = (a, ev) => new Set(a ? shList(ev(a)).filter(shIsDate).map(x => shDayNo(x.ms)) : []);
const shWorkday = (day, hol) => { const w = (day % 7 + 11) % 7; return w !== 0 && w !== 6 && !hol.has(day); };
// Whole months from a to b (a ≤ b), as DATEDIF counts them.
function shMonthsBetween(a, b) {
  const [ay, am, ad] = shYMD(a), [by, bm, bd] = shYMD(b);
  return (by - ay) * 12 + (bm - am) - (bd < ad ? 1 : 0);
}
const shNow = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes(), n.getSeconds()); };

// Each function gets its argument trees and the evaluator, so IF and
// IFERROR only work out the branch they use.
const SH_FN = {
  SUM: (a, ev) => shAgg(shValues(a, ev), n => n.reduce((s, x) => s + x, 0)),
  PRODUCT: (a, ev) => shNumbers(a, ev).reduce((s, x) => s * x, 1),
  AVERAGE: (a, ev) => { const v = shValues(a, ev); return v.length ? shAgg(v, n => n.reduce((s, x) => s + x, 0) / n.length, true) : shFail('#DIV/0!'); },
  MIN: (a, ev) => { const v = shValues(a, ev); return v.length ? shAgg(v, n => Math.min.apply(null, n), true) : 0; },
  MAX: (a, ev) => { const v = shValues(a, ev); return v.length ? shAgg(v, n => Math.max.apply(null, n), true) : 0; },
  MEDIAN: (a, ev) => {
    const v = shValues(a, ev);
    if (!v.length) shFail('#NUM!');
    return shAgg(v, n => {
      n = n.slice().sort((x, y) => x - y);
      const h = n.length >> 1;
      return n.length % 2 ? n[h] : (n[h - 1] + n[h]) / 2;
    }, true);
  },
  COUNT: (a, ev) => a.reduce((s, x) => s + shList(ev(x)).filter(v => typeof v === 'number' || v instanceof ShTime).length, 0),
  COUNTA: (a, ev) => a.reduce((s, x) => s + shList(ev(x)).filter(v => v !== null && v !== '').length, 0),
  COUNTIF: (a, ev) => { const ok = shCriterion(ev(a[1])); return shList(ev(a[0])).filter(ok).length; },
  SUMIF: (a, ev) => {
    const where = shList(ev(a[0])), ok = shCriterion(ev(a[1]));
    const add = a[2] ? shList(ev(a[2])) : where;
    const picked = where.map((x, i) => (ok(x) ? add[i] : null)).filter(v => typeof v === 'number' || v instanceof ShTime);
    return shAgg(picked, n => n.reduce((s, x) => s + x, 0));
  },
  ROUND: (a, ev) => shRound(shNum(ev(a[0])), a[1] ? shNum(ev(a[1])) : 0),
  ROUNDUP: (a, ev) => shRound(shNum(ev(a[0])), a[1] ? shNum(ev(a[1])) : 0, 'up'),
  ROUNDDOWN: (a, ev) => shRound(shNum(ev(a[0])), a[1] ? shNum(ev(a[1])) : 0, 'down'),
  INT: (a, ev) => Math.floor(shNum(ev(a[0]))),
  ABS: (a, ev) => {
    const x = shOperand(ev(a[0]));
    if (shIsDate(x)) shFail('#VALUE!');
    return x instanceof ShTime ? shDur(Math.abs(x.ms)) : Math.abs(x);
  },
  SQRT: (a, ev) => { const x = shNum(ev(a[0])); return x < 0 ? shFail('#NUM!') : Math.sqrt(x); },
  POWER: (a, ev) => Math.pow(shNum(ev(a[0])), shNum(ev(a[1]))),
  // MOD(B2-A2, 1) keeps a night shift positive: "6:00" − "22:00" is 8:00.
  MOD: (a, ev) => {
    const x = shOperand(ev(a[0])), y = shOperand(ev(a[1]));
    if (shIsDate(x) || shIsDate(y)) shFail('#VALUE!');
    const xm = x instanceof ShTime ? x.ms : null, ym = y instanceof ShTime ? y.ms : (xm !== null ? y * SH_DAY : y);
    if (xm === null && y instanceof ShTime) shFail('#VALUE!');
    if (ym === 0) shFail('#DIV/0!');
    const n = xm !== null ? xm : x, r = n - ym * Math.floor(n / ym);
    return xm !== null ? shDur(r) : r;
  },
  EXP: (a, ev) => Math.exp(shNum(ev(a[0]))),
  LN: (a, ev) => { const x = shNum(ev(a[0])); return x <= 0 ? shFail('#NUM!') : Math.log(x); },
  LOG: (a, ev) => {
    const x = shNum(ev(a[0])), b = a[1] ? shNum(ev(a[1])) : 10;
    return x <= 0 || b <= 0 || b === 1 ? shFail('#NUM!') : Math.log(x) / Math.log(b);
  },
  PI: () => Math.PI,
  // Angles in radians, as in a spreadsheet: SIN(RADIANS(30)) is 0.5.
  SIN: (a, ev) => Math.sin(shNum(ev(a[0]))),
  COS: (a, ev) => Math.cos(shNum(ev(a[0]))),
  TAN: (a, ev) => Math.tan(shNum(ev(a[0]))),
  ASIN: (a, ev) => Math.asin(shNum(ev(a[0]))),
  ACOS: (a, ev) => Math.acos(shNum(ev(a[0]))),
  ATAN: (a, ev) => Math.atan(shNum(ev(a[0]))),
  RADIANS: (a, ev) => shNum(ev(a[0])) * Math.PI / 180,
  DEGREES: (a, ev) => shNum(ev(a[0])) * 180 / Math.PI,
  IF: (a, ev) => (shBool(ev(a[0])) ? (a[1] ? ev(a[1]) : true) : (a[2] ? ev(a[2]) : false)),
  IFERROR: (a, ev) => { try { const v = ev(a[0]); if (Array.isArray(v)) shFail('#VALUE!'); return v; } catch (e) { if (e instanceof ShErr) return ev(a[1]); throw e; } },
  AND: (a, ev) => a.every(x => shList(ev(x)).every(shBool)),
  OR: (a, ev) => a.some(x => shList(ev(x)).some(shBool)),
  NOT: (a, ev) => !shBool(ev(a[0])),

  // ── dates and times ──
  TODAY: () => new ShTime(shDayNo(shNow()) * SH_DAY, 'date'),
  NOW: () => new ShTime(shNow(), 'dt'),
  DATE: (a, ev) => shAt(Date.UTC(shNum(ev(a[0])), shNum(ev(a[1])) - 1, shNum(ev(a[2]))), true),
  TIME: (a, ev) => shDur(((shNum(ev(a[0])) * 60 + (a[1] ? shNum(ev(a[1])) : 0)) * 60 + (a[2] ? shNum(ev(a[2])) : 0)) * 1000),
  YEAR: (a, ev) => shYMD(shDateArg(ev(a[0])).ms)[0],
  MONTH: (a, ev) => shYMD(shDateArg(ev(a[0])).ms)[1],
  DAY: (a, ev) => shYMD(shDateArg(ev(a[0])).ms)[2],
  HOUR: (a, ev) => Math.floor((((shTimeArg(ev(a[0])).ms % SH_DAY) + SH_DAY) % SH_DAY) / 3600000),
  MINUTE: (a, ev) => Math.floor((((shTimeArg(ev(a[0])).ms % 3600000) + 3600000) % 3600000) / 60000),
  SECOND: (a, ev) => Math.floor((((shTimeArg(ev(a[0])).ms % 60000) + 60000) % 60000) / 1000),
  // A length of time as a plain number, to multiply by a rate: =HOURS(D2)*40.
  HOURS: (a, ev) => { const x = shOperand(ev(a[0])); return x instanceof ShTime ? (shIsDate(x) ? shFail('#VALUE!') : x.ms / 3600000) : x * 24; },
  MINUTES: (a, ev) => { const x = shOperand(ev(a[0])); return x instanceof ShTime ? (shIsDate(x) ? shFail('#VALUE!') : x.ms / 60000) : x * 1440; },
  // DAYS(end, start): whole days between two dates; DAYS(B2-A2): a length of time in days.
  DAYS: (a, ev) => {
    if (a.length < 2) { const x = shTimeArg(ev(a[0])); return shIsDate(x) ? shFail('#VALUE!') : x.ms / SH_DAY; }
    return shDayNo(shDateArg(ev(a[0])).ms) - shDayNo(shDateArg(ev(a[1])).ms);
  },
  DATEDIF: (a, ev) => {
    const s = shDateArg(ev(a[0])).ms, e = shDateArg(ev(a[1])).ms, unit = shStr(ev(a[2])).toUpperCase();
    if (s > e) shFail('#NUM!');
    const months = shMonthsBetween(s, e);
    switch (unit) {
      case 'D': return shDayNo(e) - shDayNo(s);
      case 'M': return months;
      case 'Y': return Math.floor(months / 12);
      case 'YM': return months % 12;
      case 'MD': return shDayNo(e) - shDayNo(shAddMonths(new ShTime(s, 'date'), months).ms);
      case 'YD': return shDayNo(e) - shDayNo(shAddMonths(new ShTime(s, 'date'), Math.floor(months / 12) * 12).ms);
    }
    return shFail('#NUM!');
  },
  EDATE: (a, ev) => shAddMonths(shDateArg(ev(a[0])), Math.trunc(shNum(ev(a[1])))),
  EOMONTH: (a, ev) => {
    const [y, m] = shYMD(shDateArg(ev(a[0])).ms), t = new Date(Date.UTC(y, m - 1 + Math.trunc(shNum(ev(a[1]))) + 1, 0));
    return new ShTime(t.getTime(), 'date');
  },
  // WEEKDAY(d): 1 Sunday … 7 Saturday; WEEKDAY(d, 2): 1 Monday … 7 Sunday; 3: 0 Monday … 6 Sunday.
  WEEKDAY: (a, ev) => {
    const w = shWeekday(shDateArg(ev(a[0])).ms), type = a[1] ? shNum(ev(a[1])) : 1;
    return type === 2 ? (w + 6) % 7 + 1 : type === 3 ? (w + 6) % 7 : type === 1 ? w + 1 : shFail('#NUM!');
  },
  ISOWEEKNUM: (a, ev) => {
    const day = shDayNo(shDateArg(ev(a[0])).ms), thu = day - (shWeekday(day * SH_DAY) + 6) % 7 + 3;
    const jan1 = shDayNo(Date.UTC(new Date(thu * SH_DAY).getUTCFullYear(), 0, 1));
    return Math.floor((thu - jan1) / 7) + 1;
  },
  // Monday to Friday from start to end, both counted, without the holidays.
  NETWORKDAYS: (a, ev) => {
    let s = shDayNo(shDateArg(ev(a[0])).ms), e = shDayNo(shDateArg(ev(a[1])).ms), sign = 1;
    if (s > e) { [s, e] = [e, s]; sign = -1; }
    if (e - s > 36600) shFail('#NUM!');
    const hol = shHolidays(a[2], ev);
    let n = 0;
    for (let d = s; d <= e; d++) if (shWorkday(d, hol)) n++;
    return sign * n;
  },
  // The working day n working days after (or before) the date.
  WORKDAY: (a, ev) => {
    let d = shDayNo(shDateArg(ev(a[0])).ms), n = Math.trunc(shNum(ev(a[1])));
    if (Math.abs(n) > 26000) shFail('#NUM!');
    const hol = shHolidays(a[2], ev), step = n < 0 ? -1 : 1;
    while (n) { d += step; if (shWorkday(d, hol)) n -= step; }
    return new ShTime(d * SH_DAY, 'date');
  }
};
SH_FN.AVG = SH_FN.AVERAGE;
SH_FN.MEAN = SH_FN.AVERAGE;

/* ── The table ── */

/* grid: rows of cell text as markdown.js's mdTableCells() gives it (still
   HTML-escaped), the header first. Returns null when no cell is a formula;
   otherwise rows of results, one per formula cell (undefined elsewhere):
   { html, text, title, err } — html for the cell, text for the chart. */
function shTable(grid) {
  if (!grid.some(row => row.some(shIsFormula))) return null;
  shSetFmt([].concat(...grid));
  return shSheet(grid).results();
}
const shIsFormula = s => SH_FORMULA_RE.test(s || '');

// The decimal mark of the results — a comma when the numbers typed use one —
// and their dates' shape, from the first date typed. texts: still escaped.
function shSetFmt(texts) {
  shFmt = { dec: '.', date: '' };
  texts.forEach(s => {
    const raw = mdUnescape(s || '').trim();
    const m = raw.match(SH_NUM_RE);
    if (m && m[3] === ',') shFmt.dec = ',';
    const d = !shFmt.date && raw.match(SH_DATE_RE);
    if (d) shFmt.date = d[5] || '-';
  });
  shFmt.date = shFmt.date || '-';
}

/* The evaluator over one table: ev(tree) gives a formula's value, results()
   the rows shTable() returns. vars: a ```calc block's variables, a Map of
   shVarKey(name) → value or ShErr; its cells may use them too. */
function shSheet(grid, vars) {
  const isFormula = shIsFormula;
  const memo = grid.map(row => row.map(() => undefined));
  const busy = new Set();
  const typed = (r, c) => {
    const s = (grid[r] && grid[r][c]) || '';
    return isFormula(s) ? null : shTyped(mdUnescape(s));
  };
  function cell(r, c) {
    if (r < 0 || r >= grid.length || c < 0 || c >= grid[r].length) shFail('#REF!');
    const s = grid[r][c] || '';
    if (!isFormula(s)) return shTyped(mdUnescape(s));
    if (memo[r][c] !== undefined) { if (memo[r][c] instanceof ShErr) throw memo[r][c]; return memo[r][c]; }
    const key = r + ':' + c;
    if (busy.has(key)) shFail('#CIRC!');
    busy.add(key);
    let v;
    try {
      v = ev(shParse(mdUnescape(s).replace(/^=/, ''), !!vars));
      if (Array.isArray(v)) shFail('#VALUE!');
    } catch (e) {
      if (!(e instanceof ShErr)) throw e;
      v = e;
    } finally { busy.delete(key); }
    memo[r][c] = v;
    if (v instanceof ShErr) throw v;
    return v;
  }
  function ev(n) {
    if (!n) shFail('#ERR!');                          // an argument left out: ROUND()
    switch (n.t) {
      case 'val': return n.v;
      case 'var': {
        if (!vars.has(n.v)) shFail('#NAME?');
        const v = vars.get(n.v);
        if (v instanceof ShErr) throw v;
        return v;
      }
      case 'ref': return cell(n.r, n.c);
      case 'range': {
        const out = [];
        const r1 = Math.min(n.r1, n.r2), r2 = Math.max(n.r1, n.r2), c1 = Math.min(n.c1, n.c2), c2 = Math.max(n.c1, n.c2);
        for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
          try { out.push(cell(r, c)); } catch (e) { if (!(e instanceof ShErr)) throw e; out.push(e); }
        }
        return out;
      }
      // "B:B": what is typed down the column under the header, without the
      // formulas, so a total row may sum its own column without counting itself.
      case 'cols': {
        const out = [];
        for (let r = 1; r < grid.length; r++) for (let c = Math.min(n.c1, n.c2); c <= Math.max(n.c1, n.c2); c++) out.push(typed(r, c));
        return out;
      }
      case 'name': shFail('#NAME?'); break;
      case 'neg': {
        const x = shOperand(ev(n.a));
        if (shIsDate(x)) shFail('#VALUE!');
        return x instanceof ShTime ? shDur(-x.ms) : -x;
      }
      case 'pct': return shNum(ev(n.a)) / 100;
      case 'fn': {
        const f = SH_FN[n.name];
        return f ? f(n.args, ev) : shFail('#NAME?');
      }
      case 'bin': {
        const a = ev(n.a), b = ev(n.b);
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
    shFail('#ERR!');
  }

  const results = () => grid.map((row, r) => row.map((s, c) => {
    if (!isFormula(s)) return undefined;
    let v, text;
    try { text = shStr(cell(r, c)); } catch (e) { if (!(e instanceof ShErr)) throw e; v = e; }
    const title = shColName(c) + (r + 1) + ' ' + mdUnescape(s);
    if (v) {
      return { err: v.code, text: v.code, title: title + ' — ' + t(SH_ERR_TIP[v.code]),
        html: `<span class="md-calc-err">${v.code}</span>` };
    }
    return { text, title, html: attrEsc(text) };
  }));
  return { ev, results };
}
