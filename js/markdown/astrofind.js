/* Astrology: when did it happen? The panel of the ◇ modal that looks through the years for the times when
   aspects chosen by hand (Jupiter in Aquarius, at 0°, conjunct Saturn …) held, all of them at once —
   docs/FEATURES.md § U (Astrology). Positions from astrocalc.js, names and the chart's lines from astro.js.

   The search jumps: a body never moves faster than AS_SPEED, so an aspect still 10° away cannot be there
   before 10° / (the two speeds) days. No moment is skipped, save touches shallower than AF_FINE. */
// Degrees a day, at most (measured from 8000 BC, the Moon from 700 BC, to 2100, rounded up).
const AS_SPEED = { sun: 1.03, moon: 15.6, mercury: 2.3, venus: 1.3, mars: 0.83, jupiter: 0.26, saturn: 0.14, uranus: 0.07, neptune: 0.043, pluto: 0.046,
  chiron: 0.16, ceres: 0.49, pallas: 0.65, juno: 0.63, vesta: 0.58, lilith: 0.12, priapus: 0.12, node: 0.28, south: 0.28 };
const AF_FINE = 0.02;   // degrees: the shortest jump

// rows: {a, b, aspect, sign: 0 … 11 or null, deg: 0 … 29 or null}; sign and degree are those of `a`, in `zodiac`.
const afLon = (id, jd) => asLongitude(id, jd + asDeltaT(jd) / 86400);
// How far from exact, signed: it changes sign when the aspect is exact.
function afOff(row, lonA, lonB) {
  const angle = AS_ASPECTS[row.aspect][0];
  return angle === 180 ? asDiff(lonA - lonB, 180) : angle ? Math.abs(asDiff(lonA, lonB)) - angle : asDiff(lonA, lonB);
}
// Do all the rows hold at jd, and for how many days that surely stays so.
function afProbe(rows, orb, jd, zodiac) {
  const known = {}, lon = id => (known[id] === undefined ? (known[id] = afLon(id, jd)) : known[id]);
  let out = 0, still = Infinity;
  const limit = (gap, speed) => {   // gap: degrees outside (> 0) or inside
    if (gap > 0) out = Math.max(out, Math.max(gap, AF_FINE) / speed);
    else still = Math.min(still, Math.max(-gap, AF_FINE) / speed);
  };
  const shift = asShift(zodiac, jd);   // it moves by 0.00004° a day: nothing next to AS_SPEED
  rows.forEach(r => {
    const a = lon(r.a);
    limit(Math.abs(afOff(r, a, lon(r.b))) - orb, AS_SPEED[r.a] + AS_SPEED[r.b]);
    if (r.sign !== null) limit(Math.abs(asDiff(a - shift, r.sign * 30 + (r.deg === null ? 15 : r.deg + 0.5))) - (r.deg === null ? 15 : 0.5), AS_SPEED[r.a]);
  });
  return { on: !out, step: out || still };
}
// The moment between p and q when test() stops being what it is at p, to `fine` days.
function afEdge(p, q, test, fine) {
  const was = test(p);
  while (q - p > fine) { const mid = (p + q) / 2; if (test(mid) === was) p = mid; else q = mid; }
  return (p + q) / 2;
}
// The exact moments of one row between two times, or the closest one: {exact, moments: [{jd, a, b, off}]}; a, b in `zodiac`.
function* afMoments(row, from, to, zodiac) {
  const off = jd => afOff(row, afLon(row.a, jd), afLon(row.b, jd)), speed = AS_SPEED[row.a] + AS_SPEED[row.b], exact = [];
  let jd = from, o = off(jd), best = { jd, off: Math.abs(o), lo: from, hi: from };
  while (jd < to) {
    const next = Math.min(to, jd + Math.max(Math.abs(o), AF_FINE) / speed), n = off(next);
    if ((o < 0) !== (n < 0)) exact.push(afEdge(jd, next, x => off(x) < 0, 0.001 / speed));
    if (best.jd === jd) best.hi = next;
    if (Math.abs(n) < best.off) best = { jd: next, off: Math.abs(n), lo: jd, hi: next };
    jd = next; o = n;
    yield null;
  }
  let { lo, hi } = best;
  if (!exact.length) while (hi - lo > 1e-3) { const d = (hi - lo) / 3; if (Math.abs(off(lo + d)) < Math.abs(off(hi - d))) hi -= d; else lo += d; }
  return { exact: exact.length > 0, moments: (exact.length ? exact : [(lo + hi) / 2]).map(x => ({ jd: x, a: afLon(row.a, x) - asShift(zodiac, x), b: afLon(row.b, x) - asShift(zodiac, x), off: Math.abs(off(x)) })) };
}
// Every time all the rows hold, within orb degrees. Yields {at} while it works and {hit}:
// {from, to, open: [began before, goes on after], rows: [afMoments()]}.
function* afSearch(rows, orb, from, to, zodiac) {
  const on = jd => afProbe(rows, orb, jd, zodiac).on, fine = 0.001 / Math.max(...rows.map(r => AS_SPEED[r.a] + AS_SPEED[r.b]));
  let jd = from, now = afProbe(rows, orb, jd, zodiac), start = now.on ? from : null;
  while (true) {
    const next = Math.min(to, jd + now.step), then = afProbe(rows, orb, next, zodiac);
    if (then.on && !now.on) start = afEdge(jd, next, on, fine);
    const ends = now.on && !then.on;
    if (ends || (then.on && next >= to)) {
      const hit = { from: start, to: ends ? afEdge(jd, next, on, fine) : to, open: [start === from, !ends], rows: [] };
      for (const r of rows) hit.rows.push(yield* afMoments(r, hit.from, hit.to, zodiac));
      yield { hit };
    }
    if (next >= to) return;
    jd = next; now = then;
    yield { at: jd };
  }
}

/* ── The panel ── */
const af = { rows: [{ a: 'jupiter', b: 'saturn', aspect: 'conjunction', sign: null, deg: null }], open: false, run: 0, busy: false, found: null };   // found: {rows, orb, zodiac, hits}
// A date found goes to the transits when the chart has them, else to the chart itself.
const afRing = () => AS_RINGS.find(k => dg.as && dg.as[k] && dg.as[k].type === 'transits') || '';
const afZone = () => (dg.as ? (afRing() ? dg.as[afRing()] : dg.as).zone : AS_ZONE);
function afWhen(jd) {   // on the chart's clock
  const ms = Math.round((jd - 2440587.5) * 1440) * 60000, d = asCalendar(ms + Math.round(asZoneOffset(afZone(), ms) * 60000)), time = `${asTwo(d.h)}:${asTwo(d.mi)}`;
  return { line: `${asStamp(d)} ${time}`, day: asDaySaid(d), time: (d.y < 1 ? '~' : '') + time };
}
// The same body, or two that are opposite by definition: nothing to look for.
const AF_TWINS = { node: 'south', south: 'node', lilith: 'priapus', priapus: 'lilith' };
const afBarred = (a, b) => a === b || AF_TWINS[a] === b;
const afNumber = n => (UI === 'ro' ? n.replace('.', ',') : n);
const afSpot = (id, lon) => { const p = asDeg(lon); return `${asName(id)} ${p.text} ${asName(AS_SIGNS[p.sign])}`; };
const afRowName = r => `${asName(r.a)}${r.sign === null ? '' : ` (${asName(AS_SIGNS[r.sign])}${r.deg === null ? '' : ' ' + r.deg + '°'})`} – ${asName(r.aspect)} – ${asName(r.b)}`;
// One time found: {head, rows: [{name, moments: [{jd, when, note}]}]}. Hours only for the Moon: the others are not known so closely.
function afSay(hit, rows) {
  const moon = rows.some(r => r.a === 'moon' || r.b === 'moon'), when = jd => { const w = afWhen(jd); return w.day + (moon ? ' ' + w.time : ''); };
  const a = when(hit.from), b = when(hit.to);
  return {
    head: a === b && !hit.open[0] && !hit.open[1] ? a : `${hit.open[0] ? '… ' : ''}${a} – ${b}${hit.open[1] ? ' …' : ''}`,
    rows: hit.rows.map((m, i) => ({
      name: rows.length > 1 ? afRowName(rows[i]) : '',
      moments: m.moments.map(x => ({ jd: x.jd, when: when(x.jd),
        note: (m.exact ? t('afExact') : t('afNear', afNumber(x.off.toFixed(2)))) + ' · ' + afSpot(rows[i].a, x.a) + (rows[i].aspect === 'conjunction' && m.exact ? '' : ' – ' + afSpot(rows[i].b, x.b)) }))
    }))
  };
}
function afHitHtml(hit) {
  const s = afSay(hit, af.found.rows);
  return `<li><b>${dgEsc(s.head)}</b>${s.rows.map(r => (r.name ? `<div class="af-name">${dgEsc(r.name)}</div>` : '') +
    r.moments.map(m => `<div><button type="button" class="dg-btn" data-jd="${m.jd}" title="${dgEsc(t('afGo'))}">${dgEsc(m.when)}</button> ${dgEsc(m.note)}</div>`).join('')).join('')}</li>`;
}
function afStatus(at) {
  const n = af.found ? af.found.hits.length : 0;
  const s = af.found && af.found.since, note = s ? t('afSince', [s.ids.map(asName).join(', '), asYearSaid(s.y)]) : '';
  dgEl('af-status').textContent = [note, af.busy ? (at === undefined ? t('asOldLoad') : t('afBusy', asYearSaid(at))) : !af.found || (s && s.never) ? '' : n ? t('afFound', n) : t('afNone', afNumber(String(af.found.orb)))].filter(Boolean).join(' · ');
  dgEl('af-go').textContent = t(af.busy ? 'afStop' : 'afGoFind');
  dgEl('af-copy').hidden = af.busy || !n;
}
function afRows() {
  const option = (v, name, now, off) => `<option value="${v}"${v === String(now) ? ' selected' : ''}${off ? ' disabled' : ''}>${dgEsc(name)}</option>`;
  const pick = (k, key, list) => `<select data-k="${k}" title="${dgEsc(t(key))}" aria-label="${dgEsc(t(key))}">${list}</select>`;
  dgEl('af-rows').innerHTML = af.rows.map((r, i) => `<div class="af-row" data-row="${i}" role="group" aria-label="${dgEsc(t('afRow', i + 1))}">` +
    pick('a', 'afBody', AS_BODIES.map(id => option(id, asName(id), r.a, afBarred(id, r.b))).join('')) +
    pick('sign', 'afSign', option('', t('afAnySign'), r.sign === null ? '' : r.sign) + AS_SIGNS.map((id, k) => option(String(k), asName(id), r.sign)).join('')) +
    (r.sign === null ? '' : pick('deg', 'afDeg', option('', t('afAnyDeg'), r.deg === null ? '' : r.deg) + Array.from({ length: 30 }, (_, k) => option(String(k), k + '°', r.deg)).join(''))) +
    pick('aspect', 'afAspect', Object.keys(AS_ASPECTS).map(id => option(id, asName(id), r.aspect)).join('')) +
    pick('b', 'afBody', AS_BODIES.map(id => option(id, asName(id), r.b, afBarred(id, r.a))).join('')) +
    (af.rows.length > 1 ? `<button type="button" class="dg-btn" data-del title="${dgEsc(t('afDel'))}" aria-label="${dgEsc(t('afDel'))}">×</button>` : '') + '</div>').join('');
}
// The question changed: what was found answers another one.
function afClear() {
  af.run++; af.busy = false; af.found = null;
  dgEl('af-list').innerHTML = '';
  afStatus();
}
function afZodiac() { if (af.found && af.found.zodiac !== dg.as.zodiac) afClear(); }   // from asBarState
function afShow() {   // from dgChrome: another kind of diagram, another language
  const on = dg.kind === 'astro' && af.open;
  dgEl('dg-as-find').hidden = !on;
  dgEl('dg-as-find-btn').setAttribute('aria-pressed', on);
  if (!on) { if (af.busy) afClear(); return; }
  afRows();
  if (af.found) dgEl('af-list').innerHTML = af.found.hits.map(afHitHtml).join('');
  afStatus();
}
// The years a body cannot be looked for: {y: the first year for all of them, ids: the ones that set it}.
function afFirst(rows) {
  const year = id => (id === 'moon' ? AS_MOON_FROM : AS_PLANETS.includes(id) ? AS_FIRST : AS_YEARS[0]);
  const ids = [...new Set(rows.flatMap(r => [r.a, r.b]))], y = Math.max(...ids.map(year));
  return { y, ids: ids.filter(id => year(id) === y) };
}
function afFind() {
  if (af.busy) { af.run++; af.busy = false; afStatus(); return; }
  const field = (id, lo, hi, usual) => { const el = dgEl(id), v = el.value.trim() === '' || !isFinite(el.value) ? usual : Math.min(hi, Math.max(lo, +el.value)); el.value = v; return v; };
  let y1 = Math.round(field('af-from', AS_FIRST - 1, AS_YEARS[1], AS_YEARS[0])) || -1, y2 = Math.round(field('af-to', AS_FIRST - 1, AS_YEARS[1], AS_YEARS[1])) || -1;   // -7 is 7 BC
  if (y1 > y2) [y1, y2] = [y2, y1];
  dgEl('af-from').value = y1; dgEl('af-to').value = y2;
  y1 = asYearOf(y1); y2 = asYearOf(y2);
  const orb = field('af-orb', 0.1, 10, 1);
  afClear();
  const run = af.run, first = afFirst(af.rows);
  af.found = { rows: af.rows.map(r => ({ ...r })), orb, zodiac: dg.as.zodiac, hits: [] };
  if (y1 < first.y) { af.found.since = { ...first, never: y2 < first.y }; y1 = first.y; }
  if (y1 > y2) { afStatus(); return; }
  af.busy = true;
  const search = afSearch(af.found.rows, orb, asDayNumber(y1, 1, 1), asDayNumber(y2, 12, 31), af.found.zodiac);
  let year = y1;
  const slice = () => {   // a little at a time: the page stays alive
    if (run !== af.run) return;
    if (!dg.open) { afClear(); return; }
    const until = performance.now() + 40, fresh = [];
    let s;
    do {
      s = search.next();
      if (s.done) break;
      if (s.value && s.value.hit) fresh.push(s.value.hit);
      else if (s.value) year = asCalendar((s.value.at - 2440587.5) * 86400000).y;
    } while (performance.now() < until);
    af.found.hits.push(...fresh);
    if (fresh.length) dgEl('af-list').insertAdjacentHTML('beforeend', fresh.map(afHitHtml).join(''));
    if (s.done) af.busy = false; else setTimeout(slice, 0);
    afStatus(year);
  };
  if (y1 >= AS_YEARS[0] || asLongReady()) { slice(); return; }
  afStatus();
  asLoadLong().then(() => {
    if (run !== af.run) return;
    if (asLongReady()) { slice(); return; }
    afClear();
    dgEl('af-status').textContent = t('asOldFail');
  });
}
function afCopy() {
  const { rows, hits, zodiac } = af.found;
  const text = [rows.map(afRowName).join(' + ') + (zodiac === 'sidereal' ? ' · ' + t('asSidereal') : ''), '', ...hits.flatMap(h => {
    const s = afSay(h, rows);
    return ['- ' + s.head, ...s.rows.flatMap(r => r.moments.map(m => `  - ${r.name ? r.name + ': ' : ''}${m.when}, ${m.note}`))];
  })].join('\n');
  copyPreviewCode({ textContent: text }, t('afCopied'));
}
function afInit() {
  if (!dgEl('dg-as-find')) return;
  dgEl('dg-as-find-btn').addEventListener('click', () => { af.open = !af.open; afShow(); dgFit(); });
  dgEl('af-rows').addEventListener('change', e => {
    const k = e.target.dataset.k, at = e.target.closest('[data-row]').dataset.row, r = af.rows[at], v = e.target.value;
    r[k] = k === 'sign' || k === 'deg' ? (v === '' ? null : +v) : v;
    if (r.sign === null) r.deg = null;
    afRows(); afClear();
    dgEl('af-rows').querySelector(`[data-row="${at}"] [data-k="${k}"]`).focus();
  });
  dgEl('af-rows').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (!del) return;
    af.rows.splice(+del.closest('[data-row]').dataset.row, 1);
    afRows(); afClear();
    dgEl('af-add').focus();
  });
  // The next aspect starts from the last one's second body, towards a slow planet not chosen yet.
  dgEl('af-add').addEventListener('click', () => {
    const a = af.rows[af.rows.length - 1].b, used = af.rows.flatMap(r => [r.a, r.b]);
    af.rows.push({ a, b: [...AS_PLANETS].reverse().find(id => !used.includes(id)) || AS_BODIES.find(id => !afBarred(id, a)), aspect: 'conjunction', sign: null, deg: null });
    afRows(); afClear();
    dgEl('af-rows').lastElementChild.querySelector('select').focus();
  });
  ['af-from', 'af-to', 'af-orb'].forEach(id => {
    dgEl(id).addEventListener('input', afClear);
    dgEl(id).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!af.busy) afFind(); } });
  });
  dgEl('af-go').addEventListener('click', afFind);
  dgEl('af-copy').addEventListener('click', afCopy);
  dgEl('af-list').addEventListener('click', e => {
    const b = e.target.closest('[data-jd]'), ring = afRing();
    if (!b) return;
    asEdit({ [(ring ? ring + ' ' : '') + 'date']: afWhen(+b.dataset.jd).line });
    if (matchMedia('(max-width: 720px)').matches) { af.open = false; afShow(); }   // there the panel covers the wheel
    dgFit();
  });
}
afInit();
