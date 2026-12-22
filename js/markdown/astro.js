/* Astrology charts — ```astro blocks: the zodiac wheel with its signs, houses, planets, asteroids,
   Lilith, Priapus, the lunar nodes and the aspects between them, for a date, an hour and a place —
   docs/FEATURES.md § U (Astrology). Drawn as SVG through diagram.js (dgParseKind / dgSvgFor); the text
   is the model and the modal's bar rewrites its lines. The positions come from astrocalc.js.

     ```astro
     title Harta mea
     date 1990-05-12 14:30            (or 12.05.1990 14:30; 7 BC: -0007-05-27, 27.05.7 BC; Julian before 15.10.1582)
     zone Europe/Bucharest
     place 44.4268, 26.1025 | București
     houses placidus                  (or whole)
     zodiac sidereal                  (Lahiri; tropical when missing)
     show asteroids, lilith, nodes    (also priapus, angles; all when missing; none)
     aspects trine, square 5          (all six when missing; a number is the orb)
     table off
     sun Leo 12:30 r                  (a position by hand, instead of the computed one)
     name Ana                         (whose chart, when there are two)
     outer synastry                   (or transits, progressions: a second chart in a ring round the first)
     outer date 1988-03-02 09:15      (also outer name, zone, place, sun …)
     third transits                   (a third chart, round the second; the same lines as outer)
     pairs 1-2, 1-3                   (with three charts: between which ones; all when missing; none)
     ```

   No date: an empty wheel (plus positions by hand). A date with no hour or no place: noon, no houses.
   Romanian words work too. Every symbol is a path, so the drawing does not depend on fonts. */

const AS_SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
const AS_POINTS = ['lilith', 'priapus', 'node', 'south'];
const AS_BODIES = [...AS_PLANETS, ...AS_ASTEROIDS, ...AS_POINTS];
const AS_GROUPS = { asteroids: AS_ASTEROIDS, lilith: ['lilith'], priapus: ['priapus'], nodes: ['node', 'south'],
  angles: ['asc', 'mc'] };   // angles: only their aspects; the marks on the wheel belong to the houses
const AS_ELEMENT = ['#C4643C', '#6E9E8A', '#D9A441', '#7A9CC6'];   // fire, earth, air, water
// angle, default orb, colour (document data)
const AS_ASPECTS = {
  conjunction: [0, 8, '#D9A441'], opposition: [180, 8, '#DC2626'], trine: [120, 7, '#3B82F6'],
  square: [90, 7, '#EA580C'], sextile: [60, 5, '#16A34A'], quincunx: [150, 3, '#A855F7']
};
const AS_POINT_ORB = 2;   // the widest orb once an asteroid, Lilith, Priapus or a node takes part
// Between two charts there are twice as many pairs: the widest orb not written in the text, and the one for points.
// Two rings take the tighter of their two.
const AS_OUTER_ORB = { synastry: [5, 1], transits: [2, 1], progressions: [1, 1] };
const AS_RINGS = ['outer', 'third'], AS_PAIRS = ['1-2', '1-3', '2-3'];
const AS_ZONE = 'Europe/Bucharest';
// Every word the text accepts, without diacritics → its name here.
const AS_WORDS = {};
Object.entries({
  sun: 'soare soarele', moon: 'luna', mercury: 'mercur', venus: '', mars: 'marte', jupiter: '', saturn: '', uranus: '', neptune: 'neptun', pluto: 'pluton',
  chiron: '', ceres: '', pallas: 'palas', juno: 'iunona', vesta: '', lilith: '', priapus: 'priap', node: 'north nord nod', south: 'sud',
  aries: 'berbec', taurus: 'taur', gemini: 'gemeni', cancer: 'rac', leo: 'leu', virgo: 'fecioara', libra: 'balanta', scorpio: 'scorpion',
  sagittarius: 'sagetator', capricorn: '', aquarius: 'varsator', pisces: 'pesti',
  conjunction: 'conjunctie', opposition: 'opozitie', trine: 'trigon', square: 'careu cuadratura', sextile: 'sextil', quincunx: 'inconjunct inconjunction inconjunctie quinconx',
  asteroids: 'asteroizi', nodes: 'noduri', asc: 'ascendent', placidus: '', whole: 'semne intregi', tropical: '', sidereal: 'sideral',
  angles: 'unghiuri axe', synastry: 'sinastrie', transits: 'transit tranzite tranzit', progressions: 'progression progresii progresie'
}).forEach(([k, v]) => [k, ...v.split(' ')].forEach(w => { if (w) AS_WORDS[w] = k; }));
const asPlain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const asWord = s => AS_WORDS[asPlain(s)] || '';

/* ── The text ── */
const AS_LINE = {
  title: /^title\s+(.+)$/i, date: /^dat[ea]\s+(.+)$/i, zone: /^(?:zone|fus)\s+(.+)$/i, place: /^(?:place|loc)\s+(.+)$/i,
  houses: /^(?:houses|case)\s+(.+)$/i, show: /^(?:show|arat[aă])\s+(.+)$/i, aspects: /^aspect[se]\s+(.+)$/i, table: /^(?:table|tabel)\s+(on|off|da|nu)$/i,
  name: /^(?:name|nume)\s+(.+)$/i, zodiac: /^zodiac\s+(.+)$/i, pairs: /^(?:pairs|perechi)\s+(.+)$/i
};
const AS_OUTER = /^(?:(outer|exterior)|third|(?:a\s+)?treia)\s+(.+)$/i, AS_OUTER_KEYS = ['name', 'date', 'zone', 'place'];
// A line's ring ('', 'outer', 'third'), key and value: 'date', 'outer date', 'outer' (its kind) …; no key: a position by hand or not understood.
function asSplit(raw) {
  const o = raw.trim().match(AS_OUTER), line = o ? o[2].trim() : raw.trim(), ring = !o ? '' : o[1] ? 'outer' : 'third';
  if (o && AS_OUTER_ORB[asWord(line)]) return { ring, key: ring, v: asWord(line), line };
  const k = (o ? AS_OUTER_KEYS : Object.keys(AS_LINE)).find(x => AS_LINE[x].test(line));
  return { ring, key: k ? (o ? ring + ' ' : '') + k : '', v: k ? line.match(AS_LINE[k])[1].trim() : '', line };
}
const AS_NONE = /^(none|nimic|niciunul)$/i;
// People have no year 0: -7 is 7 BC, astronomical year -6. asYearOf: from the written year, NaN for 0; asYearSaid: 'YYYY', '7 BC', '7 AD'.
const asYearOf = v => (v < 0 ? v + 1 : v || NaN);
const asYearSaid = y => (y < 1 ? t('asBC', 1 - y) : y < 100 ? t('asAD', y) : String(y));
const asTwo = v => String(v).padStart(2, '0');
const asStamp = d => `${d.y < 1 ? '-' : ''}${String(d.y < 1 ? 1 - d.y : d.y).padStart(4, '0')}-${asTwo(d.mo)}-${asTwo(d.d)}`;   // as in the text
const asDaySaid = d => `${asTwo(d.d)}.${asTwo(d.mo)}.${asYearSaid(d.y)}`;
// A positive year has four digits, or three, or its era: '12-05-19' and '12.05.90' are not years of antiquity.
function asDate(s) {
  let m = s.trim().match(/^(-\d{1,4}|\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2}))?$/);
  if (!m && (m = s.trim().match(/^(\d{1,2})\.(\d{1,2})\.(?:(-\d{1,4}|\d{3,4})|(\d{1,4})\s*(?:([îi]\.?\s*Hr\.?|BC)|d\.?\s*Hr\.?|AD))(?:\s+(\d{1,2}):(\d{2}))?$/i)))
    m = [m[0], m[3] || (m[5] ? '-' : '') + m[4], m[2], m[1], m[6], m[7]];
  if (!m) return null;
  const d = { y: asYearOf(+m[1]), mo: +m[2], d: +m[3], h: m[4] == null ? 12 : +m[4], mi: +(m[5] || 0), timed: m[4] != null };
  if (!(d.y >= AS_FIRST && d.y <= AS_YEARS[1]) || d.h > 23 || d.mi > 59) return null;
  const real = asCalendar(asMs(d.y, d.mo, d.d, 0, 0));   // no 31 February, no 10.10.1582
  return real.mo === d.mo && real.d === d.d ? d : null;
}
function asPlace(s) {
  const [at, ...name] = s.split('|'), m = at.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)$/);
  return m && Math.abs(m[1]) < 90 && Math.abs(m[2]) <= 180 ? { lat: +m[1], lon: +m[2], name: name.join('|').trim() } : null;
}
function asHand(line) {   // `sun Leo 12:30 r`
  const m = line.match(/^(.+?)\s+(\p{L}+)\s+(\d{1,2})(?:[:°.](\d{1,2})['′]?)?°?(\s+r)?$/iu);
  if (!m) return null;
  const id = asWord(m[1]), sign = AS_SIGNS.indexOf(asWord(m[2])), deg = +m[3], min = +(m[4] || 0);
  return (id === 'asc' || AS_BODIES.includes(id)) && sign >= 0 && deg < 30 && min < 60 ? { id, lon: sign * 30 + deg + min / 60, retro: !!m[5] } : null;
}
function asParse(text) {
  const m = { title: '', date: null, zone: AS_ZONE, place: null, houses: 'placidus', zodiac: 'tropical', show: new Set(Object.keys(AS_GROUPS)),
    aspects: {}, table: true, name: '', hand: {}, outer: null, third: null, pairs: new Set(AS_PAIRS), extra: [], body: String(text || '') };   // aspects: type → its orb, null = the usual one
  Object.keys(AS_ASPECTS).forEach(k => { m.aspects[k] = null; });
  const chart = ring => m[ring] || (m[ring] = { type: 'synastry', name: '', date: null, zone: '', place: null, hand: {} });
  m.body.split('\n').forEach(raw => {
    const line = raw.trim();
    if (!line) return;
    const { ring, key, v, line: own } = asSplit(line), sub = ring && key.slice(ring.length + 1);
    const items = v ? v.split(',').map(x => x.trim()).filter(Boolean) : [];
    let r;
    if (key === 'title') m.title = v;
    else if (key === 'name') m.name = v;
    else if (ring && key === ring) chart(ring).type = v;
    else if (sub === 'name') chart(ring).name = v;
    else if (sub === 'date' && (r = asDate(v))) chart(ring).date = r;
    else if (sub === 'zone' && asZoneOffset(v, 0) !== null) chart(ring).zone = v;
    else if (sub === 'place' && (r = asPlace(v))) chart(ring).place = r;
    else if (key === 'pairs' && AS_NONE.test(v)) m.pairs = new Set();
    else if (key === 'pairs' && items.every(x => AS_PAIRS.includes(x.replace(/\s*[-–]\s*/, '-')))) m.pairs = new Set(items.map(x => x.replace(/\s*[-–]\s*/, '-')));
    else if (key === 'date' && (r = asDate(v))) m.date = r;
    else if (key === 'zone' && asZoneOffset(v, 0) !== null) m.zone = v;
    else if (key === 'place' && (r = asPlace(v))) m.place = r;
    else if (key === 'houses' && /^(placidus|whole)$/.test(r = asWord(v.split(/\s+/)[0]))) m.houses = r;
    else if (key === 'zodiac' && /^(tropical|sidereal)$/.test(r = asWord(v.replace(/\s*(\(lahiri\)|lahiri)$/i, '')))) m.zodiac = r;
    else if (key === 'table') m.table = /^(on|da)$/i.test(v);
    else if (key === 'show' && AS_NONE.test(v)) m.show = new Set();
    else if (key === 'show' && items.every(x => AS_GROUPS[asWord(x)])) m.show = new Set(items.map(asWord));
    else if (key === 'aspects' && AS_NONE.test(v)) m.aspects = {};
    else if (key === 'aspects' && items.every(x => AS_ASPECTS[asWord(x.replace(/\s+\d+(\.\d+)?$/, ''))])) {
      m.aspects = {};
      items.forEach(x => { const n = x.match(/\s+(\d+(?:\.\d+)?)$/), k = asWord(x.replace(/\s+\d+(\.\d+)?$/, '')); m.aspects[k] = n ? Math.min(15, +n[1]) : null; });
    }
    else if (!key && (r = asHand(own))) (ring ? chart(ring) : m).hand[r.id] = r;
    else m.extra.push(raw);
  });
  AS_RINGS.forEach(k => { if (m[k] && !m[k].zone) m[k].zone = m.zone; });
  return m;
}

/* ── The chart ── */
const asSky = new Map();   // the preview redraws on every key: the last few moments are kept
function asSkyAt(jd) {
  if (!asSky.has(jd)) {
    if (asSky.size > 20) asSky.clear();
    asSky.set(jd, Object.fromEntries(AS_BODIES.filter(id => asHas(id, jd)).map(id => [id, asBody(id, jd)])));
  }
  return asSky.get(jd);
}
// The older years' file came, or could not be read: astrocalc.js.
function asRedraw() {
  updatePreview();
  if (dg.open && dg.kind === 'astro') dgRender();
}
// The moment a chart's sky is for: null without a date.
// Progressions are the first chart's own, carried to `p`'s date: nothing without its birth date.
function asAt(p, m) {
  const jd = p.date ? asJulian(p.date, p.zone) : null, birth = p.type === 'progressions' && m.date ? asJulian(m.date, m.zone) : null;
  return { jd, birth, at: p.type !== 'progressions' ? jd : jd === null || birth === null ? null : asProgressed(birth, jd) };
}
// One moment's bodies and houses. `p`: {date, zone, place, hand}; house: the body's place in its own chart.
// Each body and axis has `lon`, in the chart's zodiac, and `sky`, tropical: in a sidereal chart each moment has its own
// ayanamsa, so angles between two charts are measured on `sky`. A chart by hand with no date takes another chart's.
function asPart(p, m) {
  const { jd, birth, at } = asAt(p, m), moved = p.type === 'progressions', waiting = at !== null && at < AS_OLD && !asLongReady();
  if (waiting && !asLongFailed) asLoadLong();   // draws again when it is here
  const sky = at === null || waiting ? {} : asSkyAt(at), housed = at !== null && at >= AS_OLD && (!moved || birth >= AS_OLD);   // the hour is not known well enough before
  const when = [at, ...[m, m.outer, m.third].map(x => x && asAt(x, m).at)].find(x => x != null), shift = when === undefined ? 0 : asShift(m.zodiac, when);
  const turned = (lon, by) => (by ? asMod(lon + by) : lon);
  let h = null;
  if (housed && moved) { if (m.date.timed && m.place) h = asHousesProgressed(birth, at, m.place.lat, m.place.lon, m.houses); }
  else if (housed && p.date.timed && p.place) h = asHouses(jd, p.place.lat, p.place.lon, m.houses);
  if (h && shift) h = { ...h, asc: turned(h.asc, -shift), mc: turned(h.mc, -shift), cusps: h.system === 'whole' ? asWhole(h.asc - shift) : h.cusps.map(c => turned(c, -shift)) };
  if (p.hand.asc) h = { asc: p.hand.asc.lon, mc: null, system: 'whole', cusps: asWhole(p.hand.asc.lon) };
  const hidden = Object.keys(AS_GROUPS).filter(k => !m.show.has(k)).flatMap(k => AS_GROUPS[k]);
  const bodies = AS_BODIES.filter(id => !hidden.includes(id)).map(id => (p.hand[id] ? { ...p.hand[id], sky: turned(p.hand[id].lon, shift) } : sky[id] && { id, ...sky[id], lon: turned(sky[id].lon, -shift), sky: sky[id].lon })).filter(Boolean)
    .map(b => ({ ...b, house: h ? asHouseOf(h.cusps, b.lon) : null }));
  // The Ascendant and midheaven; a transit has none worth showing.
  const axes = h && p.type !== 'transits' ? [['asc', h.asc], ['mc', h.mc]].filter(a => a[1] !== null).map(([id, lon]) => ({ id, word: id.toUpperCase(), lon, sky: turned(lon, shift) })) : [];
  return { bodies, axes, houses: h, jd, model: p, waiting };
}
// With more charts: `rings`, their bodies in the first one's houses, and the aspects are between charts,
// from the inner of the two (a) to the outer (b); i, j: which charts, 0 the first.
function asChart(m) {
  const c = asPart(m, m), rings = AS_RINGS.filter(k => m[k]).map(k => asPart(m[k], m)), all = [c, ...rings], aspects = [];
  rings.forEach(r => [...r.bodies, ...r.axes].forEach(b => { b.house = c.houses ? asHouseOf(c.houses.cusps, b.lon) : null; }));
  const pairs = !rings.length ? [[0, 0]] : rings.length === 1 ? [[0, 1]] : AS_PAIRS.filter(p => m.pairs.has(p)).map(p => p.split('-').map(n => n - 1));
  const taking = p => (m.show.has('angles') ? [...p.bodies, ...p.axes] : p.bodies), point = b => !b.word && !AS_PLANETS.includes(b.id);
  pairs.forEach(([i, j]) => {
    const kinds = [all[i], all[j]].map(p => AS_OUTER_ORB[p.model.type]).filter(Boolean);
    const widest = rings.length ? Math.min(...kinds.map(k => k[0])) : Infinity, points = rings.length ? Math.min(...kinds.map(k => k[1])) : AS_POINT_ORB;
    taking(all[i]).forEach((a, n) => (i === j ? taking(all[j]).slice(n + 1) : taking(all[j])).forEach(b => {
      if (i === j && ((a.id === 'lilith' && b.id === 'priapus') || (a.id === 'node' && b.id === 'south') || (a.word && b.word))) return;   // opposite by definition; the angles of one chart
      const d = Math.abs(asDiff(a.sky, b.sky)), minor = point(a) || point(b);
      let best = null;
      Object.entries(m.aspects).forEach(([type, own]) => {
        const off = Math.abs(d - AS_ASPECTS[type][0]), orb = own === null ? Math.min(AS_ASPECTS[type][1], widest) : own;
        if (off <= (minor ? Math.min(orb, points) : orb) && (!best || off < best.off)) best = { type, a, b, off, i, j };
      });
      if (best) aspects.push(best);
    }));
  });
  return { ...c, rings, pairs, aspects };
}

/* ── The symbols, on a 24 × 24 field, as strokes ── */
const asRing = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const AS_GLYPH = {
  aries: 'M12 21V9C12 3 5 2 4 7c-.4 2.5 1 4 3 4M12 9c0-6 7-7 8-2 .4 2.5-1 4-3 4',
  taurus: asRing(12, 15.5, 5.5) + 'M5 3c1 5 4 7 7 7s6-2 7-7',
  gemini: 'M5 3c4 2.5 10 2.5 14 0M5 21c4-2.5 10-2.5 14 0M9 4.6v14.8M15 4.6v14.8',
  cancer: asRing(7, 9.5, 3) + asRing(17, 14.5, 3) + 'M4 9.5C5 3 15 3 21 7M20 14.5C19 21 9 21 3 17',
  leo: asRing(7, 14.5, 3) + 'M9.4 12.7C6.5 8 8 3 12.5 3S19 8 16.5 12s-3 9 .5 9c2 0 3-1 3-2.5',
  virgo: 'M3 5c2 0 2.5 1 2.5 3v10M5.5 8c0-4 5-4 5 0v10M10.5 8c0-4 5-4 5 0v9c0 2 1.5 4 4.5 4M15.5 11c2-3 5.5-2 5 1.5S17 19 13 21',
  libra: 'M3 20h18M3 15.5h6c-2-1.2-3-3-3-5a6 6 0 0 1 12 0c0 2-1 3.8-3 5h6',
  scorpio: 'M3 5c2 0 2.5 1 2.5 3v10M5.5 8c0-4 5-4 5 0v10M10.5 8c0-4 5-4 5 0v8.5c0 3 2 3.5 5.5 3M18.5 17l3 2.5-2.5 3',
  sagittarius: 'M4 20L20 4M12 4h8v8M6.5 11.5l6 6',
  capricorn: 'M3 4c2.5 0 3.5 2 3.5 4.5V17M6.5 9c0-6 6-6 6 0v7c0 3-1.5 5-4 5.5' + asRing(16.5, 16, 4),
  aquarius: 'M3 10.5L6.5 6.5l3 4 3.5-4 3 4 3.5-4 2 3M3 17.5l3.5-4 3 4 3.5-4 3 4 3.5-4 2 3',
  pisces: 'M5 3c4 5 4 13 0 18M19 3c-4 5-4 13 0 18M4 12h16',
  sun: asRing(12, 12, 8) + asRing(12, 12, 0.8), moon: 'M15.5 3a9 9 0 1 0 0 18a11 11 0 0 1 0-18',
  mercury: asRing(12, 10, 4.5) + 'M12 14.5V22M8.5 18.5h7M7 1.5c.5 5.3 9.5 5.3 10 0', venus: asRing(12, 7.5, 5.5) + 'M12 13V22M8 17.5h8',
  mars: asRing(10, 14, 6) + 'M14.3 9.7L20 4M15 4h5v5', jupiter: 'M5 6.5c1-5 8-4.5 8 .5 0 4-4 8-8.5 9H20M16.5 4v17',
  saturn: 'M8 2v13M4.5 6h8M8 11.5c2-4 9-3.5 8 1.5-.5 3-3 4-3 6.5 0 2 2 2.5 4 1.5', uranus: 'M6 3v11M18 3v11M6 8.5h12M12 3v12.5' + asRing(12, 18.5, 3),
  neptune: 'M5 4v3a7 7 0 0 0 14 0V4M12 3v18M8 17.5h8', pluto: asRing(12, 5.5, 3) + 'M5.5 5a6.5 6.5 0 0 0 13 0M12 11.5V21.5M8 17h8',
  chiron: asRing(12, 18.5, 3.5) + 'M12 15V2M18 3l-6 5.5 6 5', ceres: 'M8 4a5.3 5.3 0 1 1 1 8.5M12 13v9M8 17.5h8',
  pallas: 'M12 2l5 5.8-5 5.8-5-5.8zM12 13.6V22M8 18h8', juno: 'M12 1.5V22M8 17.5h8M7.5 4l9 5M16.5 4l-9 5M6.5 6.5h11',
  vesta: 'M4 11h3.5l2 9h5l2-9H20M12 15c-5-4 1-6 0-12 4.5 5 4.5 9 0 12', lilith: 'M14.5 2a5.8 5.8 0 1 0 0 11a7 7 0 0 1 0-11M11.5 13.5V22M7.5 18h8',
  priapus: 'M9.5 22a5.8 5.8 0 1 0 0-11a7 7 0 0 1 0 11M12.5 10.5V2M8.5 6h8',
  node: asRing(6, 18, 2.8) + asRing(18, 18, 2.8) + 'M7.5 15.6C1 8 7 3 12 3s11 5 4.5 12.6', south: asRing(6, 6, 2.8) + asRing(18, 6, 2.8) + 'M7.5 8.4C1 16 7 21 12 21s11-5 4.5-12.6',
  conjunction: asRing(8.5, 15.5, 5) + 'M12 12l8-8', opposition: asRing(6.5, 17.5, 3.5) + asRing(17.5, 6.5, 3.5) + 'M9 15l6-6', square: 'M5 5h14v14H5z',
  trine: 'M12 4l9 16H3z', sextile: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', quincunx: 'M4 6h16M5 20l7-14 7 14'
};
// No colour: the theme's text colour (.as-ink).
function asGlyph(id, x, y, size, color) {
  const k = size / 24;
  return `<path class="as-glyph${color ? '' : ' as-ink'}" d="${AS_GLYPH[id]}" transform="translate(${dgF(x - size / 2)} ${dgF(y - size / 2)}) scale(${Math.round(k * 1000) / 1000})" ` +
    `fill="none"${color ? ` stroke="${color}"` : ''} stroke-width="${Math.round(1.7 / k * 10) / 10}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const asName = id => t('asNames')[id] || id.toUpperCase();   // ASC, MC
function asDeg(lon) {   // 12°34' inside its sign
  const v = Math.floor(asMod(lon) * 60 + 1e-6);
  return { sign: Math.floor(v / 1800) % 12, deg: Math.floor(v % 1800 / 60), text: `${Math.floor(v % 1800 / 60)}°${String(v % 60).padStart(2, '0')}'` };
}
// Longitudes pushed apart so the symbols do not overlap; order kept round the circle.
function asSpread(lons, gap) {
  const at = lons.map((lon, i) => ({ i, p: lon })).sort((a, b) => a.p - b.p), n = at.length;
  for (let k = 0; n > 1 && k < 400; k++) {
    let moved = false;
    for (let j = 0; j < n; j++) {
      const a = at[j], b = at[(j + 1) % n], d = b.p + (j === n - 1 ? 360 : 0) - a.p;
      if (d < gap - 0.01) { a.p -= (gap - d) / 2; b.p += (gap - d) / 2; moved = true; }
    }
    if (!moved) break;
  }
  const out = [];
  at.forEach(a => { out[a.i] = a.p; });
  return out;
}

// rings: those of a second and a third chart, round the signs; from: the edge they start on, gap: degrees between symbols.
const AS_R = { rings: [{ from: 300, body: 331, deg: 360, rim: 384, gap: 5.6 }, { from: 384, body: 415, deg: 444, rim: 468, gap: 4.5 }], out: 300, sign: 258, body: 230, deg: 204, house: 146, core: 122 };
function asSvg(m) {
  const c = asChart(m), h = c.houses, R = AS_R, parts = [], b = dgBounds(), two = c.rings.length > 0, edge = two ? R.rings[c.rings.length - 1].rim : R.out;
  const turn = h ? h.asc : 0;   // the Ascendant (or 0° Aries) on the left, the signs counter-clockwise
  const at = (lon, r) => { const a = 180 + lon - turn; return [r * asCos(a), -r * asSin(a)]; };
  const ray = (lon, r1, r2, cls, attr) => { const [x1, y1] = at(lon, r1), [x2, y2] = at(lon, r2); return `<line class="${cls}" x1="${dgF(x1)}" y1="${dgF(y1)}" x2="${dgF(x2)}" y2="${dgF(y2)}" ${attr || ''}/>`; };
  const text = (s, x, y, size, o) => `<text class="dg-label" x="${dgF(x)}" y="${dgF(y)}" dy="0.35em" text-anchor="${(o && o.anchor) || 'middle'}" font-size="${size}"${o && o.bold ? ' font-weight="700"' : ''} font-family="${DG_FAMILY}">${dgEsc(s)}</text>`;
  const who = [m.name || t('asInner')];
  c.rings.forEach(({ model: p }, i) => {
    const s = p.name || (p.type === 'synastry' ? t(i ? 'asThird' : 'asOuter') : t(p.type === 'transits' ? 'asTransits' : 'asProgressions'));
    who.push(!p.name && who.includes(s) ? s + ' 2' : s);
  });
  const circle = r => `<circle class="as-line" r="${r}" fill="none"/>`;
  b.add(-edge, -edge, 2 * edge, 2 * edge);

  AS_SIGNS.forEach((id, i) => {
    const [x1, y1] = at(i * 30, R.out), [x2, y2] = at(i * 30 + 30, R.out), [x3, y3] = at(i * 30 + 30, R.sign), [x4, y4] = at(i * 30, R.sign), [gx, gy] = at(i * 30 + 15, (R.out + R.sign) / 2);
    const col = AS_ELEMENT[i % 4];
    parts.push(`<g class="as-sign" data-sign="${id}"><title>${dgEsc(asName(id))}</title><path d="M${dgF(x1)} ${dgF(y1)}A${R.out} ${R.out} 0 0 0 ${dgF(x2)} ${dgF(y2)}L${dgF(x3)} ${dgF(y3)}A${R.sign} ${R.sign} 0 0 1 ${dgF(x4)} ${dgF(y4)}Z" fill="${col}" fill-opacity="0.25" stroke="${col}"/>${asGlyph(id, gx, gy, 26)}</g>`);
  });
  for (let d = 0; d < 360; d += 5) parts.push(ray(d, R.sign, R.sign - (d % 10 ? 4 : 7), 'as-line'));
  parts.push(circle(R.house), circle(R.core));
  c.rings.forEach((r, i) => parts.push(circle(R.rings[i].rim)));

  if (h) {
    h.cusps.forEach((lon, i) => {
      const next = h.cusps[(i + 1) % 12], [x, y] = at(lon + asMod(next - lon) / 2, (R.house + R.core) / 2), p = asDeg(lon);
      parts.push(`<g class="as-house" data-house="${i + 1}"><title>${dgEsc(t('asHouse', i + 1) + ' — ' + p.text + ' ' + asName(AS_SIGNS[p.sign]))}</title>${ray(lon, R.core, R.sign, 'as-line')}${two ? ray(lon, R.out, edge, 'as-line', 'stroke-dasharray="2 4"') : ''}${text(String(i + 1), x, y, 13)}</g>`);
    });
    [['ASC', h.asc], ['MC', h.mc], ['DSC', h.asc + 180], ['IC', h.mc === null ? null : h.mc + 180]].forEach(([word, lon]) => {
      if (lon === null) return;
      const [x, y] = at(lon, edge + 25), p = asDeg(lon);
      parts.push(`<g class="as-axis" data-axis="${word}"><title>${dgEsc(word + ' — ' + p.text + ' ' + asName(AS_SIGNS[p.sign]))}</title>${ray(lon, R.core, R.sign, 'as-ink', 'stroke-width="2"')}${ray(lon, edge, edge + 7, 'as-ink', 'stroke-width="2"')}${text(word, x, y, 12, { bold: true })}</g>`);
      b.add(x - 16, y - 8, 32, 16);
    });
  }

  c.aspects.forEach(s => {
    const [x1, y1] = at(s.a.lon, R.core), [x2, y2] = at(s.b.lon, R.core), col = AS_ASPECTS[s.type][2];
    parts.push(`<g class="as-aspect" data-aspect="${s.type}" data-a="${s.a.id}" data-b="${s.b.id}"${two ? ` data-pair="${s.i + 1}-${s.j + 1}"` : ''}><title>${dgEsc(`${asName(s.a.id)}${two ? ' (' + who[s.i] + ')' : ''} – ${asName(s.b.id)}${two ? ' (' + who[s.j] + ')' : ''}: ${asName(s.type)} (${s.off.toFixed(1)}°)`)}</title>` +
      `<line x1="${dgF(x1)}" y1="${dgF(y1)}" x2="${dgF(x2)}" y2="${dgF(y2)}" stroke="${col}" stroke-width="${s.off <= 2 ? 1.8 : 1}"${s.type === 'quincunx' ? ' stroke-dasharray="5 4"' : ''}/></g>`);
  });

  // Bodies in a ring: a mark at the true degree, on the signs' edge, and a line to the symbol.
  const ring = (list, cls, gap, r) => {
    const shown = asSpread(list.map(p => p.lon), gap);
    list.forEach((p, i) => {
      const [x, y] = at(shown[i], r.body), [dx, dy] = at(shown[i], r.deg), [ex, ey] = at(shown[i], r.near), [tx, ty] = at(p.lon, r.tick), q = asDeg(p.lon);
      const tip = `${p.word || asName(p.id)}${two ? ' (' + r.who + ')' : ''} — ${q.text} ${asName(AS_SIGNS[q.sign])}${p.retro ? ' R' : ''}${p.house ? ', ' + t('asHouse', p.house) : ''}`;
      parts.push(`<g class="${p.word ? cls + '-axis' : cls}" data-body="${p.word || p.id}" data-lon="${p.lon.toFixed(3)}"><title>${dgEsc(tip)}</title>${ray(p.lon, r.edge, r.tick, 'as-ink', 'stroke-width="2"')}` +
        `<line class="as-line" x1="${dgF(tx)}" y1="${dgF(ty)}" x2="${dgF(ex)}" y2="${dgF(ey)}"/>${p.word ? text(p.word, x, y, 11, { bold: true }) : asGlyph(p.id, x, y, 22)}${text(q.deg + '°' + (p.retro ? ' R' : ''), dx, dy, 11)}</g>`);
    });
  };
  ring(c.bodies, 'as-body', 7.4, { edge: R.sign, tick: R.sign - 7, near: R.body + 13, body: R.body, deg: R.deg, who: who[0] });
  c.rings.forEach((p, i) => {
    const r = R.rings[i];
    ring([...p.bodies, ...p.axes], ['as-outer', 'as-third'][i], r.gap, { edge: r.from, tick: r.from + 7, near: r.body - 13, body: r.body, deg: r.deg, who: who[i + 1] });
  });

  // Above: the title and what the chart was computed for.
  let top = b.y0 - 14;
  const say = (s, size, bold) => { const w = dgMeasure(s, (bold ? 'bold ' : '') + size + 'px ' + DG_FAMILY); parts.push(text(s, 0, top - size / 2, size, { bold })); b.add(-w / 2, top - size, w, size); top -= size + 8; };
  const cap = asCaption(m, c);
  for (let i = c.rings.length; i > 0; i--) { const s = asMoment(c.rings[i - 1].model, c.rings[i - 1]); if (s) say(who[i] + ': ' + s, 13); }
  if (cap) say((two || m.name ? who[0] + ': ' : '') + cap, 13);
  if ([c, ...c.rings].some(p => p.waiting)) say(t(asLongFailed ? 'asOldFail' : 'asOldLoad'), 13);
  if (m.title) say(m.title, 18, true);

  if (m.table && [c, ...c.rings].some(p => p.bodies.length)) {
    const y0 = b.y1 + 34, H = 21, x0 = -edge, out = [];
    const short = s => s.length > 30 ? s.slice(0, 29) + '…' : s;
    const column = (list, x0, head) => {
      if (head) out.push(text(short(head), x0, y0, 13, { anchor: 'start', bold: true }));
      list.forEach((p, i) => {
        const y = y0 + (i + (head ? 1 : 0)) * H, q = asDeg(p.lon);
        out.push((p.word ? '' : asGlyph(p.id, x0 + 9, y, 16)) + text(p.word || asName(p.id), x0 + 26, y, 13, { anchor: 'start', bold: !!p.word }) + text(q.text + (p.retro ? ' R' : ''), x0 + 128, y, 13, { anchor: 'start' }) +
          asGlyph(AS_SIGNS[q.sign], x0 + 197, y, 15, AS_ELEMENT[q.sign % 4]) + (p.house ? text(t('asHouseShort', p.house), x0 + 212, y, 13, { anchor: 'start' }) : ''));
      });
      return list.length + (head ? 1 : 0);
    };
    const deep = Math.max(...[c, ...c.rings].map((p, i) => column([...p.bodies, ...p.axes], x0 + i * 272, two && who[i])));
    // Closest first; the first symbol is the inner chart's, the second the outer one's.
    const symbol = (p, x, y) => (p.word ? text(p.word, x, y, 10, { bold: true }) : asGlyph(p.id, x, y, 16));
    const listed = (list, ax, y0, head, cols, least) => {
      const sorted = [...list].sort((a, z) => a.off - z.off), from = head ? 1 : 0, per = Math.max(least - from, Math.ceil(sorted.length / cols));
      if (head && sorted.length) out.push(text(head, ax - 8, y0, 13, { anchor: 'start', bold: true }));
      sorted.forEach((s, i) => {
        const x = ax + Math.floor(i / per) * 112, y = y0 + (from + i % per) * H, col = AS_ASPECTS[s.type][2];
        out.push(symbol(s.a, x, y) + asGlyph(s.type, x + 21, y, 13, col) + symbol(s.b, x + 42, y) + text(s.off.toFixed(1) + '°', x + 56, y, 12, { anchor: 'start' }));
      });
      return sorted.length ? from + Math.min(per, sorted.length) : 0;
    };
    let tall = deep;
    if (c.rings.length < 2) tall = Math.max(deep, listed(c.aspects, x0 + (two ? 560 : 278), y0, two && t('asInnerOuter'), two ? 2 : 3, deep));
    else {   // three columns of positions fill the width: the aspects go under them, a group for each two charts
      const y1 = y0 + (deep + 1) * H, cut = s => (s.length > 17 ? s.slice(0, 16) + '…' : s);
      const rows = Math.max(...c.pairs.map(([i, j], k) => listed(c.aspects.filter(s => s.i === i && s.j === j), x0 + 11 + k * 312, y1, cut(who[i]) + ' – ' + cut(who[j]), 2, 0)), 0);
      if (rows) tall = deep + 1 + rows;
    }
    parts.push(`<g class="as-table">${out.join('')}</g>`);
    b.add(x0, y0 - 10, 2 * edge, tall * H);
  }
  return { svg: parts.join(''), box: b.box(DG_PAD.astro) };
}
function asMoment(p, c) {   // '12.05.1990 14:30 (UTC+3) · București'
  if (!p.date) return '';
  const d = p.date, two = asTwo;
  let s = asDaySaid(d);
  if (d.y * 10000 + d.mo * 100 + d.d < 15821015) s += ' (' + t('asJulianDate') + ')';
  if (d.y < 1) return s;   // the Earth's turning is not known to the hour
  if (p.type === 'progressions') return s;   // the birth place's, and an hour moves them by nothing
  if (d.timed) {
    const off = Math.round((asMs(d.y, d.mo, d.d, d.h, d.mi) / 86400000 + 2440587.5 - c.jd) * 1440), a = Math.abs(off);
    s += ` ${two(d.h)}:${two(d.mi)} (UTC${off < 0 ? '−' : '+'}${Math.floor(a / 60)}${a % 60 ? ':' + two(a % 60) : ''})`;
  } else s += ' · ' + t('asNoTime');
  return s + (p.place ? ' · ' + (p.place.name || `${p.place.lat}, ${p.place.lon}`) : '');
}
function asCaption(m, c) {
  const out = [asMoment(m, c)].filter(Boolean);
  if (c.houses) out.push(t(c.houses.system === 'whole' ? 'asWhole' : 'asPlacidus') + (c.jd !== null && c.houses.system !== m.houses && !m.hand.asc ? ' (' + t('asPolar') + ')' : ''));
  if (m.zodiac === 'sidereal') out.push(t('asSidereal'));
  return out.join(' · ');
}

/* ── The modal's bar: each control rewrites its own line of the text ── */
// name (Romanian/English when they differ), latitude, longitude, zone; no zone = Romania's.
const AS_CITIES = `București/Bucharest 44.4268 26.1025;Alba Iulia 46.0733 23.5805;Alexandria (Teleorman) 43.9686 25.3333;Arad 46.1866 21.3123;Bacău 46.567 26.9146;Baia Mare 47.6567 23.585;Bistrița 47.1332 24.5
Botoșani 47.7486 26.6694;Brașov 45.6427 25.5887;Brăila 45.2692 27.9575;Buzău 45.15 26.8333;Călărași 44.2058 27.3306;Cluj-Napoca 46.7712 23.6236;Constanța 44.1598 28.6348;Craiova 44.3302 23.7949;Deva 45.8833 22.9
Drobeta-Turnu Severin 44.6319 22.6561;Focșani 45.6967 27.1865;Galați 45.4353 28.008;Giurgiu 43.9037 25.9699;Iași 47.1585 27.6014;Miercurea Ciuc 46.3594 25.8017;Oradea 47.0465 21.9189;Piatra Neamț 46.9275 26.3708
Pitești 44.8565 24.8692;Ploiești 44.9367 26.0129;Râmnicu Vâlcea 45.0997 24.3693;Reșița 45.38 21.8892;Satu Mare 47.79 22.89;Sfântu Gheorghe 45.8667 25.7833;Sibiu 45.7983 24.1256;Slatina 44.43 24.3711
Slobozia 44.5639 27.3661;Suceava 47.6514 26.2556;Târgoviște 44.9254 25.4567;Târgu Jiu 45.0342 23.2747;Târgu Mureș 46.5425 24.5575;Timișoara 45.7489 21.2087;Tulcea 45.1787 28.8;Vaslui 46.6381 27.7292;Zalău 47.1911 23.0572
Chișinău 47.0105 28.8638 Europe/Chisinau;Atena/Athens 37.9838 23.7275 Europe/Athens;Belgrad/Belgrade 44.7866 20.4489 Europe/Belgrade;Berlin 52.52 13.405 Europe/Berlin;Bruxelles/Brussels 50.8503 4.3517 Europe/Brussels
Budapesta/Budapest 47.4979 19.0402 Europe/Budapest;Dublin 53.3498 -6.2603 Europe/Dublin;Istanbul 41.0082 28.9784 Europe/Istanbul;Kiev/Kyiv 50.4501 30.5234 Europe/Kiev;Lisabona/Lisbon 38.7223 -9.1393 Europe/Lisbon
Londra/London 51.5074 -0.1278 Europe/London;Madrid 40.4168 -3.7038 Europe/Madrid;Barcelona 41.3874 2.1686 Europe/Madrid;Milano/Milan 45.4642 9.19 Europe/Rome;Moscova/Moscow 55.7558 37.6173 Europe/Moscow
München/Munich 48.1351 11.582 Europe/Berlin;Paris 48.8566 2.3522 Europe/Paris;Praga/Prague 50.0755 14.4378 Europe/Prague;Roma/Rome 41.9028 12.4964 Europe/Rome;Sofia 42.6977 23.3219 Europe/Sofia
Stockholm 59.3293 18.0686 Europe/Stockholm;Varșovia/Warsaw 52.2297 21.0122 Europe/Warsaw;Viena/Vienna 48.2082 16.3738 Europe/Vienna;Zürich 47.3769 8.5417 Europe/Zurich;Amsterdam 52.3676 4.9041 Europe/Amsterdam
Copenhaga/Copenhagen 55.6761 12.5683 Europe/Copenhagen;Oslo 59.9139 10.7522 Europe/Oslo;Helsinki 60.1699 24.9384 Europe/Helsinki;Cairo 30.0444 31.2357 Africa/Cairo;Ierusalim/Jerusalem 31.7683 35.2137 Asia/Jerusalem
Dubai 25.2048 55.2708 Asia/Dubai;New Delhi 28.6139 77.209 Asia/Kolkata;Beijing 39.9042 116.4074 Asia/Shanghai;Tokyo 35.6762 139.6503 Asia/Tokyo;Singapore 1.3521 103.8198 Asia/Singapore;Sydney -33.8688 151.2093 Australia/Sydney
Johannesburg -26.2041 28.0473 Africa/Johannesburg;New York 40.7128 -74.006 America/New_York;Chicago 41.8781 -87.6298 America/Chicago;Denver 39.7392 -104.9903 America/Denver;Los Angeles 34.0522 -118.2437 America/Los_Angeles
Toronto 43.6532 -79.3832 America/Toronto;Montréal 45.5017 -73.5673 America/Toronto;Ciudad de México 19.4326 -99.1332 America/Mexico_City;São Paulo -23.5505 -46.6333 America/Sao_Paulo;Buenos Aires -34.6037 -58.3816 America/Argentina/Buenos_Aires`
  .split(/[;\n]/).map(s => { const m = s.match(/^(.+?) (-?[\d.]+) (-?[\d.]+)(?: (\S+))?$/); return { names: m[1].split('/'), lat: m[2], lon: m[3], zone: m[4] || AS_ZONE }; });
const asCityName = c => c.names[UI === 'ro' ? 0 : c.names.length - 1];

// The person's own places, [{name, lat, lon, zone}], in the workbooks' IndexedDB (meta store). They come before the cities.
const AS_PLACES_KEY = 'astroPlaces';
let asPlaces = [];
const asSamePlace = (a, p, zone) => +a.lat === p.lat && +a.lon === p.lon && a.zone === zone;
const asSavedPlace = part => asPlaces.find(x => asPlain(x.name) === asPlain(part.place.name) && asSamePlace(x, part.place, part.zone));
const asIsCity = part => AS_CITIES.some(c => c.names.some(n => asPlain(n) === asPlain(part.place.name)) && asSamePlace(c, part.place, part.zone));
function asPlacesShow(list) {
  asPlaces = Array.isArray(list) ? list : [];
  const names = [...asPlaces.map(p => p.name), ...AS_CITIES.map(asCityName)];
  dgEl('dg-as-cities').innerHTML = [...new Set(names)].map(n => `<option value="${dgEsc(n)}"></option>`).join('');
  if (dg.open && dg.kind === 'astro') asBarState();
}
// ☆ keeps the chart's place under its name (asked for when it has none), the newest under one name; ★ forgets it.
async function asSavePlace(pre, getPart) {
  dgSourceFlush();
  const part = getPart();
  if (!part || !part.place) return;
  const { lat, lon } = part.place, zone = part.zone, forget = !!asSavedPlace(part);
  const name = part.place.name || (prompt(t('asSavePlaceName'), '') || '').trim();
  if (!name) return;
  let list = [];
  try {
    await wbTx(WB_META, 'readwrite', s => {   // read and written in one transaction: another tab may have saved too
      const q = s.get(AS_PLACES_KEY);
      q.onsuccess = () => {
        list = (q.result || []).filter(x => asPlain(x.name) !== asPlain(name));
        if (!forget) list.push({ name, lat, lon, zone });
        list.sort((a, b) => a.name.localeCompare(b.name, 'ro'));
        s.put(list, AS_PLACES_KEY);
      };
    });
  } catch (e) { ScuLaFolder.toast(t('asSavePlaceFail')); return; }
  const now = dg.open && dg.kind === 'astro' && getPart();
  if (now && now.place && !now.place.name && now.place.lat === lat && now.place.lon === lon) asEdit({ [pre + 'place']: `${lat}, ${lon} | ${name}` });
  asPlacesShow(list);
}

function asNow() {   // on Romania's clock
  const p = {}, two = v => String(v).padStart(2, '0');
  new Intl.DateTimeFormat('en-US', { timeZone: AS_ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).forEach(x => { p[x.type] = +x.value; });
  return `${p.year}-${two(p.month)}-${two(p.day)} ${two(p.hour)}:${two(p.minute)}`;
}
function asSeed() {
  const c = AS_CITIES[0];
  return ['date ' + asNow(), 'zone ' + c.zone, `place ${c.lat}, ${c.lon} | ${asCityName(c)}`, 'houses placidus'].join('\n');
}
// {date: '1990-05-12 14:30', show: null, …}: a null takes the line out. `drop`: lines removed first. One undo step.
function asEdit(lines, drop) {
  dgSourceFlush();
  let body = dg.as.body.replace(/\s+$/, '').split('\n').filter((l, i, all) => (l || all.length > 1) && !(drop && drop(l)));
  Object.entries(lines).forEach(([key, v]) => {
    const hit = l => asSplit(l).key === key, i = body.findIndex(hit);
    body = body.filter((l, j) => j === i || !hit(l));
    if (v === null) { if (i >= 0) body.splice(i, 1); } else if (i >= 0) body[i] = key + ' ' + v; else if (key === 'title') body.unshift('title ' + v); else body.push(key + ' ' + v);
  });
  const next = body.join('\n');
  if (next === dg.as.body.replace(/\s+$/, '')) { dgState(); return; }
  dgPush();
  const margin = dg.margin;
  dg.as = asParse(next); dg.as.margin = margin;
  dgEl('dg-source').value = dgCanon();
  dgRender();
}
// The fields of the two charts: the start of their ids and of their lines.
const AS_FIELDS = [['dg-as-', '', () => dg.as], ...AS_RINGS.map(k => [`dg-as-${k}-`, k + ' ', () => dg.as[k]])];
function asSetDate(id, pre) {
  const el = dgEl(id + 'date'), v = el.value.trim(), h = dgEl(id + 'time').value, d = asDate(v);
  if (v && (!d || (el.type === 'date' && d.y < AS_YEARS[0]))) { ScuLaFolder.toast(t('asYears', AS_YEARS.join('–'))); dgState(); return; }   // a calendar field passes through the year 19 on the way to 1990
  asEdit({ [pre + 'date']: d ? asStamp(d) + (d.timed ? ` ${asTwo(d.h)}:${asTwo(d.mi)}` : h ? ' ' + h : '') : null });
}
function asSetPlace(raw, pre, part) {
  const v = raw.trim(), own = asPlaces.find(x => asPlain(x.name) === asPlain(v)), c = AS_CITIES.find(x => x.names.some(n => asPlain(n) === asPlain(v)));
  if (!v) asEdit({ [pre + 'place']: null });
  else if (own) asEdit({ [pre + 'place']: `${own.lat}, ${own.lon} | ${own.name}`, [pre + 'zone']: own.zone });
  else if (c) asEdit({ [pre + 'place']: `${c.lat}, ${c.lon} | ${asCityName(c)}`, [pre + 'zone']: c.zone });
  else if (asPlace(v)) asEdit({ [pre + 'place']: v });
  else if (!part.place || v !== part.place.name) { ScuLaFolder.toast(t('asPlaceUnknown')); dgState(); }
}
// Another kind starts its ring afresh: a birth date is not a transit. Transits and progressions start now.
// Without a second chart there is no third.
function asSetRing(ring, type) {
  const now = asNow();
  asEdit(!type ? {} : type === 'transits' ? { [ring]: type, [ring + ' date']: now, [ring + ' zone']: AS_ZONE } : type === 'progressions' ? { [ring]: type, [ring + ' date']: now.slice(0, 10) } : { [ring]: type },
    l => { const s = asSplit(l); return s.ring === ring || (!type && (s.key === 'pairs' || (ring === 'outer' && (s.ring === 'third' || s.key === 'name')))); });
  dgFit();
}
function asToggle(key, name) {
  if (key === 'show') {
    const on = new Set(dg.as.show);
    if (!on.delete(name)) on.add(name);
    const all = Object.keys(AS_GROUPS), list = all.filter(k => on.has(k));
    asEdit({ show: list.length === all.length ? null : list.join(', ') || 'none' });
  } else if (key === 'pairs') {
    const list = AS_PAIRS.filter(p => dg.as.pairs.has(p) !== (p === name));
    asEdit({ pairs: list.length === AS_PAIRS.length ? null : list.join(', ') || 'none' });
  } else {
    const on = { ...dg.as.aspects };
    if (name in on) delete on[name]; else on[name] = null;
    const all = Object.keys(AS_ASPECTS), list = all.filter(k => k in on), plain = list.every(k => on[k] === null);
    asEdit({ aspects: list.length === all.length && plain ? null : list.map(k => k + (on[k] === null ? '' : ' ' + on[k])).join(', ') || 'none' });
  }
}
function asBarState() {
  const m = dg.as, two = v => String(v).padStart(2, '0'), set = (id, v) => { const el = dgEl(id); if (document.activeElement !== el || el.type !== 'text') el.value = v; };
  set('dg-as-title', m.title);
  AS_FIELDS.forEach(([id, , part]) => {
    const p = part();
    if (!p) return;
    set(id + 'name', p.name);
    dgEl(id + 'date').type = p.date && p.date.y < AS_YEARS[0] ? 'text' : 'date';   // a calendar field has no years BC and no Julian dates
    set(id + 'date', p.date ? asStamp(p.date) : '');
    set(id + 'time', p.date && p.date.timed ? `${two(p.date.h)}:${two(p.date.mi)}` : '');
    set(id + 'place', p.place ? p.place.name || `${p.place.lat}, ${p.place.lon}` : '');
    set(id + 'zone', p.zone);
    const save = dgEl(id + 'save'), kept = !!p.place && !!asSavedPlace(p);
    save.hidden = !p.place || (!kept && asIsCity(p)) || !['', 'synastry'].includes(p.type || '');
    save.textContent = kept ? '★' : '☆';
    save.setAttribute('aria-pressed', kept);
  });
  AS_RINGS.forEach(k => {
    const type = m[k] ? m[k].type : '', id = 'dg-as-' + k;
    dgEl(id).value = type;
    dgEl(id + '-chart').hidden = !type;
    ['-name', '-place'].forEach(x => { dgEl(id + x).hidden = type !== 'synastry'; });   // the sky of a transit is the same everywhere
    ['-time', '-zone'].forEach(x => { dgEl(id + x).hidden = type === 'progressions'; });
  });
  dgEl('dg-as-name').hidden = dgEl('dg-as-third').hidden = !m.outer && !m.third;
  dgEl('dg-as-pairs').hidden = !m.outer || !m.third;
  document.querySelectorAll('#dg-as-pairs [data-pair]').forEach(b => b.setAttribute('aria-pressed', m.pairs.has(b.dataset.pair)));
  dgEl('dg-as-houses').value = m.houses;
  dgEl('dg-as-zodiac').value = m.zodiac;
  afZodiac();   // astrofind.js
  document.querySelectorAll('#dg-as-bar [data-show]').forEach(b => b.setAttribute('aria-pressed', m.show.has(b.dataset.show)));
  document.querySelectorAll('#dg-as-bar [data-aspect]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aspect in m.aspects));
  dgEl('dg-as-table').setAttribute('aria-pressed', m.table);
}
function asBarLang() {
  asPlacesShow(asPlaces);
  wbMetaGet(AS_PLACES_KEY).then(asPlacesShow, () => {});   // no IndexedDB: the cities alone
  document.querySelectorAll('#dg-as-bar [data-aspect]').forEach(b => { b.textContent = asName(b.dataset.aspect); });
}
function asInit() {
  if (!dgEl('dg-as-bar')) return;
  const on = (id, fn) => {
    const el = dgEl(id);
    el.addEventListener('change', () => { if (dg.kind === 'astro' && !el.closest('[hidden]')) fn(el.value); });   // a field losing the focus as it is hidden has nothing to say
    if (el.type === 'text') el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); dgEl('dg-stage').focus(); } });
  };
  on('dg-as-title', v => asEdit({ title: v.trim() || null }));
  AS_FIELDS.forEach(([id, pre, part]) => {
    on(id + 'name', v => asEdit({ [pre + 'name']: v.trim() || null }));
    on(id + 'date', () => asSetDate(id, pre));
    on(id + 'time', () => asSetDate(id, pre));
    on(id + 'place', v => asSetPlace(v, pre, part()));
    dgEl(id + 'save').addEventListener('click', () => asSavePlace(pre, part));
    on(id + 'zone', v => {
      const z = v.trim();
      if (z && asZoneOffset(z, 0) === null) { ScuLaFolder.toast(t('asZoneUnknown')); dgState(); } else asEdit({ [pre + 'zone']: z || null });
    });
  });
  AS_RINGS.forEach(k => on('dg-as-' + k, v => asSetRing(k, v)));
  on('dg-as-houses', v => asEdit({ houses: v }));
  on('dg-as-zodiac', v => asEdit({ zodiac: v === 'tropical' ? null : v }));
  document.querySelectorAll('#dg-as-bar [data-show]').forEach(b => b.addEventListener('click', () => asToggle('show', b.dataset.show)));
  document.querySelectorAll('#dg-as-bar [data-aspect]').forEach(b => b.addEventListener('click', () => asToggle('aspects', b.dataset.aspect)));
  document.querySelectorAll('#dg-as-pairs [data-pair]').forEach(b => b.addEventListener('click', () => asToggle('pairs', b.dataset.pair)));
  dgEl('dg-as-table').addEventListener('click', () => { asEdit({ table: dg.as.table ? 'off' : null }); dgFit(); });
  let zones = [];
  try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) { zones = [...new Set(AS_CITIES.map(c => c.zone))]; }
  dgEl('dg-as-zones').innerHTML = zones.map(z => `<option value="${z}"></option>`).join('');
}
asInit();
