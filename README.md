# SculaLuMiron English


For standalone browser tools that work together. No build step, no
dependencies to install — open any `.html` file in a browser and it runs.

The pages below are listed in the order of the nav bar at the top of every
page. 

| Nav bar | File | What it does |
|---|---|---|
| **Markdown** | `index.html` | Markdown notes in workbooks of chapters, with live preview, `[[wikilinks]]` and `#tags`, an Obsidian-style knowledge graph, tasks, dates, places, timelines, LaTeX equations, spreadsheet formulas in tables (with dates and times), charts from tables, diagrams, docx import and HTML export, a garden journal, and a photo/film folder reader. |
| **Caiet vocal** | `voice.html` | Voice dictation → text, in Romanian and English, through Groq Whisper (or OpenAI or your own server) or the browser's own speech recognition. It can also turn a sung recording into a melody (WAV/MIDI). |
| **Rețete** | `recipes.html` | Reads a meal plan or a recipe book from a PDF, a photo or pasted text and writes it as recipe Markdown. Matches every ingredient against USDA nutrition data, builds days from a recipe library, compares days with daily targets and keeps a food & exercise diary. |
| **Mazgaleste** | `editor.html` | Drawing and annotation canvas: shapes, arrows, curves, freehand, text, editable SVG, screenshots and screen recording. It is also the Markdown page's ✏ Sketch tool. |
| *from Markdown:* **Calendar** | `calendar.html` | Events in month, week, day and agenda views, stored in Google Calendar's own event format, with `.ics` and JSON export. Gets the `@date` markers of a Markdown chapter. |
| *from Markdown:* **Kanban** | `kanban.html` | The checklist tasks of one chapter, one workbook or all workbooks, as cards grouped by state. Moving a card changes the chapter line. |
| *from Markdown:* **Hartă** | `map.html` | Draws the `^@` places of a chapter on a hand-rolled OpenStreetMap map, in layers by heading, with contour lines and satellite imagery. Tile, elevation, satellite and geocoder addresses are editable, so it can work offline. |

The Markdown editor's JavaScript lives in [`js/markdown/`](js/markdown/README.md).

## Running

Open the file directly, or serve the folder:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. Some features need a secure context
(`https://` or `localhost`) rather than `file://`: microphone capture, screen
capture, Google Drive sync and the File System Access API. Use the server
command above if those don't work.

## Browser support

Chromium-based browsers (Chrome, Edge) get the full feature set. Screen capture
and recording (`getDisplayMedia`) are unavailable on iOS Safari and most mobile
browsers — a platform limitation. Web Bluetooth works only in Chrome and Edge.
Writing straight into a folder needs desktop Chrome or Edge; on phones, files go
through the share sheet or a download. The apps warn rather than failing
silently.

`recipes.html` reads PDFs on its own, with no library. Reading text out of a
*photo* or a scanned PDF uses the Tesseract OCR engine, which is not bundled: it
is fetched once, on first use, and its address is an editable field, so it can
point at a local offline copy. Pasted text always works without it. See
[`docs/RECIPES.md`](docs/RECIPES.md).

## Voice dictation needs an API key

The accurate transcription in **Caiet vocal**, and the 🎙 dictation button on
the Markdown page, send the recording to a speech-to-text service. The default
is **Groq Whisper** (`whisper-large-v3`, which writes Romanian diacritics
correctly), and it needs a Groq API key:

1. Open [console.groq.com/keys](https://console.groq.com/keys) and sign in, or
   create a free account.
2. Click **Create API Key**, give it a name and copy it. It is shown only once.
3. In **Caiet vocal → Settings**, choose **Server (accurate)**, provider
   **Groq**, and paste the key (it starts with `gsk_`).

The key stays in this browser on this device; the page sends it only to the
provider you chose. Groq's speech-to-text documentation is at
[console.groq.com/docs/speech-to-text](https://console.groq.com/docs/speech-to-text).
OpenAI ([platform.openai.com/api-keys](https://platform.openai.com/api-keys)) or
your own Whisper-compatible server also work. Without a key, choose **Browser
(no key)** for live dictation where the browser supports it.

## How the apps work together

- **Nav bar.** Every page has the same bar: the five pages above, then
  **📁 Folder**, **NAS** and the **EN/RO** language button. The interface
  language is shared by all pages; the language you dictate in is a separate
  setting.
- **Help.** Every page has a **Help** (?) button with that page's full guide
  and shortcuts, in Romanian or English. The [user guide](#user-guide) below
  sums them up.
- **📁 Folder.** Choose a folder on your device once, and every page saves into
  its own subfolder: `markdown/` (workbooks and chapters), `transcript/`
  (Caiet vocal), `retete/` (Rețete), `desen/` (Mazgaleste), `calendar/`,
  and `harta/` (Hartă exports). On a phone without a folder picker,
  files go through the share sheet or a download. Without a folder, Markdown
  chapters stay only in this browser.
- **Local first.** Everything is kept in the browser on this device
  (localStorage and IndexedDB). Nothing leaves it unless you use Google Drive,
  the NAS, a transcription provider, map tiles or address lookup.
- **Google Drive** (Markdown and Mazgaleste) needs the page opened over HTTP(S).
- **NAS** keeps everything in step with a folder on your home NAS — see
  [NAS sync](#nas-sync-every-page).
- **Between pages.** The Markdown page sends a chapter's `@date` markers to
  Calendar, its `^@` places to Hartă and its tasks to Kanban; ✏ Sketch opens
  Mazgaleste and brings the drawing back; 🎙 uses the Caiet vocal settings;
  Rețete reads and writes recipe chapters.

## Setup note

`editor.html` uses nine fonts in the `fonts/` folder next to it, and all of them
are bundled under open licenses: eight under the SIL Open Font License (see
[`fonts/OFL.txt`](fonts/OFL.txt)) and Comic Shanns Mono under the MIT License
(see [`fonts/ComicShannsMono-LICENSE.txt`](fonts/ComicShannsMono-LICENSE.txt)).
`ink-free.ttf` is a look-alike (Patrick Hand): the real Microsoft *Ink Free* is
used instead when it is installed. The Markdown page also uses
`fonts/NotoSansMath-Regular.ttf` (Noto Sans Math, SIL Open Font License) to draw
equations in the preview. See `fonts/PUT FONTS HERE.txt`.

## Acknowledgements

Two of these pages owe a lot to other people's work, and I'm grateful to them:

- **Markdown** (`index.html`) is inspired by [Obsidian](https://obsidian.md).
  No Obsidian code is used: the page was written from scratch to follow how
  Obsidian works — the `[[wikilink]]`, `#tag` and block-anchor syntax, the
  knowledge graph with its Filters / Groups / Display / Forces panel, and search
  results shown in context. Notes written here open in Obsidian, and the other
  way round.
- **Mazgaleste** (`editor.html`) is inspired by
  [Excalidraw](https://github.com/excalidraw/excalidraw). No Excalidraw code is
  used: the page was written from scratch, imitating its hand-drawn "sketched
  twice" look. It bundles four of Excalidraw's fonts (Excalifont, Nunito, Lilita
  One, Comic Shanns Mono, taken from the official `@excalidraw/excalidraw`
  package): the first three are under the SIL Open Font License, Comic Shanns
  Mono under the MIT License.

A warm thank you to the Obsidian and Excalidraw teams and to everyone who has
contributed to those projects. Their open, generous work made these pages
possible.

## License and support

This project is free and open source under the [MIT License](LICENCE.md).
You are warmly welcome to use it, copy it, change it and build on it in your
own fork or clone, in whatever way suits you.

It is a personal project, shared as it is, and I'm glad if it is useful to
you. Please understand that I can't offer free support: I don't take feature
requests, I don't promise bug fixes, and I'm not obliged to write code for this
repository. If something needs to change for you, the code is yours to adapt.

You use the code and the apps on your own responsibility. As the license says,
the software comes without any warranty, and I can't be held responsible for
how it is used or for anything that results from using it.

If you would like a particular feature developed, I'm happy to talk about paid
work. My estimated rate is 100–200 € per hour, depending on the scope. You can
reach me on [LinkedIn](https://www.linkedin.com/in/adina-miron/) or through the
[contact page on byte-me.ro](https://byte-me.ro/auth/contact).

Thank you for understanding, and enjoy the apps!

## Contributing

Start with [`AGENTS.md`](AGENTS.md) — shared repo conventions for any harness.
Claude imports that file through `CLAUDE.md`. Use the
[agent project guide](docs/agents/project-guide.md) for focused code/doc/test
routing, [harness onboarding](docs/agents/onboarding.md), and the
[tooling guide](docs/agents/tooling.md) for reusable skills and hooks.
Deeper references live in [`docs/`](docs/) and [`HANDOFF.md`](HANDOFF.md).

---

## User guide

This guide sums up the Help panels in the pages. The interface can be switched
between Romanian and English; the guide uses the English labels.

**Jump to:** [NAS sync](#nas-sync-every-page) ·
[Markdown](#markdown-indexhtml) ·
[Caiet vocal](#caiet-vocal-voicehtml) ·
[Rețete](#rețete-recipeshtml) ·
[Mazgaleste](#mazgaleste-editorhtml) ·
[Calendar](#calendar-calendarhtml) · [Kanban](#kanban-kanbanhtml) ·
[Hartă](#hartă-maphtml).

### NAS sync (every page)

The **NAS** button in the top bar of every page keeps your work in step with
a folder on your own NAS in the home network — instead of Google Drive, or
beside it. Setting it up (connecting the share on Linux, Windows, macOS and
Android, choosing the folder, Chrome's "Allow on every visit") is in
[`docs/NAS-SETUP.md`](docs/NAS-SETUP.md).

- A web page cannot open an `smb://` address: your system connects to the
  NAS and you choose the folder once per device ("Choose the NAS folder"). The
  app never asks for or keeps a password and sends nothing over the network
  itself.
- **At home** — the folder answers — chapters (from the Markdown page) and
  calendar events (from every page) are brought in step in both directions, and
  every file a page saves is also written into that page's subfolder on the NAS
  (`transcript`, `retete`, `desen`, `calendar`, `harta`), overwriting nothing —
  except a Mazgaleste drawing opened from a file and saved again, which replaces
  the old one.
- **Away from home** everything stays on the device. Saved files wait in a
  queue (the button shows how many) and go to the NAS the next time a page is
  open at home.
- The button shows the state: `NAS` off · `◌` away · `●` at home · `↻` syncing
  · `✓` in step · `⚠` one click needed to reopen the folder · `✕` error. Its
  sheet shows the folder's address on the NAS and lists the waiting files.
- Each chapter has a single file on the NAS. When a chapter or an event was
  changed on two devices, the newest version wins. A chapter you delete is
  erased from the NAS for good; a version a sync replaces is moved into
  `.scula-trash/` in the NAS folder.

#### Linux with KDE: the folder stops answering after a new login

When the share is connected in Dolphin (`smb://NAS-ADDRESS/SHARE`), KDE gives
it to Chrome under `/run/user/<number>/kio-fuse-XXXXXX/…`, and the `XXXXXX`
part is new at every login. The app remembers the old path, so after the next
login the button stays `◌` at home and the NAS sheet says "The folder does not
answer. Is the share connected?", although Dolphin shows the share. **Check
again** does not help: it asks the old path. (On the Markdown page, **⏏
Disconnect NAS** only means that chapter sync is switched on; it does not say
whether the NAS answers.)

Below, put your own values in place of `NAS-ADDRESS` (the NAS's name or IP
address), `SHARE` (the shared folder on the NAS), `USER` (your account on the
NAS, often not your login on the computer) and `FOLDER` (the folder inside the
share that the app uses).

- **Quick fix, until the next login:** **NAS** → **Choose another folder** →
  pick the same `FOLDER` again. The app recognises it by its identity file
  (`.scula-sync.json`) and changes nothing in it.
- **Lasting fix:** mount the share at a path that never changes and choose the
  folder from there once. It needs administrator rights (`sudo`) and the
  `cifs-utils` package. The password stays in a file only you can read;
  `$HOME`, `$(id -un)` and `$(id -gn)` are filled in with your own login:

  ```sh
  sudo mkdir -p /mnt/nas
  nano ~/.nas-credentials   # or any editor; two lines: username=USER  and  password=YOUR-NAS-PASSWORD
  chmod 600 ~/.nas-credentials
  echo "//NAS-ADDRESS/SHARE  /mnt/nas  cifs  credentials=$HOME/.nas-credentials,uid=$(id -un),gid=$(id -gn),noauto,x-systemd.automount,_netdev  0  0" | sudo tee -a /etc/fstab
  sudo systemctl daemon-reload && sudo systemctl restart remote-fs.target
  ls /mnt/nas/FOLDER        # lists the folder: the share is mounted
  ```

  Then **NAS** → **Choose another folder** → `/mnt/nas/FOLDER`. The share now
  connects by itself when first used after each login, and the app finds the
  folder without being asked. More in [`docs/NAS-SETUP.md`](docs/NAS-SETUP.md).

### Markdown (`index.html`)

#### Folder, cloud and workbooks

- A workbook holds chapters; each chapter is one `.md` file. Write on the left
  and read the rendered preview on the right.
- **📁** in the top bar (or "📁 Set folder…" in the Workbooks panel) chooses the
  folder where workbooks are written. Without a folder, what you write stays
  only in this browser and is lost if the browser's data is cleared. The first
  time the page runs on a new device, it asks for the folder, then whether to
  bring your data from the cloud.
- Typing autosaves in the page. **Save to workbook** (<kbd>Ctrl+S</kbd>) writes
  the open chapter to the folder and sends that chapter alone to Google Drive
  and the NAS, whichever of them is connected; a dot marks chapters not yet
  written to disk.
- **☁ Sync now** (<kbd>Ctrl+Alt+S</kbd>) saves everything changed, takes in
  workbooks and chapters added by hand to the folder (a new folder becomes a
  workbook, a new `.md` file a chapter), pulls what is new from Google Drive
  and the NAS — whichever of them is connected — then writes every chapter
  back to all of them. With both connected, what came from the NAS also
  reaches Drive in the same press. The button is filled while Google or the
  NAS is connected. A line beside it shows the step it has reached. A chapter changed in the folder by another
  program is taken in when you come back to the page, if it is newer.
- **🔗 Connect Google** links the account and syncs; it then reads
  **⏏ Disconnect Google**. **📥 From Drive…** brings in folders and `.md`/`.txt`
  files put into the "Scula Markdown" Drive folder by hand, chosen in Google's
  own window, so the page gets access only to those items. The page asks
  Google only for `drive.file`: it never sees the rest of your Drive.
- With a [NAS folder](#nas-sync-every-page) chosen, the NAS sync also runs by
  itself when the page opens at home, when you come home and after **Save to
  workbook**; the row under the top bar shows its state beside Drive's.
- **Workbooks** (<kbd>Ctrl+2</kbd>): double-click a name or press <kbd>F2</kbd>
  to rename it. Drag chapters to reorder them or move them between workbooks;
  on touch screens, press and hold first. **🕓 Add update date** puts a
  `*Last updated: …*` line at the top of every chapter, kept up to date; the
  same button removes it.
- A workbook whose name contains `TODO` gets a ☑ button showing only chapters
  with open tasks. The task-state select in the toolbar (To do, In work, On hold,
  Blocked, Done) works across all workbooks and shows only the chapters, and the
  lines of the open chapter, with tasks in that state.
- Drag the line between source and preview to resize them; drag it to an edge
  to hide a pane, double-click it for equal halves. <kbd>‹</kbd> <kbd>›</kbd>
  push it aside, <kbd>⤢</kbd> keeps one pane, <kbd>◫</kbd> shows both, and
  <kbd>Ctrl+\\</kbd> cycles source only → preview only → both.
- On phones and tablets, a key bar with <kbd>Ctrl</kbd>, <kbd>Shift</kbd>,
  <kbd>Alt</kbd>, <kbd>:</kbd> <kbd>-</kbd> <kbd>_</kbd> and the arrows appears
  above the keyboard (tap <kbd>▴</kbd> to show it): tap <kbd>Ctrl</kbd>, then
  <kbd>B</kbd>, for bold. One tap holds a modifier for one key; two taps lock it.

#### Writing and linking notes

- The toolbar formats bold, italic, headings, lists, task lists, code, tables,
  images, links, font size, text colour and highlighting. Select text first for
  size, colour and highlight. The first click on a colour button opens the
  palette with its `#RRGGBB` and `hsl(…)` codes (click a code to copy it); the
  second applies the colour. **A B** (<kbd>Ctrl+Shift+B</kbd>) applies the text
  colour and bold together. **Aa** sets the display text size without changing
  the file.
- Pasting a picture (<kbd>Ctrl+V</kbd>) with a 📁 folder saves it beside the
  chapter and writes a link to it; without a folder it is embedded in the text.
- Type `[[` for note suggestions (↑/↓, Enter or Tab to insert, Esc to dismiss),
  or use ⟦⟧ / <kbd>Ctrl+Shift+L</kbd>. `[[Note]]` opens a chapter,
  `[[Note#Section]]` jumps to a heading, `[[Note#^anchor]]` to a block, and
  `[[#Section]]` links within the note. `![[image.png]]` embeds an image;
  `![[Note]]` makes a card that opens a note. `#tag` marks a tag. Following a
  link to a missing note creates its chapter.
- **Graph** (<kbd>Ctrl+3</kbd>) shows notes as linked nodes for the open note,
  its workbook or all notes, with Filters, Groups, Display and Forces.
- **⇄ Causality** in the graph draws key words and what causes what. Write each
  chain on its own line: `stress -> insomnia` (more leads to more),
  `stress -| sleep` (more leads to less); `~>` and `~|` are delayed effects;
  `-[buy]>` puts text on the arrow. Closed chains are loops: **R** amplifies,
  **B** balances. Hover a loop to light it up; click to pin it.

#### Tasks, people and importance

- Task states: to do (`- [ ]`), in work (`- [ ] ~inwork`), on hold
  (`- [ ] ~onhold`), blocked (`- [ ] ~blocked`), done (`- [x]`). Set one from
  the toolbar, or with <kbd>Ctrl+Shift+7</kbd> to do, <kbd>Ctrl+Shift+8</kbd> in
  work, <kbd>Ctrl+Shift+9</kbd> done — a plain line becomes a task. The preview
  checkbox toggles done / to do.
- **☰ Navigation** (<kbd>Ctrl+1</kbd>) lists headings and tasks with a count per
  state; click a state to hide it, or a task's icon to move it to the next
  state. <kbd>Ctrl+Shift+.</kbd> / <kbd>Ctrl+Shift+,</kbd> jump to the next /
  previous heading or task.
- Importance: `!nice` 🌱, `!important` ⭐, `!vital` 🔥, from the toolbar or
  <kbd>Ctrl+Alt+1/2/3</kbd> (<kbd>Ctrl+Alt+0</kbd> clears). Clicking a marker
  finds the others with the same importance.
- Responsible person: `>>Name` anywhere, or `Name>> text` at the start of a line.
- **▦ Kanban** opens the tasks as a board (see [Kanban](#kanban-kanbanhtml));
  `start@YYYY-MM-DD` and `end@YYYY-MM-DD` give start and due dates.
- **▤ Gantt** lays the chapter's tasks across days, unsaved edits included.
  Give a task an ID such as `#1` and refer to it from dependent tasks with
  `$1`; arrows show dependencies. `people@3`, `>>Name` and `resources@(laptop,
  projector)` appear under the task's bar; hovering a task shows them with its
  duration in days. Undated tasks appear today; click a title to jump to its
  line. **See an example** shows a sample text and its chart.

#### Dates, places, time and timelines

- `@2026-09-03`, `@2026-09-03 14:00`, `@2026-09-03 14:00-15:30` or a day range
  with `..` are calendar markers. **📅 Push dates** (<kbd>Ctrl+Alt+D</kbd>)
  sends the open chapter's markers to Calendar; **📆 Calendar** opens it.
- A time range such as `9:21 - 9:34` shows its length ("⏱ 13 min"), and each
  section ends with a **Total time** line.
- `>=` and `<=` show as ≥ and ≤ in the preview.
- Places: `^@Peleș Castle`, `^@12 Lipscani Street, Bucharest` or
  `^@44.4268, 26.1025`. Text after `|` is a note; a `#tag` ends the address.
  While you type a place, a popup offers matches (<kbd>Enter</kbd> or 🔎); **OK**
  writes the chosen coordinates after the name. **🗺 Map**
  (<kbd>Ctrl+Alt+M</kbd>) opens Hartă with the chapter's places; clicking a
  place in the preview opens the map right at it.
- Timeline entries: `#1969 - !First man on the Moon`, one per line. Dates can
  be `#1969`, `#2026-09`, `#2026-09-21` or `#21.09.2026`; after `!` write text,
  an image or a link. **⏳ Timeline** inserts three example lines.

#### Equations

- Equations are written in LaTeX and drawn by the browser itself (MathML): no
  library and no network, so they work offline and from `file://`.
  `$E = mc^2$` or `\(…\)` sits in the line; `$$\frac{a}{b}$$` or `\[…\]` alone
  on a line is centred. For several lines write `$$` on a line, the equation
  below, and `$$` again; a ` ```math ` block works too. Equations also work in
  headings, lists and table cells.
- **∑ Equation** wraps the selected text in `$…$`; with nothing selected it
  inserts a `$$` block with an example to write over (one undo step).
- Supported: fractions `\frac{}{}` and `\binom{}{}`, roots `\sqrt{}` and
  `\sqrt[3]{}`, powers `x^2` and indices `a_i`, Greek letters, sums and
  integrals with limits (`\sum_{i=1}^n`, `\int_0^1`), `\lim_{x \to 0}`,
  functions (`\sin`, `\log`, `\operatorname{}`), growing brackets
  `\left( \middle| \right)`, relations, arrows and set signs by name, accents
  (`\hat`, `\vec`, `\bar`, `\overline`, `\underbrace`, `\overbrace`),
  `\overset`, `\underset`, `\text{}`, `\color{red}{}`, `\boxed{}`, `\not`,
  `\pmod`, spaces (`\,` `\;` `\quad`), fonts (`\mathbb`, `\mathcal`,
  `\mathfrak`, `\mathbf`, `\mathsf`, `\mathtt`), matrices (`matrix`,
  `pmatrix`, `bmatrix`, `vmatrix`, `smallmatrix`, `array`), `cases`, and rows
  aligned with `&` and `\\` (`aligned`, `align`, `split`, `gathered`). `3,14`
  stays one number. An unknown command shows in red, as written.
- A `$` followed by a space does not open an equation, so "costs $5 or $10"
  stays text; `\$` is a dollar sign; `` `$x$` `` in code stays code.
- **Export HTML** keeps the equations; it uses the reader's own math font
  (Latin Modern Math, STIX Two Math, Cambria Math …). Not supported: numbering
  (`\tag`), `\newcommand`, chemistry.

#### Calculations in tables

A table cell that starts with `=` is a formula, as in Excel. The preview shows
the result; hovering over the cell shows its address and formula. The file
keeps the formula, **Export HTML** shows the results, and a chart above a
dated table reads the results.

```
| Produs | Cantitate | Preț    | Total       |
|--------|----------:|--------:|------------:|
| Mere   | 3         | 2,5 lei | =B2*C2      |   → 7,5
| Pere   | 2         | 4 lei   | =B3*C3      |   → 8
| Total  | =SUM(B:B) |         | =SUM(D2:D3) |   → 5 and 15,5
```

- **Addresses:** columns are letters (`A` is the first), rows are numbers, and
  the header is row 1, so the first data row is row 2. `$A$1` is the same as
  `A1`. `B2:B5` is a range, `B2:D5` a rectangle; `B:B` (or `B:D`) is
  everything typed under the header, without formulas, so a total row may sum
  its own column and stays right when **⊞+ Row** adds rows. A formula sees only
  its own table.
- **Operators**, in Excel's order: `+ - * / ^ %`, brackets, `&` to join text,
  comparisons `= <> < > <= >=` (also `×` `÷` `≤` `≥` `≠`); `=-2^2` is 4.
  Text goes in quotes (`"mere"`); `TRUE` and `FALSE` are logical values.
  Arguments are separated by `,` or `;`; inside formulas decimals use a point.
- **Functions** (any case): `SUM`, `AVERAGE` (`AVG`), `MIN`, `MAX`, `COUNT`,
  `COUNTA`, `MEDIAN`, `PRODUCT`, `ROUND`, `ROUNDUP`, `ROUNDDOWN`, `INT`, `ABS`,
  `SQRT`, `POWER`, `MOD`, `EXP`, `LN`, `LOG`, `PI`, `IF`, `IFERROR`, `AND`,
  `OR`, `NOT`, `COUNTIF`, `SUMIF`. Conditions for `COUNTIF`/`SUMIF` look like
  `">5"`, `"<>0"`, `"mere"`, a number or a date:
  `=SUMIF(A2:A9, "mere", C2:C9)`.
- **Numbers in cells** may use a comma or a point, a short unit or currency
  (`12,5 lei`, `€ 3`, `3 kg`); `20%` is 0.2. Thousands separators are not read.
  When the table's numbers use a comma, so do the results.
- **Errors** show in red and pass on to the cells that use them; hovering
  explains them: `#DIV/0!` division by zero, `#REF!` the cell is not in the
  table, `#NAME?` unknown function, `#VALUE!` a number is needed,
  `#NUM!` the result is not a number, `#CIRC!` the formula uses itself,
  `#ERR!` the formula cannot be read. `=IFERROR(B2/C2, 0)` replaces an error.
- `\=` at the start of a cell keeps the text as written; `==` and `=>` stay
  text. Not supported: references to other tables or chapters, `VLOOKUP`,
  named ranges. Search and the graph see the formula, not the result.

**Dates and times.** A cell with a date (`2026-12-01`, `01.12.2026`,
`01/12/2026` — day first —, `@2026-12-01 08:30`) or a time (`9:00`, `7:30`,
`51:15`, or a range `9:00 - 12:30`, which counts as 3:30) is a date or a time
in calculations. A day that does not exist (`31.02.2026`) stays text.

```
| Zi         | Intrare      | Ieșire        | Ore           |
|------------|--------------|---------------|---------------|
| 01.12.2026 | 8:30         | 17:15         | =C2-B2        |   → 8:45
| 02.12.2026 | 22:00        | 6:00          | =MOD(C3-B3,1) |   → 8:00
| 03.12.2026 | 9:00 - 12:30 | 13:00 - 17:00 | =B4+C4        |   → 7:30
| Total      |              |               | =SUM(D2:D4)   |   → 24:15
| Plată      |              |               | =HOURS(D5)*25 |   → 606.25
```

- **Differences:** date − date is days (`=B2-A2` → `24`); times, or dates
  with times, give hours:minutes (`8:45`, past a day `32:30`). Date + number is
  that many days later (`=A2+30`); date + time is the date with that time.
- A number beside a date or a time means **days**, as in Excel; add hours with
  `+"2:30"` or `+TIME(2,30,0)`. A time × or ÷ a number is a time (`=D2*2` →
  `17:00`); a time ÷ a time is a number (`="8:00"/"0:30"` → 16).
- `SUM` adds times past 24 hours; `AVERAGE`, `MIN`, `MAX`, `MEDIAN` take times
  or dates; `COUNT` counts them. `HOURS(x)` and `MINUTES(x)` turn a time into
  a plain number for a rate (`=HOURS(D5)*25`) — they are this app's own, not
  Excel's. For a night shift `=MOD(C2-B2, 1)` gives 8:00 from 22:00 to 6:00.
- **Date functions:** `TODAY`, `NOW`, `DATE(year, month, day)`,
  `TIME(h, m, s)`, `YEAR`, `MONTH`, `DAY`, `HOUR`, `MINUTE`, `SECOND`,
  `DAYS(end, start)`, `DATEDIF(start, end, unit)` with `"Y"` years, `"M"`
  months, `"D"` days, `"YM"`, `"MD"`, `"YD"`; `EDATE` (31 January + 1 month is
  28 February), `EOMONTH`, `WEEKDAY` (`WEEKDAY(d, 2)`: Monday = 1),
  `ISOWEEKNUM`, `NETWORKDAYS(start, end, holidays)` and
  `WORKDAY(start, days, holidays)` — Monday to Friday, holidays as a range of
  date cells.
- A date inside a formula goes in quotes: `="2026-12-25"-TODAY()`,
  `=IF(B2>"2026-12-10", "late", "on time")`, `=COUNTIF(A2:A9, ">=2026-12-01")`.
  Results take the shape of the table's first date (`01.12.2026` or
  `2026-12-01`). `TODAY()` changes daily; an exported page keeps the day it was
  exported. Not supported: month names and American month-first dates.

#### Calculator

A ` ```calc ` block is a calculator inside the chapter; **🧮 Calculator** puts
in an example, or wraps the selected lines.

```calc
Painting the **room**
$vat = 19%
$area = 4.5 * 3
= IF($area > 12 AND $vat < 1, "large", "small") =

| Item   | Pieces | Price | Total           |
|--------|-------:|------:|----------------:|
| Paint  | 2      | 80    | =B2*C2*(1+$vat) |
| Primer | 1      | 45    | =B3*C3*(1+$vat) |

$total = SUM(D2:D3)
= ROUND($total / $area, 2) =
```

- `$name = value` defines a variable: a number (`120`, `2,5 lei`, `19%`), a
  date, a time, text in quotes, or a formula. Case makes no difference.
- A line that starts with `=` is a formula; the preview writes the result
  after its last `=` (which may be left out). The file keeps what you typed.
- The operators and functions are the ones of tables, plus `SIN` `COS` `TAN`
  `ASIN` `ACOS` `ATAN` (radians), `RADIANS`, `DEGREES`; comparisons are joined
  with `AND` `OR` `NOT`, or `&&` `||` `!`.
- Lines are worked out from top to bottom. A variable also holds in every
  ` ```calc ` block further down the chapter, where it may be given another
  value; other chapters do not see it. A table's cells may use them, and the formulas below the table
  read its cells (`D2`, `SUM(D2:D3)`); to use a cell in a later block, name it:
  `$total = D2`. Any other line is text.

#### Charts, diagrams and sketches

- A table with dates in its first column and numbers in the others gets a line
  chart above it (up to five lines); cells computed by formulas count too.
  **⊞+ Row** adds a row with the current date and time. Hover or touch the chart for values; <kbd>Tab</kbd> reaches it and
  <kbd>←</kbd> <kbd>→</kbd> <kbd>Home</kbd> <kbd>End</kbd> move between points.
- **◇ Diagram** opens a full-screen editor for a **flowchart** (` ```flow `), a
  **mind map** (` ```mindmap `), a **fishbone** (` ```fishbone `) or a **sequence diagram** (` ```sequence `);
  **Insert into note** writes it as text. **✎ Edit** or a double-click on the
  drawing reopens it; **⤓ SVG** / **⤓ PNG** download it; **Margin** sets the
  frame space.
- The **fishbone (5 whys)** looks for the root cause of a problem: categories
  along a spine, and under each cause the answers to the next "why?", numbered.
  <kbd>Tab</kbd> writes an answer and opens the next why, <kbd>Enter</kbd> adds
  another cause, **◎ Root cause** marks the one you found, and a box dragged
  onto another moves under it.
- The same editor draws **cards** (` ```cards `): coloured boxes with text,
  tables, fields and calculations — see [Cards](#cards) below.
- And trading **candlesticks** (` ```candles `): candles with their parts named
  (high, low, open, close, body, wicks), price levels and an axis — see
  [Candlesticks](#candlesticks) below.
- And **astrology** charts (` ```astro `): the zodiac wheel with houses, planets,
  asteroids and aspects for a date and a place — see [Astrology](#astrology) below.
- **✏ Sketch** opens Mazgaleste; **↩ To Markdown** brings the drawing back
  where the cursor was. Every picture in the preview has a ✎ that opens it in
  Mazgaleste; **↩ To Markdown** puts the drawing in its place.

#### Cards

Coloured boxes laid side by side — a small caption on top, a title, text,
equations, tables, fields you type in and computed results — for explainers,
comparisons and small calculators. The text stays text: 🔍 search and the
browser's find see it, and it can be selected and copied.

- Open **◇ Diagram** → **Cards**: the cards on the left, their text on the
  right, redrawn as you type. **Example…** puts in a ready-made model (cards side
  by side, comparison tables or a calculator); <kbd>Ctrl+Z</kbd> takes it back.
  **Insert into note** writes a ` ```cards ` block into the chapter — it can
  also be typed straight into the editor. **✎ Edit** under the cards reopens
  them; a double-click only selects a word. Beside the text, **A** colours the
  selected text and **A B** (or <kbd>Ctrl+Shift+B</kbd>) applies the chosen
  colour and bold in one go; <kbd>Ctrl+B</kbd> makes it bold — as in the note's
  toolbar.
- **A card** starts with `card [name] [#colour] [solid] [wide] [| caption]`,
  every part optional: a name for calculations, a colour (`#green` `#red`
  `#amber` `#yellow` `#blue` `#violet` `#teal` `#gray` `#navy` `#olive` or any
  `#RRGGBB`), `solid` for a filled card (light or dark text to suit the colour),
  `wide` for the whole row, and after `|` the small caption.
- **Inside a card:** `# Title` (`##`, `###` smaller); lines of text with
  `**bold**`, `*italic*`, links and `$x^2$` equations — each line stays a line,
  a blank line starts a new paragraph; `> text` a note box; `- text` a list;
  `---` a rule; `$$…$$` on a line a centred equation.
- **Tables:** the first row is the header, in the card's colour; the
  `|---|---:|` row is optional (`---:` right, `:---:` centre); `!|` at the start
  of a row highlights it. Number columns align right by themselves; a card
  holding only a table shows it edge to edge.
- **Layout:** as many cards per row as fit, stacked in a narrow preview;
  `%% columns: 3` fixes the number. Text before the first `card` makes a card
  without a caption.

**Calculations**

| Line | What it does |
|---|---|
| `input n = 20 \| Number of shares` | A field you can type in, starting at 20. Typing works every result of the block out again at once; the note does not change. **↺ Reset** puts the card's fields back. A decimal comma or point both work. |
| `let mid = (bid + ask) / 2` | A computed name, not shown. |
| `value cost = n * ask : lei #FB7185 \| Cost \| note` | A computed name shown in a box: label, the result in large type (in that colour), a small note. Boxes on neighbouring lines sit side by side. |
| `tile #blue \| Label \| {=a} ({=b : %}) \| note` | A box with any text in place of the large result. |
| `{=n * ask : lei}` | A result anywhere in the text: titles, captions, labels, notes, lists, cells. |
| `=B2*C2 : lei` in a table cell | A formula over the card's own table (the header is row 1); names work too: `=D2*(1+vat)`. |
| `bids.B2`, `bids.B2:B4`, `bids.B` | The table of the card named `bids`: a cell, a range, or column B under the header (without formulas) — `{=AVERAGE(bids.B) : lei}`. |

- **Formats** come after a space and `:` — `: lei` gives `1.020,00 lei`, `: 1`
  one decimal, `: %` a percentage (`0.0235` → `2,35%`), `: 0 pcs` no decimals;
  with no format the number shows in full. Numbers follow the page language
  (`1.020,00` in Romanian, `1,020.00` in English), negatives with `−`.
- **Formulas** are the tables' ones ([Calculations in tables](#calculations-in-tables)):
  `+ - * / ^ %`, comparisons, `SUM`, `AVERAGE`, `MIN`, `MAX`, `ROUND`, `IF`,
  `IFERROR`, dates and times. Names use letters without diacritics, digits and
  `_`, in any case.
- Hovering over a result shows its formula. Errors are red with the reason on
  hover: `#NAME?` unknown name, `#CIRC!` uses itself, `#DIV/0!`, `#REF!` a cell
  or table that does not exist, `#ERR!` the formula cannot be read.
- **Export HTML** keeps the cards with the values in the text; the fields
  cannot be changed there. Not supported: moving cards with the mouse, cards
  inside cards, `{=…}` inside an equation, SVG/PNG download.

**Example 1 — three cards side by side:**

````
```cards
card bid #green | Buyers / Demand
# BID
The highest price a buyer pays **now**.
If you press **Sell at market**, you sell at the Bid.

card ask #red | Sellers / Supply
# ASK
The lowest price a seller asks **now**.

card spread #amber | The difference (Ask − Bid)
# SPREAD
The basic rule: **Ask > Bid**, always.
```
````

**Example 2 — two comparison tables and a calculation across them:**

````
```cards
card bids #059669
| Buyers (BID) | Price |
|---|---:|
!| 3 shares (best Bid) | 9.90 lei |
| 10 shares | 9.80 lei |
| 25 shares | 9.50 lei |

card asks #E11D48
| Sellers (ASK) | Price |
|---|---:|
!| 4 shares (cheapest Ask) | 10.00 lei |
| 12 shares | 10.10 lei |
| 30 shares | 10.50 lei |

card #amber wide | Worked out from both tables
Spread: **{=asks.B2 - bids.B2 : lei}**
Average Bid: {=AVERAGE(bids.B) : lei} · average Ask: {=AVERAGE(asks.B) : lei}
```
````

**Example 3 — a calculator.** Type in the fields and the results change at
once; as written it shows (in Romanian) spread 1,20 lei (2,35%), buy
1.020,00 lei, sell 996,00 lei, lost −24,00 lei:

````
```cards
card sim #navy solid wide | Interactive simulator
# Worked example: the fictional share ABC
---
input bid = 49.80 | BID price (lei)
input ask = 51.00 | ASK price (lei)
input n = 20 | Number of shares
let mid = (bid + ask) / 2
value spread = ask - bid : lei #FACC15 | Spread | {=spread / ask : %} of the Ask
value buy = n * ask : lei #FB7185 | Buy at the Ask | {=n} × {=ask : lei}
value sell = n * bid : lei #34D399 | Sell at the Bid | Lost: {=sell - buy : lei}
> **Limit order** in the middle (**{=mid : lei}**): you pay **{=n * mid : lei}**,
> saving {=buy - n * mid : lei}.
$$\text{saving} = n \cdot \left(ask - \frac{bid + ask}{2}\right)$$
```
````

**Example 4 — formulas in a table, with a name and a total used in the text**
(7,50 and 8,00 lei, total 15,50 lei, with VAT 18,45 lei):

````
```cards
card cart #blue | Shopping cart
let vat = 19%
| Item | Quantity | Price | Total |
|---|---:|---:|---:|
| Apples | 3 | 2.50 | =B2*C2 : lei |
| Pears | 2 | 4 | =B3*C3 : lei |
| Total | | | =SUM(D2:D3) : lei |
With VAT: **{=cart.D4 * (1 + vat) : lei}**
```
````

#### Candlesticks

Trading candles with their parts named and arrows pointing at them — for
lessons ("Candlestick Components") or a short price chart.

- Open **◇ Diagram** → **Candlesticks**: the drawing on the left, the text on
  the right. **Example…** puts in the parts of a candle, a price chart or
  candle shapes.
- One candle per line: `name | values | parts`. Values are `O H L C` (four
  numbers) or a shape: `bull`, `bear`, `doji`, `hammer`, `star`. Parts,
  separated by commas: `high`, `low`, `open`, `close`, `body`, `upper`,
  `lower`, or `all`, `wicks`, `prices`. Romanian words work too.
- `close=Closing Price {v}` gives a part its own text (`{v}` = the value,
  `\n` = a new line); `values` adds the prices; `left` / `right` picks the
  side of the names.
- `title …`, `level 108 | Resistance` (a dashed line), `axis` (a price axis;
  the names move under the candles), `colors #16A34A #DC2626`.
- ⤓ SVG / ⤓ PNG, **Margin** and **Export HTML** work as for the other
  diagrams.

````
```candles
title Candlestick Components
Bullish Candlestick | bull | all
Bearish Candlestick | 80 100 0 35 | high, low, close=Close {v}, body
```
````

#### Astrology

The zodiac wheel with signs, houses, planets, asteroids (Chiron, Ceres, Pallas,
Juno, Vesta), Lilith, Priapus, the lunar nodes and the aspects between them,
computed offline for any moment from 1800 to 2100, and the Sun and planets back
to 8000 BC (the Moon to 700 BC), without houses.

- Open **◇ Diagram** → **Astrology**; choose the date, the time and the place
  (a city from the list, or `latitude, longitude` and a time zone), and
  **Placidus** or **Whole signs**, the **Tropical** or the **Sidereal (Lahiri)**
  zodiac. **☆** remembers a place you wrote, with its
  time zone, in this browser; **★** forgets it.
- Buttons show or hide the asteroids, Lilith, Priapus, the nodes, the aspects to
  the Ascendant and midheaven (**ASC / MC**), the table and each aspect: conjunction, opposition, trine, square, sextile, inconjunct.
- **Synastry**, **Transits** or **Progressions** instead of **One chart** adds a
  second chart in a ring round the first: another person's, the sky of a day, or
  the first chart progressed to a date (a day for each year). A third chart can
  go round both. The aspects are then the ones between charts; **1–2**, **1–3**
  and **2–3** choose which.
- **🔍 Find dates** lists when an aspect took place between 1800 and 2100:
  Jupiter conjunct Saturn, in any sign or in Aquarius at 0°. **+ Aspect** adds
  more, all at the same time. Click a date to see its sky. Earlier years work too,
  back to 8000 BC: `-7` is 7 BC. **Timeline** puts all the dates found on a line, at scale, above the chart.
- With no date the wheel is empty; `sun Leo 12:30` places a body by hand.

````
```astro
date 1990-05-12 14:30
zone Europe/Bucharest
place 44.4268, 26.1025 | București
houses placidus
outer progressions
outer date 2026-12-22
third transits
third date 2026-12-22 12:00
```
````

#### Other Markdown tools

- **Garden** (🌱, <kbd>Ctrl+5</kbd>) reads dated notes such as `@22.07.2026`
  and makes activity, harvest and mowing tables. It knows place codes (`sm`,
  `s1`, `s2`, `gg`, `gp`, `gn`, "solar mare") and plant synonyms, and keeps
  unknown names as written. Filter by date, place, plant or activity; group by
  day, month, place or plant. **Up to** starts at today. ⇩ CSV exports what is
  shown; clicking a row jumps to its line.
- **Photos** (📸, <kbd>Ctrl+6</kbd>) reads a folder and its subfolders for photo
  and film dates and GPS: metadata (EXIF / `moov`), then a date in the file
  name, then the file date. The name is what is left of the file name after
  dates and times. GPS becomes a `^@` marker. Output as a list (`@date`), a
  timeline or a table; each row's tick decides what is written.
- **Find** (🔍, <kbd>Ctrl+4</kbd> or <kbd>Ctrl+Shift+F</kbd>) searches the
  chapter, workbook or all notes, with match case, whole words, regular
  expressions, ignore diacritics (on by default), line-kind and tag filters.
- **Quick idea** (💡, <kbd>Ctrl+Alt+I</kbd>) files `Chapter name: idea` in that
  chapter, or in today's chapter of the `Idei` workbook.
  <kbd>Ctrl+Enter</kbd> files it, <kbd>Esc</kbd> closes.
- **Import DOCX** converts Word files to Markdown. **Export HTML** writes a
  self-contained page with copy buttons on code blocks.
- **🎙** dictates at the caret with the Caiet vocal settings (and its
  [API key](#voice-dictation-needs-an-api-key)). The spoken language is detected
  and never translated.

#### Markdown shortcuts

| Shortcut | Action |
|---|---|
| <kbd>Ctrl+S</kbd> / <kbd>Ctrl+Shift+S</kbd> | Save to workbook / export file |
| <kbd>Ctrl+Alt+S</kbd> | Sync now (saves all modified chapters) |
| <kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Shift+Z</kbd> / <kbd>Ctrl+Y</kbd> | Undo / redo |
| <kbd>Ctrl+B</kbd> / <kbd>Ctrl+I</kbd> | Bold / italic |
| <kbd>Ctrl+Shift+B</kbd> | Text-palette colour + bold |
| <kbd>Ctrl+K</kbd> / <kbd>Ctrl+Shift+K</kbd> | Insert link / code block |
| <kbd>Ctrl+Shift+1…6</kbd> | Headings H1–H6 |
| <kbd>Ctrl+Shift+7</kbd> / <kbd>8</kbd> / <kbd>9</kbd> | Task to do / in work / done |
| <kbd>Ctrl+Shift+.</kbd> / <kbd>Ctrl+Shift+,</kbd> | Next / previous heading or task |
| <kbd>Ctrl+Enter</kbd> / <kbd>Ctrl+Shift+Enter</kbd> | Blank line after / before |
| <kbd>Alt+↑</kbd> / <kbd>Alt+↓</kbd> | Move line |
| <kbd>Ctrl+Alt+↑</kbd> / <kbd>Ctrl+Alt+↓</kbd> | Add a cursor on the line above / below; <kbd>Esc</kbd> or a click returns to one cursor |
| <kbd>Alt+Click</kbd> | Add a cursor where you click (or remove an extra one) |
| <kbd>Ctrl+L</kbd> | Select line; press again for paragraph |
| <kbd>Ctrl+Shift+/</kbd> | Select and copy the block up to the next heading or task |
| <kbd>Ctrl+\\</kbd> | Source only → preview only → both |
| <kbd>Ctrl+1</kbd> / <kbd>Ctrl+2</kbd> | Navigation / workbooks |
| <kbd>Ctrl+3</kbd> / <kbd>Ctrl+4</kbd> | Graph / search |
| <kbd>Ctrl+Shift+F</kbd> | Search |
| <kbd>Ctrl+5</kbd> / <kbd>Ctrl+6</kbd> | Garden / photos |
| <kbd>Ctrl+Shift+L</kbd> | Insert `[[note]]` link |
| <kbd>Ctrl+Alt+I</kbd> / <kbd>Ctrl+Alt+D</kbd> / <kbd>Ctrl+Alt+M</kbd> | Quick idea / push dates / map |
| <kbd>Ctrl+Alt+P</kbd> | Present the chapter as slides, full screen; a line with only `---` starts a new slide, <kbd>S</kbd> switches to one page to scroll |
| <kbd>Ctrl+Alt+1/2/3</kbd> / <kbd>Ctrl+Alt+0</kbd> | Set / clear importance |
| <kbd>F2</kbd> | Rename selected workbook or chapter |
| <kbd>Esc</kbd> | Close the open window |

**In the diagram editor**

| Shortcut | Action |
|---|---|
| <kbd>V</kbd>, <kbd>A</kbd>, <kbd>R</kbd>, <kbd>D</kbd>, <kbd>E</kbd>, <kbd>T</kbd> | Flowchart: select, connector, rectangle, decision, ellipse, text |
| <kbd>F2</kbd> / <kbd>Enter</kbd> / double-click | Flowchart: edit the label |
| Arrow keys (<kbd>Shift</kbd>: 1 px) | Flowchart: nudge the selected shape |
| <kbd>Tab</kbd> / <kbd>Enter</kbd> / <kbd>F2</kbd> | Mind map: child / sibling / rename; fishbone: next why / another cause / rename |
| Arrow keys | Mind map, fishbone: move the selection |
| <kbd>Del</kbd> | Delete the selection (in a mind map, the branch) |
| <kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Shift+Z</kbd> | Undo / redo in the diagram |
| <kbd>Esc</kbd> | Cancel |

### Caiet vocal (`voice.html`)

- **Caiet vocal** turns speech into text in the browser or through an external
  transcription engine. Press the large record button to start and again to
  stop; the clock shows how long you have spoken. The spoken language
  (Romanian, English or Auto) is separate from the interface language.
- In **Settings**, choose **Server (accurate)** to send the audio to Groq,
  OpenAI or your own server — this needs an API key, kept on this device (see
  [Voice dictation needs an API key](#voice-dictation-needs-an-api-key)) — or
  **Browser (no key)** for live dictation when the browser supports it.
- To keep the recording, tick **Also save the sound of the recording** *before*
  recording; the audio is saved with the text under the same name. Also tick
  **Also as a high-quality WAV** for a raw 24-bit `.wav`, with no echo
  cancellation, noise suppression or compression — the file to edit.
- Afterwards, copy, share, download or clear the text. **Transcribe an audio
  file** transcribes an existing recording.
- **🎵 Melody from the recording**: tick **Also keep the sound for the melody**
  before recording, then press **Make the melody**. The page follows the pitch
  of your voice, cuts it into notes, finds the beat and plays it on the chosen
  instrument with drums, bass and chords. **Scale** snaps notes to a scale (**No
  snapping** keeps them as sung); **Snap to the beat** uses quarters, eighths or
  sixteenths; **Tempo** is detected but editable. **Save WAV** or **Save MIDI**.
  **From a file** uses the first three minutes of an audio file. Every sound is
  synthesised in the page, so the melody is yours to use.
- Files go into the `transcript` folder (📁: a computer folder, the phone's
  share sheet or a download).

| Shortcut | Action |
|---|---|
| <kbd>Esc</kbd> | Close Settings or the folder picker |

### Rețete (`recipes.html`)

- **Getting the text in:** **Choose file** takes a PDF (scanned too), photos, a
  text file or a `.md` written here or by the Markdown page; **Camera** uses the
  phone camera; **Paste text** takes copied text; <kbd>Ctrl+V</kbd> pastes a
  picture. **Import .md** brings back days, meals, ingredients and steps. An
  `.html` page exported here can be dropped back in, with flags, groups and the
  chosen USDA foods. **Enter manually** takes an ingredient list with
  quantities, then `Method:` and the steps.
- Photos and scanned PDFs are read with Tesseract OCR, on the page; nothing
  leaves the device. The engine address is editable for an offline copy.
- **Review cards:** correct the parsed days, meals, ingredients (quantity, unit,
  food) and steps. Each ingredient shows its matched USDA FoodData Central food
  and nutrition; its caret opens 38 more values (fibre, vitamins, minerals…).
  Matches are remembered in the ingredient book.
- **Foods:** see, add, change and delete the foods every number is worked out
  from — values per 100 g, portion weights, the names recipes use, the other
  38 values. Kept in IndexedDB and in one `alimente.json` (overwritten, never
  copied) in the 📁 folder's `retete`, on the NAS and in the Markdown page's
  Drive folder when connected; between devices the newest change wins.
- **Recipe library:** **+ from the library** builds a day one meal at a time.
  **Add from a file** fills the library from an `.html` or `.md` written here;
  **⊕** beside a meal adds it. Pick the flag (breakfast, brunch, lunch, dinner,
  snack, dessert — **As saved** keeps it), the day and the recipe. The recipe is
  copied, so editing it in the day leaves the library entry alone; the day total
  updates as meals are added.
- **Daily targets** for calories, protein, carbohydrate and fat: each day shows
  what it has, what is missing or what is over. An empty field means no target,
  not zero. Targets are written into the `.md` and `.html` exports.
- **Food & exercise diary** (in the Source card): **Open .md** or **Find a
  chapter** among the Markdown chapters. A day starts with `@03/12/2026` (or a
  heading with that date); lines before "Mancare" are exercise (`de la 9:30 -
  11:10`, `Fitbit: 6182 pasi, … 1394 cal`, `Greutate 92 kg`); under "Mancare",
  each time (`11:40`) opens a meal and each food starts at its quantity
  (`100 g feta 1 pumn caju 2 oua`). Foods are matched against USDA, with totals
  per meal and day, and a four-band chart (weight, exercise, calories in/out,
  macros).
- **Search** and the comma-separated **ingredient filter** narrow the plan.
- **Saving:** `.md` (re-import or open in Markdown), `.json` (the ingredient
  book, to move it) or `.html` (a self-contained, searchable page to share or
  print), into `retete/` through 📁.

| Shortcut | Action |
|---|---|
| <kbd>Ctrl+V</kbd> | Paste a picture from the clipboard |
| <kbd>←</kbd> / <kbd>→</kbd> | Move between days on the diary chart |
| <kbd>Esc</kbd> | Close the Help, the recipe picker or the folder sheet |

### Mazgaleste (`editor.html`)

- **Open image** loads a JPG, PNG or SVG. An SVG opens as shapes and text you
  can edit (colour, fill, stroke, font, grouping); what cannot be edited is
  approximated, and a very large SVG (over 3000 elements) opens as a picture.
- **New canvas**: a preset size, a typed width × height (16–8192 px) or
  **∞ Infinite**, whose export crops to the drawing with a 10 px margin.
- From the Markdown page's **✏ Sketch**, **↩ To Markdown** puts the drawing into
  the chapter where the cursor was — with a 📁 folder, as a `schita-….png` file
  beside the chapter and a link to it. From the ✎ on a chapter picture, that
  picture opens here and the drawing replaces it.
- The floating **Tools** panel: Basic (select, text, pencil, highlight), Shapes
  (line, spline, polyline, rectangle, ellipse, rhombus) and Arrows (arrow,
  curved arrow). Drag panels to move them; ⤢ puts them back.
- **Text:** with the Text tool, click an empty spot for new text or a text to
  edit it; with the select tool, double-click a text (or a rectangle's label).
- **Spline and polyline:** click to add points; <kbd>Enter</kbd> or a
  double-click on the last point finishes, <kbd>Escape</kbd> cancels. Drag
  points to reshape; the **Points** row has Corner and Remove.
- **Selection panel** shows and changes the selected shape's own values: colour, fill, stroke width, sketch style (Architect /
  Artist / Cartoonist) and opacity; a selected text's words are
  shown and editable in its **Text** field. The colour button's first click
  shows the palette with `#RRGGBB` / `hsl(…)` codes; the second applies it. Drag
  a corner to resize and the top handle to rotate; <kbd>Shift</kbd>+click selects
  several.
- **Zoom and pan:** the wheel scrolls, <kbd>Ctrl</kbd>+wheel zooms, the − / 100%
  / + buttons zoom too. On touch, pinch to zoom, twist two fingers to rotate
  the page and use one finger to pan; a two-finger double tap (or the zoom %
  button) brings the page back fitted, centred and unrotated.
- **Screenshot** loads a screen capture; **Record** films the screen with audio
  onto the canvas, with pause/resume.
- **Save** exports PNG, JPG or SVG at canvas size, under the opened file's name;
  an SVG saved here reopens exactly as you left it. In the 📁 folder, a drawing
  opened from a file replaces its earlier save; an unnamed one gets a new number. **All sizes** exports a ZIP
  of preset sizes up to the current one. **Drive** saves into a `Mazgaleste`
  folder in Google Drive. Saved files go into `desen/`.
- **❓ Help** opens the illustrated help, with search, in a new tab.

| Shortcut | Action |
|---|---|
| <kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Shift+Z</kbd> / <kbd>Ctrl+Y</kbd> | Undo / redo |
| <kbd>Ctrl+C</kbd> / <kbd>Ctrl+V</kbd> | Copy / paste |
| <kbd>Ctrl+G</kbd> / <kbd>Ctrl+Shift+G</kbd> | Group / ungroup |
| <kbd>Ctrl+=</kbd> / <kbd>Ctrl+-</kbd> / <kbd>Ctrl+0</kbd> | Zoom in / out / reset |
| <kbd>Delete</kbd> | Delete selection or selected curve point |
| Arrow keys (hold <kbd>Shift</kbd> for more) | Pan the view |
| <kbd>V</kbd>, <kbd>T</kbd>, <kbd>R</kbd>, <kbd>O</kbd>, <kbd>D</kbd> | Select, text, rectangle, ellipse, rhombus |
| <kbd>P</kbd>, <kbd>H</kbd>, <kbd>A</kbd>, <kbd>L</kbd> | Pencil, highlight, arrow, line |
| <kbd>S</kbd>, <kbd>C</kbd>, <kbd>G</kbd> | Curved arrow, spline, polyline |
| <kbd>Enter</kbd> / <kbd>Escape</kbd> | Finish / cancel a spline or polyline |

### Calendar (`calendar.html`)

Open it from the Markdown page's **📆 Calendar** button, or **Open** in the
message after **📅 Push dates**.

- Switch among **Month**, **Week**, **Day** and **Agenda**. ‹ / › move to the
  previous or next period; **Today** returns to the current day.
- **+ Event** opens a blank event. On the Week or Day hour grid, drag to select
  an interval (snaps to 15 minutes) or click once for a full hour. Events have a
  title, start/end date and time, all-day, colour, calendar/category, tags,
  place, notes and recurrence.
- The sidebar search and calendar, tag, source and colour filters are built
  from existing events. Events with a new tag stay visible by default.
- Export **.ics** for Google Calendar (Settings → Import & export) or any other
  calendar, or **JSON** for Google Calendar's `events.insert` API. Exports
  include only the events left by the filters. **Import .ics / .json** reads
  files exported here.
- Markdown `@date` markers arrive from **📅 Push dates** (<kbd>Ctrl+Alt+D</kbd>),
  one chapter at a time. Pushing again updates title and date without a
  duplicate and leaves other chapters' events alone. The chapter name in the
  header (←) leads back; **Chapter** / **All** choose whose dates are shown.
- With a [NAS folder](#nas-sync-every-page), events follow it both ways from any
  page open at home; a deleted event disappears on the other devices too, and
  the newest edit wins.

| Shortcut | Action |
|---|---|
| <kbd>←</kbd> / <kbd>→</kbd> | Previous / next period |
| <kbd>T</kbd> | Today |
| <kbd>N</kbd> | New event |
| <kbd>M</kbd> / <kbd>W</kbd> / <kbd>D</kbd> / <kbd>A</kbd> | Month / Week / Day / Agenda |
| <kbd>/</kbd> | Search |

### Kanban (`kanban.html`)

Open it from the Markdown page's **▦** button; the chapter name in the header
(←) leads back. The cards are read from the chapters on this device; the page
keeps no tasks of its own.

- **Show tasks from** picks the current chapter, one workbook or all workbooks.
- Search text, workbook or chapter; filter by responsible person, priority, date
  (overdue, today, next 7 days, no date) and state. **Clear filters** resets
  them; **↻ Refresh** rereads the workbooks (also done when you come back).
- Drag a card to another column, or pick its state from its list: the change is
  written into the chapter's line. **Open** goes to that line in Markdown. If the
  line changed meanwhile, nothing is written and the board refreshes.
- Writing tasks: states `- [ ]`, `- [ ] ~inwork`, `- [ ] ~onhold`,
  `- [ ] ~blocked`, `- [x]`; responsible `Ana >> text` or `>>Ana`; priority
  `!nice`, `!important`, `!vital`; dates `start@YYYY-MM-DD`, `end@YYYY-MM-DD`
  (due) or a plain `@YYYY-MM-DD`.
- With a [NAS folder](#nas-sync-every-page), a moved card reaches the NAS the
  next time the Markdown page is open at home.

| Shortcut | Action |
|---|---|
| <kbd>Esc</kbd> | Close the Help or folder sheet |

### Hartă (`map.html`)

- Hartă maps the `^@` markers of a Markdown chapter. The Markdown page's **🗺**
  button sends the open chapter. Examples:

  ```text
  ^@Peleș Castle
  ^@12 Lipscani Street, Bucharest
  ^@44.4268, 26.1025
  ^@Peleș Castle (45.35998, 25.54264)
  ^@Peleș Castle | second day, morning
  ```

  Coordinates need no online lookup. Text after `|` is a note; a `#tag` ends
  the address and stays with the line.
- Each place joins the layer of the heading above it (`## Day 2`). Click a layer
  name to hide/show it, ▸ to collapse it, and a place to move the map there. The
  chapter name in the header (←) leads back to the place's line.
- Drag with mouse or finger; the wheel or <kbd>+</kbd>/<kbd>−</kbd> zoom;
  <kbd>F</kbd> or **Fit all** frames all places.
- Under ⚙: the tile address (OpenStreetMap by default; point it at a local
  `./tiles/{z}/{x}/{y}.png` folder for offline use, or leave it empty for just
  the graticule), the elevation data address for **〰 Contour lines** (Terrarium
  tiles), the satellite imagery address for **🛰 Satellite**, and the geocoder
  (Nominatim by default, one request a second, answers remembered; empty means
  only coordinates are shown).
- **Look up addresses again** repeats the lookup. **Export** saves the located
  places as GeoJSON, into `harta/`.

| Shortcut | Action |
|---|---|
| <kbd>+</kbd> / <kbd>−</kbd> | Zoom in / out |
| <kbd>F</kbd> | Frame all places |
| <kbd>Esc</kbd> | Close Settings, Help or a popup |
