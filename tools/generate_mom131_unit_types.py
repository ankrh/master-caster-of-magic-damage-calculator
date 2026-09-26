"""Extract the raw MoM 1.31 `unit_types` rows from WIZARDS.EXE into Calculator/unit_types_mom131.js.

The binary's path and md5 are read from their single home, `Reference docs/MoM binary
analysis.md`, *The binaries*, and a hash mismatch stops the run. Each row is the 0x24 bytes the
engine indexes, unchanged; the field layout is `Reference docs/DOS reconstructed/
F398.records.evidence.md`, *unit_types*. The table ends where a row's name pointer stops
addressing a printable NUL-terminated string in the data segment; any other row count stops the
run.

Usage:
    python tools/generate_mom131_unit_types.py [--exe WIZARDS.EXE]
"""
import hashlib
import json
import os
import struct
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BINARIES_DOC = os.path.join(ROOT, 'Reference docs', 'MoM binary analysis.md')
OUT = os.path.join(ROOT, 'Calculator', 'unit_types_mom131.js')

# MZ header paragraphs + DGROUP paragraph 0x26AA (`mov dx, 0x26AA` at the entry point) put DS:0
# at file 0x294A0; the table is DS:0x019C, stride 0x24 (MoM binary analysis.md, Known anchors).
DS_FILE = 0x294A0
TABLE_DS = 0x019C
STRIDE = 0x24
ROWS = 198


def mom131_binary():
    """(path, md5) of MoM 1.31 WIZARDS.EXE from the binaries table."""
    for line in open(BINARIES_DOC, encoding='utf-8'):
        cells = [c.strip().strip('`') for c in line.split('|')]
        if len(cells) > 3 and cells[1] == 'MoM 1.31':
            return cells[2], cells[3]
    raise SystemExit(f'{BINARIES_DOC}: no `MoM 1.31` row in the binaries table')


def name_at(data, ds_offset):
    """The printable NUL-terminated string at DS:ds_offset, or None."""
    start = DS_FILE + ds_offset
    end = data.find(b'\0', start, start + 32)
    if ds_offset == 0 or end <= start:
        return None
    raw = data[start:end]
    return raw.decode('ascii') if all(0x20 <= b < 0x7F for b in raw) else None


def main():
    args = sys.argv[1:]
    path, expected = mom131_binary()
    if '--exe' in args:
        path = args[args.index('--exe') + 1]
    data = open(path, 'rb').read()
    digest = hashlib.md5(data).hexdigest()
    if digest != expected:
        raise SystemExit(f'{path}: md5 {digest}, expected MoM 1.31 {expected}')

    rows = []
    while True:
        at = DS_FILE + TABLE_DS + len(rows) * STRIDE
        row = data[at:at + STRIDE]
        name = name_at(data, struct.unpack_from('<H', row, 0)[0])
        if name is None:
            break
        rows.append({'type': len(rows), 'name': name, 'bytes': list(row)})
    if len(rows) != ROWS:
        raise SystemExit(f'unit_types: {len(rows)} rows with a valid name pointer, expected {ROWS}')

    body = ',\n'.join('  ' + json.dumps(r, separators=(', ', ': ')) for r in rows)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Build product of tools/generate_mom131_unit_types.py: raw MoM 1.31 unit_types rows.\n')
        f.write(f'const MOM131_UNIT_TYPES = [\n{body}\n];\n')
    print(f'{len(rows)} rows -> {os.path.relpath(OUT, ROOT)}')


if __name__ == '__main__':
    main()
