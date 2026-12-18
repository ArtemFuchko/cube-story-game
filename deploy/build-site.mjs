// Builds the GitHub Pages site into _site (the Pages workflow runs it on every push to main).
// Copies the game without server/, tools/ and deploy/, then:
// - puts the content hash of every file in assets/ and music/ into index.html as window.ASSET_V: an unchanged file
//   keeps its URL, so players do not download it again after a deploy;
// - adds a .webp next to every PNG (the smaller of lossless and quality 90), when cwebp is installed. ASSET_V then
//   holds "pngHash:webpHash" and assetUrl() picks the .webp on devices that can show it.
// - adds an AAC .m4a (64 kbps, ~40% smaller) next to every music .mp3, with ffmpeg (CI) or afconvert (macOS);
//   ASSET_V holds "mp3Hash:m4aHash" and the game offers both files, the browser takes the first it can play.
// Encoded files are kept in WEBP_CACHE (default .webp-cache) by source hash, so a deploy encodes only new or changed files.
// --crazygames: the CrazyGames build (default out dir _cg): no Telegram script, window.CSG_PLATFORM = 'crazygames'.
// Usage: node deploy/build-site.mjs [out dir] [--crazygames]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import os from 'node:os';
import { execFile, execFileSync } from 'node:child_process'; import { promisify } from 'node:util';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2), CG = args.includes('--crazygames'), outArg = args.find(a => !a.startsWith('--'));
const OUT = path.resolve(outArg || path.join(ROOT, CG ? '_cg' : '_site'));
const CACHE = path.resolve(process.env.WEBP_CACHE || path.join(ROOT, '.webp-cache'));
const SKIP = new Set(['src', '.git', '.github', '.gitignore', '.webp-cache', 'server', 'tools', 'deploy', 'node_modules', '_site', '_cg', 'README.md', 'tsconfig.json']);
const HASHED = ['assets', 'music'];
const run = promisify(execFile);

// type check (an error stops the deploy), then src/index.ts -> dist/game.js
execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
fs.rmSync(OUT, { recursive: true, force: true });
for (const e of fs.readdirSync(ROOT)) if (!SKIP.has(e) && !e.startsWith('.')) fs.cpSync(path.join(ROOT, e), path.join(OUT, e), { recursive: true, filter: f => !f.endsWith('.ts') });

const hash = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 10);
const V = {};
for (const dir of HASHED) for (const f of fs.readdirSync(path.join(OUT, dir))) if (fs.statSync(path.join(OUT, dir, f)).isFile()) V[`${dir}/${f}`] = hash(path.join(OUT, dir, f));

let cwebp = true; try { execFileSync('cwebp', ['-version'], { stdio: 'ignore' }); } catch { cwebp = false; }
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
  for (const f of fs.readdirSync(CACHE)) if (f.endsWith('.webp') && !used.has(f)) fs.rmSync(path.join(CACHE, f));
  console.log(`webp: ${pngs.length} PNGs, ${encoded} encoded now, ${(saved / 1e6).toFixed(1)} MB smaller`);
} else console.log('webp: cwebp not found, PNG only');

const has = (cmd, args) => { try { execFileSync(cmd, args, { stdio: 'ignore' }); return true; } catch { return false; } };
const aac = has('ffmpeg', ['-version']) ? (i, o) => run('ffmpeg', ['-v', 'error', '-y', '-i', i, '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', '-f', 'mp4', o])
  : fs.existsSync('/usr/bin/afconvert') ? (i, o) => run('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '64000', i, o]) : null;
if (aac) {
  fs.mkdirSync(CACHE, { recursive: true });
  let saved = 0;
  for (const f of Object.keys(V).filter(f => f.endsWith('.mp3'))) {
    const src = path.join(OUT, f), cached = path.join(CACHE, V[f] + '.m4a');
    if (!fs.existsSync(cached)) { await aac(src, cached + '.tmp'); fs.renameSync(cached + '.tmp', cached); }
    if (fs.statSync(cached).size >= fs.statSync(src).size) continue;
    fs.copyFileSync(cached, src.replace(/\.mp3$/, '.m4a')); V[f] += ':' + hash(cached); saved += fs.statSync(src).size - fs.statSync(cached).size;
  }
  console.log(`music: m4a ${(saved / 1e6).toFixed(1)} MB smaller`);
} else console.log('music: no ffmpeg or afconvert, MP3 only');

const idx = path.join(OUT, 'index.html');
// the service worker keeps every ?v= file forever, and lang.js passes its v on to dist/game.js and lang/*.json:
// a hand-written v that a change forgets to raise would leave players on old code, so the build puts content hashes there
const hashOf = files => { const h = crypto.createHash('md5'); for (const f of files) h.update(f).update(fs.readFileSync(path.join(OUT, f))); return h.digest('hex').slice(0, 10); };
const inDir = (dir, ext) => fs.readdirSync(path.join(OUT, dir), { recursive: true }).filter(f => f.endsWith(ext)).sort().map(f => `${dir}/${f}`);
const scriptV = { 'lang.js': hashOf(['lang.js', 'dist/game.js', ...inDir('lang', '.json')]), 'lib/phaser.min.js': hashOf(['lib/phaser.min.js']) };
let html = fs.readFileSync(idx, 'utf8');
for (const [file, v] of Object.entries(scriptV)) {
  const re = new RegExp(`<script src="${file.replace(/\./g, '\\.')}\\?v=[^"]*"`);
  if (!re.test(html)) throw new Error(`index.html has no ${file}?v= script tag`);
  html = html.replace(re, `<script src="${file}?v=${v}"`);
}
const tag = '<script src="lang.js';
// a 1x1 lossless WebP: when it decodes before the art starts loading, assetUrl() serves .webp files
const webpTest = "(function(){var i=new Image();i.onload=function(){window.WEBP_OK=i.width===1};i.src='data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='})();";
if (CG) {
  const tgScript = '<script src="https://telegram.org/js/telegram-web-app.js"></script>\n';
  if (!html.includes(tgScript)) throw new Error('index.html has no Telegram script tag');
  html = html.replace(tgScript, '');
}
const platform = CG ? "window.CSG_PLATFORM='crazygames';" : '';
fs.writeFileSync(idx, html.replace(tag, `<script>${platform}${webpTest}window.ASSET_V=${JSON.stringify(V)};</script>\n${tag}`));
console.log(`site: ${OUT}, hashed files: ${Object.keys(V).length}`);
