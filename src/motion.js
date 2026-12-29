/* Runs the transitions in motion.css (from transitions.dev). Every function sets the final content by itself, so without motion nothing is missing */
import { RM } from './oak.js';
const ms = n => { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return parseFloat(v) * (/[\d.]s$/.test(v) && !/ms$/.test(v) ? 1000 : 1) || 0; };
const still = e => RM.matches || !e.getClientRects().length || document.body.classList.contains('intro');

/* a number that changed: only the digits that differ move */
export function digits(e, next){
  next = String(next); const was = e.textContent; if (was === next) return; clearTimeout(e.dt);
  if (!was || !next || still(e)){ e.textContent = next; return; }
  let same = 0; if (was.length === next.length) while (was[same] === next[same]) same++;
  e.textContent = ''; [...next].forEach((c, i) => { const d = document.createElement('span'); d.className = 't-digit'; d.textContent = c; if (i < same) return e.append(d); const s = document.createElement('span'), o = was[was.length - next.length + i]; s.className = 't-digit-slot'; if (o){ const x = document.createElement('span'); x.className = 't-digit-old'; x.dataset.d = o; s.append(x); } s.append(d); e.append(s); });
  e.dt = setTimeout(() => { e.textContent = next; }, ms('--digit-dur') + 120); /* plain text again, or it would replay when the screen comes back */
}

/* words that changed. Quick repeated calls show only the last one */
export function swap(e, next, now){
  const h = typeof next === 'object', val = h ? next.html : next, set = () => { if (h) e.innerHTML = e.next; else e.textContent = e.next; }; if (e.next === val) return;
  const first = !e.textContent; e.next = val; if (first || now || still(e)){ clearTimeout(e.swap); e.swap = 0; e.classList.remove('is-exit'); return set(); }
  if (e.swap) return; e.classList.add('t-text-swap', 'is-exit');
  e.swap = setTimeout(() => { e.swap = 0; set(); e.classList.remove('is-exit'); e.classList.add('is-enter-start'); void e.offsetHeight; e.classList.remove('is-enter-start'); }, ms('--text-swap-dur'));
}

/* from one week to the next: a picture of the old list leaves while fill() writes the new one. from: 1 = the right, -1 = the left */
export function page(e, from, fill){
  document.querySelectorAll('.t-page-out').forEach(x => x.remove()); if (still(e)) return fill();
  const g = e.cloneNode(true), p = e.parentNode; g.removeAttribute('id'); g.inert = true; g.setAttribute('aria-hidden', 'true'); g.className = 't-page-out'; g.style.cssText = `--from:${from};top:${e.offsetTop}px;left:${e.offsetLeft}px;width:${e.offsetWidth}px;height:${Math.min(e.offsetHeight, innerHeight)}px`;
  fill(); p.append(g); e.style.setProperty('--from', from); e.classList.remove('t-page-in'); void e.offsetHeight; e.classList.add('t-page-in'); const end = () => { g.remove(); e.classList.remove('t-page-in'); }; clearTimeout(page.t); page.t = setTimeout(end, ms('--page-dur') + 40);
}

/* a sheet comes up, or goes down and then calls then() */
export function panel(e, open, then){
  clearTimeout(e.pt); if (RM.matches){ e.classList.remove('is-closed'); if (then) then(); return; } e.classList.add('t-panel');
  const end = () => { e.classList.remove('t-panel', 'is-closed', 'is-closing'); if (then) then(); };
  if (open){ e.classList.remove('is-closing'); e.classList.add('is-set', 'is-closed'); void e.offsetHeight; e.classList.remove('is-set', 'is-closed'); e.pt = setTimeout(end, ms('--panel-open-dur') + 40); }
  else { void e.offsetHeight; e.classList.add('is-closing', 'is-closed'); e.pt = setTimeout(end, ms('--panel-close-dur')); }
}

/* a row leaves the list; returns how long it takes */
export function fold(b){ const r = document.createElement('div'), c = document.createElement('div'); r.className = 't-row'; b.replaceWith(r); r.append(c); c.append(b); void r.offsetHeight; r.dataset.state = 'closed'; }
export const FOLD = () => ms('--rows-exit') + ms('--rows-collapse') + 20;

/* a line that says "waiting" */
export const shimmer = t => `<span class="t-shimmer" data-text="${t}">${t}</span>`;
/* an iPhone answers :active only when the page listens to touches */
document.addEventListener('touchstart', () => {}, { passive: true });
