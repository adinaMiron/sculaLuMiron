# Markdown editor scripts

`index.html` loads these as ordinary browser scripts in the order listed
below. They share the page's global scope, so later files can use functions
and state from earlier ones. Keep the `<script>` tags synchronous and ordered;
`async`, `defer`, or `type="module"` would change startup and inline `onclick`
behavior. All paths are relative, so opening `index.html` with `file://` works.

| File | Find here |
|---|---|
| `forget.js` | 🗑 Clear browser data: the question and, on the reload it asks for, the deletion of every IndexedDB database of the site — the one file loaded in `<head>`, before the shared toolbar block opens any database ([FEATURES § E](../../docs/FEATURES.md)) |
| `i18n.js` | Romanian and English strings, UI language, `store` |
| `editor.js` | Editor selection, undo/redo, formatting actions, image paste (a file beside the chapter, or a `data:` URI without a folder), folder pictures in the preview, image explorer, responsive panels |
| `split.js` | The line between source and preview (wider than 700px): drag it, drag to an edge or ‹ / › to hide a pane, ⤢ / ◫ in a pane header, Ctrl+\\, double-click for equal halves; kept in `localStorage` `scula:md-split` |
| `multicursor.js` | Extra cursors from Ctrl+Alt+↑/↓ and Alt+Click: typing, deleting, paste/copy/cut and caret moves at every cursor, painted in an overlay |
| `markdown.js` | Wikilink/date/place/importance/timeline rendering, Markdown parser, preview, navigation |
| `sync.js` | Source, preview and navigation panel on the same place: scroll of one pane moves the other, the caret / click / scroll sets the highlighted item ([FEATURES § E](../../docs/FEATURES.md)) — loaded right after `markdown.js` |
| `course.js` | Chapters of the course site `subm_blogs_and_courses`: its Markdown dialect read by a port of the site's own parser, preview / export, reported lines, the "Course" list (`crInsert`) — `parseMarkdown()` hands such a text over ([FEATURES § AB](../../docs/FEATURES.md)) |
| `math.js` | Equations: `$…$` / `\(…\)` in the line, `$$…$$` / `\[…\]` / ` ```math ` on their own — a small LaTeX → MathML converter, no library — loaded right after `markdown.js` ([FEATURES § X](../../docs/FEATURES.md)) |
| `sheet.js` | Formulas in table cells (`=B2*C2`, `=SUM(B:B)`, `IF`, `COUNTIF` …, dates and times: `=B2-A2`, `DATEDIF`, `NETWORKDAYS` …): a cell starting with `=` shows its result, the formula in its title; header is row 1, columns are letters — loaded right after `math.js`, called by `flushTable()` in `markdown.js` ([FEATURES § Y](../../docs/FEATURES.md)) |
| `calc.js` | ` ```calc `: a calculator — `$name = value`, `= formula =` with its result after the last `=`, tables whose cells use the names, which later blocks of the chapter share; toolbar 🧮 — loaded right after `sheet.js`, whose engine it uses ([FEATURES § Y](../../docs/FEATURES.md)) |
| `chart.js` | Line chart above a table with dates in its first column and numbers beside them, with its tooltip and keyboard — loaded right after `markdown.js` ([FEATURES § W](../../docs/FEATURES.md)) |
| `diagram.js` | ` ```flow ` / ` ```mindmap ` / ` ```sequence ` diagrams: parsers, serializers, ports, SVG layout, SVG/PNG download and the diagram modal — loaded right after `markdown.js` ([FEATURES § U](../../docs/FEATURES.md)) |
| `cards.js` | ` ```cards `: coloured cards drawn as HTML (caption, title, text, equations, tables), `input` fields, `let` / `value` / `tile` and `{=…}` results worked out with `sheet.js`'s parser and functions, the live fields and ↺ Reset; opened in `diagram.js`'s modal — loaded right after `diagram.js` ([FEATURES § U](../../docs/FEATURES.md)) |
| `candles.js` | ` ```candles `: trading candles (open, high, low, close) with their parts named and arrowed, levels and a price axis, drawn as SVG through `diagram.js`'s `dgParseKind` / `dgSvgFor`; in the modal its parts are selected, dragged and shown or hidden by hand (`ckSerialize` writes the text back) — loaded right after `cards.js` ([FEATURES § U](../../docs/FEATURES.md)) |
| `astrodata.js`, `astrocalc.js`, `astro.js`, `astrofind.js` | ` ```astro `: astrology charts. Generated orbital elements (never edit; `scripts/astro-ephemeris.js`), the positions / ayanamsa / houses / time zones, the text, SVG wheel and modal bar, and the 🔍 search for the dates of aspects with its timeline; `astrodata-long.js` (generated too: `… long`) is not in `index.html`, `asLoadLong()` adds it for dates before 1800 — loaded in this order after `candles.js` ([FEATURES § U](../../docs/FEATURES.md)) |
| `fishbone.js` | ` ```fishbone `: 5 whys / Ishikawa diagrams over the mind map's outline: `! ` root-cause marks, layout, SVG, and in the modal the bar, arrows and drag to another cause — loaded right after `candles.js` ([FEATURES § U](../../docs/FEATURES.md)) |
| `sketch.js` | ✏ Schiță and the ✎ on preview pictures, both drawn in Mazgaleste — loaded right after `diagram.js` ([FEATURES § U](../../docs/FEATURES.md)) |
| `gantt.js` | Chapter Gantt task/date/dependency parsing, chart rendering and dialog |
| `workbooks.js` | IndexedDB, workbooks and chapters, folder mirroring, pending edits, autosave and restore |
| `idea.js` | Quick idea capture and chapter routing |
| `graph.js` | Knowledge graph, causality diagram, graph canvas and settings |
| `search.js` | Search scopes, filters, hit rendering and navigation |
| `garden.js` | Garden log parsing, filters, totals and CSV |
| `media.js` | Photo/video metadata readers, folder scanning and output |
| `wikilinks.js` | Wiki link dialog and `[[` suggestions |
| `places.js` | The popup under a `^@` place being written: look-up, proposals, small map, coordinates into the marker ([FEATURES § S](../../docs/FEATURES.md)) — loaded right after `wikilinks.js`, whose caret mirror it uses |
| `files.js` | New/open/import/export, table, timeline, code and link dialogs |
| `anim.js` | Animations of ▶ Present: the `{fade}` markers (before `markdown.js`, which takes them off each line) and their playing on the stage ([FEATURES § AA](../../docs/FEATURES.md)) |
| `present.js` | ▶ Present: the chapter as full-screen slides, cut at lines with only `---` and continued where the screen ends, or as one page to scroll; keys, click, swipe, counter ([FEATURES § AA](../../docs/FEATURES.md)) |
| `animpick.js` | ✨ Animate: choose a block in the preview and its effects; writes the `{fade}` markers ([FEATURES § AA](../../docs/FEATURES.md)) — loaded after `presnotes.js` |
| `presnotes.js` | The speaker's window of ▶ Present: notes, next slide, clock ([FEATURES § AA](../../docs/FEATURES.md)) — loaded between `present.js` and `animpick.js` |
| `events.js` | Editor and keyboard event handlers |
| `keybar.js` | Phone/tablet key bar (Ctrl, Shift, Alt, `:` `-` `_`, arrows) that feeds the shortcuts in `events.js` |
| `dictation.js` | Speech transcription into notes or the idea dialog |
| `drive.js` | Google Drive authentication, merge and sync |
| `nassync.js` | The chapter pass against a NAS folder (`nasSync`): the same merge as Drive's, over the file store of `js/shared/nas.js`, with conflict copies, adoption of hand-put files on ☁, a lock between devices, the runs nobody asked for (`nasAuto`) and the NAS state in the save/sync row (`nasPaint`) — loaded right after `drive.js`, whose tombstones and manifest checks it shares ([docs/tasks/nas-sync](../../docs/tasks/nas-sync/00-overview.md)) |
| `startup.js` | Initial rendering, layout and workbook boot (after Drive is defined) |

The shared navigation script (`ScuLaFolder`, `ScuLaCal`, `ScuLaGeo`) remains
inside the common toolbar block in `index.html`, as in the other eight pages.
The new files contain the editor script verbatim. Startup loads last so the
workbook boot can call the Drive functions. See
[`docs/MAP.md`](../../docs/MAP.md) for feature entry points.
