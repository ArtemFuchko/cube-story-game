// ESLint for the game. src/*.js are plain browser scripts that share one global scope (lang.js loads them in order),
// so a name declared at the top of one file is a global for all others: the list is read from the files themselves,
// and no-undef still catches a typo or a name that no file declares.
import js from '@eslint/js'; import globals from 'globals'; import fs from 'node:fs';

const shared = {};
for (const f of fs.readdirSync('src')) {
  const src = fs.readFileSync('src/' + f, 'utf8');
  for (const m of src.matchAll(/^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)) shared[m[1]] = 'writable';
  for (const m of src.matchAll(/^const\s+(?:[A-Za-z_$][\w$]*\s*=[^,;]*?,\s*)+([A-Za-z_$][\w$]*)\s*=/gm)) shared[m[1]] = 'writable';
  for (const m of src.matchAll(/^const \{ ([^}]+) \}|^const ([\w$]+(?:\s*=\s*[^,;\n]+)?(?:,\s*[\w$]+\s*=[^,;\n]+)+);/gm)) {
    for (const n of (m[1] || m[2]).split(',')) { const k = n.split('=')[0].trim(); if (/^[A-Za-z_$][\w$]*$/.test(k)) shared[k] = 'writable'; }
  }
}

export default [
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'lang.js'],
    languageOptions: {
      ecmaVersion: 2022, sourceType: 'script',
      globals: { ...globals.browser, ...shared, Phaser: 'readonly', tr: 'readonly', LANG: 'readonly' },
    },
    rules: {
      // a top-level name is used by the other files: only check names inside functions
      'no-unused-vars': ['warn', { vars: 'local', args: 'none', caughtErrors: 'none' }],
      'no-redeclare': 'off',
      // `if (handled) {} else fallback()` is a pattern of the game code
      'no-empty': 'off',
    },
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  { files: ['tests/**', 'deploy/**', 'eslint.config.mjs'], languageOptions: { sourceType: 'module', globals: globals.node } },
];
