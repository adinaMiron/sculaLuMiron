/* ── File operations ── */
async function newFile() {
  if (wbCurrentId) {
    if (!await flushChapter()) return;
  }
  else if (editor.value && !confirm(t('confirmDiscard'))) return;
  editor.value = '';
  undoReset();
  detachChapter();
  document.getElementById('current-file').textContent = 'untitled.md';
  updatePreview(); updateStatus();
}
function openFile() { document.getElementById('file-input').click(); }
function handleFileOpen(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    // Resolve the current work after reading, including edits made meanwhile.
    if (!canLeaveEditor() || !await flushChapter()) return;
    editor.value = e.target.result;
    undoReset();
    detachChapter();
    document.getElementById('current-file').textContent = file.name;
    updatePreview(); updateStatus();
  };
  reader.readAsText(file);
  event.target.value = '';
}

function importDocx() {
  if (!window.mammoth) {
    alert(t('mammothNotLoaded'));
    return;
  }
  document.getElementById('docx-input').click();
}

function handleDocxImport(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    try {
      const arrayBuffer = e.target.result;
      const result = await mammoth.convertToHtml({ arrayBuffer });

      // Convert the HTML output to Markdown
      const md = htmlToMarkdown(result.value);

      if ((editor.value.trim() && !confirm(t('confirmReplace'))) || !await flushChapter()) {
        event.target.value = '';
        return;
      }

      editor.value = md;
      undoReset();
      const mdName = file.name.replace(/\.docx$/i, '.md');
      detachChapter();
      document.getElementById('current-file').textContent = mdName;
      updatePreview(); updateStatus();

      if (result.messages && result.messages.length) {
        const warnings = result.messages.filter(m => m.type === 'warning');
        if (warnings.length) console.warn('DOCX import warnings:', warnings);
      }
    } catch (err) {
      alert(t('importFailed', err.message));
      console.error(err);
    }
    event.target.value = '';
  };
  reader.readAsArrayBuffer(file);
}

function htmlToMarkdown(html) {
  // Use a temporary DOM element to parse the HTML
  const tmp = document.createElement('div');
  tmp.innerHTML = html;

  function processNode(node, listCtx) {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const tag = node.tagName.toLowerCase();
    const children = () => Array.from(node.childNodes).map(n => processNode(n, listCtx)).join('');

    switch (tag) {
      case 'h1': return '\n# ' + children().trim() + '\n';
      case 'h2': return '\n## ' + children().trim() + '\n';
      case 'h3': return '\n### ' + children().trim() + '\n';
      case 'h4': return '\n#### ' + children().trim() + '\n';
      case 'h5': return '\n##### ' + children().trim() + '\n';
      case 'h6': return '\n###### ' + children().trim() + '\n';

      case 'p': {
        const inner = children().trim();
        return inner ? '\n' + inner + '\n' : '';
      }

      case 'strong': case 'b': return '**' + children() + '**';
      case 'em':     case 'i': return '*' + children() + '*';
      case 'code':             return '`' + children() + '`';

      case 'pre': {
        const codeEl = node.querySelector('code');
        const lang = (codeEl && codeEl.className.match(/language-(\w+)/))?.[1] || '';
        const content = codeEl ? codeEl.textContent : node.textContent;
        return '\n```' + lang + '\n' + content + '\n```\n';
      }

      case 'a': {
        const href = node.getAttribute('href') || '';
        const text = children().trim() || href;
        return `[${text}](${href})`;
      }

      case 'img': {
        const src  = node.getAttribute('src') || '';
        const alt  = node.getAttribute('alt') || '';
        return `![${alt}](${src})`;
      }

      case 'br': return '\n';
      case 'hr': return '\n---\n';

      case 'ul': {
        return '\n' + Array.from(node.children).map(li => {
          const content = processNode(li, 'ul').trim();
          return '- ' + content;
        }).join('\n') + '\n';
      }

      case 'ol': {
        return '\n' + Array.from(node.children).map((li, i) => {
          const content = processNode(li, 'ol').trim();
          return `${i + 1}. ` + content;
        }).join('\n') + '\n';
      }

      case 'li': return children().trim();

      case 'table': {
        const rows = Array.from(node.querySelectorAll('tr'));
        if (!rows.length) return '';
        const toRow = tr => '| ' + Array.from(tr.querySelectorAll('th,td')).map(c => c.textContent.trim().replace(/\|/g, '\\|')).join(' | ') + ' |';
        const header = rows[0];
        const isHeaderRow = header.querySelector('th') !== null;
        const sep = '| ' + Array.from(header.querySelectorAll('th,td')).map(() => '---').join(' | ') + ' |';
        const dataRows = isHeaderRow ? rows.slice(1) : rows;
        const lines = [toRow(header), sep, ...dataRows.map(toRow)];
        return '\n' + lines.join('\n') + '\n';
      }

      case 'blockquote': return '\n> ' + children().trim().split('\n').join('\n> ') + '\n';

      // skip these wrapper elements, just process children
      case 'div': case 'span': case 'section':
      case 'article': case 'main': case 'header':
      case 'footer': case 'body':
        return children();

      default: return children();
    }
  }

  let md = Array.from(tmp.childNodes).map(n => processNode(n, null)).join('');

  // clean up excessive blank lines
  md = md.replace(/\n{3,}/g, '\n\n').trim();
  return md;
}
// Everything this page writes goes through the shared nav block: into
// <default folder>/markdown on desktop, the OS share sheet on a phone, or a
// download. It reports the outcome in the shared toast itself.
const saveOut = (filename, blob) => ScuLaFolder.save(filename, blob);

function exportMarkdown() {
  return saveOut(wbFileLabel() || 'untitled.md', new Blob([editor.value], { type: 'text/markdown' }));
}

function exportHtml() {
  const mdFilename = document.getElementById('current-file').textContent || 'document.md';
  const htmlFilename = mdFilename.replace(/\.(md|txt)$/i, '') + '.html';
  const title = mdFilename.replace(/\.(md|txt)$/i, '');
  saveOut(htmlFilename, new Blob([exportHtmlDoc(editor.value, title)], { type: 'text/html' }));
}

// The whole exported page for one text; 🔗 Send link's receiver builds its
// .html with it too, so both are the same file.
function exportHtmlDoc(md, title) {
  const bodyHtml = parseMarkdown(md, {forExport: true});
  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${String(title).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</title>
  <style>
    body { font-family: Georgia, 'Times New Roman', serif; max-width: 800px; margin: 40px auto; padding: 0 24px; line-height: 1.8; color: #222; }
    h1, h2, h3, h4, h5, h6 { font-family: 'Trebuchet MS', sans-serif; line-height: 1.3; margin: 1.4em 0 0.5em; }
    h1 { font-size: 2em; border-bottom: 1px solid #ddd; padding-bottom: 0.3em; }
    h2 { font-size: 1.5em; border-bottom: 1px solid #eee; padding-bottom: 0.2em; }
    h3 { font-size: 1.25em; } h4 { font-size: 1.1em; } h5 { font-size: 1em; } h6 { font-size: 0.9em; color: #555; }
    p { margin: 0 0 1em; }
    ul, ol { margin: 0 0 1em 1.5em; padding: 0; }
    li { margin: 0.3em 0; }
    a { color: #4a6cf7; text-decoration: none; } a:hover { text-decoration: underline; }
    .wikilink { color: #6b5bd6; border-bottom: 1px dashed #b3aae8; }
    .wikilink.is-unresolved { color: #999; border-bottom-color: #ccc; }
    .md-tag { display: inline-block; color: #3f7a63; background: #e6f0ea; border-radius: 10px; padding: 0 7px; font-size: 0.9em; }
    .md-date { display: inline-block; color: #8a6a1f; background: #f6ecd4; border-radius: 10px; padding: 0 7px; font-size: 0.9em; white-space: nowrap; }
    .md-geo { display: inline-block; color: #3f7a63; background: #e4efe8; border-radius: 10px; padding: 0 7px; font-size: 0.9em; }
    .md-geo .geo-note { color: #8a8f8b; font-style: italic; }
    .md-color { font-family: 'Courier New', monospace; font-size: 0.92em; white-space: nowrap; }
    .md-color-sw { display: inline-block; width: 0.85em; height: 0.85em; margin-right: 0.35em; vertical-align: -0.12em; border-radius: 3px; border: 1px solid #ccc; }
    .md-assignee { color: #C4643C; font-weight: 600; }
    .md-dur { display: inline-block; color: #555; background: #f1f1f1; border-radius: 10px; padding: 0 7px; font-size: 0.85em; white-space: nowrap; }
    .md-dur-total { color: #555; border-top: 1px dashed #ccc; padding-top: 4px; }
    .task-list { list-style: none; margin-left: 0; }
    .task-status { display: inline-block; margin-right: 6px; padding: 1px 6px; border-radius: 4px; font-size: 0.82em; font-weight: 700; background: #f4f4f4; }
    .task-status-inwork { color: #736c24; }
    .task-status-onhold { color: #5f6c64; }
    .task-status-blocked { color: #a1421c; }
    .md-imp { display: inline-block; padding: 0 8px; margin-right: 5px; border-radius: 10px; font-size: 0.85em; font-weight: 600; white-space: nowrap; }
    .md-imp-ico { margin-right: 4px; }
    .md-imp-nice { color: #3F7A63; background: #E6F0EA; border: 1px solid #B9D5C8; }
    .md-imp-important { color: #8A6114; background: #FAF0D8; border: 1px solid #E6CE93; }
    .md-imp-vital { color: #A1421C; background: #FBE8E0; border: 1px solid #EEBCA6; }
    :is(p, li, h1, h2, h3, h4, h5, h6):has(> .md-imp-nice) { border-left: 3px solid #6E9E8A; padding-left: 10px; }
    :is(p, li, h1, h2, h3, h4, h5, h6):has(> .md-imp-important) { border-left: 3px solid #D9A441; padding-left: 10px; }
    :is(p, li, h1, h2, h3, h4, h5, h6):has(> .md-imp-vital) { border-left: 3px solid #C4643C; padding-left: 10px; }
    .md-causal { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin: 10px 0; padding: 7px 10px; border-left: 3px solid #B8B04A; border-radius: 4px; background: #FAF8E9; }
    li > .md-causal { margin: 4px 0; }
    .md-cause-term { padding: 1px 9px; border-radius: 10px; font-size: 0.92em; background: #F2EFD6; border: 1px solid #DDD7A8; }
    .md-cause-arrow { font-family: 'Courier New', monospace; font-weight: 700; }
    .md-cause-pos { color: #3F7A63; }
    .md-cause-neg { color: #A1421C; }
    .md-cause-delay { opacity: 0.75; }
    .md-cause-labeled { display: inline-flex; flex-direction: column; font-family: inherit; font-weight: 400; line-height: 1.2; }
    .md-cause-labeled::after { content: '\\00a0'; font-size: 0.8em; visibility: hidden; }
    .md-cause-label { font-size: 0.8em; color: #555; text-align: center; white-space: nowrap; padding: 0 12px 2px 4px; }
    .md-cause-line { position: relative; min-width: 2.5em; margin-right: 6px; border-top: 2px solid currentColor; }
    .md-cause-line::after { content: ''; position: absolute; right: -7px; top: -6px; border-left: 8px solid currentColor; border-top: 5px solid transparent; border-bottom: 5px solid transparent; }
    .md-cause-neg .md-cause-line::after { border: 0; right: -2px; width: 2px; height: 10px; background: currentColor; }
    .md-cause-delay .md-cause-line { border-top-style: dashed; }
    .md-timeline { margin: 14px 0; padding: 12px 14px 6px; border: 1px solid #e2e2e2; border-radius: 8px; background: #fafafa; }
    .tl-svg { display: block; width: 100%; height: 98px; overflow: visible; }
    .tl-axis { stroke: #c9c9c9; stroke-width: 2; }
    .tl-tick { stroke: #c9c9c9; stroke-width: 1; stroke-dasharray: 2 3; }
    .tl-head path { fill: #c9c9c9; }
    .tl-dot { fill: #8A6A1F; stroke: #ffffff; stroke-width: 2; }
    .tl-date { fill: #666; font-family: 'Trebuchet MS', sans-serif; font-size: 13px; }
    .tl-idx { fill: #ffffff; font-family: 'Trebuchet MS', sans-serif; font-size: 11px; font-weight: 700; }
    .tl-list { counter-reset: tl-n; list-style: none; margin: 10px 0 4px; padding: 0; }
    .tl-item { display: flex; gap: 10px; align-items: baseline; padding: 6px 0; border-top: 1px solid #e8e8e8; }
    .tl-item:first-child { border-top: none; }
    .tl-item::before { counter-increment: tl-n; content: counter(tl-n); flex: 0 0 auto; width: 18px; height: 18px; line-height: 18px; text-align: center; border-radius: 50%; font-size: 11px; font-weight: 700; color: #ffffff; background: #8A6A1F; }
    .tl-when { flex: 0 0 auto; color: #8a6a1f; font-family: 'Courier New', monospace; font-size: 0.9em; white-space: nowrap; }
    .tl-what { flex: 1 1 auto; min-width: 0; }
    .tl-what img { max-width: 100%; height: auto; border-radius: 4px; margin: 4px 0 0; }
    @media (max-width: 640px) { .tl-item { flex-wrap: wrap; } .tl-what { flex-basis: 100%; } }
    .md-calc { font-variant-numeric: tabular-nums; } .md-calc-err { color: #a1421c; font-weight: 600; }
    .md-chart { margin: 14px 0 8px; padding: 10px 14px 4px; border: 1px solid #e2e2e2; border-radius: 8px; background: #fafafa; }
    .ch-s0 { --ch-c: #8A6A1F; } .ch-s1 { --ch-c: #3F7A63; } .ch-s2 { --ch-c: #C08A1E; } .ch-s3 { --ch-c: #A1421C; } .ch-s4 { --ch-c: #5F7468; } .ch-noted { --ch-c: #2F6DB5; }
    .ch-legend { display: flex; flex-wrap: wrap; gap: 4px 18px; font-size: 0.88em; }
    .ch-key { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; }
    .ch-stat { color: #666; font-family: 'Courier New', monospace; font-size: 0.92em; }
    .ch-swatch { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--ch-c); align-self: center; }
    .ch-plot { position: relative; margin: 6px 0 0; }
    .ch-svg { display: block; width: 100%; overflow: visible; }
    .ch-grid { stroke: #e4e4e4; stroke-width: 1; } .ch-xtick { stroke: #c9c9c9; stroke-width: 1; }
    .ch-ylab, .ch-xlab { fill: #666; font-family: 'Trebuchet MS', sans-serif; font-size: 11px; }
    .ch-line { stroke: var(--ch-c); stroke-width: 2; stroke-linecap: round; }
    .ch-guide { display: none; }
    .ch-dot { position: absolute; width: 10px; height: 10px; margin: -5px 0 0 -5px; padding: 0; border: 2px solid #ffffff; border-radius: 50%; background: var(--ch-c); cursor: pointer; }
    .ch-tip { display: none; position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); width: max-content; max-width: 260px; padding: 6px 9px; border: 1px solid #d0d0d0; border-radius: 6px; background: #ffffff; color: #222; font-size: 12.5px; line-height: 1.45; text-align: left; box-shadow: 0 4px 14px rgba(0,0,0,0.15); pointer-events: none; z-index: 3; }
    .ch-tip-l { left: 0; transform: none; } .ch-tip-r { left: auto; right: 0; transform: none; } .ch-tip-b { bottom: auto; top: calc(100% + 8px); }
    .ch-dot:hover .ch-tip, .ch-dot:focus .ch-tip { display: block; }
    .ch-tip-date { display: block; color: #8a6a1f; font-family: 'Courier New', monospace; font-weight: 600; }
    .ch-tip-row { display: flex; align-items: center; gap: 6px; } .ch-tip-note { display: block; margin-top: 2px; color: #666; }
    strong { font-weight: 700; }
    em { font-style: italic; }
    img { max-width: 100%; height: auto; border-radius: 4px; margin: 8px 0; }
    code { background: #f4f4f4; border: 1px solid #e0e0e0; border-radius: 3px; padding: 1px 5px; font-family: 'Courier New', monospace; font-size: 0.88em; }
    math { font-family: 'Latin Modern Math', 'STIX Two Math', 'Cambria Math', 'Noto Sans Math', 'DejaVu Math TeX Gyre', math; font-size: 1.1em; }
    .md-math { margin: 0.4em 0 1em; overflow-x: auto; overflow-y: hidden; }
    merror { color: #b3261e; border: 1px dashed #b3261e; background: none; }
    pre { background: #f6f8fa; border: 1px solid #e0e0e0; border-radius: 6px; padding: 14px 18px; overflow-x: auto; margin: 0 0 1em; }
    pre code { background: none; border: none; padding: 0; font-size: 0.9em; }
    .md-diagram { margin: 14px 0; padding: 12px; border: 1px solid #e2e2e2; border-radius: 8px; background: #fafafa; overflow: auto; }
    .md-diagram.md-diagram-fit { padding: 0; width: fit-content; max-width: 100%; box-sizing: border-box; margin-left: auto; margin-right: auto; }
    .dg-svg { max-width: 100%; height: auto; display: block; margin: 0 auto; }
    .dg-label, .dg-edge-label { fill: #222; font-family: 'Trebuchet MS', sans-serif; }
    .dg-edge-line:not([stroke]) { stroke: #666; }
    .dg-edge-head:not([fill]) { fill: #666; }
    .dg-seq-life { stroke: #888; }
    .ck-wick { stroke: #222; }
    .ck-doji { fill: #222; }
    .ck-grid { stroke: #e2e2e2; }
    .dg-seq-num text { fill: #222; }
    .dg-edge-label-bg { fill: #fafafa; }
    .md-diagram.md-diagram-cards { padding: 0; border: none; background: none; overflow: visible; container-type: inline-size; }
    .md-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; line-height: 1.55; }
    .md-cards.cd-cols { grid-template-columns: repeat(var(--cd-cols), minmax(0, 1fr)); }
    @container (max-width: 520px) { .md-cards, .md-cards.cd-cols { grid-template-columns: minmax(0, 1fr); } }
    .cd-card { min-width: 0; overflow-wrap: anywhere; padding: 18px 22px; border-radius: 14px; border: 1.5px solid color-mix(in srgb, var(--cd) 45%, #ffffff); background: color-mix(in srgb, var(--cd) 5%, #ffffff); color: #2a2f3a; }
    .cd-wide { grid-column: 1 / -1; }
    .cd-flush { padding: 0; overflow: hidden; background: #ffffff; }
    .cd-cap { font-size: 0.8em; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; margin: 0 0 6px; color: color-mix(in srgb, var(--cd) 80%, #000000); }
    .cd-title { font-weight: 800; margin: 0 0 8px; color: color-mix(in srgb, var(--cd) 35%, #111111); }
    .cd-title-1 { font-size: 1.45em; } .cd-title-2 { font-size: 1.2em; } .cd-title-3 { font-size: 1.05em; }
    .cd-p { margin: 0 0 8px; }
    .md-cards strong { color: inherit; }
    .cd-rule { border: none; border-top: 1px solid color-mix(in srgb, var(--cd) 25%, #ffffff); margin: 14px 0; }
    .cd-list { margin: 0 0 8px 20px; }
    .cd-note { margin: 12px 0 0; padding: 14px 18px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--cd) 35%, #ffffff); background: color-mix(in srgb, var(--cd) 10%, #ffffff); }
    .cd-fields, .cd-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 14px; margin: 10px 0; }
    .cd-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.9em; color: #555; }
    .cd-input, .cd-tile { box-sizing: border-box; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--cd) 30%, #dddddd); background: #ffffff; color: #222; }
    .cd-input { width: 100%; padding: 10px 14px; font: inherit; font-size: 1.1em; font-weight: 600; }
    .cd-tile { padding: 14px 16px; min-width: 0; }
    .cd-tile-l, .cd-tile-n { font-size: 0.88em; color: #666; }
    .cd-tile-v { font-size: 1.5em; font-weight: 700; margin: 4px 0; color: var(--cd-v, #222); }
    .cd-err { color: #b3261e; }
    .cd-solid { background: var(--cd); border-color: var(--cd); color: var(--cd-on); }
    .cd-solid .cd-cap { color: color-mix(in srgb, var(--cd-on) 70%, var(--cd)); }
    .cd-solid .cd-title { color: var(--cd-on); }
    .cd-solid .cd-input, .cd-solid .cd-tile, .cd-solid .cd-note { color: var(--cd-on); background: color-mix(in srgb, var(--cd-on) 7%, var(--cd)); border-color: color-mix(in srgb, var(--cd-on) 18%, var(--cd)); }
    .cd-solid .cd-field, .cd-solid .cd-tile-l, .cd-solid .cd-tile-n { color: color-mix(in srgb, var(--cd-on) 72%, var(--cd)); }
    .cd-solid .cd-tile-v { color: var(--cd-v, var(--cd-on)); }
    .cd-tablewrap { overflow-x: auto; margin: 8px 0; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--cd) 30%, #dddddd); }
    .cd-flush .cd-tablewrap { margin: 0; border: none; border-radius: 0; }
    table.cd-table { width: 100%; margin: 0; border-collapse: collapse; }
    .cd-table th, .cd-table td { border: none; padding: 12px 16px; text-align: left; }
    .cd-table th { background: var(--cd); color: var(--cd-on); font-weight: 700; }
    .cd-table tbody tr td { background: #ffffff; border-top: 1px solid color-mix(in srgb, var(--cd) 15%, #eeeeee); font-variant-numeric: tabular-nums; }
    .cd-table tr.cd-hi td { background: color-mix(in srgb, var(--cd) 8%, #ffffff); font-weight: 700; }
    .code-block { position: relative; }
    .code-block pre { margin: 0 0 1em; }
    .code-copy { position: absolute; top: 8px; right: 8px; font-family: 'Trebuchet MS', sans-serif; font-size: 0.8em; padding: 3px 10px; color: #444; background: #fff; border: 1px solid #d0d0d0; border-radius: 4px; cursor: pointer; opacity: 0; transition: opacity 0.15s; }
    .code-block:hover .code-copy, .code-copy:focus { opacity: 1; }
    .code-copy:hover { background: #f0f0f0; }
    .code-copy.copied { color: #3F7A63; border-color: #B9D5C8; background: #E6F0EA; }
    table { border-collapse: collapse; width: 100%; margin: 0 0 1em; }
    th, td { border: 1px solid #ddd; padding: 8px 12px; }
    th { background: #f0f0f0; font-weight: 600; }
    tr:nth-child(even) td { background: #fafafa; }
  </style>
</head>
<body>
${bodyHtml}
  <scr` + `ipt>
  document.querySelectorAll('.code-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var code = btn.parentElement.querySelector('code');
      var text = code ? code.innerText : '';
      var done = function () {
        btn.textContent = 'Copiat';
        btn.classList.add('copied');
        setTimeout(function () { btn.textContent = 'Copiază'; btn.classList.remove('copied'); }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  });
  <\/scr` + `ipt>
</body>
</html>`;
  return fullHtml;
}

/* ── 🔗 Send link (docs/FEATURES.md § AA) ──
   The ticked chapters travel inside the link, after "#md=": JSON
   { v:1, f:[{ n: file name, t: text }] }, deflated where the browser has
   CompressionStream, then base64url behind an "M1Z"/"M1P" marker — the
   shape of transfer.html's codes. Nothing is stored anywhere and no server
   reads it: a browser never sends the part after "#". Whoever opens the link
   gets the "Files received" dialog and saves each file as .md, as the .html
   exportHtmlDoc() builds from it there, or both. A page opened from file://
   has no address another device could open, so its links point at the
   published copy. The link is rebuilt whenever a tick changes, so Copy and
   Send run inside the tap that asked for them (iOS insists on that).
   A chat app (WhatsApp) stops treating a long address as a link, so a code
   that makes a link longer than SHARE_LINK_MAX is cut into up to SHARE_PARTS
   links ("#md=M2.<set>.<i>.<n>.<piece>") that the receiving browser joins;
   past that it goes as a message to paste: a "#md=paste" link and the code
   under it, which a chat carries up to SHARE_TEXT_MAX characters. */
const SHARE_HOME = 'https://adinamiron.github.io/sculaLuMiron/index.html';
const SHARE_LINK_MAX = 1500;   // characters: what a chat still shows as one link
const SHARE_PARTS = 10;        // more links than this, and the chapters go as a message
const SHARE_TEXT_MAX = 65000;  // characters: WhatsApp's longest message is 65 536
let shareFiles = [], shareOut = null, shareGen = 0, sharePending = Promise.resolve();

function shareB64u(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function shareUnB64u(s) {
  let x = s.replace(/-/g, '+').replace(/_/g, '/');
  while (x.length % 4) x += '=';
  const bin = atob(x), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}
async function sharePack(files) {
  const raw = new TextEncoder().encode(JSON.stringify({ v: 1, f: files.map(f => ({ n: f.name, t: f.text })) }));
  if (typeof CompressionStream === 'function') {
    try {
      const buf = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
      return 'M1Z' + shareB64u(new Uint8Array(buf));
    } catch (e) {}
  }
  return 'M1P' + shareB64u(raw);
}
async function shareUnpack(code) {
  let bytes = shareUnB64u(code.slice(3));
  if (code[2] === 'Z') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const data = JSON.parse(new TextDecoder().decode(bytes));
  const files = (data && Array.isArray(data.f) ? data.f : [])
    .filter(f => f && typeof f.t === 'string')
    .map(f => ({ name: shareSafeName(f.n), text: f.t }));
  if (!files.length) throw new Error('empty link');
  return files;
}
// The name comes from someone else's link: one plain file name, ending .md.
function shareSafeName(n) {
  const s = String(n == null ? '' : n).normalize('NFC').split(/[\\/]/).pop()
    .replace(/[\x00-\x1f\x7f<>:"|?*]/g, '').replace(/\.(md|markdown|txt)\s*$/i, '')
    .trim().replace(/^[. ]+|[. ]+$/g, '').slice(0, 120).trim();
  return (s || 'document') + '.md';
}
const shareOutName = (f, kind) => kind === 'md' ? f.name : f.name.replace(/\.md$/i, '') + '.html';

// What can be ticked: every chapter of the open chapter's workbook, the open
// one as it stands in the editor and ticked already; a loose file alone.
function shareChoices() {
  const open = wbCurrentId ? wbChapter(wbCurrentId) : null;
  if (!open) {
    const name = wbFileLabel() || 'untitled.md';
    return [{ name, title: name, text: editor.value, on: true }];
  }
  return wbChaptersOf(open.workbookId).map(c => ({
    name: c.file || (c.title || 'document') + '.md', title: c.title || c.file,
    text: c.id === open.id ? editor.value : (c.content || ''), on: c.id === open.id
  }));
}
function openShareModal() {
  shareFiles = shareChoices();
  const list = document.getElementById('share-list');
  list.textContent = '';
  for (const f of shareFiles) {
    const row = document.createElement('div');
    row.className = 'share-row';
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = f.on;
    box.addEventListener('change', () => { f.on = box.checked; shareBuild(); });
    const name = document.createElement('span');
    name.className = 'share-name';
    name.textContent = name.title = f.title;
    label.append(box, name);
    row.append(label);
    list.append(row);
  }
  document.getElementById('btn-share-send').hidden = typeof navigator.share !== 'function';
  shareBuild();
  openOrdinaryDialog('share-modal', 'btn-share-copy');
}
function closeShareModal() {
  closeOrdinaryDialog('share-modal');
  shareGen++;
  shareFiles = [];
  shareOut = null;
  shareLabel('link');
}
function shareBuild() {
  const gen = ++shareGen, on = shareFiles.filter(f => f.on);
  shareOut = null;
  if (!on.length) return (sharePending = Promise.resolve());
  const base = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : SHARE_HOME;
  return (sharePending = sharePack(on).then(code => {
    if (gen !== shareGen) return;
    shareOut = shareShape(base, code);
    shareLabel(shareOut.kind);
  }));
}
// One link; several, each short enough for a chat; or a message to paste.
function shareShape(base, code) {
  const one = base + '#md=' + code;
  if (one.length <= SHARE_LINK_MAX) return { kind: 'link', links: [one], text: one };
  const set = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  const head = base + '#md=M2.' + set + '.';
  const size = Math.max(100, SHARE_LINK_MAX - head.length - 6);   // room for "10.10."
  const n = Math.ceil(code.length / size);
  if (n <= SHARE_PARTS) {
    const links = Array.from({ length: n }, (_, i) => head + (i + 1) + '.' + n + '.' + code.slice(i * size, (i + 1) * size));
    return { kind: 'links', links, text: links.join('\n') };
  }
  const text = t('shareMsgHead') + '\n' + base + '#md=paste\n' + code;
  return { kind: text.length > SHARE_TEXT_MAX ? 'big' : 'text', links: [], text };
}
// The Copy button says what it copies.
function shareLabel(kind) {
  const b = document.getElementById('btn-share-copy');
  b.setAttribute('data-i', kind === 'links' ? 'shareCopyLinksBtn' : kind === 'text' ? 'shareCopyMsgBtn' : 'shareCopyBtn');
  b.textContent = t(b.getAttribute('data-i'));
}
async function shareReady() {
  if (!shareFiles.some(f => f.on)) { ScuLaFolder.toast(t('shareNone')); return null; }
  for (let p = null; !shareOut && p !== sharePending;) await (p = sharePending);
  if (!shareOut || shareOut.kind === 'big') { ScuLaFolder.toast(t('shareTooBig')); return null; }
  return shareOut;
}
async function shareCopy() {
  const out = await shareReady();
  if (!out) return;
  let ok = false;
  try { await navigator.clipboard.writeText(out.text); ok = true; } catch (e) {
    // file:// and browsers that refuse the Clipboard API
    const input = document.createElement('textarea');
    input.value = out.text;
    input.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(input);
    input.select();
    try { ok = document.execCommand('copy'); } catch (err) {}
    input.remove();
  }
  ScuLaFolder.toast(!ok ? t('shareCopyFail') : out.kind === 'links' ? t('shareCopiedN', out.links.length)
    : out.kind === 'text' ? t('shareCopiedMsg') : t('shareCopied'));
  if (ok) closeShareModal();
}
async function shareSend() {
  const out = await shareReady();
  if (!out) return;
  try { await navigator.share(out.kind === 'link' ? { url: out.text } : { text: out.text }); closeShareModal(); } catch (e) {}
}

/* The other end. The code leaves the address bar as soon as it is read, so a
   reload does not ask again; a link that lost its tail in a chat says so.
   The pieces of a code cut into several links wait in this browser
   (localStorage, a week at most) until the last one comes — in any order,
   in any tab, or pasted together; "#md=paste" opens the dialog on its paste
   box, for a message that carries the code itself. */
const SHARE_PIECES = 'scula:md-share-pieces';
let shareInFiles = [], shareQueue = [];
function shareTake() {
  const m = (location.hash || '').match(/[#&]md=(paste|M1[ZP][A-Za-z0-9_-]+|M2\.[A-Za-z0-9_.-]+)/);
  if (!m) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (m[1] === 'paste') shareInShow([]);
  else shareTakeText(m[1]).then(r => { if (r === 'bad') ScuLaFolder.toast(t('shareBroken')); });
  return true;
}
window.addEventListener('hashchange', shareTake);
// A whole code or pieces of one, from an address or a pasted message.
// Resolves 'files' (the dialog shows them), 'wait' (pieces still to come) or 'bad'.
async function shareTakeText(text) {
  text = String(text || '');
  // A piece's text is a slice of the code, the first one with its "M1Z": pieces first.
  const pieces = [...text.matchAll(/M2\.([a-z0-9]{6})\.(\d{1,2})\.(\d{1,2})\.([A-Za-z0-9_-]+)/g)];
  let code = pieces.length ? null : (text.match(/M1[ZP][A-Za-z0-9_-]+/) || [])[0];
  if (pieces.length) {
    const got = sharePieces(pieces);
    if (!got) return 'bad';
    if (!got.code) { ScuLaFolder.toast(t('shareGot', got)); return 'wait'; }
    code = got.code;
  }
  if (!code) return 'bad';
  try { shareInShow(await shareUnpack(code)); return 'files'; } catch (e) { return 'bad'; }
}
// Keeps the pieces that came; gives the whole code once its set is complete.
function sharePieces(found) {
  let all = null;
  try { all = JSON.parse(localStorage.getItem(SHARE_PIECES)); } catch (e) {}
  if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
  const now = Date.now();
  for (const k of Object.keys(all)) if (!all[k] || !all[k].p || !(now - all[k].at < 7 * 864e5)) delete all[k];
  let set = null;
  for (const [, id, i, n, piece] of found) {
    if (!(+n >= 2 && +i >= 1 && +i <= +n)) continue;
    if (!all[id] || all[id].n !== +n) all[id] = { n: +n, p: {}, at: now };
    all[id].p[+i] = piece;
    all[id].at = now;
    set = id;
  }
  if (!set) return null;
  const s = all[set], have = Object.keys(s.p).length;
  let code = '';
  if (have === s.n) {
    code = Array.from({ length: s.n }, (_, k) => s.p[k + 1]).join('');
    delete all[set];
  }
  try { localStorage.setItem(SHARE_PIECES, JSON.stringify(all)); } catch (e) {}
  return { have, n: s.n, code };
}
// The dialog with what arrived, or on its paste box while nothing has.
function shareInShow(files) {
  shareInFiles = files;
  shareWait([]);
  document.getElementById('share-in-paste').hidden = files.length > 0;
  document.getElementById('share-in-text').value = '';
  shareInPaint();
  openOrdinaryDialog('share-in-modal', files.length ? '' : 'btn-share-paste');
}
async function sharePasteClip() {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch (e) {}
  if (!text) return document.getElementById('share-in-text').focus();
  return sharePasted(text);
}
async function sharePasted(text) {
  if (await shareTakeText(text) === 'bad') ScuLaFolder.toast(t('sharePasteBad'));
}
(function () {
  const box = document.getElementById('share-in-text');
  box.addEventListener('paste', e => {
    const text = e.clipboardData && e.clipboardData.getData('text');
    if (!text) return;
    e.preventDefault();
    sharePasted(text);
  });
  // Text that came in some other way than a paste (dropped, typed by a keyboard app).
  box.addEventListener('input', () => {
    if (!/M1[ZP]|M2\./.test(box.value)) return;
    const text = box.value;
    box.value = '';
    sharePasted(text);
  });
})();
function closeShareInModal() {
  closeOrdinaryDialog('share-in-modal');
  shareInFiles = [];
  shareWait([]);
  document.getElementById('share-in-text').value = '';
}
// One row per file, and an "All" row under several: .md, .html, both.
function shareInPaint() {
  const list = document.getElementById('share-in-list');
  list.textContent = '';
  const row = (label, files, cls) => {
    const r = document.createElement('div');
    r.className = 'share-row' + (cls ? ' ' + cls : '');
    const name = document.createElement('span');
    name.className = 'share-name';
    name.textContent = name.title = label;
    r.append(name);
    for (const kinds of [['md'], ['html'], ['md', 'html']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.dataset.kinds = kinds.join('+');
      b.textContent = kinds.map(k => '.' + k).join(' + ');
      b.title = t('shareGetTip', files.length === 1 ? kinds.map(k => shareOutName(files[0], k)).join(' + ') : label + ' ' + b.textContent);
      b.setAttribute('aria-label', b.title);
      b.addEventListener('click', () => shareGet(files, kinds));
      r.append(b);
    }
    list.append(r);
  };
  shareInFiles.forEach(f => row(f.name.replace(/\.md$/i, ''), [f]));
  if (shareInFiles.length > 1) row(t('shareAll', shareInFiles.length), shareInFiles, 'share-all');
}
window.addEventListener('scula-ui-lang', () => setTimeout(() => {
  if (shareInFiles.length && document.getElementById('share-in-modal').classList.contains('open')) { shareInPaint(); shareWait(shareQueue); }
}, 0));
function shareGet(files, kinds) {
  shareWait(files.flatMap(f => kinds.map(k => [f, k])));
  return shareNext();
}
// A phone hands files out through the share sheet, and each one needs a tap
// of its own. The toast's tap would save only that one file, so the file that
// needs the next tap waits in the dialog, and the rest after it.
function shareWait(queue) {
  shareQueue = queue;
  const row = document.getElementById('share-in-next');
  row.hidden = !queue.length;
  if (queue.length) document.getElementById('share-in-next-name').textContent = t('shareTapNext', shareOutName(queue[0][0], queue[0][1]));
}
async function shareNext() {
  const queue = shareQueue;
  shareWait([]);
  while (queue.length) {
    const [f, k] = queue.shift();
    const name = shareOutName(f, k);
    const blob = k === 'md' ? new Blob([f.text], { type: 'text/markdown' })
      : new Blob([exportHtmlDoc(f.text, f.name.replace(/\.md$/i, ''))], { type: 'text/html' });
    const r = await saveOut(name, blob);
    if (r && r.cancelled) return;
    if (r && r.pending) {
      shareWait([[f, k], ...queue]);
      ScuLaFolder.toast(document.getElementById('share-in-next-name').textContent);
      document.getElementById('btn-share-in-next').focus();
      return;
    }
  }
}
for (const id of ['share-modal', 'share-in-modal']) {
  document.getElementById(id).addEventListener('click', function (e) {
    if (ScuLaBackdrop.clicked(e, this)) (id === 'share-modal' ? closeShareModal : closeShareInModal)();
  });
}

/* ── Table builder ── */
const tableDraft = new Map();
function openTableModal() {
  saveSelection();
  rebuildTableGrid(true);
  openOrdinaryDialog('table-modal', 'tbl-rows');
}
function closeTableModal() {
  closeOrdinaryDialog('table-modal');
}
function rebuildTableGrid(resetDraft = false) {
  const rows = Math.min(20, Math.max(1, parseInt(document.getElementById('tbl-rows').value) || 1));
  const cols = Math.min(10, Math.max(1, parseInt(document.getElementById('tbl-cols').value) || 1));
  const container = document.getElementById('table-preview-grid');
  if (resetDraft) {
    tableDraft.clear();
  } else {
    // Keep hidden cells too, so shrinking and re-expanding restores the draft.
    container.querySelectorAll('input, select').forEach(field => {
      tableDraft.set(`${field.dataset.row || 'a'}:${field.dataset.col}`, field.value);
    });
  }
  const table = document.createElement('table');
  table.className = 'tbl-builder';

  // Header row
  const thead = document.createElement('thead');
  const hrow = document.createElement('tr');
  for (let c = 0; c < cols; c++) {
    const th = document.createElement('th');
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.placeholder = t('tblHeader', c + 1);
    inp.dataset.row = 'h';
    inp.dataset.col = c;
    inp.value = tableDraft.get(`h:${c}`) ?? '';
    th.appendChild(inp);
    hrow.appendChild(th);
  }
  thead.appendChild(hrow);
  table.appendChild(thead);

  // Alignment row
  const tbody = document.createElement('tbody');
  const arow = document.createElement('tr');
  arow.className = 'align-row';
  for (let c = 0; c < cols; c++) {
    const td = document.createElement('td');
    const sel = document.createElement('select');
    sel.className = 'align-select';
    sel.dataset.col = c;
    [['left','tblAlignLeft'],['center','tblAlignCenter'],['right','tblAlignRight']].forEach(([v, key]) => {
      const o = document.createElement('option'); o.value = v; o.textContent = t(key); sel.appendChild(o);
    });
    sel.value = tableDraft.get(`a:${c}`) ?? 'left';
    td.appendChild(sel);
    arow.appendChild(td);
  }
  tbody.appendChild(arow);

  // Data rows
  for (let r = 0; r < rows; r++) {
    const drow = document.createElement('tr');
    for (let c = 0; c < cols; c++) {
      const td = document.createElement('td');
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.placeholder = t('tblCell');
      inp.dataset.row = r;
      inp.dataset.col = c;
      inp.value = tableDraft.get(`${r}:${c}`) ?? '';
      td.appendChild(inp);
      drow.appendChild(td);
    }
    tbody.appendChild(drow);
  }
  table.appendChild(tbody);
  container.innerHTML = '';
  container.appendChild(table);
}

function insertTable() {
  const rows = Math.min(20, Math.max(1, parseInt(document.getElementById('tbl-rows').value) || 1));
  const cols = Math.min(10, Math.max(1, parseInt(document.getElementById('tbl-cols').value) || 1));
  const grid = document.getElementById('table-preview-grid');

  // headers
  const headers = Array.from(grid.querySelectorAll('thead input')).map(i => i.value || i.placeholder);
  // alignments
  const aligns = Array.from(grid.querySelectorAll('.align-select')).map(s => s.value);
  // data cells
  const dataInputs = Array.from(grid.querySelectorAll('tbody tr:not(.align-row) input'));
  const dataRows = [];
  for (let r = 0; r < rows; r++) {
    dataRows.push(dataInputs.slice(r * cols, r * cols + cols).map(i => i.value || ' '));
  }

  // Build separator row with alignment markers
  const sep = aligns.map(a => a === 'center' ? ':---:' : a === 'right' ? '---:' : ':---');

  const pad = (cells) => '| ' + cells.map(c => c.replace(/\\/g, '\\\\').replace(/\|/g, '\\|')).join(' | ') + ' |';
  const lines = [
    pad(headers),
    pad(sep),
    ...dataRows.map(pad)
  ];
  closeTableModal();
  restoreSelection();
  insertAtCursor('\n' + lines.join('\n') + '\n');
}

/* ── Code block ── */
/* Three entries to write over — the shapes a timeline can hold: a sentence,
   a link, and a picture. docs/FEATURES.md § R. */
function insertTimeline() {
  const y = new Date().getFullYear();
  insertAtCursor(
    `\n#${y - 1} - !` + t('timelineSeedText') +
    `\n#${y}-01 - ![` + t('timelineSeedLink') + `](https://exemplu.ro)` +
    `\n#${y}-06-15 - ![` + t('timelineSeedImage') + `](imagine.png)\n`);
}

function insertCodeBlock() {
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const sel = editor.value.substring(start, end);
  if (sel && !sel.includes('\n')) {
    // inline code
    editor.setRangeText('`' + sel + '`', start, end, 'end');
  } else {
    // fenced code block
    const code = sel || 'your code here';
    editor.setRangeText('\n```\n' + code + '\n```\n', start, end, 'end');
  }
  updatePreview(); updateStatus();
}

/* ── Equation ── */
/* One selected line becomes $…$ in the text; otherwise a $$ block with the
   selection (or an example to write over, left selected). § X. */
function insertMath() {
  editor.focus();
  const start = editor.selectionStart, end = editor.selectionEnd;
  const sel = editor.value.substring(start, end);
  if (sel && !sel.includes('\n')) {
    editor.setRangeText('$' + sel.trim() + '$', start, end, 'end');
  } else {
    const tex = sel || 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}';
    const before = (start > 0 && editor.value[start - 1] !== '\n' ? '\n' : '') + '$$\n';
    editor.setRangeText(before + tex + '\n$$\n', start, end, 'end');
    if (!sel) editor.setSelectionRange(start + before.length, start + before.length + tex.length);
  }
  updatePreview(); updateStatus();
}

/* ── Link modal ── */
function openLinkModal() {
  saveSelection();
  const sel = editor.value.substring(editor.selectionStart, editor.selectionEnd);
  if (sel) document.getElementById('link-text').value = sel;
  openOrdinaryDialog('link-modal', 'link-url');
}
function closeLinkModal() {
  closeOrdinaryDialog('link-modal');
  ['link-url','link-text','link-title'].forEach(id => document.getElementById(id).value = '');
}
function insertLink() {
  const url = document.getElementById('link-url').value.trim();
  const text = document.getElementById('link-text').value.trim() || url;
  const title = document.getElementById('link-title').value.trim();
  if (!url) { document.getElementById('link-url').focus(); return; }
  const md = title ? `[${text}](${url} "${title}")` : `[${text}](${url})`;
  closeLinkModal(); restoreSelection(); insertAtCursor(md);
}
