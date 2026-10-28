"""Generate `Calculator/caster_records.js`, the Caster.exe record layouts the Caster engine's records
are laid out from.

The layouts are `tools/caster_record_layout.py`'s, which lays each record out from `Typedec.pas`
and checks it against the executable's own TD32 records (`Caster binary/F852.evidence.md`). One
build product, `CASTER_RECORD_LAYOUTS`: for each record below, its size and its members, flattened
as `caster_record_layout.flatten` flattens them (a sub-record's members under `<member>.` or
`<member>[k].`), each with its offset, element width, element count and signedness: `s` for an
`integer`, `smallint` or `shortint` member, `u` for a `byte`, `boolean` or `word` one, as
`Typedec.pas` declares it (the layout tool's `*_SHORTINT` and `*_WORD` sets; every `D` is
`integer` and every other `W` `smallint`). A `string[30]` member is a string, not an integer
field, and is left out; so is a record the engine reads none of here.

Usage:
    python tools/generate_caster_records.py
"""
import json
import os
import sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
sys.path.insert(0, TOOLS)
import caster_record_layout as layout  # noqa: E402

OUT = os.path.join(ROOT, 'Calculator', 'caster_records.js')

# record -> (declared members, signed-byte members, unsigned-word members)
RECORDS = {
    'unitT': (layout.UNITT, layout.UNITT_SHORTINT, layout.UNITT_WORD),
    'CityT': (layout.CITYT, layout.CITYT_SHORTINT, layout.CITYT_WORD),
    'WizardT': (layout.WIZARDT, set(), set()),
    'MapTileT': (layout.MAPTILET, set(), set()),
    'CombatdataT': (layout.COMBATDATA, set(), set()),
}


def sign(name, width, shortint, word):
    leaf = name.rsplit('.', 1)[-1]
    if width == 4:
        return 's'
    if width == 2:
        return 'u' if leaf in word else 's'
    return 's' if leaf in shortint else 'u'


def members(fields, shortint, word):
    strings = set()
    for path, _off, esize, count in layout.flatten(fields):
        if esize == 31:
            strings.add(path)
    out = {}
    for path, off, esize, count in layout.flatten(fields):
        if path in strings:
            continue
        if esize not in (1, 2, 4):
            raise SystemExit(f'{path}: element size {esize} is no integer width')
        out[path] = {'offset': off, 'width': esize, 'count': count if count > 1 else 0,
                     'sign': sign(path, esize, shortint, word)}
    return out


def main():
    body = {}
    for name, (fields, shortint, word) in RECORDS.items():
        size = layout.measure(fields)[0]
        if size != layout.COMPILED_SIZES[name]:
            raise SystemExit(f'{name}: laid out {size:#x}, compiled {layout.COMPILED_SIZES[name]:#x}')
        body[name] = {'size': size, 'fields': members(fields, shortint, word)}
    lines = ['// Build product of tools/generate_caster_records.py: Caster.exe record layouts '
             '(tools/caster_record_layout.py).',
             'const CASTER_RECORD_LAYOUTS = {']
    for name, record in body.items():
        lines.append(f'  {json.dumps(name)}: {{"size": {record["size"]}, "fields": {{')
        for path, field in record['fields'].items():
            lines.append(f'    {json.dumps(path)}: {json.dumps(field, separators=(", ", ": "))},')
        lines.append('  }},')
    lines.append('};')
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    main()
