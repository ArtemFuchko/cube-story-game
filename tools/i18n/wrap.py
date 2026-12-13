#!/usr/bin/env python3
"""Wrap every Ukrainian string literal in t(...): 'Друзі' -> t('Друзі'), `Час: ${x}` -> t('Час: {0}', x).
Also collects all keys into tools/i18n/keys.json. Idempotent: literals already inside t( are skipped.
Usage: python3 tools/i18n/wrap.py src/engine/game.ts src/online/arena.ts src/online/coop.ts"""
import json, re, sys

CYR = re.compile(r'[А-Яа-яЇїІіЄєҐґʼ]')
KEYS = []


def add_key(k):
    if k not in KEYS:
        KEYS.append(k)


def js_quote(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n') + "'"


def unescape(raw):
    # raw JS string body -> python string (only the escapes this codebase uses)
    out, i = [], 0
    while i < len(raw):
        c = raw[i]
        if c == '\\' and i + 1 < len(raw):
            n = raw[i + 1]
            if n == 'n': out.append('\n'); i += 2; continue
            if n == 'u':
                if raw[i + 2] == '{':
                    j = raw.index('}', i); out.append(chr(int(raw[i + 3:j], 16))); i = j + 1; continue
                out.append(chr(int(raw[i + 2:i + 6], 16))); i += 6; continue
            out.append(n); i += 2; continue
        out.append(c); i += 1
    return ''.join(out)


def scan_template(src, i):
    """src[i] == '`'. Returns (end_index_after_closing, parts, exprs)."""
    i += 1
    parts, exprs, cur = [], [], []
    while True:
        c = src[i]
        if c == '\\':
            cur.append(src[i:i + 2]); i += 2; continue
        if c == '`':
            parts.append(''.join(cur)); return i + 1, parts, exprs
        if c == '$' and src[i + 1] == '{':
            parts.append(''.join(cur)); cur = []
            j, depth = i + 2, 1
            while depth:
                ch = src[j]
                if ch in '\'"':
                    j = skip_string(src, j); continue
                if ch == '`':
                    j = scan_template(src, j)[0]; continue
                if ch == '{': depth += 1
                elif ch == '}': depth -= 1
                j += 1
            exprs.append(src[i + 2:j - 1]); i = j; continue
        cur.append(c); i += 1


def skip_string(src, i):
    q = src[i]; i += 1
    while src[i] != q:
        i += 2 if src[i] == '\\' else 1
    return i + 1


def transform(src):
    out, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        if src.startswith('//', i) and not (i > 0 and src[i - 1] in ':'):
            j = src.find('\n', i); j = n if j < 0 else j
            out.append(src[i:j]); i = j; continue
        if src.startswith('/*', i):
            j = src.index('*/', i) + 2; out.append(src[i:j]); i = j; continue
        if c == '/':
            k = len(out) - 1
            while k >= 0 and out[k] in ' \t\n': k -= 1
            if k < 0 or out[k][-1] in '(,=:[!&|?{};':
                j, cls = i + 1, False
                while True:
                    ch = src[j]
                    if ch == '\\': j += 2; continue
                    if ch == '[': cls = True
                    elif ch == ']': cls = False
                    elif ch == '/' and not cls: break
                    j += 1
                out.append(src[i:j + 1]); i = j + 1; continue
        if c in '\'"':
            j = skip_string(src, i); lit = src[i:j]
            body = unescape(lit[1:-1])

            if CYR.search(body) and ''.join(out[-4:])[-3:] != 'tr(':
                add_key(body); out.append('tr(' + lit + ')')
            else:
                if CYR.search(body): add_key(body)
                out.append(lit)
            i = j; continue
        if c == '`':
            j, parts, exprs = scan_template(src, i)
            if CYR.search(''.join(parts)):
                key = ''.join(unescape(p) + ('{%d}' % k if k < len(exprs) else '') for k, p in enumerate(parts))
                add_key(key)
                args = ''.join(', ' + transform(e) for e in exprs)
                out.append('tr(' + js_quote(key) + args + ')')
            else:
                out.append('`' + ''.join(p + ('${' + transform(exprs[k]) + '}' if k < len(exprs) else '') for k, p in enumerate(parts)) + '`')
            i = j; continue
        out.append(c); i += 1
    return ''.join(out)


if __name__ == '__main__':
    for f in sys.argv[1:]:
        s = open(f).read(); open(f, 'w').write(transform(s))
    kf = 'tools/i18n/keys.json'
    json.dump(KEYS, open(kf, 'w'), ensure_ascii=False, indent=1)
    print(len(KEYS), 'keys')
