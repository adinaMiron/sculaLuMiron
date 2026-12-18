/* The help pages (help/markdown.html, help/editor.html): one script for both.
   A page holds its text in two <template>s, #help-ro and #help-en, and says in
   window.HELP_PAGE its name in each language and which list of the manifest
   holds its buttons. This shows one language, sizes the screenshots from
   img/manifest.js, draws the button glossary and the contents, and runs the
   search. ?lang=ro|en picks the language, otherwise the shared
   "scula:ui-lang" preference. */
(function () {
  'use strict';
  var LANG_KEY = 'scula:ui-lang';
  var TEXT = {
    ro: {
      heading: 'Ajutor', toc: 'Cuprins',
      label: 'Caută în ajutor', q: 'Caută în ajutor…  ( / )', go: 'Caută', goTip: 'Caută; Enter trece la rezultatul următor',
      prev: 'Rezultatul anterior (Shift+Enter)', next: 'Rezultatul următor (Enter)', clear: 'Șterge căutarea (Esc)',
      lang: 'EN', langTip: 'English', top: 'Sus', where: 'Butoane:', zoom: 'Clic pentru mărimea reală',
      none: 'Nicio secțiune nu conține tot ce ai scris. Încearcă mai puține cuvinte sau altă formă a lor.',
      count: function (i, n, s) {
        var sec = s === 1 ? '1 secțiune' : (s % 100 === 0 || s % 100 >= 20 ? s + ' de secțiuni' : s + ' secțiuni');
        return (i ? i + ' / ' : '') + n + ' · ' + sec;
      }
    },
    en: {
      heading: 'Help', toc: 'Contents',
      label: 'Search the help', q: 'Search the help…  ( / )', go: 'Search', goTip: 'Search; Enter moves to the next match',
      prev: 'Previous match (Shift+Enter)', next: 'Next match (Enter)', clear: 'Clear the search (Esc)',
      lang: 'RO', langTip: 'Română', top: 'Top', where: 'Buttons:', zoom: 'Click for full size',
      none: 'No section holds everything you typed. Try fewer words or another form of them.',
      count: function (i, n, s) { return (i ? i + ' / ' : '') + n + ' · ' + s + (s === 1 ? ' section' : ' sections'); }
    }
  };
  // The page's own words: its name, and which of the manifest's button lists it shows.
  var PAGE = window.HELP_PAGE;
  ['ro', 'en'].forEach(function (l) {
    TEXT[l].sub = PAGE[l];
    TEXT[l].title = TEXT[l].heading + ' — ' + PAGE[l];
  });
  var $ = function (id) { return document.getElementById(id); };
  var body = $('help-body'), toc = $('hp-toc'), q = $('hp-q');
  var lang = 'ro';
  var hits = [], cur = -1, searched = null, timer = 0;

  function shots() {
    var m = (window.HELP_SHOTS && window.HELP_SHOTS[lang]) || {};
    return { shots: m.shots || {}, buttons: m[PAGE.buttons] || [] };
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function img(file, m, alt, lazy) {
    var i = el('img');
    if (lazy) i.loading = 'lazy';   // before src, or it has already started
    i.src = 'img/' + lang + '/' + file + '.png';
    i.width = m.w; i.height = m.h; i.alt = alt || '';
    i.decoding = 'async';
    return i;
  }

  /* ---- language and rendering ---- */
  function paintChrome() {
    var T = TEXT[lang];
    document.documentElement.lang = lang;
    document.title = T.title;
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = T[e.getAttribute('data-t')]; });
    [['placeholder', 'data-t-placeholder'], ['title', 'data-t-title'], ['aria-label', 'data-t-aria']].forEach(function (p) {
      document.querySelectorAll('[' + p[1] + ']').forEach(function (e) { e.setAttribute(p[0], T[e.getAttribute(p[1])]); });
    });
    $('hp-lang').textContent = T.lang;
  }

  function render() {
    body.textContent = '';
    body.appendChild($('help-' + lang).content.cloneNode(true));
    var S = shots();
    body.querySelectorAll('img[data-shot]').forEach(function (i) {
      var m = S.shots[i.getAttribute('data-shot')];
      if (!m) { (i.closest('figure') || i).remove(); return; }
      var n = img(i.getAttribute('data-shot'), m, i.alt, true);
      n.title = TEXT[lang].zoom;
      i.replaceWith(n);
    });
    var title = function (id) { var h = $(id); return h ? h.textContent : ''; };
    // The glossary: every bar button, its tooltip, and where it is explained.
    body.querySelectorAll('.hp-glossary').forEach(function (g) {
      var list = S.buttons.filter(function (b) { return b.group === g.getAttribute('data-group'); });
      if (!list.length) { g.remove(); return; }
      list.forEach(function (b) {
        var row = el('div', 'gl-row'), pic = el('span', 'gl-img');
        pic.appendChild(img(b.f, b, b.label));
        row.appendChild(pic);
        row.appendChild(el('span', 'gl-text', b.tip !== b.label ? b.tip : ''));
        var a = el('a', 'gl-sec', '→ ' + title(b.sec));
        a.href = '#' + b.sec;
        row.appendChild(a);
        g.appendChild(row);
      });
    });
    // Under each heading, the buttons that section is about.
    body.querySelectorAll('section > h3[id]').forEach(function (h) {
      if (h.id === 'buttons') return;
      var list = S.buttons.filter(function (b) { return b.sec === h.id; });
      if (!list.length) return;
      var p = el('p', 'hp-where');
      p.appendChild(el('span', 'hp-where-label', TEXT[lang].where));
      list.forEach(function (b) {
        var i = img(b.f, b, b.label);
        i.className = 'hp-chip';
        i.title = b.tip || b.label;
        p.appendChild(i);
      });
      h.after(p);
    });
    var none = el('p', '', TEXT[lang].none);
    none.id = 'hp-none'; none.hidden = true;
    body.appendChild(none);
    buildToc();
  }

  function buildToc() {
    toc.textContent = '';
    body.querySelectorAll('.hp-group').forEach(function (g) {
      var box = el('div', 'toc-g'), h2 = g.querySelector('h2');
      box.setAttribute('data-group', g.getAttribute('data-group'));
      var a = el('a', 'toc-h2', h2.textContent);
      a.href = '#' + h2.id;
      box.appendChild(a);
      g.querySelectorAll('section > h3[id]').forEach(function (h) {
        var l = el('a', 'toc-h3');
        l.href = '#' + h.id;
        l.setAttribute('data-sec', h.id);
        l.appendChild(el('span', '', h.textContent));
        l.appendChild(el('span', 'toc-n'));
        box.appendChild(l);
      });
      toc.appendChild(box);
    });
  }

  function setLang(l, write) {
    if (l !== 'ro' && l !== 'en') return;
    var at = currentId();
    lang = l;
    paintChrome();
    render();
    searched = null;
    if (q.value.trim()) runSearch(); else showAll();
    if (at && !q.value.trim()) jump(at);
    if (write) { try { localStorage.setItem(LANG_KEY, l); } catch (e) {} }
    try { history.replaceState(null, '', '?lang=' + l + location.hash); } catch (e) {}
    spy();
  }

  /* ---- search: every word must be in the section; case and diacritics ignored ---- */
  function fold(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  function unmark() {
    body.querySelectorAll('mark.hp-hit').forEach(function (m) {
      var p = m.parentNode;
      p.replaceChild(document.createTextNode(m.textContent), m);
      p.normalize();
    });
    hits = []; cur = -1;
  }

  function mark(root, terms) {
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(function (node) {
      var text = node.data, whole = fold(text);
      if (!terms.some(function (t) { return whole.indexOf(t) !== -1; })) return;
      var f = '', map = [];
      for (var i = 0; i < text.length; i++) {
        var c = fold(text[i]);
        for (var j = 0; j < c.length; j++) { f += c[j]; map.push(i); }
      }
      var ranges = [];
      terms.forEach(function (t) {
        for (var k = f.indexOf(t); k !== -1; k = f.indexOf(t, k + t.length)) ranges.push([map[k], map[k + t.length - 1] + 1]);
      });
      ranges.sort(function (a, b) { return a[0] - b[0]; });
      var merged = [];
      ranges.forEach(function (r) {
        var last = merged[merged.length - 1];
        if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice());
      });
      for (var r = merged.length - 1; r >= 0; r--) {
        var mid = node.splitText(merged[r][0]);
        mid.splitText(merged[r][1] - merged[r][0]);
        var m = el('mark', 'hp-hit');
        mid.parentNode.replaceChild(m, mid);
        m.appendChild(mid);
      }
    });
  }

  function showAll() {
    unmark();
    body.querySelectorAll('.hp-group, section').forEach(function (s) { s.hidden = false; });
    toc.querySelectorAll('.toc-g, a').forEach(function (a) { a.hidden = false; });
    toc.querySelectorAll('.toc-n').forEach(function (n) { n.textContent = ''; });
    $('hp-none').hidden = true;
    $('hp-count').textContent = '';
    $('hp-prev').disabled = $('hp-next').disabled = true;
    $('hp-clear').hidden = !q.value;
  }

  function runSearch() {
    clearTimeout(timer);
    var text = q.value.trim();
    if (text === searched) return;
    var before = searched;
    searched = text;
    var terms = fold(text).split(/\s+/).filter(Boolean);
    if (!terms.length) {
      var keep = hits[cur] && hits[cur].closest('section');
      showAll();
      if (keep) jump(keep.querySelector('h3').id);
      return;
    }
    unmark();
    var found = 0;
    body.querySelectorAll('section').forEach(function (s) {
      var t = fold(s.textContent), ok = terms.every(function (w) { return t.indexOf(w) !== -1; });
      s.hidden = !ok;
      var link = toc.querySelector('a[data-sec="' + s.getAttribute('data-sec') + '"]');
      if (ok) { found++; mark(s, terms); }
      if (link) {
        link.hidden = !ok;
        link.querySelector('.toc-n').textContent = ok ? String(s.querySelectorAll('mark.hp-hit').length || '') : '';
      }
    });
    body.querySelectorAll('.hp-group').forEach(function (g) {
      var any = !!g.querySelector('section:not([hidden])');
      g.hidden = !any;
      var box = toc.querySelector('.toc-g[data-group="' + g.getAttribute('data-group') + '"]');
      if (box) box.hidden = !any;
    });
    hits = [].slice.call(body.querySelectorAll('mark.hp-hit'));
    cur = -1;
    $('hp-none').hidden = found > 0;
    $('hp-clear').hidden = false;
    $('hp-prev').disabled = $('hp-next').disabled = !hits.length;
    count(found);
    if (!before) window.scrollTo(0, 0);
    else if (hits[0]) hits[0].closest('section').scrollIntoView({ block: 'start' });
    spy();
  }

  function count(found) {
    if (found == null) found = body.querySelectorAll('section:not([hidden])').length;
    $('hp-count').textContent = hits.length || found ? TEXT[lang].count(cur + 1, hits.length, found) : '0';
  }

  function step(dir) {
    if (q.value.trim() !== searched) runSearch();
    if (!hits.length) return;
    if (cur >= 0) hits[cur].classList.remove('cur');
    cur = (cur + dir + hits.length) % hits.length;
    hits[cur].classList.add('cur');
    hits[cur].scrollIntoView({ block: 'center' });
    count();
  }

  function clearSearch() {
    q.value = '';
    runSearch();
    q.focus();
  }

  /* ---- position: the section being read ---- */
  function currentId() {
    var hs = body.querySelectorAll('section:not([hidden]) > h3[id]'), top = $('hp-bar').offsetHeight + 24, id = '';
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].getBoundingClientRect().top <= top) id = hs[i].id; else break;
    }
    return id || (hs[0] && hs[0].id) || '';
  }
  function jump(id) { var h = $(id); if (h) h.scrollIntoView({ block: 'start' }); }

  var spyQueued = false;
  function spy() {
    if (spyQueued) return;
    spyQueued = true;
    requestAnimationFrame(function () {
      spyQueued = false;
      var id = currentId();
      toc.querySelectorAll('a.on').forEach(function (a) { a.classList.remove('on'); });
      var a = id && toc.querySelector('a[data-sec="' + id + '"]');
      if (a) {
        a.classList.add('on');
        var r = a.getBoundingClientRect(), t = toc.getBoundingClientRect();
        if (r.top < t.top || r.bottom > t.bottom) toc.scrollTop += r.top - t.top - t.height / 3;
      }
      $('hp-top').hidden = window.scrollY < 600;
    });
  }

  function headHeight() {
    document.documentElement.style.setProperty('--hp-head', $('hp-bar').offsetHeight + 'px');
  }

  function openToc(open) {
    toc.classList.toggle('open', open);
    $('hp-toc-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  /* ---- wiring ---- */
  q.addEventListener('input', function () {
    $('hp-clear').hidden = !q.value;
    clearTimeout(timer);
    timer = setTimeout(runSearch, 160);
  });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); step(-1); }
  });
  $('hp-search').addEventListener('submit', function (e) { e.preventDefault(); step(1); });
  $('hp-prev').addEventListener('click', function () { step(-1); });
  $('hp-next').addEventListener('click', function () { step(1); });
  $('hp-clear').addEventListener('click', clearSearch);
  $('hp-lang').addEventListener('click', function () { setLang(lang === 'ro' ? 'en' : 'ro', true); });
  $('hp-toc-btn').addEventListener('click', function () { openToc(!toc.classList.contains('open')); });
  $('hp-top').addEventListener('click', function () { window.scrollTo(0, 0); });
  toc.addEventListener('click', function (e) { if (e.target.closest('a')) openToc(false); });
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', function () { headHeight(); spy(); });
  window.addEventListener('storage', function (e) { if (e.key === LANG_KEY && e.newValue !== lang) setLang(e.newValue, false); });
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); q.focus(); q.select(); }
    else if (e.key !== 'Escape') return;
    // Escape: the contents drawer first, then the search, then the field.
    else if (toc.classList.contains('open')) openToc(false);
    else if (q.value) { e.preventDefault(); clearSearch(); }
    else if (document.activeElement === q) q.blur();
  });
  // A screenshot opens at full size; any click or Escape closes it.
  body.addEventListener('click', function (e) {
    var i = e.target.closest('figure img');
    if (!i) return;
    var z = el('div');
    z.id = 'hp-zoom';
    z.setAttribute('role', 'dialog');
    z.setAttribute('aria-label', i.alt);
    var big = el('img');
    big.src = i.src; big.alt = i.alt;
    big.width = +i.getAttribute('width'); big.height = +i.getAttribute('height');
    z.appendChild(big);
    var close = function () { z.remove(); document.removeEventListener('keydown', esc, true); };
    var esc = function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } };
    z.addEventListener('click', close);
    document.addEventListener('keydown', esc, true);
    document.body.appendChild(z);
  });

  var wanted = new URLSearchParams(location.search).get('lang');
  if (wanted !== 'ro' && wanted !== 'en') {
    try { wanted = localStorage.getItem(LANG_KEY); } catch (e) {}
  }
  lang = wanted === 'en' ? 'en' : 'ro';
  paintChrome();
  render();
  showAll();
  headHeight();
  if (location.hash.length > 1) jump(decodeURIComponent(location.hash.slice(1)));
  spy();
})();
