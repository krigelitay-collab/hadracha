/* Reads an .xlsx file on the phone: rows of text from the sheet whose first column has a "שם" header, else the first sheet. */
import { unzipSync, strFromU8 } from 'three/examples/jsm/libs/fflate.module.js';
const bad = () => new Error('לא הצלחתי לקרוא את הקובץ. צריך קובץ אקסל עם הסיומת xlsx.');
const all = (n, t) => [...n.getElementsByTagNameNS('*', t)];
const col = r => [...r.replace(/\d/g, '')].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
/* the text of a cell, without the phonetic guides that Excel may add */
const text = n => all(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
export function rows(buf){
  let z; try { z = unzipSync(new Uint8Array(buf), { filter: f => /^xl\/(workbook\.xml|_rels\/|sharedStrings|worksheets\/[^/]*\.xml)/.test(f.name) && f.originalSize < 3e7 }); } catch (e) { throw bad(); }
  const xml = p => { if (!z[p]) return null; const d = new DOMParser().parseFromString(strFromU8(z[p]), 'application/xml'); if (all(d, 'parsererror').length) throw bad(); return d; };
  const wb = xml('xl/workbook.xml'), rel = xml('xl/_rels/workbook.xml.rels'); if (!wb || !rel) throw bad();
  const path = {}; all(rel, 'Relationship').forEach(r => { const t = r.getAttribute('Target'); path[r.getAttribute('Id')] = t[0] === '/' ? t.slice(1) : 'xl/' + t; });
  const ss = xml('xl/sharedStrings.xml'), str = ss ? all(ss, 'si').map(text) : [];
  const read = s => { const d = xml(path[s.getAttribute('r:id')] || ''), out = []; if (!d) return out;
    all(d, 'row').forEach((r, k) => { const y = (+r.getAttribute('r') || k + 1) - 1; if (y > 999) return; const o = out[y] = []; all(r, 'c').forEach((c, i) => { const x = c.getAttribute('r') ? col(c.getAttribute('r')) : i, t = c.getAttribute('t'), v = all(c, 'v')[0]; if (x < 40) o[x] = t === 'inlineStr' ? text(c) : !v || t === 'e' ? '' : t === 's' ? str[+v.textContent] || '' : v.textContent; }); });
    const full = Array.from(out, r => Array.from(r || [], c => String(c ?? '').trim())); while (full.length && !full[full.length - 1].some(Boolean)) full.pop(); return full; };
  const sheets = all(wb, 'sheet').map(read), pick = sheets.find(s => s.slice(0, 10).some(r => /שם/.test(r[0] || ''))) || sheets[0]; if (!pick || !pick.length) throw new Error('הקובץ ריק.'); return pick;
}
