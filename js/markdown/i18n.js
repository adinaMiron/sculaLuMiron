/* ============================================================
   i18n — pattern copied from voice.html, see docs/I18N.md.
   Not wrapped in an IIFE (unlike voice.html/editor.html): this
   file's markup calls its functions via inline onclick=, which
   requires them to stay global.
   ============================================================ */
const I18N = {
  ro:{
    newFileBtn:"Nou", openFileBtn:"Deschide .md", importDocxBtn:"Importă DOCX",
    exportHtmlBtn:"Exportă HTML",
    headingDefault:"— Titlu —", headingH1:"H1 — Titlu", headingH2:"H2 — Secțiune", headingH3:"H3 — Subsecțiune",
    undoBtn:"↶ Anulează", undoTip:"Anulează ultima modificare (Ctrl+Z)",
    redoBtn:"↷ Refă", redoTip:"Refă modificarea anulată (Ctrl+Shift+Z sau Ctrl+Y)",
    boldTip:"Aldin", italicTip:"Cursiv",
    listTip:"Listă neordonată", listBtn:"≡ Listă", orderedListTip:"Listă ordonată", orderedListBtn:"№ Ordonată",
    todoListTip:"Listă de sarcini", todoListBtn:"☐ De făcut", toggleTodoTip:"Marchează/demarchează ca terminat", toggleTodoBtn:"☑ Comută",
    taskStatusTip:"Alege starea sarcinii de la cursor sau a sarcinilor selectate (Ctrl+Shift+7 de făcut · 8 în lucru · 9 terminată)",
    taskStatusDefault:"— Stare sarcină —", taskStatusTodo:"☐ De făcut", taskStatusInwork:"◐ În lucru",
    taskStatusOnhold:"Ⅱ În așteptare", taskStatusBlocked:"⛔ Blocată", taskStatusDone:"☑ Terminată",
    taskStatusTodoTip:"De făcut — Ctrl+Shift+7", taskStatusInworkTip:"În lucru — Ctrl+Shift+8", taskStatusDoneTip:"Terminată — Ctrl+Shift+9",
    filterTaskStatusDefault:"— Toate stările —", filterTaskStatusTip:"Arată doar capitolele cu sarcini în starea aleasă",
    filterAllTodoBtn:"▣ Doar sarcini", filterAllTodoTip:"Arată doar capitolele cu o bifă neterminată („- [ ]”), din toate caietele, și în capitolul deschis doar liniile nebifate",
    // Importance markers. The *syntax* stays English (!nice / !important /
    // !vital) so a file reads the same in both languages — only the label
    // on the pill and in the select is translated.
    impTip:"Arată doar sarcinile cu importanța aleasă din toate caietele",
    impInsertTip:"Inserează un marcaj de importanță la cursor",
    tableRowBtn:"⊞+ Rând", tableRowModeTip:"Unde se adaugă rândul nou", tableRowCursor:"+ rând după cursor", tableRowHeading:"+ rând după antet", tableRowEnd:"+ rând la finalul tabelului", tableRowTip:"Adaugă un rând cu data și ora de acum sub rândul de la cursor sau, cu cursorul în afara tabelului, după ultimul rând",
    tableRowNone:"Nu există niciun tabel în capitol",
    impInsertDefault:"— Marcaje de importanță —",
    impInsertNice:"🌱 !nice", impInsertImportant:"⭐ !important", impInsertVital:"🔥 !vital",
    responsibleAll:"— Toți responsabilii —", responsibleTip:"Arată doar capitolele și rândurile atribuite responsabilului ales",
    impDefault:"— Toate importanțele —",
    impNiceOpt:"🌱 Bine de avut", impImportantOpt:"⭐ Important", impVitalOpt:"🔥 Vital",
    impNice:"Bine de avut", impImportant:"Important", impVital:"Vital",
    impFindTip:"Caută tot ce e marcat așa",
    lblSize:"Dimensiune", sizeDefault:"— Dimensiune font —",
    textSizeDefault:"Aa — Mărimea textului —", textSizeTip:"Mărimea textului în editor și în previzualizare (doar în acest browser)",
    linkTip:"Inserează hyperlink (Ctrl+K)", linkBtn:"🔗 Link", imageBtn:"⬛ Imagine",
    colorBoldTip:"Culoare text + bold (Ctrl+Shift+B)", textColorTip:"Culoarea textului selectat",
    copyColorTip:"Copiază codul culorii", colorCopied:c => `Copiat: ${c}`, colorCopyFailed:c => `Nu s-a putut copia ${c}.`,
    highlightColorTip:"Evidențiază textul selectat",
    tableTip:"Inserează tabel", tableBtn:"⊞ Tabel",
    codeTip:"Inserează bloc de cod (Ctrl+Shift+K)", codeBtn:"⟨/⟩ Cod",
    mathTip:"Inserează o ecuație: $…$ în rând, $$…$$ pe un rând separat", mathBtn:"∑ Ecuație",
    calcErrDiv:"împărțire la zero", calcErrRef:"celula nu există în tabel", calcErrName:"funcție sau nume necunoscut", calcErrValue:"aici trebuie un număr", calcErrNum:"rezultatul nu este un număr", calcErrCirc:"formula se folosește pe ea însăși", calcErrSyntax:"formula nu poate fi citită",
    timelineTip:"Inserează o cronologie (#dată - !ce s-a întâmplat)", timelineBtn:"⏳ Cronologie",
    chartAria:"Grafic", chartLast:"ultima", chartMin:"min", chartMax:"max",
    dgKindSequence:"Secvență", dgColorAuto:"↺ Culoarea ramurii", dgAutoLayout:"↺ Aranjare automată",
    dgKindCards:"Carduri", cdTpl:"Exemplu…", cdTplTip:"Înlocuiește textul cu un exemplu (se poate anula)",
    cdTplCardsName:"Carduri alăturate", cdTplTableName:"Tabele comparative", cdTplCalcName:"Calculator",
    cdReset:"↺ Resetează", cdResetTip:"Pune câmpurile înapoi la valorile scrise în bloc",
    cdEditTip:"Deschide cardurile în editor",
    dgKindCandles:"Lumânări", ckHigh:"Maxim", ckLow:"Minim", ckOpen:"Preț de deschidere", ckClose:"Preț de închidere", ckBody:"Corp",
    ckUpper:"Fitil superior /\numbră", ckLower:"Fitil inferior /\numbră",
    ckAdd:"+ Lumânare", ckAddLevel:"+ Nivel", ckAxis:"Axă", ckTitle:"Titlu", ckName:"Nume",
    ckUpTip:"Culoarea lumânărilor în creștere", ckDownTip:"Culoarea lumânărilor în scădere",
    ckChipsTip:"Arată sau ascunde părțile — pe lumânarea aleasă, sau pe toate",
    ckChipHigh:"Maxim", ckChipLow:"Minim", ckChipOpen:"Deschidere", ckChipClose:"Închidere", ckChipBody:"Corp",
    ckChipUpper:"Fitil sus", ckChipLower:"Fitil jos", ckChipValues:"Valori",
    ckColorTip:"Culoarea acestei lumânări", ckColorAutoTip:"Culoarea după creștere / scădere",
    ckSideAuto:"Nume: automat", ckSideLeft:"Nume: stânga", ckSideRight:"Nume: dreapta",
    ckText:"Text (gol = implicit)", ckPosReset:"↺ Poziție", ckPosResetTip:"Pune numele înapoi la locul lui",
    ckLevelPrice:"Preț", ckLevelLabel:"Etichetă", ckLevelColor:"Culoarea nivelului",
    ckTplAnatomyName:"Părțile unei lumânări", ckTplSeriesName:"Grafic de preț", ckTplShapesName:"Forme de lumânări",
    ckTplAnatomy:["title Componentele unei lumânări", "Lumânare de creștere | creștere | toate", "Lumânare de scădere | scădere | toate"].join("\n"),
    ckTplSeries:["title Acțiunea ABC — o săptămână", "axis", "level 108 | Rezistență", "level 96 #3B82F6 | Suport",
      "Lu | 100 104 98 103", "Ma | 103 106 101 102", "Mi | 102 103 96 97", "Jo | 97 101 95 100 | close=Închidere {v}, dreapta", "Vi | 100 107 99 106"].join("\n"),
    ckTplShapes:["title Forme de lumânări", "Doji | doji | maxim, minim", "Ciocan | ciocan | jos=Fitil inferior\\nlung",
      "Stea căzătoare | stea | sus=Fitil superior\\nlung", "Creștere | creștere", "Scădere | scădere"].join("\n"),
    cdTplCards:["card bid #green | Cumpărători / Cerere", "# BID", "Cel mai mare preț pe care un cumpărător din piață este dispus să îl plătească **acum**. Dacă apeși **Vinde la piață**, vinzi la Bid.", "",
      "card ask #red | Vânzători / Ofertă", "# ASK", "Cel mai mic preț pe care un vânzător din piață îl cere **acum**. Dacă apeși **Cumpără la piață**, cumperi la Ask.", "",
      "card spread #amber | Diferența (Ask − Bid)", "# SPREAD", "Regula de bază: **Ask > Bid** mereu. Diferența dintre ele este „costul invizibil” de a traversa imediat piața."].join("\n"),
    cdTplTable:["card bids #059669", "| Cumpărători (BID — Cerere) | Preț descrescător |", "|---|---:|", "!| 3 acțiuni (cel mai bun Bid) | 9,90 lei |", "| 10 acțiuni | 9,80 lei |", "| 25 acțiuni | 9,50 lei |", "",
      "card asks #E11D48", "| Vânzători (ASK — Ofertă) | Preț crescător |", "|---|---:|", "!| 4 acțiuni (cel mai ieftin Ask) | 10,00 lei |", "| 12 acțiuni | 10,10 lei |", "| 30 acțiuni | 10,50 lei |", "",
      "card #amber wide | Calculat din cele două tabele", "Spread: **{=asks.B2 - bids.B2 : lei}** · Bid mediu: {=AVERAGE(bids.B) : lei} · Ask mediu: {=AVERAGE(asks.B) : lei}"].join("\n"),
    cdTplCalc:["card sim #navy solid wide | Simulator interactiv", "# Exemplu numeric: Acțiunea fictivă ABC", "---",
      "input bid = 49.80 | Preț BID (lei)", "input ask = 51.00 | Preț ASK (lei)", "input n = 20 | Număr acțiuni", "let mid = (bid + ask) / 2",
      "value spread = ask - bid : lei #FACC15 | Spread calculat | Ask − Bid pe acțiune ({=spread / ask : %})",
      "value buy = n * ask : lei #FB7185 | Cumpărare imediată (la Ask) | {=n} acțiuni × {=ask : lei}",
      "value sell = n * bid : lei #34D399 | Vânzare imediată (la Bid) | Pierdere din spread: {=sell - buy : lei}",
      "> **Cum schimbi rezultatul cu un Ordin Limită:** Dacă pui un ordin limită de cumpărare la mijlocul spread-ului (**{=mid : lei}**), plătești **{=n * mid : lei}** (economisești {=buy - n * mid : lei} față de Ask), dacă un vânzător acceptă prețul tău.",
      "$$\\text{economie} = n \\cdot \\left(ask - \\frac{bid + ask}{2}\\right)$$"].join("\n"),
    dgDlSvg:"⤓ SVG", dgDlPng:"⤓ PNG", dgDlSvgTip:"Descarcă diagrama ca SVG", dgDlPngTip:"Descarcă diagrama ca PNG",
    dgDlFailed:"Nu am putut descărca diagrama",
    dgSeqSend:"trimite factura", dgSeqReply:"confirmă primirea", dgSeqCheck:"verifică plata", dgSeqNote:"în 3 zile",
    dgSeqAddPart:"+ Participant", dgSeqAddMsg:"+ Mesaj", dgSeqAddNote:"+ Notă", dgSeqNewPart:n=>`Participant ${n}`, dgSeqNewMsg:"mesaj nou", dgSeqNewNote:"notă",
    dgSeqFrom:"De la", dgSeqTo:"Către", dgSeqOn:"La", dgSeqOpTip:"Tipul săgeții", dgSeqFlipTip:"Inversează sensul", dgSeqUpTip:"Mută mai sus (↑)", dgSeqDownTip:"Mută mai jos (↓)",
    sketchBtn:"✏ Schiță", sketchTip:"Desenează în Mazgaleste; desenul revine aici, la cursor", skNoStorage:"Browserul nu permite păstrarea locului cursorului. Schița nu poate fi pornită.",
    skAlt:"Schiță", skDrawOnTip:"Desenează pe această imagine în Mazgaleste",
    skImgTooBig:"Imaginea e prea mare ca să fie dusă în Mazgaleste.",
    skImgBlocked:"Imaginea nu poate fi citită aici (fișier local sau alt site) — lipește-o în capitol și încearcă din nou.",
    skImgMoved:"Imaginea se mutase — desenul a fost inserat la cursor.",
    diagramBtn:"◇ Diagramă", diagramTip:"Desenează o schemă logică, o hartă mentală, o secvență, carduri sau lumânări bursiere",
    dgXfX:"X", dgXfY:"Y", dgXfW:"L", dgXfH:"Î", dgXfXTip:"Poziție orizontală", dgXfYTip:"Poziție verticală",
    dgXfWTip:"Lățime", dgXfHTip:"Înălțime", dgScaleDownTip:"Micșorează forma", dgScaleUpTip:"Mărește forma",
    dgTitleNew:"Diagramă nouă", dgTitleEdit:"Editează diagrama", dgKindFlow:"Schemă logică", dgKindMindmap:"Hartă mentală",
    dgToolSelect:"Selectează (V)", dgToolConnect:"Conector (A)", dgToolRect:"Dreptunghi (R)", dgToolRound:"Colțuri rotunjite",
    dgToolPill:"Început / sfârșit", dgToolEllipse:"Elipsă (E)", dgToolDiamond:"Decizie (D)", dgToolPara:"Intrare / ieșire", dgToolText:"Text liber (T)",
    dgAddChild:"+ Copil (Tab)", dgAddSibling:"+ Frate (Enter)", dgRename:"Redenumește (F2)", dgDelete:"Șterge (Del)",
    dgUndoTip:"Anulează (Ctrl+Z)", dgRedoTip:"Refă (Ctrl+Shift+Z)", dgZoomInTip:"Mărește", dgZoomOutTip:"Micșorează", dgFit:"⤢ Încadrează",
    dgMargin:"Margine", dgMarginTip:"Spațiul dintre desen și chenarul din previzualizare, în px (gol: implicit)",
    dgSourceBtn:"Text sursă", dgEdgeArrow:"→ Săgeată", dgEdgeDashed:"⇢ Punctată", dgEdgeLine:"— Linie", dgEdgeBoth:"↔ Dublă",
    dgColorTip:"Culoare", dgCancel:"Renunță", dgInsert:"Inserează în notă", dgUpdate:"Actualizează nota",
    dgDiscardAsk:"Renunți la modificările din diagramă?", dgEdit:"✎ Editează", dgEditTip:"Deschide diagrama în editor (sau dublu-clic)",
    dgEmpty:"Diagramă goală", dgIgnored:n=>`${n} rânduri neînțelese — păstrate, dar nedesenate`, dgNewShape:"Text", dgNewNode:"Idee nouă",
    dgSeedStart:"Început", dgSeedStep:"Pas", dgSeedAsk:"Întrebare?", dgSeedFix:"Corectează", dgSeedEnd:"Sfârșit", dgSeedYes:"da", dgSeedNo:"nu",
    dgSeedRoot:"Idee centrală", dgSeedBranch:n=>`Ramura ${n}`,
    dgMovedInserted:"Blocul original se mutase — diagrama a fost inserată la cursor.",
    timelineSeedText:"ce s-a întâmplat", timelineSeedLink:"o legătură", timelineSeedImage:"o poză",
    dictateTip:"Dictare vocală — folosește setările din Caiet vocal", dictateBtn:"🎤 Dictare",
    dictateStopBtn:"⏹ Oprește înregistrarea", dictateStopTip:"Oprește dictarea", dictateStopAria:"Oprește înregistrarea",
    dictateListening:"Ascult…", dictateRecording:s=>`Înregistrez · ${s}`,
    dictateTranscribing:"Transcriu…", dictateTidying:"Corectez…",
    dictateNoSetup:"Configurează dictarea în pagina Caiet vocal (cheia API).",
    dictateNoMic:"Nu am acces la microfon.",
    dictateNoRecorder:"Reportofonul nu este disponibil în acest browser.",
    dictateNoLive:"Dictarea din browser nu este disponibilă aici.",
    dictateInsecure:"Dictarea are nevoie de HTTPS (sau localhost).",
    dictateNetwork:"Conexiune eșuată către serviciul de transcriere.",
    dictateTooBig:"Segmentul audio este prea mare.",
    dictateError:"Eroare la dictare:",
    mkBar:"Taste pentru scurtături", mkCtrlTip:"Ctrl pentru următoarea tastă — atinge de două ori ca să rămână apăsat",
    mkShiftTip:"Shift pentru următoarea tastă — atinge de două ori ca să rămână apăsat",
    mkAltTip:"Alt pentru următoarea tastă — atinge de două ori ca să rămână apăsat",
    mkLeft:"Săgeată stânga", mkUp:"Săgeată sus", mkDown:"Săgeată jos", mkRight:"Săgeată dreapta",
    mkColon:"Două puncte", mkHyphen:"Cratimă", mkUnderscore:"Linie de subliniere",
    mkShowTip:"Arată tastele pentru scurtături", mkHideTip:"Ascunde tastele pentru scurtături",
    dictateRecovery:"Dictarea nu a putut fi inserată. Copiază textul recuperat de mai jos.",
    dictateRecoveredText:"Dictare recuperată",
    explorerTip:"Explorator imagini", explorerBtn:"🖼 Explorator",
    navTip:"Navigare (Ctrl+1)", navBtn:"☰ Nav",
    toolbarToggleTip:"Arată/ascunde bara de unelte",
    tbgEdit:"Editare", tbgFormat:"Format", tbgInsert:"Inserare", tbgTools:"Unelte",
    tabSource:"✎ Sursă", tabPreview:"👁 Previzualizare",
    explorerTitle:"Explorator imagini", closePanelTip:"Închide panoul",
    setFolderBtn:"📁 Alege folder…", insertIntoEditorBtn:"↩ Inserează în editor",
    treeEmptyLine1:"Niciun folder selectat.", treeEmptyLine2:"Apasă „Alege folder” pentru a începe.",
    noFileChosen:"niciun fișier ales", chooseFileBtn:"⬛ Alege fișier…",
    paneSourceHeader:"Sursă Markdown", panePreviewHeader:"Previzualizare",
    splitDividerLabel:"Linia dintre sursă și previzualizare",
    splitDividerTip:"Trage ca să schimbi lățimile · până la margine ascunde panoul · dublu clic: jumătăți egale",
    splitHideSourceTip:"Ascunde sursa (Ctrl+\\)", splitHidePreviewTip:"Ascunde previzualizarea (Ctrl+\\)",
    splitOnlySourceTip:"Doar sursa (Ctrl+\\)", splitOnlyPreviewTip:"Doar previzualizarea (Ctrl+\\)",
    splitBothTip:"Arată sursa și previzualizarea (Ctrl+\\)",
    codeCopied:"Cod copiat în clipboard.", codeCopyFailed:"Codul nu a putut fi copiat. Selectează-l și copiază-l manual.",
    editorPlaceholder:"Începe să scrii Markdown aici…\n\n# Salut, lume!\n## Un subtitlu\n\nScrie **aldin**, *cursiv*, sau folosește - pentru liste.\n\nFolosește bara de instrumente de mai sus pentru formatare.",
    navTitle:"Navigare", closeNavTip:"Închide (Ctrl+1)", noHeadingsYet:"Încă nu există titluri sau sarcini.",
    navTasksSummary:({d,n})=>`Sarcini: ${d} din ${n} terminate`, navTaskChipTip:s=>`${s} — click: ascunde / arată în listă`,
    navTaskCycleTip:"Click: următoarea stare (de făcut → în lucru → terminată)", navTasksAllHidden:"Toate sarcinile sunt ascunse — apasă o stare de mai sus.",
    statWords:n=>`${n} cuvânt${n===1?'':'e'}`, statLines:n=>`${n} rând${n===1?'':'uri'}`, statChars:n=>`${n} caracter${n===1?'':'e'}`,
    modalTitleInsertImage:"Inserează imagine", lblImageUrl:"URL imagine sau cale fișier",
    lblOrPickComputer:"— sau alege de pe calculator —", lblAltText:"Text alternativ",
    imgAltPlaceholder:"O etichetă descriptivă", lblTitleOptional:"Titlu (indiciu opțional)",
    imgTitlePlaceholder:"Titlul imaginii", cancelBtn:"Anulează", insertBtn:"Inserează",
    pastedImageAlt:"imagine lipită",
    imagePasted:kb=>`Imagine adăugată în markdown (${kb} KB)`,
    imageSaved:p=>`Imagine salvată în ${p}`,
    imagePasteFailed:"Imaginea din clipboard nu a putut fi citită.",
    imagePasteStale:"Lipirea imaginii a fost anulată deoarece documentul sau selecția s-a schimbat. Alege locul dorit și lipește din nou.",
    modalTitleInsertLink:"Inserează link", lblUrl:"URL", lblDisplayText:"Text afișat",
    linkTextPlaceholder:"Eticheta linkului", linkTitlePlaceholder:"Indiciu la trecerea cu mouse-ul",
    modalTitleTableBuilder:"Constructor tabel", lblRows:"Rânduri", lblColumns:"Coloane",
    tblHeader:n=>`Antet ${n}`, tblCell:"Celulă",
    tblAlignLeft:"⬅ Stânga", tblAlignCenter:"↔ Centru", tblAlignRight:"➡ Dreapta",
    noFsApi:"Browserul tău nu suportă File System Access API.\nFolosește Chrome, Edge, sau alt browser bazat pe Chromium.",
    confirmDiscard:"Renunți la conținutul curent?",
    mammothNotLoaded:"Mammoth.js nu s-a încărcat încă. Verifică-ți conexiunea la internet și încearcă din nou.",
    confirmReplace:"Înlocuiești conținutul curent cu documentul importat?",
    importFailed:msg=>`Import DOCX eșuat: ${msg}`,
    scanningFolder:"Se scanează folderul…", noImagesFound:"Nicio imagine găsită.", errorReadingFolder:"Eroare la citirea folderului.",
    /* ── Caiete și capitole (vezi docs/FEATURES.md § E) ── */
    workbooksBtn:"📓 Caiete", workbooksTip:"Caiete (Ctrl+2)", workbooksTitle:"Caiete",
    newWorkbookBtn:"＋ Caiet nou",
    stampLabel:"Ultima actualizare",
    stampAddBtn:"🕓 Adaugă data actualizării",
    stampRemoveBtn:"🕓 Elimină data actualizării",
    stampTip:"Pune sau scoate, în toate capitolele, un rând de sus cu data și ora ultimei actualizări; cât e pus, se reînnoiesc la fiecare salvare care schimbă textul",
    stampConfirmAdd:n=>`Adaug rândul „Ultima actualizare” la începutul a ${n} capitol${n===1?'':'e'}?`,
    stampConfirmRemove:n=>`Scot rândul „Ultima actualizare” din ${n} capitol${n===1?'':'e'}?`,
    stampDone:n=>`Rândul cu data a fost actualizat în ${n} capitol${n===1?'':'e'}.`,
    syncNowBtn:"☁ Sincronizează acum",
    syncNowTip:"Salvează tot ce s-a modificat și sincronizează: aduce caietele și capitolele noi din dosarul markdown, din Google Drive (dacă ai conectat un cont) și de pe NAS (dacă ai ales un dosar acolo și e conectat), apoi scrie capitolele peste tot (Ctrl+Alt+S)",
    syncLocalOnly:"Capitolele sunt salvate doar în acest browser. Alege un dosar cu 📁 sau conectează contul Google ca să ai o copie și în altă parte.",
    saveToWorkbookBtn:"📓 Salvează capitolul în caiet", saveToWorkbookTip:"Salvează capitolul în caiet și trimite doar acest capitol pe Google Drive și pe NAS, dacă sunt conectate (Ctrl+S)",
    wbEmpty:"Niciun caiet încă. Apasă „Caiet nou” ca să începi.",
    wbNoChapters:"niciun capitol încă",
    wbNoOpenTasks:"niciun capitol cu bifă neterminată",
    wbLocalOnly:"💾 salvat local (fără dosar)",
    filterTodoOnTip:"Arată doar capitolele cu o bifă neterminată („- [ ]”)",
    filterTodoOffTip:"Arată toate capitolele",
    addChapterTip:"Capitol nou", renameWorkbookTip:"Redenumește caietul", deleteWorkbookTip:"Șterge caietul",
    renameChapterTip:"Redenumește capitolul", exportChapterTip:"Exportă capitolul", deleteChapterTip:"Șterge capitolul",
    wbRenameHint:"Dublu-clic sau F2 pentru redenumire",
    moveWorkbookUpTip:"Mută caietul mai sus", moveWorkbookDownTip:"Mută caietul mai jos",
    moveChapterUpTip:"Mută capitolul mai sus", moveChapterDownTip:"Mută capitolul mai jos",
    promptNewWorkbook:"Numele caietului:", defaultWorkbookName:"Caiet nou",
    promptNewChapter:"Titlul capitolului:", defaultChapterName:"Capitol nou",
    promptRenameWorkbook:"Nume nou pentru caiet:", promptRenameChapter:"Titlu nou pentru capitol:",
    confirmDeleteWorkbook:n=>`Ștergi caietul „${n}” și toate capitolele lui?`,
    confirmDeleteChapter:n=>`Ștergi capitolul „${n}”?`,
    confirmLeaveUnsaved:"Textul curent nu e salvat în niciun caiet. Îl abandonezi?",
    untitledWorkbook:"caiet", untitledChapter:"capitol",
    workbookCreated:n=>`Caiet creat: ${n}`,
    chapterOpened:n=>`Capitol deschis: ${n}`,
    wbEditing:"se scrie…", wbAutosaved:"salvat automat",
    wbSavedTo:p=>`Salvat în ${p}`,
    wbSavedLocal:"Capitol salvat pe acest dispozitiv.",
    wbMirrorFailed:"Capitol salvat pe acest dispozitiv; scrierea în dosar a eșuat. Rămâne marcat pentru reîncercare.",
    wbSynced:n=>`${n} capitol${n===1?'':'e'} scrise în dosar.`,
    wbSyncedSome:n=>`${n} capitol${n===1?'':'e'} scrise în dosar; unele nu s-au putut scrie și rămân marcate pentru reîncercare.`,
    wbAdopted:r=>`Găsite în dosar: ${r.books} caiet${r.books===1?'':'e'}, ${r.chapters} capitol${r.chapters===1?'':'e'}.`,
    wbFolderNewer:n=>`${n} capitol${n===1?'':'e'} actualizat${n===1?'':'e'} din dosar.`,
    wbStoreFailed:"Nu s-a putut salva local (IndexedDB indisponibil).",
    wbConflict:"Capitol modificat în altă filă. Textul tău este păstrat într-un capitol separat cu «conflict» în titlu.",
    wbConflictMoved:s=>`Același loc a fost modificat și în altă filă. Versiunea ta continuă în capitolul separat «${s}»; originalul are textul celeilalte file.`,
    wbTabUpdated:"Capitol actualizat din altă filă.",
    wbTabMerged:"Salvat automat, împreună cu modificările din altă filă.",
    wbConflictTitle:s=>s + ' (conflict)',
    wbStaleMove:"Capitol modificat în altă filă. Reîncarcă înainte de a-l muta.",
    wbRestored:n=>`Reluat: ${n}`,
    wbRecovered:"Text recuperat: ce era pe ecran era mai nou decât ce era salvat.",
    wbDraftRestored:"Text nesalvat recuperat. Ctrl+S ca să intre într-un capitol.",
    wbDraftFailed:"Recuperarea la reîncărcare nu este disponibilă. Salvează textul într-un caiet sau descarcă fișierul înainte să închizi pagina.",
    wbDraftDownload:"Descarcă fișierul .md",
    looseTip:"Textul nu e într-un capitol — nu se salvează automat. Ctrl+S.",
    wbRemoved:"Șters.",
    modalTitleSaveWorkbook:"Salvează în caiet", lblWorkbook:"Caiet", lblNewWorkbookName:"Numele caietului nou",
    newWorkbookPlaceholder:"Notițe", lblChapter:"Capitol", lblChapterTitle:"Titlul capitolului",
    chapterTitlePlaceholder:"Capitolul 1", optNewWorkbook:"— caiet nou —", optNewChapter:"— capitol nou —",
    needWorkbookName:"Dă un nume caietului.", needChapterTitle:"Dă un titlu capitolului.",
    saveBtn:"Salvează", wbPathHint:p=>`Fișier: ${p}`,

    /* ── Sincronizare cu contul Google (docs/FEATURES.md § O) ── */
    cloudConnectBtn:"🔗 Conectează Google", cloudDisconnectBtn:"⏏ Deconectează Google",
    cloudConnectTip:"Conectează contul tău Google, ca să găsești capitolele în orice Chrome conectat la el",
    cloudDisconnectTip:f=>`Deconectează contul Google de pe acest dispozitiv. Capitolele rămân și aici, și în dosarul „${f}” din Drive.`,
    cloudOff:"☁ doar pe acest dispozitiv",
    cloudReady:"☁ conectat, încă nesincronizat",
    cloudAt:h=>`☁ sincronizat la ${h}`,
    cloudOpenTip:f=>`Deschide dosarul „${f}” în Google Drive`,
    cloudStale:"☁ conectarea a expirat — apasă din nou",
    cloudSyncing:"☁ se sincronizează…",
    /* pașii unei apăsări pe ☁, lângă buton (wbSyncStep, workbooks.js) */
    syncStepStart:"☁ Pornesc sincronizarea…",
    syncStepFolder:"☁ Citesc dosarul…",
    syncStepDrive:r=>r.up||r.down?`☁ Google Drive: ${r.down} primite, ${r.up} trimise…`:"☁ Google Drive…",
    syncStepNas:"☁ NAS…",
    syncStepWrite:r=>`☁ Scriu în dosar: ${r.i} din ${r.n}…`,
    /* fișierul sau dosarul pe care o trecere îl schimbă acum, cu toată calea (wbSyncFile, workbooks.js) */
    syncFile:r=>`☁ ${r.where}: ${r.act} ${r.path}${r.to?` → ${r.to}`:''}`,
    syncActUp:"↑ trimit",
    syncActDown:"↓ primesc",
    syncActDir:"📁 creez dosarul",
    syncActRename:"✎ redenumesc dosarul",
    syncActDelete:"✕ șterg",
    syncActDeleteDir:"✕ șterg dosarul",
    syncActRmdir:"✕ șterg dosarul, dacă e gol,",
    syncActTrash:"🗑 mut în coș",
    syncActMove:"↷ mut",
    syncActCopy:"⧉ copiez",
    cloudConnected:f=>`Cont Google conectat. Capitolele merg în „${f}”.`,
    cloudDone:r=>`Sincronizat: ${r.up} trimise, ${r.down} primite.`,
    cloudNothing:"Sincronizat — nimic de schimbat.",
    cloudSkipped:"Google Drive nu a fost conectat — nimic adus din cont.",
    cloudError:m=>`Google Drive: ${m}`,
    /* ── NAS: capitolele (js/markdown/nassync.js, docs/tasks/nas-sync/) ── */
    nasDone:r=>`NAS: ${r.up} trimise, ${r.down} primite${r.gone?`, ${r.gone} șterse`:''}.`,
    nasNothing:"NAS: nimic de schimbat.",
    nasAdopted:r=>`Găsite pe NAS: ${r.books} caiet${r.books===1?'':'e'}, ${r.chapters} capitol${r.chapters===1?'':'e'}.`,
    nasOlder:n=>n===1?"Un capitol fusese schimbat și aici, și pe NAS: a rămas versiunea mai nouă, iar cea mai veche a fost pusă în coșul de pe NAS (.scula-trash).":`${n} capitole fuseseră schimbate și aici, și pe NAS: au rămas versiunile mai noi, iar cele mai vechi au fost puse în coșul de pe NAS (.scula-trash).`,
    nasLocked:"NAS: alt dispozitiv sincronizează chiar acum. Se încearcă din nou în scurt timp.",
    nasAway:"NAS: nu răspunde acum — capitolele rămân pe acest dispozitiv până ajungi acasă.",
    nasSyncing:"NAS: o sincronizare este deja în curs.",
    nasError:m=>`NAS: ${m}`,
    nasBadManifest:"indexul capitolelor de pe NAS (markdown/.scula-index.json) nu poate fi citit sau nu este valid. Nimic nu a fost schimbat.",
    nasNewerManifest:"indexul capitolelor de pe NAS a fost scris de o versiune mai nouă a aplicației. Actualizează aplicația pe acest dispozitiv.",
    nasChanged:"alt dispozitiv continuă să sincronizeze în același timp. Nimic nu s-a pierdut; se încearcă din nou în scurt timp.",
    nasLost:"dosarul NAS nu a mai răspuns în timpul sincronizării. Nimic nu a fost șters; încearcă din nou acasă.",
    nasWriteFailed:"un fișier nu a putut fi scris pe NAS. Încearcă din nou.",
    nasBrowserFailed:n=>`un fișier din dosarul NAS nu a putut fi citit sau scris chiar acum (${n}). Nimic nu a fost șters; încearcă din nou peste un minut.`,
    /* starea NAS din rândul Salvează/Sincronizează — nasPaint() */
    nasRowAway:"NAS ◌ departe",
    nasRowAwayTip:"Dosarul NAS nu răspunde: nu ești acasă. Capitolele rămân pe acest dispozitiv și se sincronizează când ajungi acasă.",
    nasRowHome:"NAS ● acasă",
    nasRowHomeTip:"Dosarul NAS răspunde. Capitolele nu au fost încă sincronizate în această vizită.",
    nasRowSync:"NAS ↻ se sincronizează…",
    nasRowSyncTip:"Capitolele se sincronizează cu dosarul NAS.",
    nasRowOk:h=>`NAS ✓ în pas la ${h}`,
    nasRowOkTip:"Capitolele de aici și cele din dosarul NAS sunt la fel.",
    nasRowError:"NAS ✕ eroare",
    nasRowErrorTip:"Ultima sincronizare cu NAS-ul s-a oprit. Apasă pe ☁ pentru a încerca din nou.",
    nasRowAsk:"NAS ⚠ apasă NAS",
    nasRowAskTip:"Browserul cere din nou permisiunea pentru dosarul NAS: apasă butonul NAS din meniu.",
    /* sincronizarea capitolelor cu NAS-ul, pornită sau oprită aici — nasToggle() */
    nasConnectBtn:"🔗 Conectează NAS", nasDisconnectBtn:"⏏ Deconectează NAS",
    nasConnectTip:"Pornește din nou sincronizarea capitolelor cu dosarul de pe NAS",
    nasDisconnectTip:"Oprește sincronizarea capitolelor cu NAS-ul pe acest dispozitiv. Dosarul NAS rămâne ales, iar capitolele rămân și aici, și pe NAS.",
    nasLinkOn:"NAS conectat: capitolele se sincronizează din nou cu dosarul de pe NAS.",
    nasLinkOff:"NAS deconectat: capitolele nu se mai sincronizează cu NAS-ul.",
    cloudNoFile:"Sincronizarea nu merge cu pagina deschisă direct de pe disc (file://). Deschide-o prin http(s) — de pe site, de exemplu — și încearcă din nou.",
    cloudForgetAsk:"Uiți conexiunea cu contul Google? Capitolele rămân și aici, și în Drive.",
    cloudForgot:"Cont Google deconectat.",
    cloudPickBtn:"📥 Din Drive…",
    cloudPickTip:"Adu dosarele și fișierele puse de mână în dosarul „Scula Markdown” din Google Drive: le alegi în fereastra Google, apoi totul se sincronizează. Pagina primește acces doar la ce alegi.",
    cloudPickTitle:f=>`Alege din „${f}” dosarele (caiete) și fișierele .md de adus`,
    cloudPickInside:f=>`Alege capitolele (.md, .txt) din „${f}”`,
    cloudPickFolderOf:n=>`Alege și dosarul în care se află: ${n}`,
    cloudPickLeft:n=>`${n} dintre cele alese nu au fost aduse: un capitol e un fișier .md sau .txt dintr-un dosar aflat direct în „Scula Markdown”.`,
    cloudPickFail:"fereastra Google de ales fișiere nu a putut fi deschisă.",

    /* ── Prima pornire pe un dispozitiv (docs/FEATURES.md § E) ── */
    welcomeTitle:"Bun venit",
    welcomeFolderDesktop:"Alege dosarul în care aplicația își ține fișierele pe acest dispozitiv. Caietele se scriu în subdosarul „markdown”, iar ce există deja acolo e preluat.",
    welcomeFolderMobile:"Browserul acestui telefon nu poate alege un dosar. Alege unde merg fișierele salvate — foaia de partajare sau descărcările. Capitolele rămân oricum în aplicație.",
    welcomeFolderBtn:"📁 Alege dosarul", welcomeFolderBtnMobile:"📁 Unde merg fișierele",
    welcomeLaterBtn:"Mai târziu",
    welcomeCloudText:"Vrei să aduci datele din cloud? Conectează contul tău Gmail: dacă în Google Drive există caiete salvate de pe alt dispozitiv, sunt aduse aici.",
    welcomeCloudFolder:f=>`Dosar ales: „${f}”. `,
    welcomeYesBtn:"☁ Da, conectează contul Google", welcomeNoBtn:"Nu, încep de la zero",
    welcomeCloudEmpty:"Contul Google e conectat, dar în Drive nu există încă niciun capitol.",

    /* ── Graful cunoștințelor (docs/FEATURES.md § G) ── */
    wikilinkBtn:"⟦⟧ Notiță", wikilinkTip:"Leagă o notiță sau o secțiune (Ctrl+Shift+L)",
    graphBtn:"🕸 Graf", graphTip:"Graful cunoștințelor (Ctrl+3)", graphTitle:"Graful cunoștințelor",
    scopeNote:"Notiță", scopeNoteTip:"Noțiunile din notița deschisă",
    scopeWorkbook:"Caiet", scopeWorkbookTip:"Capitolele caietului deschis",
    scopeVault:"Toate", scopeVaultTip:"Toate capitolele din toate caietele",
    gvSettingsBtn:"⚙ Setări", gvSettingsTip:"Filtre, grupuri, afișare, forțe",
    gvFitBtn:"⤢ Încadrează", gvFitTip:"Încadrează tot graful în ecran",
    gvCloseBtn:"✕ Închide", gvCloseTip:"Închide graful (Esc)",
    gvZoomInTip:"Mărește", gvZoomOutTip:"Micșorează",
    gvFilters:"Filtre", gvSearchPlaceholder:"Caută notițe…",
    gvTags:"Etichete", gvAttachments:"Atașamente", gvExistingOnly:"Doar notițe existente",
    gvOrphans:"Notițe fără legături", gvFocus:"Doar ce se leagă de notița curentă", gvDepth:"Adâncime",
    gvGroups:"Grupuri", gvGroupsHint:"Colorează fiecare nod al cărui nume, etichetă sau cale conține un cuvânt.",
    gvAddGroup:"＋ Grup nou", gvGroupPlaceholder:"cuvânt căutat", gvRemoveGroup:"Șterge grupul",
    gvDisplay:"Afișare", gvArrows:"Săgeți", gvTextFade:"Pragul de afișare a textului",
    gvNodeSize:"Mărimea nodurilor", gvLinkThickness:"Grosimea legăturilor",
    gvForces:"Forțe", gvCenterForce:"Forța de centrare", gvRepelForce:"Forța de respingere",
    gvLinkForce:"Forța legăturilor", gvLinkDistance:"Distanța legăturilor", gvResetForces:"↺ Resetează forțele",
    gvStats:([n,l])=>`${n} nod${n===1?'':'uri'} · ${l} legătur${l===1?'ă':'i'}`,
    gvLinksN:n=>`${n} legătur${n===1?'ă':'i'}`,
    gvEmpty:"Nimic de arătat încă. Scrie [[Nume]] ca să legi o notiță de alta, sau pune-i o #etichetă.",
    gvEmptySearch:"Niciun nod nu corespunde căutării.",
    gvEmptyWorkbook:"Deschide un capitol dintr-un caiet ca să vezi graful caietului.",
    gvAttachmentHint:p=>`Atașament: ${p}`,
    gvLegend_note:"notiță", gvLegend_active:"notița curentă", gvLegend_heading:"secțiune",
    gvLegend_block:"bloc", gvLegend_tag:"etichetă", gvLegend_unresolved:"inexistentă",

    /* ── Diagrama cauzalității (docs/FEATURES.md § M) ── */
    modeLinks:"🕸 Legături", modeLinksTip:"Notițe și legăturile dintre ele",
    modeCause:"⇄ Cauzalitate", modeCauseTip:"Cuvinte-cheie și ce pe ce influențează",
    gvLoopsOnly:"Doar ce intră într-o buclă", gvLoops:"Bucle de reacție",
    gvCauseHint:"Scrie o linie ca „stres -> insomnie -> stres”. -> înseamnă „mai mult”, -| înseamnă „mai puțin”, ~> un efect întârziat.",
    gvStatsCause:([n,l,c])=>`${n} ${n===1?'cuvânt':'cuvinte'} · ${l} ${l===1?'relație':'relații'} · ${c} ${c===1?'buclă':'bucle'}`,
    gvEmptyCause:"Nicio relație de cauzalitate încă. Scrie o linie ca „stres -> insomnie -| concentrare”.",
    gvLoopNone:"Nicio buclă închisă încă. O buclă apare când un lanț se întoarce de unde a plecat.",
    gvLoopR:"buclă care se amplifică (R)", gvLoopB:"buclă care se echilibrează (B)",
    gvCauseTip:([a,b,s])=>`${a} ${s} ${b}`,
    gvLegend_keyword:"cuvânt-cheie", gvLegend_causePos:"mai mult → mai mult",
    gvLegend_causeNeg:"mai mult → mai puțin", gvLegend_loopR:"buclă R (amplifică)",
    gvLegend_loopB:"buclă B (echilibrează)",
    modalTitleNoteLink:"Leagă o notiță", lblLinkTarget:"Țintă", lblAliasOptional:"Text afișat (opțional)",
    wikiFilterPlaceholder:"Filtrează notițe, secțiuni și blocuri…",
    wikiAliasPlaceholder:"Cum să se citească legătura",
    wikiThisNote:"notița aceasta", wikiLooseFile:"fișier liber",
    wikiNoCandidates:"Nu există încă nimic de legat.",
    wikiHint:m=>`Se inserează: ${m}`,
    wlUnresolvedTip:n=>`„${n}” nu există încă — apasă ca să o creezi`,
    wlAnchorMissing:a=>`Nu am găsit „${a}” în notiță.`,
    wlNoteCreated:n=>`Notița „${n}” a fost creată.`,
    confirmCreateNote:n=>`„${n}” nu există. O creezi ca un capitol nou?`,
    promptPickWorkbook:l=>`În ce caiet?\n\n${l}\n\nScrie numărul:`,
    /* ── Poze și filme dintr-un folder (docs/FEATURES.md § T) ── */
    mediaBtn:"📸 Poze", mediaTip:"Poze și filme dintr-un folder (Ctrl+6)",
    mediaTitle:"Poze și filme",
    mbPick:"📂 Alege folderul", mbPickTip:"Alege un folder și citește tot ce e în el, cu tot cu subfoldere",
    mbCsvBtn:"⇩ CSV", mbCsvTip:"Salvează ce e pe ecran ca fișier CSV",
    mbFormatLabel:"Scrie ca", mbKindLabel:"Arată",
    mbSearchPlaceholder:"Orice bucată din nume sau din folder…",
    mbFmtList:"Listă", mbFmtTimeline:"Cronologie", mbFmtTable:"Tabel",
    mbKindAll:"Tot", mbKindImg:"Doar poze", mbKindVid:"Doar filme",
    mbOptName:"Numele din denumirea fișierului", mbOptGeo:"Locul (^@) din GPS",
    mbOptLink:"Leagă fișierul", mbOptDay:"Un titlu pe zi",
    mbOptMeta:"Doar ce spun metadatele",
    mbColFile:"Fișier", mbColWhen:"Când", mbColSrc:"Sursa datei",
    mbColWhere:"Unde", mbColName:"Nume",
    mbSrc_meta:"metadate", mbSrc_name:"denumire", mbSrc_file:"fișier",
    mbNoDate:"fără dată", mbNoGeo:"fără GPS",
    mbNoFolder:"Alege un folder — pozele și filmele din el, cu tot cu subfoldere, ajung aici.",
    mbNoMatch:"Niciun fișier nu trece de filtrele de sus.",
    mbCount:a => a[0] + " din " + a[1],
    mbBreak:a => a[0] + " cu dată din metadate · " + a[1] + " cu GPS",
    mbScanning:a => "Citesc… " + a[0] + "/" + a[1],
    mbNothing:"Nu e nimic bifat de scris.",
    mbInserted:n => n + (n === 1 ? " rând scris în capitol" : " rânduri scrise în capitol"),
    mbInsertBtn:"↩ Pune în text", mbInsertTip:"Scrie rândurile bifate în capitol",
    /* ── Trusa de grădină (docs/FEATURES.md § N) ── */
    gardenBtn:"🌱 Grădina", gardenTip:"Trusa de grădină (Ctrl+5)", gardenTitle:"Trusa de grădină",
    gdTabAct:"🌾 Activități", gdTabActTip:"Tot ce s-a lucrat, cu durata și apa folosită",
    gdTabHarvest:"🧺 Recoltă", gdTabHarvestTip:"Ce s-a cules, pe plantă și pe loc",
    gdTabMow:"🌿 Cosit", gdTabMowTip:"De câte ori și câte ture s-a cosit în fiecare loc",
    gdScopeGarden:"Grădina", gdScopeGardenTip:"Toate caietele cu „grădină” în nume",
    gdFrom:"De la", gdTo:"Până la",
    gdPlaceLabel:"Loc", gdPlantLabel:"Plantă", gdCatLabel:"Activitate",
    gdGroupLabel:"Grupează după", gdSearchLabel:"Conține",
    gdSearchPlaceholder:"Orice cuvânt de pe rând…",
    gdAllPlaces:"Toate locurile", gdAllPlants:"Toate plantele", gdAllCats:"Toate activitățile",
    gdGroup_none:"Fără grupare", gdGroup_day:"Zi", gdGroup_month:"Lună",
    gdGroup_place:"Loc", gdGroup_plant:"Plantă", gdGroup_cat:"Activitate",
    gdCat_harvest:"Cules", gdCat_mow:"Cosit", gdCat_water:"Udat", gdCat_sow:"Semănat",
    gdCat_care:"Întreținere", gdCat_build:"Construit", gdCat_other:"Altele",
    gdColDate:"Data", gdColCat:"Activitate", gdColPlace:"Loc", gdColInterval:"Interval",
    gdColDuration:"Durată", gdColWater:"Apă", gdColDetail:"Rândul din caiet",
    gdColPlant:"Plantă", gdColQty:"Cantitate", gdColRounds:"Ture",
    gdColGroup:"Grup", gdColCount:"Înregistrări", gdColSessions:"Dăți",
    gdPieces:"buc",
    gdFootAct:a=>`${a.n} ${a.n===1?"activitate":"activități"} · ${a.dur} · ${a.litres} apă`,
    gdFootHarvest:a=>`${a.n} ${a.n===1?"recoltă":"recolte"} · ${a.qty}`,
    gdFootMow:a=>`${a.n} ${a.n===1?"cosire":"cosiri"} · ${a.rounds} ture`,
    gdUpTo:d=>`până la ${d}`, gdAllTime:"tot ce s-a scris",
    gdEmpty:"Nimic aici. Scrie o zi cu „@zz.ll.aaaa”, apoi rânduri ca „udat rand 5 in sm 06:02 - 06:30, 250 l apa” sau „cules din s1: 340 g vinete”.",
    gdReset:"↺ Resetează", gdResetTip:"Înapoi la tot, până azi",
    gdCsvBtn:"⇩ CSV", gdCsvTip:"Salvează tabelul de pe ecran ca fișier CSV",
    gdCloseBtn:"✕ Închide", gdCloseTip:"Închide trusa de grădină (Esc)",
    findBtn:"🔍 Caută", findTip:"Caută și filtrează (Ctrl+4)",
    findTitle:"Căutare și filtre", closeFindTip:"Închide (Ctrl+4)",
    findPlaceholder:"Caută în text…", findClearTip:"Golește căutarea",
    findScopeChapter:"Capitol", findScopeChapterTip:"Doar capitolul deschis în editor",
    findScopeWorkbook:"Caiet", findScopeWorkbookTip:"Toate capitolele acestui caiet",
    findScopeAll:"Tot", findScopeAllTip:"Toate capitolele din toate caietele",
    findCaseTip:"Ține cont de majuscule", findWordTip:"Doar cuvinte întregi",
    findRegexTip:"Expresie regulată", findFoldTip:"Ignoră diacriticele (a găsește ă, â)",
    findCtxTip:"Mai mult context în jurul fiecărei potriviri",
    findCollapseAllTip:"Restrânge toate rezultatele", findExpandAllTip:"Extinde toate rezultatele",
    findCollapseNoteTip:"Restrânge capitolul", findExpandNoteTip:"Extinde capitolul",
    findKindsLabel:"Doar", findTagsLabel:"Etichete",
    findKind_heading:"titluri", findKind_text:"text", findKind_list:"liste",
    findKind_code:"cod", findKind_quote:"citate", findKind_table:"tabele",
    findIdle:"Scrie ceva ca să cauți, sau alege o etichetă.",
    findNothing:"Nimic găsit.",
    findBadRegex:"Expresie regulată invalidă.",
    findLooseHint:"Documentul deschis nu e într-un caiet — se caută doar în el.",
    findEmptyScope:"Nu există capitole de căutat.",
    findLineNo:n=>`linia ${n}`,
    findOpenNoteTip:"Deschide capitolul",
    findFoot:o=>`${o.m===1?'o potrivire':o.m+' potriviri'} în ${o.n===1?'un capitol':o.n+' capitole'}`,
    findFootNotes:o=>`${o.n===1?'un capitol':o.n+' capitole'}`,

    /* Idee rapidă (Ctrl+Alt+I) — docs/FEATURES.md § J */
    ideaBtn:"💡 Idee", ideaTip:"Notează o idee direct în capitolul ei (Ctrl+Alt+I)",
    calSyncBtn:"📅 Trimite datele", calSyncTip:"Trimite fiecare „@dată” din capitolul deschis în calendar (Ctrl+Alt+D)",
    calendarBtn:"📆 Calendar", calendarTip:"Deschide calendarul pentru acest capitol",
    kanbanBtn:"▦ Kanban", kanbanTip:"Deschide panoul de sarcini pentru acest capitol",
    ganttBtn:"▤ Gantt", ganttTip:"Arată diagrama Gantt pentru sarcinile din acest capitol",
    ganttTitle:"Diagrama Gantt a capitolului", ganttHelp:"Pune #1 pe sarcina de care depind altele și $1 pe fiecare sarcină dependentă. Date: start@2026-09-24 și end@2026-09-30.",
    ganttTasks:"Sarcini", ganttEmpty:"Nu există sarcini în acest capitol. Adaugă o linie „- [ ]”.", ganttNoDate:"fără dată · afișată astăzi", ganttStart:"Început", ganttEnd:"Sfârșit", ganttDepends:"Depinde de", ganttMissing:n=>`Nu există o sarcină #${n} în acest capitol.`, ganttDuplicate:n=>`Marcajul #${n} apare pe mai multe sarcini.`,
    ganttInvalidDate:title=>`Dată invalidă pentru „${title}”; corectează data pentru a afișa bara.`, ganttReversedRange:title=>`Sfârșitul este înaintea începutului pentru „${title}”; corectează intervalul pentru a afișa bara.`,
    calSynced:([n, gone]) => (n === 1 ? "1 dată trimisă în calendar" : n + " date trimise în calendar") +
                             (gone ? ", " + gone + " șterse" : "") + ".",
    calNoDates:"Nicio „@dată” în acest capitol. Scrie de exemplu @2026-09-03 14:00-15:30.",
    durTotal:"Timp total",
    calOpen:"Deschide",
    geoPickTitle:"Alege locul", geoPickAsk:q => "🔎 Caută „" + q + "”", geoPickBusy:"Se caută…",
    geoPickNone:"Niciun loc găsit.", geoPickFail:"Căutarea nu a reușit. Încearcă din nou.",
    mapBtn:"🗺️ Hartă", mapTip:"Arată pe hartă locurile „^@” din capitolul acesta (Ctrl+Alt+M)",
    modalTitleIdea:"Idee rapidă", lblIdea:"Idee",
    ideaPlaceholder:"Editor: - [ ] scrie cod care să…",
    ideaSaveBtn:"Trimite ideea", ideaSaveTip:"Trimite ideea (Ctrl+Enter)",
    ideaHintIdle:"Începe cu numele capitolului urmat de „:”. Fără el, ideea ajunge în Idei.",
    ideaHintTo:o=>`Ajunge în ${o.book} / ${o.chapter}`,
    ideaHintNew:o=>`Se creează ${o.book} / ${o.chapter}`,
    ideaHintFallback:o=>`Niciun capitol „${o.name}” — ideea ajunge în ${o.book} / ${o.chapter}`,
    ideaEmpty:"Scrie ideea mai întâi.",
    ideaSaved:o=>`Idee trimisă în ${o.book} / ${o.chapter}`,
    ideaSavedTo:o=>`Idee trimisă în ${o.book} / ${o.chapter} → ${o.path}`,
    ideaFailed:"Nu am putut salva ideea.",
    lblIdeaChapter:"Capitol", ideaChapterPlaceholder:"Caută un capitol…",
    ideaChapterClearTip:"Golește capitolul și caută din nou",
    ideaNoChapter:"Niciun capitol găsit",
    ideaHintSearchNone:o=>`Niciun capitol nu se potrivește cu „${o.q}” — ideea ajunge în ${o.book} / ${o.chapter}`,
    ideaHintSearchMany:o=>`„${o.q}” se potrivește cu ${o.n} capitole — alege unul; altfel ideea ajunge în ${o.book} / ${o.chapter}`,

    /* Help modal */
    helpBtn:"Ajutor", helpTip:"Ajutor", modalTitleHelp:"Ajutor — Editor Markdown", closeBtn:"Închide",
    helpBody:`
      <h3>Ce face pagina asta</h3>
      <p>Editorul Markdown ține notele în <b>caiete</b> cu <b>capitole</b> — un capitol e un fișier .md. Textul se scrie în stânga, previzualizarea apare în dreapta.</p>
      <h3>Dosarul de pe dispozitiv și sincronizarea cu norul</h3>
      <p>Cea mai importantă parte a paginii: unde ajung de fapt fișierele și cum rămân la fel pe toate dispozitivele.</p>
      <ul>
        <li>Butonul <b>📁</b> din bara de sus (sau „📁 Alege dosar…” din panoul Caiete) alege dosarul de pe disc unde se scriu caietele — pe calculator, un dosar adevărat; pe un telefon al cărui browser nu oferă o alegere de dosar (iPhone), fișierele trec prin foaia de partajare a sistemului. Fără un dosar ales, ce scrii rămâne doar în acest browser (localStorage) și se pierde dacă se șterg datele browserului.</li>
        <li><b>🔗 Conectează Google</b>, în rândul de sub bara de sus, leagă contul Google de acest dispozitiv; după conectare același buton devine „⏏ Deconectează Google” și desface legătura. Alegerea e ținută minte pe acest dispozitiv, și după ce închizi pagina. Capitolele merg în Google Drive — câte un fișier pentru fiecare capitol, într-un folder propriu. Funcționează doar cu pagina deschisă prin HTTP(S), nu direct ca fișier local.</li>
        <li><b>☁ Sincronizează acum</b> (<kbd>Ctrl+Alt+S</kbd>), lângă „Salvează capitolul în caiet”, e cel mai important buton din pagină: salvează tot ce s-a modificat, citește dosarul de pe disc după caiete sau capitole adăugate acolo de mână (un folder nou devine caiet, un fișier .md nou devine capitol), aduce ce e nou din Google Drive dacă ai conectat un cont și de pe NAS dacă ai ales un dosar acolo și e conectat (butonul NAS), apoi scrie toate capitolele în dosar, în Drive și pe NAS — doar unde e conectat. Cu Drive și NAS conectate amândouă, ce vine de pe NAS ajunge în Drive la aceeași apăsare. Butonul e colorat cât timp Google sau NAS e conectat. Așa ajung pe un dispozitiv nou caietele scrise pe altul. Ce ai copiat în dosar e preluat și în clipa în care alegi dosarul.</li>
        <li>Un capitol al cărui fișier .md l-ai modificat în dosar cu alt program este preluat singur când revii în pagină (și la „☁ Sincronizează acum”), dacă fișierul e mai nou decât ultima salvare a capitolului aici; de acolo ajunge și în Google Drive și pe NAS. Câștigă versiunea cea mai nouă.</li>
        <li><b>📥 Din Drive…</b>, în același rând cu „☁ Sincronizează acum” (apare doar la prima conectare a contului în acest browser; după prima sincronizare nu mai apare la vizitele următoare), aduce ce ai pus de mână în dosarul „Scula Markdown” din Google Drive. Google îi arată paginii doar fișierele create de ea și pe cele alese de tine, așa că se deschide fereastra Google: alege dosarul nou, apoi — în a doua fereastră, deschisă în el — fișierele .md sau .txt (<kbd>Ctrl+A</kbd> le ia pe toate); pentru un fișier pus într-un caiet existent, deschide dosarul caietului și alege fișierul. După aceea pornește singură sincronizarea: dosarul devine caiet, fișierele devin capitole. Pagina primește acces doar la ce ai ales, nu la restul Drive-ului, iar ce ai ales o dată rămâne văzut și la sincronizările următoare.</li>
        <li>La prima pornire pe un dispozitiv nou, o fereastră cere întâi dosarul, apoi întreabă dacă aduci datele din cloud — răspunde „Da” ca să tragi aici tot ce ai scris pe alt dispozitiv.</li>
      </ul>
      <h3 id="help-nas">Butonul NAS</h3>
      <p>Butonul <b>NAS</b> din bara de sus ține ce lucrezi la fel cu un dosar de pe NAS-ul tău de acasă, în locul unui cont în cloud sau pe lângă el. Sistemul se conectează la NAS; în foaia butonului alegi dosarul o singură dată („Alege dosarul de pe NAS”). Aplicația nu cere și nu păstrează nicio parolă.</p>
      <ul>
        <li><b>Din pagina asta:</b> caietele și capitolele merg în ambele sensuri — singure când pagina se deschide acasă și când ajungi acasă; „Salvează capitolul în caiet” trimite doar capitolul salvat, iar la „☁ Sincronizează acum” sunt preluate și dosarele și fișierele .md sau .txt copiate de mână în dosarul <code>markdown</code> de pe NAS. Fiecare capitol are un singur fișier pe NAS: dacă a fost schimbat pe două dispozitive, în el rămâne textul cel mai nou, Un capitol șters în pagină este șters definitiv și de pe NAS; o versiune înlocuită pe NAS este mutată în <code>.scula-trash</code>. Datele trimise în calendar cu 📅 și fișierele exportate ajung și ele pe NAS. Rândul de sub bara de sus arată starea NAS-ului lângă cea a Google Drive. <b>⏏ Deconectează NAS</b>, lângă „Conectează Google”, oprește sincronizarea capitolelor cu NAS-ul, iar „🔗 Conectează NAS” o pornește din nou; alegerea e ținută minte pe acest dispozitiv, iar dosarul NAS rămâne ales.</li>
        <li><b>Departe de casă</b> totul rămâne pe acest dispozitiv: capitolele și evenimentele se sincronizează data viitoare când pagina e deschisă acasă, iar fișierele exportate așteaptă (butonul arată câte) și pleacă singure spre NAS.</li>
        <li>Butonul arată starea: ◌ nu ești acasă, ● acasă, ↻ se sincronizează, ✓ sincronizat, ⚠ e nevoie de un clic ca să redeschizi dosarul, ✕ eroare. Foaia lui arată adresa dosarului de pe NAS și fișierele care mai așteaptă.</li>
      </ul>
      <p><b>Ești acasă, dar butonul rămâne ◌?</b> Pe Linux cu KDE, partajarea deschisă în Dolphin primește altă cale la fiecare autentificare (<code>/run/user/&lt;număr&gt;/kio-fuse-XXXXXX/…</code>). Dosarul ales înainte nu mai răspunde, deși NAS-ul merge, iar „Verifică din nou” întreabă tot calea veche. Apasă <b>NAS</b> → „Alege alt dosar” și alege din nou același dosar: aplicația îl recunoaște după fișierul de identitate și nu schimbă nimic în el. Ca să nu mai fie nevoie, montează partajarea permanent, de exemplu în <code>/mnt/nas</code> (pașii sunt în README.md și docs/NAS-SETUP.md), și alege dosarul de acolo.</p>
      <h3>Caiete și capitole</h3>
      <ul>
        <li>Panoul „Caiete” (<kbd>Ctrl+2</kbd>) arată caietele și capitolele lor; dublu-click sau <kbd>F2</kbd> pe un nume îl redenumește pe loc.</li>
        <li>Trage un capitol ca să-l reordonezi în caiet sau să-l muți în alt caiet. Pe ecran tactil, ține apăsat pe capitol, apoi trage-l.</li>
        <li>„🕓 Adaugă data actualizării” pune în toate capitolele un prim rând <code>*Ultima actualizare: AAAA-LL-ZZ HH:MM:SS*</code> (cursiv în previzualizare), cu data și ora ultimei modificări; cât timp rândul există, ele se reînnoiesc când capitolul se salvează cu text schimbat, iar capitolele noi îl primesc și ele. Același buton, devenit „🕓 Elimină data actualizării”, îl scoate din toate capitolele.</li>
        <li>Ce scrii se salvează automat pe măsură ce tastezi; „Salvează în caiet” (<kbd>Ctrl+S</kbd>) scrie și pe disc, dacă ai ales un folder cu 📁 din bara de sus, apoi trimite doar acest capitol pe Google Drive, dacă ai conectat un cont, și pe NAS, dacă e conectat. Celelalte capitole se sincronizează cu „☁ Sincronizează acum”.</li>
        <li>„☁ Sincronizează acum” (<kbd>Ctrl+Alt+S</kbd>) scrie odată toate capitolele modificate din toate caietele — un punct lângă un nume arată ce nu a fost încă scris pe disc —, preia caietele și capitolele noi din folderul markdown, din Google Drive și de pe NAS și scrie toate capitolele înapoi. Cât lucrează, rândul de lângă buton arată pasul la care a ajuns (de exemplu „Scriu în dosar: 12 din 40”) și fiecare fișier sau dosar schimbat în Google Drive ori pe NAS, cu toată calea lui (de exemplu „☁ NAS: ↑ trimit smb://…/markdown/Caiet/Capitol.md”), cu un cerc care se rotește în fața rândului cât timp sincronizarea lucrează — și la sincronizările care pornesc singure, după salvare; la final apare un mesaj cu ce s-a făcut. La prima pornire pe un dispozitiv nou, aplicația cere întâi dosarul, apoi întreabă dacă aduci datele din cloud.</li>
        <li>„🔗 Conectează Google” leagă contul Google și sincronizează pe loc; „⏏ Deconectează Google” desface legătura. Deschide pagina prin HTTP(S), nu direct ca <code>file://</code>, pentru această funcție.</li>
        <li>Un caiet cu „TODO” în nume capătă un buton ☑ care arată doar capitolele cu o sarcină nebifată; „▣ Doar sarcini” din bara de instrumente face același lucru pentru toate caietele, indiferent de nume, și arată în capitolul deschis doar liniile „- [ ]” nebifate — nu sarcinile terminate, nu restul textului.</li>
      </ul>
      <h3>Formatare</h3>
      <p>Bara de instrumente are bold, italic, titluri, liste, listă de sarcini, cod, tabel, imagine, link, dimensiune font, culoare text și evidențiere. Selectează textul și aplică dimensiunea, culoarea și evidențierea în orice combinație. Primul clic pe butonul de culoare deschide paleta, într-un panou care arată deasupra ei codurile <code>#RRGGBB</code> și <code>hsl(…)</code> ale culorii; un clic pe un cod îl copiază. Al doilea clic pe buton aplică exact culoarea pe care o arată. Butonul <b>A B</b> (sau <kbd>Ctrl+Shift+B</kbd>) pune culoarea aleasă în paleta de text și bold, dintr-o dată. Lipirea unei poze (<kbd>Ctrl+V</kbd>), cu un dosar 📁 ales, o salvează lângă capitol, în <code>markdown/&lt;caiet&gt;/&lt;capitol&gt;/</code>, și scrie în text o legătură către ea: <code>![imagine lipită](&lt;capitol&gt;/img-….png)</code>. Fără dosar, poza intră direct în text, ca imagine încorporată.</p>
      <p>Lista <b>Aa</b> din grupul Instrumente alege mărimea textului din editor și din previzualizare, fără să schimbe fișierul — utilă pe ecranele unde textul apare prea mic. Alegerea se păstrează doar în acest browser; „— Mărimea textului —” revine la mărimea implicită.</p>
      <h3>Ecuații</h3>
      <ul>
        <li>Ecuațiile se scriu în LaTeX: <code>$E = mc^2$</code> în rând, iar <code>$$\\frac{a}{b}$$</code> pe un rând separat, centrată. Pentru mai multe rânduri, scrie <code>$$</code> pe un rând, ecuația dedesubt și încă un <code>$$</code> la sfârșit; merg și <code>\\(…\\)</code>, <code>\\[…\\]</code> și un bloc <code>\`\`\`math</code>. Ecuațiile merg și în titluri, liste și celulele tabelelor.</li>
        <li>Butonul <b>∑ Ecuație</b> pune textul selectat între <code>$</code>; fără selecție inserează un bloc <code>$$</code> cu un exemplu de înlocuit. Se anulează cu un singur <kbd>Ctrl+Z</kbd>.</li>
        <li>Merg fracții <code>\\frac{}{}</code>, <code>\\binom{}{}</code>, radicali <code>\\sqrt{}</code> și <code>\\sqrt[3]{}</code>, puteri <code>x^2</code> și indici <code>a_i</code>, litere grecești <code>\\alpha</code>, sume și integrale <code>\\sum_{i=1}^n</code>, <code>\\int_0^1</code>, limite <code>\\lim_{x \\to 0}</code>, funcții <code>\\sin</code>, <code>\\log</code>, paranteze care cresc <code>\\left( \\right)</code>, <code>\\text{…}</code>, relații, săgeți și semne de mulțimi după nume (<code>\\leq</code>, <code>\\Rightarrow</code>, <code>\\in</code>).</li>
        <li>Mai merg accente (<code>\\hat</code>, <code>\\vec</code>, <code>\\bar</code>, <code>\\overline</code>, <code>\\underbrace</code>), <code>\\overset</code>, <code>\\boxed</code>, <code>\\color{red}{…}</code>, <code>\\not</code>, <code>\\pmod</code>, spațiile <code>\\,</code> <code>\\quad</code>, fonturile <code>\\mathbb{R}</code>, <code>\\mathcal</code>, <code>\\mathbf</code>, <code>\\mathfrak</code>, matrice <code>pmatrix</code>, <code>bmatrix</code>, <code>vmatrix</code>, <code>array</code>, <code>cases</code> și rânduri aliniate cu <code>&amp;</code> și <code>\\\\</code> (<code>aligned</code>). <code>3,14</code> rămâne un singur număr. O comandă necunoscută apare cu roșu, așa cum a fost scrisă.</li>
        <li>Un <code>$</code> urmat de spațiu nu deschide o ecuație, deci „costă $5 sau $10” rămâne text; <code>\\$</code> scrie semnul dolarului. Ecuațiile apar și în „Export HTML”, care folosește fonturile de matematică ale cititorului. Nu merg numerotarea (<code>\\tag</code>), <code>\\newcommand</code> și formulele chimice.</li>
      </ul>
      <h3>Calcule în tabele</h3>
      <ul>
        <li>O celulă care începe cu <code>=</code> este o formulă, ca într-un tabel Excel: previzualizarea arată rezultatul, iar adresa și formula apar când ții mouse-ul pe celulă. Fișierul păstrează formula; „Export HTML” arată rezultatele, iar graficul de deasupra unui tabel cu date citește tot rezultatele.</li>
        <li>Coloanele sunt litere (<code>A</code> e prima), rândurile sunt numere, iar antetul este rândul 1, deci primul rând de date este rândul 2. <code>$A$1</code> e același lucru cu <code>A1</code>. O formulă vede doar tabelul ei.</li>
        <li>Merg <code>+ - * / ^ %</code>, paranteze, <code>&amp;</code> pentru lipit text și comparațiile <code>= &lt;&gt; &lt; &gt; &lt;= &gt;=</code> (și <code>×</code> <code>÷</code> <code>≤</code> <code>≥</code> <code>≠</code>): <code>=B2*C2</code>, <code>=(B2+B3)/2</code>, <code>=B2*19%</code>. Ordinea e cea din Excel, deci <code>=-2^2</code> dă 4. Textul se scrie între ghilimele (<code>"mere"</code>), <code>TRUE</code> și <code>FALSE</code> sunt valori logice.</li>
        <li>Funcții (cu litere mari sau mici): <code>SUM</code>, <code>AVERAGE</code> (sau <code>AVG</code>), <code>MIN</code>, <code>MAX</code>, <code>COUNT</code>, <code>COUNTA</code>, <code>MEDIAN</code>, <code>PRODUCT</code>, <code>ROUND</code>, <code>ROUNDUP</code>, <code>ROUNDDOWN</code>, <code>INT</code>, <code>ABS</code>, <code>SQRT</code>, <code>POWER</code>, <code>MOD</code>, <code>EXP</code>, <code>LN</code>, <code>LOG</code>, <code>PI</code>, <code>IF</code>, <code>IFERROR</code>, <code>AND</code>, <code>OR</code>, <code>NOT</code>, <code>COUNTIF</code>, <code>SUMIF</code>. Argumentele se despart cu <code>,</code> sau <code>;</code>; în formule zecimalele se scriu cu punct.</li>
        <li><code>COUNTIF</code> și <code>SUMIF</code> primesc o condiție ca <code>"&gt;5"</code>, <code>"&lt;&gt;0"</code>, <code>"mere"</code>, un număr sau o dată: <code>=COUNTIF(B2:B9, "&gt;100")</code>, <code>=SUMIF(A2:A9, "mere", C2:C9)</code>.</li>
        <li><code>B2:B5</code> este un interval, <code>B2:D5</code> un dreptunghi; <code>B:B</code> (sau <code>B:D</code>) ia tot ce e scris sub antet în coloană, fără formule, așa că un rând „Total” cu <code>=SUM(B:B)</code> nu se adună pe el însuși și rămâne corect când adaugi rânduri cu <b>⊞+ Rând</b>.</li>
        <li>Numerele din celule pot avea virgulă sau punct și o unitate scurtă (<code>12,5 lei</code>, <code>€ 3</code>, <code>3 kg</code>); <code>20%</code> înseamnă 0,2. Separatorul de mii nu se citește. Dacă numerele din tabel au virgulă, și rezultatele au virgulă.</li>
        <li>Erorile apar cu roșu și trec mai departe în celulele care le folosesc; explicația e în același loc cu formula: <code>#DIV/0!</code> împărțire la zero, <code>#REF!</code> celula nu există în tabel, <code>#NAME?</code> funcție necunoscută, <code>#VALUE!</code> aici trebuie un număr, <code>#NUM!</code> rezultatul nu e un număr, <code>#CIRC!</code> formula se folosește pe ea însăși, <code>#ERR!</code> formula nu poate fi citită. <code>=IFERROR(B2/C2, 0)</code> pune altceva în locul erorii.</li>
        <li><code>\\=</code> la începutul celulei lasă textul așa cum e scris; <code>==</code> și <code>=&gt;</code> rămân text. Nu merg referințe către alt tabel sau alt capitol, <code>VLOOKUP</code> și nume de intervale; căutarea și graful văd formula, nu rezultatul.</li>
      </ul>
      <h3>Date și ore în calcule</h3>
      <ul>
        <li>O celulă cu o dată (<code>2026-12-01</code>, <code>01.12.2026</code>, <code>01/12/2026</code> — ziua întâi —, <code>@2026-12-01 08:30</code>) sau cu o oră (<code>9:00</code>, <code>7:30</code>, <code>51:15</code>, intervalul <code>9:00 - 12:30</code>, care înseamnă 3:30) intră în calcule ca dată sau oră. O zi care nu există (<code>31.02.2026</code>) rămâne text.</li>
        <li>Diferențe: două date dau numărul de zile (<code>=B2-A2</code> → <code>24</code>); două ore sau date cu oră dau ore:minute (<code>8:45</code>, peste o zi <code>32:30</code>). O dată plus un număr înseamnă zile mai târziu (<code>=A2+30</code>); o dată plus o oră dă data cu ora.</li>
        <li>Un număr lângă o dată sau o oră înseamnă zile, ca în Excel; pentru ore adaugă <code>+"2:30"</code> sau <code>+TIME(2,30,0)</code>. O oră înmulțită sau împărțită la un număr rămâne oră (<code>=D2*2</code> → <code>17:00</code>), iar o oră împărțită la o oră dă un număr (<code>="8:00"/"0:30"</code> → 16).</li>
        <li><code>SUM</code> adună ore peste 24 (<code>37:30</code>); <code>AVERAGE</code>, <code>MIN</code>, <code>MAX</code> merg pe ore și pe date. <code>=HOURS(D5)*20</code> transformă orele în număr, pentru plată; <code>MINUTES</code> la fel, în minute (acestea două nu există în Excel). Pentru tura de noapte, <code>=MOD(C2-B2, 1)</code> dă <code>8:00</code> de la 22:00 la 6:00.</li>
        <li>Funcții: <code>TODAY</code>, <code>NOW</code>, <code>DATE(an, lună, zi)</code>, <code>TIME(ore, minute, secunde)</code>, <code>YEAR</code>, <code>MONTH</code>, <code>DAY</code>, <code>HOUR</code>, <code>MINUTE</code>, <code>SECOND</code>, <code>DAYS(sfârșit, început)</code>, <code>DATEDIF(început, sfârșit, "Y")</code> (<code>"Y"</code> ani, <code>"M"</code> luni, <code>"D"</code> zile, <code>"YM"</code> luni peste ani, <code>"MD"</code> zile peste luni, <code>"YD"</code> zile peste ani), <code>EDATE</code> (31 ianuarie + o lună = 28 februarie), <code>EOMONTH</code>, <code>WEEKDAY</code> (<code>WEEKDAY(d, 2)</code>: luni = 1), <code>ISOWEEKNUM</code>, <code>NETWORKDAYS(început, sfârșit, sărbători)</code> și <code>WORKDAY(început, zile, sărbători)</code> — zile lucrătoare, luni–vineri; sărbătorile sunt un interval de celule cu date.</li>
        <li>O dată în formulă se scrie între ghilimele: <code>="2026-12-25"-TODAY()</code>, <code>=IF(B2&gt;"2026-12-10", "târziu", "la timp")</code>, <code>=COUNTIF(A2:A9, "&gt;=2026-12-01")</code>. Rezultatele au forma primei date din tabel (<code>01.12.2026</code> sau <code>2026-12-01</code>). <code>TODAY()</code> se schimbă în fiecare zi; „Export HTML” păstrează valoarea din ziua exportului. Nu merg datele cu numele lunii și cele americane, cu luna întâi.</li>
      </ul>
      <h3>Legături [[wikilink]] și #etichete</h3>
      <ul>
        <li>Scrie <code>[[</code> pentru sugestii de notițe (↑↓ alege, Enter/Tab inserează, Esc renunță), sau folosește butonul ⟦⟧ Notiță / <kbd>Ctrl+Shift+L</kbd>.</li>
        <li><code>[[Notiță]]</code> deschide un capitol; <code>[[Notiță#Secțiune]]</code> sare la un titlu; <code>[[Notiță#^ancoră]]</code> sare la un bloc anume; <code>[[#Secțiune]]</code> leagă în interiorul notiței curente.</li>
        <li><code>![[imagine.png]]</code> încorporează o poză; <code>![[Notiță]]</code> devine un card ce deschide notița.</li>
        <li><code>#etichetă</code> marchează un cuvânt drept etichetă.</li>
        <li>O legătură către o notiță care nu există încă rămâne o legătură — apăsând pe ea se creează capitolul.</li>
      </ul>
      <h3>Graful de cunoștințe</h3>
      <p>Butonul „Graf” sau <kbd>Ctrl+3</kbd> arată notițele ca noduri legate — poți privi doar notița curentă, tot caietul sau tot ce ai scris. Panoul din stânga are Filtre, Grupuri, Afișare și Forțe.</p>
      <h3>Diagrama cauzalității</h3>
      <ul>
        <li>În graf, comutatorul „⇄ Cauzalitate” desenează cuvintele-cheie și ce pe ce influențează, în loc de notițe și legături.</li>
        <li>Scrie relația pe un rând singur: <code>stres -&gt; insomnie -&gt; stres</code>. <code>-&gt;</code> înseamnă „mai mult duce la mai mult”, <code>-|</code> înseamnă „mai mult duce la mai puțin”, iar <code>~&gt;</code> / <code>~|</code> marchează un efect care vine mai târziu.</li>
        <li>Săgeată cu text: <code>Cumpărători -[cumpără]&gt; 1000 acțiuni -[la prețul de]&gt; 102 RON</code>. În previzualizare, <code>-[text]&gt;</code> e o săgeată plină, destul de lungă pentru text, cu textul scris deasupra; <code>-&gt;</code> simplu arată la fel ca înainte.</li>
        <li>Și celelalte săgeți primesc text: <code>-[text]|</code> are o bară la capăt („mai mult duce la mai puțin”), iar <code>~[text]&gt;</code> / <code>~[text]|</code> desenează o linie punctată pentru un efect care vine mai târziu.</li>
        <li>Ca până acum, tot rândul trebuie să fie un lanț, așa că o săgeată în mijlocul unei propoziții rămâne neatinsă. Textul nu poate conține paranteze drepte și are cel mult 64 de caractere.</li>
        <li>Diagrama cauzalității ignoră textul și citește săgeata ca înainte.</li>
        <li>Un lanț care se închide e o buclă: <b>R</b> dacă se amplifică singură (cerc vicios sau virtuos), <b>B</b> dacă se echilibrează. Buclele sunt listate în panou — treci cu mouse-ul peste una ca s-o vezi pe desen, apasă ca s-o fixezi.</li>
        <li>Un cuvânt poate fi scris și ca <code>[[Notiță]]</code> sau <code>#etichetă</code> — diagrama ia cuvântul, previzualizarea păstrează legătura.</li>
      </ul>
      <h3>Trusa de grădină</h3>
      <p>Butonul 🌱 sau <kbd>Ctrl+5</kbd> citește caietul de grădină și scoate din el trei tabele. Scrii ziua ca <code>@22.07.2026</code> și dedesubt ce ai făcut, în limba ta:</p>
      <ul>
        <li><b>Activități</b> — un rând cu un interval devine o activitate cu durată: <code>udat rand 5 in sm 06:02 - 06:30, 250 l apa</code> → Udat, Solar mare, 28 m, 250 l. Litrii se numără doar când rândul spune că sunt apă, așa că „am rămas cu 60 l” nu intră la socoteală.</li>
        <li><b>Recoltă</b> — <code>cules din s1: 340 g vinete, 800 g ardei</code> dă un rând de fiecare plantă, în grame. Merge și scris invers (<code>zucchini 450 g</code>) și fără două puncte (<code>cules din sm 5,3 kg rosii</code>).</li>
        <li><b>Cosit</b> — <code>cosit 4 ture … din gg</code> sau <code>cosit 4 gn</code> numără dățile și turele, pe loc.</li>
      </ul>
      <p>Codurile locurilor (<code>sm</code>, <code>s1</code>, <code>s2</code>, <code>gg</code>, <code>gp</code>, <code>gn</code>, „solar mare”…) și numele plantelor sunt recunoscute cu tot cu sinonime; ce nu e în listă e păstrat așa cum l-ai scris. Filtrezi după dată, loc, plantă sau activitate, grupezi după zi / lună / loc / plantă, iar totalul de jos urmează filtrul — „Până la” pornește de la ziua de azi, deci e totalul de până acum. ⇩ CSV salvează exact ce vezi, iar un clic pe un rând te duce la el în text.</p>
      <h3>Poze și filme dintr-un folder</h3>
      <p>Butonul 📸 sau <kbd>Ctrl+6</kbd> deschide un folder — cu tot cu subfoldere — și citește din fiecare poză și fiecare film ce a scris aparatul în fișier: <b>când</b> a fost făcut și <b>unde</b>. Coloana „Sursa datei” spune de unde vine data: <b>metadate</b> (EXIF la poze, cutiile <code>moov</code> la filme), <b>denumire</b> (data din numele fișierului, când metadatele n-au niciuna) sau <b>fișier</b> (data de pe disc, ultima soluție).</p>
      <ul>
        <li><b>Numele din denumirea fișierului</b> — regula e „ce nu e dată și nu e ceas”: din <code>2024-07-12 Ana la mare.jpg</code> rămâne „Ana la mare”, din <code>IMG_20240712_153000.jpg</code> nu rămâne nimic, iar <code>Casa 12.png</code> își păstrează 12-le.</li>
        <li><b>Locul (^@) din GPS</b> — coordonatele devin un marcaj <code>^@44.4268, 26.1025</code>, deci intră direct pe <b>hartă</b> (🗺).</li>
        <li>Se scrie ca <b>listă</b> (un rând cu <code>@dată</code>, nume și fișier), ca <b>cronologie</b> (<code>#dată - !ce</code>) sau ca <b>tabel</b>. Bifa de pe fiecare rând hotărăște ce intră în text; ⇩ CSV salvează tot ce e pe ecran.</li>
      </ul>
      <h3>Căutare și filtrare</h3>
      <p>🔍 Find, <kbd>Ctrl+4</kbd> sau <kbd>Ctrl+Shift+F</kbd> deschide căutarea: capitol / caiet / tot ce ai scris, cu comutatoarele Aa (majuscule), ⌈ab⌉ (cuvinte întregi), .* (expresie regulată) și ăâ (ignoră diacriticele, activ implicit), plus filtre pe tipul liniei și pe etichete.</p>
      <p>Filtrele din bara de instrumente pot limita caietele și previzualizarea la un responsabil sau la sarcini cu importanța aleasă. „▣ Doar sarcini” păstrează numai liniile de sarcini nebifate.</p>
      <h3>Idee rapidă</h3>
      <p>Butonul 💡 sau <kbd>Ctrl+Alt+I</kbd> deschide o casetă: scrii „Nume capitol: idee” și textul ajunge acolo — sau, fără nume, în caietul „Idei”, la capitolul de azi. Câmpul Capitol pornește cu capitolul deschis; scrie ca să cauți după titlu și alege unul, sau apasă × ca să-l golești. Capitolul ales are întotdeauna prioritate, iar textul intră exact cum l-ai scris. <kbd>Ctrl+Enter</kbd> trimite, <kbd>Esc</kbd> închide.</p>
      <h3>Marcaje de importanță</h3>
      <p><code>!nice</code> 🌱, <code>!important</code> ⭐, <code>!vital</code> 🔥 — din selectul din bară sau <kbd>Ctrl+Alt+1/2/3</kbd> (<kbd>Ctrl+Alt+0</kbd> șterge). Click pe pastilă caută tot ce mai are același marcaj.</p>
      <h3>Starea sarcinilor</h3>
      <p>O sarcină poate fi de făcut (<code>- [ ]</code>), în lucru (<code>- [ ] ~inwork</code>), în așteptare (<code>- [ ] ~onhold</code>), blocată (<code>- [ ] ~blocked</code>) sau terminată (<code>- [x]</code>). Alege starea din bara de instrumente pentru rândul de la cursor sau pentru sarcinile selectate — ori, mai repede, <kbd>Ctrl+Shift+7</kbd> de făcut, <kbd>Ctrl+Shift+8</kbd> în lucru, <kbd>Ctrl+Shift+9</kbd> terminată: un paragraf obișnuit devine sarcină, una existentă își schimbă starea, iar cursorul rămâne pe loc. Panoul ☰ Navigare arată sarcinile sub titlurile lor, cu câte una din fiecare stare; o stare apăsată acolo se ascunde, iar pictograma din fața unei sarcini o duce la starea următoare. Bifa din previzualizare marchează sarcina ca terminată ori o readuce la „de făcut”.</p>
      <p>Butonul ▦ Kanban deschide capitolul curent ca panou de sarcini. Poți alege un capitol, un caiet sau toate caietele, apoi poți căuta, filtra și muta sarcinile între stări. Scrie <code>start@2026-09-24</code> sau <code>end@2026-09-30</code> în sarcină pentru a arăta începutul ori termenul.</p>
      <p>Butonul ▤ Gantt desenează sarcinile din capitolul curent pe zile, inclusiv modificările nesalvate. Pune <code>#1</code> pe o sarcină și <code>$1</code> pe cele care depind de ea; săgețile arată dependențele. Datele <code>start@</code> și <code>end@</code> stabilesc intervalul; o sarcină fără dată apare în ziua de azi. Apasă pe numele unei sarcini ca să ajungi la rândul ei în editor.</p>
      <h3>Responsabil</h3>
      <p><code>&gt;&gt;Nume</code> poate apărea oriunde în text, inclusiv în afara unei sarcini, pentru a marca un responsabil. Forma <code>Nume&gt;&gt; text</code> de la începutul rândului funcționează și ea.</p>
      <h3>Marcajul de dată @dată</h3>
      <p><code>@2026-09-03</code>, <code>@2026-09-03 14:00</code>, <code>@2026-09-03 14:00-15:30</code>, sau un interval de zile cu <code>..</code> — scris oriunde în text. 📅 „Trimite datele” sau <kbd>Ctrl+Alt+D</kbd> trimite marcajele din capitolul (sau fișierul) deschis către pagina Calendar; ce ai trimis din alte capitole rămâne acolo. 📆 Calendar, de lângă el, deschide pagina.</p>
      <h3>Durate din intervale orare</h3>
      <p>Un interval ca <code>9:21 - 9:34</code> sau <code>09:21-9:34</code> (cu sau fără spații în jurul lui „-”) primește în previzualizare durata lui, „⏱ 13 min”. La sfârșitul fiecărei secțiuni — înaintea titlului următor sau la capătul textului — apare „Timp total”, suma duratelor din secțiune. Un interval care trece de miezul nopții (<code>23:30-0:15</code>) se socotește corect; orele dintr-un <code>@date</code> nu intră în total.</p>
      <h3>Semnele ≥ și ≤</h3>
      <p><code>&gt;=</code> și <code>&lt;=</code> apar în previzualizare și în diagrame ca <b>≥</b> și <b>≤</b>; în editor textul rămâne cum l-ai scris. În <code>\`cod\`</code>, în blocurile de cod și în adresele linkurilor rămân neschimbate.</p>
      <h3>Marcajul de loc ^@</h3>
      <p><code>^@Castelul Peleș</code>, <code>^@Strada Lipscani 12, București</code> sau <code>^@44.4268, 26.1025</code> — un nume, o adresă sau coordonate, scrise până la capătul rândului. După <code>|</code> poți adăuga o notă, iar un <code>#etichetă</code> încheie adresa și rămâne al rândului.</p>
      <p>Cât scrii un loc, sub el apare o fereastră mică: <kbd>Enter</kbd> (sau 🔎) caută propuneri, un clic pe una o arată pe hartă, iar <b>OK</b> îi scrie coordonatele după nume — <code>^@Castelul Peleș (45.35998, 25.54264)</code> — și locul rămâne legat de punctul acela de pe hartă. <kbd>↑</kbd><kbd>↓</kbd> și <kbd>Enter</kbd> aleg de la tastatură, <kbd>Esc</kbd> închide. Ca să alegi alt punct, șterge paranteza.</p>
      <p>Butonul 🗺 Hartă, la dreapta de 📆 Calendar, (sau <kbd>Ctrl+Alt+M</kbd>) deschide pagina Hartă cu locurile capitolului, așezate pe straturi după titlul de deasupra fiecăruia. Un clic pe un loc din previzualizare deschide Harta direct acolo.</p>
      <h3>Cronologie</h3>
      <ul>
        <li>Un rând scris <code>#1969 - !Primul om pe Lună</code> e un reper: <code>#</code> deschide data, <code>!</code> deschide ce s-a întâmplat, iar <code>-</code> dintre ele le leagă.</li>
        <li>Rândurile puse unul sub altul sunt o singură cronologie — un desen SVG cu un punct pentru fiecare reper, așezat acolo unde îi cade data între prima și ultima, și lista de dedesubt, numerotată la fel.</li>
        <li>Data poate fi an, lună sau zi: <code>#1969</code>, <code>#2026-09</code>, <code>#2026-09-21</code>, <code>#21.09.2026</code>.</li>
        <li>După <code>!</code> scrii text, o poză — <code>![lună](luna.png)</code> — sau o legătură — <code>![Apollo 11](https://nasa.gov)</code>. Aceeași formă; unde duce spune ce e.</li>
        <li>Butonul ⏳ Cronologie din bară scrie trei rânduri peste care poți scrie ale tale.</li>
      </ul>
      <h3>Grafice din tabele</h3>
      <ul>
        <li>Un tabel cu date în prima coloană și numere în celelalte primește deasupra un grafic cu linii: o linie pentru fiecare coloană de numere (până la cinci).</li>
        <li>Datele se scriu <code>2026-11-08</code>, <code>08.11.2026</code> sau <code>2026-11</code>; rândurile pot fi în orice ordine. Numerele pot avea virgulă sau punct și o unitate scurtă: <code>89,7 kg</code>.</li>
        <li>Coloanele cu text sunt note: apar lângă punct. O celulă goală sare punctul.</li>
        <li>Butonul <b>⊞+ Rând</b> (lângă „Stare sarcină”, și pe telefon; apare doar când capitolul are un tabel) adaugă un rând cu data și ora de acum: sub rândul cu cursorul sau, dacă cursorul nu e în tabel, după ultimul rând al tabelului. Data și ora se scriu ca în celelalte rânduri (de exemplu <code>@2026-11-13 10:28</code>), iar cursorul ajunge în prima celulă goală.</li>
        <li>Treci cu mouse-ul sau atinge graficul: se arată punctul cel mai apropiat, cu data, valoarea și nota. Cu <kbd>Tab</kbd> ajungi la grafic, iar <kbd>←</kbd> <kbd>→</kbd> <kbd>Home</kbd> <kbd>End</kbd> trec de la un punct la altul.</li>
      </ul>
      <h3>Diagrame</h3>
      <ul>
        <li>Butonul ◇ Diagramă deschide un editor pe tot ecranul pentru o <b>schemă logică</b>, o <b>hartă mentală</b>, o <b>diagramă de secvență</b>, <b>carduri</b> sau <b>lumânări</b> bursiere; „Inserează în notă” scrie diagrama ca bloc de text în capitol. <code>✎ Editează</code> sau dublu-clic pe desenul din previzualizare o redeschide.</li>
        <li>Schemă logică: <code>\`\`\`flow</code>, apoi rânduri ca <code>start: pill 40,40 160x60 | Început</code>, <code>pas: rect | Pas</code>, <code>start -> pas | da</code> (<code>-></code> săgeată, <code>--></code> punctată, <code>--</code> linie, <code>&lt;-></code> dublă).</li>
        <li>Hartă mentală: <code>\`\`\`mindmap</code>, apoi o listă indentată — <code>Idee</code>, <code>&nbsp;&nbsp;Ramura 1</code>, <code>&nbsp;&nbsp;&nbsp;&nbsp;Detaliu</code>. Așezarea e automată.</li>
        <li>În schemă: <kbd>V</kbd> selectează, <kbd>A</kbd> conector, <kbd>R</kbd> dreptunghi, <kbd>D</kbd> decizie, <kbd>E</kbd> elipsă, <kbd>T</kbd> text; <kbd>F2</kbd>/<kbd>Enter</kbd> sau dublu-clic scrie eticheta; <kbd>Del</kbd> șterge.</li>
        <li>Transformă forma selectată: trage-o ca s-o muți sau mut-o cu săgețile (<kbd>Shift</kbd>: câte 1 px); trage de un colț ca s-o scalezi (<kbd>Shift</kbd> păstrează proporțiile); câmpurile X, Y, L, Î o așază exact, iar ⊖ / ⊕ o micșorează sau o măresc din centru.</li>
        <li>În harta mentală: <kbd>Tab</kbd> copil, <kbd>Enter</kbd> frate, <kbd>F2</kbd> redenumește, săgețile mută selecția, <kbd>Del</kbd> șterge ramura.</li>
        <li>Punctele de conectare: selectează o formă sau un nod și trage din unul din cele 8 puncte; lăsat pe un punct, capătul rămâne prins acolo (<code>ask.e -> end.nw</code>), lăsat pe corp e automat. Capetele unei săgeți selectate se pot muta.</li>
        <li>Harta mentală e liberă: trage un nod și ramura lui vine cu el (<code>{140,-80 #C4643C}</code> în text); o culoare aleasă e doar a nodului; <code>↺ Aranjare automată</code> le readuce pe toate.</li>
        <li>Diagramă de secvență: <code>\`\`\`sequence</code>, apoi <code>participant Ana</code>, <code>Ana -> Bogdan | trimite</code>, <code>Bogdan --> Ana | răspunde</code> (punctată), <code>note Bogdan | text</code>. Pașii se numerotează singuri. În editor: clic pe un participant, mesaj sau notă ca să-l rescrii; trage un participant ca să-i schimbi locul; trage de pe o linie de viață pe alta ca să adaugi un mesaj; <b>+ Participant</b>, <b>+ Mesaj</b>, <b>+ Notă</b> adaugă elemente; la un mesaj selectat alegi De la / Către, săgeata plină sau punctată, ⇄ sensul și ↑ ↓ ordinea; Del șterge.</li>
        <li>Un rând al unei forme scris ca lanț cauză-efect — <code>stres -&gt; insomnie</code>, <code>efort ~| oboseală</code>, <code>Cumpărători -[cumpără]&gt; acțiuni</code> — se desenează în formă, cu cuvintele-cheie și săgețile dintre ele, în toate diagramele.</li>
        <li><b>Carduri</b> (<code>\`\`\`cards</code>): casete colorate cu text, tabele, câmpuri și calcule — vezi „Carduri” și „Calcule în carduri” mai jos.</li>
        <li><b>Lumânări</b> (<code>\`\`\`candles</code>): lumânări bursiere cu părțile lor numite — vezi „Lumânări” mai jos.</li>
        <li><code>⤓ SVG</code> / <code>⤓ PNG</code> descarcă diagrama pe fond alb, din editor sau de pe desenul din previzualizare.</li>
        <li><b>Margine</b> din bara editorului alege spațiul (în px) dintre desen și chenarul lui din previzualizare: un număr mic strânge chenarul pe desen și îl lasă mai mare. Se scrie în bloc ca <code>%% margin: 4</code>; câmpul gol revine la spațiul obișnuit. În editor, chenarul punctat arată unde va fi chenarul din previzualizare.</li>
        <li>Butonul ✏ Schiță deschide Mazgaleste: alegi mărimea canvasului (presetată sau lățime × înălțime), desenezi cu toate uneltele paginii, apoi „↩ În Markdown” aduce desenul înapoi în capitol, ca imagine, unde era cursorul; cu un dosar 📁 ales, desenul se salvează ca fișier lângă capitol, iar în text rămâne doar legătura, ca la o imagine lipită. Pe orice imagine din previzualizare apare ✎: deschide Mazgaleste cu imaginea aceea, iar „↩ În Markdown” o înlocuiește cu desenul; dacă imaginea e un fișier din dosar, fișierul e suprascris.</li>
        <li>În ambele: <kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Shift+Z</kbd> anulare și refacere în diagramă, rotița mărește, două degete fac zoom, <kbd>Esc</kbd> renunță.</li>
      </ul>
      <h3>Carduri</h3>
      <p>Casete colorate puse una lângă alta — o etichetă mică sus, un titlu, text, ecuații, tabele, câmpuri în care scrii și rezultate calculate. Textul rămâne text: îl găsești cu căutarea paginii (🔍) și cu cea a browserului și îl poți selecta și copia.</p>
      <ul>
        <li>Le deschizi din <b>◇ Diagramă</b> → <b>Carduri</b>: în stânga vezi cardurile, în dreapta textul lor, care se redesenează cât scrii. <b>Exemplu…</b> pune un model gata făcut (carduri alăturate, tabele comparative sau calculator) și se anulează cu <kbd>Ctrl+Z</kbd>. „Inserează în notă” scrie un bloc <code>\`\`\`cards</code> în capitol; îl poți scrie și direct în editor. <code>✎ Editează</code>, sub carduri, le redeschide; dublu-clicul doar selectează un cuvânt. Lângă text, butonul <b>A</b> colorează textul selectat, iar <b>A B</b> (sau <kbd>Ctrl+Shift+B</kbd>) pune culoarea aleasă și bold, dintr-o dată; <kbd>Ctrl+B</kbd> face bold — ca în bara notei.</li>
        <li><code>card bid #green solid wide | Cumpărători</code> începe un card. Toate părțile sunt opționale: un nume (<code>bid</code>, pentru calcule), o culoare — <code>#green</code> <code>#red</code> <code>#amber</code> <code>#yellow</code> <code>#blue</code> <code>#violet</code> <code>#teal</code> <code>#gray</code> <code>#navy</code> <code>#olive</code> sau orice <code>#RRGGBB</code> —, <code>solid</code> (cardul plin, cu text deschis sau închis, după culoare), <code>wide</code> (pe tot rândul), iar după <code>|</code> eticheta mică de sus.</li>
        <li>În card: <code># Titlu</code> (<code>##</code> și <code>###</code> mai mici), rânduri de text cu <code>**bold**</code>, <code>*italic*</code>, legături și ecuații <code>$x^2$</code> — fiecare rând rămâne rând, iar un rând gol începe un paragraf nou. <code>&gt; text</code> face o casetă de notă, <code>- text</code> o listă, <code>---</code> o linie, iar <code>$$…$$</code> pe un rând o ecuație centrată.</li>
        <li>Tabel: primul rând e capul, colorat cu culoarea cardului; rândul <code>|---|---:|</code> e opțional (<code>---:</code> aliniază la dreapta, <code>:---:</code> la centru); <code>!|</code> la începutul unui rând îl evidențiază. Coloanele cu numere se aliniază singure la dreapta, iar un card care are doar un tabel îl arată până la margini.</li>
        <li><code>%% columns: 3</code> fixează numărul de coloane; altfel intră câte încap, iar în previzualizarea îngustă cardurile vin unul sub altul. Textul de dinaintea primului <code>card</code> face un card fără titlu.</li>
      </ul>
      <h3>Calcule în carduri</h3>
      <ul>
        <li><code>input n = 20 | Număr acțiuni</code> — un câmp în care poți scrie; numărul din text e cel de pornire. Cât scrii în câmp, toate rezultatele blocului se recalculează pe loc, iar nota nu se schimbă. <b>↺ Resetează</b> pune câmpurile cardului înapoi la valorile din text. Merge virgula sau punctul (<code>49,80</code>).</li>
        <li><code>let mid = (bid + ask) / 2</code> — un nume calculat, care nu apare pe card.</li>
        <li><code>value cost = n * ask : lei #FB7185 | Cost | notă</code> — un nume calculat arătat într-o casetă: eticheta, rezultatul mare (în culoarea dată) și o notă mică. Casetele de pe rânduri vecine stau una lângă alta.</li>
        <li><code>tile #blue | Etichetă | {=a} ({=b : %}) | notă</code> — o casetă cu orice text în locul rezultatului mare.</li>
        <li><code>{=n * ask : lei}</code> scrie un rezultat oriunde în text: în titluri, etichete, note, liste, celule. Formatul vine după un spațiu și <code>:</code> — <code>: lei</code> dă <code>1.020,00 lei</code>, <code>: 1</code> o zecimală, <code>: %</code> un procent (<code>0,0235</code> → <code>2,35%</code>), <code>: 0 buc</code> fără zecimale; fără format, numărul apare cât e de lung. Numerele se scriu ca în limba paginii (<code>1.020,00</code> în română, <code>1,020.00</code> în engleză), negativele cu <code>−</code>.</li>
        <li>Formulele sunt cele din tabele: <code>+ - * / ^ %</code>, comparații, <code>SUM</code>, <code>AVERAGE</code>, <code>MIN</code>, <code>MAX</code>, <code>ROUND</code>, <code>IF</code>, <code>IFERROR</code>, datele și orele. Numele se scriu cu litere fără diacritice, cifre și <code>_</code>; literele mari sau mici nu contează.</li>
        <li>Într-un tabel din card, o celulă <code>=B2*C2 : lei</code> e o formulă (antetul e rândul 1) și poate folosi și nume (<code>=D2*(1+tva)</code>). Din alt loc, tabelul cardului cu numele <code>bids</code> se citește ca <code>bids.B2</code> (o celulă), <code>bids.B2:B4</code> (un interval) sau <code>bids.B</code> (coloana B sub antet, fără formule): <code>{=asks.B2 - bids.B2 : lei}</code>, <code>{=AVERAGE(bids.B) : lei}</code>.</li>
        <li>Ținând mouse-ul pe un rezultat îi vezi formula. Erorile apar cu roșu, cu explicația la mouse: <code>#NAME?</code> nume necunoscut, <code>#CIRC!</code> se folosește pe sine, <code>#DIV/0!</code> împărțire la zero, <code>#REF!</code> celulă sau tabel care nu există, <code>#ERR!</code> formula nu poate fi citită.</li>
        <li>„Export HTML” păstrează cardurile cu valorile din text; câmpurile nu se mai pot schimba acolo. Nu merg: mutarea cardurilor cu mouse-ul, carduri în carduri, <code>{=…}</code> în interiorul unei ecuații, descărcarea ca SVG/PNG.</li>
      </ul>
      <p>Exemplul 1 — trei carduri alăturate (ca o explicație „Bid / Ask / Spread”):</p>
      <pre>\`\`\`cards
card bid #green | Cumpărători / Cerere
# BID
Cel mai mare preț pe care îl plătește un cumpărător **acum**.
Dacă apeși **Vinde la piață**, vinzi la Bid.

card ask #red | Vânzători / Ofertă
# ASK
Cel mai mic preț cerut de un vânzător **acum**.

card spread #amber | Diferența (Ask − Bid)
# SPREAD
Regula de bază: **Ask &gt; Bid** mereu.
\`\`\`</pre>
      <p>Exemplul 2 — două tabele comparative și un calcul între ele:</p>
      <pre>\`\`\`cards
card bids #059669
| Cumpărători (BID) | Preț |
|---|---:|
!| 3 acțiuni (cel mai bun Bid) | 9,90 lei |
| 10 acțiuni | 9,80 lei |
| 25 acțiuni | 9,50 lei |

card asks #E11D48
| Vânzători (ASK) | Preț |
|---|---:|
!| 4 acțiuni (cel mai ieftin Ask) | 10,00 lei |
| 12 acțiuni | 10,10 lei |
| 30 acțiuni | 10,50 lei |

card #amber wide | Calculat din cele două tabele
Spread: **{=asks.B2 - bids.B2 : lei}**
Bid mediu: {=AVERAGE(bids.B) : lei} · Ask mediu: {=AVERAGE(asks.B) : lei}
\`\`\`</pre>
      <p>Exemplul 3 — un calculator: scrie în câmpuri și rezultatele se schimbă pe loc:</p>
      <pre>\`\`\`cards
card sim #navy solid wide | Simulator interactiv
# Exemplu numeric: Acțiunea fictivă ABC
---
input bid = 49.80 | Preț BID (lei)
input ask = 51.00 | Preț ASK (lei)
input n = 20 | Număr acțiuni
let mid = (bid + ask) / 2
value spread = ask - bid : lei #FACC15 | Spread | {=spread / ask : %} din Ask
value buy = n * ask : lei #FB7185 | Cumpărare la Ask | {=n} × {=ask : lei}
value sell = n * bid : lei #34D399 | Vânzare la Bid | Pierdere: {=sell - buy : lei}
&gt; **Ordin limită** la mijloc (**{=mid : lei}**): plătești **{=n * mid : lei}**,
&gt; economisești {=buy - n * mid : lei}.
$$\\text{economie} = n \\cdot \\left(ask - \\frac{bid + ask}{2}\\right)$$
\`\`\`</pre>
      <p>Exemplul 4 — formule în tabel, cu un nume și un total folosit în text:</p>
      <pre>\`\`\`cards
card cos #blue | Coș de cumpărături
let tva = 19%
| Produs | Cantitate | Preț | Total |
|---|---:|---:|---:|
| Mere | 3 | 2,50 | =B2*C2 : lei |
| Pere | 2 | 4 | =B3*C3 : lei |
| Total | | | =SUM(D2:D3) : lei |
Cu TVA: **{=cos.D4 * (1 + tva) : lei}**
\`\`\`</pre>
      <h3>Lumânări</h3>
      <p>Lumânări bursiere (deschidere, maxim, minim, închidere), cu părțile lor numite și săgeți către ele, niveluri de preț și o axă — pentru lecții de trading sau un grafic scurt.</p>
      <ul>
        <li>Le deschizi din <b>◇ Diagramă</b> → <b>Lumânări</b>: desenul în stânga, textul în dreapta. <b>Exemplu…</b> pune un model (părțile unei lumânări, un grafic de preț, forme de lumânări); <kbd>Ctrl+Z</kbd> îl retrage.</li>
        <li>O lumânare pe rând: <code>nume | valori | părți</code>. Valorile sunt <code>D M m Î</code> (deschidere, maxim, minim, închidere — patru numere) sau o formă: <code>creștere</code>, <code>scădere</code>, <code>doji</code>, <code>ciocan</code>, <code>stea</code> (și în engleză: bull, bear, hammer, star). Închiderea peste deschidere face lumânarea verde, sub ea roșie.</li>
        <li>Părțile, despărțite prin virgulă: <code>maxim</code>, <code>minim</code>, <code>deschidere</code>, <code>închidere</code>, <code>corp</code>, <code>sus</code> (fitilul superior), <code>jos</code> (fitilul inferior), sau mai multe deodată: <code>toate</code>, <code>fitile</code>, <code>prețuri</code>. Merg și cuvintele englezești (high, low, open, close, body, upper, lower, all, wicks, prices).</li>
        <li>Textul tău pentru o parte: <code>închidere=Preț de închidere {v}</code> — <code>{v}</code> pune valoarea, <code>\\n</code> trece pe rândul următor. <code>valori</code> scrie prețul după fiecare nume; <code>stânga</code> / <code>dreapta</code> alege partea pe care stau numele (prima lumânare le are în stânga, celelalte în dreapta).</li>
        <li><code>title Text</code> — titlul de sus; <code>level 108 | Rezistență</code> — o linie punctată la acel preț (<code>level 96 #3B82F6 | Suport</code> o colorează); <code>axis</code> — axa prețurilor în stânga, iar numele lumânărilor trec dedesubt, ca datele unui grafic; <code>colors #16A34A #DC2626</code> — culorile pentru creștere și scădere.</li>
        <li>Cu mâna, în editor: un clic pe o lumânare, un nume, un nivel sau titlu o alege. <b>Trage</b> un nume ca să-l muți (se scrie <code>închidere@12:-8</code>), punctele de pe lumânarea aleasă ca să schimbi maximul, minimul, deschiderea sau închiderea, un nivel ca să-i schimbi prețul, o lumânare de-a lungul rândului ca s-o muți. Butoanele <b>Maxim … Fitil jos</b> arată sau ascund părțile pe lumânarea aleasă (sau pe toate, dacă nu e aleasă niciuna); bara mai are <b>+ Lumânare</b>, <b>+ Nivel</b>, <b>Axă</b>, titlul, culorile, numele și valorile lumânării alese. <kbd>Del</kbd> șterge ce e ales (un nume doar îl ascunde), <kbd>Esc</kbd> oprește o tragere.</li>
        <li>Un rând neînțeles nu se desenează și apare în nota de sub desen. ⤓ SVG / ⤓ PNG, <b>Margine</b> și ⤢ Încadrează merg ca la celelalte diagrame.</li>
      </ul>
      <pre>\`\`\`candles
title Componentele unei lumânări
Lumânare de creștere | creștere | toate
Lumânare de scădere | 80 100 0 35 | maxim, minim, închidere=Închidere {v}, corp
\`\`\`</pre>
      <h3>Anulare / Refă</h3>
      <p><kbd>Ctrl+Z</kbd> anulează, <kbd>Ctrl+Shift+Z</kbd> sau <kbd>Ctrl+Y</kbd> reface — un istoric propriu al editorului, separat de cel al browserului, care ține pasul cu orice acțiune din bară.</p>
      <h3>Import / Export</h3>
      <p>„Import DOCX” aduce un Word ca markdown; „Export HTML” scrie o pagină de sine stătătoare, cu buton de copiere pe blocurile de cod.</p>
      <h3>Dictare vocală</h3>
      <p>Iconița 🎙 din bară transcrie vorbirea direct la cursor, folosind setările din pagina „Caiet vocal”.</p>
      <p>Limba vorbită — română sau engleză — este detectată singură și textul nu este niciodată tradus (cu excepția dictării din browser, care folosește limba aleasă în Caiet vocal).</p>
      <h3>Scurtături</h3>
      <p>
        <kbd>Ctrl+S</kbd> salvează în caiet · <kbd>Ctrl+Shift+S</kbd> exportă fișier · <kbd>Ctrl+Alt+S</kbd> sincronizează acum (salvează tot ce s-a modificat) ·
        <kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Shift+Z</kbd> / <kbd>Ctrl+Y</kbd> anulare/refă ·
        <kbd>Ctrl+B</kbd> bold · <kbd>Ctrl+Shift+B</kbd> culoarea din paleta de text + bold · <kbd>Ctrl+I</kbd> italic · <kbd>Ctrl+K</kbd> link · <kbd>Ctrl+Shift+K</kbd> bloc de cod ·
        <kbd>Ctrl+Shift+1..6</kbd> titluri H1-H6 · <kbd>Ctrl+Shift+7/8/9</kbd> sarcină de făcut / în lucru / terminată ·
        <kbd>Ctrl+Shift+.</kbd> / <kbd>Ctrl+Shift+,</kbd> următorul / precedentul titlu sau sarcină (în editor, previzualizare și navigare) ·
        <kbd>Ctrl+Enter</kbd> / <kbd>Ctrl+Shift+Enter</kbd> rând gol după/înainte · <kbd>Alt+↑/↓</kbd> mută rândul · <kbd>Ctrl+Alt+↑/↓</kbd> adaugă un cursor deasupra/dedesubt, <kbd>Alt+Click</kbd> adaugă (sau scoate) un cursor acolo unde dai clic, pentru editare în mai multe locuri deodată (<kbd>Esc</kbd> revine la un cursor) ·
        <kbd>Ctrl+L</kbd> selectează rândul (apasă din nou pentru paragraf) · <kbd>Ctrl+Shift+/</kbd> selectează și copiază tot blocul până la următorul titlu sau sarcină, fără marcajele de început ·
        <kbd>Ctrl+\\</kbd> doar sursa → doar previzualizarea → amândouă ·
        <kbd>Ctrl+1</kbd> navigare · <kbd>Ctrl+2</kbd> caiete · <kbd>Ctrl+4</kbd> / <kbd>Ctrl+Shift+F</kbd> căutare · <kbd>Ctrl+3</kbd> graf · <kbd>Ctrl+5</kbd> grădină · <kbd>Ctrl+6</kbd> poze ·
        <kbd>Ctrl+Shift+L</kbd> legătură [[notiță]] ·
        <kbd>Ctrl+Alt+I</kbd> idee rapidă · <kbd>Ctrl+Alt+D</kbd> trimite datele în calendar · <kbd>Ctrl+Alt+M</kbd> hartă ·
        <kbd>Ctrl+Alt+1/2/3</kbd> importanță (<kbd>Ctrl+Alt+0</kbd> șterge) ·
        <kbd>F2</kbd> redenumește caietul/capitolul selectat · <kbd>Esc</kbd> închide fereastra deschisă.
      </p>
      <p>Linia dintre sursă și previzualizare se poate trage ca să lărgești un panou; trasă până la margine, ascunde panoul de acolo, iar dublu clic pe ea revine la jumătăți egale. Săgețile <kbd>‹</kbd> <kbd>›</kbd> de pe linie o mută într-o parte sau alta, iar <kbd>⤢</kbd> din capul unui panou lasă doar acel panou (<kbd>◫</kbd> le arată din nou pe amândouă). Alegerea este ținută minte.</p>
      <p>Pe telefon și tabletă, cât timp un câmp de text are cursorul, deasupra tastaturii apare o bară cu <kbd>Ctrl</kbd>, <kbd>Shift</kbd>, <kbd>Alt</kbd>, tastele <kbd>:</kbd> <kbd>-</kbd> <kbd>_</kbd> și săgețile <kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd>. Atinge o tastă de comandă, apoi litera sau cifra de pe tastatura telefonului: <kbd>Ctrl</kbd> și apoi <kbd>B</kbd> face aldin. O atingere ține tasta pentru o singură apăsare, două atingeri o lasă apăsată până o atingi din nou. <kbd>Shift</kbd> + săgeți extinde selecția; ține apăsat pe o săgeată ca să se repete. Tastele sunt ascunse la început: atinge <kbd>▴</kbd> ca să le arăți și <kbd>▾</kbd> ca să le ascunzi; alegerea este ținută minte.</p>
    `
  },
  en:{
    newFileBtn:"New", openFileBtn:"Open .md", importDocxBtn:"Import DOCX",
    exportHtmlBtn:"Export HTML",
    headingDefault:"— Heading —", headingH1:"H1 — Title", headingH2:"H2 — Section", headingH3:"H3 — Sub-section",
    undoBtn:"↶ Undo", undoTip:"Undo the last change (Ctrl+Z)",
    redoBtn:"↷ Redo", redoTip:"Redo the undone change (Ctrl+Shift+Z or Ctrl+Y)",
    boldTip:"Bold", italicTip:"Italic",
    listTip:"Unordered List", listBtn:"≡ List", orderedListTip:"Ordered List", orderedListBtn:"№ Ordered",
    todoListTip:"To-do List", todoListBtn:"☐ Todo", toggleTodoTip:"Mark/unmark as done", toggleTodoBtn:"☑ Toggle Done",
    taskStatusTip:"Set the status of the task at the caret or selected tasks (Ctrl+Shift+7 to do · 8 in work · 9 done)",
    taskStatusDefault:"— Task status —", taskStatusTodo:"☐ To do", taskStatusInwork:"◐ In work",
    taskStatusOnhold:"Ⅱ On hold", taskStatusBlocked:"⛔ Blocked", taskStatusDone:"☑ Done",
    taskStatusTodoTip:"To do — Ctrl+Shift+7", taskStatusInworkTip:"In work — Ctrl+Shift+8", taskStatusDoneTip:"Done — Ctrl+Shift+9",
    filterTaskStatusDefault:"— All task states —", filterTaskStatusTip:"Show only chapters with tasks in the selected state",
    filterAllTodoBtn:"▣ Tasks only", filterAllTodoTip:"Show only chapters with an unchecked box (“- [ ]”), across every workbook, and in the open chapter only the unchecked lines",
    impTip:"Show only tasks with the selected importance across all workbooks",
    impInsertTip:"Insert an importance marker at the cursor",
    tableRowBtn:"⊞+ Row", tableRowModeTip:"Where the new row goes", tableRowCursor:"+ row after cursor", tableRowHeading:"+ row after heading", tableRowEnd:"+ row at end of table", tableRowTip:"Add a row with the current date and time below the row at the cursor or, with the cursor outside the table, after the last row",
    tableRowNone:"There is no table in the chapter",
    impInsertDefault:"— Importance markers —",
    impInsertNice:"🌱 !nice", impInsertImportant:"⭐ !important", impInsertVital:"🔥 !vital",
    responsibleAll:"— All responsibles —", responsibleTip:"Show only chapters and lines assigned to the selected responsible",
    impDefault:"— All importance —",
    impNiceOpt:"🌱 Nice to have", impImportantOpt:"⭐ Important", impVitalOpt:"🔥 Vital",
    impNice:"Nice to have", impImportant:"Important", impVital:"Vital",
    impFindTip:"Find everything marked this way",
    lblSize:"Size", sizeDefault:"— Font Size —",
    textSizeDefault:"Aa — Text size —", textSizeTip:"Text size in the editor and the preview (this browser only)",
    linkTip:"Insert hyperlink (Ctrl+K)", linkBtn:"🔗 Link", imageBtn:"⬛ Image",
    colorBoldTip:"Text color + bold (Ctrl+Shift+B)", textColorTip:"Color selected text",
    copyColorTip:"Copy color code", colorCopied:c => `Copied: ${c}`, colorCopyFailed:c => `Could not copy ${c}.`,
    highlightColorTip:"Highlight selected text",
    tableTip:"Insert table", tableBtn:"⊞ Table",
    codeTip:"Insert code block (Ctrl+Shift+K)", codeBtn:"⟨/⟩ Code",
    mathTip:"Insert an equation: $…$ in the line, $$…$$ on its own line", mathBtn:"∑ Equation",
    calcErrDiv:"division by zero", calcErrRef:"the cell is not in the table", calcErrName:"unknown function or name", calcErrValue:"a number is needed here", calcErrNum:"the result is not a number", calcErrCirc:"the formula uses itself", calcErrSyntax:"the formula cannot be read",
    timelineTip:"Insert a timeline (#date - !what happened)", timelineBtn:"⏳ Timeline",
    chartAria:"Chart", chartLast:"last", chartMin:"min", chartMax:"max",
    dgKindSequence:"Sequence", dgColorAuto:"↺ Branch colour", dgAutoLayout:"↺ Auto layout",
    dgKindCards:"Cards", cdTpl:"Example…", cdTplTip:"Replace the text with an example (can be undone)",
    cdTplCardsName:"Cards side by side", cdTplTableName:"Comparison tables", cdTplCalcName:"Calculator",
    cdReset:"↺ Reset", cdResetTip:"Put the fields back to the values written in the block",
    cdEditTip:"Open these cards in the editor",
    dgKindCandles:"Candlesticks", ckHigh:"High", ckLow:"Low", ckOpen:"Opening Price", ckClose:"Closing Price", ckBody:"Body",
    ckUpper:"Upper Wick/\nShadow", ckLower:"Lower Wick/\nShadow",
    ckAdd:"+ Candle", ckAddLevel:"+ Level", ckAxis:"Axis", ckTitle:"Title", ckName:"Name",
    ckUpTip:"Colour of rising candles", ckDownTip:"Colour of falling candles",
    ckChipsTip:"Show or hide the parts — on the chosen candle, or on all",
    ckChipHigh:"High", ckChipLow:"Low", ckChipOpen:"Open", ckChipClose:"Close", ckChipBody:"Body",
    ckChipUpper:"Upper wick", ckChipLower:"Lower wick", ckChipValues:"Values",
    ckColorTip:"Colour of this candle", ckColorAutoTip:"Colour by rising / falling",
    ckSideAuto:"Names: auto", ckSideLeft:"Names: left", ckSideRight:"Names: right",
    ckText:"Text (empty = default)", ckPosReset:"↺ Position", ckPosResetTip:"Put the name back in its place",
    ckLevelPrice:"Price", ckLevelLabel:"Label", ckLevelColor:"Level colour",
    ckTplAnatomyName:"Parts of a candle", ckTplSeriesName:"Price chart", ckTplShapesName:"Candle shapes",
    ckTplAnatomy:["title Candlestick Components", "Bullish Candlestick | bull | all", "Bearish Candlestick | bear | all"].join("\n"),
    ckTplSeries:["title ABC shares — one week", "axis", "level 108 | Resistance", "level 96 #3B82F6 | Support",
      "Mon | 100 104 98 103", "Tue | 103 106 101 102", "Wed | 102 103 96 97", "Thu | 97 101 95 100 | close=Close {v}, right", "Fri | 100 107 99 106"].join("\n"),
    ckTplShapes:["title Candle shapes", "Doji | doji | high, low", "Hammer | hammer | lower=Long lower\\nwick",
      "Shooting star | star | upper=Long upper\\nwick", "Bullish | bull", "Bearish | bear"].join("\n"),
    cdTplCards:["card bid #green | Buyers / Demand", "# BID", "The highest price a buyer in the market is willing to pay **now**. If you press **Sell at market**, you sell at the Bid.", "",
      "card ask #red | Sellers / Supply", "# ASK", "The lowest price a seller in the market asks **now**. If you press **Buy at market**, you buy at the Ask.", "",
      "card spread #amber | The difference (Ask − Bid)", "# SPREAD", "The basic rule: **Ask > Bid**, always. The gap between them is the “invisible cost” of crossing the market at once."].join("\n"),
    cdTplTable:["card bids #059669", "| Buyers (BID — Demand) | Price, falling |", "|---|---:|", "!| 3 shares (best Bid) | 9.90 lei |", "| 10 shares | 9.80 lei |", "| 25 shares | 9.50 lei |", "",
      "card asks #E11D48", "| Sellers (ASK — Supply) | Price, rising |", "|---|---:|", "!| 4 shares (cheapest Ask) | 10.00 lei |", "| 12 shares | 10.10 lei |", "| 30 shares | 10.50 lei |", "",
      "card #amber wide | Worked out from both tables", "Spread: **{=asks.B2 - bids.B2 : lei}** · average Bid: {=AVERAGE(bids.B) : lei} · average Ask: {=AVERAGE(asks.B) : lei}"].join("\n"),
    cdTplCalc:["card sim #navy solid wide | Interactive simulator", "# Worked example: the fictional share ABC", "---",
      "input bid = 49.80 | BID price (lei)", "input ask = 51.00 | ASK price (lei)", "input n = 20 | Number of shares", "let mid = (bid + ask) / 2",
      "value spread = ask - bid : lei #FACC15 | Spread | Ask − Bid per share ({=spread / ask : %})",
      "value buy = n * ask : lei #FB7185 | Buy now (at the Ask) | {=n} shares × {=ask : lei}",
      "value sell = n * bid : lei #34D399 | Sell now (at the Bid) | Lost to the spread: {=sell - buy : lei}",
      "> **How a Limit Order changes the result:** with a limit buy order in the middle of the spread (**{=mid : lei}**) you pay **{=n * mid : lei}** (saving {=buy - n * mid : lei} against the Ask), if a seller accepts your price.",
      "$$\\text{saving} = n \\cdot \\left(ask - \\frac{bid + ask}{2}\\right)$$"].join("\n"),
    dgDlSvg:"⤓ SVG", dgDlPng:"⤓ PNG", dgDlSvgTip:"Download the diagram as SVG", dgDlPngTip:"Download the diagram as PNG",
    dgDlFailed:"Could not download the diagram",
    dgSeqSend:"sends the invoice", dgSeqReply:"confirms receipt", dgSeqCheck:"checks the payment", dgSeqNote:"within 3 days",
    dgSeqAddPart:"+ Participant", dgSeqAddMsg:"+ Message", dgSeqAddNote:"+ Note", dgSeqNewPart:n=>`Participant ${n}`, dgSeqNewMsg:"new message", dgSeqNewNote:"note",
    dgSeqFrom:"From", dgSeqTo:"To", dgSeqOn:"On", dgSeqOpTip:"Arrow style", dgSeqFlipTip:"Reverse direction", dgSeqUpTip:"Move up (↑)", dgSeqDownTip:"Move down (↓)",
    sketchBtn:"✏ Sketch", sketchTip:"Draw in Mazgaleste; the drawing comes back here, at the cursor", skNoStorage:"The browser does not allow keeping the cursor position. The sketch cannot start.",
    skAlt:"Sketch", skDrawOnTip:"Draw on this picture in Mazgaleste",
    skImgTooBig:"The picture is too big to take to Mazgaleste.",
    skImgBlocked:"This picture can't be read here (a local file or another site) — paste it into the chapter and try again.",
    skImgMoved:"The picture had moved — the drawing was inserted at the cursor.",
    diagramBtn:"◇ Diagram", diagramTip:"Draw a flowchart, a mind map, a sequence, cards or trading candlesticks",
    dgXfX:"X", dgXfY:"Y", dgXfW:"W", dgXfH:"H", dgXfXTip:"Horizontal position", dgXfYTip:"Vertical position",
    dgXfWTip:"Width", dgXfHTip:"Height", dgScaleDownTip:"Shrink the shape", dgScaleUpTip:"Enlarge the shape",
    dgTitleNew:"New diagram", dgTitleEdit:"Edit diagram", dgKindFlow:"Flowchart", dgKindMindmap:"Mind map",
    dgToolSelect:"Select (V)", dgToolConnect:"Connector (A)", dgToolRect:"Rectangle (R)", dgToolRound:"Rounded box",
    dgToolPill:"Start / end", dgToolEllipse:"Ellipse (E)", dgToolDiamond:"Decision (D)", dgToolPara:"Input / output", dgToolText:"Free text (T)",
    dgAddChild:"+ Child (Tab)", dgAddSibling:"+ Sibling (Enter)", dgRename:"Rename (F2)", dgDelete:"Delete (Del)",
    dgUndoTip:"Undo (Ctrl+Z)", dgRedoTip:"Redo (Ctrl+Shift+Z)", dgZoomInTip:"Zoom in", dgZoomOutTip:"Zoom out", dgFit:"⤢ Fit",
    dgMargin:"Margin", dgMarginTip:"Space between the drawing and its frame in the preview, in px (empty: default)",
    dgSourceBtn:"Source text", dgEdgeArrow:"→ Arrow", dgEdgeDashed:"⇢ Dashed", dgEdgeLine:"— Line", dgEdgeBoth:"↔ Both ways",
    dgColorTip:"Colour", dgCancel:"Cancel", dgInsert:"Insert into note", dgUpdate:"Update note",
    dgDiscardAsk:"Discard the changes to this diagram?", dgEdit:"✎ Edit", dgEditTip:"Open this diagram in the editor (or double-click)",
    dgEmpty:"Empty diagram", dgIgnored:n=>`${n} lines not understood — kept, not drawn`, dgNewShape:"Text", dgNewNode:"New idea",
    dgSeedStart:"Start", dgSeedStep:"Step", dgSeedAsk:"Question?", dgSeedFix:"Fix it", dgSeedEnd:"End", dgSeedYes:"yes", dgSeedNo:"no",
    dgSeedRoot:"Central idea", dgSeedBranch:n=>`Branch ${n}`,
    dgMovedInserted:"The original block had moved — the diagram was inserted at the cursor.",
    timelineSeedText:"what happened", timelineSeedLink:"a link", timelineSeedImage:"a picture",
    dictateTip:"Voice dictation — uses the Caiet vocal settings", dictateBtn:"🎤 Dictate",
    dictateStopBtn:"⏹ Stop recording", dictateStopTip:"Stop dictation", dictateStopAria:"Stop recording",
    dictateListening:"Listening…", dictateRecording:s=>`Recording · ${s}`,
    dictateTranscribing:"Transcribing…", dictateTidying:"Tidying up…",
    dictateNoSetup:"Set voice input up on the Caiet vocal page first (API key).",
    dictateNoMic:"No microphone access.",
    dictateNoRecorder:"Audio recording is not available in this browser.",
    dictateNoLive:"Browser dictation is not available here.",
    dictateInsecure:"Dictation needs HTTPS (or localhost).",
    dictateNetwork:"Could not reach the transcription service.",
    dictateTooBig:"The audio segment is too large.",
    dictateError:"Dictation error:",
    mkBar:"Shortcut keys", mkCtrlTip:"Ctrl for the next key — tap twice to keep it on",
    mkShiftTip:"Shift for the next key — tap twice to keep it on",
    mkAltTip:"Alt for the next key — tap twice to keep it on",
    mkLeft:"Left arrow", mkUp:"Up arrow", mkDown:"Down arrow", mkRight:"Right arrow",
    mkColon:"Colon", mkHyphen:"Hyphen", mkUnderscore:"Underscore",
    mkShowTip:"Show shortcut keys", mkHideTip:"Hide shortcut keys",
    dictateRecovery:"Dictation could not be inserted. Copy the recovered text below.",
    dictateRecoveredText:"Recovered dictation",
    explorerTip:"Image Explorer", explorerBtn:"🖼 Explorer",
    navTip:"Navigation (Ctrl+1)", navBtn:"☰ Nav",
    toolbarToggleTip:"Show/hide toolbar",
    tbgEdit:"Edit", tbgFormat:"Format", tbgInsert:"Insert", tbgTools:"Tools",
    tabSource:"✎ Source", tabPreview:"👁 Preview",
    explorerTitle:"Image Explorer", closePanelTip:"Close panel",
    setFolderBtn:"📁 Set folder…", insertIntoEditorBtn:"↩ Insert into editor",
    treeEmptyLine1:"No folder selected.", treeEmptyLine2:"Click “Set folder” to begin.",
    noFileChosen:"no file chosen", chooseFileBtn:"⬛ Choose file…",
    paneSourceHeader:"Markdown Source", panePreviewHeader:"Preview",
    splitDividerLabel:"Line between source and preview",
    splitDividerTip:"Drag to change the widths · drag to an edge to hide that pane · double-click: equal halves",
    splitHideSourceTip:"Hide the source (Ctrl+\\)", splitHidePreviewTip:"Hide the preview (Ctrl+\\)",
    splitOnlySourceTip:"Source only (Ctrl+\\)", splitOnlyPreviewTip:"Preview only (Ctrl+\\)",
    splitBothTip:"Show source and preview (Ctrl+\\)",
    codeCopied:"Code copied to clipboard.", codeCopyFailed:"Could not copy the code. Select it and copy it manually.",
    editorPlaceholder:"Start writing Markdown here…\n\n# Hello, World!\n## A subtitle\n\nWrite **bold**, *italic*, or use - for lists.\n\nUse the toolbar above to insert formatting.",
    navTitle:"Navigation", closeNavTip:"Close (Ctrl+1)", noHeadingsYet:"No headings or tasks yet.",
    navTasksSummary:({d,n})=>`Tasks: ${d} of ${n} done`, navTaskChipTip:s=>`${s} — click: hide / show in the list`,
    navTaskCycleTip:"Click: next state (to do → in work → done)", navTasksAllHidden:"Every task is hidden — press a state above.",
    statWords:n=>`${n} word${n!==1?'s':''}`, statLines:n=>`${n} line${n!==1?'s':''}`, statChars:n=>`${n} char${n!==1?'s':''}`,
    modalTitleInsertImage:"Insert Image", lblImageUrl:"Image URL or file path",
    lblOrPickComputer:"— or pick from your computer —", lblAltText:"Alt Text",
    imgAltPlaceholder:"A descriptive label", lblTitleOptional:"Title (optional tooltip)",
    imgTitlePlaceholder:"Image title", cancelBtn:"Cancel", insertBtn:"Insert",
    pastedImageAlt:"pasted image",
    imagePasted:kb=>`Image added to the markdown (${kb} KB)`,
    imageSaved:p=>`Image saved to ${p}`,
    imagePasteFailed:"Could not read the image on the clipboard.",
    imagePasteStale:"Image paste cancelled because the document or selection changed. Choose where to insert it and paste again.",
    modalTitleInsertLink:"Insert Link", lblUrl:"URL", lblDisplayText:"Display text",
    linkTextPlaceholder:"Link label", linkTitlePlaceholder:"Hover tooltip",
    modalTitleTableBuilder:"Table Builder", lblRows:"Rows", lblColumns:"Columns",
    tblHeader:n=>`Header ${n}`, tblCell:"Cell",
    tblAlignLeft:"⬅ Left", tblAlignCenter:"↔ Center", tblAlignRight:"➡ Right",
    noFsApi:"Your browser does not support the File System Access API.\nPlease use Chrome, Edge, or another Chromium-based browser.",
    confirmDiscard:"Discard current content?",
    mammothNotLoaded:"Mammoth.js is not loaded yet. Please check your internet connection and try again.",
    confirmReplace:"Replace current content with imported document?",
    importFailed:msg=>`Failed to import DOCX: ${msg}`,
    scanningFolder:"Scanning folder…", noImagesFound:"No images found.", errorReadingFolder:"Error reading folder.",
    /* ── Workbooks and chapters (see docs/FEATURES.md § E) ── */
    workbooksBtn:"📓 Workbooks", workbooksTip:"Workbooks (Ctrl+2)", workbooksTitle:"Workbooks",
    newWorkbookBtn:"＋ New workbook",
    stampLabel:"Last updated",
    stampAddBtn:"🕓 Add update date",
    stampRemoveBtn:"🕓 Remove update date",
    stampTip:"Add or remove, in every chapter, a top line with the date and time of the latest update; while it is there, they refresh on every save that changes the text",
    stampConfirmAdd:n=>`Add the “Last updated” line to the top of ${n} chapter${n===1?'':'s'}?`,
    stampConfirmRemove:n=>`Remove the “Last updated” line from ${n} chapter${n===1?'':'s'}?`,
    stampDone:n=>`Date line changed in ${n} chapter${n===1?'':'s'}.`,
    syncNowBtn:"☁ Sync now",
    syncNowTip:"Save every modified chapter and sync: take in new workbooks and chapters from the markdown folder, from Google Drive (when an account is connected) and from the NAS (when a folder is chosen there and it is connected), then write the chapters to all of them (Ctrl+Alt+S)",
    syncLocalOnly:"The chapters are saved in this browser only. Pick a folder with 📁 or connect a Google account to keep a copy elsewhere.",
    saveToWorkbookBtn:"📓 Save to workbook", saveToWorkbookTip:"Save this chapter into a workbook and send just this chapter to Google Drive and the NAS, if connected (Ctrl+S)",
    wbEmpty:"No workbooks yet. Click “New workbook” to start one.",
    wbNoChapters:"no chapters yet",
    wbNoOpenTasks:"no chapter has an unchecked box",
    wbLocalOnly:"💾 saved locally (no folder)",
    filterTodoOnTip:"Show only chapters with an unchecked box (“- [ ]”)",
    filterTodoOffTip:"Show all chapters",
    addChapterTip:"New chapter", renameWorkbookTip:"Rename workbook", deleteWorkbookTip:"Delete workbook",
    renameChapterTip:"Rename chapter", exportChapterTip:"Export chapter", deleteChapterTip:"Delete chapter",
    wbRenameHint:"Double-click or F2 to rename",
    moveWorkbookUpTip:"Move workbook up", moveWorkbookDownTip:"Move workbook down",
    moveChapterUpTip:"Move chapter up", moveChapterDownTip:"Move chapter down",
    promptNewWorkbook:"Workbook name:", defaultWorkbookName:"New workbook",
    promptNewChapter:"Chapter title:", defaultChapterName:"New chapter",
    promptRenameWorkbook:"New workbook name:", promptRenameChapter:"New chapter title:",
    confirmDeleteWorkbook:n=>`Delete the workbook “${n}” and every chapter in it?`,
    confirmDeleteChapter:n=>`Delete the chapter “${n}”?`,
    confirmLeaveUnsaved:"The current text isn't saved in any workbook. Discard it?",
    untitledWorkbook:"workbook", untitledChapter:"chapter",
    workbookCreated:n=>`Workbook created: ${n}`,
    chapterOpened:n=>`Chapter open: ${n}`,
    wbEditing:"editing…", wbAutosaved:"autosaved",
    wbSavedTo:p=>`Saved to ${p}`,
    wbSavedLocal:"Chapter saved on this device.",
    wbMirrorFailed:"Chapter saved on this device; writing to the folder failed. It remains marked for retry.",
    wbSynced:n=>`${n} chapter${n===1?'':'s'} written to the folder.`,
    wbSyncedSome:n=>`${n} chapter${n===1?'':'s'} written to the folder; some couldn't be written and remain marked for retry.`,
    wbAdopted:r=>`Found in the folder: ${r.books} workbook${r.books===1?'':'s'}, ${r.chapters} chapter${r.chapters===1?'':'s'}.`,
    wbFolderNewer:n=>`${n} chapter${n===1?'':'s'} updated from the folder.`,
    wbStoreFailed:"Couldn't save locally (IndexedDB unavailable).",
    wbConflict:"Chapter changed in another tab. Your text is preserved in a separate chapter with 'conflict' in its title.",
    wbConflictMoved:s=>`The same place was also changed in another tab. Your version continues in the separate chapter '${s}'; the original keeps the other tab's text.`,
    wbTabUpdated:"Chapter updated from another tab.",
    wbTabMerged:"Autosaved, together with changes from another tab.",
    wbConflictTitle:s=>s + ' (conflict)',
    wbStaleMove:"Chapter changed in another tab. Reload before moving it.",
    wbRestored:n=>`Resumed: ${n}`,
    wbRecovered:"Recovered: what was on screen was newer than what was stored.",
    wbDraftRestored:"Recovered unsaved text. Ctrl+S to put it in a chapter.",
    wbDraftFailed:"Reload recovery is unavailable. Save the text to a workbook or download the file before closing this page.",
    wbDraftDownload:"Download .md file",
    looseTip:"This text is in no chapter — it isn't autosaved. Press Ctrl+S.",
    wbRemoved:"Deleted.",
    modalTitleSaveWorkbook:"Save to workbook", lblWorkbook:"Workbook", lblNewWorkbookName:"New workbook name",
    newWorkbookPlaceholder:"Notes", lblChapter:"Chapter", lblChapterTitle:"Chapter title",
    chapterTitlePlaceholder:"Chapter 1", optNewWorkbook:"— new workbook —", optNewChapter:"— new chapter —",
    needWorkbookName:"Give the workbook a name.", needChapterTitle:"Give the chapter a title.",
    saveBtn:"Save", wbPathHint:p=>`File: ${p}`,

    /* ── Google account sync (docs/FEATURES.md § O) ── */
    cloudConnectBtn:"🔗 Connect Google", cloudDisconnectBtn:"⏏ Disconnect Google",
    cloudConnectTip:"Connect your Google account, so every Chrome signed into it has these chapters",
    cloudDisconnectTip:f=>`Disconnect the Google account on this device. The chapters stay both here and in the “${f}” folder in Drive.`,
    cloudOff:"☁ this device only",
    cloudReady:"☁ connected, not synced yet",
    cloudAt:h=>`☁ synced at ${h}`,
    cloudOpenTip:f=>`Open the “${f}” folder in Google Drive`,
    cloudStale:"☁ sign-in expired — press again",
    cloudSyncing:"☁ syncing…",
    /* the steps of a ☁ press, beside the button (wbSyncStep, workbooks.js) */
    syncStepStart:"☁ Starting sync…",
    syncStepFolder:"☁ Reading the folder…",
    syncStepDrive:r=>r.up||r.down?`☁ Google Drive: ${r.down} received, ${r.up} sent…`:"☁ Google Drive…",
    syncStepNas:"☁ NAS…",
    syncStepWrite:r=>`☁ Writing to the folder: ${r.i} of ${r.n}…`,
    /* the file or folder a pass is changing now, with its whole path (wbSyncFile, workbooks.js) */
    syncFile:r=>`☁ ${r.where}: ${r.act} ${r.path}${r.to?` → ${r.to}`:''}`,
    syncActUp:"↑ sending",
    syncActDown:"↓ receiving",
    syncActDir:"📁 creating the folder",
    syncActRename:"✎ renaming the folder",
    syncActDelete:"✕ deleting",
    syncActDeleteDir:"✕ deleting the folder",
    syncActRmdir:"✕ removing, if empty, the folder",
    syncActTrash:"🗑 moving to the trash",
    syncActMove:"↷ moving",
    syncActCopy:"⧉ copying",
    cloudConnected:f=>`Google account connected. Chapters go to “${f}”.`,
    cloudDone:r=>`Synced: ${r.up} sent, ${r.down} received.`,
    cloudNothing:"Synced — nothing to change.",
    cloudSkipped:"Google Drive not connected — nothing brought from the account.",
    cloudError:m=>`Google Drive: ${m}`,
    /* ── NAS: the chapters (js/markdown/nassync.js, docs/tasks/nas-sync/) ── */
    nasDone:r=>`NAS: ${r.up} sent, ${r.down} received${r.gone?`, ${r.gone} deleted`:''}.`,
    nasNothing:"NAS: nothing to change.",
    nasAdopted:r=>`Found on the NAS: ${r.books} workbook${r.books===1?'':'s'}, ${r.chapters} chapter${r.chapters===1?'':'s'}.`,
    nasOlder:n=>n===1?"A chapter had been changed both here and on the NAS: the newer version stayed, the older one went to the NAS trash (.scula-trash).":`${n} chapters had been changed both here and on the NAS: the newer versions stayed, the older ones went to the NAS trash (.scula-trash).`,
    nasLocked:"NAS: another device is syncing right now. It will be tried again shortly.",
    nasAway:"NAS: not answering now — the chapters stay on this device until you are home.",
    nasSyncing:"NAS: a sync is already running.",
    nasError:m=>`NAS: ${m}`,
    nasBadManifest:"the chapter index on the NAS (markdown/.scula-index.json) cannot be read or is not valid. Nothing was changed.",
    nasNewerManifest:"the chapter index on the NAS was written by a newer version of the app. Update the app on this device.",
    nasChanged:"another device keeps syncing at the same moment. Nothing was lost; it will be tried again shortly.",
    nasLost:"the NAS folder stopped answering during the sync. Nothing was deleted; try again at home.",
    nasWriteFailed:"a file could not be written to the NAS. Try again.",
    nasBrowserFailed:n=>`a file in the NAS folder could not be read or written just now (${n}). Nothing was deleted; try again in a minute.`,
    /* the NAS state in the save/sync row — nasPaint() */
    nasRowAway:"NAS ◌ away",
    nasRowAwayTip:"The NAS folder is not answering: you are not at home. The chapters stay on this device and sync when you are home.",
    nasRowHome:"NAS ● home",
    nasRowHomeTip:"The NAS folder answers. The chapters have not been synced in this visit yet.",
    nasRowSync:"NAS ↻ syncing…",
    nasRowSyncTip:"The chapters are being synced with the NAS folder.",
    nasRowOk:h=>`NAS ✓ in step at ${h}`,
    nasRowOkTip:"The chapters here and the ones in the NAS folder are the same.",
    nasRowError:"NAS ✕ error",
    nasRowErrorTip:"The last sync with the NAS stopped. Press ☁ to try again.",
    nasRowAsk:"NAS ⚠ press NAS",
    nasRowAskTip:"The browser asks again for permission to the NAS folder: press the NAS button in the menu.",
    /* the chapters' NAS sync, started or stopped here — nasToggle() */
    nasConnectBtn:"🔗 Connect NAS", nasDisconnectBtn:"⏏ Disconnect NAS",
    nasConnectTip:"Start syncing the chapters with the NAS folder again",
    nasDisconnectTip:"Stop syncing the chapters with the NAS on this device. The NAS folder stays chosen, and the chapters stay both here and on the NAS.",
    nasLinkOn:"NAS connected: the chapters sync with the NAS folder again.",
    nasLinkOff:"NAS disconnected: the chapters no longer sync with the NAS.",
    cloudNoFile:"Sync can't work when the page is opened straight off disk (file://). Serve it over http(s) — from the site, say — and try again.",
    cloudForgetAsk:"Forget the Google account connection? The chapters stay both here and in Drive.",
    cloudForgot:"Google account disconnected.",
    cloudPickBtn:"📥 From Drive…",
    cloudPickTip:"Bring in folders and files you put into the “Scula Markdown” folder in Google Drive by hand: choose them in Google's window, then everything is synced. The page gets access only to what you choose.",
    cloudPickTitle:f=>`Choose the folders (workbooks) and .md files to bring in from “${f}”`,
    cloudPickInside:f=>`Choose the chapters (.md, .txt) in “${f}”`,
    cloudPickFolderOf:n=>`Also choose the folder that holds: ${n}`,
    cloudPickLeft:n=>`${n} of the chosen items were not brought in: a chapter is a .md or .txt file in a folder directly inside “Scula Markdown”.`,
    cloudPickFail:"Google's file window could not be opened.",

    /* ── First run on a device (docs/FEATURES.md § E) ── */
    welcomeTitle:"Welcome",
    welcomeFolderDesktop:"Choose the folder where the app keeps its files on this device. Workbooks are written into its “markdown” subfolder, and whatever is already there is taken in.",
    welcomeFolderMobile:"This phone's browser can't choose a folder. Pick where saved files go — the share sheet or downloads. The chapters stay in the app either way.",
    welcomeFolderBtn:"📁 Choose folder", welcomeFolderBtnMobile:"📁 Where files go",
    welcomeLaterBtn:"Later",
    welcomeCloudText:"Bring your data from the cloud? Connect your Gmail account: if Google Drive holds workbooks saved from another device, they are brought here.",
    welcomeCloudFolder:f=>`Folder chosen: “${f}”. `,
    welcomeYesBtn:"☁ Yes, connect Google account", welcomeNoBtn:"No, start empty",
    welcomeCloudEmpty:"Google account connected, but Drive holds no chapters yet.",

    /* ── Knowledge graph (docs/FEATURES.md § G) ── */
    wikilinkBtn:"⟦⟧ Note link", wikilinkTip:"Link to a note or a section (Ctrl+Shift+L)",
    graphBtn:"🕸 Graph", graphTip:"Knowledge graph (Ctrl+3)", graphTitle:"Knowledge graph",
    scopeNote:"Note", scopeNoteTip:"Notions inside the open note",
    scopeWorkbook:"Workbook", scopeWorkbookTip:"Chapters of the open workbook",
    scopeVault:"All", scopeVaultTip:"Every chapter of every workbook",
    gvSettingsBtn:"⚙ Settings", gvSettingsTip:"Filters, groups, display, forces",
    gvFitBtn:"⤢ Fit", gvFitTip:"Fit the whole graph in view",
    gvCloseBtn:"✕ Close", gvCloseTip:"Close the graph (Esc)",
    gvZoomInTip:"Zoom in", gvZoomOutTip:"Zoom out",
    gvFilters:"Filters", gvSearchPlaceholder:"Search notes…",
    gvTags:"Tags", gvAttachments:"Attachments", gvExistingOnly:"Existing notes only",
    gvOrphans:"Orphans", gvFocus:"Only what connects to this note", gvDepth:"Depth",
    gvGroups:"Groups", gvGroupsHint:"Colour every node whose name, tag or path contains a word.",
    gvAddGroup:"＋ New group", gvGroupPlaceholder:"search word", gvRemoveGroup:"Remove group",
    gvDisplay:"Display", gvArrows:"Arrows", gvTextFade:"Text fade threshold",
    gvNodeSize:"Node size", gvLinkThickness:"Link thickness",
    gvForces:"Forces", gvCenterForce:"Center force", gvRepelForce:"Repel force",
    gvLinkForce:"Link force", gvLinkDistance:"Link distance", gvResetForces:"↺ Reset forces",
    gvStats:([n,l])=>`${n} node${n===1?'':'s'} · ${l} link${l===1?'':'s'}`,
    gvLinksN:n=>`${n} link${n===1?'':'s'}`,
    gvEmpty:"Nothing to show yet. Write [[Name]] to link one note to another, or give it a #tag.",
    gvEmptySearch:"No node matches that search.",
    gvEmptyWorkbook:"Open a chapter of a workbook to see that workbook's graph.",
    gvAttachmentHint:p=>`Attachment: ${p}`,
    gvLegend_note:"note", gvLegend_active:"current note", gvLegend_heading:"section",
    gvLegend_block:"block", gvLegend_tag:"tag", gvLegend_unresolved:"does not exist",

    /* ── Causality diagram (docs/FEATURES.md § M) ── */
    modeLinks:"🕸 Links", modeLinksTip:"Notes and the links between them",
    modeCause:"⇄ Causality", modeCauseTip:"Key words and what causes what",
    gvLoopsOnly:"Only what is in a loop", gvLoops:"Feedback loops",
    gvCauseHint:"Write a line like “stress -> insomnia -> stress”. -> means “more of”, -| means “less of”, ~> a delayed effect.",
    gvStatsCause:([n,l,c])=>`${n} key word${n===1?'':'s'} · ${l} relation${l===1?'':'s'} · ${c} loop${c===1?'':'s'}`,
    gvEmptyCause:"No causal relations yet. Write a line like “stress -> insomnia -| focus”.",
    gvLoopNone:"No closed loop yet. A loop appears when a chain comes back to where it started.",
    gvLoopR:"reinforcing loop (R)", gvLoopB:"balancing loop (B)",
    gvCauseTip:([a,b,s])=>`${a} ${s} ${b}`,
    gvLegend_keyword:"key word", gvLegend_causePos:"more → more",
    gvLegend_causeNeg:"more → less", gvLegend_loopR:"R loop (amplifies)",
    gvLegend_loopB:"B loop (balances)",
    modalTitleNoteLink:"Link to a note", lblLinkTarget:"Target", lblAliasOptional:"Display text (optional)",
    wikiFilterPlaceholder:"Filter notes, sections and blocks…",
    wikiAliasPlaceholder:"How the link should read",
    wikiThisNote:"this note", wikiLooseFile:"loose file",
    wikiNoCandidates:"Nothing to link to yet.",
    wikiHint:m=>`Inserts: ${m}`,
    wlUnresolvedTip:n=>`“${n}” does not exist yet — click to create it`,
    wlAnchorMissing:a=>`Could not find “${a}” in the note.`,
    wlNoteCreated:n=>`Created the note “${n}”.`,
    confirmCreateNote:n=>`“${n}” does not exist. Create it as a new chapter?`,
    promptPickWorkbook:l=>`Which workbook?\n\n${l}\n\nType the number:`,
    /* ── Photos and films from a folder (docs/FEATURES.md § T) ── */
    mediaBtn:"📸 Photos", mediaTip:"Photos and films from a folder (Ctrl+6)",
    mediaTitle:"Photos and films",
    mbPick:"📂 Choose folder", mbPickTip:"Choose a folder and read everything under it, subfolders included",
    mbCsvBtn:"⇩ CSV", mbCsvTip:"Save what is on screen as a CSV file",
    mbFormatLabel:"Write as", mbKindLabel:"Show",
    mbSearchPlaceholder:"Any part of the name or the folder…",
    mbFmtList:"List", mbFmtTimeline:"Timeline", mbFmtTable:"Table",
    mbKindAll:"Everything", mbKindImg:"Photos only", mbKindVid:"Films only",
    mbOptName:"Name from the file name", mbOptGeo:"Place (^@) from GPS",
    mbOptLink:"Link the file", mbOptDay:"A heading per day",
    mbOptMeta:"Only what the metadata says",
    mbColFile:"File", mbColWhen:"When", mbColSrc:"Date from",
    mbColWhere:"Where", mbColName:"Name",
    mbSrc_meta:"metadata", mbSrc_name:"file name", mbSrc_file:"file date",
    mbNoDate:"no date", mbNoGeo:"no GPS",
    mbNoFolder:"Choose a folder — every photo and film under it, subfolders included, lands here.",
    mbNoMatch:"No file gets past the filters above.",
    mbCount:a => a[0] + " of " + a[1],
    mbBreak:a => a[0] + " dated by metadata · " + a[1] + " with GPS",
    mbScanning:a => "Reading… " + a[0] + "/" + a[1],
    mbNothing:"Nothing is ticked to write.",
    mbInserted:n => n + (n === 1 ? " line written into the chapter" : " lines written into the chapter"),
    mbInsertBtn:"↩ Insert into editor", mbInsertTip:"Write the ticked rows into the chapter",
    /* ── Garden toolbox (docs/FEATURES.md § N) ── */
    gardenBtn:"🌱 Garden", gardenTip:"Garden toolbox (Ctrl+5)", gardenTitle:"Garden toolbox",
    gdTabAct:"🌾 Activities", gdTabActTip:"Everything done, with its duration and its water",
    gdTabHarvest:"🧺 Harvest", gdTabHarvestTip:"What was picked, by plant and by plot",
    gdTabMow:"🌿 Mowing", gdTabMowTip:"How many times, and how many rounds, each plot was mown",
    gdScopeGarden:"Garden", gdScopeGardenTip:"Every workbook whose name says garden",
    gdFrom:"From", gdTo:"Up to",
    gdPlaceLabel:"Place", gdPlantLabel:"Plant", gdCatLabel:"Activity",
    gdGroupLabel:"Group by", gdSearchLabel:"Contains",
    gdSearchPlaceholder:"Any word on the line…",
    gdAllPlaces:"Every place", gdAllPlants:"Every plant", gdAllCats:"Every activity",
    gdGroup_none:"No grouping", gdGroup_day:"Day", gdGroup_month:"Month",
    gdGroup_place:"Place", gdGroup_plant:"Plant", gdGroup_cat:"Activity",
    gdCat_harvest:"Harvest", gdCat_mow:"Mowing", gdCat_water:"Watering", gdCat_sow:"Sowing",
    gdCat_care:"Upkeep", gdCat_build:"Building", gdCat_other:"Other",
    gdColDate:"Date", gdColCat:"Activity", gdColPlace:"Place", gdColInterval:"Interval",
    gdColDuration:"Duration", gdColWater:"Water", gdColDetail:"The line as written",
    gdColPlant:"Plant", gdColQty:"Quantity", gdColRounds:"Rounds",
    gdColGroup:"Group", gdColCount:"Records", gdColSessions:"Times",
    gdPieces:"pcs",
    gdFootAct:a=>`${a.n} ${a.n===1?"activity":"activities"} · ${a.dur} · ${a.litres} of water`,
    gdFootHarvest:a=>`${a.n} ${a.n===1?"pick":"picks"} · ${a.qty}`,
    gdFootMow:a=>`${a.n} ${a.n===1?"session":"sessions"} · ${a.rounds} rounds`,
    gdUpTo:d=>`up to ${d}`, gdAllTime:"everything written",
    gdEmpty:"Nothing here. Write a day as “@dd.mm.yyyy”, then lines like “udat rand 5 in sm 06:02 - 06:30, 250 l apa” or “cules din s1: 340 g vinete”.",
    gdReset:"↺ Reset", gdResetTip:"Back to everything, up to today",
    gdCsvBtn:"⇩ CSV", gdCsvTip:"Save what is on screen as a CSV file",
    gdCloseBtn:"✕ Close", gdCloseTip:"Close the garden toolbox (Esc)",
    findBtn:"🔍 Find", findTip:"Search and filter (Ctrl+4)",
    findTitle:"Search & filter", closeFindTip:"Close (Ctrl+4)",
    findPlaceholder:"Search the text…", findClearTip:"Clear the search",
    findScopeChapter:"Chapter", findScopeChapterTip:"Only the chapter open in the editor",
    findScopeWorkbook:"Workbook", findScopeWorkbookTip:"Every chapter of this workbook",
    findScopeAll:"All", findScopeAllTip:"Every chapter of every workbook",
    findCaseTip:"Match case", findWordTip:"Whole words only",
    findRegexTip:"Regular expression", findFoldTip:"Ignore diacritics (a finds ă, â)",
    findCtxTip:"More context around each match",
    findCollapseAllTip:"Collapse all results", findExpandAllTip:"Expand all results",
    findCollapseNoteTip:"Collapse this chapter", findExpandNoteTip:"Expand this chapter",
    findKindsLabel:"Only", findTagsLabel:"Tags",
    findKind_heading:"headings", findKind_text:"text", findKind_list:"lists",
    findKind_code:"code", findKind_quote:"quotes", findKind_table:"tables",
    findIdle:"Type to search, or pick a tag.",
    findNothing:"Nothing found.",
    findBadRegex:"That regular expression is not valid.",
    findLooseHint:"The open document is not in a workbook — searching it alone.",
    findEmptyScope:"There are no chapters to search.",
    findLineNo:n=>`line ${n}`,
    findOpenNoteTip:"Open this chapter",
    findFoot:o=>`${o.m} match${o.m!==1?'es':''} in ${o.n} chapter${o.n!==1?'s':''}`,
    findFootNotes:o=>`${o.n} chapter${o.n!==1?'s':''}`,

    /* Quick idea capture (Ctrl+Alt+I) — docs/FEATURES.md § J */
    ideaBtn:"💡 Idea", ideaTip:"Capture an idea straight into its chapter (Ctrl+Alt+I)",
    calSyncBtn:"📅 Push dates", calSyncTip:"Send every \u201C@date\u201D in this chapter to the calendar (Ctrl+Alt+D)",
    calendarBtn:"📆 Calendar", calendarTip:"Open the calendar for this chapter",
    kanbanBtn:"▦ Kanban", kanbanTip:"Open the task board for this chapter",
    ganttBtn:"▤ Gantt", ganttTip:"Show this chapter's tasks as a Gantt chart",
    ganttTitle:"Chapter Gantt chart", ganttHelp:"Put #1 on a prerequisite task and $1 on each task that depends on it. Dates: start@2026-09-24 and end@2026-09-30.",
    ganttTasks:"Tasks", ganttEmpty:"No tasks in this chapter. Add a “- [ ]” line.", ganttNoDate:"undated · shown today", ganttStart:"Start", ganttEnd:"End", ganttDepends:"Depends on", ganttMissing:n=>`No task #${n} exists in this chapter.`, ganttDuplicate:n=>`Marker #${n} is on multiple tasks.`,
    ganttInvalidDate:title=>`Invalid date for “${title}”; correct the date to show its bar.`, ganttReversedRange:title=>`End precedes start for “${title}”; correct the range to show its bar.`,
    calSynced:([n, gone]) => (n === 1 ? "1 date sent to the calendar" : n + " dates sent to the calendar") +
                             (gone ? ", " + gone + " removed" : "") + ".",
    calNoDates:"No \u201C@date\u201D in this chapter. Write one like @2026-09-03 14:00-15:30.",
    durTotal:"Total time",
    calOpen:"Open",
    geoPickTitle:"Choose the place", geoPickAsk:q => "\uD83D\uDD0E Look up \u201C" + q + "\u201D", geoPickBusy:"Looking it up\u2026",
    geoPickNone:"No place found.", geoPickFail:"The look-up failed. Try again.",
    mapBtn:"\uD83D\uDDFA\uFE0F Map", mapTip:"Show this chapter's \u201C^@\u201D places on the map (Ctrl+Alt+M)",
    modalTitleIdea:"Quick idea", lblIdea:"Idea",
    ideaPlaceholder:"Editor: - [ ] write code to …",
    ideaSaveBtn:"Send idea", ideaSaveTip:"File this idea (Ctrl+Enter)",
    ideaHintIdle:"Start with the chapter name followed by \":\". Without one, the idea goes to Idei.",
    ideaHintTo:o=>`Goes to ${o.book} / ${o.chapter}`,
    ideaHintNew:o=>`Will create ${o.book} / ${o.chapter}`,
    ideaHintFallback:o=>`No chapter called \u201c${o.name}\u201d \u2014 the idea goes to ${o.book} / ${o.chapter}`,
    ideaEmpty:"Write the idea first.",
    ideaSaved:o=>`Idea filed in ${o.book} / ${o.chapter}`,
    ideaSavedTo:o=>`Idea filed in ${o.book} / ${o.chapter} → ${o.path}`,
    ideaFailed:"Could not save the idea.",
    lblIdeaChapter:"Chapter", ideaChapterPlaceholder:"Search chapters…",
    ideaChapterClearTip:"Clear the chapter and search again",
    ideaNoChapter:"No chapter found",
    ideaHintSearchNone:o=>`No chapter matches “${o.q}” — the idea goes to ${o.book} / ${o.chapter}`,
    ideaHintSearchMany:o=>`“${o.q}” matches ${o.n} chapters — pick one; otherwise the idea goes to ${o.book} / ${o.chapter}`,

    /* Help modal */
    helpBtn:"Help", helpTip:"Help", modalTitleHelp:"Help — Markdown editor", closeBtn:"Close",
    helpBody:`
      <h3>What this page does</h3>
      <p>The Markdown editor keeps notes in <b>workbooks</b> holding <b>chapters</b> — one chapter is one .md file. You write on the left, the preview renders on the right.</p>
      <h3>The folder on your device, and syncing with the cloud</h3>
      <p>The single most important part of this page: where your files actually live, and how they stay the same across every device.</p>
      <ul>
        <li>The <b>📁</b> button in the top bar (or "📁 Set folder…" in the Workbooks panel) picks the folder on disk where workbooks are written — a real folder on a computer; on a phone whose browser offers no folder picker (an iPhone), files go through the system's share sheet instead. Without a folder set, what you write stays only in this browser (localStorage) and is lost if the browser's data is cleared.</li>
        <li><b>🔗 Connect Google</b>, in the row under the top bar, links your Google account to this device; once connected the same button reads "⏏ Disconnect Google" and unlinks it. The choice is remembered on this device, also after you close the page. Chapters go to Google Drive — one file per chapter, in its own folder. Only works with the page open over HTTP(S), not opened directly as a local file.</li>
        <li><b>☁ Sync now</b> (<kbd>Ctrl+Alt+S</kbd>), beside "Save to workbook", is the single most important button on the page: it saves everything modified, reads the folder on disk for workbooks or chapters added there by hand (a new folder becomes a workbook, a new .md file becomes a chapter), pulls in whatever is new from Google Drive if an account is connected and from your NAS if a folder is chosen there and it is connected (the NAS button), then writes every chapter to the folder, to Drive and to the NAS — only to what is connected. With both Drive and the NAS connected, what came from the NAS reaches Drive in the same press. The button is filled while Google or the NAS is connected. This is how workbooks written on one device reach another. What you copied into the folder is also taken in the moment you pick the folder.</li>
        <li>A chapter whose .md file you changed in the folder with another program is taken in on its own when you come back to the page (and at "☁ Sync now"), if the file is newer than the chapter's last save here; from there it goes on to Google Drive and the NAS. The newest version wins.</li>
        <li><b>📥 From Drive…</b>, in the same row as "☁ Sync now" (shown only the first time an account is connected in this browser; after the first sync it is not shown on later visits), brings in what you put into the "Scula Markdown" folder in Google Drive by hand. Google shows this page only the files it created and the ones you choose for it, so Google's own window opens: choose the new folder, then — in the second window, opened inside it — the .md or .txt files (<kbd>Ctrl+A</kbd> takes them all); for a file dropped into an existing workbook, open that workbook's folder and choose the file. The sync then runs by itself: the folder becomes a workbook, the files become chapters. The page gets access only to what you chose, not to the rest of your Drive, and what was chosen once stays visible to every later sync.</li>
        <li>The first time the page runs on a new device, a window asks for the folder first, then asks whether to bring your data from the cloud — answer "Yes" to pull in everything written on another device.</li>
      </ul>
      <h3 id="help-nas">The NAS button</h3>
      <p>The <b>NAS</b> button in the top bar keeps your work in step with a folder on your own NAS at home, instead of a cloud account or beside one. Your system connects to the NAS; in the button's sheet you choose the folder once ("Choose the NAS folder"). The app never asks for or keeps a password.</p>
      <ul>
        <li><b>From this page:</b> workbooks and chapters travel both ways — by themselves when the page opens at home and when you come home; "Save to workbook" sends just the saved chapter, and "☁ Sync now" also takes in folders and .md or .txt files copied by hand into the <code>markdown</code> folder on the NAS. Each chapter has a single file on the NAS: when it was changed on two devices, the newer text stays in it, A chapter deleted in the page is erased from the NAS for good; a version replaced on the NAS is moved to <code>.scula-trash</code>. Dates pushed to the calendar with 📅 and exported files reach the NAS too. The row under the top bar shows the NAS state beside Google Drive's. <b>⏏ Disconnect NAS</b>, beside "Connect Google", stops syncing the chapters with the NAS, and "🔗 Connect NAS" starts it again; the choice is remembered on this device, and the NAS folder stays chosen.</li>
        <li><b>Away from home</b> everything stays on this device: chapters and events sync the next time the page is open at home, and exported files wait (the button shows how many) and go to the NAS by themselves.</li>
        <li>The button shows the state: ◌ away, ● at home, ↻ syncing, ✓ in step, ⚠ one click needed to reopen the folder, ✕ error. Its sheet shows the folder's address on the NAS and the files still waiting.</li>
      </ul>
      <p><b>At home, but the button stays ◌?</b> On Linux with KDE, a share opened in Dolphin gets a new path at every login (<code>/run/user/&lt;number&gt;/kio-fuse-XXXXXX/…</code>). The folder chosen before no longer answers although the NAS works, and "Check again" keeps asking the old path. Press <b>NAS</b> → "Choose another folder" and pick the same folder again: the app recognises it by its identity file and changes nothing in it. To stop this, mount the share permanently, for example at <code>/mnt/nas</code> (the steps are in README.md and docs/NAS-SETUP.md), and choose the folder from there.</p>
      <h3>Workbooks and chapters</h3>
      <ul>
        <li>The "Workbooks" panel (<kbd>Ctrl+2</kbd>) shows every workbook and its chapters; double-click or <kbd>F2</kbd> on a name renames it in place.</li>
        <li>Drag a chapter to reorder it within a workbook or move it to another workbook. On a touch screen, press and hold the chapter, then drag it.</li>
        <li>"🕓 Add update date" puts a first line <code>*Last updated: YYYY-MM-DD HH:MM:SS*</code> (italic in the preview), with the date and time of the latest change, in every chapter; while the line is there, they refresh whenever the chapter saves with changed text, and new chapters get it too. The same button, now "🕓 Remove update date", takes it out of every chapter.</li>
        <li>What you type autosaves as you go; "Save to workbook" (<kbd>Ctrl+S</kbd>) also writes it to disk, if you've picked a folder with the 📁 button up top, then sends just this chapter to Google Drive, if an account is connected, and to the NAS, if it is connected. The other chapters sync with "☁ Sync now".</li>
        <li>"☁ Sync now" (<kbd>Ctrl+Alt+S</kbd>) writes every modified chapter across every workbook at once — a dot next to a name shows what hasn't hit disk yet — takes in new workbooks and chapters from the markdown folder, from Google Drive and from the NAS, and writes every chapter back. While it works, the line beside the button shows the step it has reached (for example “Writing to the folder: 12 of 40”) and each file or folder being changed in Google Drive or on the NAS, with its whole path (for example “☁ NAS: ↑ sending smb://…/markdown/Workbook/Chapter.md”), with a turning ring before the line while the sync is at work — also during the syncs that start by themselves, after a save; a message at the end says what was done. On the first run on a new device, the app asks for the folder first, then whether to bring your data from the cloud.</li>
        <li>"🔗 Connect Google" links your Google account and syncs right away; "⏏ Disconnect Google" unlinks it. Open this page over HTTP(S), not directly as <code>file://</code>, to use it.</li>
        <li>A workbook named with "TODO" gets a ☑ button that shows only chapters with an open task; the toolbar's "▣ Tasks only" does the same across every workbook regardless of its name, and shows only the unchecked "- [ ]" lines of the open chapter — not finished tasks, not the rest of the text.</li>
      </ul>
      <h3>Formatting</h3>
      <p>The toolbar has bold, italic, headings, lists, a todo list, code, a table, an image, a link, font size, text color and highlight. Select text and apply size, color and highlight in any combination. The first click on a color button opens the palette in a panel that shows the color's <code>#RRGGBB</code> and <code>hsl(…)</code> codes above it; a click on a code copies it. A second click on the button applies exactly the color it shows. The <b>A B</b> button (or <kbd>Ctrl+Shift+B</kbd>) applies the color chosen in the text palette and bold in one go. Pasting a picture (<kbd>Ctrl+V</kbd>) with a 📁 folder chosen saves it beside the chapter, in <code>markdown/&lt;workbook&gt;/&lt;chapter&gt;/</code>, and writes a link to it into the text: <code>![pasted image](&lt;chapter&gt;/img-….png)</code>. Without a folder the picture goes straight into the text as an embedded image.</p>
      <p>The <b>Aa</b> list in the Tools group sets the text size of the editor and the preview without changing the file — useful on displays where the text looks too small. The choice is kept in this browser only; "— Text size —" goes back to the default size.</p>
      <h3>Equations</h3>
      <ul>
        <li>Write equations in LaTeX: <code>$E = mc^2$</code> in the line, and <code>$$\\frac{a}{b}$$</code> on a line of its own, centred. For several lines, write <code>$$</code> on one line, the equation below and another <code>$$</code> at the end; <code>\\(…\\)</code>, <code>\\[…\\]</code> and a <code>\`\`\`math</code> block work too. Equations also work in headings, lists and table cells.</li>
        <li>The <b>∑ Equation</b> button puts the selected text between <code>$</code> signs; with nothing selected it inserts a <code>$$</code> block with an example to write over. One <kbd>Ctrl+Z</kbd> undoes it.</li>
        <li>Fractions <code>\\frac{}{}</code>, <code>\\binom{}{}</code>, roots <code>\\sqrt{}</code> and <code>\\sqrt[3]{}</code>, powers <code>x^2</code> and indices <code>a_i</code>, Greek letters <code>\\alpha</code>, sums and integrals <code>\\sum_{i=1}^n</code>, <code>\\int_0^1</code>, limits <code>\\lim_{x \\to 0}</code>, functions <code>\\sin</code>, <code>\\log</code>, growing brackets <code>\\left( \\right)</code>, <code>\\text{…}</code>, and relations, arrows and set signs by name (<code>\\leq</code>, <code>\\Rightarrow</code>, <code>\\in</code>) all work.</li>
        <li>So do accents (<code>\\hat</code>, <code>\\vec</code>, <code>\\bar</code>, <code>\\overline</code>, <code>\\underbrace</code>), <code>\\overset</code>, <code>\\boxed</code>, <code>\\color{red}{…}</code>, <code>\\not</code>, <code>\\pmod</code>, the spaces <code>\\,</code> <code>\\quad</code>, the fonts <code>\\mathbb{R}</code>, <code>\\mathcal</code>, <code>\\mathbf</code>, <code>\\mathfrak</code>, matrices <code>pmatrix</code>, <code>bmatrix</code>, <code>vmatrix</code>, <code>array</code>, <code>cases</code> and rows aligned with <code>&amp;</code> and <code>\\\\</code> (<code>aligned</code>). <code>3,14</code> stays one number. An unknown command shows in red, as written.</li>
        <li>A <code>$</code> followed by a space does not open an equation, so "costs $5 or $10" stays text; <code>\\$</code> writes a dollar sign. Equations also appear in "Export HTML", which uses the reader's own math fonts. Numbering (<code>\\tag</code>), <code>\\newcommand</code> and chemistry are not supported.</li>
      </ul>
      <h3>Calculations in tables</h3>
      <ul>
        <li>A cell that starts with <code>=</code> is a formula, as in an Excel sheet: the preview shows the result, and the cell's address and formula appear when you hover over it. The file keeps the formula; "Export HTML" shows the results, and the chart above a dated table reads the results too.</li>
        <li>Columns are letters (<code>A</code> is the first), rows are numbers, and the header is row 1, so the first data row is row 2. <code>$A$1</code> is the same as <code>A1</code>. A formula sees only its own table.</li>
        <li><code>+ - * / ^ %</code>, brackets, <code>&amp;</code> to join text and the comparisons <code>= &lt;&gt; &lt; &gt; &lt;= &gt;=</code> (and <code>×</code> <code>÷</code> <code>≤</code> <code>≥</code> <code>≠</code>) all work: <code>=B2*C2</code>, <code>=(B2+B3)/2</code>, <code>=B2*19%</code>. The order is Excel's, so <code>=-2^2</code> gives 4. Text goes in quotes (<code>"apples"</code>); <code>TRUE</code> and <code>FALSE</code> are logical values.</li>
        <li>Functions (in capitals or not): <code>SUM</code>, <code>AVERAGE</code> (or <code>AVG</code>), <code>MIN</code>, <code>MAX</code>, <code>COUNT</code>, <code>COUNTA</code>, <code>MEDIAN</code>, <code>PRODUCT</code>, <code>ROUND</code>, <code>ROUNDUP</code>, <code>ROUNDDOWN</code>, <code>INT</code>, <code>ABS</code>, <code>SQRT</code>, <code>POWER</code>, <code>MOD</code>, <code>EXP</code>, <code>LN</code>, <code>LOG</code>, <code>PI</code>, <code>IF</code>, <code>IFERROR</code>, <code>AND</code>, <code>OR</code>, <code>NOT</code>, <code>COUNTIF</code>, <code>SUMIF</code>. Separate arguments with <code>,</code> or <code>;</code>; inside formulas, decimals use a point.</li>
        <li><code>COUNTIF</code> and <code>SUMIF</code> take a condition such as <code>"&gt;5"</code>, <code>"&lt;&gt;0"</code>, <code>"apples"</code>, a number or a date: <code>=COUNTIF(B2:B9, "&gt;100")</code>, <code>=SUMIF(A2:A9, "apples", C2:C9)</code>.</li>
        <li><code>B2:B5</code> is a range, <code>B2:D5</code> a rectangle; <code>B:B</code> (or <code>B:D</code>) takes everything typed under the header in the column, without formulas, so a “Total” row with <code>=SUM(B:B)</code> does not add itself and stays right when <b>⊞+ Row</b> adds rows.</li>
        <li>Numbers in cells may use a comma or a point and a short unit (<code>12,5 lei</code>, <code>€ 3</code>, <code>3 kg</code>); <code>20%</code> means 0.2. Thousands separators are not read. When the table's numbers use a comma, so do the results.</li>
        <li>Errors show in red and pass on to the cells that use them; the explanation is where the formula appears: <code>#DIV/0!</code> division by zero, <code>#REF!</code> the cell is not in the table, <code>#NAME?</code> unknown function, <code>#VALUE!</code> a number is needed here, <code>#NUM!</code> the result is not a number, <code>#CIRC!</code> the formula uses itself, <code>#ERR!</code> the formula cannot be read. <code>=IFERROR(B2/C2, 0)</code> shows something else instead of the error.</li>
        <li><code>\\=</code> at the start of a cell keeps the text as written; <code>==</code> and <code>=&gt;</code> stay text. References to another table or chapter, <code>VLOOKUP</code> and named ranges are not supported; search and the graph see the formula, not the result.</li>
      </ul>
      <h3>Dates and times in calculations</h3>
      <ul>
        <li>A cell with a date (<code>2026-12-01</code>, <code>01.12.2026</code>, <code>01/12/2026</code> — day first —, <code>@2026-12-01 08:30</code>) or a time (<code>9:00</code>, <code>7:30</code>, <code>51:15</code>, the range <code>9:00 - 12:30</code>, which means 3:30) takes part in calculations as a date or a time. A day that does not exist (<code>31.02.2026</code>) stays text.</li>
        <li>Differences: two dates give the number of days (<code>=B2-A2</code> → <code>24</code>); two times, or dates with times, give hours:minutes (<code>8:45</code>, over a day <code>32:30</code>). A date plus a number is that many days later (<code>=A2+30</code>); a date plus a time gives the date with the time.</li>
        <li>A number beside a date or a time means days, as in Excel; to add hours write <code>+"2:30"</code> or <code>+TIME(2,30,0)</code>. A time multiplied or divided by a number stays a time (<code>=D2*2</code> → <code>17:00</code>), and a time divided by a time is a number (<code>="8:00"/"0:30"</code> → 16).</li>
        <li><code>SUM</code> adds times past 24 hours (<code>37:30</code>); <code>AVERAGE</code>, <code>MIN</code> and <code>MAX</code> work on times and dates. <code>=HOURS(D5)*20</code> turns hours into a number, for pay; <code>MINUTES</code> does the same in minutes (these two are not in Excel). For a night shift, <code>=MOD(C2-B2, 1)</code> gives <code>8:00</code> from 22:00 to 6:00.</li>
        <li>Functions: <code>TODAY</code>, <code>NOW</code>, <code>DATE(year, month, day)</code>, <code>TIME(hours, minutes, seconds)</code>, <code>YEAR</code>, <code>MONTH</code>, <code>DAY</code>, <code>HOUR</code>, <code>MINUTE</code>, <code>SECOND</code>, <code>DAYS(end, start)</code>, <code>DATEDIF(start, end, "Y")</code> (<code>"Y"</code> years, <code>"M"</code> months, <code>"D"</code> days, <code>"YM"</code> months beyond the years, <code>"MD"</code> days beyond the months, <code>"YD"</code> days beyond the years), <code>EDATE</code> (31 January + one month = 28 February), <code>EOMONTH</code>, <code>WEEKDAY</code> (<code>WEEKDAY(d, 2)</code>: Monday = 1), <code>ISOWEEKNUM</code>, <code>NETWORKDAYS(start, end, holidays)</code> and <code>WORKDAY(start, days, holidays)</code> — working days, Monday–Friday; the holidays are a range of cells with dates.</li>
        <li>A date inside a formula goes in quotes: <code>="2026-12-25"-TODAY()</code>, <code>=IF(B2&gt;"2026-12-10", "late", "on time")</code>, <code>=COUNTIF(A2:A9, "&gt;=2026-12-01")</code>. Results take the shape of the table's first date (<code>01.12.2026</code> or <code>2026-12-01</code>). <code>TODAY()</code> changes every day; "Export HTML" keeps the value of the day it was exported. Dates with month names and American month-first dates are not supported.</li>
      </ul>
      <h3>[[Wikilinks]] and #tags</h3>
      <ul>
        <li>Type <code>[[</code> for note suggestions (↑↓ to move, Enter/Tab to insert, Esc to dismiss), or use the ⟦⟧ Note link button / <kbd>Ctrl+Shift+L</kbd>.</li>
        <li><code>[[Note]]</code> opens a chapter; <code>[[Note#Section]]</code> jumps to a heading; <code>[[Note#^anchor]]</code> jumps to one block; <code>[[#Section]]</code> links inside the current note.</li>
        <li><code>![[image.png]]</code> embeds a picture; <code>![[Note]]</code> becomes a card that opens the note.</li>
        <li><code>#tag</code> marks a word as a tag.</li>
        <li>A link to a note that doesn't exist yet is still a link — following it creates the chapter.</li>
      </ul>
      <h3>The knowledge graph</h3>
      <p>The "Graph" button or <kbd>Ctrl+3</kbd> shows notes as connected nodes — look at just the open note, the whole workbook, or everything you've written. The panel on the left has Filters, Groups, Display and Forces.</p>
      <h3>Causality diagram</h3>
      <ul>
        <li>Inside the graph, the "⇄ Causality" switch draws key words and what causes what, instead of notes and links.</li>
        <li>Write the relation on a line of its own: <code>stress -&gt; insomnia -&gt; stress</code>. <code>-&gt;</code> means "more of this, more of that", <code>-|</code> means "more of this, less of that", and <code>~&gt;</code> / <code>~|</code> mark an effect that arrives later.</li>
        <li>Arrow with text: <code>Buyers -[buy]&gt; 1000 shares -[at a price of]&gt; 102 RON</code>. In the preview, <code>-[text]&gt;</code> is a solid arrow, long enough for the text, with the text written above it; a plain <code>-&gt;</code> looks the same as before.</li>
        <li>The other arrow kinds take text too: <code>-[text]|</code> has a bar at the end ("more of this, less of that"), and <code>~[text]&gt;</code> / <code>~[text]|</code> draw a dashed line for an effect that comes later.</li>
        <li>As before, the whole line has to be a chain, so an arrow in the middle of a sentence is left alone. The text can't contain square brackets and is limited to 64 characters.</li>
        <li>The causality diagram ignores the text and reads the arrow as before.</li>
        <li>A chain that closes on itself is a loop: <b>R</b> if it amplifies itself (a vicious or virtuous circle), <b>B</b> if it balances itself. Loops are listed in the panel — rest on one to light it up on the canvas, click to pin it.</li>
        <li>A key word may also be written as <code>[[Note]]</code> or <code>#tag</code> — the diagram takes the word, the preview keeps the link.</li>
      </ul>
      <h3>The garden toolbox</h3>
      <p>The 🌱 button or <kbd>Ctrl+5</kbd> reads the garden workbook and pulls three tables out of it. Write the day as <code>@22.07.2026</code> and below it what you did, in your own words:</p>
      <ul>
        <li><b>Activities</b> — a line with an interval becomes an activity with a duration: <code>udat rand 5 in sm 06:02 - 06:30, 250 l apa</code> → Watering, Solar mare, 28 m, 250 l. Litres only count where the line says they are water, so "am rămas cu 60 l" (what was left) stays out of the total.</li>
        <li><b>Harvest</b> — <code>cules din s1: 340 g vinete, 800 g ardei</code> gives one row per plant, in grams. The other order works too (<code>zucchini 450 g</code>), and so does no colon (<code>cules din sm 5,3 kg rosii</code>).</li>
        <li><b>Mowing</b> — <code>cosit 4 ture … din gg</code> or <code>cosit 4 gn</code> counts both the times and the rounds, per plot.</li>
      </ul>
      <p>Plot codes (<code>sm</code>, <code>s1</code>, <code>s2</code>, <code>gg</code>, <code>gp</code>, <code>gn</code>, "solar mare"…) and plant names are matched with their synonyms; anything not on the list is kept exactly as written. Filter by date, place, plant or activity, group by day / month / place / plant, and the total at the bottom follows the filter — "Up to" starts at today, so it is the running total so far. ⇩ CSV saves exactly what is on screen, and clicking a row takes you to that line in the text.</p>
      <h3>Photos and films from a folder</h3>
      <p>The 📸 button or <kbd>Ctrl+6</kbd> opens a folder — subfolders and all — and reads out of every photo and every film what the camera wrote into the file: <b>when</b> it was taken and <b>where</b>. The "Date from" column says which source answered: <b>metadata</b> (EXIF in a photo, the <code>moov</code> boxes in a film), <b>file name</b> (a date in the name, when the metadata has none) or <b>file date</b> (what the disk says — the last resort).</p>
      <ul>
        <li><b>Name from the file name</b> — the rule is "whatever is not a date and not a clock": <code>2024-07-12 Ana la mare.jpg</code> leaves "Ana la mare", <code>IMG_20240712_153000.jpg</code> leaves nothing, and <code>Casa 12.png</code> keeps its 12.</li>
        <li><b>Place (^@) from GPS</b> — the coordinates become a <code>^@44.4268, 26.1025</code> marker, so they go straight onto the <b>map</b> (🗺).</li>
        <li>It writes as a <b>list</b> (a line with an <code>@date</code>, the name and the file), as a <b>timeline</b> (<code>#date - !what</code>) or as a <b>table</b>. The tick on each row decides what gets written; ⇩ CSV saves everything on screen.</li>
      </ul>
      <h3>Search and filter</h3>
      <p>🔍 Find, <kbd>Ctrl+4</kbd> or <kbd>Ctrl+Shift+F</kbd> opens search: chapter / workbook / everything, with Aa (match case), ⌈ab⌉ (whole words), .* (regular expression) and ăâ (ignore diacritics, on by default) toggles, plus filters by line kind and by tag.</p>
      <p>The toolbar filters can narrow the workbooks and preview to one assignee or tasks with the selected importance. "▣ Tasks only" keeps just unchecked task lines.</p>
      <h3>Quick idea capture</h3>
      <p>The 💡 button or <kbd>Ctrl+Alt+I</kbd> opens one box: write "Chapter name: idea" and the text lands there — or, with no name, in the "Idei" workbook, under today's chapter. The Chapter field starts on the chapter you are editing; type to search chapter titles and pick one, or press × to clear it. A chapter you pick always wins and the text goes in as written. <kbd>Ctrl+Enter</kbd> files it, <kbd>Esc</kbd> closes the box.</p>
      <h3>Importance markers</h3>
      <p><code>!nice</code> 🌱, <code>!important</code> ⭐, <code>!vital</code> 🔥 — from the toolbar select or <kbd>Ctrl+Alt+1/2/3</kbd> (<kbd>Ctrl+Alt+0</kbd> clears). Clicking a pill searches for everything else carrying the same marker.</p>
      <h3>Task status</h3>
      <p>A task can be to do (<code>- [ ]</code>), in work (<code>- [ ] ~inwork</code>), on hold (<code>- [ ] ~onhold</code>), blocked (<code>- [ ] ~blocked</code>), or done (<code>- [x]</code>). Pick a status in the toolbar for the task at the caret or the selected tasks — or, faster, <kbd>Ctrl+Shift+7</kbd> to do, <kbd>Ctrl+Shift+8</kbd> in work, <kbd>Ctrl+Shift+9</kbd> done: a plain paragraph becomes a task, an existing one changes state, and the caret stays put. The ☰ Navigation panel lists the tasks under their headings, with a count per state; pressing a state there hides it, and the icon in front of a task moves it to the next state. The preview checkbox marks a task done or returns it to to do.</p>
      <p>The ▦ Kanban button opens the current chapter as a task board. Select one chapter, one workbook, or every workbook, then search, filter, and move tasks between states. Write <code>start@2026-09-24</code> or <code>end@2026-09-30</code> in a task to show its start or due date.</p>
      <p>The ▤ Gantt button draws the current chapter's tasks across days, including unsaved edits. Put <code>#1</code> on a task and <code>$1</code> on tasks that depend on it; arrows show the dependencies. <code>start@</code> and <code>end@</code> set the date range; an undated task appears on today's date. Click a task title to jump to its line in the editor.</p>
      <h3>Assignee marker</h3>
      <p><code>&gt;&gt;Name</code> can appear anywhere in the text, including outside a task, to mark a responsible person. The leading <code>Name&gt;&gt; text</code> form also works.</p>
      <h3>The @date marker</h3>
      <p><code>@2026-09-03</code>, <code>@2026-09-03 14:00</code>, <code>@2026-09-03 14:00-15:30</code>, or a day range with <code>..</code> — written anywhere in the text. 📅 "Push dates" or <kbd>Ctrl+Alt+D</kbd> sends the markers of the open chapter (or file) to the Calendar page; what other chapters sent stays there. 📆 Calendar, beside it, opens the page.</p>
      <h3>Durations from time ranges</h3>
      <p>A range like <code>9:21 - 9:34</code> or <code>09:21-9:34</code> (spaces around "-" optional) shows its length in the preview, "⏱ 13 min". At the end of each section — before the next heading or at the end of the text — a "Total time" line adds up the section's durations. A range past midnight (<code>23:30-0:15</code>) counts correctly; the times inside an <code>@date</code> are not added.</p>
      <h3>The ≥ and ≤ signs</h3>
      <p><code>&gt;=</code> and <code>&lt;=</code> show as <b>≥</b> and <b>≤</b> in the preview and in diagrams; the editor keeps the text as written. Inside <code>\`code\`</code>, code blocks and link addresses they stay unchanged.</p>
      <h3>The ^@ place marker</h3>
      <p><code>^@Peleș Castle</code>, <code>^@12 Lipscani Street, Bucharest</code> or <code>^@44.4268, 26.1025</code> — a name, an address or coordinates, written to the end of the line. What follows a <code>|</code> is a note, and a <code>#tag</code> ends the address and stays the line's.</p>
      <p>As you write a place, a small popup appears under it: <kbd>Enter</kbd> (or 🔎) looks for proposals, clicking one shows it on the map, and <b>OK</b> writes its coordinates after the name — <code>^@Peleș Castle (45.35998, 25.54264)</code> — so the place stays linked to that point on the map. <kbd>↑</kbd><kbd>↓</kbd> and <kbd>Enter</kbd> choose from the keyboard, <kbd>Esc</kbd> closes it. To choose another point, delete the brackets.</p>
      <p>The 🗺 Map button, right of 📆 Calendar, (or <kbd>Ctrl+Alt+M</kbd>) opens the Map page with the chapter's places, laid out in layers by the heading above each one. Clicking a place in the preview opens the Map right there.</p>
      <h3>Timeline</h3>
      <ul>
        <li>A line written <code>#1969 - !First man on the Moon</code> is one entry: <code>#</code> opens the date, <code>!</code> opens what happened, and the <code>-</code> between them ties the two together.</li>
        <li>Lines written one under the other are a single timeline — an SVG drawing with a dot per entry, placed where its date falls between the first and the last, and the list under it, numbered the same.</li>
        <li>The date can be a year, a month or a day: <code>#1969</code>, <code>#2026-09</code>, <code>#2026-09-21</code>, <code>#21.09.2026</code>.</li>
        <li>After the <code>!</code> write text, a picture — <code>![moon](moon.png)</code> — or a link — <code>![Apollo 11](https://nasa.gov)</code>. The same shape; where it points says which it is.</li>
        <li>The ⏳ Timeline toolbar button writes three lines to write over.</li>
      </ul>
      <h3>Charts from tables</h3>
      <ul>
        <li>A table with dates in its first column and numbers in the others gets a line chart above it: one line per number column (up to five).</li>
        <li>Write the dates as <code>2026-11-08</code>, <code>08.11.2026</code> or <code>2026-11</code>; the rows may be in any order. Numbers may use a comma or a point and a short unit: <code>89,7 kg</code>.</li>
        <li>Text columns are notes, shown with the point. An empty cell skips the point.</li>
        <li>The <b>⊞+ Row</b> button (beside “Task status”, also on phones; shown only when the chapter has a table) adds a row with the current date and time: below the row at the cursor or, when the cursor is not in a table, after the table's last row. The date and time are written like the other rows (for example <code>@2026-11-13 10:28</code>), and the cursor lands in the first empty cell.</li>
        <li>Hover over or touch the chart to see the nearest point, with its date, value and note. <kbd>Tab</kbd> reaches the chart, and <kbd>←</kbd> <kbd>→</kbd> <kbd>Home</kbd> <kbd>End</kbd> move between points.</li>
      </ul>
      <h3>Diagrams</h3>
      <ul>
        <li>The ◇ Diagram button opens a full-screen editor for a <b>flowchart</b>, a <b>mind map</b>, a <b>sequence diagram</b>, <b>cards</b> or trading <b>candlesticks</b>; "Insert into note" writes the diagram into the chapter as a block of text. <code>✎ Edit</code> or a double-click on the drawing in the preview reopens it.</li>
        <li>Flowchart: <code>\`\`\`flow</code>, then lines like <code>start: pill 40,40 160x60 | Start</code>, <code>step: rect | Step</code>, <code>start -> step | yes</code> (<code>-></code> arrow, <code>--></code> dashed, <code>--</code> line, <code>&lt;-></code> both ways).</li>
        <li>Mind map: <code>\`\`\`mindmap</code>, then an indented outline — <code>Idea</code>, <code>&nbsp;&nbsp;Branch 1</code>, <code>&nbsp;&nbsp;&nbsp;&nbsp;Detail</code>. The layout is automatic.</li>
        <li>In a flowchart: <kbd>V</kbd> select, <kbd>A</kbd> connector, <kbd>R</kbd> rectangle, <kbd>D</kbd> decision, <kbd>E</kbd> ellipse, <kbd>T</kbd> text; <kbd>F2</kbd>/<kbd>Enter</kbd> or a double-click writes the label; <kbd>Del</kbd> deletes.</li>
        <li>Transform the selected shape: drag it to move it or nudge it with the arrow keys (<kbd>Shift</kbd>: 1 px at a time); drag a corner to scale it (<kbd>Shift</kbd> keeps the proportions); the X, Y, W, H fields place it exactly, and ⊖ / ⊕ shrink or enlarge it about its centre.</li>
        <li>In a mind map: <kbd>Tab</kbd> child, <kbd>Enter</kbd> sibling, <kbd>F2</kbd> rename, the arrow keys move the selection, <kbd>Del</kbd> deletes the branch.</li>
        <li>Connection dots: select a shape or a node and drag from one of its 8 dots; dropped on a dot, the end stays pinned there (<code>ask.e -> end.nw</code>), dropped on the body it is automatic. The ends of a selected arrow can be moved.</li>
        <li>Mind maps are free: drag a node and its branch comes with it (<code>{140,-80 #C4643C}</code> in the text); a colour you pick belongs to that node only; <code>↺ Auto layout</code> puts everything back.</li>
        <li>Sequence diagram: <code>\`\`\`sequence</code>, then <code>participant Ana</code>, <code>Ana -> Bogdan | sends</code>, <code>Bogdan --> Ana | replies</code> (dashed), <code>note Bogdan | text</code>. Steps are numbered for you. In the editor: click a participant, message or note to rewrite it; drag a participant to move it; drag from one lifeline to another to add a message; <b>+ Participant</b>, <b>+ Message</b>, <b>+ Note</b> add elements; for a selected message pick From / To, a solid or dashed arrow, ⇄ the direction and ↑ ↓ the order; Del deletes.</li>
        <li>A line of a shape written as a cause-and-effect chain — <code>stress -&gt; insomnia</code>, <code>effort ~| fatigue</code>, <code>Buyers -[buy]&gt; shares</code> — is drawn inside the shape, with its key words and the arrows between them, in every diagram.</li>
        <li><b>Cards</b> (<code>\`\`\`cards</code>): coloured boxes with text, tables, fields and calculations — see "Cards" and "Calculations in cards" below.</li>
        <li><b>Candlesticks</b> (<code>\`\`\`candles</code>): trading candles with their parts named — see "Candlesticks" below.</li>
        <li><code>⤓ SVG</code> / <code>⤓ PNG</code> download the diagram on a white background, from the editor or from the drawing in the preview.</li>
        <li><b>Margin</b> in the editor's bar sets the space (in px) between the drawing and its frame in the preview: a small number pulls the frame in around the drawing and leaves it larger. It is written into the block as <code>%% margin: 4</code>; an empty field goes back to the usual space. In the editor, the dashed outline shows where the preview's frame will be.</li>
        <li>The ✏ Sketch button opens Mazgaleste: choose the canvas size (a preset or width × height), draw with every tool on that page, then "↩ To Markdown" brings the drawing back into the chapter as a picture, where the cursor was; with a 📁 folder chosen, the drawing is saved as a file beside the chapter and the text keeps only its link, as for a pasted picture. Every picture in the preview shows a ✎: it opens Mazgaleste on that picture, and "↩ To Markdown" replaces it with the drawing; a picture that is a file in the folder is written over.</li>
        <li>In both: <kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Shift+Z</kbd> undo and redo inside the diagram, the wheel zooms, two fingers pinch-zoom, <kbd>Esc</kbd> cancels.</li>
      </ul>
      <h3>Cards</h3>
      <p>Coloured boxes side by side — a small caption on top, a title, text, equations, tables, fields you type in and computed results. The text stays text: the page's search (🔍) and the browser's find see it, and it can be selected and copied.</p>
      <ul>
        <li>Open them from <b>◇ Diagram</b> → <b>Cards</b>: the cards on the left, their text on the right, redrawn as you type. <b>Example…</b> puts in a ready-made model (cards side by side, comparison tables or a calculator) and <kbd>Ctrl+Z</kbd> takes it back. "Insert into note" writes a <code>\`\`\`cards</code> block into the chapter; it can also be typed straight into the editor. <code>✎ Edit</code>, under the cards, reopens them; a double-click only selects a word. Beside the text, the <b>A</b> button colours the selected text and <b>A B</b> (or <kbd>Ctrl+Shift+B</kbd>) applies the chosen colour and bold in one go; <kbd>Ctrl+B</kbd> makes it bold — as in the note's toolbar.</li>
        <li><code>card bid #green solid wide | Buyers</code> starts a card. Every part is optional: a name (<code>bid</code>, for calculations), a colour — <code>#green</code> <code>#red</code> <code>#amber</code> <code>#yellow</code> <code>#blue</code> <code>#violet</code> <code>#teal</code> <code>#gray</code> <code>#navy</code> <code>#olive</code> or any <code>#RRGGBB</code> —, <code>solid</code> (the card filled, with light or dark text to suit the colour), <code>wide</code> (the whole row), and after <code>|</code> the small caption on top.</li>
        <li>In a card: <code># Title</code> (<code>##</code> and <code>###</code> smaller), lines of text with <code>**bold**</code>, <code>*italic*</code>, links and equations <code>$x^2$</code> — each line stays a line, and a blank line starts a new paragraph. <code>&gt; text</code> makes a note box, <code>- text</code> a list, <code>---</code> a rule, and <code>$$…$$</code> on a line a centred equation.</li>
        <li>Table: the first row is the header, in the card's colour; the <code>|---|---:|</code> row is optional (<code>---:</code> aligns right, <code>:---:</code> centre); <code>!|</code> at the start of a row highlights it. Number columns align right by themselves, and a card holding only a table shows it edge to edge.</li>
        <li><code>%% columns: 3</code> fixes the number of columns; otherwise as many fit as there is room for, and in a narrow preview the cards stack. Text before the first <code>card</code> makes a card without a caption.</li>
      </ul>
      <h3>Calculations in cards</h3>
      <ul>
        <li><code>input n = 20 | Number of shares</code> — a field you can type in; the number in the text is where it starts. As you type, every result of the block is worked out again at once, and the note does not change. <b>↺ Reset</b> puts the card's fields back to the values in the text. A decimal comma or point both work (<code>49,80</code>).</li>
        <li><code>let mid = (bid + ask) / 2</code> — a computed name, not shown on the card.</li>
        <li><code>value cost = n * ask : lei #FB7185 | Cost | note</code> — a computed name shown in a box: the label, the result in large type (in the colour given) and a small note. Boxes on neighbouring lines sit side by side.</li>
        <li><code>tile #blue | Label | {=a} ({=b : %}) | note</code> — a box with any text in place of the large result.</li>
        <li><code>{=n * ask : lei}</code> writes a result anywhere in the text: titles, labels, notes, lists, cells. The format comes after a space and <code>:</code> — <code>: lei</code> gives <code>1,020.00 lei</code>, <code>: 1</code> one decimal, <code>: %</code> a percentage (<code>0.0235</code> → <code>2.35%</code>), <code>: 0 pcs</code> no decimals; without a format the number shows in full. Numbers follow the page language (<code>1.020,00</code> in Romanian, <code>1,020.00</code> in English), negatives with <code>−</code>.</li>
        <li>The formulas are the tables' ones: <code>+ - * / ^ %</code>, comparisons, <code>SUM</code>, <code>AVERAGE</code>, <code>MIN</code>, <code>MAX</code>, <code>ROUND</code>, <code>IF</code>, <code>IFERROR</code>, dates and times. Names use letters without diacritics, digits and <code>_</code>; upper or lower case does not matter.</li>
        <li>In a card's table a cell <code>=B2*C2 : lei</code> is a formula (the header is row 1) and may use names too (<code>=D2*(1+vat)</code>). From anywhere else, the table of the card named <code>bids</code> is read as <code>bids.B2</code> (a cell), <code>bids.B2:B4</code> (a range) or <code>bids.B</code> (column B under the header, without formulas): <code>{=asks.B2 - bids.B2 : lei}</code>, <code>{=AVERAGE(bids.B) : lei}</code>.</li>
        <li>Hovering over a result shows its formula. Errors are red, with the reason on hover: <code>#NAME?</code> unknown name, <code>#CIRC!</code> uses itself, <code>#DIV/0!</code> division by zero, <code>#REF!</code> a cell or table that does not exist, <code>#ERR!</code> the formula cannot be read.</li>
        <li>"Export HTML" keeps the cards with the values in the text; the fields cannot be changed there. Not supported: moving cards with the mouse, cards inside cards, <code>{=…}</code> inside an equation, SVG/PNG download.</li>
      </ul>
      <p>Example 1 — three cards side by side (a "Bid / Ask / Spread" explainer):</p>
      <pre>\`\`\`cards
card bid #green | Buyers / Demand
# BID
The highest price a buyer pays **now**.
If you press **Sell at market**, you sell at the Bid.

card ask #red | Sellers / Supply
# ASK
The lowest price a seller asks **now**.

card spread #amber | The difference (Ask − Bid)
# SPREAD
The basic rule: **Ask &gt; Bid**, always.
\`\`\`</pre>
      <p>Example 2 — two comparison tables and a calculation across them:</p>
      <pre>\`\`\`cards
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
\`\`\`</pre>
      <p>Example 3 — a calculator: type in the fields and the results change at once:</p>
      <pre>\`\`\`cards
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
&gt; **Limit order** in the middle (**{=mid : lei}**): you pay **{=n * mid : lei}**,
&gt; saving {=buy - n * mid : lei}.
$$\\text{saving} = n \\cdot \\left(ask - \\frac{bid + ask}{2}\\right)$$
\`\`\`</pre>
      <p>Example 4 — formulas in a table, with a name and a total used in the text:</p>
      <pre>\`\`\`cards
card cart #blue | Shopping cart
let vat = 19%
| Item | Quantity | Price | Total |
|---|---:|---:|---:|
| Apples | 3 | 2.50 | =B2*C2 : lei |
| Pears | 2 | 4 | =B3*C3 : lei |
| Total | | | =SUM(D2:D3) : lei |
With VAT: **{=cart.D4 * (1 + vat) : lei}**
\`\`\`</pre>
      <h3>Candlesticks</h3>
      <p>Trading candles (open, high, low, close) with their parts named and arrows pointing at them, price levels and an axis — for trading lessons or a short chart.</p>
      <ul>
        <li>Open them from <b>◇ Diagram</b> → <b>Candlesticks</b>: the drawing on the left, the text on the right. <b>Example…</b> puts in a model (parts of a candle, a price chart, candle shapes); <kbd>Ctrl+Z</kbd> takes it back.</li>
        <li>One candle per line: <code>name | values | parts</code>. The values are <code>O H L C</code> (open, high, low, close — four numbers) or a shape: <code>bull</code>, <code>bear</code>, <code>doji</code>, <code>hammer</code>, <code>star</code>. A close above the open makes the candle green, below it red.</li>
        <li>The parts, separated by commas: <code>high</code>, <code>low</code>, <code>open</code>, <code>close</code>, <code>body</code>, <code>upper</code> (upper wick), <code>lower</code> (lower wick), or several at once: <code>all</code>, <code>wicks</code>, <code>prices</code>. The Romanian words work too (maxim, minim, deschidere, închidere, corp, sus, jos, toate).</li>
        <li>Your own text for a part: <code>close=Closing Price {v}</code> — <code>{v}</code> puts in the value, <code>\\n</code> starts a new line. <code>values</code> writes the price after each name; <code>left</code> / <code>right</code> chooses the side the names go (the first candle has them on the left, the others on the right).</li>
        <li><code>title Text</code> — the title on top; <code>level 108 | Resistance</code> — a dashed line at that price (<code>level 96 #3B82F6 | Support</code> colours it); <code>axis</code> — the price axis on the left, and the candle names move underneath, like a chart's dates; <code>colors #16A34A #DC2626</code> — the rising and falling colours.</li>
        <li>By hand, in the editor: a click on a candle, a name, a level or the title chooses it. <b>Drag</b> a name to move it (written <code>close@12:-8</code>), the dots on the chosen candle to change its high, low, open or close, a level to change its price, a candle along the row to move it. The <b>High … Lower wick</b> buttons show or hide the parts on the chosen candle (or on all, when none is chosen); the bar also has <b>+ Candle</b>, <b>+ Level</b>, <b>Axis</b>, the title, the colours, and the name and values of the chosen candle. <kbd>Del</kbd> deletes what is chosen (a name is only hidden), <kbd>Esc</kbd> stops a drag.</li>
        <li>A line that is not understood is not drawn and is counted in the note under the drawing. ⤓ SVG / ⤓ PNG, <b>Margin</b> and ⤢ Fit work as for the other diagrams.</li>
      </ul>
      <pre>\`\`\`candles
title Candlestick Components
Bullish Candlestick | bull | all
Bearish Candlestick | 80 100 0 35 | high, low, close=Close {v}, body
\`\`\`</pre>
      <h3>Undo / redo</h3>
      <p><kbd>Ctrl+Z</kbd> undoes, <kbd>Ctrl+Shift+Z</kbd> or <kbd>Ctrl+Y</kbd> redoes — the editor's own history, separate from the browser's, which keeps up with every toolbar action too.</p>
      <h3>Import / export</h3>
      <p>"Import DOCX" brings in a Word file as markdown; "Export HTML" writes a self-contained page, with a copy button on its code blocks.</p>
      <h3>Voice dictation</h3>
      <p>The 🎙 icon in the toolbar transcribes speech straight at the caret, using the settings saved on the "Caiet vocal" page.</p>
      <p>The spoken language — Romanian or English — is detected on its own and the text is never translated (except for browser dictation, which uses the language chosen in Caiet vocal).</p>
      <h3>Shortcuts</h3>
      <p>
        <kbd>Ctrl+S</kbd> save to workbook · <kbd>Ctrl+Shift+S</kbd> export file · <kbd>Ctrl+Alt+S</kbd> sync now (saves all modified) ·
        <kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Shift+Z</kbd> / <kbd>Ctrl+Y</kbd> undo/redo ·
        <kbd>Ctrl+B</kbd> bold · <kbd>Ctrl+Shift+B</kbd> text-palette color + bold · <kbd>Ctrl+I</kbd> italic · <kbd>Ctrl+K</kbd> link · <kbd>Ctrl+Shift+K</kbd> code block ·
        <kbd>Ctrl+Shift+1..6</kbd> headings H1-H6 · <kbd>Ctrl+Shift+7/8/9</kbd> task to do / in work / done ·
        <kbd>Ctrl+Shift+.</kbd> / <kbd>Ctrl+Shift+,</kbd> next / previous heading or task (in the editor, preview and navigation) ·
        <kbd>Ctrl+Enter</kbd> / <kbd>Ctrl+Shift+Enter</kbd> blank line after/before · <kbd>Alt+↑/↓</kbd> move line · <kbd>Ctrl+Alt+↑/↓</kbd> add a cursor above/below, <kbd>Alt+Click</kbd> add (or remove) a cursor where you click, to edit several places at once (<kbd>Esc</kbd> back to one cursor) ·
        <kbd>Ctrl+L</kbd> select the line (press again for the paragraph) · <kbd>Ctrl+Shift+/</kbd> select and copy the whole block up to the next heading or task, without its opening markers ·
        <kbd>Ctrl+\\</kbd> source only → preview only → both ·
        <kbd>Ctrl+1</kbd> navigation · <kbd>Ctrl+2</kbd> workbooks · <kbd>Ctrl+4</kbd> / <kbd>Ctrl+Shift+F</kbd> search · <kbd>Ctrl+3</kbd> graph · <kbd>Ctrl+5</kbd> garden · <kbd>Ctrl+6</kbd> photos ·
        <kbd>Ctrl+Shift+L</kbd> [[note]] link ·
        <kbd>Ctrl+Alt+I</kbd> quick idea · <kbd>Ctrl+Alt+D</kbd> push dates to calendar · <kbd>Ctrl+Alt+M</kbd> map ·
        <kbd>Ctrl+Alt+1/2/3</kbd> importance (<kbd>Ctrl+Alt+0</kbd> clears) ·
        <kbd>F2</kbd> renames the selected workbook/chapter · <kbd>Esc</kbd> closes whatever's open.
      </p>
      <p>Drag the line between the source and the preview to widen a pane; dragged to an edge, it hides the pane there, and a double-click on it brings back equal halves. The <kbd>‹</kbd> <kbd>›</kbd> arrows on the line push it to one side or the other, and <kbd>⤢</kbd> in a pane's header keeps only that pane (<kbd>◫</kbd> shows both again). The choice is remembered.</p>
      <p>On a phone or tablet, while a text field has the caret, a bar with <kbd>Ctrl</kbd>, <kbd>Shift</kbd>, <kbd>Alt</kbd>, the <kbd>:</kbd> <kbd>-</kbd> <kbd>_</kbd> keys and the arrows <kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> appears above the keyboard. Tap a modifier, then the letter or digit on the phone keyboard: <kbd>Ctrl</kbd> then <kbd>B</kbd> makes bold. One tap holds the key for a single press, two taps keep it on until you tap it again. <kbd>Shift</kbd> + arrows extends the selection; hold an arrow to repeat it. The keys start hidden: tap <kbd>▴</kbd> to show them and <kbd>▾</kbd> to hide them; the choice is remembered.</p>
    `
  }
};
let UI = "ro";
function t(k,a){ const v = I18N[UI][k]; return typeof v === "function" ? v(a) : v; }
const LANG_KEY = "scula:ui-lang";
const store = (function(){
  const hasWS = typeof window.storage === "object" && window.storage && typeof window.storage.get === "function";
  let ls = null;
  if(!hasWS){
    try{ localStorage.setItem("__md","1"); localStorage.removeItem("__md"); ls = localStorage; }
    catch(e){ ls = null; }
  }
  const mem = {};
  return {
    async get(k){
      if(hasWS){ try{ const r = await window.storage.get(k); return r ? r.value : null; }catch(e){ return null; } }
      if(ls){ try{ return ls.getItem(k); }catch(e){ return null; } }
      return mem[k] || null;
    },
    async set(k,v){
      if(hasWS){ try{ await window.storage.set(k,v); return; }catch(e){} }
      if(ls){ try{ ls.setItem(k,v); return; }catch(e){} }
      mem[k] = v;
    }
  };
})();
const UI_ATTRS = ["placeholder", "title", "aria-label", "value", "alt"];
function applyUILang(){
  document.documentElement.lang = UI;
  document.querySelectorAll("[data-i]").forEach(el => { el.textContent = t(el.getAttribute("data-i")); });
  UI_ATTRS.forEach(attr => {
    const d = "data-i-" + attr.replace("aria-label", "aria");
    document.querySelectorAll("[" + d + "]").forEach(el => el.setAttribute(attr, t(el.getAttribute(d))));
  });
  const navBtn = document.getElementById("navLangBtn");
  if(navBtn) navBtn.textContent = UI === "ro" ? "EN" : "RO";
  try{ localStorage.setItem(LANG_KEY, UI); }catch(e){}
  if(typeof updateStatus === "function") updateStatus();
  // The navigation panel's task counts and chips are generated too.
  if(typeof updateNav === "function") updateNav();
  // The workbook tree is generated, not markup, so data-i can't reach it.
  // wbBooted is a `var` on purpose: this runs before the rest of the script.
  if(typeof renderWorkbooks === "function" && wbBooted) renderWorkbooks();
  // Same for the graph's legend, groups and counts, while it is open.
  if(typeof gvRepaintLang === "function" && gvLangReady) gvRepaintLang();
  // And for the search panel's generated chips, results and counts.
  if(typeof fdRepaintLang === "function" && fdReady) fdRepaintLang();
  // And for the garden toolbox, whose whole table is generated.
  if(typeof gdRepaintLang === "function" && gdReady) gdRepaintLang();
  // And for the photo table, whose every column and cell is generated.
  if(typeof mbRepaintLang === "function" && mbReady) mbRepaintLang();
  // And for the "@date" pills, whose label is a formatted date, not a key.
  if(typeof calRepaintLang === "function") calRepaintLang();
  // The Drive-sync button's label depends on the connection, not on a
  // data-i key, so it repaints itself — docs/FEATURES.md § O.
  if(typeof paintCloud === "function") paintCloud();
  // The split's ⤢ / ◫ and ‹ / › titles depend on which pane is shown.
  if(typeof splitPaint === "function") splitPaint();
}
window.addEventListener("scula-ui-lang", e => { UI = e.detail; applyUILang(); store.set(LANG_KEY, UI); if (document.getElementById('help-modal').classList.contains('open')) paintHelp(); });
(async function initUILang(){
  let saved = null;
  try{ saved = await store.get(LANG_KEY); }catch(e){}
  UI = saved === "en" || saved === "ro" ? saved : "ro";
  applyUILang();
})();
