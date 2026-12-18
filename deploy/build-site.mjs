// Builds the GitHub Pages site into _site (the Pages workflow runs it on every push to main).
// Copies the game without server/, tools/ and deploy/, then:
// - puts the content hash of every file in assets/ and music/ into index.html as window.ASSET_V: an unchanged file
//   keeps its URL, so players do not download it again after a deploy;
// - adds a .webp next to every PNG (the smaller of lossless and quality 90), when cwebp is installed. ASSET_V then
//   holds "pngHash:webpHash" and assetUrl() picks the .webp on devices that can show it.
// - adds an AAC .m4a (64 kbps, ~40% smaller) next to every music .mp3, with ffmpeg (CI) or afconvert (macOS);
//   ASSET_V holds "mp3Hash:m4aHash" and the game offers both files, the browser takes the first it can play.
// - packs the 8 sheets of every skin into one file (fewer files and requests: CrazyGames allows 1500 files) and lays out
//   a sheet wider than 4096 px (some GPUs cannot hold it) as a grid; assets/manifest.json tells the game (loadSheet in core.ts).
// Encoded files are kept in WEBP_CACHE (default .webp-cache) by source hash, so a deploy encodes only new or changed files.
// --crazygames: the CrazyGames build (default out dir _cg): no Telegram script, window.CSG_PLATFORM = 'crazygames', the
// CrazyGames SDK, an English title, the Rubik font from our own files, no service worker, and only the .webp / .m4a copies
// (smaller download and fewer files: CrazyGames counts both).
// Usage: node deploy/build-site.mjs [out dir] [--crazygames]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import os from 'node:os';
import { execFile, execFileSync } from 'node:child_process'; import { promisify } from 'node:util';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2), CG = args.includes('--crazygames'), outArg = args.find(a => !a.startsWith('--'));
const OUT = path.resolve(outArg || path.join(ROOT, CG ? '_cg' : '_site'));
const CACHE = path.resolve(process.env.WEBP_CACHE || path.join(ROOT, '.webp-cache'));
const SKIP = new Set(['src', '.git', '.github', '.gitignore', '.webp-cache', 'server', 'tools', 'deploy', 'node_modules', '_site', '_cg', 'README.md', 'tsconfig.json', 'tests', 'eslint.config.mjs', 'package.json', 'package-lock.json']);   // dev files: not part of the site
const HASHED = ['assets', 'music'];
const run = promisify(execFile);

// type check (an error stops the deploy), then src/index.ts -> dist/game.js
execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
fs.rmSync(OUT, { recursive: true, force: true });
for (const e of fs.readdirSync(ROOT)) if (!SKIP.has(e) && !e.startsWith('.')) fs.cpSync(path.join(ROOT, e), path.join(OUT, e), { recursive: true, filter: f => !f.endsWith('.ts') });

// skins: every <pre>_<anim> sheet of a paid or secret skin (a pre with a _ that is not a world or Tennis prefix) goes into
// <pre>_pack.png, one sheet under another; the manifest gets pk (the pack) and py (the row) for each sheet
const ANIMS = ['idle', 'run', 'jump', 'attack', 'hurt', 'super', 'slide', 'crawl'], MAX_W = 4096;
const manFile = path.join(OUT, 'assets/manifest.json'), man = JSON.parse(fs.readFileSync(manFile, 'utf8'));
const heroes = new Set(Object.keys(man).filter(k => k.endsWith('_idle') && !k.slice(0, -5).includes('_')).map(k => k.slice(0, -5)));
const skins = new Set(Object.keys(man).map(k => k.match(/^([a-z]+_[a-z]+)_([a-z]+)$/)).filter(m => m && heroes.has(m[1].split('_')[0]) && ANIMS.includes(m[2])).map(m => m[1]));
// skin_prev: frame 0 of every skin's idle sheet at half size in one grid (the wardrobe and the map badges: skinStill in core.ts)
const PW = 205, PH = 175, PCOLS = 16, still = [], stillIdx = {};
for (const pre of skins) {
  const keys = ANIMS.map(a => `${pre}_${a}`).filter(k => man[k] && fs.existsSync(path.join(OUT, `assets/${k}.png`)));
  const idle = man[`${pre}_idle`];
  if (idle && keys.includes(`${pre}_idle`)) {
    const n = still.length; stillIdx[pre] = n;
    still.push({ input: await sharp(path.join(OUT, `assets/${pre}_idle.png`)).extract({ left: 0, top: 0, width: idle.fw, height: idle.fh }).resize(PW, PH).toBuffer(), left: (n % PCOLS) * PW, top: Math.floor(n / PCOLS) * PH });
  }
  let y = 0; const parts = [];
  for (const k of keys) { const m = man[k]; parts.push({ input: path.join(OUT, `assets/${k}.png`), left: 0, top: y }); m.pk = `${pre}_pack`; m.py = y; y += m.fh; }
  const w = Math.max(...keys.map(k => man[k].fw * man[k].frames));
  await sharp({ create: { width: w, height: y, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).png({ compressionLevel: 9 }).toFile(path.join(OUT, `assets/${pre}_pack.png`));
  for (const k of keys) fs.rmSync(path.join(OUT, `assets/${k}.png`));
}
// a strip wider than MAX_W: rows of frames; the loader reads the grid row by row and endFrame drops the empty cells
for (const [k, m] of Object.entries(man)) {
  const f = path.join(OUT, `assets/${k}.png`);
  if (m.pk || !(m.frames > 1) || m.fw * m.frames <= MAX_W || !fs.existsSync(f)) continue;
  const rows = Math.ceil(m.fw * m.frames / MAX_W), cols = Math.ceil(m.frames / rows), parts = [];
  for (let i = 0; i < m.frames; i++) parts.push({ input: await sharp(f).extract({ left: i * m.fw, top: 0, width: m.fw, height: m.fh }).toBuffer(), left: (i % cols) * m.fw, top: Math.floor(i / cols) * m.fh });
  const buf = await sharp({ create: { width: cols * m.fw, height: rows * m.fh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(f, buf);
}
if (still.length) {
  await sharp({ create: { width: PCOLS * PW, height: Math.ceil(still.length / PCOLS) * PH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(still).png({ compressionLevel: 9 }).toFile(path.join(OUT, 'assets/skin_prev.png'));
  man.skin_prev = { key: 'skin_prev', fw: PW, fh: PH, frames: still.length, idx: stillIdx };
}
fs.writeFileSync(manFile, JSON.stringify(man));
console.log(`skins: ${skins.size} packed, ${still.length} stills`);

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

if (CG) {
  let gone = 0;
  for (const f of Object.keys(V)) if (V[f].includes(':')) { fs.rmSync(path.join(OUT, f)); gone++; }
  for (const f of ['sw.js', 'kurka.png', 'promo']) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'fonts'));
  for (const w of ['700', '900']) for (const sub of ['latin', 'cyrillic']) fs.copyFileSync(path.join(ROOT, `node_modules/@fontsource/rubik/files/rubik-${sub}-${w}-normal.woff2`), path.join(OUT, `fonts/rubik-${sub}-${w}.woff2`));
  console.log(`crazygames: ${gone} originals with a smaller copy removed`);
}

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
  const cut = (from, to) => { if (!html.includes(from)) throw new Error(`index.html has no ${from.trim().slice(0, 60)}`); html = html.replace(from, to); };
  const unicode = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' };
  const faces = ['700', '900'].flatMap(w => Object.entries(unicode).map(([sub, u]) => `@font-face{font-family:Rubik;font-style:normal;font-weight:${w};font-display:swap;src:url(fonts/rubik-${sub}-${w}.woff2) format('woff2');unicode-range:${u}}`)).join('');
  cut('<script src="https://telegram.org/js/telegram-web-app.js"></script>\n', '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n');
  cut('<link rel="preconnect" href="https://fonts.googleapis.com">\n', '');
  cut('<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@700;900&display=swap" rel="stylesheet">\n', '');
  cut('<style>\n', `<style>\n  ${faces}\n`);
  cut('<html lang="uk">', '<html lang="en">');
  cut('<title>Кубічні історії: гра</title>', '<title>Cube Stories</title>');
}
// on CrazyGames every original with a smaller copy is gone, so the .webp is the only choice
const head = CG ? "window.CSG_PLATFORM='crazygames';window.WEBP_OK=true;" : webpTest;
fs.writeFileSync(idx, html.replace(tag, `<script>${head}window.ASSET_V=${JSON.stringify(V)};</script>\n${tag}`));
console.log(`site: ${OUT}, hashed files: ${Object.keys(V).length}`);
