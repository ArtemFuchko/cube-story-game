#!/usr/bin/env python3
"""Print tr('...') keys used in the code that lang/en.json does not have yet (as JSON list)."""
import json, re, sys
src = ''.join(open(f).read() for f in ['game.js', 'levels2.js', 'levels3.js', 'levels4.js', 'levels5.js', 'levels6.js', 'levels7.js', 'arena.js', 'coop.js', 'lang.js'])
keys = []
for m in re.finditer(r"tr\('((?:[^'\\]|\\.)*)'", src):
    k = re.sub(r'\\u([0-9A-Fa-f]{4})', lambda x: chr(int(x.group(1), 16)), m.group(1)).replace("\\'", "'").replace('\\n', '\n')
    if k not in keys: keys.append(k)
en = json.load(open('lang/en.json'))
def segs(k):
    if '<' in k or '>' in k: return [s.strip() for s in re.split(r'<[^>]*>', k) if re.search('[А-Яа-яЇїІіЄєҐґ]', s)]
    return [k]
out = []
for k in keys:
    for s in segs(k):
        if s and s not in en and s not in out and re.search('[А-Яа-яЇїІіЄєҐґ]', s): out.append(s)
print(json.dumps(out, ensure_ascii=False, indent=0))
