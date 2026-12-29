/* The server of the app: one Google Sheet that all teams share. Bound to that sheet, so no id appears here.
   Tabs: משימות, צוותים, שבועות, and one "תקפ״צ <team>" for each team that uploaded its cadets file. Columns are found by their header. */
const TZ = 'Asia/Jerusalem';
const API = { listPeople: listPeople, getData: getData, setTask: setTask, uploadXp: uploadXp };

function doGet() { return ContentService.createTextOutput('ok'); }
function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!Object.prototype.hasOwnProperty.call(API, req.fn)) throw new Error('פעולה לא מוכרת.');
    out = { ok: true, data: API[req.fn].apply(null, Array.isArray(req.args) ? req.args : []) };
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function tab_(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('הגיליון עוד לא מוכן.');
  return sh;
}
function rows_(name) {
  const v = tab_(name).getDataRange().getDisplayValues(), h = v[0].map(x => x.trim());
  return v.slice(1).filter(r => r[0] !== '' || r[1] !== '').map(r => h.reduce((o, k, i) => (o[k] = r[i].trim(), o), {}));
}
function people_() {
  return rows_('צוותים').filter(r => r['קוד'] && r['שם']).map(r => ({ k: r['קוד'], name: r['שם'], team: r['צוות'], company: r['פלוגה'], role: r['הרשאה'] }));
}
function who_(code) {
  const p = typeof code === 'string' && code ? people_().find(x => x.k === code) : null;
  if (!p) throw new Error('הקישור לא תקין. צריך לבחור שם מחדש.');
  return p;
}
const forum_ = ppl => ppl.filter(p => p.team && p.role !== 'צוות').map(p => p.team);

function listPeople() { return people_(); }

function getData(code) {
  const user = who_(code), ppl = people_();
  const v = tab_('משימות').getDataRange().getDisplayValues(), h = v[0].map(x => x.trim()), at = n => h.indexOf(n);
  const c = { id: at('מזהה'), week: at('שבוע'), date: at('תאריך'), text: at('משימה'), cat: at('סוג'), xp: at('התנסות'), aud: at('קהל') };
  const teams = ppl.filter(p => p.team && at('צוות ' + p.team) >= 0).map(p => ({ id: p.team, name: p.name, company: p.company }));
  const forum = forum_(ppl);
  const tasks = v.slice(1).filter(r => r[c.id]).map(r => {
    const t = { id: r[c.id], week: Number(r[c.week]), date: r[c.date], text: r[c.text], cat: r[c.cat] || '', done: {} };
    teams.forEach(x => { t.done[x.id] = r[at('צוות ' + x.id)] === 'TRUE'; });
    if (r[c.aud] === 'הדרכה') t.only = forum;
    if (c.xp >= 0 && r[c.xp].trim()) t.xp = r[c.xp].trim(); // the exact name in the cadets file, when the task's own name is too different
    return t;
  });
  const weeks = rows_('שבועות').map(r => ({ num: Number(r['שבוע']), name: r['שם'], start: r['מתאריך'], end: r['עד תאריך'] }));
  let cadets = {}, xp = null;
  if (user.team) try { // a bad cadets tab must not stop the app
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('תקפ״צ ' + user.team);
    if (sh) {
      const g = xpParse_(sh.getDataRange().getDisplayValues());
      cadets = xpCadets_(g.cadets, tasks.filter(t => !t.only || t.only.indexOf(user.team) >= 0));
      xp = { cadets: g.cadets.length, upd: sh.getRange(1, 1).getNote() };
    }
  } catch (e) { console.error(e); }
  return { save: true, cadets: cadets, xp: xp, user: user, teams: teams, tasks: tasks, weeks: weeks, today: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd') };
}

function setTask(code, id, team, value) {
  const user = who_(code);
  if (!user.team || user.team !== String(team)) throw new Error('אפשר לסמן רק משימות של הצוות שלך.');
  if (typeof value !== 'boolean') throw new Error('סימון לא תקין.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = tab_('משימות'), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map(x => x.trim());
    const col = h.indexOf('צוות ' + user.team) + 1, stamp = h.indexOf('עודכן ' + user.team) + 1, aud = h.indexOf('קהל') + 1;
    const row = sh.getRange(1, 1, sh.getLastRow(), 1).getDisplayValues().findIndex((r, i) => i > 0 && r[0] === String(id)) + 1;
    if (!col || !row) throw new Error('המשימה לא נמצאה.');
    if (aud && sh.getRange(row, aud).getDisplayValue().trim() === 'הדרכה' && forum_(people_()).indexOf(user.team) < 0) throw new Error('המשימה שייכת למפק״צי הדרכה בלבד.');
    sh.getRange(row, col).setValue(value);
    if (stamp) sh.getRange(row, stamp).setValue(value ? Utilities.formatDate(new Date(), TZ, 'dd.MM HH:mm') : '');
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- the cadets file of a team ---------- */
/* rows: the first sheet of the file, read by the app. Replaces the team's own tab only */
function uploadXp(code, rows) {
  const user = who_(code);
  if (!user.team) throw new Error('רק מפק״צ יכול להעלות קובץ צוערים.');
  if (!Array.isArray(rows) || !rows.length || rows.length > 400) throw new Error('הקובץ ריק או גדול מדי.');
  const width = Math.min(40, Math.max.apply(null, rows.map(r => Array.isArray(r) ? r.length : 0)));
  const v = rows.map(r => Array.from({ length: width }, (_, i) => String((Array.isArray(r) ? r[i] : '') == null ? '' : r[i]).slice(0, 300).trim().replace(/^[=+]/, ' $&'))); // the space keeps a formula from running in the sheet
  const g = width ? xpParse_(v) : { fields: [], cadets: [] };
  if (!g.cadets.length) throw new Error('לא מצאתי צוערים והתנסויות בקובץ. צריך את קובץ התקפ״צ: בשורה הראשונה "שם הצוער" ותחומים, ומתחתיה שורות לכל צוער.');
  if (!Object.keys(xpCadets_(g.cadets, getData(code).tasks)).length) throw new Error('אף שם התנסות בקובץ לא מתאים למשימות. הקובץ הקודם לא הוחלף.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet(), name = 'תקפ״צ ' + user.team, sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart(); // old merges would swallow the new values
    sh.clear(); sh.setRightToLeft(true);
    if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
    if (sh.getMaxRows() < v.length) sh.insertRowsAfter(sh.getMaxRows(), v.length - sh.getMaxRows());
    sh.getRange(1, 1, v.length, width).setNumberFormat('@').setValues(v);
    sh.getRange(1, 1).setNote(Utilities.formatDate(new Date(), TZ, 'd.M HH:mm'));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return { cadets: g.cadets.length };
}

function xpParse_(v) {
  // skip title rows above the header ("שם הצוער" in column A)
  const head = v.slice(0, 10).findIndex(r => /שם/.test(String(r[0])));
  if (head > 0) v = v.slice(head);
  const fields = [], cadets = [], pool = [];
  if (v.length < 2) return { fields: [], cadets: cadets, pool: pool };
  v[0].forEach((h, i) => { const s = String(h).trim(); if (i >= 2 && s && s !== 'כמות') fields.push({ col: i, name: s, unit: fields.length + 1 }); });
  if (!fields.length) return { fields: [], cadets: cadets, pool: pool };
  const num = s => /^\d+(\.0+)?$/.test(String(s).trim());
  const isNumRow = row => num(row[fields[0].col]) && (fields.length < 2 || num(row[fields[1].col]));
  if (isNumRow(v[1])) fields.forEach(f => { if (num(v[1][f.col])) f.unit = Number(v[1][f.col]); });
  const real = s => /[א-תA-Za-z0-9]/.test(s);
  const byName = {};
  let cur = '', inPool = false;
  for (let r = isNumRow(v[1]) ? 2 : 1; r < v.length; r++) {
    const row = v[r];
    if (isNumRow(row)) { inPool = true; continue; }
    if (!inPool) {
      const a = String(row[0]).trim();
      cur = a || cur; // a merged name cell has text only in its top row
      if (cur && !byName[cur]) { byName[cur] = { name: cur, goals: '', xp: [] }; cadets.push(byName[cur]); }
      const goal = String(row[1] || '').trim();
      if (cur && real(goal)) byName[cur].goals += (byName[cur].goals ? '\n' : '') + goal;
    }
    fields.forEach(f => {
      const text = String(row[f.col]).trim();
      if (!real(text)) return;
      if (inPool || !cur) pool.push({ field: f.name, text: text });
      else byName[cur].xp.push({ field: f.name, unit: f.unit, text: text });
    });
  }
  return { fields: fields.map(f => f.name), cadets: cadets.filter(c => c.xp.length), pool: pool };
}

/* Matching a task to an experience by name. The names are written by different people, so every word of the
 * task must appear among the experience's words, allowing a leading ב/ה/ל/ו and, in long words, one typo.
 * Numbers must be exact. When the names are too different, an optional column "התנסות" in "משימות" holds the exact name. */
const XP_CATS = ['ה"ה', 'א"ת', 'משוב', 'הורדת התנסות'];
const XP_SKIP = ['סיור', 'חניכת', 'צחצ', '-'];
const XP_GENERIC = ['שיעור'];

function xpWords_(s) {
  return String(s).replace(/\([^)]*\)/g, ' ').replace(/[״"׳'`]/g, '').replace(/ץ/g, 'צ')
    .replace(/[-–\/,.]/g, ' ').split(/\s+/).filter(w => w && XP_SKIP.indexOf(w) < 0);
}

function xpBare_(w) { return w.length >= 4 && /^[בהלו]/.test(w) ? w.slice(1) : w; }

function xpClose_(a, b) { // at most one letter added, dropped, changed or swapped
  if (Math.abs(a.length - b.length) > 1) return false;
  const d = [];
  for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length] <= 1;
}

function xpSame_(a, b) {
  if (a === b) return true;
  if (/\d/.test(a) || /\d/.test(b)) return false;
  const x = xpBare_(a), y = xpBare_(b);
  if (x === y || x === b || a === y) return true;
  return x.length >= 4 && y.length >= 4 && xpClose_(x, y);
}

function xpMatches_(taskText, xpText) {
  const t = xpWords_(taskText), e = xpWords_(xpText);
  return t.length > 0 && t.every(w => e.some(v => xpSame_(w, v)));
}

/* 1. a full match by name; 2. without generic words, the experience whose column number fits the task's week (column N is given in week N-1) */
function xpCadets_(cadets, tasks) {
  const out = {}, all = [];
  cadets.forEach(c => c.xp.forEach(x => all.push({ cadet: c.name, text: x.text, unit: x.unit })));
  const mine = tasks.filter(t => XP_CATS.indexOf(t.cat) >= 0 || t.xp);
  const used = {}, pending = [];
  mine.forEach(t => {
    const hit = all.filter(x => xpMatches_(t.xp || t.text, x.text));
    if (hit.length) { hit.forEach(x => used[x.text] = true); out[t.id] = hit.map(x => x.cadet); }
    else pending.push(t);
  });
  pending.forEach(t => {
    const short = xpWords_(t.xp || t.text).filter(w => XP_GENERIC.indexOf(w) < 0).join(' ');
    if (!short) return;
    const hit = all.filter(x => !used[x.text] && xpMatches_(short, x.text));
    if (!hit.length) return;
    const dist = x => Math.abs(x.unit - (t.week + 1));
    const best = Math.min.apply(null, hit.map(dist));
    out[t.id] = hit.filter(x => dist(x) === best).map(x => x.cadet);
  });
  Object.keys(out).forEach(id => out[id] = out[id].filter((n, i, a) => a.indexOf(n) === i));
  return out;
}
