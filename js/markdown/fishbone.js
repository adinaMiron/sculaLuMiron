/* Fishbone (Ishikawa) diagrams for the 5 whys — ```fishbone, docs/FEATURES.md § U.
   The text is a mind map's indented outline (diagram.js dgParseMindmap): the problem, then the
   categories, then under each cause the answer to its next "why?". `! ` before a cause marks it
   as a root cause. The modal edits it as `dg.mm`, with the mind map's own operations. */

const FB_SLOPE = 0.35;   // how far a bone leans towards the tail, per px away from the spine
const FB_INDENT = 26, FB_GAP = 8, FB_CLEAR = 22;

// `! ` is read on every line but the problem's.
function fbParse(text) {
  const model = dgParseMindmap(text);
  (function walk(n) {
    if (!n) return;
    n.children.forEach(c => {
      const m = c.label.match(/^!\s+(\S.*)$/);
      if (m) { c.mark = true; c.label = m[1]; }
      walk(c);
    });
  })(model.root);
  return model;
}
function fbSeed() {
  return [t('fbSeedRoot'), ...t('fbSeedCats').split('|').map(c => '  ' + c)].join('\n');
}

/* The first bone's foot is at 0,0 and the spine runs along y = 0 to the problem on the right.
   Bones go in pairs, above and below. A bone's causes stack beside it as an indented outline:
   depth 2 is the first why, each deeper level the next one. */
function fbLayout(root) {
  if (!root) return null;
  const all = [];
  function make(node, depth, path, parent, auto) {
    const size = depth === 0 ? 16 : 14, weight = depth === 0 ? 700 : depth === 1 || node.mark ? 600 : '';
    const rich = dgRich(node.label, depth === 1 ? 160 : 200, { font: (weight ? weight + ' ' : '') + size + 'px ' + DG_FAMILY,
      lh: depth === 0 ? 20 : 18, size, weight, cls: 'dg-label' });
    const lead = depth > 1 ? 24 : 0, tail = node.mark ? 22 : 0;
    const L = { node, depth, path, parent, rich, lead, tail, kids: [], x: 0, y: 0, eff: node.color || auto,
      w: rich.w + lead + tail + (depth === 0 ? 36 : depth === 1 ? 24 : 14), h: rich.h + (depth === 0 ? 28 : depth === 1 ? 14 : 8) };
    all.push(L);
    node.children.forEach((c, i) => L.kids.push(make(c, depth + 1, path === '' ? String(i) : path + '.' + i, L,
      depth === 0 ? DG_COLORS[(i + 1) % 6] : L.eff)));
    return L;
  }
  const R = make(root, 0, '', null, DG_DEFAULT);
  const bones = R.kids.map((cat, i) => {
    const rows = [];
    (function walk(L) { L.kids.forEach(k => { rows.push(k); walk(k); }); })(cat);
    return { cat, rows, side: i % 2 ? 1 : -1, col: i >> 1, rowsH: rows.reduce((s, r) => s + r.h + FB_GAP, 0) };
  });
  // Every bone on one side is as long as the longest there, so the categories line up.
  const len = side => Math.max(90, ...bones.filter(b => b.side === side).map(b => b.rowsH + FB_CLEAR + 8));
  const lens = { '-1': len(-1), 1: len(1) };
  const boneX = y => -FB_SLOPE * Math.abs(y);   // with the bone's foot at 0
  bones.forEach(b => {
    const { cat, rows, side } = b, end = side * lens[side];
    b.end = end;
    const left = Math.min(28, cat.w / 2);
    cat.x = boneX(end) - left;
    cat.y = side < 0 ? end - cat.h : end;
    let y = side < 0 ? end + 12 : end - 12 - b.rowsH + FB_GAP;
    rows.forEach(r => { r.y = y; y += r.h + FB_GAP; });
    b.ext = cat.w + 16;   // the room this bone needs before the next one
    cat.kids.forEach(first => {
      // A cause and its whys share one left edge, clear of the leaning bone on every row.
      const group = rows.filter(r => r === first || r.path.startsWith(first.path + '.'));
      const x = Math.max(...group.map(r => Math.max(boneX(r.y), boneX(r.y + r.h)) + 24 - (r.depth - 2) * FB_INDENT));
      group.forEach(r => {
        r.x = x + (r.depth - 2) * FB_INDENT;
        b.ext = Math.max(b.ext, r.x + r.w - Math.min(boneX(r.y), boneX(r.y + r.h)) + 24);
      });
    });
  });
  let foot = 0, last = 0;
  for (let c = 0; c * 2 < bones.length; c++) {
    const pair = bones.filter(b => b.col === c);
    last = foot;
    pair.forEach(b => { b.foot = foot; [b.cat, ...b.rows].forEach(L => { L.x += foot; }); });
    foot += Math.max(...pair.map(b => b.ext));
  }
  const tail = -Math.max(60, ...bones.filter(b => b.col === 0).map(b => FB_SLOPE * lens[b.side]));
  R.y = -R.h / 2;
  // The problem stands clear of whatever reaches its height.
  R.x = Math.max(last + 60, ...all.filter(L => L.parent && L.y < R.h / 2 + 10 && L.y + L.h > -R.h / 2 - 10).map(L => L.x + L.w + 24));
  return { root: R, all, bones, tail, byPath: new Map(all.map(L => [L.path, L])) };
}

function fbSvg(model, selPath) {
  const lay = fbLayout(model.root);
  if (!lay) return { svg: '', box: null, lay: null };
  const b = dgBounds(), R = lay.root, lines = [], nodes = [], over = [];
  const path = (d, color, w) => lines.push(`<path class="dg-fb-line" d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`);
  const head = (h, color) => lines.push(`<path d="${h.d}" fill="${color}"/>`);
  const sh = dgHead(R.x, 0, lay.tail, 0);
  path(`M${dgF(lay.tail)} 0H${dgF(sh.bx)}`, R.eff, 4);
  head(sh, R.eff);
  b.add(lay.tail, -6, R.x - lay.tail, 12);
  lay.bones.forEach(q => {
    const x = q.foot - FB_SLOPE * Math.abs(q.end), h = dgHead(q.foot, q.side * 2, x, q.end);
    path(dgPathD(x, q.end, h.bx, h.by), q.cat.eff, 3);
    head(h, q.cat.eff);
    q.rows.forEach(r => {
      const cy = r.y + r.h / 2, P = r.parent;
      path(r.depth === 2 ? `M${dgF(q.foot - FB_SLOPE * Math.abs(cy))} ${dgF(cy)}H${dgF(r.x)}`
        : `M${dgF(P.x + 12)} ${dgF(P.y + P.h)}V${dgF(cy)}H${dgF(r.x)}`, r.eff, 1.5);
    });
  });
  lay.all.forEach(L => {
    b.add(L.x, L.y, L.w, L.h);
    const cy = L.y + L.h / 2, isSel = selPath === L.path, c = L.eff;
    const [rx, op, sw] = L.depth === 0 ? [12, 0.35, 2] : L.depth === 1 ? [8, 0.22, 2] : [6, 0.08, 1];
    let s = `<g class="dg-mm-node${L.node.mark ? ' dg-fb-root' : ''}${isSel ? ' dg-selected' : ''}" data-path="${L.path}">` +
      `<rect x="${dgF(L.x)}" y="${dgF(L.y)}" width="${dgF(L.w)}" height="${dgF(L.h)}" rx="${rx}" fill="${c}" fill-opacity="${L.node.mark ? 0.35 : op}" stroke="${c}" stroke-width="${L.node.mark ? 3 : sw}"/>`;
    if (L.depth > 1) {   // which why this answers
      s += `<g class="dg-seq-num"><circle cx="${dgF(L.x + 14)}" cy="${dgF(cy)}" r="9" fill="${c}"/>` +
        `<text x="${dgF(L.x + 14)}" y="${dgF(cy)}" dy="0.35em" text-anchor="middle" font-size="11" font-weight="700" font-family="${DG_FAMILY}">${L.depth - 1}</text></g>`;
    }
    if (L.node.mark) {
      const tx = dgF(L.x + L.w - 15);
      s += `<circle cx="${tx}" cy="${dgF(cy)}" r="7" fill="none" stroke="${c}" stroke-width="2"/><circle cx="${tx}" cy="${dgF(cy)}" r="3" fill="${c}"/>`;
    }
    nodes.push(s + L.rich.draw(L.x + L.lead + (L.w - L.lead - L.tail) / 2, cy, c) + '</g>');
    if (isSel) over.push(dgOutline(L.x, L.y, L.w, L.h));
  });
  return { svg: lines.join('') + nodes.join('') + over.join(''), box: b.box(DG_PAD.fishbone), lay };
}

/* ── In the modal ── */
function fbSel() { return dg.sel && dg.lay ? dg.lay.byPath.get(dg.sel.path) : null; }
// The bar follows the selection: under the problem come categories, under anything else whys.
function fbState() {
  const L = fbSel(), depth = L ? L.depth : 0;
  const text = (id, key) => { const el = dgEl(id); el.setAttribute('data-i', key); el.textContent = t(key); };
  text('dg-mm-child', depth ? 'fbAddWhy' : 'fbAddCat');
  text('dg-mm-sibling', depth > 1 ? 'fbAddCause' : 'fbAddCatNext');
  dgEl('dg-mm-sibling').hidden = !depth;
  const btn = dgEl('dg-fb-mark');
  btn.disabled = !depth;
  btn.setAttribute('aria-pressed', String(!!(L && L.node.mark)));
}
function fbToggleMark() {
  const L = fbSel();
  if (!L || !L.parent) return;
  dgPush(); L.node.mark = !L.node.mark; dgRender();
}
// The drawing grows as whys are added: pan just enough to keep the selected box in view.
function fbReveal() {
  const L = fbSel(), r = dgStageRect(), M = 24;
  if (!L) return;
  const by = (a, size, room) => size > room - 2 * M || a < M ? M - a : a + size > room - M ? room - M - a - size : 0;
  dg.panX += by(dg.panX + L.x * dg.zoom, L.w * dg.zoom, r.width);
  dg.panY += by(dg.panY + L.y * dg.zoom, L.h * dg.zoom, r.height);
  dgView();
}
/* Arrows. In a bone, up / down walk its boxes in the order they are drawn, the category
   included; left / right go to the cause it explains and to its next why. Between categories,
   left / right walk one side of the spine and end at the problem. */
function fbMove(key) {
  const L = fbSel(), lay = dg.lay;
  if (!L) return;
  const right = key === 'ArrowRight', left = key === 'ArrowLeft', down = key === 'ArrowDown';
  let T = null;
  if (L.depth === 0) {
    const side = down ? 1 : -1, of = lay.bones.filter(b => b.side === side);
    if (!right && of.length) T = of[of.length - 1].cat;
  } else {
    const b = lay.bones[+L.path.split('.')[0]];
    if (L.depth === 1 && (left || right)) {
      const next = lay.bones[lay.bones.indexOf(b) + (right ? 2 : -2)];
      T = next ? next.cat : right ? lay.root : null;
    } else if (left) T = L.parent;
    else if (right) T = L.kids[0];
    else {
      const order = b.side < 0 ? [b.cat, ...b.rows] : [...b.rows, b.cat];
      T = order[order.indexOf(L) + (down ? 1 : -1)];
    }
  }
  if (T) { dg.sel = { type: 'mm', path: T.path }; dgRender(); fbReveal(); }
}

// Dragging a box onto another puts it, with its whys, under that one; onto the problem, it becomes a category.
function fbTarget(d, e) {
  const w = dgToWorld(e.clientX, e.clientY), own = d.path + '.';
  return dg.lay.all.find(L => L.path !== d.path && !L.path.startsWith(own) &&
    w.x >= L.x && w.x <= L.x + L.w && w.y >= L.y && w.y <= L.y + L.h) || null;
}
function fbDragMove(d, e) {
  if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
  d.moved = true;
  const world = dgEl('dg-world'), tr = `translate(${dgF((e.clientX - d.sx) / dg.zoom)} ${dgF((e.clientY - d.sy) / dg.zoom)})`;
  world.querySelectorAll('.dg-mm-node').forEach(g => {
    if (g.dataset.path === d.path || g.dataset.path.startsWith(d.path + '.')) g.setAttribute('transform', tr);
  });
  const T = fbTarget(d, e);
  world.querySelectorAll('.dg-outline').forEach(o => o.remove());
  if (T) world.insertAdjacentHTML('beforeend', dgOutline(T.x, T.y, T.w, T.h));
}
function fbDrop(d, e) {
  if (!d.moved) return;
  const T = fbTarget(d, e), L = dg.lay.byPath.get(d.path);
  if (T && L && T !== L.parent) {
    dgPush();
    const from = L.parent.node.children;
    from.splice(from.indexOf(L.node), 1);
    T.node.children.push(L.node);
    dg.sel = { type: 'mm', path: fbLayout(dg.mm.root).all.find(q => q.node === L.node).path };
  }
  dgRender(); fbReveal();
}
