// the unit tests do not load scenes/main.ts (it starts Phaser): this module sets a game stub in its place, right after engine/core
import { setGame } from '../src/engine/core';
setGame(globalThis.gameStub);
