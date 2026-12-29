/* The server of the app: one Google Sheet that all teams share. Bound to that sheet, so no id appears here.
   Tabs: משימות, צוותים, שבועות. Columns are found by their header. */
const TZ = 'Asia/Jerusalem';
const API = { listPeople: listPeople, getData: getData, setTask: setTask };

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
  const c = { id: at('מזהה'), week: at('שבוע'), date: at('תאריך'), text: at('משימה'), aud: at('קהל') };
  const teams = ppl.filter(p => p.team && at('צוות ' + p.team) >= 0).map(p => ({ id: p.team, name: p.name, company: p.company }));
  const forum = forum_(ppl);
  const tasks = v.slice(1).filter(r => r[c.id]).map(r => {
    const t = { id: r[c.id], week: Number(r[c.week]), date: r[c.date], text: r[c.text], done: {} };
    teams.forEach(x => { t.done[x.id] = r[at('צוות ' + x.id)] === 'TRUE'; });
    if (r[c.aud] === 'הדרכה') t.only = forum;
    return t;
  });
  const weeks = rows_('שבועות').map(r => ({ num: Number(r['שבוע']), name: r['שם'], start: r['מתאריך'], end: r['עד תאריך'] }));
  return { save: true, user: user, teams: teams, tasks: tasks, weeks: weeks, today: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd') };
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
