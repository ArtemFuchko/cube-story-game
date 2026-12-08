import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), OUT = process.argv[2], only = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
const b = await chromium.launch({ args: ['--mute-audio'] }); const pg = await b.newPage();
pg.on('pageerror', e => console.log('[err]', e.message)); pg.on('console', m => console.log('[page]', m.text()));
await pg.goto(`http://localhost:${srv.address().port}/tools/bake/bake_football.html`); await pg.waitForFunction('window.READY', null, { timeout: 60000 });
const list = await pg.evaluate('window.LIST'); const manPath = path.join(OUT, 'manifest.json');
const man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : {};
for (const k of list) { if (only && !k.match(new RegExp(only))) continue;
  const { url, meta } = await pg.evaluate(k => window.bake(k), k);
  fs.writeFileSync(path.join(OUT, k + '.png'), Buffer.from(url.split(',')[1], 'base64')); man[k] = meta; console.log(k, meta.fw + 'x' + meta.fh, 'x' + meta.frames); }
fs.writeFileSync(manPath, JSON.stringify(man, null, 1)); await b.close(); srv.close();
