"""Measuring instrument: the MoM 1.31 -> CP 1.60 byte-difference map, read by the F448 diff-pass agents.

It reports, without asserting anything, where CP 1.60's `WIZARDS.EXE` and `SPELLDAT.LBX` differ
from MoM 1.31's, and which reconstructed routine, overlay export and data table each differing
byte cluster falls in. `Reference docs/DOS reconstructed/F789.cp160-diff-map.md` records a run.

Inputs it reads:
* both builds' files (paths and md5s from `Reference docs/MoM binary analysis.md`,
  *The binaries*; the run halts on a hash mismatch);
* the reconstructions `Reference docs/DOS reconstructed/*.c`: each function's `131:`/`160:`
  address annotations, split into spans at gaps over SPAN_GAP and widened by SPAN_TAIL past the
  last annotated statement (an annotation names a statement's first instruction);
* `native/*.c` and `*.h`: their function names, and every five-digit hex literal they cite;
* the evidence files' five-digit hex literals, to name those citing a differing cluster;
* the VROOMM overlay map (`tools/resolve_dos_overlays.py`): each overlay body and its exported
  entries in both builds;
* the addresses `CLAUDE.md`'s *Rulings* cite, and the `SPELL_*` records
  `Calculator/dos_records.js` states.

A cluster is a run of differing bytes; runs separated by at most --merge identical bytes are
joined (default 0: a cluster is a maximal run of consecutive differing bytes).

Usage:
    python tools/cp160_diff_map.py [--merge N] [--clusters]
"""
import argparse
import hashlib
import os
import re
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

# DGROUP: DS:0 is file 0x294A0 (tools/generate_mom131_unit_types.py; MoM binary analysis.md,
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


def binaries():
    """{key: path} and {key: md5} from MoM binary analysis.md, *The binaries*."""
    want = {'MoM 1.31': 'exe131', 'MoM CP 1.60': 'exe160',
            'MoM 1.31 spell table': 'lbx131', 'MoM CP 1.60 spell table': 'lbx160'}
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


# --- reconstruction functions and their annotated spans ---

ADDR = r'0x[0-9A-Fa-f]{4,6}'
ANNOT = re.compile(r'\b(?:131|160):\s*((?:%s(?:\s*\.\.\s*%s)?)(?:\s*,\s*%s(?:\s*\.\.\s*%s)?)*)'
                   % (ADDR, ADDR, ADDR, ADDR))
DEF = re.compile(r'^[A-Za-z_][\w \t\*]*?\b([A-Za-z_]\w*)\s*\(')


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


def recon_functions():
    """[(name, file, line, [addresses], 131: count, 160: count)] for every function body in the reconstructions, as
    either the MOM131 or the CP160 arms delimit it."""
    funcs = []
    for fn in sorted(os.listdir(RECON)):
        if not fn.endswith('.c'):
            continue
        raw = open(os.path.join(RECON, fn), encoding='utf-8').read()
        lines_raw = raw.split('\n')
        blank_all = blank_comments(raw).split('\n')
        seen = set()
        for build in ('MOM131', 'CP160'):
            lines = active_lines(blank_all, build)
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
                        for m in ANNOT.finditer(body):
                            addrs.extend(int(x, 16) for x in re.findall(ADDR, m.group(1)))
                        n131 = len(re.findall(r'\b131:', body))
                        n160 = len(re.findall(r'\b160:', body))
                        funcs.append((cur, fn, start_line + 1, addrs, n131, n160))
                    cur = None
    return funcs


def spans(addrs):
    out = []
    for a in sorted(set(addrs)):
        if out and a - out[-1][1] <= SPAN_GAP:
            out[-1][1] = a
        else:
            out.append([a, a])
    return [(lo, hi + SPAN_TAIL) for lo, hi in out]


def native_names_and_addrs():
    names, addrs = set(), set()
    fdef = re.compile(r'^(?:static\s+)?(?:inline\s+)?[A-Za-z_][\w \t\*]*?\b([A-Za-z_]\w*)\s*\([^;]*\)\s*\{')
    text_all = ''
    for fn in sorted(os.listdir(NATIVE)):
        if not fn.endswith(('.c', '.h')):
            continue
        t = open(os.path.join(NATIVE, fn), encoding='utf-8').read()
        text_all += t
        for line in t.split('\n'):
            m = fdef.match(line)
            if m:
                names.add(m.group(1))
        addrs.update(int(x, 16) for x in re.findall(r'\b0x([0-9A-Fa-f]{5})\b', t))
    return names, addrs, text_all


def cited_addresses(directory, suffixes):
    """{file name: set of five-digit hex literals it cites}"""
    out = {}
    for fn in sorted(os.listdir(directory)):
        if fn.endswith(suffixes):
            t = open(os.path.join(directory, fn), encoding='utf-8').read()
            out[fn] = {int(x, 16) for x in re.findall(r'\b0x([0-9A-Fa-f]{5})\b', t)}
    return out


def overlay_exports(paths):
    """{seg: (base, end, sorted entry offsets from both builds, set of CP-only entries)}"""
    o1, o2 = Overlays(paths['exe131']), Overlays(paths['exe160'])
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
    return out, o1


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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--merge', type=lambda s: int(s, 0), default=0)
    ap.add_argument('--clusters', action='store_true', help='print every cluster')
    args = ap.parse_args()

    paths, md5s = binaries()
    data = {}
    for key, p in paths.items():
        d = open(p, 'rb').read()
        h = hashlib.md5(d).hexdigest()
        if h != md5s[key]:
            sys.exit(f'{key}: md5 {h} != {md5s[key]} ({p})')
        data[key] = d
        print(f'{key}: {h} {len(d)}')
    a, b = data['exe131'], data['exe160']
    if len(a) != len(b):
        sys.exit('WIZARDS.EXE sizes differ')
    cl = clusters(a, b, args.merge)
    print(f'\nWIZARDS.EXE: {sum(c[2] for c in cl)} differing bytes in {len(cl)} clusters (merge {args.merge})')

    ovl, o1 = overlay_exports(paths)
    print('\n## Overlay map differences')
    print('Exported far entries (thunk slots) whose target differs: there the 1.31 address is '
          'not the CP 1.60 one')
    moved = {}
    fmt = lambda x: '-' if x is None else f'0x{x:05X}'
    for k, (base, end, ents, (s1, s2), slots) in sorted(ovl.items()):
        if slots or s1 != s2:
            print(f'ovl {k} body 0x{base:05X} size 0x{s1:X}' + (f' -> 0x{s2:X}' if s1 != s2 else '')
                  + ': ' + ', '.join(f'slot {n} {fmt(x)}->{fmt(y)}' for n, x, y in slots))
            for n, x, y in slots:
                if x is not None:
                    moved[x] = y

    # by region
    regions = {}
    for s, e, n in cl:
        loc = locate(s, ovl, o1)
        key = 'DGROUP' if loc.startswith('DGROUP') else loc.split(' entry')[0]
        r = regions.setdefault(key, [0, 0])
        r[0] += 1
        r[1] += n
    print('\n## Clusters by region')
    for k, (c, n) in sorted(regions.items(), key=lambda kv: -kv[1][1]):
        print(f'{k}: {c} clusters, {n} bytes')

    funcs = recon_functions()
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
    native_files = cited_addresses(NATIVE, ('.c', '.h'))
    for fn in native_files:
        t = open(os.path.join(NATIVE, fn), encoding='utf-8').read()
        native_files[fn] = (native_files[fn], t)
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

    print('\n## Addresses CLAUDE.md *Rulings* cites')
    md = open(os.path.join(REPO, 'CLAUDE.md'), encoding='utf-8').read()
    rul = md[md.index('## Rulings'):md.index('## Deliberate deviations')]
    cited = sorted({int(x, 16) for x in re.findall(r'0x([0-9A-Fa-f]{4,5})\b', rul)})
    cs = Cs(CS_ARCH_X86, CS_MODE_16)
    ins = lambda i: f'{i.mnemonic} {i.op_str}'.strip() if i else '?'
    for x in cited:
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

    la, lb = data['lbx131'], data['lbx160']
    lcl = clusters(la, lb, 0)
    print(f'\n## SPELLDAT.LBX: {sum(c[2] for c in lcl)} differing bytes in {len(lcl)} clusters')
    hdr = [c for c in lcl if c[0] < SPELL_BASE]
    if hdr:
        print('header clusters:', hdr)
    stated = {}
    rec_js = open(os.path.join(REPO, 'Calculator', 'dos_records.js'), encoding='utf-8').read()
    for m in re.finditer(r'const SPELL_([A-Z0-9_]+) = 0x([0-9A-F]+);', rec_js):
        stated.setdefault(int(m.group(2), 16), []).append(m.group(1))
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
        st = 'port-stated' if r in stated else ''
        nm = name if name == name2 else f'{name} -> {name2}'
        print(f'{r} | {nm} | {st} | {", ".join(fs)} | ' + ' '.join(
            f'+0x{o:02X}:{la[rb + o]:02X}->{lb[rb + o]:02X}' for o in diffs))


if __name__ == '__main__':
    main()
