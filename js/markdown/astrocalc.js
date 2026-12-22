/* Astrology: where the planets, asteroids, lunar nodes, Lilith and Priapus are at a moment, and the
   houses of a place — no network, no library. docs/FEATURES.md § U (Astrology).
   Planets and asteroids: JPL elements (astrodata.js, 1800–2100) carried to the moment from the knots on
   both sides and blended; Moon: Meeus, Astronomical Algorithms ch. 47; tropical zodiac, apparent
   positions seen from the Earth's centre. Checked against Swiss Ephemeris values in tests/astro.js.
   Before 1800 (AS_OLD) back to 8000 BC: the Sun and the planets from astrodata-long.js, a file loaded only
   when a date asks for it (asLoadLong); the Moon, the nodes, Lilith and Priapus from AS_MOON_OLD. Years are astronomical in
   the code: 0 = 1 BC, -6 = 7 BC; dates before 15.10.1582 are in the Julian calendar.
   Angles are degrees, times Julian days. */
const AS_RAD = Math.PI / 180;
const asSin = d => Math.sin(d * AS_RAD), asCos = d => Math.cos(d * AS_RAD), asTan = d => Math.tan(d * AS_RAD);
const asAtan2 = (y, x) => Math.atan2(y, x) / AS_RAD;
const asMod = d => ((d % 360) + 360) % 360;
const asDiff = (a, b) => asMod(a - b + 180) - 180;   // signed, -180 … 180
const AS_YEARS = [1800, 2100], AS_FIRST = -7999;   // the usual years, and the first one there is data for
const AS_OLD = 2378495;   // 30.12.1799: before 1 January 1800 in every zone
const AS_PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const AS_ASTEROIDS = ['chiron', 'ceres', 'pallas', 'juno', 'vesta'];
const AS_MOON_POINTS = ['lilith', 'priapus', 'node', 'south'];   // of the Moon's orbit

// TT − UT in seconds, every ten years from 1800; the last ones are predictions.
const AS_DT = [13.7, 12.5, 12, 7.5, 5.7, 7.1, 7.9, 1.6, -5.4, -5.9, -2.8, 10.5, 21.2, 24, 24.3, 29.1, 33.1, 40.2, 50.5, 56.9, 63.8,
  66.1, 69.4, 70, 72, 76, 81, 87, 94, 101, 109, 109];
// Before 1800: Espenak and Meeus, after Morrison and Stephenson. Known to minutes 2000 years ago, to hours in 8000 BC.
function asOldDeltaT(jd) {
  const y = 2000 + (jd - 2451545) / 365.25, poly = (x, c) => c.reduceRight((s, k) => s * x + k, 0);
  return y < -500 ? poly((y - 1820) / 100, [-20, 0, 32])
    : y < 500 ? poly(y / 100, [10583.6, -1014.41, 33.78311, -5.952053, -0.1798452, 0.022174192, 0.0090316521])
    : y < 1600 ? poly((y - 1000) / 100, [1574.2, -556.01, 71.23472, 0.319781, -0.8503463, -0.005050998, 0.0083572073])
    : y < 1700 ? poly(y - 1600, [120, -0.9808, -0.01532, 1 / 7129])
    : poly(y - 1700, [8.83, 0.1603, -0.0059285, 0.00013336, -1 / 1174000]);
}
function asDeltaT(jd) {
  if (jd < AS_OLD) return asOldDeltaT(jd);
  const x = Math.max(0, Math.min(AS_DT.length - 1.001, (jd - 2378496.5) / 3652.42)), i = Math.floor(x);
  return AS_DT[i] + (AS_DT[i + 1] - AS_DT[i]) * (x - i);
}

let asLoading = null, asLongFailed = false;   // a promise while the older years' file is on its way
const asLongReady = () => typeof AS_LONG !== 'undefined';
// Never rejects: afterwards asLongReady() tells. A classic script, so that it works from file:// too.
function asLoadLong() {
  if (asLongReady()) return Promise.resolve();
  return asLoading || (asLoading = new Promise(done => {
    const s = document.createElement('script');
    s.src = 'js/markdown/astrodata-long.js';
    s.onload = s.onerror = () => { asLoading = null; asLongFailed = !asLongReady(); if (asLongFailed) s.remove(); done(); asRedraw(); };
    document.head.appendChild(s);
  }));
}
const asKnots = {}, asOldKnots = {};
function asElements(name, old) {
  const kept = old ? asOldKnots : asKnots;
  if (kept[name]) return kept[name];
  const [step, scale, b64] = (old ? AS_LONG : AS_DATA)[name], bin = atob(b64), n = bin.length / 18, v = new Float64Array(n * 6);
  for (let k = 0; k < n * 6; k++) {
    const x = (bin.charCodeAt(k * 3) * 65536 + bin.charCodeAt(k * 3 + 1) * 256 + bin.charCodeAt(k * 3 + 2)) / 0x1000000;
    v[k] = k % 6 === 0 ? x * scale : k % 6 === 1 ? x : x * 360;
  }
  return (kept[name] = { step, n, v, start: old ? AS_LONG_START : AS_DATA_START });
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
function asHelio(name, t, old) {
  const { step, n, v, start } = asElements(name, old), x = (t - start) / step;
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
const asMoon = T => asMoonAt(T, asMoonArgs(T));   // mean equinox of date
function asMoonAt(T, g) {
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  let s = 3958 * asSin(119.75 + 131.849 * T) + 1962 * asSin(g.L - g.F) + 318 * asSin(53.09 + 479264.29 * T);
  for (let k = 0; k < AS_MOON.length; k += 5)
    s += AS_MOON[k + 4] * Math.pow(E, Math.abs(AS_MOON[k + 1])) * asSin(AS_MOON[k] * g.D + AS_MOON[k + 1] * g.M + AS_MOON[k + 2] * g.m + AS_MOON[k + 3] * g.F);
  return g.L + s / 1e6;
}
// Before 1800: what the angles above lack, as powers of T / 100, fitted to 40 000 positions of JPL's DE441, 8000 BC – 1900, with
// the precession of asAxes(). The Moon stays within 1' of it and the true node within 7'; the node and the perigee follow from L, F, M'.
const AS_MOON_OLD = {
  L: [-0.000052, -0.018277, -0.26879, 2.092211, -3.582069, -2.825733, -2.110208, -0.679897],
  D: [0.000648, 0.058196, 0.704546, 7.333336, 11.515812, 17.992079, 12.973842, 3.699478],
  M: [-0.005492, -0.186042, -1.785476, -7.722748, -17.738707, -21.040903, -12.687333, -3.043106],
  m: [-0.001185, -0.023178, -0.269662, 14.46351, -7.600517, -0.694346, -0.554082, -0.270117],
  F: [-0.000036, -0.014569, -0.23834, 0.392516, -2.025658, -2.943711, -2.20707, -0.6534]
};
function asOldMoonArgs(T) {
  const g = asMoonArgs(T);
  for (const k in AS_MOON_OLD) g[k] += AS_MOON_OLD[k].reduceRight((s, c) => s * T / 100 + c, 0);
  g.node = g.L - g.F; g.perigee = g.L - g.m;
  return g;
}
const asOldMoon = T => asMoonAt(T, asOldMoonArgs(T));
// The true node (the mean one and its swings), the mean apogee and perigee, and their opposites.
function asMoonPoint(name, T, g) {
  const psi = asNutation(T).psi, half = name === 'south' || name === 'lilith' ? 180 : 0;
  if (name === 'node' || name === 'south') {
    let n = g.node + psi + half;
    for (let k = 0; k < AS_NODE.length; k += 5) n += AS_NODE[k + 4] * asSin(AS_NODE[k] * g.D + AS_NODE[k + 1] * g.M + AS_NODE[k + 2] * g.m + AS_NODE[k + 3] * g.F);
    return asMod(n);
  }
  const u = g.perigee - g.node;   // the Moon's orbit → the ecliptic
  return asMod(g.node + asAtan2(asSin(u) * asCos(5.145396), asCos(u)) + psi + half);
}
// Nutation in longitude and the true obliquity.
function asNutation(T) {
  const g = asMoonArgs(T), L = 280.4665 + 36000.7698 * T;
  return {
    psi: (-17.2 * asSin(g.node) - 1.32 * asSin(2 * L) - 0.23 * asSin(2 * g.L) + 0.21 * asSin(2 * g.node)) / 3600,
    eps: 23.4392911 - 0.0130042 * T + (9.2 * asCos(g.node) + 0.57 * asCos(2 * L) + 0.1 * asCos(2 * g.L) - 0.09 * asCos(2 * g.node)) / 3600
  };
}
const asPrecession = T => (5029.0966 * T + 1.11113 * T * T) / 3600;   // general precession in longitude since J2000
// Sidereal zodiac: how far its 0° Aries stands past the tropical one at jd, 0 for a tropical chart. Lahiri: 23°15'00.7" on
// 21.03.1956. With the nutation of the moment, like the published tables and like asLongitude(), so that it cancels out.
// Every longitude computed here is tropical; asPart() and the search take this off, once, to name signs and degrees.
function asShift(zodiac, jd) {
  if (zodiac !== 'sidereal') return 0;
  const T = (jd - 2451545) / 36525;
  // Older years: where the equinox of the moment stands on the ecliptic of 1956, as Swiss Ephemeris does.
  if (jd < AS_OLD) return 23.245524743 - asOldOfDate(asAxes(T)[0], (2435553.5 - 2451545) / 36525) + asNutation(T).psi;
  return 23.245524743 + asPrecession(T) - asPrecession((2435553.5 - 2451545) / 36525) + asNutation(T).psi;
}
// Longitude of a J2000 ecliptic vector on the mean ecliptic and equinox of date.
function asOfDate(x, y, z, T) {
  const eta = (47.0029 * T - 0.03302 * T * T) / 3600, P = 174.876384 + (-869.8089 * T + 0.03536 * T * T) / 3600;
  const p = asPrecession(T);
  const a = x * asCos(P) + y * asSin(P), b = -x * asSin(P) + y * asCos(P);
  return P + p + asAtan2(b * asCos(eta) + z * asSin(eta), a);
}
function asEarth(t) {   // the table holds the Earth–Moon barycentre
  const T = (t - 2451545) / 36525, g = asMoonArgs(T), l = asMoon(T) - 1.39697 * T;
  const d = (385001 - 20905 * asCos(g.m)) / 149597870.7 / 82.3006, e = asHelio('earth', t);
  return [e[0] - d * asCos(l), e[1] - d * asSin(l), e[2]];
}
/* Before 1800. Long-term precession: Vondrák, Capitaine and Wallace 2011 (A&A 534, A22), good for 200 000 years.
   Each: polynomial in centuries, then [period, cos x, cos y, sin x, sin y], in seconds of arc; the ecliptic's pole
   (P, Q) and the equator's (X, Y). */
const AS_ECLIPTIC = [[5851.607687, -0.1189, -0.00028913, 1.01e-7], [-1600.8863, 1.1689818, -2e-7, -4.37e-7],
  [[708.15, -5486.751211, -684.66156, 667.66673, -5523.863691], [2309, -17.127623, 2446.28388, -2354.886252, -549.74745], [1620, -617.517403, 399.671049, -428.152441, -310.998056],
    [492.2, 413.44294, -356.652376, 376.202861, 421.535876], [1183, 78.614193, -186.387003, 184.778874, -36.776172], [622, -180.732815, -316.80007, 335.321713, -145.278396],
    [882, -87.676083, 198.296701, -185.138669, -34.74445], [547, 46.140315, 101.135679, -120.97283, 22.885731]]];
const AS_EQUATOR = [[5453.282155, 0.4252841, -0.00037173, -1.52e-7], [-73750.93035, -0.7675452, -0.00018725, 2.31e-7],
  [[256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853], [708.15, -8444.676815, 624.033993, 787.163481, 7774.939698], [274.2, 2600.009459, 1251.136893, 1251.296102, -2219.534038],
    [241.45, 2755.17563, -1102.212834, -1257.950837, -2523.969396], [2309, -167.659835, -2660.66498, -2966.79973, 247.850422], [492.2, 871.855056, 699.291817, 639.744522, -846.485643],
    [396.1, 44.769698, 153.16722, 131.600209, -1393.124055], [288.9, -512.313065, -950.865637, -445.040117, 368.526116], [231.1, -819.415595, 499.754645, 584.522874, 749.045012],
    [1610, -538.071099, -145.18821, -89.756563, 444.704518], [620, -189.793622, 558.116553, 524.42963, 235.934465], [157.87, -402.922932, -23.923029, -13.549067, 374.049623],
    [220.3, 179.516345, -165.405086, -210.157124, -171.33018], [1200, -9.814756, 9.344131, -44.919798, -22.899655]]];
function asPole([px, py, terms], T) {
  let x = px[0] + T * (px[1] + T * (px[2] + T * px[3])), y = py[0] + T * (py[1] + T * (py[2] + T * py[3]));
  for (const [period, cx, cy, sx, sy] of terms) {
    const a = 2 * Math.PI * T / period, c = Math.cos(a), s = Math.sin(a);
    x += c * cx + s * sx; y += c * cy + s * sy;
  }
  x *= AS_RAD / 3600; y *= AS_RAD / 3600;
  return [x, y, Math.sqrt(1 - x * x - y * y)];
}
// The equinox of T and the direction 90° further on its ecliptic, as J2000 ecliptic vectors.
const asAxesKept = new Map();   // an aspect asks for the same moment several times
function asAxes(T) {
  if (asAxesKept.has(T)) return asAxesKept.get(T);
  const c = 0.9174821430652418, s = 0.39777696911260595;   // the obliquity of J2000, 84381.406"
  const [p, q, w] = asPole(AS_ECLIPTIC, T), [x, y, z] = asPole(AS_EQUATOR, T), k = [p, -q, w], e = [x, y * c + z * s, z * c - y * s];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const n = cross(e, k), r = Math.hypot(...n), equinox = n.map(v => v / r);
  if (asAxesKept.size > 8) asAxesKept.clear();
  asAxesKept.set(T, [equinox, cross(k, equinox)]);
  return asAxesKept.get(T);
}
function asOldOfDate(v, T) {
  const [a, b] = asAxes(T), dot = u => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  return asAtan2(dot(b), dot(a));
}
function asOldLongitude(name, tt) {
  const T = (tt - 2451545) / 36525, psi = asNutation(T).psi;
  if (name === 'moon') return asMod(asOldMoon(T) + psi);
  if (AS_MOON_POINTS.includes(name)) return asMoonPoint(name, T, asOldMoonArgs(T));
  // As in asLongitude(). The barycentre → the Earth: 4700 km, so the Moon's direction to a degree is enough.
  const earth = t => {
    const u = (t - 2451545) / 36525, m = 134.9633964 + 477198.8675055 * u + 0.0087414 * u * u, e = asHelio('earth', t, true);
    const l = 218.3164477 + 481266.48424421 * u - 0.0018898 * u * u + 6.289 * asSin(m), d = (385001 - 20905 * asCos(m)) / 149597870.7 / 82.3006;
    return [e[0] - d * asCos(l), e[1] - d * asSin(l), e[2]];
  };
  let tau = 0, d;
  for (let k = 0; k < 2; k++) {
    const e = earth(tt - tau), p = name === 'sun' ? [0, 0, 0] : asHelio(name, tt - tau, true);
    d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
    tau = Math.hypot(d[0], d[1], d[2]) * 0.0057755183;
  }
  return asMod(asOldOfDate(d, T) + psi);
}
// Which bodies have a position at jd: the asteroids' data starts in 1800.
const asHas = (id, jd) => jd >= AS_OLD || !AS_ASTEROIDS.includes(id);

// Apparent longitude of a body at tt.
function asLongitude(name, tt) {
  if (tt < AS_OLD) return asOldLongitude(name, tt);
  const T = (tt - 2451545) / 36525;
  if (AS_MOON_POINTS.includes(name)) return asMoonPoint(name, T, asMoonArgs(T));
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

/* The calendar: Julian before 15 October 1582, Gregorian from then on. y is astronomical. */
function asDayNumber(y, mo, d) {   // the Julian day that starts at noon of that date
  const a = mo < 3 ? 1 : 0, Y = y + 4800 - a, days = d + Math.floor((153 * (mo + 12 * a - 3) + 2) / 5) + 365 * Y + Math.floor(Y / 4);
  return y * 10000 + mo * 100 + d < 15821015 ? days - 32083 : days - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045;
}
const asMs = (y, mo, d, h, mi) => (asDayNumber(y, mo, d) - 2440588) * 86400000 + (h * 60 + mi) * 60000;   // like Date.UTC, in that calendar
function asCalendar(ms) {   // and back
  const day = Math.floor(ms / 86400000), n = day + 2440588, min = Math.floor((ms - day * 86400000) / 60000);
  let c = n + 32082, century = 0;
  if (n >= 2299161) { const a = n + 32044, b = Math.floor((4 * a + 3) / 146097); c = a - Math.floor(146097 * b / 4); century = 100 * b; }
  const k = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * k / 4), m = Math.floor((5 * e + 2) / 153);
  return { y: century + k - 4800 + Math.floor(m / 10), mo: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1, h: Math.floor(min / 60), mi: min % 60 };
}

/* Clock time in a zone ('Europe/Bucharest' with its summer times, or '+02:00') → Julian day UT; null
   when the zone is not known. */
const AS_ZONES_FROM = (AS_OLD - 2440587.5) * 86400000;
function asZoneOffset(zone, ms) {   // minutes east of UT
  const m = String(zone).match(/^(?:UTC|GMT)?\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i);
  if (m) return (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0));
  if (/^(UTC|GMT|UT)$/i.test(zone)) return 0;
  if (ms < AS_ZONES_FROM) ms = AS_ZONES_FROM;   // before, each place kept its own mean time, all the time
  try {
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(ms)).forEach(x => { p[x.type] = +x.value; });
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms) / 60000;
  } catch (e) { return null; }
}
function asJulian(d, zone) {
  const wall = asMs(d.y, d.mo, d.d, d.h, d.mi);
  let off = asZoneOffset(zone, wall);
  if (off === null) return null;
  off = asZoneOffset(zone, wall - off * 60000);
  return (wall - off * 60000) / 86400000 + 2440587.5;
}
