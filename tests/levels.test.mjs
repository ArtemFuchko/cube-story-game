// server/levels.mjs reads the level list from the game scripts as text; the server limits scores, co-op and
// events by it. It must see every level the game registers, or new levels silently stop working online.
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { loadGame } from './load-game.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('server/levels.mjs lists every level of the game with its name', () => {
  const server = JSON.parse(execFileSync('node', [path.join(ROOT, 'server/levels.mjs'), ROOT], { encoding: 'utf8' }));
  const game = loadGame().LEVELS.map(l => ({ id: l.id, name: l.name }));
  assert.deepEqual(server, JSON.parse(JSON.stringify(game)));
});
