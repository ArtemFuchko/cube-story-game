// Builds lib/phaser.min.js: Phaser 3.80.1 with only the parts the game uses (Arcade physics; no Matter, tilemaps,
// DOM elements, video, bitmap text, meshes, shaders and other unused game objects). ~27% smaller gzipped than the full build.
// When the game starts to use a new game object (this.add.xxx), add it to KEEP below and run again:
//   npm i --prefix deploy/phaser && node deploy/phaser/build.mjs
import fs from 'node:fs'; import path from 'node:path';
import * as esbuild from 'esbuild'; import { minify } from 'terser';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const SRC = path.join(DIR, 'node_modules/phaser/src');
const OUT = path.join(DIR, '../../lib/phaser.min.js');
// game objects (and their this.add / this.make factories) that stay in the build
const KEEP = ['Container', 'Graphics', 'Group', 'Image', 'Particles', 'RenderTexture', 'Sprite', 'Text', 'TileSprite', 'Zone', 'Arc', 'Ellipse', 'Rectangle', 'Star'];
const CORE = ['Events', 'DisplayList', 'GameObjectCreator', 'GameObjectFactory', 'UpdateList', 'Components', 'GetCalcMatrix', 'BuildGameObject',
  'BuildGameObjectAnimation', 'GameObject', 'GetTextSize', 'MeasureText', 'TextStyle', 'Shape'];
const WEBGL_ONLY = /GameObjects\.(Factories\.|Creators\.)?(Shader|Mesh|NineSlice|PointLight|Plane)\b/;

// gameobjects/index-cube.js: the original index without the game objects the game does not use
let sect = 'obj';
const index = fs.readFileSync(path.join(SRC, 'gameobjects/index.js'), 'utf8').split('\n').filter(line => {
  const s = line.trim();
  if (s.startsWith('Factories:')) sect = 'fac'; else if (s.startsWith('Creators:')) sect = 'cre'; else if (s.startsWith('if (typeof WEBGL_RENDERER)')) sect = 'webgl';
  const m = /^\s*(\w+): require\(/.exec(line);
  if (m && sect !== 'webgl') return KEEP.includes(m[1]) || (sect === 'obj' && CORE.includes(m[1]));
  return !(sect === 'webgl' && WEBGL_ONLY.test(line));
}).join('\n');
fs.writeFileSync(path.join(SRC, 'gameobjects/index-cube.js'), index);

// phaser-cube.js: the official Arcade-physics entry without Tilemaps, DOM, Curves and Actions
let entry = fs.readFileSync(path.join(SRC, 'phaser-arcade-physics.js'), 'utf8').replace("require('./gameobjects')", "require('./gameobjects/index-cube')");
for (const ns of ['Tilemaps', 'DOM', 'Curves', 'Actions']) {
  const re = new RegExp(`\\n\\s*${ns}: require\\('[^']+'\\),`);
  if (!re.test(entry)) throw new Error('no ' + ns + ' in the Phaser entry');
  entry = entry.replace(re, '');
}
fs.writeFileSync(path.join(SRC, 'phaser-cube.js'), entry);

// Phaser's webpack build replaces `typeof FLAG` with constants; do the same
const FLAGS = { WEBGL_RENDERER: 'true', CANVAS_RENDERER: 'true', FEATURE_SOUND: 'true', PLUGIN_CAMERA3D: 'false', PLUGIN_FBINSTANT: 'false', WEBGL_DEBUG: 'false' };
const flags = { name: 'flags', setup(b) { b.onLoad({ filter: /\.js$/ }, a => { let s = fs.readFileSync(a.path, 'utf8'); for (const [k, v] of Object.entries(FLAGS)) s = s.split('typeof ' + k).join(v); return { contents: s, loader: 'js' }; }); } };
const r = await esbuild.build({ entryPoints: [path.join(SRC, 'phaser-cube.js')], bundle: true, write: false, format: 'iife', target: 'es2017', minify: true, legalComments: 'none', define: { global: 'window' }, plugins: [flags], logLevel: 'error' });
const out = await minify(r.outputFiles[0].text, { compress: { passes: 2 }, mangle: true, format: { comments: false } });
// every Phaser file carries the same MIT header: keep one
fs.writeFileSync(OUT, '/*! Phaser 3.80.1 (custom build, deploy/phaser/build.mjs) | (c) 2013-2024 Phaser Studio Inc. | MIT License */\n' + out.code);
console.log(`lib/phaser.min.js: ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
