// Builds the GitHub Pages site into _site (the Pages workflow runs it on every push to main).
// Copies the game without server/, tools/ and deploy/, and puts the content hash of every file in assets/ and music/
// into index.html as window.ASSET_V: an unchanged file keeps its URL, so players do not download it again after a deploy.
// Usage: node deploy/build-site.mjs [out dir]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '_site'));
const SKIP = new Set(['.git', '.github', '.gitignore', 'server', 'tools', 'deploy', 'node_modules', '_site', 'README.md']);
const HASHED = ['assets', 'music'];

fs.rmSync(OUT, { recursive: true, force: true });
for (const e of fs.readdirSync(ROOT)) if (!SKIP.has(e) && !e.startsWith('.')) fs.cpSync(path.join(ROOT, e), path.join(OUT, e), { recursive: true });

const hash = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 10);
const V = {};
for (const dir of HASHED) for (const f of fs.readdirSync(path.join(OUT, dir))) if (fs.statSync(path.join(OUT, dir, f)).isFile()) V[`${dir}/${f}`] = hash(path.join(OUT, dir, f));

const idx = path.join(OUT, 'index.html');
const html = fs.readFileSync(idx, 'utf8');
const tag = '<script src="lang.js';
if (!html.includes(tag)) throw new Error('index.html has no lang.js script tag');
fs.writeFileSync(idx, html.replace(tag, `<script>window.ASSET_V=${JSON.stringify(V)};</script>\n${tag}`));
console.log(`site: ${OUT}, hashed files: ${Object.keys(V).length}`);
