/* ============================================================
   Wikilinks, tags and block anchors — Obsidian's link syntax.

     [[Note]]            a link to another note (here: a chapter)
     [[Note|shown as]]   …with its own display text
     [[Note#Section]]    …straight to one of its headings
     [[Note#^anchor]]    …straight to one ^block inside it
     [[#Section]]        a link *inside* the note being written
     [[#^anchor]]        …to a ^block inside it
     ![[…]]              an embed: an image is embedded, a note
                         becomes a card that opens it
     #tag                a tag
     text ^anchor        names the block that line is, so
                         [[#^anchor]] can point at it

   A link to a note that does not exist yet is still a legal link.
   Obsidian calls that unresolved, draws it dimmed and offers to
   create the note when you follow it; so does this. The graph
   draws unresolved notes too, unless "Existing notes only" is on.

   Everything here serves both the preview and the graph, and is
   the whole reason the graph has any edges. docs/FEATURES.md § G.
   ============================================================ */

// [[Name#sub|alias]] — the leading "!" is what makes it an embed.
const WIKI_RE = /(!?)\[\[\s*([^\[\]|]+?)\s*(?:\|\s*([^\[\]]*?)\s*)?\]\]/g;
// #tag — letters, digits, _ - and /, at least one letter. A markdown heading
// ("# Title") has a space after the hashes, which this class excludes.
const TAG_RE = /(^|[\s(\[{])#([\p{L}\p{N}_\/-]*[\p{L}_][\p{L}\p{N}_\/-]*)/gu;
// "#rrggbb" (or the 8-digit "#rrggbbaa") — a CSS hex colour written inline.
// Rendered as a small swatch next to the code, identically in the preview
// and the export. Tried before TAG_RE, since "#4F8A97" also satisfies the
// tag pattern (it has letters in it).
const HEX_COLOR_RE = /(^|[\s(\[{])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6})\b/g;
// "9:21 - 9:34" or "09:21-9:34" — a time range, spaces around "-" optional.
// The preview adds the length after it, and parseMarkdown() sums them per
// heading section. An end before the start is taken as past midnight.
const TIME_RANGE_RE = /(^|[^\d:])([01]?\d|2[0-3]):([0-5]\d)\s*-\s*([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g;
// "@2026-09-03 14:00-15:30" — a date flagged for the calendar. The pattern
// is ScuLaCal's, not this file's: the calendar page and any other page that
// learns to scrape dates must read the exact same syntax, so it lives once
// in the shared nav block (docs/FEATURES.md § L). Global, but only ever used
// through .replace(), which resets lastIndex itself.
const DATE_MARK_RE = window.ScuLaCal ? ScuLaCal.markRe() : /(?!)/g;
// "^@Castelul Peleș" — a place flagged for the map. Same arrangement as the
// date above: the syntax is ScuLaGeo's, in the shared nav block, so this page
// and map.html read one marker (docs/FEATURES.md § S). Also global, also only
// ever used through .replace().
const GEO_MARK_RE = window.ScuLaGeo ? ScuLaGeo.markRe() : /(?!)/g;
// "^anchor" at the very end of a line names that block.
const BLOCK_RE = /\s\^([A-Za-z0-9][A-Za-z0-9-]*)\s*$/;
const IMG_RE = /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico|tiff?)$/i;
// "Name>> " (or "Label >> ") at the start of a line — a task handed to
// whoever that name is, written the way a todo gets prefixed with its
// owner: "John>> buy milk". Runs on already-&gt;-escaped text (see
// mdUnescape note below), so it matches the escaped "&gt;&gt;", not a
// literal ">>". Anchored to line start (`^`, `m` flag — applyInline() is
// called per line/list-item/table-cell, and a paragraph's own newlines
// still count as line starts) rather than matching anywhere inline:
// nothing but position distinguishes "a name" from "any few words of
// prose", so without that anchor a greedy match runs backward and
// swallows whatever sentence happens to precede an unrelated ">> "
// elsewhere in the line.
const ASSIGNEE_WORD = "[\\p{L}\\p{N}][\\p{L}\\p{N}._'-]{0,20}";
const INLINE_ASSIGNEE_WORD = "[\\p{L}\\p{N}](?:[\\p{L}\\p{N}._'-]{0,19}[\\p{L}\\p{N}])?";
const ASSIGNEE_RE = new RegExp(
  `^(${ASSIGNEE_WORD}(?:[ \\t]+${ASSIGNEE_WORD}){0,3})([ \\t]?)&gt;&gt;(?=[ \\t])`,
  'gmu'
);
// `>>Name` can sit anywhere in a line, in a task or in ordinary text.
// Its direction makes the boundary unambiguous, so this form uses one name token.
const INLINE_ASSIGNEE_RE = new RegExp(
  '&gt;&gt;(' + INLINE_ASSIGNEE_WORD + ')(?![\\p{L}\\p{N}_\'-])', 'gu'
);

// "!nice" / "!important" / "!vital" — how much a line matters. Three levels,
// one word each, written straight into the markdown so the file stays plain
// text and greps like plain text. The syntax is English in both UI languages;
// only the label on the rendered pill is translated (i18n keys imp*).
//
// The lead class is the same guard TAG_RE uses: a marker starts a line or
// follows a space/bracket, so "wow!" and an "![[embed]]" never match, and the
// trailing lookahead is what keeps "!nicely" out. Unlike ASSIGNEE_RE this one
// is *not* anchored to the line — a marker is a fixed word, so there is no
// ambiguity about where it begins and it may sit anywhere in a line.
const IMP_LEVELS = ['nice', 'important', 'vital'];
const IMP_ICON = { nice: '\u{1F331}', important: '\u2B50', vital: '\u{1F525}' };
const IMP_RE = /(^|[\s(\[{])!(nice|important|vital)(?![\p{L}\p{N}_-])/gu;
// The marker a line already carries, with the space after it.
const IMP_LEAD_RE = /^!(?:nice|important|vital)(?![\p{L}\p{N}_-])[ \t]*/u;
// Everything that legally comes *before* the marker on a line: the bullet,
// the number, the "[ ]" of a task, the hashes of a heading, the "> " of a
// quote — and then an assignee prefix, because "Ana>> !vital call her" has
// to keep matching ASSIGNEE_RE, which is anchored to the line start.
const IMP_LINE_LEAD = new RegExp(
  '^([ \\t]*(?:[-*+][ \\t]+(?:\\[[ xX]\\][ \\t]+(?:~(?:inwork|onhold|blocked)[ \\t]+)?)?|\\d+\\.[ \\t]+|#{1,6}[ \\t]+|>[ \\t]+)?' +
  `(?:${ASSIGNEE_WORD}(?:[ \\t]+${ASSIGNEE_WORD}){0,3}[ \\t]?>>[ \\t]+)?)`,
  'u'
);

// parseMarkdown() escapes the text before applyInline() sees it, so a name
// arrives as "A &amp; B". Anything compared against a chapter title, or put
// back into an attribute, has to go through these.
const mdUnescape = s => String(s == null ? '' : s)
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const attrEsc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Strip the inline markdown a heading may carry, so "## **Newton**" reads and
// slugs as "Newton" everywhere — nav panel, preview anchor, graph label.
function mdPlain(raw) {
  return mdUnescape(mdAnimStrip(String(raw == null ? '' : raw)))
    .replace(WIKI_RE, (m, bang, target, alias) => alias || wikiDefaultLabel(parseWikiTarget(target)))
    // an importance marker on a heading is decoration, not part of its name:
    // dropping it here keeps the slug, the nav label and the graph label clean
    .replace(IMP_RE, '$1')
    // a course span, "[no-till]{.termen lang=en}" (js/markdown/course.js)
    .replace(/\[([^\[\]]+)\]\{(?:[ \t]*(?:\.termen|\.cite|lang=[A-Za-z0-9-]+))+[ \t]*\}/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .trim();
}

/* The one slug function. parseMarkdown() puts it on every heading as an id,
   the nav panel and every [[Note#Section]] link jump to that id, so all three
   have to agree — which they only do while this stays the single copy.
   `seen` (optional) is a counter object that keeps repeats unique. */
function headingSlug(raw, seen) {
  let s = mdPlain(raw).toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!s) s = 'section';
  if (seen) {
    seen[s] = (seen[s] || 0) + 1;
    if (seen[s] > 1) s += '-' + (seen[s] - 1);
  }
  return s;
}

// "Name#Section" / "Name#^anchor" / "#Section" / "#^anchor" → its parts.
function parseWikiTarget(raw) {
  const t = mdUnescape(raw).trim();
  const h = t.indexOf('#');
  const name = (h === -1 ? t : t.slice(0, h)).trim();
  const sub = (h === -1 ? '' : t.slice(h + 1)).trim();
  const block = sub.startsWith('^') ? sub.slice(1).trim() : '';
  return { name, sub, block, heading: block ? '' : sub };
}
function wikiDefaultLabel(p) {
  const tail = p.block ? '^' + p.block : p.heading;
  if (p.name && tail) return p.name + ' › ' + tail;
  return p.name || tail || '';
}

/* ── Which notes a [[link]] may point at ──
   Every chapter of every workbook, plus the loose document in the editor
   when it is not a chapter — otherwise a [[#Section]] link would have
   nothing to resolve against in a file that was merely opened. */
const WIKI_LOOSE = '__loose__';      // the id of the loose document, if any
let wikiIndexCache = null;
function invalidateWikiIndex() { wikiIndexCache = null; }
function wikiNotes() {
  if (wikiIndexCache) return wikiIndexCache;
  const notes = wbChapters.map(ch => {
    const book = wbBook(ch.workbookId);
    return {
      id: ch.id,
      chapterId: ch.id,
      title: ch.title,
      file: ch.file,
      base: ch.file.replace(/\.md$/i, ''),
      bookId: ch.workbookId,
      bookName: book ? book.name : '',
      folder: book ? book.folder : '',
      path: (book ? book.folder + '/' : '') + ch.file
    };
  });
  if (!wbCurrentId) {
    const name = (document.getElementById('current-file').textContent || 'untitled.md').trim();
    notes.push({
      id: WIKI_LOOSE, chapterId: null, title: name.replace(/\.(md|txt)$/i, ''),
      file: name, base: name.replace(/\.(md|txt)$/i, ''),
      bookId: null, bookName: '', folder: '', path: name, loose: true
    });
  }
  wikiIndexCache = notes;
  return notes;
}

// The note a name points at, or null when nothing carries that name.
// Obsidian prefers the nearest match; here that means the same workbook.
function resolveWiki(name, fromChapterId) {
  const want = mdUnescape(name).trim().toLowerCase();
  if (!want) return null;
  const notes = wikiNotes();
  const from = fromChapterId ? wbChapter(fromChapterId) : null;
  const tests = [
    n => n.path.toLowerCase() === want,
    n => n.path.replace(/\.md$/i, '').toLowerCase() === want,
    n => (n.bookName ? (n.bookName + '/' + n.title).toLowerCase() : '') === want,
    n => n.title.toLowerCase() === want,
    n => n.base.toLowerCase() === want,
    n => n.file.toLowerCase() === want
  ];
  for (const test of tests) {
    const hits = notes.filter(test);
    if (!hits.length) continue;
    return (from && hits.find(n => n.bookId === from.workbookId)) || hits[0];
  }
  return null;
}

// The note a [[link]] written inside `fromChapterId` refers to: an explicit
// name, or the note it was written in when the link starts with "#".
function wikiHome(fromChapterId) {
  if (fromChapterId) {
    const ch = wbChapter(fromChapterId);
    if (ch) return wikiNotes().find(n => n.chapterId === ch.id) || null;
  }
  return wikiNotes().find(n => n.id === WIKI_LOOSE) || null;
}

/* ── Rendering one [[link]] ──
   Preview gets a live <a> the click handler below knows how to follow.
   Export gets a real anchor when the target is inside the same document,
   and plain styled text otherwise: an exported page is one file, so it has
   nowhere to send a link that points at another chapter. */
function renderWikiLink(bang, target, alias, opts) {
  const forExport = !!(opts && opts.forExport);
  const p = parseWikiTarget(target);
  const embed = bang === '!';
  const label = (alias != null && alias !== '') ? alias : attrEsc(wikiDefaultLabel(p));

  if (embed && !p.sub && IMG_RE.test(p.name)) {
    return `<img src="${attrEsc(resolveImageSrc(p.name, forExport))}" alt="${attrEsc(p.name)}">`;
  }

  const note = p.name ? resolveWiki(p.name, wbCurrentId) : wikiHome(wbCurrentId);
  const here = !p.name || (note && note.id === (wikiHome(wbCurrentId) || {}).id);
  const anchor = p.block ? 'block-' + p.block : p.heading ? headingSlug(p.heading) : '';

  if (forExport) {
    if (here && anchor) return `<a href="#${attrEsc(anchor)}" class="wikilink">${label}</a>`;
    return `<span class="wikilink${note ? '' : ' is-unresolved'}">${label}</span>`;
  }
  const cls = 'wikilink' + (note ? '' : ' is-unresolved') + (embed ? ' is-embed' : '');
  const tip = note
    ? (note.bookName ? note.bookName + ' › ' : '') + note.title + (p.sub ? ' › ' + p.sub : '')
    : t('wlUnresolvedTip', p.name);
  return `<a class="${cls}" role="link" tabindex="0"` +
    ` data-wl-name="${attrEsc(p.name)}" data-wl-heading="${attrEsc(p.heading)}"` +
    ` data-wl-block="${attrEsc(p.block)}"` +
    ` title="${attrEsc(tip)}">${embed ? '↪ ' : ''}${label}</a>`;
}

function renderTag(lead, tag) {
  return `${lead}<a class="md-tag" role="link" tabindex="0" data-tag="${attrEsc(tag)}">#${tag}</a>`;
}

// "#4F8A97" → the code with a little colour chip in front of it. hex is
// strictly [0-9a-fA-F]{6,8} from HEX_COLOR_RE, so it is safe to drop into
// the inline style and the text as-is. Same output in preview and export.
function renderColorSwatch(lead, hex) {
  const css = '#' + hex;
  return `${lead}<span class="md-color"><span class="md-color-sw" style="background:${css}"></span>${css}</span>`;
}

/* "@2026-09-03 14:00-15:30" — a date and, optionally, a time or an interval.
   The syntax itself lives in ScuLaCal (the shared nav block) so that every
   page reads one syntax and the calendar page never has to guess; this
   function only turns a parsed marker into the pill.

   The label is written out in the current UI language rather than carrying
   a data-i key, because it is a formatted date, not a fixed string —
   calRepaintLang() re-formats it in place on a language switch. The export
   gets the same baked label and no repaint, since it ships without the app. */
function calDateWords(ymd) {
  try {
    return ScuLaCal.dayStart(ymd)
      .toLocaleDateString(UI === 'ro' ? 'ro-RO' : 'en-GB',
                          { day:'numeric', month:'short', year:'numeric' });
  } catch (e) { return ymd; }
}
function calMarkLabel(mark) {
  const d1 = calDateWords(mark.date);
  const spans = mark.endDate && mark.endDate !== mark.date;
  if (mark.allDay) return spans ? d1 + ' – ' + calDateWords(mark.endDate) : d1;
  if (spans) return d1 + ', ' + mark.time + ' – ' + calDateWords(mark.endDate) + ', ' + (mark.endTime || mark.time);
  return d1 + ', ' + mark.time + (mark.endTime ? '–' + mark.endTime : '');
}
// Called from the replace() below with its own `arguments`: the group order
// of ScuLaCal.markRe() is exactly what readMark() indexes into.
function renderDateMark(args) {
  const lead = args[1] || '';
  const mark = window.ScuLaCal && ScuLaCal.readMark(args);
  if (!mark) return args[0];        // "@2026-02-31" — leave the text alone
  // Every value here came out of normDate/normTime, so it is digits, "-"
  // and ":" only and needs no escaping.
  const a = ['data-d="' + mark.date + '"'];
  if (mark.endDate && mark.endDate !== mark.date) a.push('data-d2="' + mark.endDate + '"');
  if (mark.allDay) a.push('data-all="1"');
  else {
    a.push('data-t="' + mark.time + '"');
    if (mark.endTime) a.push('data-t2="' + mark.endTime + '"');
  }
  return `${lead}<span class="md-date" ${a.join(' ')}>\u{1F4C5} ${calMarkLabel(mark)}</span>`;
}
/* ── Pushing the flagged dates into the calendar — docs/FEATURES.md § L ──
   One button, the open chapter (or loose file). Its "@date"s become events
   in the shared store under its own sculaRef, and ScuLaCal.syncSource()
   replaces *what that chapter sent before* — so a marker that was edited
   moves, a marker that was deleted takes its event with it, and what other
   chapters sent stays as it is.

   The identity that makes that work is sculaKey: chapter + line + the
   marker text. Re-running the sync re-finds the same key and keeps the
   event's id, so anything pointing at it survives; change the line and it
   is a different event, which is the honest answer since the old one no
   longer exists in the source. */
function calTitleOf(line, hit) {
  let s = line.slice(0, hit.index) + line.slice(hit.index + hit.length);
  // the bullet, the "[ ]", the number, the hashes, the quote mark
  s = s.replace(/^\s*(?:[-*+]\s+(?:\[[ xX]\]\s+)?|\d+\.\s+|#{1,6}\s+|>\s+)/, '');
  s = s.replace(TASK_STATUS_LEAD_RE, '');
  s = s.replace(IMP_RE, '$1');
  s = s.replace(/^\s*[\p{L}\p{N}][\p{L}\p{N}._'-]{0,20}(?:[ \t]+[\p{L}\p{N}][\p{L}\p{N}._'-]{0,20}){0,3}[ \t]?>>[ \t]+/u, '');
  s = s.replace(new RegExp('>>' + INLINE_ASSIGNEE_WORD + "(?![\\p{L}\\p{N}_'-])", 'gu'), '');
  s = s.replace(WIKI_RE, (m, bang, target, alias) => alias || target);
  s = s.replace(TAG_RE, '$1');
  s = s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  return s.replace(/\s+/g, ' ').trim();
}
function calTagsOf(line) {
  const out = [];
  line.replace(TAG_RE, (m, lead, tag) => { out.push(tag); return m; });
  return out;
}
// The open note as wikiNotes() describes it, and the sculaRef its events carry.
// A loose file has no id, so its name stands in for one.
function calNote() {
  return wikiNotes().find(n => wbCurrentId ? n.chapterId === wbCurrentId : n.loose) || null;
}
function calLooseRef() { return 'loose:' + (wbFileLabel() || 'untitled.md'); }
function calScan(n, ref) {
  const events = [];
  const text = noteText(n);
  if (!text) return events;
  const rows = mdAnimLines(text);
  rows.forEach((line, i) => {
    ScuLaCal.findMarks(line).forEach(hit => {
      const tags = calTagsOf(line);
      let description = n.title + (n.bookName ? ' · ' + n.bookName : '');
      // "# @date" alone on a heading row: its first paragraph is the description
      const hm = /^#{1,6}[ \t]+(\S.*?)[ \t]*$/.exec(line);
      if (hm && hm[1] === hit.text) {
        let j = i + 1;
        while (j < rows.length && !rows[j].trim()) j++;
        const para = [];
        for (; j < rows.length && rows[j].trim() && !/^#{1,6}[ \t]/.test(rows[j]); j++) para.push(rows[j].replace(/\s+$/, ''));
        if (para.length) description = para.join('\n');
      }
      events.push(ScuLaCal.make({
        title: calTitleOf(line, hit) || n.title,
        allDay: hit.mark.allDay,
        date: hit.mark.date,
        time: hit.mark.time,
        endDate: hit.mark.endDate,
        endTime: hit.mark.endTime,
        colorId: '2',
        location: '',
        description,
        ext: {
          sculaSource: 'index.html',
          sculaSent: '1',       // sent by its chapter; calendar.html's dropOldDates()
          sculaRef: ref,
          sculaKey: ref + ':' + i + ':' + hit.text,
          sculaCal: n.bookName || n.title,
          sculaTags: tags.join(',')
        }
      }));
    });
  });
  return events;
}
// Returns the sync's promise so a caller can wait for it - the writes are a
// chain of IndexedDB transactions, so "the button was clicked" is not yet
// "the events are there".
async function calSyncCurrent() {
  if (!window.ScuLaCal) return null;
  const n = calNote();
  if (!n) return null;
  const ref = n.chapterId || calLooseRef();
  const events = calScan(n, ref);
  // Every loose file used to share one ref; what this file sent under it is its own.
  if (n.loose) await calMoveRef('loose', ref, e => ScuLaCal.priv(e, 'sculaCal') === n.title);
  const r = await ScuLaCal.syncSource('index.html', ref, events);
  ScuLaFolder.toast(events.length ? t('calSynced', [events.length, r.removed]) : t('calNoDates'),
                    t('calOpen'), openCalendar);
  return r;
}
// A loose file saved as a chapter takes the dates it has sent along.
async function calMoveRef(from, to, which) {
  if (!window.ScuLaCal) return;
  try {
    const mine = (await ScuLaCal.all()).filter(e => ScuLaCal.priv(e, 'sculaSource') === 'index.html'
      && ScuLaCal.priv(e, 'sculaRef') === from && (!which || which(e)));
    mine.forEach(e => {
      const p = e.extendedProperties.private;
      p.sculaRef = to;
      p.sculaKey = to + String(p.sculaKey || '').slice(from.length);
    });
    if (mine.length) await ScuLaCal.putMany(mine);
  } catch (e) {}
}
// A deleted chapter takes its events with it: nothing could send them again.
async function calDropChapters(chapters) {
  if (!window.ScuLaCal) return;
  for (const ch of chapters) {
    try { await ScuLaCal.syncSource('index.html', ch.id, []); } catch (e) {}
  }
}
// Two records of one chapter made one (wbFoldTwins): the dates the record
// that goes had sent move to the one that stays, unless that one already
// sent the same date from the same line.
async function calFoldChapter(from, to) {
  if (!window.ScuLaCal) return;
  try {
    const key = e => String(ScuLaCal.priv(e, 'sculaKey') || '');
    const sent = (await ScuLaCal.all()).filter(e => ScuLaCal.priv(e, 'sculaSource') === 'index.html');
    const have = new Set(sent.filter(e => ScuLaCal.priv(e, 'sculaRef') === to).map(e => key(e).slice(to.length)));
    await calMoveRef(from, to, e => !have.has(key(e).slice(from.length)));
    await ScuLaCal.syncSource('index.html', from, []);
  } catch (e) {}
}

// Open the calendar with the chapter its header leads back to. Flush first,
// like openKanban(), so the way back finds the latest text.
async function openCalendar() {
  if (!await flushChapter()) return;
  const ch = wbCurrentId && wbChapter(wbCurrentId);
  location.href = 'calendar.html' + (ch
    ? '?chapter=' + encodeURIComponent(ch.id) + '&title=' + encodeURIComponent(ch.title)
    : editor.value.trim() ? '?ref=' + encodeURIComponent(calLooseRef()) : '');
}

// The pills are generated, so a language switch has to re-format them.
function calRepaintLang() {
  document.querySelectorAll('#preview .md-date').forEach(el => {
    el.textContent = '\u{1F4C5} ' + calMarkLabel({
      date: el.dataset.d,
      endDate: el.dataset.d2 || el.dataset.d,
      allDay: el.dataset.all === '1',
      time: el.dataset.t,
      endTime: el.dataset.t2 || null
    });
  });
}

/* ── "^@" places, and the map they are drawn on — docs/FEATURES.md § S ──
   The marker itself is ScuLaGeo's (shared nav block), so this page only
   does two things with it: paint it in the preview and the export, and
   hand the open chapter over. */
function renderGeoMark(args, opts) {
  const lead = args[1] || '';
  const place = window.ScuLaGeo && ScuLaGeo.read(args[2]);
  if (!place) return args[0];         // a bare "^@" with nothing after it
  // The text came out of already-escaped markdown, so it goes back in as-is;
  // the one thing to keep out of an attribute is the quote character.
  const attr = place.query.replace(/"/g, '&quot;');
  const note = place.note ? ` <span class="geo-note">${place.note}</span>` : '';
  const coords = place.lat != null ? ' data-lat="' + place.lat + '" data-lon="' + place.lon + '"' : '';
  // Only the preview has a Hartă page to go to; the export's pill is inert.
  const link = opts && opts.forExport ? '' : ' role="link" tabindex="0"';
  return `${lead}<span class="md-geo"${link} data-q="${attr}"${coords}>\u{1F4CD} ${place.query}${note}</span>`;
}

// The open chapter as the payload map.html draws. Its title is what the
// header shows, so a loose "untitled.md" names itself the same way.
function mapScan() {
  const title = (document.getElementById('current-file') || {}).textContent || 'untitled.md';
  const payload = ScuLaGeo.scan(mdAnimLines(editor.value).join('\n'), { title: title.trim(), source: 'index.html' });
  payload.chapterId = wbCurrentId;    // where the map page's link back leads
  return payload;
}
// 🗺 — hand this chapter's places to the map page and go there. A chapter
// with no place is handed over too: the map opens empty, not on another one.
function openMap() {
  if (!window.ScuLaGeo) return false;
  ScuLaGeo.send(mapScan());
  location.href = 'map.html';
  return true;
}
// A place pill in the preview: the same hand-over, plus which of the places
// to land on. The n-th pill with an address is the n-th such place in the
// source. A pill the raw text does not spell the same way (emphasis inside
// the address, a filtered preview) still gets its place, appended.
function openMapAt(pill) {
  if (!window.ScuLaGeo) return false;
  const payload = mapScan();
  const q = pill.dataset.q || '';
  const nth = Array.from(preview.querySelectorAll('.md-geo'))
    .filter(el => el.dataset.q === q).indexOf(pill);
  const find = () => payload.layers.flatMap(l => l.items)
    .map((item, i) => ({ item, i })).filter(x => x.item.q === q)
    .sort((a, b) => a.item.line - b.item.line);
  let same = find();
  if (!same.length) {
    const place = ScuLaGeo.read(q);
    if (!place) return false;
    const note = pill.querySelector('.geo-note');
    payload.layers.push({ name: payload.title, items: [{
      q: place.query, note: note ? note.textContent : '', lat: place.lat, lon: place.lon,
      line: null, tags: [], context: ''
    }] });
    payload.count++;
    same = find();
    if (!same.length) return false;
  }
  ScuLaGeo.send(payload);
  // "at" ties the index to this list: once another one is handed over, the
  // address in the history no longer points at anything.
  location.href = 'map.html?place=' + same[Math.min(Math.max(nth, 0), same.length - 1)].i + '&at=' + payload.at;
  return true;
}
// Open the board at the current chapter; its scope picker can widen to the
// workbook or all workbooks. Flush first so the board sees the latest text.
async function openKanban() {
  if (!await flushChapter()) return;
  const scope = wbCurrentId ? '?scope=' + encodeURIComponent('c:' + wbCurrentId) : '';
  location.href = 'kanban.html' + scope;
}

// "Name>> " marks a task as handed to that person. name is already escaped
// (it came out of already-&gt;-escaped text), so it goes back in as-is. gap
// is the optional space/tab ASSIGNEE_RE allows between name and "&gt;&gt;"
// (as in "Design team >>") — kept outside the span, after it, so it isn't
// colored but isn't dropped from the rendered text either.
function renderAssignee(name, gap) {
  return `<span class="md-assignee">${name}</span>${gap}&gt;&gt;`;
}

/* ── Importance markers — docs/FEATURES.md § C ──────────────────────────
   "!vital" in the source renders as a coloured pill, and the CSS puts a
   matching edge on the block it leads (`:has(> .md-imp)`), so nothing here
   has to know whether it is inside a paragraph, a task or a heading.

   In the preview the pill is a link that searches for its own level, and
   its label carries `data-i` so applyUILang() re-translates it in place on
   a language switch — the preview is ordinary DOM, so that costs nothing.
   The export gets the label baked in and no `data-i`, because it ships
   without the app. */
function renderImportance(lead, level, opts) {
  const key = 'imp' + level.charAt(0).toUpperCase() + level.slice(1);
  const label = attrEsc(t(key));
  const ico = `<span class="md-imp-ico">${IMP_ICON[level]}</span>`;
  if (opts && opts.forExport) {
    return `${lead}<span class="md-imp md-imp-${level}">${ico}${label}</span>`;
  }
  return `${lead}<a class="md-imp md-imp-${level}" role="link" tabindex="0"` +
    ` data-imp="${level}" title="${attrEsc(t('impFindTip'))}">${ico}<span data-i="${key}">${label}</span></a>`;
}

// The marker goes after the bullet / number / "[ ]" / hashes / assignee, so
// the line stays valid markdown. Replaces whatever marker was there;
// `level` empty removes it. Blank lines
// are left alone — marking nothing is never what was meant.
function impSetLine(line, level) {
  if (!line.trim()) return line;
  const lead = line.match(IMP_LINE_LEAD)[1];
  const rest = line.slice(lead.length).replace(IMP_LEAD_RE, '');
  if (!level) return lead + rest;
  return lead + '!' + level + ' ' + rest;
}

// One click marks the caret's line, or every line the selection touches.
function setImportance(value) {
  if (!value) return;
  const level = value === 'none' ? '' : value;
  if (level && IMP_LEVELS.indexOf(level) === -1) return;
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const val = editor.value;
  const from = val.lastIndexOf('\n', start - 1) + 1;
  const nl = val.indexOf('\n', end);
  const to = nl === -1 ? val.length : nl;
  const block = val.slice(from, to).split('\n').map(l => impSetLine(l, level)).join('\n');
  editor.setRangeText(block, from, to, 'end');
  // setRangeText fires no `input`, so the textarea's own oninput chain
  // (updatePreview / updateStatus / scheduleAutosave) has to be run by hand.
  updatePreview(); updateStatus(); scheduleAutosave();
}

// Clicking a pill answers "what else is this important?" — the search panel
// already does that, and the marker is plain text, so the query is the token.
function impFind(level) {
  if (IMP_LEVELS.indexOf(level) === -1) return;
  const q = document.getElementById('find-q');
  if (!findIsOpen()) togglePanelById('find-panel');
  q.value = '!' + level;
  fdState.q = q.value;
  fdRefresh();
  q.focus(); q.select();
}

// "…text ^anchor" → the text, and the name of the block it is.
function takeBlockId(line) {
  const m = line.match(BLOCK_RE);
  return m ? { text: line.slice(0, m.index), id: m[1] } : { text: line, id: '' };
}
function liWithBlockId(text, opts) {
  const b = takeBlockId(text);
  // A bullet may hold a causal chain; it stays a bullet, and the chain is
  // drawn inside it. docs/FEATURES.md § M.
  const cz = parseCausalLine(b.text);
  const body = cz ? mdCausalHtml(cz, opts) : applyInline(b.text, opts);
  return `<li${b.id ? ` id="block-${attrEsc(b.id)}"` : ''}>${body}</li>`;
}

/* The chain as the preview draws it: a chip per key word, a coloured glyph
   per arrow. The terms go through applyInline, so one written [[like this]]
   is still a link and one written #like-this is still a tag. An arrow
   written "-[cumpără]>" becomes a line long enough for its words, which sit
   above it. */
function mdCausalHtml(cz, opts) {
  const html = cz.terms.map((term, i) => {
    const chip = `<span class="md-cause-term">${applyInline(term.raw, opts)}</span>`;
    if (i >= cz.arrows.length) return chip;
    const a = cz.arrows[i];
    const cls = 'md-cause-arrow ' + (a.sign < 0 ? 'md-cause-neg' : 'md-cause-pos') + (a.delay ? ' md-cause-delay' : '');
    if (a.label) {
      return chip + `<span class="${cls} md-cause-labeled"><span class="md-cause-label">${applyInline(a.label, opts)}</span><span class="md-cause-line"></span></span>`;
    }
    return chip + `<span class="${cls}">${(a.delay ? '⋯' : '') + (a.sign < 0 ? '⊣' : '→')}</span>`;
  }).join('');
  return `<div class="md-causal">${html}</div>`;
}

/* ══════════ Timeline — "#1969 - !Primul om pe Lună" ══════════
   Three characters and nothing else to learn: "#" opens the date, "!" opens
   what happened, and the "-" between them is the link that ties the two.
   What follows the "!" is ordinary markdown — a sentence, an ![image](…) or
   a [link](…) — so a timeline carries the same things a paragraph does.
   Consecutive lines are one timeline; docs/FEATURES.md § R. */

// A date, in the shapes people actually write one: a bare year, a year that
// narrows to a month or a day, or a day written the other way round. Kept as
// a source string because it is used inside TIMELINE_RE below.
const TL_DATE_SRC = '\\d{3,4}(?:[-./]\\d{1,2}){0,2}|\\d{1,2}[./]\\d{1,2}[./]\\d{3,4}|\\d{1,2}[./]\\d{3,4}';

/* The whole line has to be an entry, the way a causal chain has to be a whole
   line (§ M): "#" only opens a date when a "- !" follows it on the same line,
   so a #tag, a #rrggbb colour and a "# heading" are all left alone — none of
   them can match, and nothing fires by accident inside a sentence. The spaces
   around the "-" are required: without them "#2026-09" would eat its own
   separator. */
const TIMELINE_RE = new RegExp('^[ \\t]*#(' + TL_DATE_SRC + ')[ \\t]+-[ \\t]+(!.*\\S)[ \\t]*$');

const TL_IMG_RE = /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico|tiff?)(?:[?#].*)?$/i;

// Where a date sits on the line. A month or a day only refines the year, so
// "1969" and "1969-07-20" are comparable numbers and a timeline may mix them.
function tlDateValue(raw) {
  let m = raw.match(/^(\d{3,4})(?:[-./](\d{1,2}))?(?:[-./](\d{1,2}))?$/);
  if (!m) {
    const d = raw.match(/^(\d{1,2})[./](\d{1,2})[./](\d{3,4})$/);   // 21.09.2026
    if (d) m = [raw, d[3], d[2], d[1]];
    else {
      const my = raw.match(/^(\d{1,2})[./](\d{3,4})$/);             // 09.2026
      if (my) m = [raw, my[2], my[1], undefined];
    }
  }
  if (!m) return null;
  const y = +m[1], mo = m[2] ? +m[2] : 1;
  const d = m[3] ? +m[3] : 1;
  if (mo < 1 || mo > 12 || d < 1) return null;
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (d > days[mo - 1]) return null;
  return y + ((mo - 1) + (d - 1) / 31) / 12;
}

function parseTimelineLine(line) {
  const m = line.match(TIMELINE_RE);
  return m && tlDateValue(m[1]) !== null ? { date: m[1], body: m[2] } : null;
}

/* What the "!" opens. The marker doubles as the "!" of an image, so a picture
   is written the way it is written anywhere else — "![lună](luna.png)". The
   same shape pointing at something that is not a picture is what a person
   means by a link, so "![Apollo 11](https://…)" reads as one; anything else
   is the text with its marker removed, run through the ordinary inline pass
   so [[notes]], #tags and **bold** still work inside an entry. */
function tlContentHtml(body, opts) {
  const s = body.trim();
  if (/^!\[\[/.test(s)) return applyInline(s, opts);        // ![[embed]], as-is
  const img = s.match(/^!\[([^\]]*)\]\(([^)\s"]+)(?:\s+"[^"]*")?\)$/);
  if (img) return applyInline(TL_IMG_RE.test(img[2]) || /^data:image\//i.test(img[2]) ? s : s.slice(1), opts);
  return applyInline(s.slice(1), opts);
}

// The entry as one line of text, for the dot's tooltip. The input is already
// escaped, and every replace here keeps it that way.
function tlPlain(body) {
  return body.replace(/^!/, '')
    .replace(/!?\[\[\s*([^\[\]|]+?)\s*(?:\|\s*([^\[\]]*?)\s*)?\]\]/g, (m, a, b) => b || a)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .trim();
}

/* The block a run of entries becomes: the drawing, then the list. The drawing
   is a real <svg>, and it goes out whole into the exported page — the classes
   are what carry the colour, the way the rest of the preview does it. */
function mdTimelineHtml(entries, opts) {
  // The x of every dot is a percentage and every y is a pixel, so the drawing
  // stretches with the pane while the type, the dots and the spine keep the
  // size they were drawn at. A viewBox would scale the whole thing down
  // instead, and a date would end up four pixels tall in a narrow preview.
  const H = 98, AXIS = 74, X0 = 5, X1 = 95;     // X0/X1 in %, the rest in px
  const REF = 450;                              // px assumed when spacing labels
  const pct = px => (px / REF) * 100;
  const r2 = n => Math.round(n * 100) / 100;
  const vals = entries.map(e => tlDateValue(e.date));
  const known = vals.filter(v => v !== null);
  const lo = known.length ? Math.min.apply(null, known) : 0;
  const span = known.length ? Math.max.apply(null, known) - lo : 0;

  // Proportional where the dates allow it, evenly spaced where they don't
  // (one entry, or every entry on the same day). Two dots never land on top
  // of each other: the second is nudged along, so both stay readable.
  let prev = -Infinity;
  const xs = entries.map((e, i) => {
    const v = vals[i];
    let x = span > 0 && v !== null
      ? X0 + ((v - lo) / span) * (X1 - X0)
      : entries.length > 1 ? X0 + (i / (entries.length - 1)) * (X1 - X0) : (X0 + X1) / 2;
    if (x - prev < pct(22)) x = prev + pct(22);
    prev = x;
    return Math.min(x, 98);
  });

  const rowY = [34, 56];                 // a second row for a crowded stretch
  const rowEnd = [-Infinity, -Infinity];
  // The head is a <marker>, because nothing else can sit at the far end of a
  // line whose x is a percentage: neither a <polygon> nor a transform takes
  // one. Every timeline defines the same one under the same name, which is
  // what makes several of them on a page draw the same head.
  const parts = [
    `<defs><marker id="tl-head" class="tl-head" viewBox="0 0 10 10" refX="9" refY="5"`
    + ` markerWidth="5" markerHeight="5" orient="auto-start-reverse">`
    + `<path d="M0 0 L10 5 L0 10 z"/></marker></defs>`,
    `<line class="tl-axis" x1="1%" y1="${AXIS}" x2="98%" y2="${AXIS}" marker-end="url(#tl-head)"/>`
  ];
  entries.forEach((e, i) => {
    const x = xs[i], label = e.date, w = pct(label.length * 7.4);
    // The first and the last label hang inwards, or they would be cut off
    // by the edge of the block.
    const anchor = x <= X0 ? 'start' : x >= X1 ? 'end' : 'middle';
    const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    // A label that fits on neither row is dropped rather than drawn over its
    // neighbour — the dot and its number still say which entry it is.
    const row = left > rowEnd[0] + pct(10) ? 0 : left > rowEnd[1] + pct(10) ? 1 : -1;
    if (row >= 0) {
      rowEnd[row] = left + w;
      parts.push(`<line class="tl-tick" x1="${r2(x)}%" y1="${rowY[row] + 5}" x2="${r2(x)}%" y2="${AXIS - 11}"/>`);
      parts.push(`<text class="tl-date" x="${r2(x)}%" y="${rowY[row]}" text-anchor="${anchor}">${label}</text>`);
    }
    const tip = tlPlain(e.body);
    parts.push(`<g class="tl-point"><title>${label}${tip ? ' — ' + tip : ''}</title>`
      + `<circle class="tl-dot" cx="${r2(x)}%" cy="${AXIS}" r="9"/>`
      + `<text class="tl-idx" x="${r2(x)}%" y="${AXIS + 4}" text-anchor="middle">${i + 1}</text></g>`);
  });

  const aria = entries.length > 1
    ? entries[0].date + ' – ' + entries[entries.length - 1].date
    : entries[0].date;
  const list = entries.map(e =>
    mdSrcLine(mdAnimate(`<li class="tl-item"><span class="tl-when">${e.date}</span>`
    + `<div class="tl-what">${tlContentHtml(e.body, opts)}</div></li>`, e.anim), e.src)).join('');
  return `<div class="md-timeline">`
    + `<svg class="tl-svg" height="${H}" role="img" aria-label="${aria}">`
    + parts.join('') + `</svg>`
    + `<ol class="tl-list">${list}</ol></div>`;
}

// lineIdx is the source line number in editor.value (so a click on the
// checkbox can flip that exact line); pass null for the export path,
// which has no live editor to write back to.
function liWithTodo(mark, text, opts, lineIdx) {
  const b = takeBlockId(text);
  const checked = mark.toLowerCase() === 'x';
  const dataLine = lineIdx === null || lineIdx === undefined ? '' : ` data-line="${lineIdx}"`;
  const statusMatch = b.text.match(TASK_STATUS_LEAD_RE);
  const status = !checked && statusMatch ? Object.keys(TASK_STATUS_MARKERS).find(key => TASK_STATUS_MARKERS[key] === statusMatch[1]) : '';
  const key = status && 'taskStatus' + status.charAt(0).toUpperCase() + status.slice(1);
  const badge = status ? `<span class="task-status task-status-${status}"${opts && opts.forExport ? '' : ` data-i="${key}"`}>${attrEsc(t(key))}</span> ` : '';
  const body = statusMatch ? b.text.slice(statusMatch[0].length) : b.text;
  return `<li${b.id ? ` id="block-${attrEsc(b.id)}"` : ''} class="task-list-item"><input type="checkbox" class="task-checkbox"${dataLine}${checked ? ' checked' : ''}> ${badge}${applyInline(body, opts)}</li>`;
}

/* ── Following a link ── */

// The one place that jumps the preview to a heading or a ^block. The nav
// panel, every [[wikilink]] and the graph all land here, so they cannot
// drift apart on which element is "the" heading with that text.
// `keepSource` is set only by the nav panel, which is also about to run
// gotoSourceHeading(): it lets a tap stay on the Source tab instead of
// forcing Preview forward, since only one pane is on screen on a phone.
// Wikilinks and the graph always want Preview pulled forward — the target
// only exists rendered — so they leave it unset.
function gotoPreviewAnchor(id, keepSource) {
  if (!id) return false;
  return gotoPreviewEl(preview.querySelector('[id="' + String(id).replace(/["\\]/g, '\\$&') + '"]'), keepSource);
}
// The jump itself, for an element already found — a task's <li> has no id.
function gotoPreviewEl(el, keepSource) {
  if (!el) return false;
  if (isMobile()) {
    if (keepSource && document.body.classList.contains('view-source')) {
      closeAllPanels();
      return true;
    }
    setView('preview');
    closeAllPanels();
  } else if (!keepSource) splitReveal('preview');
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.classList.remove('md-target');
  void el.offsetWidth;                 // restart the flash on a second jump
  el.classList.add('md-target');
  setTimeout(() => el.classList.remove('md-target'), 1300);
  // A nav click and a search hit place the source themselves.
  if (keepSource || document.activeElement === editor) syncJump(null); else syncJump(el);
  return true;
}

// The other half of a nav-panel click: take the Markdown source to the same
// heading. The preview is jumped to by id, the textarea only knows offsets,
// so this one goes by line — the line updateNav() read the heading from.
// Selecting the whole heading line is what makes the landing visible, the
// same way fdGoto() shows a search hit.
function gotoSourceHeading(line) {
  if (typeof line !== 'number' || line < 0) return false;
  // On a phone only one pane is on screen. gotoPreviewAnchor() switches to
  // Preview when that isn't already the open tab, so only move the caret
  // here when Source is the one visible — otherwise it would raise the
  // keyboard behind a Preview the reader is looking at.
  if (isMobile() && !document.body.classList.contains('view-source')) return false;
  const start = fdOffsetOfLine(editor.value, line);
  const nl = editor.value.indexOf('\n', start);
  editor.focus();
  editor.setSelectionRange(start, nl === -1 ? editor.value.length : nl);
  editor.scrollTop = Math.max(0, editorMirrorAt(start).top - editor.clientHeight / 2);
  return true;
}

// Follow one [[link]]: switch chapter if it points elsewhere, then jump to
// the heading or block inside it. An unresolved name offers to become a
// real chapter, the way Obsidian creates the note when you follow the link.
async function followWikiLink(name, heading, block) {
  const anchor = block ? 'block-' + block : heading ? headingSlug(heading) : '';
  const note = name ? resolveWiki(name, wbCurrentId) : wikiHome(wbCurrentId);

  if (!note) { await offerToCreateNote(name); return; }
  if (note.chapterId && note.chapterId !== wbCurrentId) {
    await openChapter(note.chapterId);
  }
  if (anchor) {
    // The preview is rebuilt by openChapter(); give it the frame it needs.
    requestAnimationFrame(() => {
      if (!gotoPreviewAnchor(anchor)) wbSay(t('wlAnchorMissing', heading || '^' + block));
    });
  }
}

// A link to a note nobody has written yet. Obsidian creates it on the spot;
// here it becomes a chapter of the current workbook (or one you pick).
async function offerToCreateNote(name) {
  const title = mdUnescape(name).trim();
  if (!title) return;
  if (!confirm(t('confirmCreateNote', title))) return;
  let bookId = wbCurrentId ? (wbChapter(wbCurrentId) || {}).workbookId : null;
  if (!bookId) {
    if (wbBooks.length === 1) bookId = wbBooks[0].id;
    else if (!wbBooks.length) { const b = await createWorkbook(); bookId = b && b.id; }
    else {
      const names = wbBooks.map((b, i) => (i + 1) + '. ' + b.name).join('\n');
      const pick = prompt(t('promptPickWorkbook', names), '1');
      const idx = parseInt(pick, 10);
      bookId = wbBooks[idx - 1] ? wbBooks[idx - 1].id : null;
    }
  }
  if (!bookId) return;
  const ch = await createChapterNamed(bookId, title, '# ' + title + '\n\n');
  if (ch) wbSay(t('wlNoteCreated', title), true);
}

// newChapter() without the prompt — used by an unresolved link and by the
// graph, which both already know the title they want.
async function createChapterNamed(workbookId, title, content) {
  const book = wbBook(workbookId);
  if (!book) return null;
  if (!canLeaveEditor()) return null;
  if (!await flushChapter()) return null;
  const ch = {
    id: wbNewId('ch_'), workbookId: book.id, title,
    file: wbUniqueFile(book.id, title), content: content || '',
    created: Date.now(), updated: Date.now(), order: wbChaptersOf(book.id).length
  };
  wbChapters.push(ch);
  if (!await wbPersist(WB_CHAPTERS, ch)) { wbChapters.pop(); return null; }
  wbOpenBooks.add(book.id);
  loadChapterIntoEditor(ch);
  await wbMirrorWrite(book, ch, ch.content);
  return ch;
}

/* ── Markdown parser ──
   Single implementation shared by the live preview and the HTML export.
   Pass {forExport:true} for export: it rewrites relative image paths to
   `public/images/…` and recognises a bare image-path line as a standalone
   <img>. Preview (the default, forExport:false) shows a relative picture
   from the chosen folder when it is there (mdFolderImageSrc, editor.js) and
   otherwise leaves the path as-authored. */
// Only ordinary links and image sources may become live URL attributes.
// Check browser-ignored controls too, so "java\tscript:" cannot bypass this.
function mdSafeUrl(src, image) {
  const scheme = src.replace(/[\u0000-\u0020\u007f]/g, '').match(/^([a-z][a-z0-9+.-]*):/i);
  if (!scheme) return src;
  const protocol = scheme[1].toLowerCase();
  if (protocol === 'http' || protocol === 'https') return src;
  if (!image && (protocol === 'mailto' || protocol === 'tel')) return src;
  if (image && (protocol === 'blob' || /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp|x-icon);base64,/i.test(src))) return src;
  return '';
}

function resolveImageSrc(src, forExport) {
  src = mdSafeUrl(src, true);
  if (!src) return '';
  if (!forExport) return mdFolderImageSrc(src);
  const isAbsolute = /^(https?:\/\/|\/|data:|blob:)/i.test(src);
  return isAbsolute ? src : 'public/images/' + src;
}

// Rebuild authored spans using only the styles emitted by the toolbar.
// Never copy arbitrary attributes or CSS (including URL-bearing properties).
function mdSpanStyle(attrs) {
  const styles = [];
  const attributes = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of attrs.matchAll(attributes)) {
    if (match[1].toLowerCase() !== 'style') continue;
    for (const declaration of (match[2] || match[3] || match[4] || '').split(';')) {
      const pair = declaration.trim().match(/^(color|background-color|font-size)\s*:\s*(.*?)\s*$/i);
      if (!pair) continue;
      const property = pair[1].toLowerCase(), value = pair[2];
      const valid = property === 'font-size'
        ? /^\d+(?:\.\d+)?px$/i.test(value) && parseFloat(value) > 0
        : /^#[0-9a-f]{6}$/i.test(value);
      if (valid) styles.push(property + ':' + value);
    }
    break;
  }
  return styles.length ? ` style="${styles.join(';')}"` : '';
}

/* **bold**, *italic* and ***both***. The "*" rules see each HTML tag made so
   far (color/size spans, links, images) as one placeholder character, so a
   "*" inside an attribute is never a marker, markers may sit on either side
   of a tag, and a run made only of tags is not emphasized text. Markers that
   cross a tag boundary are then re-nested by mdNestInline(). */
function mdEmphasis(html) {
  const tags = [];
  const PH = '[\\uE000-\\uF8FF]';
  // Private-use characters already in the text would be misread as tags.
  const masked = /[-]/.test(html) ? html : html.replace(/<[^>]*>/g, tag =>
    tags.length > 0x18FF ? tag : String.fromCharCode(0xE000 + tags.push(tag) - 1));
  const marked = masked
    .replace(new RegExp(`\\*\\*\\*(?!${PH}*\\*)(.+?)\\*\\*\\*`, 'g'), '<strong><em>$1</em></strong>')
    .replace(new RegExp(`\\*\\*(?!${PH}*\\*\\*)(.+?)\\*\\*`, 'g'), '<strong>$1</strong>')
    .replace(new RegExp(`\\*(?!${PH}*\\*)(.+?)\\*`, 'g'), '<em>$1</em>');
  const html2 = tags.length ? marked.replace(/[-]/g,
    ch => tags[ch.charCodeAt(0) - 0xE000]) : marked;
  return mdNestInline(html2);
}

/* Make inline tags nest properly: a closing tag first closes the elements
   opened inside it and reopens them after it (only before content follows),
   so "<strong>a <span>b</strong> c</span>" keeps both styles on the right
   text. A closing tag for an element opened on an earlier line closes and
   reopens everything open around it; unclosed elements are left open. */
const MD_VOID_TAG_RE = /^(?:img|br|hr|input|wbr)$/;
function mdNestInline(html) {
  if (!/<\//.test(html)) return html;
  const out = [], stack = [];
  const show = () => { for (const el of stack) if (!el.shown) { out.push(el.open); el.shown = true; } };
  const close = el => { if (el.shown) out.push(`</${el.name}>`); };
  for (const part of html.split(/(<[^>]*>)/)) {
    if (!part) continue;
    const tag = part.match(/^<(\/?)([a-z][a-z0-9-]*)\b[^>]*>$/i);
    if (!tag) { show(); out.push(part); continue; }
    const name = tag[2].toLowerCase();
    if (!tag[1]) {
      show(); out.push(part);
      if (!MD_VOID_TAG_RE.test(name) && !part.endsWith('/>')) stack.push({ name, open: part, shown: true });
      continue;
    }
    let i = stack.length - 1;
    while (i >= 0 && stack[i].name !== name) i--;
    const above = stack.splice(i + 1);
    for (let j = above.length - 1; j >= 0; j--) close(above[j]);
    if (i >= 0) close(stack.pop()); else out.push(part);
    for (const el of above) { el.shown = false; stack.push(el); }
  }
  return out.join('');
}

function applyInline(text, opts) {
  const forExport = !!(opts && opts.forExport);
  // Equations first, so no rule below reaches inside one (js/markdown/math.js).
  const math = [];
  if (typeof mathExtractInline === 'function') text = mathExtractInline(text, math);
  const html = mdEmphasis(text
    .replace(INLINE_ASSIGNEE_RE, (m, name) => `&gt;&gt;<span class="md-assignee">${name}</span>`)
    // [[…]] before ![…](…): an embed is "![[" and both start with a bracket
    .replace(WIKI_RE, (m, bang, target, alias) => renderWikiLink(bang, target, alias, opts))
    // "Name>> " before the wikilink brackets are gone: an assignee name
    // can't itself contain "[[" or "]]", so order with WIKI_RE doesn't matter.
    .replace(ASSIGNEE_RE, (m, name, gap) => renderAssignee(name, gap))
    // before the image rule only for readability: "![" can never be a marker
    .replace(IMP_RE, (m, lead, level) => renderImportance(lead, level, opts))
    .replace(/!\[([^\]]*)\]\(([^)\s"]+)(?:\s+"([^"]*)")?\)/g,
      (_, alt, src, title) => `<img src="${attrEsc(resolveImageSrc(mdUnescape(src), forExport))}" alt="${attrEsc(mdUnescape(alt))}"${title ? ` title="${attrEsc(mdUnescape(title))}"` : ''}>`)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g,
      (_, label, src) => `<a href="${attrEsc(mdSafeUrl(mdUnescape(src), false))}" target="_blank" rel="noopener">${label}</a>`))
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // "@date" after the code rule for the same reason TAG_RE runs last: a
    // marker inside `inline code` now follows ">", which the lead class
    // excludes, so backticked text is left alone.
    .replace(DATE_MARK_RE, function () { return renderDateMark(arguments); })
    // "^@place" after the code rule too, and for the same reason — and
    // before TAG_RE, because a "#tag" is where a place's address ends: the
    // marker gives up the "#" and TAG_RE below still gets to paint it.
    .replace(GEO_MARK_RE, function () { return renderGeoMark(arguments, opts); })
    // "#rrggbb" as a swatch — before TAG_RE, which would otherwise eat it.
    // A "#" inside a <code> span produced above is preceded by ">", not a
    // space, so this leaves inline code alone (same guard TAG_RE relies on).
    .replace(HEX_COLOR_RE, (m, lead, hex) => renderColorSwatch(lead, hex))
    // last, and only after a space or a line start: by now every "#" this
    // pass produced sits right after ">" or a quote, so none of them match
    .replace(TAG_RE, (m, lead, tag) => renderTag(lead, tag));
  const done = renderTimeRanges(html);
  return math.length ? mathRestore(done, math) : done;
}

/* Time ranges — "9:21 - 9:34" gets "⏱ 13 min" after it. Runs on the
   finished inline HTML, on text between tags only, so a time inside a link
   address, `inline code` or an "@date" chip is left alone. While
   parseMarkdown() runs, each length is added to mdDurSink for the section
   total. The same pass shows ">=" / "<=" as "≥" / "≤" (the text is already
   escaped, so they are "&gt;=" / "&lt;="); "<=>", "<==", ">==", ">>=" and
   "<<=" are left as written. */
const MD_LE_RE = /(?<!&lt;)&lt;=(?!=|&gt;)/g;
const MD_GE_RE = /(?<![=-]|&gt;|&lt;)&gt;=(?!=)/g;
let mdDurSink = null;
function mdDurText(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}
function renderTimeRanges(html) {
  let skip = null;                       // closing tag we are waiting for
  return html.split(/(<[^>]*>)/).map(part => {
    if (part.charAt(0) === '<') {
      if (skip) { if (part.toLowerCase().startsWith(skip)) skip = null; }
      else if (/^<code\b/i.test(part)) skip = '</code';
      else if (/^<span class="md-date"/.test(part)) skip = '</span';
      return part;
    }
    if (skip) return part;
    return part.replace(MD_LE_RE, '≤').replace(MD_GE_RE, '≥').replace(TIME_RANGE_RE, (m, lead, h1, m1, h2, m2) => {
      let min = (+h2 * 60 + +m2) - (+h1 * 60 + +m1);
      if (min < 0) min += 24 * 60;
      if (mdDurSink) { mdDurSink.min += min; mdDurSink.n++; }
      return `${m} <span class="md-dur">⏱ ${mdDurText(min)}</span>`;
    });
  }).join('');
}

/* A fenced code block. In the preview it is a plain <pre><code>; in the
   exported HTML it is wrapped so a "Copy" button can sit in its corner
   (the button is wired up by the small script exportHtml() injects). */
function renderCodeBlock(codeLines, codeLang, forExport) {
  const inner = `<pre><code${codeLang ? ` class="language-${codeLang}"` : ''}>${codeLines.join('\n')}</code></pre>`;
  if (!forExport) return inner;
  return `<div class="code-block"><button type="button" class="code-copy" aria-label="Copiază codul">Copiază</button>${inner}</div>`;
}

/* A ```flow / ```mindmap / ```fishbone / ```sequence / ```cards / ```candles / ```astro fence is a diagram (js/markdown/diagram.js,
   js/markdown/cards.js, js/markdown/candles.js, js/markdown/astro.js, docs/FEATURES.md § U), a ```math fence an equation (js/markdown/math.js,
   § X), a ```calc fence a calculator (js/markdown/calc.js, § Y); every other fence stays a code block. */
function mdFenceHtml(codeLines, codeLang, codeStart, opts, calcScope) {
  const kind = codeLang.trim().toLowerCase();
  if (kind === 'notes') return mdNotesHtml(codeLines, opts);
  if (kind === 'calc' && typeof calcBlockHtml === 'function') return calcBlockHtml(codeLines, opts, calcScope);
  if (kind === 'math' && typeof mathBlockHtml === 'function') return mathBlockHtml(codeLines);
  if ((kind === 'flow' || kind === 'mindmap' || kind === 'fishbone' || kind === 'sequence' || kind === 'cards' || kind === 'candles' || kind === 'astro') && typeof renderDiagramBlock === 'function')
    return renderDiagramBlock(codeLines, kind, codeStart, opts);
  return renderCodeBlock(codeLines, codeLang, !!(opts && opts.forExport));
}

// A ```notes block: what the speaker says at this slide. A muted box in the
// preview; ▶ Present shows it only in the speaker's window (presnotes.js).
function mdNotesHtml(lines, opts) {
  if (opts && opts.forExport) return '';
  const outer = mdDurSink;
  mdDurSink = { min: 0, n: 0 };             // its hours are not the section's
  try {
    const body = lines.map(line => {
      const li = /^\s*[-*+]\s+(.*)/.exec(line);
      return `<div${li ? ' class="md-notes-li"' : ''}>${applyInline(li ? li[1] : line, opts) || '<br>'}</div>`;
    }).join('');
    return `<aside class="md-notes"><div class="md-notes-head">🗒 ${t('notesTitle')}</div>${body}</aside>`;
  } finally { mdDurSink = outer; }
}

function mdTableCells(row) {
  const cells = [''];
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    // Decode table escapes before inline rendering, including inside code.
    if (ch === '\\' && (row[i + 1] === '\\' || row[i + 1] === '|')) {
      cells[cells.length - 1] += row[++i];
    } else if (ch === '|') {
      cells.push('');
    } else {
      cells[cells.length - 1] += ch;
    }
  }
  return cells.slice(1, -1).map(c => c.trim());
}

const mdTableAligns = sepRow => sepRow.map(c => c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : 'left');

// A table as HTML, in pieces, "<table>" first. calc: its formula cells' results
// (shTable), or null. Also the tables of a ```calc block (js/markdown/calc.js).
function mdTableHtml(headers, aligns, body, calc, opts) {
  const cellHtml = (c, r, i) => {
    const f = calc && calc[r][i];
    if (!f) return [applyInline(c.replace(/^\\(?==)/, ''), opts), ''];
    return [f.html, ` class="md-calc" title="${attrEsc(f.title)}"`];
  };
  const out = ['<table>'];
  out.push('<thead><tr>' + headers.map((h,i) => { const [x, a] = cellHtml(h, 0, i); return `<th style="text-align:${aligns[i]}"${a}>${x}</th>`; }).join('') + '</tr></thead>');
  if (body.length) {
    out.push('<tbody>');
    body.forEach((cells, r) => {
      out.push('<tr>' + cells.map((c,i) => { const [x, a] = cellHtml(c, r + 1, i); return `<td style="text-align:${aligns[i]||'left'}"${a}>${x}</td>`; }).join('') + '</tr>');
    });
    out.push('</tbody>');
  }
  out.push('</table>');
  return out;
}

// The toolbar's escaped <span style="…"> markup back as spans, with only the
// safe styles (mdSpanStyle). Innermost spans first so overlapping toolbar
// selections render together in the preview, the exported HTML and cards.
function mdRestoreSpans(html) {
  let previous;
  do {
    previous = html;
    html = html.replace(/&lt;span\b((?:(?!&gt;)[\s\S])*?)&gt;((?:(?!&lt;span\b)[\s\S])*?)&lt;\/span&gt;/gi,
      (_, attrs, content) => `<span${mdSpanStyle(attrs)}>${content}</span>`);
  } while (html !== previous);
  return html;
}

// A line with only "---": a rule in the text, a new slide in ▶ Present
// (js/markdown/present.js cuts the chapter at these). "--- {push}" is also how
// that slide comes in.
const MD_BREAK_FX = ['push', 'fade', 'wipe', 'zoom'];
const MD_BREAK_RE = new RegExp('^-{3,}(?:[ \\t]+\\{(' + MD_BREAK_FX.join('|') + ')\\})?\\s*$');
const MD_BREAK_OUT = /^<hr\b[^>]* class="md-break">$/;

// The live preview (opts.lines) says where each block starts: data-src-line on
// headings, paragraphs, list items, lists, tables, code … is the line in the
// text that was parsed; mdSourceLine() gives the line in the editor.
function mdSrcLine(html, line) {
  return line === undefined ? html : html.replace(/^\s*<[a-z][a-z0-9]*(?: data-anim="[^"]*")?/i, `$& data-src-line="${line}"`);
}
function mdSourceLine(el) {
  const line = Number(el.dataset.srcLine);
  return wbPreviewLineMap ? wbPreviewLineMap[line] : line;
}

function parseMarkdown(md, opts) {
  // A chapter of the course site follows that site's rules (js/markdown/course.js).
  if (typeof ScuLaCourse === 'object' && ScuLaCourse.is(md)) return ScuLaCourse.render(md, opts);
  const outer = mdDurSink;
  mdDurSink = { min: 0, n: 0 };
  try { return parseMarkdownBlocks(md, opts); } finally { mdDurSink = outer; }
}

function parseMarkdownBlocks(md, opts) {
  const forExport = !!(opts && opts.forExport);
  const at = line => (opts && opts.lines && !forExport ? line : undefined);
  let html = mdRestoreSpans(md.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'));

  const lines = html.split('\n');
  const out = []; let inUL = false; let inOL = false;
  let inCode = false; let codeLang = ''; let codeLines = []; let codeStart = 0;
  let mathEnd = null; let mathLines = [];   // inside "$$" … "$$" (or "\[" … "\]")
  let tableBuffer = []; let tableStart = 0; let mathStart = 0;
  let timelineBuffer = [];
  const calcScope = { vars: new Map(), typed: [] };   // the $variables its ```calc blocks share
  const slugSeen = {};      // keeps two headings of the same name apart

  // The sum of the time ranges since the last heading, shown where the
  // section ends: before the next heading, or at the end of the text —
  // right under its last line, ahead of any trailing blank lines.
  function flushDuration() {
    const dur = mdDurSink;
    if (!dur || !dur.n) return;
    let end = out.length;
    while (end > 0 && (out[end - 1] === '<br>' || out[end - 1].anim || MD_BREAK_OUT.test(out[end - 1]))) end--;
    out.splice(end, 0, `<p class="md-dur-total">⏱ ${t('durTotal')}: <strong>${mdDurText(dur.min)}</strong></p>`);
    dur.min = 0; dur.n = 0;
  }

  // A run of "#date - !what" lines is one timeline — docs/FEATURES.md § R.
  function flushTimeline() {
    if (!timelineBuffer.length) return;
    const entries = timelineBuffer;
    timelineBuffer = [];
    out.push(mdSrcLine(mdTimelineHtml(entries, opts), entries[0].src));
  }

  function flushTable() {
    if (!tableBuffer.length) return;
    const rows = tableBuffer;
    tableBuffer = [];
    if (rows.length < 2) { rows.forEach((r, i) => out.push(mdSrcLine(`<p>${r}</p>`, at(tableStart + i)))); return; }
    const headers = mdTableCells(rows[0]);
    const sepRow = mdTableCells(rows[1]);
    const isSep = sepRow.every(c => /^:?-+:?$/.test(c));
    if (!isSep) { rows.forEach((r, i) => out.push(mdSrcLine(`<p>${applyInline(r, opts)}</p>`, at(tableStart + i)))); return; }
    const aligns = mdTableAligns(sepRow);
    const body = rows.slice(2).map(mdTableCells);
    // "=B2*C2", "=SUM(D2:D4)": a formula cell shows its result
    // (js/markdown/sheet.js, docs/FEATURES.md § Y); "\=" keeps the text.
    const calc = typeof shTable === 'function' ? shTable([headers].concat(body)) : null;
    // Dates down the first column and numbers beside them: drawn as a chart
    // above the table (js/markdown/chart.js, docs/FEATURES.md § W).
    if (typeof chTableHtml === 'function') {
      const shown = calc ? body.map((cells, r) => cells.map((c, i) => calc[r + 1][i] ? calc[r + 1][i].text : c)) : body;
      const chart = chTableHtml(headers, shown);
      if (chart) out.push(mdSrcLine(chart, at(tableStart)));
    }
    out.push(mdSrcLine('<table>', at(tableStart)), ...mdTableHtml(headers, aligns, body, calc, opts).slice(1));
  }

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    let line = lines[lineIdx];
    // fenced code block
    if (line.match(/^```/)) {
      if (!inCode) {
        flushTable(); flushTimeline();
        if (inUL) { out.push('</ul>'); inUL = false; }
        if (inOL) { out.push('</ol>'); inOL = false; }
        inCode = true;
        codeLang = line.slice(3).trim();
        codeLines = [];
        codeStart = lineIdx;
      } else {
        out.push(mdSrcLine(mdFenceHtml(codeLines, codeLang, codeStart, opts, calcScope), at(codeStart)));
        inCode = false; codeLines = []; codeLang = '';
      }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }

    // "Text {fade}": an animation for ▶ Present (js/markdown/anim.js, § AA).
    // Alone on a line it belongs to the block below. Never in the export.
    let anim = '';
    const brk = !mathEnd && MD_BREAK_RE.exec(line);
    if (!mathEnd && !brk) {
      ({ text: line, anim } = mdAnimTake(line));
      if (forExport && !line.trim() && anim) continue;
      if (forExport) anim = '';
      if (anim && !line.trim()) {
        flushTable(); flushTimeline();
        if (inUL) { out.push('</ul>'); inUL = false; }
        if (inOL) { out.push('</ol>'); inOL = false; }
        out.push({ anim });
        continue;
      }
    }

    // A display equation: "$$…$$" or "\[…\]" alone on a line, or lines
    // between "$$" and "$$" (or "\[" and "\]") — js/markdown/math.js, § X.
    if (typeof mathBlockHtml === 'function') {
      const bare = line.trim();
      if (mathEnd) {
        if (bare === mathEnd) { out.push(mdSrcLine(mathBlockHtml(mathLines), at(mathStart))); mathEnd = null; mathLines = []; }
        else mathLines.push(line);
        continue;
      }
      const one = /^\$\$(.*\S.*)\$\$$/.exec(bare) || /^\\\[(.*\S.*)\\\]$/.exec(bare);
      if (bare === '$$' || bare === '\\[' || (one && !/\$\$/.test(one[1]))) {
        flushTable(); flushTimeline();
        if (inUL) { out.push('</ul>'); inUL = false; }
        if (inOL) { out.push('</ol>'); inOL = false; }
        if (one) out.push(mdSrcLine(mdAnimate(mathBlockHtml([one[1]]), anim), at(lineIdx)));
        else { mathEnd = bare === '$$' ? '$$' : '\\]'; mathLines = []; mathStart = lineIdx; }
        continue;
      }
    }

    // table row
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      flushTimeline();
      if (inUL) { out.push('</ul>'); inUL = false; }
      if (inOL) { out.push('</ol>'); inOL = false; }
      if (!tableBuffer.length) tableStart = lineIdx;
      tableBuffer.push(line.trim());
      continue;
    } else {
      flushTable();
    }

    // A timeline entry, "#1969 - !Primul om pe Lună". Consecutive entries are
    // one block, and a blank line between two of them is part of it rather
    // than the end of it — people space a list out while writing it.
    const tl = parseTimelineLine(line);
    if (tl) {
      if (inUL) { out.push('</ul>'); inUL = false; }
      if (inOL) { out.push('</ol>'); inOL = false; }
      tl.anim = anim;
      tl.src = at(lineIdx);
      timelineBuffer.push(tl);
      continue;
    }
    if (timelineBuffer.length && line.trim() === '') {
      let j = lineIdx + 1;
      while (j < lines.length && lines[j].trim() === '') j++;
      if (j < lines.length && TIMELINE_RE.test(lines[j])) continue;
    }
    flushTimeline();

    if (brk || MD_BREAK_RE.test(line)) {
      if (inUL) { out.push('</ul>'); inUL = false; }
      if (inOL) { out.push('</ol>'); inOL = false; }
      out.push(mdSrcLine(`<hr${brk && brk[1] && !forExport ? ` data-fx="${brk[1]}"` : ''} class="md-break">`, at(lineIdx)));
      continue;
    }

    // A causal chain is a whole line — "stres -> insomnie -| concentrare" —
    // so it is decided before the heading and list branches, and closes an
    // open list the way any other block does. A bullet holding one is
    // handled inside liWithBlockId, which keeps it in its list.
    const cz = parseCausalLine(line);
    if (cz) {
      if (inUL) { out.push('</ul>'); inUL = false; }
      if (inOL) { out.push('</ol>'); inOL = false; }
      out.push(mdSrcLine(mdAnimate(mdCausalHtml(cz, opts), anim), at(lineIdx)));
      continue;
    }

    const hm = line.match(/^(#{1,6})\s+(.*)/);
    if (hm) {
      if (inUL) { out.push('</ul>'); inUL = false; }
      if (inOL) { out.push('</ol>'); inOL = false; }
      flushDuration();
      out.push(mdSrcLine(mdAnimate(`<h${hm[1].length} id="${attrEsc(headingSlug(hm[2], slugSeen))}">${applyInline(hm[2], opts)}</h${hm[1].length}>`, anim), at(lineIdx)));
      continue;
    }
    const olm = line.match(/^\d+\.\s+(.*)/);
    if (olm) {
      if (inUL) { out.push('</ul>'); inUL = false; }
      if (!inOL) { out.push(mdSrcLine('<ol>', at(lineIdx))); inOL = true; }
      out.push(mdSrcLine(mdAnimate(liWithBlockId(olm[1], opts), anim), at(lineIdx)));
      continue;
    }
    const tlm = line.match(/^[-*+]\s+\[([ xX])\]\s+(.*)/);
    if (tlm) {
      if (inOL) { out.push('</ol>'); inOL = false; }
      if (!inUL) { out.push(mdSrcLine('<ul class="task-list">', at(lineIdx))); inUL = true; }
      out.push(mdSrcLine(mdAnimate(liWithTodo(tlm[1], tlm[2], opts, forExport ? null : lineIdx), anim), at(lineIdx)));
      continue;
    }
    const lm = line.match(/^[-*+]\s+(.*)/);
    if (lm) {
      if (inOL) { out.push('</ol>'); inOL = false; }
      if (!inUL) { out.push(mdSrcLine('<ul>', at(lineIdx))); inUL = true; }
      out.push(mdSrcLine(mdAnimate(liWithBlockId(lm[1], opts), anim), at(lineIdx)));
      continue;
    }
    if (inUL) { out.push('</ul>'); inUL = false; }
    if (inOL) { out.push('</ol>'); inOL = false; }
    if (forExport) {
      const imgPathMatch = line.trim().match(/^([^\s<>&]+\.(png|jpe?g|gif|webp|svg|avif|bmp|ico|tiff?))\s*$/i);
      if (imgPathMatch) {
        const src = imgPathMatch[1];
        out.push(`<p><img src="${attrEsc(resolveImageSrc(mdUnescape(src), forExport))}" alt="${attrEsc(mdUnescape(src))}"></p>`);
        continue;
      }
    }
    const pb = takeBlockId(line);
    out.push(pb.text.trim() === ''
      ? '<br>'
      : mdSrcLine(mdAnimate(`<p${pb.id ? ` id="block-${attrEsc(pb.id)}"` : ''}>${applyInline(pb.text, opts)}</p>`, anim), at(lineIdx)));
  }
  flushTable(); flushTimeline();
  if (inCode) out.push(mdSrcLine(mdFenceHtml(codeLines, codeLang, codeStart, opts, calcScope), at(codeStart)));
  if (mathEnd) out.push(mdSrcLine(mathBlockHtml(mathLines), at(mathStart)));
  if (inUL) out.push('</ul>');
  if (inOL) out.push('</ol>');
  flushDuration();
  return mdAnimPlace(out).join('\n');
}

function updatePreview() {
  const responsibleChanged = wbPaintResponsibleSelect();
  const filtered = wbPreviewFilteredText(editor.value);
  const src = filtered.text;
  wbPreviewLineMap = filtered.lineMap;
  preview.innerHTML = parseMarkdown(src, { lines: true });
  apRefresh();          // ✨ Animate marks the blocks one can choose
  const current = wbCurrentId ? wbChapter(wbCurrentId) : null;
  const currentBook = current ? wbBook(current.workbookId) : null;
  const currentTodoFiltered = wbIsTodoBook(currentBook) && wbTodoOnly.has(currentBook.id);
  const treeState = JSON.stringify([
    wbCurrentId, wbTaskStatusFilter, wbResponsibleFilter, wbImportanceFilter,
    wbResponsibleFilter && current ? wbNamesForChapter(current).has(wbResponsibleFilter) : null,
    wbTaskStatusFilter ? wbChapterHasTaskStatus(editor.value, wbTaskStatusFilter) : null,
    currentTodoFiltered ? WB_OPEN_TASK_RE.test(editor.value) : null,
    wbImportanceFilter && current ? wbChapterHasImportanceTask(editor.value, wbImportanceFilter, currentTodoFiltered, wbResponsibleFilter, wbTaskStatusFilter) : null
  ]);
  if (responsibleChanged || treeState !== wbPreviewTreeState) renderWorkbooks();
  wbPreviewTreeState = treeState;
  updateNav();
  gvRefresh();          // the graph reads the open note; keep it honest
  fdLive();             // and so does the search panel
  gdRefresh();          // and the garden toolbox
  gdBtnRefresh();        // 🌱 only exists while a garden chapter is open
  tableRowBtnRefresh(); // and ⊞+ Row only while the chapter has a table
}

// Copy the rendered text so escaped HTML, indentation and line breaks survive.
async function copyPreviewCode(code, said) {   // said: the message, when it is not code
  const text = code.textContent;
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch (e) {
    // Also support file:// and browsers that deny the Clipboard API.
    const active = document.activeElement;
    const selection = window.getSelection();
    const ranges = selection ? Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i).cloneRange()) : [];
    const input = document.createElement('textarea');
    input.value = text;
    input.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(input);
    input.select();
    try { copied = document.execCommand('copy'); } catch (err) {}
    input.remove();
    if (active) active.focus({ preventScroll: true });
    if (selection) {
      selection.removeAllRanges();
      ranges.forEach(range => selection.addRange(range));
    }
  }
  ScuLaFolder.toast(copied ? said || t('codeCopied') : t('codeCopyFailed'));
}

/* Following a [[wikilink]] or a #tag from the preview. Delegated, because
   the preview is rebuilt from scratch on every keystroke. */
preview.addEventListener('click', e => {
  const pre = e.target.closest('pre');
  const code = e.target.closest('code') || (pre && pre.querySelector('code'));
  if (code) {
    e.preventDefault();
    copyPreviewCode(code);
    return;
  }
  const cb = e.target.closest('.task-checkbox');
  if (cb && cb.dataset.line !== undefined) {
    const previewLineIdx = Number(cb.dataset.line);
    const lineIdx = wbPreviewLineMap ? wbPreviewLineMap[previewLineIdx] : previewLineIdx;
    const lines = editor.value.split('\n');
    if (!Number.isInteger(lineIdx) || !lines[lineIdx]) return;
    lines[lineIdx] = taskSetLineStatus(lines[lineIdx], cb.checked ? 'done' : 'todo');
    undoMark(false);
    editor.value = lines.join('\n');
    updatePreview(); updateStatus(); scheduleAutosave();
    return;
  }
  const dgDl = e.target.closest('.dg-dl');
  if (dgDl) {
    const line = mdDiagramLine(dgDl.closest('.md-diagram'));
    if (line !== null) { e.preventDefault(); dgDownloadAt(line, dgDl.dataset.fmt); }
    return;
  }
  const dgEdit = e.target.closest('.dg-edit');
  if (dgEdit) {
    const line = mdDiagramLine(dgEdit.closest('.md-diagram'));
    if (line !== null) { e.preventDefault(); openDiagram({ line }); }
    return;
  }
  const wl = e.target.closest('.wikilink');
  if (wl) {
    e.preventDefault();
    followWikiLink(wl.dataset.wlName || '', wl.dataset.wlHeading || '', wl.dataset.wlBlock || '');
    return;
  }
  const tg = e.target.closest('.md-tag');
  if (tg) { e.preventDefault(); openGraphForTag(tg.dataset.tag || ''); return; }
  const im = e.target.closest('.md-imp');
  if (im) { e.preventDefault(); impFind(im.dataset.imp || ''); return; }
  const geo = e.target.closest('.md-geo');
  if (geo) { e.preventDefault(); openMapAt(geo); }
});
/* The editor line of a rendered diagram's opening fence, mapped the same
   way the task checkboxes are (the preview may be a filtered copy). */
function mdDiagramLine(fig) {
  if (!fig || fig.dataset.line === undefined) return null;
  const previewLineIdx = Number(fig.dataset.line);
  const lineIdx = wbPreviewLineMap ? wbPreviewLineMap[previewLineIdx] : previewLineIdx;
  return Number.isInteger(lineIdx) ? lineIdx : null;
}
preview.addEventListener('dblclick', e => {
  const fig = e.target.closest('.md-diagram');
  // Cards hold text to select and fields to type in: only ✎ Edit opens them.
  if (!fig || e.target.closest('.dg-dl') || fig.classList.contains('md-diagram-cards')) return;
  const line = mdDiagramLine(fig);
  if (line !== null) { e.preventDefault(); openDiagram({ line }); }
});
preview.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const hit = e.target.closest('.wikilink, .md-tag, .md-imp, .md-geo');
  if (hit) { e.preventDefault(); hit.click(); }
});

// Highlight the selected phrase in the rendered page. Ctrl+Shift+H advances
// through matches; Ctrl+Alt+Shift+H marks every occurrence.
let pageMatchQuery = '', pageMatchIndex = -1, pageMatchCaret = null;
const editorMatches = document.getElementById('editor-matches');
function paintEditorMatches(current = -1) {
  const text = editor.value, query = pageMatchQuery;
  editor.classList.toggle('has-page-matches', !!query);
  const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  if (!query) { editorMatches.textContent = ''; return; }
  fitOverEditor(editorMatches);
  const lower = text.toLocaleLowerCase(), needle = query.toLocaleLowerCase();
  let from = 0, at, index = 0, html = '';
  while ((at = lower.indexOf(needle, from)) !== -1) {
    html += esc(text.slice(from, at)) + '<mark class="page-match' + (index === current ? ' current' : '') + '">' + esc(text.slice(at, at + query.length));
    if (pageMatchIndex === -1 && pageMatchCaret != null) html += '<span class="page-match-caret" aria-hidden="true" style="left:' + pageMatchCaret + 'ch"></span>';
    html += '</mark>';
    from = at + query.length; index++;
  }
  editorMatches.innerHTML = html + esc(text.slice(from));
  editorMatches.scrollTop = editor.scrollTop; editorMatches.scrollLeft = editor.scrollLeft;
}
// The editor's box changes with the window, the split and the side panels
// (which resize it without a window resize); the text size calls in itself.
if (window.ResizeObserver) new ResizeObserver(() => { if (pageMatchQuery) paintEditorMatches(pageMatchIndex); }).observe(editor);
else window.addEventListener('resize', () => { if (pageMatchQuery) paintEditorMatches(pageMatchIndex); });
editor.addEventListener('scroll', () => { editorMatches.scrollTop = editor.scrollTop; editorMatches.scrollLeft = editor.scrollLeft; });
editor.addEventListener('input', () => paintEditorMatches(pageMatchIndex));
// In "all matches" mode the textarea has one native caret, so mirror a
// caret at the same offset in every mark and apply edits to every occurrence.
editor.addEventListener('keydown', e => {
  if (pageMatchIndex !== -1 || !pageMatchQuery || pageMatchCaret == null || document.activeElement !== editor) return;
  const query = pageMatchQuery;
  const lower = editor.value.toLocaleLowerCase(), needle = query.toLocaleLowerCase();
  const starts = []; let p = 0;
  while ((p = lower.indexOf(needle, p)) !== -1) { starts.push(p); p += query.length; }
  if (!starts.length) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault(); pageMatchCaret = Math.max(0, Math.min(query.length, pageMatchCaret + (e.key === 'ArrowLeft' ? -1 : 1)));
    paintEditorMatches(-1); return;
  }
  let remove = 0, insert = '';
  if (e.key === 'Backspace') { if (!pageMatchCaret) return; remove = -1; }
  else if (e.key === 'Delete') { if (pageMatchCaret >= query.length) return; remove = 1; }
  else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) insert = e.key;
  else return;
  e.preventDefault(); undoMark(false);
  let value = editor.value;
  starts.slice().reverse().forEach(start => {
    const at = start + pageMatchCaret;
    if (remove < 0) value = value.slice(0, at - 1) + value.slice(at);
    else if (remove > 0) value = value.slice(0, at) + value.slice(at + 1);
    else value = value.slice(0, at) + insert + value.slice(at);
  });
  editor.value = value;
  if (insert) { pageMatchQuery = query.slice(0, pageMatchCaret) + insert + query.slice(pageMatchCaret); pageMatchCaret++; }
  else if (remove) { pageMatchQuery = query.slice(0, pageMatchCaret + (remove < 0 ? -1 : 0)) + query.slice(pageMatchCaret + (remove > 0 ? 1 : 0)); if (remove < 0) pageMatchCaret--; }
  editor.setSelectionRange(editor.selectionStart, editor.selectionStart);
  updatePreview(); updateStatus(); scheduleAutosave(); paintEditorMatches(-1);
});
function highlightPageMatches(all) {
  const selection = window.getSelection();
  let query = selection && selection.toString().trim();
  if (!query && document.activeElement === editor) {
    query = editor.value.slice(editor.selectionStart, editor.selectionEnd).trim();
  }
  if (!query) query = pageMatchQuery;
  if (!query) return;
  if (query !== pageMatchQuery) { pageMatchQuery = query; pageMatchIndex = -1; }
  const count = (editor.value.toLocaleLowerCase().split(query.toLocaleLowerCase()).length - 1);
  if (!count) { paintEditorMatches(-1); return; }
  if (all) { pageMatchIndex = -1; pageMatchCaret = query.length; paintEditorMatches(-1); return; }
  pageMatchIndex = (pageMatchIndex + 1) % count;
  paintEditorMatches(pageMatchIndex);
}

/* ── Navigation panel ── */
// The panel lists the chapter's headings and, under each, the tasks written
// beneath it — every "- [ ]" / "- [x]" line, with its state's icon and colour.
// A chip per state above the list counts them and hides or shows that state;
// which ones are hidden is a per-browser preference, not part of the chapter.
const NAV_TASK_ORDER = ['todo', 'inwork', 'onhold', 'blocked', 'done'];
const NAV_TASK_HIDDEN_KEY = 'scula:navTaskHidden';
// The icon in the panel walks the three everyday states; the two side states
// go back to work, which is what usually happens to a task on hold.
const NAV_TASK_NEXT = { todo: 'inwork', inwork: 'done', done: 'todo', onhold: 'inwork', blocked: 'inwork' };
let navTaskHidden = new Set();
try { navTaskHidden = new Set(JSON.parse(localStorage.getItem(NAV_TASK_HIDDEN_KEY) || '[]')); } catch (e) {}
let navActiveLine = -1;       // the source line of the highlighted item, kept across rebuilds

function navToggleTaskState(status) {
  if (navTaskHidden.has(status)) navTaskHidden.delete(status); else navTaskHidden.add(status);
  try { localStorage.setItem(NAV_TASK_HIDDEN_KEY, JSON.stringify([...navTaskHidden])); } catch (e) {}
  updateNav();
}

// The text a task shows in the panel: no box, no state marker, no ^block id.
function navTaskText(line) {
  const match = mdAnimStrip(line).match(TASK_LINE_RE);
  return mdPlain(takeBlockId(match[4].replace(TASK_STATUS_LEAD_RE, '')).text);
}

// Advance one task from the panel. Through setRangeText, so it is one undo
// step; the caret is kept where it was, and the editor is not focused — on a
// phone that would raise the keyboard over the list being worked through.
function navCycleTask(line) {
  const val = editor.value;
  const from = fdOffsetOfLine(val, line);
  const nl = val.indexOf('\n', from);
  const to = nl === -1 ? val.length : nl;
  const old = val.slice(from, to);
  const status = taskLineStatus(old);
  if (!status) return;
  editor.setRangeText(taskSetLineStatus(old, NAV_TASK_NEXT[status]), from, to, 'preserve');
  navActiveLine = line;
  updatePreview(); updateStatus(); scheduleAutosave();
}

// The preview <li> of a source line. A narrowed preview (a toolbar filter)
// numbers its own lines, so the source line goes through the same map the
// checkboxes use, backwards.
function previewTaskItem(line) {
  const at = wbPreviewLineMap ? wbPreviewLineMap.indexOf(line) : line;
  if (at < 0) return null;
  const cb = preview.querySelector('.task-checkbox[data-line="' + at + '"]');
  return cb ? cb.closest('li') : null;
}

// Highlight an item in the panel and scroll it into the panel's view,
// without moving the page or the editor.
function navRevealLine(line) {
  navActiveLine = line;
  const navTree = document.getElementById('nav-tree');
  navTree.querySelectorAll('.nav-item.active').forEach(n => n.classList.remove('active'));
  const item = navTree.querySelector('.nav-item[data-line="' + line + '"]');
  if (!item) return;
  item.classList.add('active');
  const top = item.offsetTop - navTree.offsetTop;
  if (top < navTree.scrollTop || top + item.offsetHeight > navTree.scrollTop + navTree.clientHeight)
    navTree.scrollTop = Math.max(0, top - navTree.clientHeight / 2);
}

// The highlight for a place in the text: the last listed item at or above
// that source line, or none before the first one.
function navHighlightAt(line) {
  let at = -1;
  document.querySelectorAll('#nav-tree .nav-item[data-line]').forEach(n => { if (+n.dataset.line <= line) at = +n.dataset.line; });
  if (at !== navActiveLine || !document.querySelector('#nav-tree .nav-item.active')) navRevealLine(at);
}

// Ctrl+Shift+. / Ctrl+Shift+, → the next / previous element of the panel (a
// heading or a task), taking all three panes there at once. It is the panel's
// own click, so the source selection, the preview scroll and the highlight
// cannot differ from a mouse jump; the panel's current list (chips and the
// task-state select included) is what is stepped through. Wraps at the ends.
function navStep(dir) {
  const items = [...document.querySelectorAll('#nav-tree .nav-item[data-line]')];
  if (!items.length) return false;
  const caret = editor.value.slice(0, editor.selectionStart).split('\n').length - 1;
  let target = dir > 0
    ? items.find(n => +n.dataset.line > caret)
    : items.slice().reverse().find(n => +n.dataset.line < caret);
  if (!target) target = dir > 0 ? items[0] : items[items.length - 1];
  target.click();
  navRevealLine(+target.dataset.line);
  return true;
}

// The headings and tasks of a text, in order, with the line each is on.
function navScan(lines) {
  const entries = [];
  let inCode = false;
  let slugCount = {};
  let level = 0;              // the heading a task sits under, for its indent

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.match(/^```/)) { inCode = !inCode; continue; }
    if (inCode) continue;
    const m = line.match(/^(#{1,6})\s+(.*)/);
    if (m) {
      level = m[1].length;
      const raw = m[2].trim();
      // display text and preview anchor both come from the shared helpers,
      // so the nav panel and every [[Note#Section]] link agree on the slug.
      // `line` is what the source jump needs: the preview knows ids, the
      // textarea only knows offsets, and the line is what connects them
      entries.push({ level, text: mdPlain(raw), slug: headingSlug(raw, slugCount), line: i });
      continue;
    }
    const status = taskLineStatus(line);
    if (!status) continue;
    const text = navTaskText(line);
    if (!text) continue;      // a box still waiting for its words
    const indent = line.match(/^[ \t]*/)[0].replace(/\t/g, '    ').length;
    entries.push({ task: true, status, text, line: i, level, depth: Math.min(4, Math.floor(indent / 2)) });
  }
  return entries;
}

function updateNav() {
  const navTree = document.getElementById('nav-tree');
  const navTasks = document.getElementById('nav-tasks');
  const entries = navScan(editor.value.split('\n'));
  const counts = { todo: 0, inwork: 0, onhold: 0, blocked: 0, done: 0 };
  entries.forEach(en => { if (en.task) counts[en.status]++; });
  const total = NAV_TASK_ORDER.reduce((n, s) => n + counts[s], 0);
  paintNavTaskBar(navTasks, counts, total);

  // The toolbar's task-state select narrows the panel too, on top of the chips.
  const shown = entries.filter(en => !en.task ||
    (!navTaskHidden.has(en.status) && (!wbTaskStatusFilter || en.status === wbTaskStatusFilter)));
  if (!shown.length) {
    navTree.innerHTML = '<div class="nav-empty">' + t(entries.length ? 'navTasksAllHidden' : 'noHeadingsYet') + '</div>';
    return;
  }

  // Typing moves lines about, so while the source is the pane in use the
  // highlight is found again from the caret rather than kept by number.
  if (document.activeElement === editor && sync.pane === 'source') {
    const caret = syncCaretLine();
    navActiveLine = shown.reduce((at, en) => en.line <= caret ? en.line : at, -1);
  }

  // bullet characters per level
  const bullets = ['', '◆', '◇', '▸', '▹', '·', '·'];

  navTree.innerHTML = '';
  shown.forEach(entry => {
    const { text, line } = entry;
    const item = document.createElement('div');
    item.title = text;
    item.dataset.line = line;

    const bullet = document.createElement('span');
    const label = document.createElement('span');
    label.className = 'nav-label';
    label.textContent = text;

    if (entry.task) {
      item.className = `nav-item nav-task nav-task-${entry.status}` + (line === navActiveLine ? ' active' : '');
      // under its heading: one step further in than the heading's own text
      item.style.paddingLeft = (20 + entry.level * 8 + entry.depth * 10) + 'px';
      bullet.className = 'nav-task-icon';
      bullet.textContent = TASK_STATUS_ICONS[entry.status];
      bullet.setAttribute('role', 'button');
      bullet.dataset.iTitle = 'navTaskCycleTip';
      bullet.title = t('navTaskCycleTip');
      bullet.addEventListener('click', ev => { ev.stopPropagation(); navCycleTask(line); });
    } else {
      item.className = `nav-item nav-h${entry.level}` + (line === navActiveLine ? ' active' : '');
      bullet.className = 'nav-bullet';
      bullet.textContent = bullets[entry.level];
    }

    item.appendChild(bullet);
    item.appendChild(label);

    // clicking takes both panes to that heading: the preview by its id,
    // the Markdown source by the line it was read from. On a phone this
    // stays on whichever tab is already open instead of always jumping to
    // Preview — see gotoPreviewAnchor()'s `keepSource`. A task goes the same
    // way, to its <li> in the preview and its line in the source.
    item.addEventListener('click', () => {
      if (entry.task) gotoPreviewEl(previewTaskItem(line), true);
      else gotoPreviewAnchor(entry.slug, true);
      if (gotoSourceHeading(line)) {
        const point = syncPoints().find(p => p.line === line);
        if (point) syncJump(point.el, line);
      }
      navActiveLine = line;
      navTree.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
    });

    navTree.appendChild(item);
  });
}

// The chips over the list: how many tasks are in each state, and a click
// hides or shows that state. Only the states the chapter uses get a chip.
function paintNavTaskBar(bar, counts, total) {
  if (!bar) return;
  bar.hidden = !total;
  bar.innerHTML = '';
  if (!total) return;
  const sum = document.createElement('div');
  sum.className = 'nav-tasks-sum';
  sum.textContent = t('navTasksSummary', { d: counts.done, n: total });
  const meter = document.createElement('div');
  meter.className = 'nav-tasks-meter';
  const fill = document.createElement('span');
  fill.style.width = Math.round(counts.done / total * 100) + '%';
  meter.appendChild(fill);
  const chips = document.createElement('div');
  chips.className = 'nav-tasks-chips';
  NAV_TASK_ORDER.forEach(status => {
    if (!counts[status]) return;
    const key = 'taskStatus' + status.charAt(0).toUpperCase() + status.slice(1);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `nav-task-chip nav-task-${status}` + (navTaskHidden.has(status) ? ' off' : '');
    chip.textContent = TASK_STATUS_ICONS[status] + ' ' + counts[status];
    chip.setAttribute('aria-pressed', String(!navTaskHidden.has(status)));
    chip.title = t('navTaskChipTip', t(key));
    chip.addEventListener('click', () => navToggleTaskState(status));
    chips.appendChild(chip);
  });
  bar.append(sum, meter, chips);
}

function updateStatus() {
  const text = editor.value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  document.getElementById('stat-words').textContent = t('statWords', words);
  document.getElementById('stat-lines').textContent = t('statLines', text.split('\n').length);
  document.getElementById('stat-chars').textContent = t('statChars', text.length);
  wbEditorChanged();          // the draft journal and the "in no chapter" flag
}
