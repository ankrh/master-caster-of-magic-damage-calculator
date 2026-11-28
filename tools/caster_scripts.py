"""The `.CAS` scripts of a modern oracle run: their text as `Loadscript` compacts it, a stated script
set, CAS citations resolved to lines, and the interpreter's numeric variables. A helper of
`tools/caster_oracle.py`.

Compaction. `@Scripts@Loadscript` ($00580BE4, `F855.reconstruction.md` §2.11) copies a file's bytes
into the script buffer, dropping each comment (`:` toggles it outside a string) and each label
(`!name!` outside a string and a comment, registered at the compacted position where it stood); a
`"` outside a label toggles string mode, inside a comment too. `compact` is that loop, and maps
each compacted position back to the file's line. The oracle checks the model against the buffer
the game loaded before it relies on it.

Script set. A spec's "scripts" is `caster_oracle.py`'s (*Warlord scripts*), which states the cut;
`script_set` makes the replacement files and `cut` checks them. A cut line's comment characters,
the `:` delimiters included, are kept and every other character but its line end becomes a
space, and `cut` checks that `Loadscript`'s comment and string state at each kept line is the
shipped file's. Its structural check reads each line's code outside strings: `{`, `}` and the
words `FOR`, `NEXT`, `LOOP` and `ENDLP`.

Citations follow `Reference docs/CAS citation grammar.md` as `tools/cas_citation_audit.js`
resolves them (label anchors and text anchors, with an offset or a range and statement
assertions); the oracle's sites are named by them, so the audit checks each.

Variables. The interpreter keeps numeric variables as `(numerator, denominator)` pairs in records
of stride 64 from $1A6EFC18 (name `string[30]` at +4, its `GetHash` at +$28, type at +$30, value
pointer at +$34), one binary tree per level rooted at `[$1ABC6688 + 4*level]`, children at
`$1AB86688 + 8*i` (`F854.3a.evidence.md` E5–E12); names are upper case (`F854.3d.evidence.md` T6).
`find_var` is `@Scripts@FindVar` ($00582B18, E7).
"""
import bisect
import hashlib
import json
import os
import re
import struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WARLORD_SET = os.path.join(ROOT, 'Reference docs', 'Script source', 'Warlord 1.5.12.9')

VAR_RECORDS, VAR_STRIDE = 0x1A6EFC18, 64
VAR_LINKS, VAR_ROOTS, VAR_COUNT = 0x1AB86688, 0x1ABC6688, 0x1A8EFC18


# Compaction --------------------------------------------------------------------------------------

def compact(src):
    """`Loadscript`'s copy loop over `src`: the compacted text, the file offset of each compacted
    byte, the labels [(name, compacted position, file offset)] and, per file offset, the
    (comment, label, string) state before it."""
    out, where, labels, states = bytearray(), [], [], []
    inco = inla = instr = False
    name, start = b'', (0, 0)
    for j, c in enumerate(src):
        states.append((inco, inla, instr))
        if c == 0x3A and not instr:                        # ':'
            inco = not inco
        elif c == 0x21 and not instr and not inco:         # '!'
            inla = not inla
            if inla:
                start = (len(out), j)
            else:
                labels.append((name.decode('latin-1'), start[0], start[1]))
        elif inla:
            name += bytes([c])
        else:
            name = b''
            if c == 0x22:                                  # '"'
                instr = not instr
            if not inco:
                out.append(c)
                where.append(j)
    states.append((inco, inla, instr))
    return bytes(out), where, labels, states


class Script:
    """One script file's bytes, with its compaction and line map."""

    def __init__(self, name, src):
        self.name, self.src = name, src
        self.text, self.where, self.labels, self.states = compact(src)
        self.line_starts = [0] + [m.end() for m in re.finditer(rb'\n', src)]

    def line_of_offset(self, j):
        return bisect.bisect_right(self.line_starts, j)

    def line_at(self, pos):
        """The 1-based file line of compacted position `pos` (the end of the text: the last line)."""
        if not self.where:
            return None
        return self.line_of_offset(self.where[min(pos, len(self.where) - 1)])


def shipped(name, script_set=WARLORD_SET):
    path = os.path.join(script_set, name)
    return open(path, 'rb').read()


# Citations ---------------------------------------------------------------------------------------

def _norm(s):
    return ' '.join(s.split())


ANCHOR = re.compile(r'^(?P<file>[A-Za-z0-9_]+\.CAS)(?:!(?P<label>[A-Za-z0-9_]+)!|~"(?P<text>[^"]*)")'
                    r'(?P<offset>[+-]\d+(?:\.\.[+-]\d+)?)?(?P<stmts>(?: "[^"]*")*)$', re.I)


def resolve(citation, script_set=WARLORD_SET):
    """The 1-based (first, last) lines of a label or text anchor into the Warlord set, as
    `tools/cas_citation_audit.js` resolves it; an anchor that does not resolve halts."""
    m = ANCHOR.match(citation)
    if not m:
        raise SystemExit(f'{citation}: not a label or text anchor')
    raw = shipped(m['file'], script_set).decode('latin-1')
    lines = re.split(r'\r?\n', raw)
    if lines and lines[-1] == '':
        lines.pop()
    if m['label']:
        defined = [re.fullmatch(r'\s*!([A-Za-z0-9_]+)!\s*', l) for l in lines]
        hits = [i + 1 for i, d in enumerate(defined) if d and d[1].upper() == m['label'].upper()]
    else:
        hits = [i + 1 for i, l in enumerate(lines) if _norm(m['text']) in _norm(l)]
    if len(hits) != 1:
        raise SystemExit(f'{citation}: the anchor is found {len(hits)} times')
    first = last = hits[0]
    if m['offset']:
        parts = m['offset'].split('..')
        first = hits[0] + int(parts[0])
        last = hits[0] + int(parts[-1])
    stmts = re.findall(r'"([^"]*)"', m['stmts'] or '')
    for line, stmt in zip((first, last), stmts):
        if not 1 <= line <= len(lines) or _norm(stmt) not in _norm(lines[line - 1]):
            raise SystemExit(f'{citation}: line {line} does not hold "{stmt}"')
    return first, last


# The script set ----------------------------------------------------------------------------------

STRUCTURE = re.compile(r'[{}]|\b(?:FOR|NEXT|LOOP|ENDLP)\b', re.I)
GOTO = re.compile(r'\bGOTO\s*"([^"]*)"', re.I)
PAIRS = {'}': '{', 'NEXT': 'FOR', 'ENDLP': 'LOOP'}


def code_by_line(script, strings):
    """Each line's code characters (those `Loadscript` copies), with or without its strings."""
    out = [[] for _ in script.line_starts]
    for j in script.where:
        if strings or not (script.states[j][2] or script.src[j] == 0x22):
            out[script.line_of_offset(j) - 1].append(chr(script.src[j]))
    return [''.join(c) for c in out]


def kept_lines(script, keep):
    """The set of 1-based lines the "keep" list names."""
    n = len(script.line_starts)
    label_lines = sorted(script.line_of_offset(off) for _n, _p, off in script.labels)
    by_name = {nm.upper(): script.line_of_offset(off) for nm, _p, off in script.labels}
    lines = set()
    for item in keep:
        if isinstance(item, list) and len(item) == 2:
            first, last = int(item[0]), int(item[1])
        elif item == '(head)':
            first, last = 1, (label_lines[0] - 1 if label_lines else n)
        elif isinstance(item, str) and item.strip('!').upper() in by_name:
            first = by_name[item.strip('!').upper()]
            later = [l for l in label_lines if l > first]
            last = later[0] - 1 if later else n
        else:
            raise SystemExit(f'scripts: {script.name} has no label or extent {item!r}')
        if not 1 <= first <= last <= n:
            raise SystemExit(f'scripts: {script.name} extent {item!r} is outside lines 1..{n}')
        lines.update(range(first, last + 1))
    return lines


def cut(name, src, keep):
    """`src` cut to the "keep" list (the module docstring), or a halt naming what breaks."""
    script = Script(name, src)
    kept = kept_lines(script, keep)
    out = bytearray(src)
    for j, c in enumerate(src):
        if c == 0x0A or script.line_of_offset(j) in kept:
            continue
        inco, _inla, instr = script.states[j]
        if not (inco or (c == 0x3A and not instr)):        # not a comment character
            out[j] = 0x20
    out = bytes(out)
    new = Script(name, out)
    for line, start in enumerate(script.line_starts, 1):
        if line in kept and script.states[start] != new.states[start]:
            raise SystemExit(f'scripts: cutting {name} changes Loadscript\'s comment or string '
                             f'state at kept line {line}')
    code = code_by_line(script, False)
    runs, run = [], []
    for line in range(1, len(code) + 1):
        if line in kept:
            if run:
                runs.append(run)
            run = []
        else:
            run.append(line)
    if run:
        runs.append(run)
    for run in runs:
        stack = []
        for line in run:
            for tok in STRUCTURE.findall(code[line - 1]):
                tok = tok.upper()
                if tok in PAIRS:
                    if not stack or stack[-1][0] != PAIRS[tok]:
                        raise SystemExit(f'scripts: the cut lines {run[0]}..{run[-1]} of {name} '
                                         f'close a {PAIRS[tok]} at line {line} that they do not open')
                    stack.pop()
                else:
                    stack.append((tok, line))
        if stack:
            raise SystemExit(f'scripts: the cut lines {run[0]}..{run[-1]} of {name} leave the '
                             f'{stack[-1][0]} of line {stack[-1][1]} open')
    labels = {nm for nm, _p, _o in new.labels}
    full = code_by_line(script, True)
    for line in sorted(kept):
        for target in GOTO.findall(full[line - 1]):
            if target not in labels:
                raise SystemExit(f'scripts: the kept GOTO "{target}" of {name} line {line} names '
                                 'a label the cut removes')
    return out


_CUTS = {}


def cut_cache_dir():
    return os.environ.get('CASTER_SCRIPT_CUT_CACHE') or os.path.join(
        os.path.expanduser('~'), '.cache', 'caster-script-cuts')


def cut_cached(name, src, keep):
    """`cut(name, src, keep)`, remembered in this process and, outside the repository, on disk
    (`$CASTER_SCRIPT_CUT_CACHE`, else ~/.cache/caster-script-cuts), keyed by this module's source,
    the file's name and bytes and the keep list: a cut is a function of them alone, and a cached
    one passed its checks."""
    h = hashlib.sha256()
    for part in (open(__file__, 'rb').read(), name.encode(), src, json.dumps(keep).encode()):
        h.update(hashlib.sha256(part).digest())
    key = h.hexdigest()
    if key in _CUTS:
        return _CUTS[key]
    path = os.path.join(cut_cache_dir(), key + '.cas')
    if os.path.exists(path):
        out = open(path, 'rb').read()
    else:
        out = cut(name, src, keep)
        os.makedirs(cut_cache_dir(), exist_ok=True)
        tmp = f'{path}.{os.getpid()}.tmp'
        with open(tmp, 'wb') as f:
            f.write(out)
        os.replace(tmp, path)
    _CUTS[key] = out
    return out


def script_set(spec):
    """The spec's "scripts" as {file name: replacement bytes}, checked (the module docstring)."""
    out = {}
    for name, how in sorted((spec.get('scripts') or {}).items()):
        if not name.upper().endswith('.CAS'):
            raise SystemExit(f'scripts: {name!r} is not a .CAS file')
        try:
            src = shipped(name)
        except OSError:
            raise SystemExit(f'scripts: Warlord ships no {name!r}')
        if how == 'empty':
            out[name] = b''
        elif isinstance(how, dict) and set(how) == {'keep'}:
            out[name] = cut_cached(name, src, how['keep'])
        else:
            raise SystemExit(f'scripts: {name}: "empty" or {{"keep": [...]}}, not {how!r}')
    return out


# Variables ---------------------------------------------------------------------------------------

def _hash(name):
    return sum((i + 3) * c for i, c in enumerate(name))


def find_var(m, name, level):
    """`@Scripts@FindVar(name, level)`: the record index, 0 for none."""
    s = name.upper().encode('latin-1')
    h = _hash(s)
    count = m.i32(VAR_COUNT)
    for lv in range(level, -1, -1):
        i = m.i32(VAR_ROOTS + 4 * lv)
        while 0 < i <= count:
            rec = VAR_RECORDS + i * VAR_STRIDE
            rh = struct.unpack('<q', m.read(rec + 0x28, 8))[0]
            if rh < h:
                i = m.i32(VAR_LINKS + 8 * i + 4)
            elif rh > h:
                i = m.i32(VAR_LINKS + 8 * i)
            elif m.read(rec + 4, 1 + len(s)) == bytes([len(s)]) + s:
                return i
            else:
                i = m.i32(VAR_LINKS + 8 * i)
    return 0


def num_var(m, name, level):
    """A numeric variable's (numerator, denominator), or None where there is none."""
    i = find_var(m, name, level)
    if not i:
        return None
    rec = VAR_RECORDS + i * VAR_STRIDE
    if m.read(rec + 0x30, 1)[0] != 0:
        raise SystemExit(f'script variable {name} is not numeric')
    p = m.u32(rec + 0x34)
    return m.i32(p), m.i32(p + 4)


def set_num_var(m, name, level, value):
    """Write an existing numeric variable as `value`/1, as `SetNumVal` ($00589578) would."""
    i = find_var(m, name, level)
    if not i:
        raise SystemExit(f'no script variable {name} at level {level} or below')
    p = m.u32(VAR_RECORDS + i * VAR_STRIDE + 0x34)
    m.w32(p, value & 0xFFFFFFFF)
    m.w32(p + 4, 1)


def int_var(m, name, level):
    v = num_var(m, name, level)
    if v is None or v[1] == 0 or v[0] % v[1]:
        raise SystemExit(f'script variable {name} is {v}, not an integer')
    return v[0] // v[1]
