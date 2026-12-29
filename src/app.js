import { Oak, RM } from './oak.js';
import { Pyr, canvas } from './pyr.js';
import * as X from './data.js';
import { rows } from './xlsx.js';
import * as M from './motion.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], B = document.body, H = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const get = (k, d) => { try { return JSON.parse(localStorage.getItem('nh.' + k)) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem('nh.' + k, JSON.stringify(v)); } catch (e) {} };

/* ---------- the server: its id comes only from the link, never from this code ---------- */
/* marks are sent only to a server that says it keeps them (save: true). With any other server they stay on this phone */
const sends = () => !!(D && D.save), KEY = /^[\w-]{40,120}$/; let key = '';
async function call(fn, ...args){
  const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
  try { const r = await fetch('https://script.google.com/macros/s/' + key + '/exec', { method: 'POST', body: JSON.stringify({ fn, args }), signal: c.signal, referrerPolicy: 'no-referrer' }), j = await r.json(); if (!j.ok) throw Object.assign(new Error(j.error || 'שגיאה'), { server: true }); return j.data; } finally { clearTimeout(t); }
}

let D = null, me = get('me', null), pend = get('pend', {}), seen = get('seen', {}), week = 0, mode = 'team', P = null, doneOpen = false, timer = 0, busy = false, tm = [], fresh = 0;
const team = () => me && me.team ? String(me.team) : '', CO = () => X.companies(D), mine = () => CO().indexOf(me.company), co = c => 'פלוגה ' + c + '׳';
const VW = () => H.clientWidth, VH = () => innerHeight, wide = () => VW() > 900, stageH = () => wide() ? VH() - 60 : Math.round(Math.min(420, Math.max(330, VH() * .48)));
const list = () => D ? X.tasks(D, team(), week) : [], left = () => list().filter(x => x.s !== 'done'), last = {};
const ord = sc => last[week] = X.order(sc, last[week] || seen[week]);
const blank = Array.from({ length: 10 }, (_, i) => ({ id: 'b' + i, s: 'done' }));
const cfg = () => { const l = D ? list() : blank, n = l.filter(x => x.s === 'done').length; return { key: 's', seed: 7, sun: l.length ? n / l.length : 0, slots: l.map(x => ({ id: x.id, s: x.s })), mood: l.length && n === l.length ? 'happy' : l.some(x => x.s === 'late') ? 'worry' : '', onNext: next }; };
function next(){ const x = $('#list>.task:not(.done)'); if (!x) return; x.scrollIntoView({ block: 'center', behavior: RM.matches ? 'auto' : 'smooth' }); x.animate && x.animate([{ boxShadow: '0 0 0 4px #e9843f' }, { boxShadow: '0 0 0 0 transparent' }], 1300); }
function toast(t, undo){ const o = $('#toast'); o.textContent = t; if (undo){ const b = el('<button>ביטול</button>'); b.onclick = () => { o.classList.remove('on'); undo(); }; o.append(b); } o.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => o.classList.remove('on'), 3800); }

/* ---------- my team ---------- */
function row(x){ const b = el(`<button class="task ${x.s}" role="checkbox" aria-checked="${x.s === 'done'}" data-id="${esc(x.id)}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg></i><span>${esc(x.t)}<em>${x.cat ? `<b data-c="${esc(x.cat)}">${esc(x.cat)}</b>` : ''}${x.who.length ? `<u>${x.who.map(esc).join(', ')}</u>` : ''}</em></span><small>${esc(x.when)}</small></button>`); b.onclick = () => mark(x.id, b); return b; }
function sheet(){
  const s = $('#list'), l = list(), op = l.filter(x => x.s !== 'done').sort((a, b) => (b.s === 'late') - (a.s === 'late') || a.to - b.to), dn = l.filter(x => x.s === 'done'); s.textContent = '';
  if (week === X.current(D)){ const o = X.older(D, team(), week), n = o.reduce((a, x) => a + x.n, 0); if (n){ const b = el(`<button class="old">${n === 1 ? 'משימה אחת פתוחה' : n + ' משימות פתוחות'} משבועות קודמים</button>`); b.onclick = () => go(o[o.length - 1].w - week); s.append(b); } }
  if (!l.length) s.append(el('<p class="all">אין משימות בשבוע הזה.</p>')); else if (!op.length) s.append(el('<p class="all">כל המשימות של השבוע בוצעו.</p>'));
  op.forEach(x => s.append(row(x))); if (dn.length){ const d = el(`<div class="t-acc" data-open="${doneOpen}"><button class="t-acc-head" aria-expanded="${doneOpen}">בוצעו (${dn.length})<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5 8 10.5 13 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="t-acc-panel"><div class="t-acc-inner"></div></div></div>`), h = d.firstChild; h.onclick = () => { doneOpen = !doneOpen; d.dataset.open = doneOpen; h.setAttribute('aria-expanded', doneOpen); }; dn.forEach(x => d.querySelector('.t-acc-inner').append(row(x))); s.append(d); }
  if (sends()){ const b = el(`<button class="xp">${D.xp ? `${D.xp.cadets} צוערים${D.xp.upd ? ', עודכן ' + esc(D.xp.upd) : ''}<b>החלפת קובץ</b>` : 'שמות הצוערים ליד המשימות<b>העלאת אקסל</b>'}</button>`); b.disabled = up.on; if (up.on) b.innerHTML = M.shimmer('מעלה את הקובץ…'); b.onclick = () => $('#file').click(); s.append(b); }
  if (!sends()) s.append(el('<p class="only">הסימונים נשמרים בטלפון הזה בלבד.</p>'));
}
function standing(r, i){ return r.future ? 'השבוע עוד לא התחיל' : r.none ? 'עוד אין סימונים השבוע' : co(r.sc[i].c) + ' במקום ' + X.place(r.sc, i) + (X.tie(r.sc, i) ? ', בתיקו' : ''); }
function hud(){
  if (!D) return; const l = list(), n = l.filter(x => x.s !== 'done'), late = n.filter(x => x.s === 'late').length, r = X.race(D, week), i = mine(), W = D.weeks;
  const jump = !$('#num').textContent !== !n.length; M.digits($('#num'), n.length || ''); M.swap($('#lab'), !l.length ? 'אין משימות' : n.length ? (n.length === 1 ? 'משימה נשארה' : 'משימות נשארו') : 'סיימתם את השבוע', jump); M.swap($('#late'), late ? (late === 1 ? 'אחת באיחור' : late + ' באיחור') : '');
  $$('.wk b').forEach(b => M.swap(b, 'שבוע ' + week)); $$('.pv').forEach(b => b.disabled = week <= W[0].num); $$('.nx').forEach(b => b.disabled = week >= W[W.length - 1].num);
  M.swap($('#go b'), mode === 'team' ? 'לתחרות הגדודית' : 'חזרה לצוות שלי'); M.swap($('#go small'), mode === 'team' && i >= 0 ? standing(r, i) : '', mode === 'bn');
  const top = r.sc.filter((_, j) => X.place(r.sc, j) === 1); M.swap($('#lead'), r.future ? 'השבוע עוד לא התחיל' : r.none ? 'עוד אין סימונים השבוע' : top.length > 1 ? 'תיקו בראש: ' + top.map(s => s.c + '׳').join(', ') : co(top[0].c) + ' מובילה');
}
function mark(id, b, quiet){
  const t = D.tasks.find(x => x.id === id), T = team(), v = !t.done[T], i = mine(), r0 = X.race(D, week), p0 = X.place(r0.sc, i), t0 = X.tie(r0.sc, i);
  t.done[T] = v; pend[id] = { v, at: Date.now() }; put('pend', pend); const n = left().length;
  if (v){ const c = b && b.querySelector('i').getBoundingClientRect(); Oak.send(id, c ? [c.left + 14, c.top + 14] : null, !n); } Oak.mount($('#tree'), 'solo', cfg()); if (!v) Oak.fall(id); hud();
  const redo = () => { timer = 0; const y = scrollY; hud(); sheet(); Oak.mount($('#tree'), 'solo', cfg()); scrollTo(0, y); }; clearTimeout(timer);
  if (v && b && !RM.matches){ b.className = 'task done'; b.disabled = true; setTimeout(() => b.isConnected && M.fold(b), 420); timer = setTimeout(redo, 420 + M.FOLD()); } else redo();
  if (!quiet && v){ const r = X.race(D, week), p = X.place(r.sc, i), k = X.tie(r.sc, i), up = p < p0 || (p === p0 && t0 && !k && !r0.none); toast(up ? co(me.company) + (k ? ' בתיקו במקום ' + p : p === 1 ? ' עלתה למקום הראשון' : ' עלתה למקום ' + p) : n ? 'בוצע' : 'כל המשימות בוצעו', () => { if (t.done[T]) mark(id, null, true); }); }
  flush();
}
/* sends the marks one after the other; without a signal they wait on the phone */
async function flush(){
  if (!sends() || busy) return; busy = true; let fail = false;
  try { for (;;){ const id = Object.keys(pend).find(k => !pend[k].sent); if (!id || !team()) break; const q = pend[id];
    try { await call('setTask', me.k, id, team(), q.v); if (pend[id] === q) q.sent = Date.now(); }
    catch (e){ if (!e.server){ fail = true; break; } if (pend[id] === q){ delete pend[id]; const t = D && D.tasks.find(x => x.id === id); if (t) t.done[team()] = !q.v; redraw(); toast('הסימון לא נשמר: ' + e.message); } }
    put('pend', pend); } } finally { busy = false; }
  if (fail){ if (!flush.told){ flush.told = 1; toast('אין קליטה. הסימון יישלח כשהיא תחזור.'); } clearTimeout(flush.t); flush.t = setTimeout(flush, 20000); } else flush.told = 0;
}

/* the team's cadets file: read here, kept in the shared sheet, and only its names come back */
async function up(file){
  if (!file || up.on || !sends()) return; up.on = true; sheet();
  try { if (file.size > 1.5e7) throw new Error('הקובץ גדול מדי.'); const v = rows(await file.arrayBuffer()), r = await call('uploadXp', me.k, v); up.on = false; await load(); const n = Object.keys(D.cadets).length; toast(`נקלטו ${r.cadets} צוערים. השמות מופיעים ליד ${n} משימות.`); }
  catch (e) { toast(e.name === 'AbortError' || e instanceof TypeError ? 'ההעלאה לא הושלמה. בדקו שיש קליטה ונסו שוב.' : e.message); } finally { up.on = false; redraw(); }
}

/* ---------- the battalion ---------- */
function tags(){ const t = $('#tags'), r = X.race(D, week); t.textContent = ''; r.sc.forEach((s, i) => { const b = el(`<button class="tg${i === mine() ? ' me' : ''}" aria-label="${esc(co(s.c))}, ${r.none ? '' : 'מקום ' + X.place(r.sc, i) + ', '}${X.pct(s)} אחוז"><i></i><span>${esc(s.c)}׳</span><strong>${X.pct(s)}%</strong></button>`); b.onclick = () => say(i); t.append(b); }); }
function lay(){ if (mode !== 'bn' || !P) return; $('#tags').classList.toggle('off', P.t < 1.4); const w = $('#pyr').clientWidth, b = $$('.tg'); let y = -99; if (b.length !== P.tiers.length) return; (P.sw.length ? b.map((_, i) => i) : P.order).forEach(i => { const p = P.edge(i); if (!P.sw.length) p[1] = y = Math.max(p[1], y + 30); const x = wide() ? Math.min(w - b[i].offsetWidth - 20, w / 2 + P.s.z * 5.6) : w - b[i].offsetWidth - 8; b[i].style.transform = `translate(${x.toFixed(1)}px,${(p[1] - 22).toFixed(1)}px)`; b[i].firstChild.style.width = Math.max(0, x - p[0] - 6).toFixed(1) + 'px'; }); }
function say(i){
  const r = X.race(D, week), sc = r.sc, s = sc[i], h = $('#say'), pl = X.place(sc, i), o = ord(sc), up = o[o.indexOf(i) - 1]; $$('.tg').forEach((b, j) => b.classList.toggle('sel', j === i)); say.i = i;
  if (r.future || r.none){ M.swap(h, { html: `<b>${r.future ? 'השבוע עוד לא התחיל' : 'המרוץ עוד פתוח'}</b><span>${r.future ? 'התחרות מתחילה מאפס בכל שבוע' : 'הפלוגה הראשונה שתסמן משימה תוביל'}</span>` }); return; }
  const g = up == null ? 0 : X.gap(sc, i, up); M.swap(h, { html: `<b>${esc(co(s.c))} ${pl === 1 ? (X.tie(sc, i) ? 'במקום הראשון, בתיקו' : 'מובילה') : 'במקום ' + pl + (X.tie(sc, i) ? ', בתיקו' : '')}</b><span>${s.d} מתוך ${s.t}${up == null ? '' : ' · ' + (g == null ? (s.t - s.d ? 'נשארו ' + (s.t - s.d) : 'הכול בוצע') : (g === 1 ? 'עוד משימה אחת' : 'עוד ' + g + ' משימות') + ' לעקיפת ' + esc(co(sc[up].c)))}</span>` });
}
const box = () => { const w = $('#pyr').clientWidth || VW(), h = VH(); return wide() ? { x: w * .1, y: 110, w: w * .72, h: h - 300 } : { x: 2, y: 104, w: w - 70, h: h - 290 }; };
function climb(o){ const r = X.race(D, week), to = ord(r.sc); if (P) P.set(to, r.sc.map(X.pct), o || {}); seen[week] = to; put('seen', seen); hud(); tags(); say(say.i != null && o && o.keep ? say.i : Math.max(0, mine())); if (P){ P.n = 2; lay(); } }
const build = cv => { try { P = new Pyr($('#pyr'), CO().map((c, i) => ({ letter: c, color: X.COLORS[c] || '#6b7f5a', me: i === mine(), p: 0 })), cv); P.onFrame = lay; } catch (e) { bn.flat = 1; B.classList.add('flat'); } };
/* the pyramid is made ready while the team screen rests, one step at a time, so that the first tap on the button opens at once. A finger on the screen puts it off */
let touch = 0; ['pointerdown', 'pointermove', 'scroll'].forEach(n => addEventListener(n, () => { touch = performance.now(); }, { passive: true, capture: true }));
const rest = () => new Promise(r => { const t = setInterval(() => { if (bn.seen || bn.flat){ clearInterval(t); r(false); } else if (mode === 'team' && B.className === 'in' && !timer && !document.hidden && performance.now() - touch > 700){ clearInterval(t); r(true); } }, 120); });
async function warm(){
  if (warm.on || bn.seen || bn.flat) return; warm.on = 1; touch = performance.now(); if (!await rest()) return; const cv = canvas(); if (!await rest()) return; build(cv); if (!P || !await rest()) return;
  const r = X.race(D, week); P.size(VW(), VH()); P.set(X.order(r.sc, seen[week]), r.sc.map(X.pct), { jump: 1 }); P.fit(box(), true); if (await rest()) await P.warm().catch(() => {});
}
function bn(){
  $('#toast').classList.remove('on'); mode = 'bn'; B.dataset.mode = 'bn'; scrollTo(0, 0);
  if (!P && !bn.flat) build();
  if (!P) return climb(); P.size($('#pyr').clientWidth, VH()); P.on = true; P.s.yaw = P.g.yaw = -.36; P.vy = 0; P.fit(box(), true);
  const r = X.race(D, week), was = seen[week]; if (was && was.length === r.sc.length) P.set(was, r.sc.map(X.pct), { jump: 1 }); else P.order = null; if (!bn.seen){ bn.seen = 1; P.stack(); } climb({ wait: .35 });
}
function mineView(){ mode = 'team'; B.dataset.mode = 'team'; if (P) P.on = false; scrollTo(0, 0); draw(); M.panel($('main'), true); }
function draw(){ H.style.setProperty('--stage', stageH() + 'px'); hud(); sheet(); Oak.floor(stageH()); Oak.mount($('#tree'), 'solo', cfg()); }
function redraw(){ if (!D || B.classList.contains('intro')) return; if (mode === 'bn') return climb({ keep: 1 }); if (timer) return; const y = scrollY; hud(); sheet(); Oak.mount($('#tree'), 'solo', cfg()); scrollTo(0, y); }
function go(d){ const W = D.weeks; week = Math.max(W[0].num, Math.min(W[W.length - 1].num, week + d)); doneOpen = false; clearTimeout(timer); timer = 0; if (mode === 'team'){ scrollTo(0, 0); M.page($('#list'), d > 0 ? -1 : 1, draw); } else climb({}); }

/* ---------- loading and entering ---------- */
async function load(){
  const asked = Date.now(), d = await call('getData', me.k), now = D ? X.current(D) : null, follow = D == null || week === now; if (!d || !Array.isArray(d.tasks) || !d.weeks.length) throw Object.assign(new Error('לא התקבלו נתונים'), { server: true });
  D = X.overlay({ save: d.save === true, today: d.today, weeks: d.weeks, teams: d.teams, tasks: d.tasks, cadets: d.cadets || {}, xp: d.xp || null }, pend, team(), asked); put('pend', pend); put('data', D); fresh = Date.now(); if (follow) week = X.current(D); flush();
}
async function refresh(){ if (!me || !D || refresh.on || document.hidden) return; refresh.on = 1; try { await load(); redraw(); } catch (e) { if (e.server && /לא תקין/.test(e.message)) leave(); } finally { refresh.on = 0; } }
function name(){ const n = $('#hi .n'); n.textContent = ''; [...me.name].forEach((c, i) => { const s = document.createElement('span'); s.style.setProperty('--i', i); s.textContent = c === ' ' ? '\u00a0' : c; n.append(s); }); n.style.fontSize = Math.min(88, (Math.min(VW(), 700) - 40) / Math.max(4, me.name.length) / .56) + 'px'; const t = team() ? 'צוות ' + team() : me.company ? co(me.company) : 'הגדוד'; $('#hi .t1').textContent = t; $('#who').textContent = t; $$('.sw').forEach(b => b.textContent = me.name + (team() && me.company ? ' · ' + co(me.company) : '')); $('#go').hidden = !team(); }
function open(ready){
  tm.forEach(clearTimeout); name(); B.dataset.mode = 'team'; mode = 'team'; $('#login').hidden = true; H.style.setProperty('--stage', stageH() + 'px'); if (D){ hud(); if (team()) sheet(); }
  const land = () => { B.classList.remove('wait'); if (!team()){ B.className = 'in'; return bn(); } B.classList.add('in'); hud(); sheet(); if (RM.matches){ B.className = 'in'; warm(); return draw(); } Oak.settle(cfg(), stageH()); tm.push(setTimeout(() => { B.className = 'in'; redraw(); warm(); }, 700)); };
  const end = () => D ? land() : (B.classList.add('wait'), ready.then(land, fail)); B.className = 'intro'; if (RM.matches){ Oak.floor(stageH()); return end(); }
  Oak.open(D ? cfg() : { ...cfg(), slots: blank }); void B.offsetWidth; B.classList.add('go'); tm.push(setTimeout(end, 2100));
}
function fail(e){ if (e && e.server && /לא תקין/.test(e.message)) return leave(); B.classList.remove('wait'); ask('לא הצלחתי לטעון', e && e.server ? e.message : 'בדקו שיש קליטה ונסו שוב.', [['לנסות שוב', () => location.reload()]]); }
function leave(){ ['me', 'data', 'pend', 'seen'].forEach(k => localStorage.removeItem('nh.' + k)); location.reload(); }
function ask(t, p, btns){ const o = $('#login'); B.className = 'in'; o.hidden = false; o.innerHTML = `<h1>${esc(t)}</h1><p>${esc(p)}</p>`; (btns || []).forEach(([l, f]) => { const b = el(`<button class="pick main">${esc(l)}</button>`); b.onclick = f; o.append(b); }); return o; }
function enter(p){ me = { k: p.k, name: p.name, team: p.team ? String(p.team) : '', company: p.company || '' }; put('me', me); D = null; put('data', null); const c = get('carry', null); if (c && c.team === me.team){ for (const id in c.pend) if (!c.pend[id].sent) pend[id] = c.pend[id]; put('pend', pend); put('carry', null); } /* marks made on this phone before the link changed */ const r = load(); r.catch(() => {}); open(r); }
async function login(back){
  const o = ask('מי נכנס?', 'בוחרים פעם אחת, והטלפון זוכר.', back ? [['חזרה', () => shut()]] : []), w = el(`<p class="load">${M.shimmer('טוען רשימה…')}</p>`), shut = () => M.panel(o, false, () => { o.hidden = true; }); o.append(w); if (back) M.panel(o, true);
  let L; try { L = await call('listPeople'); } catch (e) { return ask('לא הצלחתי לטעון', e.server ? e.message : 'בדקו שיש קליטה ונסו שוב.', [['לנסות שוב', () => login(back)]]); }
  w.remove(); const G = {}; L.forEach(p => (G[p.team ? p.company : ' '] ||= []).push(p)); Object.keys(G).sort((a, b) => (a === ' ') - (b === ' ') || a.localeCompare(b)).forEach(c => { o.append(el(`<h2>${c === ' ' ? 'מפקדי פלוגות וגדוד' : esc(co(c))}</h2>`)); const g = el('<div class="grid"></div>'); G[c].sort((a, b) => a.team - b.team).forEach(p => { const b = el(`<button class="pick"><b>${esc(p.name)}</b><small>${p.team ? 'צוות ' + esc(p.team) : p.company ? esc(co(p.company)) : 'גדוד'}</small></button>`); b.onclick = () => { if (back && me){ if (p.k === me.k) return shut(); if (sends() && Object.values(pend).some(q => !q.sent)) return toast('יש סימונים שעוד לא נשלחו. נסו שוב כשיש קליטה.'); put('pend.' + me.k, pend); pend = get('pend.' + p.k, {}); seen = {}; put('pend', pend); put('seen', seen); put('data', null); put('me', { k: p.k, name: p.name, team: p.team ? String(p.team) : '', company: p.company || '' }); return location.reload(); } enter(p); }; g.append(b); }); o.append(g); });
}
function paste(bad){ const o = ask('חסר קישור', bad ? 'זה לא קישור של האפליקציה. העתיקו את הקישור המלא שקיבלתם.' : 'הדביקו כאן את הקישור המלא שקיבלתם.'), f = el('<form><input dir="ltr" autocomplete="off" aria-label="קישור האפליקציה"><button class="pick main">כניסה</button></form>'); f.onsubmit = e => { e.preventDefault(); const k = f.firstChild.value.trim().split('#').pop(); if (!KEY.test(k)) return paste(true); location.hash = k; }; o.append(f); if (bad) f.firstChild.classList.add('t-shake'); }

/* ---------- controls ---------- */
$('#file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; up(f); };
$('#go').onclick = () => mode === 'team' ? bn() : mineView(); $$('.pv').forEach(b => b.onclick = () => go(-1)); $$('.nx').forEach(b => b.onclick = () => go(1)); $$('.sw').forEach(b => b.onclick = () => login(true));
addEventListener('resize', () => { H.style.setProperty('--stage', stageH() + 'px'); if (mode === 'team') Oak.floor(stageH()); else if (P){ P.size($('#pyr').clientWidth, VH()); P.fit(box(), true); } });
addEventListener('hashchange', () => { if (KEY.test(location.hash.slice(1)) && location.hash.slice(1) !== key) location.reload(); }); addEventListener('online', () => { flush(); refresh(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - fresh > 45000) refresh(); }); setInterval(() => { if (Date.now() - fresh > 110000) refresh(); }, 30000);
const py = $('#pyr'); let d = null; py.addEventListener('pointerdown', e => { if (!P) return; d = { x: e.clientX, l: e.clientX, t: performance.now(), v: 0, m: 0 }; P.hold = true; P.vy = 0; try { py.setPointerCapture(e.pointerId); } catch (_) {} });
py.addEventListener('pointermove', e => { if (!d || (!d.m && Math.abs(e.clientX - d.x) < 6)) return; d.m = 1; const n = performance.now(), dx = e.clientX - d.l; P.g.yaw -= dx * .0088; d.v = d.v * .6 + dx / Math.max(.008, (n - d.t) / 1000) * .4; d.l = e.clientX; d.t = n; });
const drop = e => { if (!d) return; const q = d; d = null; P.hold = false; if (q.m){ P.vy = performance.now() - q.t < 70 ? Math.max(-6, Math.min(6, -q.v * .0088)) : 0; return; } if (e.type !== 'pointerup') return; const r = py.getBoundingClientRect(), i = P.hit(e.clientX - r.left, e.clientY - r.top); if (i != null) say(i); }; py.addEventListener('pointerup', drop); py.addEventListener('pointercancel', drop);

/* an iPhone home screen app has its own storage, so it must open with the full link: without a manifest Safari saves the address as it is */
if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !window.chrome)){ const m = $('link[rel=manifest]'); if (m) m.remove(); }
(async () => {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  const h = location.hash.slice(1); key = KEY.test(h) ? h : get('key', ''); if (!KEY.test(key)) return paste(); if (get('key', '') !== key){ if (get('key', '')){ if (me && me.team) put('carry', { team: String(me.team), pend }); ['me', 'data', 'pend', 'seen'].forEach(k => localStorage.removeItem('nh.' + k)); me = null; pend = {}; seen = {}; } put('key', key); } if (h !== key) history.replaceState(null, '', '#' + key); /* kept in the address so that "add to home screen" keeps it too */
  try { await Promise.race([document.fonts.load('40px "Secular One"', 'א'), new Promise(r => setTimeout(r, 900))]); } catch (e) {}
  Oak.put($('#tree')); if (!me) return login(); D = get('data', null); if (D){ const t = new Date(); D.today = [t.getFullYear(), t.getMonth() + 1, t.getDate()].map(n => String(n).padStart(2, '0')).join('-'); X.overlay(D, pend, team(), 0); week = X.current(D); }
  const had = !!D, r = load(); r.then(() => had && redraw(), e => { if (had && e.server && /לא תקין/.test(e.message)) leave(); }); open(r);
})();
