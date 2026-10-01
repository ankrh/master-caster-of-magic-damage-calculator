#!/usr/bin/env python3
"""Parse tweaker unit data TSV files and convert to JSON format."""

import json
import csv
import sys
from collections import Counter
from pathlib import Path

# Every RangedType string the three shipped Tweaker exports contain. A blank column is the
# record stating no shared special value; anything else this function does not recognize is a
# projectile class the calculator has never been checked against, and guessing one silently
# produces wrong damage -- CLAUDE.md, *Architecture*: fail loud on out-of-range values.
def parse_ranged_type(ranged_type_str: str) -> dict:
    """Parse the DOS shared ranged/throw/breath/gaze type, or raise."""
    result = {}

    if not ranged_type_str or ranged_type_str.strip() == '':
        return result

    ranged_type_str = ranged_type_str.strip()

    # Gaze attacks — not a real ranged attack. The type alone selects which gaze loops run
    # (103 stoning, 105 death, 104 both), and the strength/`Spec_Att_Attrib` pair supplies
    # their magnitudes, so no ability token is emitted for them.
    if 'Death Gaze' in ranged_type_str:
        result['ranged_type'] = 'Gaze(Death)'
        result['is_gaze'] = True
        return result
    elif 'Stoning Gaze' in ranged_type_str:
        result['ranged_type'] = 'Gaze(Stoning)'
        result['is_gaze'] = True
        return result
    elif 'Doom Gaze' in ranged_type_str or 'Multiple Gaze' in ranged_type_str:
        result['ranged_type'] = 'Gaze(Multiple)'
        result['is_gaze'] = True
        return result

    # Breath attack types (no magic school prefix)
    if 'Fire Breath' in ranged_type_str:
        result['breath_type'] = 'fire'
        return result
    if 'Lightning Breath' in ranged_type_str:
        result['breath_type'] = 'lightning'
        return result
    # Ranged types — check magic school name first
    if 'Chaos' in ranged_type_str:
        result['ranged_type'] = 'Magic(C)'
    elif 'Nature' in ranged_type_str:
        result['ranged_type'] = 'Magic(N)'
    elif 'Sorcery' in ranged_type_str:
        result['ranged_type'] = 'Magic(S)'
    elif 'Arrow' in ranged_type_str or 'Bullet' in ranged_type_str:
        result['ranged_type'] = 'Missile'
    elif 'Thrown Weapons' in ranged_type_str:
        result['ranged_type'] = 'thrown'
    elif 'Rock' in ranged_type_str:
        result['ranged_type'] = 'Boulder'
    else:
        raise ValueError(
            f"RangedType={ranged_type_str!r} names no projectile, breath or gaze class. "
            f"The recognized forms are a magic school (Chaos/Nature/Sorcery), Arrow, Bullet, "
            f"Rock, Thrown Weapons, Fire Breath, Lightning Breath, or a "
            f"Death/Stoning/Doom/Multiple Gaze. Add the new form with the class its record "
            f"gives it -- do not guess."
        )

    return result

# Exact mapping of Immunities-column tokens to canonical ability names.
# Matched exactly (not by substring): every distinct token in the source must
# appear here, or it will be reported as unmatched.
IMMUNITY_MAP = {
    'Missiles Imm':  'Missile Immunity',
    'Magic Imm':     'Magic Immunity',
    'Death Imm':     'Death Immunity',
    'Poison Imm':    'Poison Immunity',
    'Stoning Imm':   'Stoning Immunity',
    'Fire Imm':      'Fire Immunity',
    'Cold Imm':      'Cold Immunity',
    'Illusions Imm': 'Illusion Immunity',
}

def parse_immunities(immunities_str: str) -> list:
    """Parse immunities string into list of ability names (exact match)."""
    result = []

    if not immunities_str or immunities_str.strip() == '':
        return result

    immunities = [x.strip() for x in immunities_str.split(',') if x.strip()]

    for immunity in immunities:
        if immunity in IMMUNITY_MAP:
            result.append(IMMUNITY_MAP[immunity])

    return result

# Consumers of the Gaze/Poison column, which is the DOS record's single `Spec_Att_Attrib`
# byte (+0x15). Every entry below reads that same byte, so a unit can carry at most one
# magnitude however many of these it has — Chaos Spawn, the only roster unit with two, is
# why its stoning and death modifiers are always equal.
#
# They are emitted as **bare flag tokens**. The magnitude is written once, to
# `spec_att_attrib`, and each consumer's gate is the flag's presence; emitting the value per
# effect would restate the byte and let the copies disagree. The column is only a
# *presentation* of the byte — the Tweaker pre-negates it for the save-modifier consumers
# and leaves the count/magnitude consumers positive — which is why `spec_att_attrib` stores
# the unsigned magnitude and each consumer applies its own sign.
#
# A blank column with the token present means the flag is set and the byte is 0 — Spearmen
# carry `Regeneration` with no value. It does not mean 1.
#
# The gazes are absent deliberately: `ranged_type` selects them (103/104/105) and the shared
# strength slot carries Doom's damage, so they need no token at all.
NUMERIC_ABILITIES = {
    'Poison attack':       'Poison Touch',
    'Life Stealing':       'Life Steal',
    'Stoning Touch':       'Stoning Touch',
    'Holy Bonus':          'Holy Bonus',
    'Resistance to All':   'Resistance to All',
    'Regeneration':        'Regeneration',
}

TOKEN_RENAMES = {
    'Cause Fear Spell': 'Cause Fear',
    'Flying': 'Flight',
    'Flyer': 'Flight',
    'Fire Ball Spell': 'Fireball Spell',
    'Summon Demons 1': 'Summon Demons Spell',
    'Weapon Imm': 'Weapon Immunity',
    'Automatic Damage': 'Doom',
    # CoM 6.08's Tweaker export uses this misleading label for the common
    # attack-attribute bit that WIZARDS.EXE names Supernatural ($2000).
    'Simultaneous Damage COMBAT': 'Supernatural',
    # The DOS source spells this out; the modern rosters and the ability def both call it
    # `Illusion`. Kept verbatim it matched nothing, so the Phantoms lost the ability.
    'Illusionary attack': 'Illusion',
}

TOKEN_DISCARD = {
    'Standard',
    'Summon Demons 2',
}

# Bits CoM 6.08 reassigned whose Tweaker export still shows MoM's label. Applied only to
# CoM inputs; the MoM exports keep the original meaning, so these are not in TOKEN_RENAMES.
COM_TOKEN_RENAMES = {
    # Common attack bit 0x0800. WIZARDS.EXE consumes it as Exorcise: the flag's presence
    # selects a literal -3 save modifier, so the roster must not derive its value from the
    # unrelated Spec_Att_Attrib/Gaze-Poison byte.
    'Dispel Evil': 'Exorcise',
    # Abilities bit 0x0200. CoM 1 reuses MoM's unused Land Corruption slot for Quick
    # Casting: R6.1a evidence, `Abilities 0x0200 Land Corruption -> Quick Casting`, and
    # CoM1manual, "Ability replaces the unused Land Corruption slot". Carried inert like
    # the other strategic abilities the calculator does not model.
    'Land Corruption': 'Quick Casting',
}

# Relevant tokens that are intentionally passed through verbatim (no rename
# needed). Listed here so they count as "matched" and stay out of the
# unmatched-token report.
EXPLICIT_KEEP = {
    'Caster 20 MP', 'Caster 40 MP', 'Doombolt Spell', 'Healing Spell',
    'Immolation', 'Lucky', 'Web Spell',          # Attributes column
    'Armor Piercing', 'First Strike', 'Dispel Evil',  # Attacks column
    # Attacks column. Combat-relevant and bound to the `destruction` control by its
    # `match`; the older-engine path itself is unmodelled and owned by BACKLOG M3.
    'Destruction',
}

def parse_attributes(attributes_str: str) -> list:
    """Parse attributes string into list."""
    if not attributes_str or attributes_str.strip() == '':
        return []

    attributes = [x.strip() for x in attributes_str.split(',') if x.strip()]
    return attributes

# Exact mapping of Abilities-column tokens to canonical ability names.
# Most map to themselves; a couple are renamed (e.g. Summoned Unit -> Fantastic).
# Tokens NOT listed here are passed through verbatim AND surfaced in the
# unmatched-token report (see KNOWN_SOURCE_TOKENS).
ABILITY_MAP = {
    'Healer':              'Healer',
    'Purify':              'Purify',
    'Invisibility':        'Invisibility',
    'Wind Walking':        'Wind Walking',
    'Large Shield':        'Large Shield',
    'Long Range':          'Long Range',
    'Meld With Node':      'Meld With Node',
    'Non Corporeal':       'Non-Corporeal',
    'Plane Shift':         'Plane Shift',
    'Create Outpost':      'Create Outpost',
    'Create Undead':       'Create Undead',
    'Wall Crusher':        'Wall Crusher',
    'Regeneration':        'Regeneration',
    'Negate First Strike': 'Negate First Strike',
    'Summoned Unit':       'Fantastic',
}

def parse_abilities(abilities_str: str) -> list:
    """Parse abilities string into list of ability names (exact match)."""
    if not abilities_str or abilities_str.strip() == '':
        return []

    abilities = [x.strip() for x in abilities_str.split(',') if x.strip()]

    # Normalize ability names by exact lookup; unknown tokens pass through verbatim.
    normalized = [ABILITY_MAP.get(ability, ability) for ability in abilities]

    # Remove duplicates while preserving order
    seen = set()
    result = []
    for ability in normalized:
        if ability not in seen:
            seen.add(ability)
            result.append(ability)

    return result


# Every source token recognized by some filter. A token from the Immunities /
# Attributes / Abilities / Attacks columns that is NOT in this set is reported
# as unmatched so the roster data can be audited (the report should contain only
# combat-irrelevant tags).
KNOWN_SOURCE_TOKENS = (
    set(IMMUNITY_MAP)
    | set(ABILITY_MAP)
    | set(TOKEN_RENAMES)
    | set(TOKEN_DISCARD)
    | set(NUMERIC_ABILITIES)
    | EXPLICIT_KEEP
)


def collect_unmatched(row, counter, is_com=False):
    """Record raw Immunities/Attributes/Abilities/Attacks tokens that no filter recognizes.

    `COM_TOKEN_RENAMES` counts as recognition only for CoM inputs, so a MoM export that
    grew one of those tokens would still be reported rather than silently relabelled.
    """
    known = KNOWN_SOURCE_TOKENS | set(COM_TOKEN_RENAMES) if is_com else KNOWN_SOURCE_TOKENS
    for col in ('Immunities', 'Attributes', 'Abilities', 'Attacks'):
        for token in (row.get(col, '') or '').split(','):
            token = token.strip()
            if token and token not in known:
                counter[token] += 1


def parse_int(val, default=0, column=''):
    """Parse an integer from a Tweaker export cell, or raise.

    A blank cell is the export's way of writing the field's zero -- 105 of the 198 MoM rows
    leave `Ra` blank -- so `default` is transcription of that convention. A cell holding
    something that is not a number is not: substituting a plausible stat there ships a unit
    whose numbers no source produced (CLAUDE.md, *Architecture*: fail loud on out-of-range values).
    """
    if not val or not val.strip():
        return default
    try:
        # Try parsing as float first (for fields like "2.0"), then convert to int
        float_val = float(val.strip())
        return int(float_val)
    except ValueError:
        raise ValueError(
            f"Column {column or '<unnamed>'} holds {val.strip()!r}, which is not a number. "
            f"The Tweaker export writes a decimal integer or leaves the cell blank."
        ) from None

def process_unit_file(input_file: Path):
    """Process a single unit data file.

    Returns (units, unmatched) where unmatched is a Counter of raw source tokens
    that matched no filter.
    """
    units = {}
    unmatched = Counter()
    unit_id = 1
    # CoM 6.08's Tweaker export retains MoM's labels for bits CoM reassigned; the
    # relabels and their evidence live in COM_TOKEN_RENAMES.
    is_com = 'CoM' in input_file.name

    with open(input_file, 'r', encoding='utf-8') as f:
        # Read TSV file, skipping the header row
        reader = csv.DictReader(f, delimiter='\t')

        for row in reader:
            # Skip empty rows
            if not any(row.values()):
                continue

            collect_unmatched(row, unmatched, is_com)

            # Nr is the source `_UNITS[]` template index. Picker ids are intentionally
            # independent because excluded rows (Settlers) make the generated sequence
            # diverge from that index. The DOS roster's first 35 templates are hero types;
            # Hero_Slot is a separate owned-slot index, not this source template index
            # (unitcalc.c, HeroSlot_Create_Unit_AC2B6, 131:0xAC33F/0xAC354).
            template_id = parse_int(row.get('Nr', ''), -1, 'Nr')
            if template_id < 0:
                raise ValueError(f"Unit {row.get('UnitName', '')!r} has no valid Nr template id")
            is_hero = template_id <= 34
            base_race = row.get('Race', '').strip()

            # Collect canonical ability tokens from every source text column before
            # constructing identity. This is the same ordered stream used below for the
            # emitted abilities, so source layout changes cannot silently drop Fantastic.
            attributes = parse_attributes(row.get('Attributes', ''))
            abilities = parse_abilities(row.get('Abilities', ''))
            immunities = parse_immunities(row.get('Immunities', ''))
            attacks_raw = [x.strip() for x in row.get('Attacks', '').split(',') if x.strip()]
            all_tokens = attributes + abilities + immunities + attacks_raw
            base_fantastic = 'Fantastic' in all_tokens

            unit = {
                'id': unit_id,
                'templateId': template_id,
                'heroTypeId': template_id if is_hero else None,
                'isHero': is_hero,
                'baseRace': base_race,
                'baseFantastic': base_fantastic,
                'name': row.get('UnitName', '').strip(),
                'race': base_race,
                'category': base_race,
                'figures': parse_int(row.get('Fig', '1'), 1, 'Fig'),
                'defense': parse_int(row.get('Df', '0'), 0, 'Df'),
                'resist': parse_int(row.get('Re', '0'), 0, 'Re'),
                'hp': parse_int(row.get('Hp', '0'), 0, 'Hp'),
                'melee': parse_int(row.get('Me', '0'), 0, 'Me'),
                'ranged': parse_int(row.get('Ra', '0'), 0, 'Ra'),
                'to_hit': parse_int(row.get('Th', '0'), 0, 'Th') * 10,
                'moves': parse_int(row.get('Move', '0'), 0, 'Move'),
                'ammo': parse_int(row.get('Shots', '0'), 0, 'Shots'),
            }

            # Parse ranged/breath type
            ranged_info = parse_ranged_type(row.get('RangedType', ''))
            is_gaze = ranged_info.get('is_gaze', False)
            if is_gaze:
                # The shared DOS strength/type pair on the roster record is the whole gaze:
                # the type selects the loops and the strength carries Doom's damage.
                unit['ranged_type'] = ranged_info['ranged_type']
            elif 'ranged_type' in ranged_info:
                if ranged_info['ranged_type'] == 'thrown':
                    unit['thrown_breath_type'] = 'thrown'
                    unit['thrown_breath'] = unit.pop('ranged')
                else:
                    unit['ranged_type'] = ranged_info['ranged_type']
                    if unit['ranged'] == 0:
                        unit.pop('ranged', None)
            elif 'breath_type' in ranged_info:
                unit['thrown_breath_type'] = ranged_info['breath_type']
                unit['thrown_breath'] = unit.pop('ranged')
            else:
                if unit['ranged'] == 0:
                    unit.pop('ranged', None)

            # Remove zero values for these optional fields
            if unit.get('to_hit') == 0:
                unit.pop('to_hit', None)
            if unit.get('moves') == 0:
                unit.pop('moves', None)
            if unit.get('ammo') == 0:
                unit.pop('ammo', None)

            # Read the raw Gaze/Poison value (used only when a numeric ability is found)
            # A blank column means the byte is absent; a non-numeric one is a value this
            # parser has no reading for and must not be silently taken as 0.
            gaze_poison_str = row.get('Gaze/Poison', '').strip()
            gaze_poison_val = None
            if gaze_poison_str:
                try:
                    gaze_poison_val = int(gaze_poison_str)
                except (ValueError, TypeError):
                    raise ValueError(
                        f"Unit {row.get('UnitName', '')!r}: Gaze/Poison holds "
                        f"{gaze_poison_str!r}, which is not a Spec_Att_Attrib byte value. "
                        f"The column carries a signed decimal integer or is blank."
                    ) from None

            # Build the full flat list, substituting numeric forms where needed.
            # Source order: Attributes, Abilities, Immunities, Attacks.
            final_abilities = []
            seen = set()
            has_byte_consumer = is_gaze
            for token in all_tokens:
                if token in TOKEN_DISCARD:
                    continue

                token = TOKEN_RENAMES.get(token, token)

                # Byte consumers are emitted as bare flags: the magnitude lives once in
                # `spec_att_attrib` and the calculator's DOS card reads it from there.
                if token in NUMERIC_ABILITIES:
                    has_byte_consumer = True
                    entry = NUMERIC_ABILITIES[token]
                else:
                    entry = token

                if entry not in seen:
                    seen.add(entry)
                    final_abilities.append(entry)

            # The record's own `Spec_Att_Attrib` byte, unsigned. Emitted whenever any consumer
            # is present, including at magnitude 0, since flag-set-at-0 and flag-absent are
            # different states. Consumers negate it themselves where they need a modifier.
            # Gazes count: they carry no flag, but the byte is still their save modifier.
            if has_byte_consumer:
                unit['spec_att_attrib'] = abs(gaze_poison_val) if gaze_poison_val is not None else 0

            if is_hero:
                unit['category'] = 'Heroes'
                if 'Hero' not in final_abilities:
                    final_abilities.insert(0, 'Hero')

            if is_com:
                final_abilities = [COM_TOKEN_RENAMES.get(a, a) for a in final_abilities]

            if final_abilities:
                unit['abilities'] = final_abilities

            # Add cost and upkeep if present. A blank cell omits the field; a non-numeric one
            # raises rather than dropping a value the export did state.
            cost = parse_int(row.get('Cost', ''), 0, 'Cost')
            if cost > 0:
                unit['cost'] = cost

            upkeep = parse_int(row.get('Upkeep', ''), 0, 'Upkeep')
            if upkeep > 0:
                unit['upkeep'] = upkeep

            # Only add if unit has a name and is not a Settlers unit
            if unit['name'] and unit['name'] != 'Settlers':
                expected_identity = {
                    'templateId': template_id,
                    'heroTypeId': template_id if is_hero else None,
                    'isHero': is_hero,
                    'baseRace': base_race,
                    'baseFantastic': base_fantastic,
                }
                for field, source_value in expected_identity.items():
                    if unit.get(field) != source_value:
                        raise ValueError(
                            f"Unit {template_id} {unit['name']!r}: {field}="
                            f"{unit.get(field)!r}, expected {source_value!r}"
                        )
                units[str(unit_id)] = unit
                unit_id += 1

    # Prefix race to name for units with non-unique names
    name_counts = Counter(u['name'] for u in units.values())
    for unit in units.values():
        if name_counts[unit['name']] > 1:
            unit['name'] = f"{unit['race']} {unit['name']}"

    return units, unmatched

def get_output_filename(input_file: Path) -> str:
    """Generate output filename based on input filename."""
    # Remove .txt and append .json
    base_name = input_file.stem
    return f"{base_name}.json"

# Source files whose parsed data is also emitted as a JS const consumed by the
# calculator (Calculator/<file>). Maps input filename -> (js filename, const name).
# MoM 1.60 has no entry: the app uses the MoM 1.31 dataset for both MoM versions.
JS_OUTPUTS = {
    'MoM 1.31 unit data.txt': ('units_mom.js', 'MOM_UNITS_DATA'),
    'CoM 6.08 unit data.txt': ('units_com.js', 'COM_UNITS_DATA'),
}


def main():
    current_dir = Path('.')
    # Calculator dir resolved from this script's location so JS output lands
    # correctly regardless of the working directory.
    calculator_dir = Path(__file__).resolve().parent.parent / 'Calculator'

    # Find all unit data txt files
    input_files = [
        Path('CoM 6.08 unit data.txt'),
        Path('MoM 1.31 unit data.txt'),
        Path('MoM 1.60 unit data.txt'),
    ]

    for input_file in input_files:
        if not input_file.exists():
            print(f"Warning: {input_file} not found, skipping")
            continue

        print(f"Processing {input_file}...")

        # Nothing catches here on purpose. `process_unit_file` raises on an unreadable
        # template id, an identity field that did not survive, an unrecognized RangedType and
        # a non-numeric stat cell; swallowing those into a printed line and continuing would
        # write a roster past the very checks that exist to stop it, and leave the previous
        # file in place looking generated (CLAUDE.md, *Architecture*: fail loud on out-of-range values).
        units, unmatched = process_unit_file(input_file)

        output_file = Path(get_output_filename(input_file))

        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(units, f, indent=2)

        print(f"  OK: Parsed {len(units)} units")
        print(f"  OK: Output written to {output_file}")

        js_target = JS_OUTPUTS.get(input_file.name)
        if js_target:
            js_name, const_name = js_target
            js_path = calculator_dir / js_name
            # Indented like the JSON sibling above so a content search returns
            # matching lines instead of the whole build product.
            with open(js_path, 'w', encoding='utf-8') as f:
                f.write(f'const {const_name} = ')
                json.dump(units, f, indent=2, ensure_ascii=False)
                f.write(';\n')
            print(f"  OK: JS written to {js_path}")
        if unmatched:
            print(f"  Unmatched source tags ({len(unmatched)}) "
                  f"— verify these are all combat-irrelevant:")
            for token, count in sorted(unmatched.items()):
                print(f"      {count:3}x  {token!r}")
        else:
            print("  No unmatched source tags.")

    print("\nDone!")

if __name__ == '__main__':
    main()
