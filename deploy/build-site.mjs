// Builds the GitHub Pages site into _site (the Pages workflow runs it on every push to main).
// Copies the game without server/, tools/ and deploy/, then:
// - puts the content hash of every file in assets/ and music/ into index.html as window.ASSET_V: an unchanged file
//   keeps its URL, so players do not download it again after a deploy;
// - adds a .webp next to every PNG (the smaller of lossless and quality 90), when cwebp is installed. ASSET_V then
//   holds "pngHash:webpHash" and assetUrl() picks the .webp on devices that can show it.
// Encoded files are kept in WEBP_CACHE (default .webp-cache) by PNG hash, so a deploy encodes only new or changed PNGs.
// Usage: node deploy/build-site.mjs [out dir]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import os from 'node:os';
import { execFile, execFileSync } from 'node:child_process'; import { promisify } from 'node:util';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '_site'));
const CACHE = path.resolve(process.env.WEBP_CACHE || path.join(ROOT, '.webp-cache'));
const SKIP = new Set(['.git', '.github', '.gitignore', '.webp-cache', 'server', 'tools', 'deploy', 'node_modules', '_site', 'README.md']);
const HASHED = ['assets', 'music'];
const run = promisify(execFile);

fs.rmSync(OUT, { recursive: true, force: true });
for (const e of fs.readdirSync(ROOT)) if (!SKIP.has(e) && !e.startsWith('.')) fs.cpSync(path.join(ROOT, e), path.join(OUT, e), { recursive: true });

const hash = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 10);
const V = {};
for (const dir of HASHED) for (const f of fs.readdirSync(path.join(OUT, dir))) if (fs.statSync(path.join(OUT, dir, f)).isFile()) V[`${dir}/${f}`] = hash(path.join(OUT, dir, f));

let cwebp = true; try { execFileSync('cwebp', ['-version'], { stdio: 'ignore' }); } catch (e) { cwebp = false; }
if (cwebp) {
  fs.mkdirSync(CACHE, { recursive: true });
  const pngs = Object.keys(V).filter(f => f.endsWith('.png')), used = new Set();
  let encoded = 0, saved = 0;
  const one = async f => {
    const src = path.join(OUT, f), cached = path.join(CACHE, V[f] + '.webp'); used.add(V[f] + '.webp');
    if (!fs.existsSync(cached)) {
      const ll = cached + '.ll', q = cached + '.q';
      await run('cwebp', ['-quiet', '-lossless', '-z', '6', src, '-o', ll]);
      await run('cwebp', ['-quiet', '-q', '90', '-alpha_q', '100', '-m', '6', '-sharp_yuv', src, '-o', q]);
      const [a, b] = [fs.statSync(ll).size, fs.statSync(q).size];
      fs.renameSync(a <= b ? ll : q, cached); fs.rmSync(a <= b ? q : ll, { force: true }); encoded++;
    }
    const size = fs.statSync(cached).size, png = fs.statSync(src).size;
    if (size >= png) return;
    fs.copyFileSync(cached, src.replace(/\.png$/, '.webp')); V[f] += ':' + hash(cached); saved += png - size;
  };
  const queue = [...pngs], workers = Array.from({ length: os.cpus().length }, async () => { while (queue.length) await one(queue.shift()); });
  await Promise.all(workers);
  for (const f of fs.readdirSync(CACHE)) if (!used.has(f)) fs.rmSync(path.join(CACHE, f));
  console.log(`webp: ${pngs.length} PNGs, ${encoded} encoded now, ${(saved / 1e6).toFixed(1)} MB smaller`);
} else console.log('webp: cwebp not found, PNG only');

const idx = path.join(OUT, 'index.html');
const html = fs.readFileSync(idx, 'utf8');
const tag = '<script src="lang.js';
if (!html.includes(tag)) throw new Error('index.html has no lang.js script tag');
// a 1x1 lossless WebP: when it decodes before the art starts loading, assetUrl() serves .webp files
const webpTest = "(function(){var i=new Image();i.onload=function(){window.WEBP_OK=i.width===1};i.src='data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='})();";
fs.writeFileSync(idx, html.replace(tag, `<script>${webpTest}window.ASSET_V=${JSON.stringify(V)};</script>\n${tag}`));
console.log(`site: ${OUT}, hashed files: ${Object.keys(V).length}`);
