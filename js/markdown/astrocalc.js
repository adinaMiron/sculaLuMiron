/* Astrology: where the planets, asteroids, lunar nodes, Lilith and Priapus are at a moment, and the
   houses of a place — no network, no library. docs/FEATURES.md § U (Astrology).
   Planets and asteroids: JPL elements (astrodata.js, 1800–2100) carried to the moment from the knots on
   both sides and blended; Moon: Meeus, Astronomical Algorithms ch. 47; tropical zodiac, apparent
   positions seen from the Earth's centre. Checked against Swiss Ephemeris values in tests/astro.js.
   Angles are degrees, times Julian days. */
const AS_RAD = Math.PI / 180;
const asSin = d => Math.sin(d * AS_RAD), asCos = d => Math.cos(d * AS_RAD), asTan = d => Math.tan(d * AS_RAD);
const asAtan2 = (y, x) => Math.atan2(y, x) / AS_RAD;
const asMod = d => ((d % 360) + 360) % 360;
const asDiff = (a, b) => asMod(a - b + 180) - 180;   // signed, -180 … 180
const AS_YEARS = [1800, 2100];
const AS_PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const AS_ASTEROIDS = ['chiron', 'ceres', 'pallas', 'juno', 'vesta'];

// TT − UT in seconds, every ten years from 1800; the last ones are predictions.
const AS_DT = [13.7, 12.5, 12, 7.5, 5.7, 7.1, 7.9, 1.6, -5.4, -5.9, -2.8, 10.5, 21.2, 24, 24.3, 29.1, 33.1, 40.2, 50.5, 56.9, 63.8,
  66.1, 69.4, 70, 72, 76, 81, 87, 94, 101, 109, 109];
function asDeltaT(jd) {
  const x = Math.max(0, Math.min(AS_DT.length - 1.001, (jd - 2378496.5) / 3652.42)), i = Math.floor(x);
  return AS_DT[i] + (AS_DT[i + 1] - AS_DT[i]) * (x - i);
}

const asKnots = {};
function asElements(name) {
  if (asKnots[name]) return asKnots[name];
  const [step, scale, b64] = AS_DATA[name], bin = atob(b64), n = bin.length / 18, v = new Float64Array(n * 6);
  for (let k = 0; k < n * 6; k++) {
    const x = (bin.charCodeAt(k * 3) * 65536 + bin.charCodeAt(k * 3 + 1) * 256 + bin.charCodeAt(k * 3 + 2)) / 0x1000000;
    v[k] = k % 6 === 0 ? x * scale : k % 6 === 1 ? x : x * 360;
  }
  return (asKnots[name] = { step, n, v });
}
// Heliocentric x, y, z (AU, ecliptic J2000) at t from one knot's ellipse.
function asOrbit(v, o, dt) {
  const a = v[o], e = v[o + 1], i = v[o + 2], node = v[o + 3], w = v[o + 4];
  const M = asMod(v[o + 5] + 0.01720209895 / Math.pow(a, 1.5) / AS_RAD * dt) * AS_RAD;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 12; k++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const X = x * asCos(w) - y * asSin(w), Y = x * asSin(w) + y * asCos(w);
  return [X * asCos(node) - Y * asSin(node) * asCos(i), X * asSin(node) + Y * asCos(node) * asCos(i), Y * asSin(i)];
}
function asHelio(name, t) {
  const { step, n, v } = asElements(name), x = (t - AS_DATA_START) / step;
  const k = Math.max(0, Math.min(n - 2, Math.floor(x))), z = x - k, w = z * z * z * (10 - 15 * z + 6 * z * z);
  const p = asOrbit(v, k * 6, z * step), q = asOrbit(v, k * 6 + 6, (z - 1) * step);
  return p.map((c, j) => c * (1 - w) + q[j] * w);
}

/* The Moon: D, M, M', F multiples and the longitude term in 1e-6 degrees. */
const AS_MOON = [0,0,1,0,6288774, 2,0,-1,0,1274027, 2,0,0,0,658314, 0,0,2,0,213618, 0,1,0,0,-185116, 0,0,0,2,-114332,
  2,0,-2,0,58793, 2,-1,-1,0,57066, 2,0,1,0,53322, 2,-1,0,0,45758, 0,1,-1,0,-40923, 1,0,0,0,-34720, 0,1,1,0,-30383,
  2,0,0,-2,15327, 0,0,1,2,-12528, 0,0,1,-2,10980, 4,0,-1,0,10675, 0,0,3,0,10034, 4,0,-2,0,8548, 2,1,-1,0,-7888,
  2,1,0,0,-6766, 1,0,-1,0,-5163, 1,1,0,0,4987, 2,-1,1,0,4036, 2,0,2,0,3994, 4,0,0,0,3861, 2,0,-3,0,3665, 0,1,-2,0,-2689,
  2,0,-1,2,-2602, 2,-1,-2,0,2390, 1,0,1,0,-2348, 2,-2,0,0,2236, 0,1,2,0,-2120, 0,2,0,0,-2069, 2,-2,-1,0,2048,
  2,0,1,-2,-1773, 2,0,0,2,-1595, 4,-1,-1,0,1215, 0,0,2,2,-1110, 3,0,-1,0,-892, 2,1,1,0,-810, 4,-1,-2,0,759, 0,2,-1,0,-713,
  2,2,-1,0,-700, 2,1,-2,0,691, 2,-1,0,-2,596, 4,0,1,0,549, 0,0,4,0,537, 4,-1,0,0,520, 1,0,-2,0,-487, 2,1,0,-2,-399,
  0,0,2,-2,-381, 1,1,1,0,351, 3,0,-2,0,-340, 4,0,-3,0,330, 2,-1,2,0,327, 0,2,1,0,-323, 1,1,-1,0,299, 2,0,3,0,294];
// The same multiples, and degrees: true node − mean node (within 5').
const AS_NODE = [2,0,0,-2,-1.4978, 0,1,0,0,-0.1504, 2,0,0,0,-0.1221, 0,0,0,2,0.1176, 0,0,2,-2,-0.0807, 2,-1,0,-2,-0.0611, 2,0,-1,0,0.0491,
  0,0,1,-2,0.0408, 0,0,1,0,0.0325, 2,1,0,-2,0.0327, 4,0,0,-4,0.0195, 2,0,-1,-2,0.0179, 2,0,1,-2,-0.0153, 2,0,-2,0,0.0149];
function asMoonArgs(T) {
  return {
    L: 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T,
    D: 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T,
    M: 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T,
    m: 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T,
    F: 93.272095 + 483202.0175233 * T - 0.0036539 * T * T,
    node: 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T,
    perigee: 83.3532465 + 4069.0137287 * T - 0.01032 * T * T
  };
}
function asMoon(T) {   // mean equinox of date
  const g = asMoonArgs(T), E = 1 - 0.002516 * T;
  let s = 3958 * asSin(119.75 + 131.849 * T) + 1962 * asSin(g.L - g.F) + 318 * asSin(53.09 + 479264.29 * T);
  for (let k = 0; k < AS_MOON.length; k += 5)
    s += AS_MOON[k + 4] * Math.pow(E, Math.abs(AS_MOON[k + 1])) * asSin(AS_MOON[k] * g.D + AS_MOON[k + 1] * g.M + AS_MOON[k + 2] * g.m + AS_MOON[k + 3] * g.F);
  return g.L + s / 1e6;
}
// Nutation in longitude and the true obliquity.
function asNutation(T) {
  const g = asMoonArgs(T), L = 280.4665 + 36000.7698 * T;
  return {
    psi: (-17.2 * asSin(g.node) - 1.32 * asSin(2 * L) - 0.23 * asSin(2 * g.L) + 0.21 * asSin(2 * g.node)) / 3600,
    eps: 23.4392911 - 0.0130042 * T + (9.2 * asCos(g.node) + 0.57 * asCos(2 * L) + 0.1 * asCos(2 * g.L) - 0.09 * asCos(2 * g.node)) / 3600
  };
}
// Longitude of a J2000 ecliptic vector on the mean ecliptic and equinox of date.
function asOfDate(x, y, z, T) {
  const eta = (47.0029 * T - 0.03302 * T * T) / 3600, P = 174.876384 + (-869.8089 * T + 0.03536 * T * T) / 3600;
  const p = (5029.0966 * T + 1.11113 * T * T) / 3600;
  const a = x * asCos(P) + y * asSin(P), b = -x * asSin(P) + y * asCos(P);
  return P + p + asAtan2(b * asCos(eta) + z * asSin(eta), a);
}
function asEarth(t) {   // the table holds the Earth–Moon barycentre
  const T = (t - 2451545) / 36525, g = asMoonArgs(T), l = asMoon(T) - 1.39697 * T;
  const d = (385001 - 20905 * asCos(g.m)) / 149597870.7 / 82.3006, e = asHelio('earth', t);
  return [e[0] - d * asCos(l), e[1] - d * asSin(l), e[2]];
}
// Apparent longitude of a body at tt.
function asLongitude(name, tt) {
  const T = (tt - 2451545) / 36525, g = asMoonArgs(T);
  const along = u => g.node + asAtan2(asSin(u) * asCos(5.145396), asCos(u));   // the Moon's orbit → the ecliptic
  if (name === 'node' || name === 'south') {   // the true node: the mean one and its swings
    let n = g.node + asNutation(T).psi + (name === 'south' ? 180 : 0);
    for (let k = 0; k < AS_NODE.length; k += 5) n += AS_NODE[k + 4] * asSin(AS_NODE[k] * g.D + AS_NODE[k + 1] * g.M + AS_NODE[k + 2] * g.m + AS_NODE[k + 3] * g.F);
    return asMod(n);
  }
  if (name === 'priapus' || name === 'lilith')   // the mean perigee and apogee
    return asMod(along(g.perigee - g.node) + asNutation(T).psi + (name === 'lilith' ? 180 : 0));
  if (name === 'moon') return asMod(asMoon(T) + asNutation(T).psi);
  // Light time taken off both the body and the Earth: aberration included.
  let tau = 0, d;
  for (let k = 0; k < 3; k++) {
    const e = asEarth(tt - tau), p = name === 'sun' ? [0, 0, 0] : asHelio(name, tt - tau);
    d = p.map((c, j) => c - e[j]);
    tau = Math.hypot(...d) * 0.0057755183;
  }
  return asMod(asOfDate(d[0], d[1], d[2], T) + asNutation(T).psi);
}
// {lon, retro} at a universal time.
function asBody(name, jd) {
  const tt = jd + asDeltaT(jd) / 86400;
  return { lon: asLongitude(name, tt), retro: asDiff(asLongitude(name, tt + 0.05), asLongitude(name, tt - 0.05)) < 0 };
}

/* Ascendant, midheaven and the twelve cusps. Placidus does not exist inside the polar circles:
   system comes back as 'whole' there. */
function asHouses(jd, lat, lon, system) {
  const T = (jd - 2451545) / 36525, n = asNutation(T + asDeltaT(jd) / 86400 / 36525), eps = n.eps;
  const ramc = asMod(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T + n.psi * asCos(eps) + lon);
  return asHousesAt(ramc, eps, lat, system);
}
// Secondary progressions: a day of the sky for each year of life. The midheaven moves as far as the Sun
// did (solar arc in longitude); the Ascendant and the cusps are the birth place's under that midheaven.
const AS_YEAR = 365.242199;
const asProgressed = (birth, jd) => birth + (jd - birth) / AS_YEAR;
function asHousesProgressed(birth, at, lat, lon, system) {
  const T = (at - 2451545) / 36525, eps = asNutation(T + asDeltaT(at) / 86400 / 36525).eps;
  const mc = asHouses(birth, lat, lon, system).mc + asDiff(asBody('sun', at).lon, asBody('sun', birth).lon);
  return asHousesAt(asMod(asAtan2(asSin(mc) * asCos(eps), asCos(mc))), eps, lat, system);
}
// From the right ascension of the midheaven and the obliquity.
function asHousesAt(ramc, eps, lat, system) {
  const ofRa = ra => asAtan2(asSin(ra), asCos(ra) * asCos(eps));
  const mc = asMod(ofRa(ramc));
  let asc = asMod(asAtan2(asCos(ramc), -(asSin(ramc) * asCos(eps) + asTan(lat) * asSin(eps))));
  if (asMod(asc - mc) > 180) asc = asMod(asc + 180);
  if (system === 'placidus' && Math.abs(lat) < 90 - eps) {
    const cusp = (from, f, night) => {
      let ra = ramc + from;
      for (let k = 0; k < 60; k++) {
        const up = 90 + Math.asin(asTan(lat) * asTan(eps) * asSin(ra)) / AS_RAD, next = night ? ramc + 180 - f * (180 - up) : ramc + f * up;
        const d = Math.abs(next - ra);
        ra = next;
        if (d < 1e-7) break;
      }
      return asMod(ofRa(ra));
    };
    const c11 = cusp(30, 1 / 3), c12 = cusp(60, 2 / 3), c2 = cusp(120, 2 / 3, true), c3 = cusp(150, 1 / 3, true);
    return { asc, mc, system, cusps: [asc, c2, c3, mc + 180, c11 + 180, c12 + 180, asc + 180, c2 + 180, c3 + 180, mc, c11, c12].map(asMod) };
  }
  return { asc, mc, system: 'whole', cusps: asWhole(asc) };
}
function asWhole(asc) { const s = Math.floor(asMod(asc) / 30) * 30; return Array.from({ length: 12 }, (_, k) => asMod(s + 30 * k)); }
// 1 … 12
function asHouseOf(cusps, lon) {
  for (let k = 0; k < 12; k++) if (asMod(lon - cusps[k]) < asMod(cusps[(k + 1) % 12] - cusps[k])) return k + 1;
  return 12;
}

/* Clock time in a zone ('Europe/Bucharest' with its summer times, or '+02:00') → Julian day UT; null
   when the zone is not known. */
function asZoneOffset(zone, ms) {   // minutes east of UT
  const m = String(zone).match(/^(?:UTC|GMT)?\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i);
  if (m) return (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0));
  if (/^(UTC|GMT|UT)$/i.test(zone)) return 0;
  try {
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(ms)).forEach(x => { p[x.type] = +x.value; });
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms) / 60000;
  } catch (e) { return null; }
}
function asJulian(d, zone) {
  const wall = Date.UTC(d.y, d.mo - 1, d.d, d.h, d.mi);
  let off = asZoneOffset(zone, wall);
  if (off === null) return null;
  off = asZoneOffset(zone, wall - off * 60000);
  return (wall - off * 60000) / 86400000 + 2440587.5;
}
