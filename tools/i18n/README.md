Translations

- Code keeps Ukrainian text and wraps it in tr(): `tr('Друзі')`, `tr('Час: {0}', t)`.
- lang/en.json and lang/it.json map that Ukrainian text to the translation. Missing keys fall back to Ukrainian.
- HTML strings are translated piece by piece (the text between tags), so JSON holds plain text only.
- New text: write it in Ukrainian inside tr(...) (or run `python3 tools/i18n/wrap.py src/engine/game.ts src/online/arena.ts src/online/coop.ts`,
  which wraps new literals and rewrites keys.json), then add the key to lang/*.json.
- Language: the menu button (UA/EN/IT) → Telegram language → device language → English. ru/be → Ukrainian.
- Bot replies: server/botlang.go.
