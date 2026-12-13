// Prints the game's levels as JSON [{id, name}] from the game scripts, for the server to embed.
// Usage: node levels.mjs <game dir> > levels.json
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2] || '..';
const src = fs.readdirSync(path.join(dir, 'src'), { recursive: true }).filter(f => /^(engine\/core|levels\/.+)\.ts$/.test(f)).sort().map(f => fs.readFileSync(path.join(dir, 'src', f), 'utf8')).join('\n');
const levels = new Map();
for (const m of src.matchAll(/\{ id: (\d+), name: tr\('([^']+)'\)/g)) levels.set(+m[1], m[2]);
for (const m of src.matchAll(/defLevel\((\d+),[^\n]*?name: tr\('([^']+)'\)/g)) levels.set(+m[1], m[2]);
for (const m of src.matchAll(/\[(\d+), \{ name: tr\('([^']+)'\)/g)) levels.set(+m[1], m[2]);
const ids = [...levels.keys()].sort((a, b) => a - b);
if (!ids.length || ids.some((id, i) => id !== i + 1)) { console.error('levels must go 1..N without gaps, got', ids.join(',')); process.exit(1); }
process.stdout.write(JSON.stringify(ids.map(id => ({ id, name: levels.get(id) }))) + '\n');
