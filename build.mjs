// npm run build: bundles src/ into docs/, the folder that GitHub Pages serves
// SEND=1 lets the app write marks to the server; OUT picks another folder (used by the tests)
import { build } from 'esbuild';
import fs from 'node:fs';
import crypto from 'node:crypto';
const out = (process.env.OUT || 'docs') + '/', send = process.env.SEND === '1';
fs.mkdirSync(out, { recursive: true });
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: ['safari15', 'chrome100'], legalComments: 'eof', define: { __SEND__: String(send) }, outfile: out + 'app.js' });
const v = crypto.createHash('sha1').update(fs.readFileSync(out + 'app.js')).update(fs.readFileSync('src/index.html')).digest('hex').slice(0, 8);
fs.writeFileSync(out + 'index.html', fs.readFileSync('src/index.html', 'utf8').replace('app.js', 'app.js?v=' + v));
fs.writeFileSync(out + 'sw.js', fs.readFileSync('src/sw.js', 'utf8').replace('VERSION', v));
for (const f of fs.readdirSync('static')) fs.copyFileSync('static/' + f, out + f);
fs.writeFileSync(out + '.nojekyll', '');
console.log('built', out, v, send ? 'sends marks' : 'read only', Math.round(fs.statSync(out + 'app.js').size / 1024) + 'KB');
