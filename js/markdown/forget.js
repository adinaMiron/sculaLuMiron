/* ============================================================
   Forget this browser's data — 🗑 in the Workbooks panel
   (docs/FEATURES.md § E "Starting from scratch").

   The button only marks this tab (sessionStorage, with the time) and
   reloads. The wipe runs here, in <head>, on that next load: before the
   shared toolbar block or the workbooks open a database, so their open
   requests queue behind the deletions (IndexedDB serves the requests for
   one name in order), and nothing the old page still held in memory or
   journalled on its way out is written back.

   Every IndexedDB database of this site goes, plus the few localStorage
   entries that would bring a draft or the Google connection back. Files
   in the folder, in Google Drive and on the NAS are not touched.
   ============================================================ */
const FORGET_KEY = 'scula:md:forget';
const FORGET_FRESH_MS = 60000;   // an older mark is never acted on
// The databases the ScuLa pages open, and scula-sync, which the removed
// Transfer page left behind; indexedDB.databases() adds any other.
const FORGET_DBS = ['scula-md', 'scula-fs', 'scula-cal', 'scula-nas', 'scula-retete', 'scula-sync'];
// The reload journal (workbooks.js) and the Drive token and link (drive.js).
const FORGET_KEYS = ['scula:md:draft', 'gdrive_token', 'gdrive_token_exp', 'gdrive_md_folder', 'gdrive_md_at'];
let forgetBlockedSaid = false;

// A Promise of true (all deleted) or false while this load wipes, else null.
const forgetDone = (function () {
  let at = 0;
  try {
    at = Number(sessionStorage.getItem(FORGET_KEY)) || 0;
    sessionStorage.removeItem(FORGET_KEY);
  } catch (e) {}
  if (!at || Date.now() - at > FORGET_FRESH_MS) return null;
  FORGET_KEYS.forEach(k => {
    try { localStorage.removeItem(k); } catch (e) {}
    try { sessionStorage.removeItem(k); } catch (e) {}
  });
  // The NAS outbox keeps waiting files beside its list in IndexedDB, in a
  // folder of the origin-private file system (js/shared/nas.js BODY_DIR).
  // None there (file://, never used) is as good as removed.
  Promise.resolve()
    .then(() => navigator.storage && navigator.storage.getDirectory ? navigator.storage.getDirectory() : null)
    .then(root => root && root.removeEntry('scula-nas-outbox', { recursive: true }))
    .catch(() => {});
  if (typeof indexedDB === 'undefined' || !indexedDB) return Promise.resolve(true);
  const drop = name => new Promise(res => {
    let r;
    try { r = indexedDB.deleteDatabase(name); } catch (e) { res(false); return; }
    r.onsuccess = () => res(true);
    r.onerror = () => res(false);
    // Another tab still holds it open; the deletion waits for that tab.
    r.onblocked = () => { if (!forgetBlockedSaid) forgetSay('forgetBlocked'); forgetBlockedSaid = true; };
  });
  // Issued now, synchronously, so they come before this page's own opens.
  const known = FORGET_DBS.map(drop);
  const others = Promise.resolve()
    .then(() => (indexedDB.databases ? indexedDB.databases() : []))
    .then(list => Promise.all(list.map(d => d && d.name)
      .filter(n => n && !FORGET_DBS.includes(n)).map(drop)))
    .then(all => all.every(Boolean), () => true);
  return Promise.all(known.concat(others)).then(all => all.every(Boolean));
})();
if (forgetDone) forgetDone.then(ok => forgetSay(ok ? 'forgetDone' : 'forgetFailed'));

// The messages need t() and the toast, which load at the end of <body>.
function forgetSay(key) {
  const say = () => wbSay(t(key), true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', say);
  else say();
}

/* ── The question ── */
function openForgetModal() { openOrdinaryDialog('forget-modal', 'btn-forget-no'); }
function closeForgetModal() { closeOrdinaryDialog('forget-modal'); }
function forgetConfirm() {
  try { sessionStorage.setItem(FORGET_KEY, String(Date.now())); }
  catch (e) { closeForgetModal(); wbSay(t('forgetFailed'), true); return; }
  // The browser would put the old text back into the editor on reload.
  editor.setAttribute('autocomplete', 'off');
  location.reload();
}
