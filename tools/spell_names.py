"""
Single home for the spell-id -> display-name map used by the modern roster generators.

A `UNITS.INI` record's `Spellability` is a `spells.ini` section id; that section's `Name=` is
the spelling the game displays. Each version ships its own `spells.ini`, and the ids and names
differ between them (Warlord's [191] is `Demon`, CoM2's `Summon Demon`).
"""

import re
from pathlib import Path

SCRIPT_SOURCE = Path(__file__).resolve().parent.parent / 'Reference docs' / 'Script source'
SPELLS_INI = {
    'com2': SCRIPT_SOURCE / 'CoM2 1.05.11 base' / 'spells.ini',
    'warlord': SCRIPT_SOURCE / 'Warlord 1.5.12.9' / 'spells.ini',
}


def load_spell_names(version):
    """Map each numeric `spells.ini` section of `version` to its `Name=` value."""
    names = {}
    section = None
    with open(SPELLS_INI[version], 'r', encoding='utf-8', errors='replace') as f:
        for raw_line in f:
            line = raw_line.strip()
            if line.startswith('['):
                m = re.match(r'^\[(\d+)\]$', line)
                section = int(m.group(1)) if m else None
            elif section is not None and line.startswith('Name='):
                if section in names:
                    raise ValueError(f'{SPELLS_INI[version]}: spell [{section}] has two Name= keys')
                names[section] = line[len('Name='):]
    return names


def spell_name(names, spell_id):
    """The display name of `spell_id`, or raise: a record naming no shipped spell is a bad roster."""
    if spell_id not in names:
        raise ValueError(f'Spellability={spell_id} names no spells.ini section')
    return names[spell_id]
