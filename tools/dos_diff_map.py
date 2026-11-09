"""Measuring instrument: the MoM 1.31 -> CP 1.60 or CoM 1 byte-difference map, read by the diff-pass agents and the main agent choosing between a diff pass and Method B.

It reports, without asserting anything, where the build's `WIZARDS.EXE` and `SPELLDAT.LBX` differ
from MoM 1.31's, and which reconstructed routine, overlay export and data table each difference
falls in. `Reference docs/DOS reconstructed/F789.cp160-diff-map.md` records a CP 1.60 run and
`F816.com1-diff-map.md` a CoM 1 run.

Inputs it reads:
* the builds' files (paths and md5s from `Reference docs/MoM binary analysis.md`,
  *The binaries*; the run halts on a hash mismatch);
* the reconstructions `Reference docs/DOS reconstructed/*.c`: each function's `131:` address
  annotations (and, for CP 1.60, its `160:` ones), split into spans at gaps over SPAN_GAP and
  widened by SPAN_TAIL past the last annotated statement (an annotation names a statement's first
  instruction);
* the DOS engine's sources, `native/**/*.c` and `*.h` outside `native/caster/`: their function
  names, and every five-digit hex literal they cite;
* the evidence files' five-digit hex literals, to name those citing a differing cluster;
* the VROOMM overlay map (`tools/resolve_dos_overlays.py`): each overlay body and its exported
  entries in both builds;
* the addresses `CLAUDE.md`'s *Rulings* cite, and the `SPELL_*` records
  `Calculator/dos_records.js` states;
* for CoM 1, the write sites `tools/port_site_audit.js --list` collects from `native/`, and the
  reconstructions' `com1:` annotations, which it compares with its own map.

A cluster is a run of differing bytes; runs separated by at most --merge identical bytes are
joined (default 0: a cluster is a maximal run of consecutive differing bytes).

CP 1.60 is compared at the same address. CoM 1 is also aligned: each 1.31 code region (the
resident code and each overlay body) is matched against the same CoM 1 region. Near call and jump
displacements (`E8`/`E9`) are masked; a block is a maximal run of equal masked bytes grown from a
K-byte sequence unique in both regions, at least MINLEN bytes long; the gap between two blocks is
then aligned with difflib, keeping matches of at least MINFILL bytes. A 1.31 byte in no match is
uncovered. A masked call whose 1.31 target maps to a byte other than its CoM 1 target is
retargeted. Routines whose coverage stays under half are also searched for in every CoM 1 code
region. CP 1.60 is aligned against CoM 1 the same way, at 1.31's addresses.

A routine's class: identical (its spans' bytes equal at 1.31's address); identical, moved or
identical (calls relinked) (every byte matched, no retargeted call or inserted CoM 1 byte);
patched (at least 80% of its span bytes matched); heavily patched (50-80%); rewritten / not
locatable (under 50%). "In place" or "moved" names the delta that covers most matched bytes.

Usage:
    python tools/dos_diff_map.py cp160 [--merge N] [--clusters]
    python tools/dos_diff_map.py com1 [--merge N] [--clusters] [--sites]
"""
import argparse
import difflib
import hashlib
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from resolve_dos_overlays import Overlays  # noqa: E402
from capstone import CS_ARCH_X86, CS_MODE_16, Cs  # noqa: E402

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RECON = os.path.join(REPO, 'Reference docs', 'DOS reconstructed')
NATIVE = os.path.join(REPO, 'native')
ANALYSIS = os.path.join(REPO, 'Reference docs', 'MoM binary analysis.md')

SPAN_GAP = 0x180
ROW_LIST_MAX = 40
SPAN_TAIL = 0x18
NEAR = 0x10

# CoM 1 alignment parameters (see the module docstring).
K = 12
MINLEN = 16
MINFILL = 4
FILL_MAX = 0x1000
GLOBAL_K = 16

# Each build's row names in *The binaries*, its keys, and the annotation token and `#if BUILD`
# arm of its reconstructed code.
BUILDS = {
    'cp160': {'exe': ('MoM CP 1.60', 'exe160'), 'lbx': ('MoM CP 1.60 spell table', 'lbx160'),
              'token': '160', 'arm': 'CP160', 'site': 'mom160', 'label': 'CP 1.60'},
    'com1': {'exe': ('CoM 1', 'execom1'), 'lbx': ('CoM 1 spell table', 'lbxcom1'),
             'token': 'com1', 'arm': 'COM1', 'site': 'com1', 'label': 'CoM 1'},
}

# DGROUP: DS:0 is file 0x294A0 (tools/generate_dos_unit_types.py; MoM binary analysis.md,
# *Known anchors*).
DS_FILE = 0x294A0

# The executable's data tables the port states (F398.records.evidence.md; unitcalc.c's
# TBL_Experience; combat.c's DS_1D9C_BASE; MoM binary analysis.md, *Known anchors*).
DATA_TABLES = [
    ('unit_types (198 rows, stride 0x24)', DS_FILE + 0x019C, 198, 0x24),
    ('TBL_Experience (9 words)', DS_FILE + 0x1D74, 9, 2),
    ('race table DS:0x1D86 (14 rows, stride 0x18)', DS_FILE + 0x1D86, 14, 0x18),
    ('name->mask tables 0x2CFA8..0x2D3BE (unit statistics window)', 0x2CFA8, 1, 0x2D3BE - 0x2CFA8),
]
UNIT_TYPE_FIELDS = [  # F398.records.evidence.md, *unit_types* (unnamed offsets as +0xNN)
    (0x00, 'name'), (0x02, 'Melee'), (0x03, 'Ranged'), (0x04, 'ranged_type'), (0x05, 'ammo'),
    (0x06, 'To_Hit'), (0x07, 'Defense'), (0x08, 'Resist'), (0x09, 'Move_Halves'),
    (0x0A, '+0x0A'), (0x0C, '+0x0C'), (0x0D, 'race'), (0x0E, '+0x0E'), (0x0F, '+0x0F'),
    (0x10, '+0x10'), (0x12, 'Hits'), (0x13, 'Sight'), (0x14, 'Transport'), (0x15, 'Figures'),
    (0x16, '+0x16'), (0x17, 'Spec_Att_Attrib'), (0x18, 'Move_Flags'), (0x19, '+0x19'),
    (0x1A, 'Attribs_1'), (0x1C, 'Attribs_2'), (0x1D, '+0x1D'), (0x1E, 'Abilities'),
    (0x20, 'attack_attributes'), (0x22, '+0x22'), (0x23, '+0x23'),
]

SPELL_FIELDS = [  # spelldat.c, struct s_SPELL_DATA
    (0x00, 'name'), (0x13, 'AI_Group'), (0x14, 'AI_Value'), (0x15, 'type'),
    (0x16, 'spell_book_category'), (0x17, 'magic_realm'), (0x18, 'Eligibility'), (0x19, 'pad'),
    (0x1A, 'casting_cost'), (0x1C, 'research_cost'), (0x1E, 'Sound'), (0x1F, 'pad'),
    (0x20, 'effect word +0x20'), (0x22, 'effect word +0x22'),
]
SPELL_BASE, SPELL_STRIDE, SPELL_COUNT = 0x0224, 0x24, 215  # D22.evidence.md


def field_of(fields, off):
    name = fields[0][1]
    for o, n in fields:
        if o <= off:
            name = n
    return name


def binaries(build):
    """{key: path} and {key: md5} from MoM binary analysis.md, *The binaries*."""
    want = {'MoM 1.31': 'exe131', 'MoM 1.31 spell table': 'lbx131'}
    want.update(dict([BUILDS[build]['exe'], BUILDS[build]['lbx']]))
    paths, md5s = {}, {}
    for line in open(ANALYSIS, encoding='utf-8'):
        m = re.match(r'\| (.+?) \| `(.+?)` \| `([0-9a-f]{32})` \|', line)
        if m and m.group(1) in want:
            paths[want[m.group(1)]] = m.group(2)
            md5s[want[m.group(1)]] = m.group(3)
    if len(paths) != 4:
        sys.exit('binary table not found in MoM binary analysis.md')
    return paths, md5s


def clusters(a, b, merge):
    out, i, n = [], 0, min(len(a), len(b))
    while i < n:
        if a[i] == b[i]:
            i += 1
            continue
        j = i
        while j < n and a[j] != b[j]:
            j += 1
        if out and i - out[-1][1] <= merge:
            out[-1][1] = j
        else:
            out.append([i, j])
        i = j
    return [(s, e, sum(a[k] != b[k] for k in range(s, e))) for s, e in out]


def runs(flags, lo, merge):
    """[(start, end, count)] of the True entries of `flags` (index 0 at file offset `lo`), runs
    separated by at most `merge` False entries joined."""
    out, i, n = [], 0, len(flags)
    while i < n:
        if not flags[i]:
            i += 1
            continue
        j = i
        while j < n and flags[j]:
            j += 1
        if out and lo + i - out[-1][1] <= merge:
            out[-1][1] = lo + j
        else:
            out.append([lo + i, lo + j])
        i = j
    return [(s, e, sum(flags[k - lo] for k in range(s, e))) for s, e in out]


# --- reconstruction functions and their annotated spans ---

ADDR = r'0x[0-9A-Fa-f]{4,6}'
DEF = re.compile(r'^[A-Za-z_][\w \t\*]*?\b([A-Za-z_]\w*)\s*\(')


def annot_re(tokens):
    return re.compile(r'\b(?:%s):\s*((?:%s(?:\s*\.\.\s*%s)?)(?:\s*,\s*%s(?:\s*\.\.\s*%s)?)*)'
                      % ('|'.join(tokens), ADDR, ADDR, ADDR, ADDR))


def blank_comments(text):
    out, i, n, mode = [], 0, len(text), None
    while i < n:
        c = text[i]
        if mode is None:
            if text.startswith('/*', i):
                mode = '*/'; out.append('  '); i += 2; continue
            if text.startswith('//', i):
                mode = '\n'; out.append('  '); i += 2; continue
            if c in '"\'':
                q = c; out.append(c); i += 1
                while i < n and text[i] != q:
                    out.append(' ' if text[i] != '\n' else '\n')
                    if text[i] == '\\':
                        out.append(' '); i += 1
                    i += 1
                out.append(q); i += 1; continue
            out.append(c); i += 1
        else:
            if text.startswith(mode, i):
                out.append(' ' * len(mode) if mode != '\n' else '\n'); i += len(mode); mode = None
            else:
                out.append('\n' if c == '\n' else ' '); i += 1
    return ''.join(out)


def active_lines(lines, build):
    """Blank the lines a `#if BUILD ...` arm excludes for `build`; other conditions keep their
    first arm."""
    out, stack = [], []  # stack of [this arm active, some arm taken, parent active]

    def ev(expr):
        e = re.sub(r'/\*.*?\*/|//.*', '', expr)
        if 'BUILD' not in e:
            return None
        e = re.sub(r'\b(MOM131|CP160|COM1)\b', lambda m: repr(m.group(1)), e)
        e = re.sub(r'\bBUILD\b', repr(build), e)
        e = e.replace('||', ' or ').replace('&&', ' and ').replace('!=', ' != ')
        e = re.sub(r'!(?!=)', ' not ', e)
        return bool(eval(e))

    for line in lines:
        t = line.strip()
        active = all(fr[0] for fr in stack)
        m = re.match(r'#\s*(if|ifdef|ifndef|elif|else|endif)\b(.*)', t)
        if m:
            kw, rest = m.groups()
            if kw in ('if', 'ifdef', 'ifndef'):
                v = ev(rest) if kw == 'if' else None
                v = True if v is None else v
                stack.append([v, v])
            elif kw == 'elif' and stack:
                v = ev(rest)
                v = False if v is None else v
                fr = stack[-1]
                fr[0] = v and not fr[1]
                fr[1] = fr[1] or v
            elif kw == 'else' and stack:
                fr = stack[-1]
                fr[0] = not fr[1]
                fr[1] = True
            elif kw == 'endif' and stack:
                stack.pop()
            out.append('')
            continue
        out.append(line if active else '')
    return out


def recon_functions(build):
    """[(name, file, line, [addresses], 131: count, build count)] for every function body in the
    reconstructions, as either the MOM131 or the build's arms delimit it. CP 1.60's spans take its
    `160:` addresses too; CoM 1's take `131:` addresses only, since they locate 1.31 bytes."""
    cfg = BUILDS[build]
    tok = cfg['token']
    annot = annot_re(['131', '160'] if build == 'cp160' else ['131'])
    funcs = []
    for fn in sorted(os.listdir(RECON)):
        if not fn.endswith('.c'):
            continue
        raw = open(os.path.join(RECON, fn), encoding='utf-8').read()
        lines_raw = raw.split('\n')
        blank_all = blank_comments(raw).split('\n')
        seen = set()
        for arm in ('MOM131', cfg['arm']):
            lines = active_lines(blank_all, arm)
            depth, cur, start_line, pending = 0, None, 0, None
            for k, line in enumerate(lines):
                if depth == 0 and cur is None:
                    m = DEF.match(line)
                    if m and not line.lstrip().startswith(('typedef', 'struct', 'return', 'enum',
                                                           'union')) \
                            and '=' not in line.split('(')[0]:
                        pending = (m.group(1), k)
                    elif line.strip().endswith(';'):
                        pending = None
                opens, closes = line.count('{'), line.count('}')
                if depth == 0 and opens and pending and cur is None:
                    cur, start_line = pending
                    pending = None
                depth = max(0, depth + opens - closes)
                if cur is not None and depth == 0 and (opens or closes):
                    if (cur, start_line) not in seen:
                        seen.add((cur, start_line))
                        body = '\n'.join(lines_raw[start_line:k + 1])
                        addrs = []
                        for m in annot.finditer(body):
                            addrs.extend(int(x, 16) for x in re.findall(ADDR, m.group(1)))
                        n131 = len(re.findall(r'\b131:', body))
                        nb = len(re.findall(r'\b%s:' % tok, body))
                        funcs.append((cur, fn, start_line + 1, addrs, n131, nb))
                    cur = None
    return funcs


def recorded_pairs():
    """[(file, line, 131 address, CoM 1 address)] from annotation lines naming an explicit 1.31
    address and a CoM 1 address or `=`."""
    out = []
    for fn in sorted(os.listdir(RECON)):
        if not fn.endswith('.c'):
            continue
        for k, line in enumerate(open(os.path.join(RECON, fn), encoding='utf-8')):
            m1 = re.search(r'\b131:\s*(0x[0-9A-Fa-f]{4,6})', line)
            if not m1:
                continue
            mc = re.search(r'\bcom1:\s*(0x[0-9A-Fa-f]{4,6}|=)', line[m1.end():])
            if not mc:
                continue
            x = int(m1.group(1), 16)
            y = x if mc.group(1) == '=' else int(mc.group(1), 16)
            out.append((fn, k + 1, x, y))
    return out


def spans(addrs):
    out = []
    for a in sorted(set(addrs)):
        if out and a - out[-1][1] <= SPAN_GAP:
            out[-1][1] = a
        else:
            out.append([a, a])
    return [(lo, hi + SPAN_TAIL) for lo, hi in out]


def native_sources():
    """The DOS engine's sources: every `.c` and `.h` under `native/` outside `native/caster/`, as
    paths relative to `native/`, sorted."""
    out = []
    for directory, subdirs, files in os.walk(NATIVE):
        rel = os.path.relpath(directory, NATIVE)
        if rel == 'caster':
            subdirs[:] = []
            continue
        out += [os.path.normpath(os.path.join(rel, fn)).replace(os.sep, '/')
                for fn in files if fn.endswith(('.c', '.h'))]
    return sorted(out)


def native_names_and_addrs():
    names, addrs = set(), set()
    fdef = re.compile(r'^(?:static\s+)?(?:inline\s+)?[A-Za-z_][\w \t\*]*?\b([A-Za-z_]\w*)\s*\([^;]*\)\s*\{')
    text_all = ''
    for fn in native_sources():
        t = open(os.path.join(NATIVE, fn), encoding='utf-8').read()
        text_all += t
        for line in t.split('\n'):
            m = fdef.match(line)
            if m:
                names.add(m.group(1))
        addrs.update(cited_in(t))
    return names, addrs, text_all


def port_sites():
    """[(routine, 1.31 address, native file:line)] from `port_site_audit.js --list`."""
    out = subprocess.run(['node', os.path.join(REPO, 'tools', 'port_site_audit.js'), '--list'],
                         capture_output=True, text=True, check=True, cwd=REPO).stdout
    sites = []
    for line in out.split('\n'):
        m = re.match(r'([A-Za-z_]\w*)@mom131:(0x[0-9A-F]+)\s+(\S+)', line)
        if m:
            sites.append((m.group(1), int(m.group(2), 16), m.group(3)))
    if not sites:
        sys.exit('port_site_audit.js --list named no mom131 site')
    return sites


def cited_in(text):
    """The set of five-digit hex literals `text` cites."""
    return {int(x, 16) for x in re.findall(r'\b0x([0-9A-Fa-f]{5})\b', text)}


def cited_addresses(directory, suffixes):
    """{file name: set of five-digit hex literals it cites}"""
    out = {}
    for fn in sorted(os.listdir(directory)):
        if fn.endswith(suffixes):
            out[fn] = cited_in(open(os.path.join(directory, fn), encoding='utf-8').read())
    return out


def overlay_exports(o1, o2):
    """{seg: (base, end, sorted entry offsets from both builds, sizes, moved slots)}"""
    out = {}
    for k in range(o1.segnum):
        if not o1.is_overlaid(k):
            continue
        b1, s1 = o1.body(k)
        b2, s2 = o2.body(k)
        e1 = {b1 + off for _, off in o1.thunks(k)}
        e2 = {b2 + off for _, off in o2.thunks(k)}
        t1, t2 = o1.thunks(k), o2.thunks(k)
        slots = [(n, b1 + x[1], b2 + y[1]) for n, (x, y) in enumerate(zip(t1, t2)) if x[1] != y[1]]
        slots += [(n, None, b2 + y[1]) for n, y in enumerate(t2) if n >= len(t1)]
        slots += [(n, b1 + x[1], None) for n, x in enumerate(t1) if n >= len(t2)]
        out[k] = (b1, max(b1 + s1, b2 + s2), sorted(e1 | e2), (s1, s2), slots)
    return out


def locate(addr, ovl, o1):
    for k, (base, end, ents, *_rest) in ovl.items():
        if base <= addr < end:
            prior = [e for e in ents if e <= addr]
            return f'ovl {k} entry 0x{prior[-1]:05X}' if prior else f'ovl {k} (before first entry)'
    if addr < o1.hdr:
        return 'MZ header'
    if addr < DS_FILE:
        return 'resident code'
    if addr < o1.load_end:
        return f'DGROUP DS:0x{addr - DS_FILE:04X}'
    return 'overlay area (no body)'


# --- CoM 1: alignment of each code region ---

CS = Cs(CS_ARCH_X86, CS_MODE_16)


def masked(d, lo, hi):
    """(region bytes with E8/E9 displacements zeroed, {file offset of call/jump: file target},
    instruction start flags), decoding linearly from `lo`."""
    m, rel, start = bytearray(d[lo:hi]), {}, bytearray(hi - lo + 1)
    start[hi - lo] = 1
    i = lo
    while i < hi:
        last = None
        for addr, size, _mn, _op in CS.disasm_lite(d[i:hi], i):
            start[addr - lo] = 1
            if size == 3 and d[addr] in (0xE8, 0xE9):
                m[addr - lo + 1] = m[addr - lo + 2] = 0
                rel[addr] = addr + 3 + int.from_bytes(d[addr + 1:addr + 3], 'little', signed=True)
            last = addr + size
        if last is None:  # capstone stops at an undecodable byte
            start[i - lo] = 1
            i += 1
        else:
            i = last
    return bytes(m), rel, start


class Region:
    """A 1.31 code region [lo1, hi1) aligned against CoM 1's [lo2, hi2).

    Blocks and fills begin and end on instruction boundaries of both decodes. A call or jump
    whose 1.31 target maps to a byte other than its CoM 1 target is left unmatched and listed in
    `retarget`."""

    def __init__(self, name, a, b, lo1, hi1, lo2, hi2):
        self.name, self.lo1, self.hi1, self.lo2, self.hi2 = name, lo1, hi1, lo2, hi2
        A, self.rel1, self.st1 = masked(a, lo1, hi1)
        Bm, self.rel2, self.st2 = masked(b, lo2, hi2)
        self.A, self.B = A, Bm
        self.cov = [None] * len(A)      # CoM 1 offset minus 1.31 offset (within the region)
        self.anchored = [False] * len(A)
        self.bcov = [False] * len(Bm)
        self.retarget = []              # (1.31 call, 1.31 target, CoM 1 call, CoM 1 target)
        grams_a, grams_b = {}, {}
        for s, g in ((A, grams_a), (Bm, grams_b)):
            for i in range(len(s) - K + 1):
                w = s[i:i + K]
                g[w] = -1 if w in g else i
        anchors = sorted((i, grams_b[w]) for w, i in grams_a.items()
                         if i >= 0 and grams_b.get(w, -1) >= 0)
        blocks = []
        for i, j in anchors:
            if self.cov[i] is not None:
                continue
            s, t = i, j
            while s > 0 and t > 0 and A[s - 1] == Bm[t - 1] and self.cov[s - 1] is None:
                s -= 1; t -= 1
            e, f = i + K, j + K
            while e < len(A) and f < len(Bm) and A[e] == Bm[f] and self.cov[e] is None:
                e += 1; f += 1
            piece = self._trim(s, e, t - s)
            if piece and piece[1] - piece[0] >= MINLEN:
                self._mark(piece[0], piece[1], t - s, True)
                blocks.append((piece[0], piece[0] + t - s, piece[1] - piece[0]))
        self._unmark_retargets(MINLEN)
        blocks = self._blocks()
        # the gaps between consecutive blocks, and before the first and after the last
        bounds = [(0, 0)] + [(s + n, t + n) for s, t, n in blocks]
        nxt = [(s, t) for s, t, _ in blocks] + [(len(A), len(Bm))]
        for (ga, gb), (ha, hb) in zip(bounds, nxt):
            if ha <= ga or hb <= gb or ha - ga > FILL_MAX or hb - gb > FILL_MAX:
                continue
            if any(self.bcov[gb:hb]):
                continue
            ia, ib = self._insns(A, self.st1, ga, ha), self._insns(Bm, self.st2, gb, hb)
            sm = difflib.SequenceMatcher(None, [w for _, w in ia], [w for _, w in ib],
                                         autojunk=False)
            for x, y, n in sm.get_matching_blocks():
                if n and ia[x + n - 1][0] + len(ia[x + n - 1][1]) - ia[x][0] >= MINFILL:
                    s0 = ia[x][0]
                    self._mark(s0, ia[x + n - 1][0] + len(ia[x + n - 1][1]), ib[y][0] - s0, False)
        self._unmark_retargets(MINFILL)
        self.blocks = self._blocks()

    @staticmethod
    def _insns(s, st, lo, hi):
        out, k = [], lo
        while k < hi:
            e = k + 1
            while e < hi and not st[e]:
                e += 1
            out.append((k, s[k:e]))
            k = e
        return out

    def _trim(self, s, e, d):
        while s < e and not (self.st1[s] and self.st2[s + d]):
            s += 1
        while e > s and not (self.st1[e] and self.st2[e + d]):
            e -= 1
        return (s, e) if s < e else None

    def _mark(self, s, e, d, anchored):
        for k in range(s, e):
            if self.cov[k] is None:
                self.cov[k] = d
                self.anchored[k] = anchored
                self.bcov[k + d] = True

    def _blocks(self):
        """[(1.31 start, CoM 1 start, length)] of the runs of constant delta, within the region."""
        out, k, n = [], 0, len(self.cov)
        while k < n:
            d = self.cov[k]
            if d is None:
                k += 1
                continue
            e = k
            while e < n and self.cov[e] == d:
                e += 1
            out.append((k, k + d, e - k))
            k = e
        return out

    def _unmark_retargets(self, minlen):
        """Unmatch each matched call or jump whose targets do not correspond, then every run of
        constant delta left shorter than `minlen`."""
        bad = []
        for x, t1 in self.rel1.items():
            y = self.map(x)
            if y is None or not self.lo1 <= t1 < self.hi1:
                continue
            t2, mt = self.rel2.get(y), self.map(t1)
            if t2 is not None and mt is not None and mt != t2:
                bad.append((x, t1, y, t2))
        for x, t1, y, t2 in bad:
            for k in range(x - self.lo1, x - self.lo1 + 3):
                if self.cov[k] is not None:
                    self.bcov[k + self.cov[k]] = False
                    self.cov[k] = None
                    self.anchored[k] = False
        self.retarget += bad
        for s, t, n in self._blocks():
            if n < minlen:
                for k in range(s, s + n):
                    self.bcov[k + self.cov[k]] = False
                    self.cov[k] = None
                    self.anchored[k] = False

    def map(self, x):
        """CoM 1 file offset of 1.31 byte x, or None."""
        if not self.lo1 <= x < self.hi1 or self.cov[x - self.lo1] is None:
            return None
        return x + self.cov[x - self.lo1] + (self.lo2 - self.lo1)


def code_regions(o1, o2, a, b):
    regs = [Region('resident code', a, b, o1.hdr, DS_FILE, o2.hdr, DS_FILE)]
    for k in range(o1.segnum):
        if o1.is_overlaid(k):
            b1, s1 = o1.body(k)
            b2, s2 = o2.body(k)
            regs.append(Region(f'ovl {k}', a, b, b1, b1 + s1, b2, b2 + s2))
    return regs


def region_of(regs, x):
    for r in regs:
        if r.lo1 <= x < r.hi1:
            return r
    return None


def map_addr(regs, x):
    r = region_of(regs, x)
    return r.map(x) if r else None


def span_stats(regs, sp):
    """Coverage of the 1.31 spans `sp`: dict of counts, uncovered flags and mapped ranges."""
    st = {'bytes': 0, 'anchored': 0, 'covered': 0, 'uncovered': [], 'deltas': {}, 'retarget': [],
          'inserted': 0, 'images': [], 'outside': 0}
    for lo, hi in sp:
        r = region_of(regs, lo)
        if r is None:
            st['outside'] += hi - lo
            continue
        if hi > r.hi1:
            st['outside'] += hi - r.hi1
            hi = r.hi1
        st['bytes'] += hi - lo
        flags = []
        for x in range(lo, hi):
            d = r.cov[x - r.lo1]
            flags.append(d is None)
            if d is not None:
                st['covered'] += 1
                st['anchored'] += r.anchored[x - r.lo1]
                dd = d + r.lo2 - r.lo1
                st['deltas'][dd] = st['deltas'].get(dd, 0) + 1
        st['uncovered'].append((lo, flags))
        mapped = [r.map(x) for x in range(lo, hi) if r.map(x) is not None]
        if mapped:
            m0, m1 = min(mapped), max(mapped) + 1
            st['images'].append((lo, r.map(lo), m0, m1))
            st['inserted'] += sum(1 for y in range(m0, m1) if not r.bcov[y - r.lo2])
        st['retarget'] += [rt for rt in r.retarget if lo <= rt[0] < hi]
    return st


class GlobalIndex:
    """Unique GLOBAL_K-byte masked sequences over every CoM 1 code region."""

    def __init__(self, regs):
        self.idx = {}
        for r in regs:
            s = r.B
            for i in range(len(s) - GLOBAL_K + 1):
                w = s[i:i + GLOBAL_K]
                self.idx[w] = -1 if w in self.idx else r.lo2 + i

    def find(self, regs, sp):
        """{delta: set of 1.31 bytes} covered by the spans' sequences unique anywhere in CoM 1."""
        votes = {}
        for lo, hi in sp:
            r = region_of(regs, lo)
            if r is None:
                continue
            for x in range(lo, min(hi, r.hi1) - GLOBAL_K + 1):
                y = self.idx.get(r.A[x - r.lo1:x - r.lo1 + GLOBAL_K], -1)
                if y >= 0:
                    votes.setdefault(y - x, set()).update(range(x, x + GLOBAL_K))
        return votes


# --- reports ---

def report_header(build, args):
    cfg = BUILDS[build]
    paths, md5s = binaries(build)
    data = {}
    for key, p in paths.items():
        d = open(p, 'rb').read()
        h = hashlib.md5(d).hexdigest()
        if h != md5s[key]:
            sys.exit(f'{key}: md5 {h} != {md5s[key]} ({p})')
        data[key] = d
        print(f'{key}: {h} {len(d)}')
    exe2 = cfg['exe'][1]
    a, b = data['exe131'], data[exe2]
    if build == 'cp160' and len(a) != len(b):
        sys.exit('WIZARDS.EXE sizes differ')
    cl = clusters(a, b, args.merge)
    print(f'\nWIZARDS.EXE: {sum(c[2] for c in cl)} differing bytes in {len(cl)} clusters (merge {args.merge})'
          + ('' if len(a) == len(b) else f'; compared over the first {min(len(a), len(b))} bytes, '
             f'sizes {len(a)} and {len(b)}'))

    o1, o2 = Overlays(paths['exe131']), Overlays(paths[exe2])
    ovl = overlay_exports(o1, o2)
    print('\n## Overlay map differences')
    print('Exported far entries (thunk slots) whose target differs: there the 1.31 address is '
          f'not the {cfg["label"]} one')
    moved = {}
    fmt = lambda x: '-' if x is None else f'0x{x:05X}'
    for k, (base, end, ents, (s1, s2), slots) in sorted(ovl.items()):
        if slots or s1 != s2:
            print(f'ovl {k} body 0x{base:05X} size 0x{s1:X}' + (f' -> 0x{s2:X}' if s1 != s2 else '')
                  + ': ' + ', '.join(f'slot {n} {fmt(x)}->{fmt(y)}' for n, x, y in slots))
            for n, x, y in slots:
                if x is not None:
                    moved[x] = y
    if build == 'com1':
        tdiff = [k for k in range(o1.segnum) if o1.table[k] != o2.table[k]]
        print(f'segment table entries that differ: {tdiff or "none"}; FBOV 0x{o1.fbov:05X} / '
              f'0x{o2.fbov:05X}, load module end 0x{o1.load_end:05X} / 0x{o2.load_end:05X}, '
              f'header 0x{o1.hdr:X} / 0x{o2.hdr:X}')
        bases = [k for k in ovl if o1.body(k)[0] != o2.body(k)[0]]
        print(f'overlay bodies whose base differs: {bases or "none"}')

    # by region
    regions = {}
    for s, e, n in cl:
        loc = locate(s, ovl, o1)
        key = 'DGROUP' if loc.startswith('DGROUP') else loc.split(' entry')[0]
        r = regions.setdefault(key, [0, 0])
        r[0] += 1
        r[1] += n
    print('\n## Clusters by region' + (' (same address)' if build == 'com1' else ''))
    for k, (c, n) in sorted(regions.items(), key=lambda kv: -kv[1][1]):
        print(f'{k}: {c} clusters, {n} bytes')
    return data, a, b, cl, ovl, o1, o2, moved, fmt


def report_data(args, a, b, cl, o1):
    print('\n## Data tables the port states')
    for title, base, rows_n, stride in DATA_TABLES:
        end = base + rows_n * stride
        hit = [c for c in cl if c[0] < end and c[1] > base]
        if not hit:
            print(f'{title} [0x{base:05X},0x{end:05X}): identical')
            continue
        print(f'{title} [0x{base:05X},0x{end:05X}): {sum(c[2] for c in hit)} bytes in {len(hit)} clusters')
        if stride == 0x24 and 'unit_types' in title:
            per_field = {}
            for r in range(rows_n):
                rb = base + r * stride
                for o in range(stride):
                    if a[rb + o] != b[rb + o]:
                        per_field.setdefault(field_of(UNIT_TYPE_FIELDS, o), []).append(
                            f'{r}:+0x{o:02X} {a[rb + o]:02X}->{b[rb + o]:02X}')
            for f, ch in per_field.items():
                more = '; '.join(ch) if len(ch) <= ROW_LIST_MAX or args.clusters else \
                    'rows ' + ' '.join(c.split(':')[0] for c in ch)
                print(f'  {f}: {len(ch)} rows | {more}')
        else:
            for s, e, n in hit:
                print(f'  0x{s:05X}..0x{e:05X} ({n})')

    dg = [c for c in cl if DS_FILE <= c[0] < o1.load_end]
    print(f'\n## DGROUP clusters: {len(dg)}, {sum(c[2] for c in dg)} bytes')
    ds_cited = set()
    for fn in os.listdir(RECON):
        if fn.endswith(('.c', '.h', '.md')):
            t = open(os.path.join(RECON, fn), encoding='utf-8').read()
            ds_cited.update(int(x, 16) for x in re.findall(r'DS:?\s*0x([0-9A-Fa-f]{3,4})\b', t))
            ds_cited.update(int(x, 16) for x in re.findall(r'\[0x([0-9A-Fa-f]{3,4})\]', t))
    for s, e, n in dg:
        lo, hi = s - DS_FILE, e - DS_FILE
        cited = sorted(x for x in ds_cited if lo - 2 < x < hi)
        txt = bytes(b[s:e])
        printable = all(32 <= ch < 127 or ch == 0 for ch in txt)
        if cited or args.clusters:
            print(f'DS:0x{lo:04X}..0x{hi:04X} ({n}) {"text" if printable else ""} cited: '
                  f'{", ".join(hex(x) for x in cited) or "-"}')
    return dg


def report_spelldat(build, data):
    cfg = BUILDS[build]
    la, lb = data['lbx131'], data[cfg['lbx'][1]]
    lcl = clusters(la, lb, 0)
    print(f'\n## SPELLDAT.LBX: {sum(c[2] for c in lcl)} differing bytes in {len(lcl)} clusters')
    hdr = [c for c in lcl if c[0] < SPELL_BASE]
    if hdr:
        print('header clusters:', hdr)
    stated = {}
    rec_js = open(os.path.join(REPO, 'Calculator', 'dos_records.js'), encoding='utf-8').read()
    for m in re.finditer(r'const SPELL_([A-Z0-9_]+) = 0x([0-9A-F]+);', rec_js):
        stated.setdefault(int(m.group(2), 16), []).append(m.group(1))
    if build == 'com1':
        per_field = {}
    for r in range(SPELL_COUNT):
        rb = SPELL_BASE + r * SPELL_STRIDE
        diffs = [o for o in range(SPELL_STRIDE) if la[rb + o] != lb[rb + o]]
        if not diffs:
            continue
        name = la[rb:rb + 0x13].split(b'\0')[0].decode('latin-1')
        name2 = lb[rb:rb + 0x13].split(b'\0')[0].decode('latin-1')
        fs = []
        for o in diffs:
            f = field_of(SPELL_FIELDS, o)
            if f not in fs:
                fs.append(f)
        if build == 'com1':
            for f in fs:
                per_field[f] = per_field.get(f, 0) + 1
        st = 'port-stated' if r in stated else ''
        nm = name if name == name2 else f'{name} -> {name2}'
        print(f'{r} | {nm} | {st} | {", ".join(fs)} | ' + ' '.join(
            f'+0x{o:02X}:{la[rb + o]:02X}->{lb[rb + o]:02X}' for o in diffs))
    if build == 'com1':
        print('records differing per field: ' + ', '.join(f'{f} {n}' for f, n in per_field.items()))


def main_cp160(args):
    data, a, b, cl, ovl, o1, o2, moved, fmt = report_header('cp160', args)

    funcs = recon_functions('cp160')
    nat_names, nat_addrs, nat_text = native_names_and_addrs()
    by_name = {}
    for name, fn, line, addrs, n131, n160 in funcs:
        e = by_name.setdefault(name, {'where': [], 'addrs': [], 'n131': 0, 'n160': 0})
        e['where'].append(f'{fn}:{line}')
        e['addrs'].extend(addrs)
        e['n131'] += n131
        e['n160'] += n160
    print(f'\n## Reconstructed routines ({len(by_name)}); P = native function of that name, '
          f'C = named or address-cited in native/, R = reconstruction only. Columns: tag | routine | '
          f'source | spans | span bytes | 131:/160: annotations | differing bytes | clusters')
    attributed = {}
    rows = []
    for name, e in by_name.items():
        if not e['addrs']:
            continue
        sp = spans(e['addrs'])
        hits = [c for c in cl if any(c[0] < hi and c[1] > lo for lo, hi in sp)]
        for c in hits:
            attributed.setdefault(c[0], set()).add(name)
        # each cluster clipped to the spans it meets, with its differing bytes inside them
        clipped = []
        for c in hits:
            for lo, hi in sp:
                x, y = max(c[0], lo), min(c[1], hi)
                if x < y:
                    clipped.append((x, y, sum(a[k] != b[k] for k in range(x, y))))
        hits = [c for c in clipped if c[2]]
        if name in nat_names:
            tag = 'P'
        elif re.search(r'\b%s\b' % re.escape(name), nat_text) or any(
                lo <= x < hi for x in nat_addrs for lo, hi in sp):
            tag = 'C'
        else:
            tag = 'R'
        span_bytes = sum(hi - lo for lo, hi in sp)
        mv = [x for x in moved if any(lo - 0x10 <= x < hi for lo, hi in sp)]
        if mv:
            tag += ' moved(' + ', '.join(f'0x{x:05X}->{fmt(moved[x])}' for x in mv) + ')'
        rows.append((min(lo for lo, _ in sp), name, tag, e['where'], sp, span_bytes, hits,
                     f"{e['n131']}/{e['n160']}"))
    evidence = cited_addresses(RECON, ('.evidence.md',))
    native_files = {}
    for fn in native_sources():
        t = open(os.path.join(NATIVE, fn), encoding='utf-8').read()
        native_files[fn] = (cited_in(t), t)
    for lo0, name, tag, where, sp, sb, hits, ann in sorted(rows):
        n = sum(c[2] for c in hits)
        if n:
            # files citing an address within NEAR bytes of a differing cluster
            inside = lambda xs: any(x0 - NEAR <= x < x1 + NEAR for x in xs for x0, x1, _ in hits)
            ev = [f.replace('.evidence.md', '') for f, xs in evidence.items() if inside(xs)]
            nf = [f for f, (xs, t) in native_files.items()
                  if re.search(r'\b%s\b' % re.escape(name), t) or inside(xs)]
            where = where + [f'evidence: {" ".join(ev) or "-"}', f'native: {" ".join(nf) or "-"}']
        sps = ', '.join(f'0x{lo:05X}..0x{hi:05X}' for lo, hi in sp[:6]) + (' ...' if len(sp) > 6 else '')
        cls = ' '.join(f'0x{s:05X}..0x{e:05X}:{k}' for s, e, k in hits)
        print(f'{tag} | {name} | {"; ".join(where)} | {sps} | {sb} | {ann} | {n} | {cls or "identical"}')

    print('\n## Clusters in code outside every reconstructed span but at an address native/ cites (+-0x40)')
    for s, e, n in cl:
        if s in attributed:
            continue
        loc = locate(s, ovl, o1)
        if loc.startswith(('DGROUP', 'MZ')):
            continue
        near = sorted(x for x in nat_addrs if s - 0x40 <= x < e + 0x40)
        if near:
            print(f'0x{s:05X}..0x{e:05X} ({n}) {loc}; native cites {", ".join(hex(x) for x in near)}')

    report_data(args, a, b, cl, o1)

    print('\n## Addresses CLAUDE.md *Rulings* cites')
    cs = Cs(CS_ARCH_X86, CS_MODE_16)
    ins = lambda i: f'{i.mnemonic} {i.op_str}'.strip() if i else '?'
    for x in rulings_addresses():
        i1 = next(cs.disasm(a[x:x + 16], x), None)
        i2 = next(cs.disasm(b[x:x + 16], x), None)
        n = i1.size if i1 else 1
        same = a[x:x + n] == b[x:x + n]
        near = min(0 if c[0] <= x < c[1] else (c[0] - x if c[0] > x else x - c[1] + 1) for c in cl)
        owners = sorted({f'{r[1]} ({sum(c[2] for c in r[6])})' for r in rows
                         if any(lo <= x < hi for lo, hi in r[4])})
        print(f'0x{x:05X} | {"identical" if same else "DIFFERS"} | nearest diff {near} B | '
              f'131 `{ins(i1)}` | 160 `{ins(i2)}` | {", ".join(owners) or "-"}')

    if args.clusters:
        print('\n## All clusters')
        for s, e, n in cl:
            names = ', '.join(sorted(attributed.get(s, ()))) or '-'
            print(f'0x{s:05X}..0x{e:05X} {n:5d} {locate(s, ovl, o1)} | {names}')

    report_spelldat('cp160', data)


def rulings_addresses():
    md = open(os.path.join(REPO, 'CLAUDE.md'), encoding='utf-8').read()
    rul = md[md.index('## Rulings'):md.index('## Deliberate deviations')]
    return sorted({int(x, 16) for x in re.findall(r'0x([0-9A-Fa-f]{4,5})\b', rul)})


def classify(st, same):
    """The routine's class from its span statistics, and whether its bytes are 1.31's at 1.31's
    address. In place: the delta covering most of its matched bytes is 0."""
    if same:
        return 'identical'
    if not st['bytes']:
        return 'not locatable'
    frac = st['covered'] / st['bytes']
    unc = sum(sum(f) for _, f in st['uncovered'])
    home = max(st['deltas'].items(), key=lambda kv: kv[1])[0] == 0 if st['deltas'] else False
    if frac < 0.5:
        return 'rewritten / not locatable'
    if unc == 0 and not st['retarget'] and st['inserted'] == 0:
        return 'identical (calls relinked)' if home else 'identical, moved'
    tier = 'patched' if frac >= 0.8 else 'heavily patched'
    return tier + (' in place' if home else ', moved')


def main_com1(args):
    data, a, b, cl, ovl, o1, o2, moved, fmt = report_header('com1', args)
    regs = code_regions(o1, o2, a, b)
    # CP 1.60 against CoM 1, at CP 1.60's addresses, which are 1.31's outside the overlays
    # CP 1.60 relinked
    p6, h6 = binaries('cp160')
    c = open(p6['exe160'], 'rb').read()
    if hashlib.md5(c).hexdigest() != h6['exe160']:
        sys.exit(f'exe160: md5 mismatch ({p6["exe160"]})')
    o6 = Overlays(p6['exe160'])
    regs6 = code_regions(o6, o2, c, b)
    relinked6 = {k for k, (_b, _e, _n, (s1, s2), sl) in overlay_exports(o1, o6).items()
                 if sl or s1 != s2}
    print(f'\nCP 1.60 (exe160 {h6["exe160"]}) is also aligned against CoM 1; CP 1.60 relinked '
          f'overlays {sorted(relinked6)}, where 1.31 spans do not locate CP 1.60 bytes')

    print('\n## Alignment by code region (1.31 bytes: anchored, covered, uncovered; CoM 1 bytes '
          'in no match)')
    for r, r6 in zip(regs, regs6):
        n = len(r.A)
        anch = sum(r.anchored)
        cov = sum(1 for d in r.cov if d is not None)
        dz = sum(1 for d in r.cov if d == 0 and r.lo2 == r.lo1)
        cov6 = sum(1 for d in r6.cov if d is not None)
        print(f'{r.name} 0x{r.lo1:05X} size 0x{n:X}/0x{len(r.B):X}: anchored {anch}, covered {cov} '
              f'({100 * cov / max(n, 1):.0f}%), of which at the same address {dz}; uncovered '
              f'{n - cov}; CoM 1 unmatched {len(r.B) - sum(r.bcov)}; blocks {len(r.blocks)}; '
              f'CP 1.60 covered {100 * cov6 / max(len(r6.A), 1):.0f}%, CoM 1 unmatched by CP 1.60 '
              f'{len(r6.B) - sum(r6.bcov)}')

    # the export slots: does the alignment carry each moved 1.31 entry to its CoM 1 slot target?
    print('\n## Export slots whose target moved, against the alignment')
    for x, y in sorted(moved.items()):
        m = map_addr(regs, x)
        verdict = 'agrees' if m == y else ('1.31 entry unmatched' if m is None else
                                           f'alignment says 0x{m:05X}')
        print(f'0x{x:05X} -> {fmt(y)}: {verdict}')

    pairs = recorded_pairs()
    agree = [p for p in pairs if map_addr(regs, p[2]) == p[3]]
    unm = [p for p in pairs if map_addr(regs, p[2]) is None]
    dis = [p for p in pairs if p not in agree and p not in unm]
    print(f'\n## Recorded com1: annotations against the alignment: {len(pairs)} pairs, '
          f'{len(agree)} agree, {len(unm)} at an unmatched 1.31 byte, {len(dis)} disagree')
    for fn, ln, x, y in dis[:None if args.clusters else 60]:
        m = map_addr(regs, x)
        print(f'{fn}:{ln} 131:0x{x:05X} com1:0x{y:05X} alignment 0x{m:05X} ({m - y:+d})')

    funcs = recon_functions('com1')
    nat_names, nat_addrs, nat_text = native_names_and_addrs()
    sites = port_sites()
    site_names = {s[0] for s in sites}
    by_name = {}
    for name, fn, line, addrs, n131, nc in funcs:
        e = by_name.setdefault(name, {'where': [], 'addrs': [], 'n131': 0, 'nc': 0})
        e['where'].append(f'{fn}:{line}')
        e['addrs'].extend(addrs)
        e['n131'] += n131
        e['nc'] += nc
    gidx = None
    rows = []
    for name, e in by_name.items():
        if not e['addrs']:
            continue
        sp = spans(e['addrs'])
        same = all(a[lo:hi] == b[lo:hi] for lo, hi in sp)
        st = span_stats(regs, sp)
        cls = classify(st, same)
        elsewhere = ''
        if cls == 'rewritten / not locatable' and st['bytes']:
            gidx = gidx or GlobalIndex(regs)
            votes = gidx.find(regs, sp)
            if votes:
                d, xs = max(votes.items(), key=lambda kv: len(kv[1]))
                if d not in st['deltas']:
                    elsewhere = (f'{len(xs)} span bytes in sequences unique in CoM 1 at delta '
                                 f'{d:+#x}, from 0x{min(xs):05X} -> 0x{min(xs) + d:05X} '
                                 f'({locate(min(xs) + d, ovl, o1)})')
        if name in site_names:
            tag = 'S'
        elif name in nat_names:
            tag = 'P'
        elif re.search(r'\b%s\b' % re.escape(name), nat_text) or any(
                lo <= x < hi for x in nat_addrs for lo, hi in sp):
            tag = 'C'
        else:
            tag = 'R'
        slot = [f'slot 0x{x:05X}->{fmt(moved[x])}' for x in moved
                if any(lo - NEAR <= x < hi for lo, hi in sp)]
        if st['bytes'] and not any(region_of(regs, lo).name in {f'ovl {k}' for k in relinked6}
                                   for lo, _ in sp if region_of(regs, lo)):
            s6 = span_stats(regs6, sp)
            vs160 = f'{100 * s6["covered"] // max(s6["bytes"], 1)}%'
        else:
            vs160 = 'relinked' if st['bytes'] else '-'
        rows.append((min(lo for lo, _ in sp), name, tag, e, sp, st, cls,
                     '; '.join(x for x in [elsewhere] + slot if x), vs160))

    def deltas(st):
        top = sorted(st['deltas'].items(), key=lambda kv: -kv[1])
        return ' '.join(f'{d:+#x}:{n}' for d, n in top[:4]) + (' ...' if len(top) > 4 else '')

    def unc_clusters(st):
        out = []
        for lo, flags in st['uncovered']:
            out += runs(flags, lo, args.merge)
        return out

    print(f'\n## Reconstructed routines ({len(by_name)}); S = a port write site names it, P = native '
          f'function of that name, C = named or address-cited in native/, R = reconstruction only. '
          f'Columns: tag | routine | source | class | 131:/com1: annotations | span bytes | anchored | '
          f'covered | uncovered bytes in clusters | retargeted calls | CoM 1 bytes inserted | '
          f'CP 1.60 bytes covered by the CP 1.60 -> CoM 1 alignment | deltas (bytes) | '
          f'CoM 1 image of each span | moved export slots and matches elsewhere')
    counts = {}
    for lo0, name, tag, e, sp, st, cls, elsewhere, vs160 in sorted(rows):
        counts.setdefault(tag[0], {}).setdefault(cls, []).append(name)
        uc = unc_clusters(st)
        img = ' '.join(f'0x{lo:05X}->' + (f'0x{m:05X}' if m is not None else '?')
                       + f'[0x{m0:05X}..0x{m1:05X}]' for lo, m, m0, m1 in st['images'][:6])
        ucs = f'{sum(c[2] for c in uc)} in {len(uc)}'
        if args.clusters and uc:
            ucs += ': ' + ' '.join(f'0x{s:05X}..0x{t:05X}:{k}' for s, t, k in uc)
        print(f'{tag} | {name} | {"; ".join(e["where"])} | {cls} | {e["n131"]}/{e["nc"]} | '
              f'{st["bytes"]} | {st["anchored"]} | {st["covered"]} | {ucs} | {len(st["retarget"])} | '
              f'{st["inserted"]} | {vs160} | {deltas(st) or "-"} | {img or "-"}'
              + (f' | {elsewhere}' if elsewhere else '')
              + (f' | {st["outside"]} span bytes outside every code region' if st['outside'] else ''))
    print('\n## Counts by tag and class')
    for tag in sorted(counts):
        print(tag + ': ' + '; '.join(f'{c} {len(v)}' for c, v in sorted(counts[tag].items())))

    print('\n## Port write sites (port_site_audit.js, mom131) and their CoM 1 bytes')
    site_rows, mapped_n, eq_n = [], 0, 0
    for routine, x, where in sites:
        y = map_addr(regs, x)
        r = region_of(regs, x)
        i1 = next(CS.disasm_lite(a[x:x + 16], x), None)
        n = i1[1] if i1 else 1
        eq = y is not None and all(r.cov[k - r.lo1] is not None and
                                   r.cov[k - r.lo1] == r.cov[x - r.lo1] for k in range(x, x + n)
                                   if k < r.hi1)
        mapped_n += y is not None
        eq_n += eq
        site_rows.append((routine, x, y, eq, where))
    print(f'{len(sites)} sites: {mapped_n} at a matched 1.31 byte, {eq_n} whose whole instruction '
          f'is matched. Per routine: sites, sites matched, and its com1: annotations')
    per = {}
    for routine, x, y, eq, where in site_rows:
        per.setdefault(routine, [0, 0])
        per[routine][0] += 1
        per[routine][1] += eq
    for routine, (n, m) in sorted(per.items()):
        print(f'{routine}: {n} sites, {m} matched, '
              f'{by_name[routine]["nc"] if routine in by_name else 0} com1: annotations')
    if args.sites:
        for routine, x, y, eq, where in site_rows:
            print(f'{routine}@mom131:0x{x:05X} -> ' + (f'0x{y:05X}' if y is not None else '-')
                  + ('' if eq else ' (instruction not matched)') + f'  {where}')

    print('\n## Uncovered 1.31 code outside every reconstructed span but at an address native/ '
          'cites (+-0x40)')
    in_span = [(lo, hi) for row in rows for lo, hi in row[4]]
    for r in regs:
        for s, t, n in runs([d is None for d in r.cov], r.lo1, args.merge):
            if any(s < hi and t > lo for lo, hi in in_span):
                continue
            near = sorted(x for x in nat_addrs if s - 0x40 <= x < t + 0x40)
            if near:
                print(f'0x{s:05X}..0x{t:05X} ({n}) {locate(s, ovl, o1)}; native cites '
                      f'{", ".join(hex(x) for x in near)}')

    report_data(args, a, b, cl, o1)

    print('\n## Addresses CLAUDE.md *Rulings* cites (1.31 address -> CoM 1 by the alignment)')
    ins = lambda d, x: next((f'{m} {o}'.strip() for _, _, m, o in CS.disasm_lite(d[x:x + 16], x)), '?')
    for x in rulings_addresses():
        y = map_addr(regs, x)
        owners = sorted({f'{row[1]} ({row[6]})' for row in rows
                         if any(lo <= x < hi for lo, hi in row[4])})
        print(f'0x{x:05X} -> ' + (f'0x{y:05X}' if y is not None else 'unmatched') +
              f' | 131 `{ins(a, x)}` | com1 `{ins(b, y) if y is not None else "-"}` | '
              f'{", ".join(owners) or "-"}')

    report_spelldat('com1', data)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('build', choices=sorted(BUILDS))
    ap.add_argument('--merge', type=lambda s: int(s, 0), default=0)
    ap.add_argument('--clusters', action='store_true', help='print every cluster')
    ap.add_argument('--sites', action='store_true', help='CoM 1: print every port write site')
    args = ap.parse_args()
    (main_cp160 if args.build == 'cp160' else main_com1)(args)


if __name__ == '__main__':
    main()
