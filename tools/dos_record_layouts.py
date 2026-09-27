"""The DOS engine record layouts, read from their single code home, `Calculator/dos_records.js`.

The layouts sit there between the `DOS-RECORD-LAYOUTS:BEGIN` and `:END` markers as JSON, so the
calculator's engine port and the Python binary tools read one table. `load()` returns it with the
hex strings parsed: per record family a `fields` dict of name -> (offset, width, sign, count),
and the family's `stride`, `pointer`, `base` and `rows` where it states them.
"""
import json
import os
import re

RECORDS_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'Calculator',
                          'dos_records.js')
_BLOCK = re.compile(r'/\* DOS-RECORD-LAYOUTS:BEGIN \*/(.*?)/\* DOS-RECORD-LAYOUTS:END \*/', re.S)


def load():
    text = open(RECORDS_JS, encoding='utf-8').read()
    match = _BLOCK.search(text)
    if not match:
        raise SystemExit(f'{RECORDS_JS}: no DOS-RECORD-LAYOUTS block')
    raw = json.loads(match.group(1))
    out = {'binary': raw.pop('binary')}
    for family, layout in raw.items():
        fields = {}
        for f in layout['fields']:
            fields[f['name']] = (int(f['offset'], 16), f['width'], f['sign'], f.get('count', 1))
        entry = {'fields': fields}
        for key in ('stride', 'pointer', 'base'):
            if key in layout:
                entry[key] = int(layout[key], 16)
        if 'rows' in layout:
            entry['rows'] = layout['rows']
        out[family] = entry
    return out
