// ESLint for the game. src/**/*.ts are type-checked by tsc (undefined names, wrong args), so ESLint checks the rest:
// typescript-eslint's recommended rules on the sources. src/**/*.js (old tsc output) and dist/ are not linted.
import js from '@eslint/js'; import globals from 'globals'; import tseslint from 'typescript-eslint';

const SCENES = { regex: '(^|/)scenes/', message: 'Scenes are the top layer: outside scenes/, only src/index.ts imports them.' };
const WORLDS = { regex: '(^|/)levels/world\\d+(/|$)', message: 'Only src/index.ts imports the worlds.' };
const OTHER_WORLDS = { regex: '(^\\.\\./|/levels/)world\\d+(/|$)', message: 'A world imports only levels/shared, engine, ui and online, not other worlds.' };

export default [
  { ignores: ['src/**/*.js', 'dist/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended.map(c => ({ ...c, files: ['src/**/*.ts'] })),
  {
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      // `if (handled) {} else fallback()` is a pattern of the game code
      'no-empty': 'off',
      // `a && b()` and `c ? d() : e()` as statements are patterns of the game code
      '@typescript-eslint/no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  // Layers: who may import whom. Outside their own folders, only src/index.ts imports the scenes and the worlds (and no world imports another). Today engine still imports ui and
  // online/coop (the level scene draws the HUD and runs co-op): these rules stop new ties, they do not fix the old ones.
  ...[
    [['src/engine/**', 'src/ui/**', 'src/online/**'], [SCENES, WORLDS]],
    [['src/scenes/**'], [WORLDS]],
    [['src/levels/shared/**'], [SCENES, { regex: '^\\.\\./(world\\d+(/|$)|\\.\\./(ui|online)/)', message: 'levels/shared uses only engine and levels/shared.' }]],
    [['src/levels/world*/**'], [SCENES, OTHER_WORLDS]],
  ].map(([files, patterns]) => ({ files, rules: { 'no-restricted-imports': ['error', { patterns }] } })),
  {
    files: ['lang.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, tr: 'readonly' } },
    rules: { 'no-unused-vars': ['error', { caughtErrors: 'none' }], 'no-empty': 'off' },
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  { files: ['tests/**', 'deploy/**', 'eslint.config.mjs'], languageOptions: { sourceType: 'module', globals: globals.node } },
];
