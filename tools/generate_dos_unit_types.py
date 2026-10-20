"""Extract a DOS version's raw `unit_types` rows from its WIZARDS.EXE into Calculator/unit_types_<build>.js.

The binary's path and md5 are read from their single home, `Reference docs/MoM binary
analysis.md`, *The binaries*, and a hash mismatch stops the run. Each row is the 0x24 bytes the
engine indexes, unchanged; the field layout is `Reference docs/DOS reconstructed/
F398.records.evidence.md`, *unit_types*, with CoM 1's divergences in
`F449.1.com1-records.evidence.md`, *unit_types*. The table ends where a row's name pointer stops
addressing a printable NUL-terminated string in the data segment; any other row count stops the
run.

Usage:
    python tools/generate_dos_unit_types.py <version> [--exe WIZARDS.EXE]

<version> is a key of VERSIONS.
"""
import hashlib
import json
import os
import struct
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BINARIES_DOC = os.path.join(ROOT, 'Reference docs', 'MoM binary analysis.md')

# Each version: its row in the binaries table, which also names it in the product, and its build
# token, which names the product (Calculator/unit_types_<token, lower case>.js) and its constant
# (<token>_UNIT_TYPES), as the engine module's build token names Calculator/dos_engine_<build>.
VERSIONS = {
    'mom_1.31': ('MoM 1.31', 'MOM131'),
    'mom_cp_1.60.00': ('MoM CP 1.60', 'CP160'),
    'com_6.08': ('CoM 1', 'COM1'),
}

# The MZ header's 0x2A0 paragraphs and DGROUP paragraph 0x26AA (`mov dx, 0x26AA` at the entry
# point, file 0x2A00) put DS:0 at file 0x294A0; the table is DS:0x019C, stride 0x24 (MoM binary
# analysis.md, Known anchors). CP 1.60 is a same-size, in-place patch of 1.31 with the same header
# and entry point (both checked below), so the same offsets read its table. CoM 1 moves 1.31's code
# but has the same header and entry point, and keeps the table at DS:0x019C with 198 rows
# (`F449.1.com1-records.evidence.md`, *Strides, bases and counts*).
HEADER_PARAGRAPHS = 0x2A0
ENTRY = 0x2A00
ENTRY_BYTES = bytes([0xBA, 0xAA, 0x26])  # mov dx, 0x26AA
DS_FILE = 0x294A0
TABLE_DS = 0x019C
STRIDE = 0x24
ROWS = 198


def binary(label):
    """(path, md5) of the WIZARDS.EXE the binaries table's row `label` names."""
    for line in open(BINARIES_DOC, encoding='utf-8'):
        cells = [c.strip().strip('`') for c in line.split('|')]
        if len(cells) > 3 and cells[1] == label:
            return cells[2], cells[3]
    raise SystemExit(f'{BINARIES_DOC}: no `{label}` row in the binaries table')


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
    exe = None
    if '--exe' in args:
        at = args.index('--exe')
        exe = args[at + 1]
        del args[at:at + 2]
    if len(args) != 1 or args[0] not in VERSIONS:
        raise SystemExit(f'Usage: generate_dos_unit_types.py <{"|".join(VERSIONS)}> [--exe WIZARDS.EXE]')
    row_label, build = VERSIONS[args[0]]
    path, expected = binary(row_label)
    path = exe or path
    data = open(path, 'rb').read()
    digest = hashlib.md5(data).hexdigest()
    if digest != expected:
        raise SystemExit(f'{path}: md5 {digest}, expected {row_label} {expected}')
    if (struct.unpack_from('<H', data, 8)[0] != HEADER_PARAGRAPHS
            or data[ENTRY:ENTRY + len(ENTRY_BYTES)] != ENTRY_BYTES):
        raise SystemExit(f'{path}: the header size or the entry point\'s DGROUP load differs')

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

    out = os.path.join(ROOT, 'Calculator', f'unit_types_{build.lower()}.js')
    body = ',\n'.join('  ' + json.dumps(r, separators=(', ', ': ')) for r in rows)
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// Build product of tools/generate_dos_unit_types.py: raw {row_label} unit_types rows.\n')
        f.write(f'const {build}_UNIT_TYPES = [\n{body}\n];\n')
    print(f'{len(rows)} rows -> {os.path.relpath(out, ROOT)}')


if __name__ == '__main__':
    main()
