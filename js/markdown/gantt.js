/* Chapter Gantt. Read the editor directly so unsaved edits are represented. */
const GANTT_TASK = /^[ \t]*[-*+][ \t]+\[([ xX])\](?:[ \t]+|$)(.*)$/;
const GANTT_FLAG = /(^|[\s(\[{])([#$])(\d+)(?=$|[\s)\]},;.!?])/g;
const GANTT_DATE = /(^|[ \t(])(start|end)@[ \t]*((?:\d{4}-\d{2}-\d{2}|\d{1,2}[./]\d{1,2}[./]\d{4})(?:[ \t]+(?:[01]?\d|2[0-3]):[0-5]\d)?|(?:[01]?\d|2[0-3]):[0-5]\d|[^ \t),;!?]*)(?=$|[ \t),;.!?])/giu;
const GANTT_OWNER_WORD = "[\\p{L}\\p{N}][\\p{L}\\p{N}._'-]{0,20}";
const GANTT_OWNER_PREFIX = new RegExp('^(' + GANTT_OWNER_WORD + '(?:[ \\t]+' + GANTT_OWNER_WORD + '){0,3})[ \\t]?>>(?=[ \\t])', 'u');
const GANTT_OWNER_INLINE = new RegExp('>>(' + GANTT_OWNER_WORD + ')(?![\\p{L}\\p{N}._\'-])', 'gu');
const GANTT_PRIORITY = /(^|[\s(\[{])!(nice|important|vital)(?![\p{L}\p{N}_-])/u;
/* people@3 and resources@laptop,projector or resources@(video camera, tripod).
   kanban.html reads the same two markers. */
const GANTT_PEOPLE = /(^|[\s(\[{])people@([1-9]\d{0,3})(?![\p{L}\p{N}_-]|[.,]\d)/giu;
const GANTT_RESOURCES = /(^|[\s(\[{])resources@(?:[ \t]*\(((?:[^()]|\([^()]*\))*)\)|([^\s(),;]+(?:,[^\s(),;]+)*))/giu;
const GANTT_DAY_MS = 86400000;
const ganttEl = id => document.getElementById(id);
const ganttNode = (tag, cls, value) => { const el = document.createElement(tag); if (cls) el.className = cls; if (value != null) el.textContent = value; return el; };

function ganttDay(value) {
  if (!value) return null;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ \t]+(?:[01]?\d|2[0-3]):[0-5]\d)?$/);
  const local = value.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:[ \t]+(?:[01]?\d|2[0-3]):[0-5]\d)?$/);
  const parts = iso ? [+iso[1], +iso[2], +iso[3]] : local ? [+local[3], +local[2], +local[1]] : null;
  if (!parts) return null;
  const day = Date.UTC(parts[0], parts[1]-1, parts[2]);
  const check = new Date(day);
  return check.getUTCFullYear() === parts[0] && check.getUTCMonth()+1 === parts[1] && check.getUTCDate() === parts[2] ? day : null;
}
function ganttFormat(day) {
  return new Date(day).toLocaleDateString(UI === 'ro' ? 'ro-RO' : 'en-US', { timeZone:'UTC', day:'numeric', month:'short', year:'numeric' });
}
function ganttParse(text) {
  const tasks = [], definitions = new Map(), problems = [];
  let fence = null;
  text.split('\n').forEach((line, lineIndex) => {
    const marker = line.match(/^[ \t]*(`{3,}|~{3,})([^\n]*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence.character && marker[1].length >= fence.length && /^[ \t\r]*$/.test(marker[2])) fence = null;
      return;
    }
    if (marker && (marker[1][0] === '~' || !marker[2].includes('`'))) {
      fence = { character: marker[1][0], length: marker[1].length };
      return;
    }
    const match = mdAnimStrip(line).match(GANTT_TASK);
    if (!match) return;
    let body = match[2].replace(/^~(?:inwork|onhold|blocked)(?:[ \t]+|$)/, '');
    const refs = [], deps = [], owners = [], resources = [], dates = {};
    let people = 0;
    // First, so that nothing inside the brackets is read as another marker.
    body = body.replace(GANTT_RESOURCES, (all, lead, list, bare) => {
      for (const part of (list ?? bare.replace(/[.!?]+$/, '')).split(',')) {
        const name = part.replace(/\s+/g, ' ').trim();
        if (name && !resources.includes(name)) resources.push(name);
      }
      return lead;
    });
    body = body.replace(GANTT_PEOPLE, (all, lead, number) => { people = +number; return lead; }).trimStart();
    body = body.replace(GANTT_FLAG, (all, lead, kind, number) => { (kind === '#' ? refs : deps).push(number); return lead; });
    const leadOwner = body.match(GANTT_OWNER_PREFIX);
    if (leadOwner) { owners.push(leadOwner[1].replace(/[ \t]+/g, ' ')); body = body.slice(leadOwner[0].length).trimStart(); }
    body = body.replace(GANTT_OWNER_INLINE, (all, name) => { if (!owners.includes(name)) owners.push(name); return ' '; });
    const importance = (body.match(GANTT_PRIORITY) || [])[2] || '';
    body = body.replace(GANTT_PRIORITY, '$1');
    body = body.replace(GANTT_DATE, (all, lead, kind, value) => { dates[kind.toLowerCase()] = value; return lead; });
    if (window.ScuLaCal) {
      const marks = ScuLaCal.findMarks(body);
      for (const hit of marks) {
        const m = hit.mark, interval = m.endDate !== m.date || !!m.endTime;
        if (interval && dates.start == null) dates.start = m.date + (m.allDay ? '' : ' ' + m.time);
        if (dates.end == null && (interval || m.allDay)) dates.end = m.endDate || m.date;
        if (!interval && !m.allDay && dates.start == null) dates.start = m.date + ' ' + m.time;
      }
      for (let i=marks.length-1; i>=0; i--) body = body.slice(0, marks[i].index) + body.slice(marks[i].index + marks[i].length);
    }
    const plain = [...body.matchAll(/(^|[ \t(])(\d{4}-\d{2}-\d{2}|\d{1,2}[./]\d{1,2}[./]\d{4})(?=$|[ \t),;.!?])/g)];
    if (plain.length > 1 && dates.start == null) dates.start = plain[0][2];
    if (plain.length && dates.end == null) dates.end = plain[plain.length-1][2];
    body = body.replace(/(^|[ \t(])(\d{4}-\d{2}-\d{2}|\d{1,2}[./]\d{1,2}[./]\d{4})(?=$|[ \t),;.!?])/g, '$1');
    const title = body.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => alias || target)
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim() || line.trim();
    const task = { lineIndex, title, owners, people, resources, importance, dates, refs:[...new Set(refs)], deps:[...new Set(deps)], done:match[1].toLowerCase()==='x' };
    tasks.push(task);
    for (const number of task.refs) {
      if (definitions.has(number)) problems.push(t('ganttDuplicate', number));
      else definitions.set(number, task);
    }
  });
  for (const task of tasks) for (const number of task.deps) if (!definitions.has(number)) problems.push(t('ganttMissing', number));
  return { tasks, definitions, problems:[...new Set(problems)] };
}
function ganttOpenLine(index) {
  closeGantt(); setView('source');
  const start = editor.value.split('\n').slice(0, index).reduce((n, line) => n + line.length + 1, 0);
  editor.focus(); editor.setSelectionRange(start, start + (editor.value.split('\n')[index] || '').length);
  editor.scrollTop = Math.max(0, (editor.scrollHeight - editorRoom) * start / Math.max(1, editor.value.length) - editor.clientHeight / 2);
}
/* What the pointer (or keyboard focus on the name) shows about a task. */
function ganttDetails(task) {
  // Inclusive, like the bar; an undated task has no duration to report.
  const days = !task.problem && !task.inferred && Math.round((task.end-task.start)/GANTT_DAY_MS) + 1;
  return [
    days && [t('ganttDuration'), t('ganttDays', days)],
    task.dates.start && [t('ganttStart'), task.dates.start],
    task.dates.end && [t('ganttEnd'), task.dates.end],
    task.people && [t('ganttPeople'), String(task.people)],
    task.owners.length && [t('ganttOwners'), task.owners.join(', ')],
    task.resources.length && [t('ganttResources'), task.resources.join(', ')],
    task.importance && [t('ganttImportance'), '!' + task.importance],
    task.deps.length && [t('ganttDepends'), task.deps.map(n => '#' + n).join(', ')]
  ].filter(Boolean);
}
function ganttHideTip() { ganttEl('gantt-tip').hidden = true; }
function ganttShowTip(task, anchor, x) {
  const tip = ganttEl('gantt-tip'), box = anchor.getBoundingClientRect();
  tip.replaceChildren(ganttNode('strong', '', task.title));
  const note = task.problem || (task.inferred && t('ganttNoDate'));
  if (note) tip.append(ganttNode('div', 'gantt-tip-note', note));
  for (const [name, value] of ganttDetails(task)) {
    const line = ganttNode('div', '', value); line.prepend(ganttNode('span', '', name + ': ')); tip.append(line);
  }
  tip.hidden = false;
  const left = Math.max(8, Math.min(x ?? box.left, innerWidth - tip.offsetWidth - 8));
  const below = box.bottom + 6, top = below + tip.offsetHeight + 8 <= innerHeight ? below : box.top - tip.offsetHeight - 6;
  tip.style.left = left + 'px'; tip.style.top = Math.max(8, top) + 'px';
}
function ganttTipOn(el, task) {
  el.addEventListener('mouseenter', e => ganttShowTip(task, el, e.clientX));
  el.addEventListener('mouseleave', ganttHideTip);
}
let ganttExampleOn = false;
function paintGantt() {
  // The example goes through the same renderer; the chapter is not touched.
  ganttEl('gantt-example').textContent = t(ganttExampleOn ? 'ganttExampleBack' : 'ganttExampleBtn');
  ganttEl('gantt-source').hidden = !ganttExampleOn;
  ganttEl('gantt-source').textContent = ganttExampleOn ? t('ganttExample') : '';
  const { tasks, definitions, problems } = ganttParse(ganttExampleOn ? t('ganttExample') : editor.value);
  const labels = ganttEl('gantt-labels'), chart = ganttEl('gantt-chart');
  ganttHideTip();
  labels.replaceChildren(); chart.replaceChildren(); chart.style.width = '';
  ganttEl('gantt-notice').textContent = problems.join(' ');
  labels.append(ganttNode('div', 'gantt-label-head', t('ganttTasks') + ' (' + tasks.length + ')'));
  if (!tasks.length) { chart.append(ganttNode('div', 'gantt-empty', t('ganttEmpty'))); return; }
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  for (const task of tasks) {
    task.start = ganttDay(task.dates.start);
    task.end = ganttDay(task.dates.end);
    if ((task.dates.start != null && task.start == null) || (task.dates.end != null && task.end == null)) {
      task.problem = t('ganttInvalidDate', task.title);
    } else if (task.start != null && task.end != null && task.end < task.start) {
      task.problem = t('ganttReversedRange', task.title);
    }
    if (task.problem) { problems.push(task.problem); continue; }
    task.inferred = task.start == null && task.end == null;
    if (task.start == null) task.start = task.end == null ? today : task.end;
    if (task.end == null) task.end = task.start;
  }
  ganttEl('gantt-notice').textContent = problems.join(' ');
  const scheduled = tasks.filter(task => !task.problem);
  const min = (scheduled.length ? Math.min(...scheduled.map(x => x.start)) : today) - GANTT_DAY_MS;
  const max = (scheduled.length ? Math.max(...scheduled.map(x => x.end)) : today) + GANTT_DAY_MS;
  const count = Math.round((max-min)/GANTT_DAY_MS) + 1;
  // Keep daily detail for a year; longer spans use at most 60 multi-day ticks.
  const tickDays = count <= 365 ? 1 : Math.ceil(count/60);
  const step = tickDays > 1 ? 60/tickDays : count <= 60 ? 38 : count <= 180 ? 23 : Math.max(7, Math.floor(3600/count));
  const width = count * step;
  chart.style.width = width + 'px';
  const days = ganttNode('div', 'gantt-days');
  days.style.width = width + 'px';
  for (let i=0; i<count; i+=tickDays) {
    const day = min + i*GANTT_DAY_MS, span = Math.min(tickDays, count-i);
    const cell = ganttNode('div', 'gantt-day', tickDays > 1 || step >= 20 || i % Math.ceil(55/step) === 0 ? ganttFormat(day) : '');
    cell.style.width = span * step + 'px';
    cell.title = ganttFormat(day) + (span > 1 ? ' – ' + ganttFormat(day + (span-1)*GANTT_DAY_MS) : '');
    days.append(cell);
  }
  chart.append(days);
  const rows = [];
  for (const [index, task] of tasks.entries()) {
    const label = ganttNode('div', 'gantt-label');
    const link = ganttNode('a', '', task.title);
    if (!ganttExampleOn) { link.href = '#'; link.addEventListener('click', e => { e.preventDefault(); ganttOpenLine(task.lineIndex); }); }
    link.addEventListener('focus', () => ganttShowTip(task, label)); link.addEventListener('blur', ganttHideTip);
    label.append(link);
    const metadata = [task.problem, task.owners.join(', '), task.importance && '!' + task.importance, task.dates.start && t('ganttStart') + ': ' + task.dates.start, task.dates.end && t('ganttEnd') + ': ' + task.dates.end, task.inferred && t('ganttNoDate'), task.deps.length && t('ganttDepends') + ': ' + task.deps.map(n => '#' + n).join(', '), task.people && t('ganttPeople') + ': ' + task.people, task.resources.length && t('ganttResources') + ': ' + task.resources.join(', ')].filter(Boolean).join(' · ');
    label.append(ganttNode('small', '', metadata)); ganttTipOn(label, task); labels.append(label);
    const row = ganttNode('div', 'gantt-row'); row.style.width = width + 'px'; row.style.backgroundSize = tickDays * step + 'px 100%';
    chart.append(row);
    if (task.problem) { rows.push(null); continue; }
    const bar = ganttNode('div', 'gantt-bar' + (task.done ? ' done' : '') + (task.importance ? ' ' + task.importance : '') + (task.inferred ? ' inferred' : ''));
    const left = (task.start-min)/GANTT_DAY_MS*step, barWidth = ((task.end-task.start)/GANTT_DAY_MS+1)*step;
    bar.style.left = left + 'px'; bar.style.width = barWidth + 'px'; bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', [task.title, ...ganttDetails(task).map(x => x.join(': '))].join(', ')); ganttTipOn(bar, task);
    if (barWidth >= 70) bar.append(ganttNode('span', '', task.title));
    row.append(bar);
    // Under the bar: how many people, who answers for it, what it needs.
    const needs = [task.people && '👥 ' + task.people, task.owners.length && '👤 ' + task.owners.join(', '), task.resources.length && '🧰 ' + task.resources.join(', ')].filter(Boolean).join(' · ');
    if (needs) {
      const caption = ganttNode('div', 'gantt-needs', needs), right = width - left - barWidth;
      // From the bar's start when it fits (about 7px a letter; the dialog is not
      // laid out yet), otherwise toward the side of the chart with more room.
      if (width - left >= Math.min(needs.length * 7, left + barWidth)) { caption.style.left = left + 'px'; caption.style.maxWidth = width - left + 'px'; }
      else { caption.style.right = right + 'px'; caption.style.maxWidth = width - right + 'px'; }
      ganttTipOn(caption, task); row.append(caption);
    }
    rows.push({ left, right:left+barWidth, y:44+index*68+29 });
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('gantt-arrows'); svg.setAttribute('width', width); svg.setAttribute('height', tasks.length*68);
  const marker = document.createElementNS(svg.namespaceURI, 'marker'); marker.id = 'gantt-arrowhead'; marker.setAttribute('viewBox','0 0 8 8'); marker.setAttribute('refX','7'); marker.setAttribute('refY','4'); marker.setAttribute('markerWidth','8'); marker.setAttribute('markerHeight','8'); marker.setAttribute('orient','auto');
  const tip = document.createElementNS(svg.namespaceURI, 'path'); tip.setAttribute('d','M0 0 L8 4 L0 8 Z'); tip.setAttribute('fill','var(--accent-2)'); marker.append(tip);
  const defs = document.createElementNS(svg.namespaceURI, 'defs'); defs.append(marker); svg.append(defs);
  tasks.forEach((task, index) => task.deps.forEach(number => {
    const source = definitions.get(number), from = tasks.indexOf(source);
    if (from < 0 || from === index) return;
    const a = rows[from], b = rows[index];
    if (!a || !b) return;
    const sx = a.right, ex = b.left, sy = a.y-44, ey = b.y-44;
    const path = document.createElementNS(svg.namespaceURI, 'path');
    const bend = ex > sx+20 ? sx + Math.max(12, (ex-sx)/2) : sx+14;
    path.setAttribute('d', `M${sx} ${sy} H${bend} V${ey} H${ex}`);
    path.setAttribute('fill','none'); path.setAttribute('stroke','var(--accent-2)'); path.setAttribute('stroke-width','2'); path.setAttribute('marker-end','url(#gantt-arrowhead)');
    svg.append(path);
  }));
  chart.append(svg);
}
function toggleGanttExample() { ganttExampleOn = !ganttExampleOn; paintGantt(); ganttEl('gantt-body').scrollTo(0, 0); }
function openGantt() { ganttExampleOn = false; paintGantt(); openOrdinaryDialog('gantt-modal', 'gantt-close'); }
function closeGantt() { closeOrdinaryDialog('gantt-modal'); }
ganttEl('gantt-body').addEventListener('scroll', ganttHideTip);
ganttEl('gantt-modal').addEventListener('click', e => { if (ScuLaBackdrop.clicked(e, e.currentTarget)) closeGantt(); });
window.addEventListener('scula-ui-lang', () => { if (ganttEl('gantt-modal').classList.contains('open')) paintGantt(); });
