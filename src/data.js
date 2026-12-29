/* Dates, states and the race. No DOM and no network here, so it can be tested alone. */
/* the kind of a task, as written in the sheet, with Hebrew quote marks; a name that repeats its kind is shortened */
export const label = c => String(c || '').trim().replace(/"/g, '״');
const name = t => { const c = label(t.cat), s = String(t.text); return c === 'תג״ב' && label(s).startsWith(c + ' ') ? s.slice(c.length + 1) : s; };
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const COLORS = { 'א': '#c8553d', 'ב': '#c98a1f', 'ג': '#3d7c99', 'ד': '#55834a', 'ה': '#87567f' };
const num = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
export const today = D => { const [y, m, d] = D.today.split('-').map(Number); return num(y, m, d); };
/* the course runs over a new year: months 9 to 12 belong to its first year */
export function day(D, s){ const m = String(s).trim().match(/^(\d{1,2})\.(\d{1,2})$/); if (!m) return null; const [y, mo] = D.today.split('-').map(Number), first = mo >= 9 ? y : y - 1; return num(+m[2] >= 9 ? first : first + 1, +m[2], +m[1]); }
export const week = (D, w) => D.weeks.find(x => x.num === w);
export function span(D, t){ const p = String(t.date || '').split(/[–-]/).map(x => x.trim()).filter(Boolean), w = week(D, t.week) || {}; return p.length ? [day(D, p[0]), day(D, p[p.length - 1])] : [day(D, w.start), day(D, w.end)]; }
export const applies = (t, team) => !t.only || t.only.map(String).includes(String(team));
export function current(D){ const n = today(D), l = D.weeks, w = l.find(x => day(D, x.start) <= n && n <= day(D, x.end)); return w ? w.num : n < day(D, l[0].start) ? l[0].num : l[l.length - 1].num; }
export function tasks(D, team, w){ const n = today(D); return D.tasks.filter(t => t.week === w && applies(t, team)).map(t => { const [a, b] = span(D, t), s = t.done[team] ? 'done' : b != null && b < n ? 'late' : 'open', dn = DAYS[(b + 4) % 7]; return { id: t.id, t: name(t), cat: label(t.cat), who: (D.cadets || {})[t.id] || [], to: b, s, when: s === 'late' ? 'באיחור' : !t.date ? 'השבוע' : b === n ? (a < b ? 'עד היום' : 'היום') : b === n + 1 && a === b ? 'מחר' : (a < b ? 'עד יום ' : 'יום ') + dn }; }); }
export const older = (D, team, w) => D.weeks.filter(x => x.num < w).map(x => ({ w: x.num, n: tasks(D, team, x.num).filter(t => t.s !== 'done').length })).filter(x => x.n);
export const companies = D => [...new Set(D.teams.map(t => t.company))].sort();
export function race(D, w){ const n = today(D), W = week(D, w), sc = companies(D).map(c => { const s = { c, d: 0, t: 0 }; D.tasks.forEach(t => { if (t.week === w) D.teams.forEach(x => { if (x.company === c && applies(t, x.id)){ s.t++; if (t.done[x.id]) s.d++; } }); }); s.p = s.t ? s.d / s.t : 0; return s; }); return { sc, none: sc.every(s => !s.d), future: day(D, W.start) > n }; }
export const place = (sc, i) => 1 + sc.filter(x => x.p > sc[i].p).length;
export const tie = (sc, i) => sc.filter(x => x.p === sc[i].p).length > 1;
export function order(sc, prev){ const ok = prev && prev.length === sc.length; return sc.map((_, i) => i).sort((a, b) => sc[b].p - sc[a].p || (ok ? prev.indexOf(a) - prev.indexOf(b) : a - b)); }
/* how many more tasks put company i above company j; null when it cannot */
export function gap(sc, i, j){ const n = Math.floor(sc[j].d * sc[i].t / sc[j].t - sc[i].d + 1e-9) + 1; return sc[i].d + n > sc[i].t ? null : n; }
export const pct = s => s.d === s.t ? 100 : Math.min(99, Math.round(s.p * 100));
/* marks made on this phone win over an answer that left the server before they arrived */
export function overlay(D, pend, team, asked){ for (const id in pend){ const q = pend[id]; if (q.sent && q.sent < asked){ delete pend[id]; continue; } const t = D.tasks.find(x => x.id === id); if (t) t.done[team] = q.v; else delete pend[id]; } return D; }
