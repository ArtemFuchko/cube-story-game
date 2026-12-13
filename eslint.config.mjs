// ESLint for the game. src/**/*.ts are type-checked by tsc (undefined names, wrong args), so ESLint checks the rest:
// typescript-eslint's recommended rules on the sources. src/**/*.js is tsc output and is not linted.
import js from '@eslint/js'; import globals from 'globals'; import tseslint from 'typescript-eslint';

export default [
  { ignores: ['src/**/*.js'] },
  js.configs.recommended,
  ...tseslint.configs.recommended.map(c => ({ ...c, files: ['src/**/*.ts'] })),
  {
    files: ['src/**/*.ts'],
    // classic scripts: top-level names live in the one global scope
    languageOptions: { sourceType: 'script' },
    rules: {
      // a top-level name is used by the other files (one global scope): only check names inside functions
      '@typescript-eslint/no-unused-vars': ['warn', { vars: 'local', args: 'none', caughtErrors: 'none' }],
      // `if (handled) {} else fallback()` is a pattern of the game code
      'no-empty': 'off',
      // `a && b()` and `c ? d() : e()` as statements are patterns of the game code
      '@typescript-eslint/no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
      // about 750 explicit any are left from the TS port: a warning until they are typed
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    files: ['lang.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, tr: 'readonly' } },
    rules: { 'no-unused-vars': ['error', { caughtErrors: 'none' }], 'no-empty': 'off' },
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  { files: ['tests/**', 'deploy/**', 'eslint.config.mjs'], languageOptions: { sourceType: 'module', globals: globals.node } },
];
