/* ── Course chapters: the dialect of subm_blogs_and_courses ──
   A chapter of that site is one .md file, courses_sources/<course>/<slug>.md,
   which its generator turns into the page's .ejs. A text written that way
   (`@img url=…`, `@surse …`, `@sfat …`, …) is previewed and exported here by
   the same rules instead of this editor's own (docs/FEATURES.md § AB). The
   text itself is never rewritten.

   The part marked "ported" is the reading half of that project's
   lib/chapter-markdown.js and of parseFields() / headingId() in
   public/javascript/course_chapter-model.js, under the same function names.
   Change it only together with them: tests/course.js compares the two on every
   chapter when that repository is on the same computer. */
const ScuLaCourse = (() => {
  const PARAGRAPH_STYLES = ['sfat', 'atentie', 'experienta', 'poveste', 'rezumat', 'en'];
  const FIELD_KEYS = {
    img: ['url', 'text', 'alt', 'desc'],
    surse: ['href', 'text', 'continue', 'quote', 'cite'],
    video: ['name', 'url', 'text', 'caption'],
    table: ['rowheaders'],
    include: ['partial']
  };

  /* ── ported: text → { meta, blocks } ── */
  const PY_SPACE = '\\t\\n\\v\\f\\r\\x1c-\\x20\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
  const PY_TRIM = new RegExp('^[' + PY_SPACE + ']+|[' + PY_SPACE + ']+$', 'g');
  const FIELD_DIRECTIVES = ['img', 'surse', 'video', 'include', 'table'];
  const DIRECTIVE_LINE = new RegExp('^[ \\t]*@(' + FIELD_DIRECTIVES.concat(PARAGRAPH_STYLES).join('|') + ')(?:[ \\t]+(.*))?$');
  const HEADING_LINE = /^[ \t]*(#{1,6})(?:[ \t]+(.*))?$/;
  const TABLE_LINE = /^[ \t]*\|/;
  const MARKER_LINE = /^([ \t]*)(?:(-)(?=[ \t]|$)|(\*)(?=[ \t])|([0-9]+|[A-Za-z]+)\.(?=[ \t]|$))[ \t]*(.*)$/;
  const SEPARATOR_ROW = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
  const ROMAN = /^(?=[MDCLXVI])M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
  const ESCAPABLE = /[!-/:-@[-`{-~ \t]/;
  const LANG_VALUE = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/;

  function isCombining(ch) {
    if (/^[\x00-\u02ff]$/.test(ch)) return false;
    var low = 'a' + ch + '\u0334';
    if (low.normalize('NFD') !== low) return true;
    var high = 'a\u0345' + ch;
    return high.normalize('NFD') !== high;
  }

  function foldDiacritics(text) {
    var out = '';
    var decomposed = String(text).normalize('NFKD');
    for (var index = 0; index < decomposed.length;) {
      var code = decomposed.codePointAt(index);
      var ch = String.fromCodePoint(code);
      if (!isCombining(ch)) out += ch;
      index += ch.length;
    }
    return out.normalize('NFC');
  }

  function headingId(text) {
    var slug = pyStrip(foldDiacritics(text));
    ['_', '   ', '  ', ' '].forEach(function (old) { slug = slug.split(old).join('-'); });
    slug = slug.toLowerCase();
    ['"', "'", '`', '?', '!', '.', ',', ';'].forEach(function (gone) { slug = slug.split(gone).join(''); });
    return slug;
  }

  function parseFields(line, keys) {
    line = String(line);
    var pattern = new RegExp('(?:^|(?<=[' + PY_SPACE + ';:]))(' + keys.join('|') + ')[' + PY_SPACE + ']*=', 'giu');
    var marks = [];
    var match;
    while ((match = pattern.exec(line)) !== null) {
      marks.push({ start: match.index, end: match.index + match[0].length, key: match[1].toLowerCase() });
      if (match[0] === '') pattern.lastIndex += 1;
    }
    if (!marks.length) return { lead: pyStrip(line), values: {} };
    var values = {};
    marks.forEach(function (mark, index) {
      var end = index + 1 < marks.length ? marks[index + 1].start : line.length;
      var value = pyStrip(line.slice(mark.end, end));
      if (value.endsWith(';') && !/&(#\d+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);$/.test(value)) {
        value = pyStrip(value.slice(0, -1));
      }
      values[mark.key] = value;
    });
    return { lead: pyStrip(line.slice(0, marks[0].start)), values: values };
  }

  function pyStrip(text) {
    return text.replace(PY_TRIM, '');
  }

  function isBlank(line) {
    return /^[ \t]*$/.test(line);
  }

  function escapedAt(text, index) {
    let count = 0;
    for (let at = index - 1; at >= 0 && text[at] === '\\'; at -= 1) count += 1;
    return count % 2 === 1;
  }

  function stripEnd(line) {
    const match = /[ \t]+$/.exec(line);
    if (!match) return line;
    const start = match.index;
    return escapedAt(line, start) ? line.slice(0, start + 1) : line.slice(0, start);
  }

  function contentLine(line) {
    return stripEnd(line).replace(/^[ \t]+/, '');
  }

  function isSeparator(lines, index) {
    return lines[index].trim() === '\\' && (index + 1 >= lines.length || isBlank(lines[index + 1]));
  }

  function isMarkerWord(word) {
    if (/^[0-9]+$/.test(word) || /^[A-Za-z]$/.test(word)) return true;
    return ROMAN.test(word) || (word === word.toLowerCase() && ROMAN.test(word.toUpperCase()));
  }

  function romanValue(word) {
    const values = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    const upper = word.toUpperCase();
    let total = 0;
    for (let index = 0; index < upper.length; index += 1) {
      const value = values[upper[index]];
      const next = values[upper[index + 1]] || 0;
      total += value < next ? -value : value;
    }
    return total;
  }

  function readNewNumber(word) {
    if (/^[0-9]+$/.test(word)) return { type: null, number: parseInt(word, 10) };
    if (word === 'i' || word === 'I') return { type: word, number: 1 };
    if (/^[a-z]$/.test(word)) return { type: 'a', number: word.charCodeAt(0) - 96 };
    if (/^[A-Z]$/.test(word)) return { type: 'A', number: word.charCodeAt(0) - 64 };
    const lower = word === word.toLowerCase();
    return { type: lower ? 'i' : 'I', number: romanValue(word) };
  }

  function readNumberIn(word, type) {
    if (type === null) return /^[0-9]+$/.test(word) ? parseInt(word, 10) : null;
    if (type === 'a') return /^[a-z]$/.test(word) ? word.charCodeAt(0) - 96 : null;
    if (type === 'A') return /^[A-Z]$/.test(word) ? word.charCodeAt(0) - 64 : null;
    if (type === 'i') return word === word.toLowerCase() && ROMAN.test(word.toUpperCase()) ? romanValue(word) : null;
    if (type === 'I') return ROMAN.test(word) ? romanValue(word) : null;
    return null;
  }

  function readMarker(line) {
    const match = MARKER_LINE.exec(line);
    if (!match) return null;
    const word = match[4];
    if (word !== undefined && !isMarkerWord(word)) return null;
    let indent = 0;
    for (const ch of match[1]) indent += ch === '\t' ? 4 : 1;
    return { indent, bullet: word === undefined, word: word || null, rest: match[5] };
  }

  function readAttributes(content) {
    const words = content.trim().split(/[ \t]+/).filter(Boolean);
    if (!words.length) return null;
    const marks = {};
    for (const word of words) {
      if (word === '.termen') marks.term = true;
      else if (word === '.cite') marks.cite = true;
      else if (/^lang=/.test(word) && LANG_VALUE.test(word.slice(5))) marks.lang = word.slice(5);
      else return null;
    }
    return marks;
  }

  function parseInline(source, options) {
    const br = Boolean(options && options.br);
    const src = String(source);
    const tried = new Map();
    let pos = 0;

    function readTarget() {
      if (src[pos] === '(') {
        let href = '';
        for (let at = pos + 1; at < src.length; at += 1) {
          const ch = src[at];
          if (ch === '\\' && at + 1 < src.length && ESCAPABLE.test(src[at + 1])) { href += src[at + 1]; at += 1; continue; }
          if (ch === ')') { pos = at + 1; return { href }; }
          href += ch;
        }
        return null;
      }
      if (src[pos] === '{') {
        const end = src.indexOf('}', pos + 1);
        if (end === -1) return null;
        const marks = readAttributes(src.slice(pos + 1, end));
        if (!marks) return null;
        pos = end + 1;
        return marks;
      }
      return null;
    }

    function scope(inBracket) {
      const nodes = [];
      let text = '';
      const flush = () => { if (text) { nodes.push({ t: 'text', s: text }); text = ''; } };
      while (pos < src.length) {
        const ch = src[pos];
        if (ch === '\\' && pos + 1 < src.length && ESCAPABLE.test(src[pos + 1])) {
          text += src[pos + 1];
          pos += 2;
          continue;
        }
        if (ch === '*') {
          let count = 0;
          while (src[pos] === '*') { count += 1; pos += 1; }
          flush();
          nodes.push({ t: 'star', count });
          continue;
        }
        if (ch === ']' && inBracket) {
          flush();
          pos += 1;
          return { nodes, closed: true };
        }
        if (ch === '[') {
          const start = pos;
          let attempt = tried.get(start);
          if (attempt === undefined) {
            pos = start + 1;
            const inner = scope(true);
            const marks = inner.closed ? readTarget() : null;
            attempt = marks ? { node: { t: 'group', marks, nodes: inner.nodes }, end: pos } : null;
            tried.set(start, attempt);
          }
          if (attempt) {
            flush();
            nodes.push(attempt.node);
            pos = attempt.end;
          } else {
            text += '[';
            pos = start + 1;
          }
          continue;
        }
        if (br && ch === '<') {
          const tag = /^<br[ \t]*\/?>/i.exec(src.slice(pos, pos + 8));
          if (tag) { text += '\n'; pos += tag[0].length; continue; }
        }
        text += ch;
        pos += 1;
      }
      flush();
      return { nodes, closed: false };
    }

    function pairStars(nodes) {
      const toggles = { b: [], i: [] };
      for (const node of nodes) {
        if (node.t === 'group') { pairStars(node.nodes); continue; }
        if (node.t !== 'star') continue;
        node.toggles = [];
        let count = node.count;
        while (count >= 2) { node.toggles.push('b'); count -= 2; }
        if (count) node.toggles.push('i');
        node.toggles.forEach((kind, index) => toggles[kind].push({ node, index }));
      }
      for (const kind of ['b', 'i']) {
        const list = toggles[kind];
        if (list.length % 2) {
          const last = list[list.length - 1];
          last.node.toggles[last.index] = kind === 'b' ? '**' : '*';
        }
      }
    }

    const runs = [];
    function walk(nodes, marks) {
      let bold = Boolean(marks.b);
      let italic = Boolean(marks.i);
      for (const node of nodes) {
        if (node.t === 'text') {
          pushRun(runs, Object.assign({}, marks, { b: bold, i: italic, text: node.s }));
        } else if (node.t === 'star') {
          for (const toggle of node.toggles) {
            if (toggle === 'b') bold = !bold;
            else if (toggle === 'i') italic = !italic;
            else pushRun(runs, Object.assign({}, marks, { b: bold, i: italic, text: toggle }));
          }
        } else {
          walk(node.nodes, Object.assign({}, marks, node.marks, { b: bold, i: italic }));
        }
      }
    }

    const top = scope(false);
    pairStars(top.nodes);
    walk(top.nodes, {});
    return runs;
  }

  function cleanRun(run) {
    const out = { text: run.text };
    if (run.b) out.b = true;
    if (run.i) out.i = true;
    if (typeof run.href === 'string' && run.href !== '') out.href = run.href;
    if (run.term) out.term = true;
    if (typeof run.lang === 'string' && run.lang !== '') out.lang = run.lang;
    if (run.cite) out.cite = true;
    return out;
  }

  function sameMarks(a, b) {
    return a.b === b.b && a.i === b.i && a.href === b.href && a.term === b.term && a.lang === b.lang && a.cite === b.cite;
  }

  function pushRun(runs, run) {
    if (!run.text) return;
    const clean = cleanRun(run);
    const last = runs[runs.length - 1];
    if (last && sameMarks(last, clean)) last.text += clean.text;
    else runs.push(clean);
  }

  function linesToRuns(lines, firstMayBeEmpty) {
    const text = lines.map((line, index) => {
      const clean = contentLine(line);
      return clean === '\\' && (index > 0 || firstMayBeEmpty) ? '' : clean;
    }).join('\n');
    return parseInline(text);
  }

  function joinDirective(first, rest) {
    return [first].concat(rest).map((line) => line.trim()).filter(Boolean).join(' ');
  }

  function warnIfGlued(lines, at, warnings) {
    if (!warnings) return false;
    const line = stripEnd(lines[at]);
    if (DIRECTIVE_LINE.test(line) || HEADING_LINE.test(line)) {
      warnings.push({ kind: 'glued', line: at });
      return true;
    }
    return false;
  }

  function warnIfLoose(lines, at, name, start, warnings) {
    if (!warnings) return;
    const line = stripEnd(lines[at]);
    if (/^[ \t]/.test(line)) return;
    if (new RegExp('^;?[ \\t]*(?:' + FIELD_KEYS[name].join('|') + ')[ \\t]*=', 'i').test(line)) return;
    warnings.push({ kind: 'loose', line: at, what: '@' + name });
  }

  function warnRepeatedKeys(text, keys, lines, at, warnings) {
    if (!warnings) return;
    const pattern = new RegExp('(?:^|(?<=[\\s;:]))(' + keys.join('|') + ')\\s*=', 'gi');
    const counts = new Map();
    for (const match of text.matchAll(pattern)) {
      const key = match[1].toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const repeated = Array.from(counts).filter(([, count]) => count > 1).map(([key]) => key + '=');
    if (repeated.length) {
      warnings.push({ kind: 'repeated', line: at, what: repeated.join(', ') });
    }
  }

  function includeName(text) {
    const straight = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim();
    const match = /include\(\s*['"]([^'"]+)['"]\s*\)/.exec(straight);
    let name;
    if (match) name = match[1];
    else {
      const fields = parseFields(straight, FIELD_KEYS.include);
      name = fields.values.partial !== undefined ? fields.values.partial : straight;
    }
    return name.trim().replace(/^(\.\.\/)?(partials\/)?/, '').replace(/\.ejs$/, '');
  }

  function field(values, key) {
    return values[key] === undefined ? null : values[key];
  }

  function directiveBlock(name, text) {
    if (name === 'img') {
      const { values } = parseFields(text, FIELD_KEYS.img);
      const desc = values.desc === undefined ? [] : values.desc.split('|').map(pyStrip).filter(Boolean);
      return { kind: 'img', url: field(values, 'url'), text: field(values, 'text'), alt: field(values, 'alt'), desc };
    }
    if (name === 'surse') {
      const { lead, values } = parseFields(text, FIELD_KEYS.surse);
      if (values.quote !== undefined) {
        return { kind: 'quote', words: lead, who: values.quote, cite: field(values, 'cite'), href: field(values, 'href') };
      }
      return { kind: 'surse', lead, href: field(values, 'href'), text: field(values, 'text'), continue: field(values, 'continue') };
    }
    if (name === 'video') {
      const { values } = parseFields(text, FIELD_KEYS.video);
      let videoName = field(values, 'name');
      if (videoName === null && values.url) {
        videoName = values.url.split(/[?#]/)[0].split('/').pop().replace(/\.[^.]*$/, '').replace(/_(\d{3,4}p|poster)$/, '');
      }
      return { kind: 'video', name: videoName, text: field(values, 'text'), caption: field(values, 'caption') };
    }
    return { kind: 'include', partial: includeName(text) };
  }

  function splitRow(line) {
    let content = stripEnd(line).replace(/^[ \t]*\|/, '');
    if (content === '') return [];
    if (content.endsWith('|') && !escapedAt(content, content.length - 1)) content = content.slice(0, -1);
    const cells = [];
    let cell = '';
    for (let index = 0; index < content.length; index += 1) {
      const ch = content[index];
      if (ch === '\\' && index + 1 < content.length) { cell += ch + content[index + 1]; index += 1; continue; }
      if (ch === '|') { cells.push(cell); cell = ''; continue; }
      cell += ch;
    }
    cells.push(cell);
    return cells.map(contentLine);
  }

  function tableRows(lines) {
    const raw = lines.map(splitRow);
    if (raw.length >= 2 && SEPARATOR_ROW.test(lines[1])) raw.splice(1, 1);
    const grid = [];
    const rows = [];
    raw.forEach((cells, r) => {
      grid[r] = [];
      rows[r] = [];
      cells.forEach((cell, c) => {
        let owner = null;
        if (cell === '^' && r > 0 && grid[r - 1][c]) owner = grid[r - 1][c];
        else if (cell === '<' && c > 0) owner = grid[r][c - 1];
        if (owner) { grid[r][c] = owner; return; }
        const runs = cell === '^' || cell === '<' ? [{ text: cell }] : parseInline(cell, { br: true });
        const made = { runs, colspan: 1, rowspan: 1, r, c };
        grid[r][c] = made;
        rows[r].push(made);
      });
    });
    for (const row of rows) {
      for (const cell of row) {
        let c = cell.c + 1;
        while (grid[cell.r][c] === cell) c += 1;
        cell.colspan = c - cell.c;
        let r = cell.r + 1;
        while (grid[r] && grid[r][cell.c] === cell) r += 1;
        cell.rowspan = r - cell.r;
      }
    }
    return rows.map((row) => row.map((cell) => ({ runs: cell.runs, colspan: cell.colspan, rowspan: cell.rowspan })));
  }

  function parseList(lines, index, blocks, warnings) {
    let stack = [];
    let forceNew = false;
    let pending = null;

    const finishItem = () => {
      if (pending) { pending.item.runs = linesToRuns(pending.lines, false); pending = null; }
    };

    const newList = (marker) => {
      if (marker.bullet) return { list: { kind: 'list', ordered: false, type: null, start: 1, items: [] }, last: null };
      const read = readNewNumber(marker.word);
      return { list: { kind: 'list', ordered: true, type: read.type, start: read.number, items: [] }, last: read.number - 1 };
    };

    const addItem = (marker) => {
      let frame = stack[stack.length - 1];
      let fresh = null;
      if (!frame) {
        fresh = newList(marker);
        blocks.push(fresh.list);
        stack = [{ indent: marker.indent, parentItem: null }];
      } else if (marker.indent >= frame.indent + 2) {
        fresh = newList(marker);
        frame.item.children.push(fresh.list);
        stack.push({ indent: marker.indent, parentItem: frame.item });
      } else {
        while (stack.length > 1 && marker.indent <= stack[stack.length - 2].indent + 1) stack.pop();
        frame = stack[stack.length - 1];
        const fits = marker.bullet ? !frame.list.ordered : frame.list.ordered && readNumberIn(marker.word, frame.list.type) !== null;
        if (forceNew || !fits) {
          fresh = newList(marker);
          if (frame.parentItem) frame.parentItem.children.push(fresh.list);
          else blocks.push(fresh.list);
          frame.indent = marker.indent;
        }
      }
      frame = stack[stack.length - 1];
      if (fresh) { frame.list = fresh.list; frame.last = fresh.last; }
      const item = { runs: [], value: null, children: [] };
      if (frame.list.ordered) {
        const number = readNumberIn(marker.word, frame.list.type);
        if (frame.list.items.length && number !== frame.last + 1) item.value = number;
        frame.last = number;
      }
      frame.list.items.push(item);
      frame.item = item;
      forceNew = false;
      pending = { item, lines: [marker.rest] };
    };

    while (index < lines.length) {
      if (isBlank(lines[index])) {
        let next = index;
        while (next < lines.length && isBlank(lines[next])) next += 1;
        if (next < lines.length && isSeparator(lines, next)) {
          let after = next + 1;
          while (after < lines.length && isBlank(lines[after])) after += 1;
          if (after < lines.length && readMarker(stripEnd(lines[after]))) {
            finishItem();
            forceNew = true;
            index = after;
            continue;
          }
          index = next + 1;
          break;
        }
        if (next < lines.length && readMarker(stripEnd(lines[next]))) {
          finishItem();
          index = next;
          continue;
        }
        break;
      }
      const line = stripEnd(lines[index]);
      const marker = readMarker(line);
      if (marker) {
        finishItem();
        addItem(marker);
      } else {
        warnIfGlued(lines, index, warnings);
        pending.lines.push(line);
      }
      index += 1;
    }
    finishItem();
    return index;
  }

  function parseMarkdown(text, options) {
    const warnings = options && Array.isArray(options.warnings) ? options.warnings : null;
    let source = String(text);
    if (source.charCodeAt(0) === 0xfeff) source = source.slice(1);
    const lines = source.replace(/\r\n?/g, '\n').split('\n');
    let index = 0;
    let meta = '';

    if (lines[0].trimEnd() === '---') {
      const end = lines.findIndex((line, at) => at > 0 && line.trimEnd() === '---');
      if (end !== -1) { meta = lines.slice(1, end).join('\n'); index = end + 1; }
    }

    const blocks = [];
    const headings = [];   // the source text and line of each heading block, in order
    while (index < lines.length) {
      const raw = lines[index];
      if (isBlank(raw)) { index += 1; continue; }
      if (isSeparator(lines, index)) { index += 1; continue; }
      const line = stripEnd(raw);

      const heading = HEADING_LINE.exec(line);
      if (heading) {
        blocks.push({ kind: 'heading', level: heading[1].length, runs: parseInline(heading[2] || '') });
        headings.push({ raw: (heading[2] || '').trim(), line: index });
        index += 1;
        continue;
      }

      const directive = DIRECTIVE_LINE.exec(line);
      if (directive) {
        const name = directive[1];
        const start = index;
        index += 1;
        if (PARAGRAPH_STYLES.includes(name)) {
          const textLinesOf = [directive[2] || ''];
          while (index < lines.length && !isBlank(lines[index])) {
            warnIfGlued(lines, index, warnings);
            textLinesOf.push(lines[index++]);
          }
          blocks.push({ kind: 'paragraph', style: name, runs: linesToRuns(textLinesOf, false) });
          continue;
        }
        if (name === 'table') {
          const titleLines = [];
          while (index < lines.length && !isBlank(lines[index]) && !TABLE_LINE.test(lines[index])) {
            if (!warnIfGlued(lines, index, warnings)) warnIfLoose(lines, index, name, start, warnings);
            titleLines.push(lines[index++]);
          }
          const rowLines = [];
          while (index < lines.length && TABLE_LINE.test(lines[index])) rowLines.push(lines[index++]);
          const titleText = joinDirective(directive[2] || '', titleLines);
          warnRepeatedKeys(titleText, FIELD_KEYS.table, lines, start, warnings);
          const { lead, values } = parseFields(titleText, FIELD_KEYS.table);
          let title = lead;
          if (values.rowheaders !== undefined && title.endsWith(';')) title = pyStrip(title.slice(0, -1));
          const rowHeaders = values.rowheaders === undefined || !['nu', 'no', '0'].includes(values.rowheaders.trim().toLowerCase());
          blocks.push({ kind: 'table', title, rowHeaders, rows: rowLines.length ? tableRows(rowLines) : [] });
          continue;
        }
        const rest = [];
        while (index < lines.length && !isBlank(lines[index])) {
          if (!warnIfGlued(lines, index, warnings)) warnIfLoose(lines, index, name, start, warnings);
          rest.push(lines[index++]);
        }
        const fieldText = joinDirective(directive[2] || '', rest);
        warnRepeatedKeys(fieldText, FIELD_KEYS[name], lines, start, warnings);
        blocks.push(directiveBlock(name, fieldText));
        continue;
      }

      if (TABLE_LINE.test(line)) {
        const rowLines = [];
        while (index < lines.length && TABLE_LINE.test(lines[index])) rowLines.push(lines[index++]);
        blocks.push({ kind: 'table', title: null, rowHeaders: true, rows: tableRows(rowLines) });
        continue;
      }

      if (readMarker(line)) {
        index = parseList(lines, index, blocks, warnings);
        continue;
      }

      const paragraph = [];
      while (index < lines.length && !isBlank(lines[index])) {
        warnIfGlued(lines, index, warnings);
        paragraph.push(lines[index++]);
      }
      blocks.push({ kind: 'paragraph', style: null, runs: linesToRuns(paragraph, true) });
    }
    return { meta, blocks, headings };
  }

  /* ── end of the ported part ── */

  // Whether a text is a course chapter: it holds a directive this editor has
  // no other meaning for, a course span, or the site's JSON front matter.
  const COURSE_RE = new RegExp('^[ \\t]*@(?:' + [
    'img[ \\t]+(?:url|text|alt|desc)[ \\t]*=', 'video[ \\t]+(?:name|url|text)[ \\t]*=', 'include[ \\t]+\\S+[ \\t]*$',
    '(?:surse|sfat|atentie|experienta|poveste|rezumat)(?:[ \\t]|$)', 'table(?:[ \\t].*)?\\n[ \\t]*\\|'
  ].join('|') + ')|\\]\\{(?:\\.termen|\\.cite|lang=[A-Za-z-]+)[^}\\n]*\\}', 'm');
  const is = text => COURSE_RE.test(text) || /^\uFEFF?---[ \t]*\r?\n\{/.test(text);

  // What the other buttons of this editor write and the site would print as
  // plain text. Escaped marks ("\[") never match.
  const FOREIGN = [
    /^```/, /^[ \t]*>[ \t]/, /(^|[^\\])!\[[^\]]*\]\(/, /(^|[^\\])\[\[[^\[\]]+\]\]/,
    /<span[ \t]+style=/, /^[ \t]*\$\$/, /^[ \t]*[-*][ \t]+\[[ xX]\][ \t]/, /^-{3,}[ \t]*$/
  ];
  function check(text, doc, warnings) {
    const found = warnings.slice();
    const lines = text.split('\n');
    let from = 0;
    if (doc.meta) from = lines.findIndex((l, at) => at > 0 && l.trimEnd() === '---') + 1;
    for (let i = from; i < lines.length; i++) {
      const re = FOREIGN.find(r => r.test(lines[i]));
      if (!re) continue;
      found.push({ kind: 'foreign', line: i });
      if (re === FOREIGN[0]) {           // one report for a whole fenced block
        const end = lines.findIndex((l, at) => at > i && /^```/.test(l));
        if (end !== -1) i = end;
      }
    }
    let title = false;
    let at = 0;
    for (const block of doc.blocks) {
      if (block.kind !== 'heading') continue;
      const line = doc.headings[at++].line;
      if (block.level !== 1) continue;
      if (title) found.push({ kind: 'title', line });
      title = true;
    }
    return found.sort((a, b) => a.line - b.line);
  }

  /* ── Rendering ── */
  const LABELS = {               // printed by the site, so Romanian in both languages
    sfat: 'Sfat', atentie: 'Atenție', experienta: 'Din experiența mea', poveste: 'Poveste adevărată', rezumat: 'Pe scurt'
  };
  const plain = runs => runs.map(r => r.text).join('');
  const esc = s => attrEsc(s).replace(/\n/g, '<br>');
  // A directive's text is raw; the site decodes only character references in it.
  const fieldHtml = s => esc(s).replace(/&amp;(#\d{1,7}|#[xX][0-9a-fA-F]{1,6}|[A-Za-z][A-Za-z0-9]{1,31});/g, '&$1;');

  // An address as the site reads it: a full one opens in a new tab, "#anchor"
  // is a heading of this chapter, "seminte#anchor" one of another chapter.
  function linkHtml(href, inner, ctx) {
    const url = href.trim();
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) {
      return `<a href="${attrEsc(mdSafeUrl(url, false))}" target="_blank" rel="noopener">${inner}</a>`;
    }
    if (url.startsWith('#')) {
      const slug = ctx.anchors.get(url.slice(1));
      if (ctx.forExport) return slug ? `<a href="#${attrEsc(slug)}">${inner}</a>` : inner;
      if (!slug) return `<span class="cr-link is-unresolved" title="${attrEsc(url)}">${inner}</span>`;
    }
    if (ctx.forExport) return inner;
    return `<a class="cr-link" role="link" tabindex="0" data-cr-href="${attrEsc(url)}" title="${attrEsc(url)}">${inner}</a>`;
  }

  function runsHtml(runs, ctx) {
    let html = '';
    for (let i = 0; i < runs.length;) {
      const href = runs[i].href;
      let inner = '';
      do {
        const r = runs[i++];
        let s = esc(r.text);
        if (r.b) s = `<strong>${s}</strong>`;
        if (r.i) s = `<em>${s}</em>`;
        if (r.term) s = `<dfn>${s}</dfn>`;
        if (r.cite) s = `<cite>${s}</cite>`;
        if (r.lang) s = `<span lang="${attrEsc(r.lang)}">${s}</span>`;
        inner += s;
      } while (href && i < runs.length && runs[i].href === href);
      html += href ? linkHtml(href, inner, ctx) : inner;
    }
    return html;
  }

  function listHtml(list, ctx) {
    const tag = list.ordered ? 'ol' : 'ul';
    const attrs = (list.ordered && list.type ? ` type="${list.type}"` : '') +
      (list.ordered && list.start !== 1 ? ` start="${list.start}"` : '');
    return `<${tag}${attrs}>` + list.items.map(item =>
      `<li${item.value !== null ? ` value="${item.value}"` : ''}>${runsHtml(item.runs, ctx)}${item.children.map(c => listHtml(c, ctx)).join('')}</li>`
    ).join('\n') + `</${tag}>`;
  }

  function tableHtml(block, ctx) {
    const rows = block.rows;
    let head = rows.length ? 1 : 0;      // the header, and every row a header cell spans
    for (let r = 0; r < head; r++) for (const c of rows[r]) head = Math.max(head, Math.min(rows.length, r + c.rowspan));
    // The first cell of a body row is its header, unless a cell above spans it.
    let covered = 0;
    const row = (cells, r) => {
      const first = covered <= r;
      if (first && cells.length) covered = r + cells[0].rowspan;
      return '<tr>' + cells.map((c, i) => {
        const th = r < head || (block.rowHeaders && first && i === 0);
        const span = (c.colspan > 1 ? ` colspan="${c.colspan}"` : '') + (c.rowspan > 1 ? ` rowspan="${c.rowspan}"` : '');
        const scope = th ? ` scope="${r < head ? 'col' : 'row'}"` : '';
        return `<${th ? 'th' : 'td'}${scope}${span}>${runsHtml(c.runs, ctx)}</${th ? 'th' : 'td'}>`;
      }).join('') + '</tr>';
    };
    const all = rows.map(row);
    return '<div class="cr-table"><table>' + (block.title ? `<caption>${fieldHtml(block.title)}</caption>` : '') +
      `<thead>${all.slice(0, head).join('')}</thead>` + (all.length > head ? `<tbody>${all.slice(head).join('\n')}</tbody>` : '') + '</table></div>';
  }

  function imgHtml(block, ctx) {
    const url = block.url || '';
    const caption = block.text || '';
    const alt = block.alt === '-' ? '' : block.alt || caption;
    return '<figure class="cr-img">' +
      (url ? `<img src="${attrEsc(resolveImageSrc(url, ctx.forExport))}" alt="${attrEsc(alt)}">` : '') +
      (ctx.forExport ? '' : `<code class="cr-path">${attrEsc(url || '@img url=?')}</code>`) +
      (caption ? `<figcaption>${fieldHtml(caption)}</figcaption>` : '') +
      (block.desc.length ? `<details><summary>Ce scrie în imagine</summary>${block.desc.map(d => `<p>${fieldHtml(d)}</p>`).join('')}</details>` : '') +
      '</figure>';
  }

  function surseHtml(block, ctx) {
    let link = '';
    if (block.href) {
      let shown = block.text;
      if (!shown) { try { shown = new URL(block.href).hostname; } catch (e) { shown = block.href; } }
      link = linkHtml(block.href, fieldHtml(shown), ctx);
    } else if (block.text) link = fieldHtml(block.text);
    const after = block.continue || '';
    return `<p class="cr-surse">${fieldHtml(block.lead)}${block.lead && link ? ' ' : ''}${link}` +
      `${after && !/^[,.;:!?)]/.test(after) ? ' ' : ''}${fieldHtml(after)}</p>`;
  }

  function quoteHtml(block, ctx) {
    let who = fieldHtml(block.who), cite = block.cite ? `<cite>${fieldHtml(block.cite)}</cite>` : '';
    if (block.href) { if (cite) cite = linkHtml(block.href, cite, ctx); else who = linkHtml(block.href, who || fieldHtml(block.href), ctx); }
    const source = [who, cite].filter(Boolean).join(', ');
    return `<div class="cr-surse cr-quote"><blockquote>${fieldHtml(block.words)}</blockquote>${source ? `<p>— ${source}</p>` : ''}</div>`;
  }

  function paragraphHtml(block, ctx) {
    const html = runsHtml(block.runs, ctx);
    if (!block.style) return `<p>${html}</p>`;
    if (block.style === 'en') return `<p lang="en">${html}</p>`;
    const label = LABELS[block.style];
    // A text that already starts with the label's words does not get it twice.
    const own = new RegExp('^' + foldDiacritics(label) + '(?![\\p{L}\\p{N}_])', 'iu').test(foldDiacritics(plain(block.runs)).trim());
    return `<p class="cr-note cr-${block.style}">${own ? '' : `<strong class="cr-label">${label}:</strong> `}${html}</p>`;
  }

  function issuesHtml(issues) {
    if (!issues.length) return '';
    return '<ul class="cr-issues">' + issues.slice(0, 20).map(p =>
      `<li><button type="button" class="cr-issue" data-cr-line="${p.line}">${attrEsc(t('crIssue_' + p.kind, { line: p.line + 1, what: p.what }))}</button></li>`
    ).join('') + (issues.length > 20 ? `<li>+${issues.length - 20}</li>` : '') + '</ul>';
  }

  function render(md, opts) {
    const forExport = !!(opts && opts.forExport);
    const warnings = [];
    const doc = parseMarkdown(md, { warnings });
    const ctx = { forExport, anchors: new Map() };
    // Two names per heading: the id this page's Nav, search and [[links]] jump
    // to, and the one the site gives it, which the chapter's own links use.
    const seen = {};
    const ids = doc.blocks.filter(b => b.kind === 'heading').map((b, i) => {
      const id = headingSlug(doc.headings[i].raw, seen), site = headingId(plain(b.runs));
      if (!ctx.anchors.has(site)) ctx.anchors.set(site, id);
      return { id, site };
    });
    let nth = 0;
    const out = doc.blocks.map(block => {
      switch (block.kind) {
        case 'heading': {
          const { id, site } = ids[nth++];
          return `<h${block.level} id="${attrEsc(id)}"${forExport ? '' : ` data-cr-id="${attrEsc(site)}"`}>${runsHtml(block.runs, ctx)}</h${block.level}>`;
        }
        case 'paragraph': return paragraphHtml(block, ctx);
        case 'list': return listHtml(block, ctx);
        case 'table': return tableHtml(block, ctx);
        case 'img': return imgHtml(block, ctx);
        case 'surse': return surseHtml(block, ctx);
        case 'quote': return quoteHtml(block, ctx);
        case 'video': return `<div class="cr-slot">▶ ${fieldHtml(block.text || block.name || '')} <code>${attrEsc(block.name || '@video name=?')}</code>${block.caption ? `<br>${fieldHtml(block.caption)}` : ''}</div>`;
        default: return `<div class="cr-slot">⧉ <code>${attrEsc(block.partial || '@include ?')}</code></div>`;
      }
    });
    return (forExport ? '' : issuesHtml(check(md.replace(/\r\n?/g, '\n'), doc, warnings))) + out.join('\n');
  }

  return { is, render, parse: parseMarkdown, headingId };
})();

/* ── The "Course" list in the Insert group ── */
const CR_STYLES = ['sfat', 'atentie', 'experienta', 'poveste', 'rezumat', 'en'];
const CR_SPANS = { termen: '{.termen}', cite: '{.cite}', lang: '{lang=en}' };
// Each block, with the words to replace between « and ».
const CR_BLOCKS = {
  img: '@img url=curs_gradinarit/«capitol/poza.jpg»; text=; alt=',
  surse: '@surse href=«https://»; text=',
  quote: '@surse «» quote=; cite=',
  video: '@video name=«»; text=',
  include: '@include «course_»',
  table: '@table «»\n| A | B |\n|---|---|\n|  |  |'
};
function crInsert(kind) {
  const select = document.getElementById('course-select');
  select.value = '';
  if (!kind) return;
  editor.focus();
  const val = editor.value, s = editor.selectionStart, e = editor.selectionEnd;
  if (CR_SPANS[kind]) {
    const sel = val.slice(s, e);
    editor.setRangeText('[' + sel + ']' + CR_SPANS[kind], s, e, 'end');
    if (!sel) editor.setSelectionRange(s + 1, s + 1);
  } else {
    // The paragraph at the caret: the lines around it up to a blank one.
    const lines = val.split('\n');
    const caret = val.slice(0, s).split('\n').length - 1;
    let a = caret, b = caret;
    const empty = !lines[caret].trim();
    if (!empty) {
      while (a > 0 && lines[a - 1].trim()) a--;
      while (b < lines.length - 1 && lines[b + 1].trim()) b++;
    }
    const at = n => lines.slice(0, n).reduce((sum, l) => sum + l.length + 1, 0);
    const styled = /^[ \t]*@(?:sfat|atentie|experienta|poveste|rezumat|en)(?:[ \t]+|$)/.exec(lines[a]);
    // Only running text can carry a style; beside anything else it is a new paragraph.
    const text = !empty && (styled || !/^[ \t]*(?:@|#{1,6}[ \t]|\||[-*][ \t]|(?:\d+|[A-Za-z])\.[ \t])/.test(lines[a]));
    if (CR_STYLES.includes(kind) && text) {
      const from = at(a), old = styled ? styled[0].length : 0;
      editor.setRangeText('@' + kind + ' ', from, from + old, 'preserve');
    } else {
      // A block of its own, with the blank line on each side that the site's
      // reader needs to tell two blocks apart.
      const block = CR_BLOCKS[kind] || '@' + kind + ' «»';
      const open = block.indexOf('«'), shut = block.indexOf('»') - 1;
      const from = empty ? at(a) : at(b) + lines[b].length;
      const to = empty ? from + lines[a].length : from;
      const before = empty ? (a > 0 && lines[a - 1].trim() ? '\n' : '') : '\n\n';
      const after = b < lines.length - 1 && lines[b + 1].trim() ? '\n' : '';
      editor.setRangeText(before + block.replace(/[«»]/g, '') + after, from, to, 'end');
      editor.setSelectionRange(from + before.length + open, from + before.length + shut);
    }
  }
  updatePreview(); updateStatus(); scheduleAutosave();
}

/* ── The preview: links inside the course, the checks, missing pictures ── */
async function crFollow(href) {
  const [name, anchor] = href.replace(/^\/?(?:curs-gradinarit\/)?/, '').split('#');
  if (name) {
    const note = resolveWiki(name, wbCurrentId);
    if (!note) { wbSay(t('crLinkElsewhere', href)); return; }
    if (note.chapterId && note.chapterId !== wbCurrentId) await openChapter(note.chapterId);
  }
  if (!anchor) return;
  requestAnimationFrame(() => {
    const el = Array.from(preview.querySelectorAll('[data-cr-id]')).find(h => h.dataset.crId === anchor);
    if (!gotoPreviewEl(el)) wbSay(t('wlAnchorMissing', anchor));
  });
}
preview.addEventListener('click', e => {
  const link = e.target.closest('[data-cr-href]');
  if (link) { e.preventDefault(); crFollow(link.dataset.crHref); return; }
  const issue = e.target.closest('.cr-issue');
  if (!issue) return;
  const n = Number(issue.dataset.crLine);
  if (isMobile()) setView('source');
  gotoSourceHeading(wbPreviewLineMap ? wbPreviewLineMap[n] : n);
});
preview.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('[data-cr-href]')) { e.preventDefault(); e.target.click(); }
});
// The site's photos are not in this folder as a rule: a picture that cannot be
// read shows its path. load / error do not bubble, so they are caught going down.
['load', 'error'].forEach(type => preview.addEventListener(type, e => {
  const fig = e.target.closest && e.target.closest('.cr-img');
  if (fig) fig.classList.toggle('is-missing', type === 'error');
}, true));
