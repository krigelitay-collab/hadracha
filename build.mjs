// npm run build: bundles src/ into docs/, the folder that GitHub Pages serves
import { build } from 'esbuild';
import fs from 'node:fs';
import crypto from 'node:crypto';
const out = 'docs/';
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: ['safari15', 'chrome100'], legalComments: 'eof', outfile: out + 'app.js' });
const v = crypto.createHash('sha1').update(fs.readFileSync(out + 'app.js')).update(fs.readFileSync('src/index.html')).digest('hex').slice(0, 8);
fs.writeFileSync(out + 'index.html', fs.readFileSync('src/index.html', 'utf8').replace('app.js', 'app.js?v=' + v));
fs.writeFileSync(out + 'sw.js', fs.readFileSync('src/sw.js', 'utf8').replace('VERSION', v));
for (const f of fs.readdirSync('static')) fs.copyFileSync('static/' + f, out + f);
fs.writeFileSync(out + '.nojekyll', '');
console.log('built', v, Math.round(fs.statSync(out + 'app.js').size / 1024) + 'KB');
