"""Generate the modern engine data each Caster version's translator states records from, by running
Caster.exe.

The data is read from the machine of `tools/caster_machine.py` after startup (`boot_cached`):
`@Init@GameInitialize` has run the game's own INI loaders over the version's virtual install
(`caster_machine.py`: for CoM2 1.05.11 `Reference docs/Script source/CoM2 1.05.11 base/` and
`Unit rosters/CoM2 unit data/UNITS.INI`; Warlord's overlays them). Global names and addresses are the executable's TD32 data
symbols (`scan_caster_binary.Caster.data`). Two build products:

`Calculator/unit_types_<v>.js`, `<V>_UNIT_TYPES`: `@Vars@Unittable[t]`, t = 0..`@Vars@Maxunittypes`,
the `UNITS.INI` templates `@Init@LoadUnitsINI` builds from section `[t]` (`Caster binary/
F273.1e.reconstruction.md`) and `@Units@NewUnit` copies. Each row is `{"type": t, "fields": ...}`
with every member of `unitT` (`tools/caster_record_layout.py`, names and signedness from
`Typedec.pas`) whose value is not zero, read as `caster_oracle.read_record` reads a record: an
array as {1-based index: value}, a `string[30]` as its text. Every member not listed is zero. The
table is in `.bss`, which the PE loader zero-fills; the run checks that, and that every nonzero
byte of a row lies in a listed member. That no other startup code writes the table is a census
finding (`Reference docs/CoM2 data tables.md`, *CoM2 templates: Trolls, Draconians and Wraiths*).

`Calculator/ini_<v>.js`:
  * `<V>_INI`: the INI files the compiled code reads, as the profile API answers a read:
    file (lower-case basename) -> section -> key -> string, sections and keys lower-cased because
    the API matches them without regard to case, the first of duplicate keys winning
    (`caster_machine.parse_ini`, the parser the machine's `GetPrivateProfileStringW` answers
    from). A value is the string a `ReadString` returns; `ReadInteger` and the loaders' defaults
    are the reader's (`Caster binary/F855.reconstruction.md`, §2.10). `UNITS.INI` is not repeated
    here: `<V>_UNIT_TYPES` is what its loader made of it.
  * `<V>_VARS`: `@Vars@` globals the startup loaders store, by TD32 name, as the machine holds them
    after startup: every `@Vars@` row of `F855.evidence.md`'s binding table (`MODDING.INI`), the
    experience and level globals of `F854.1.evidence.md` (`GameInitialize`, slots below), and the
    level-bonus tables `@Init@LoadLevelBonusINI` fills (`D21.evidence.md`, *Table loading*,
    `array[1..20] of Integer` each, as lists), and the globals `RecalculateUnits` and its callees
    read (RECALCULATION_GLOBALS, RANGED_TYPES), the click's (ATTACK_GLOBALS),
    those the spell effects read (SPELL_EFFECT_GLOBALS), the spell-table members
    `SpellEffect`, `OverlandBaseCost`, the admission screens and the click read (SPELL_TABLE),
    and the building count and building-table member `refreshreplacedbuildings` reads
    (CITY_GLOBALS, BUILDING_TABLE).
    A cited slot must hold its symbol's address.

The machine answers `GetPrivateProfileStringW` from `parse_ini`, not from Windows. The run halts
where the two could differ on the shipped files: a section stated twice, a key stated twice in a
section, or a value in quotes.

Usage:
    python tools/generate_com2_engine_data.py <version>

<version> is a key of VERSIONS.
"""
import json
import os
import re
import struct
import sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
sys.path.insert(0, TOOLS)
import caster_machine  # noqa: E402
import caster_oracle  # noqa: E402
import caster_record_layout as layout  # noqa: E402
from scan_caster_binary import Caster  # noqa: E402

CASTER_DOCS = os.path.join(ROOT, 'Reference docs', 'Caster binary')

# version -> (output stem, display label)
VERSIONS = {
    'com2_1.05.11': ('com2', 'CoM2 1.05.11'),
    'com2_warlord_1.5.12.9': ('warlord', 'Warlord 1.5.12.9'),
}

INI_FILES = ('modding.ini', 'spells.ini', 'levelbonus.ini', 'races.ini', 'buildings.ini',
             'rangedtype.ini')

T_INTEGER, T_STRING = 0x74, 0x1157   # TD32 type indices of `Integer` and `string` (F855)

# `GameInitialize`'s experience and level globals (`F854.1.evidence.md`, *Pointer slots* and
# `@Init@GameInitialize`): (slot, TD32 name, element count or None for a scalar).
LEVEL_GLOBALS = (
    (0x708A14, '@Vars@Maxlevel', None),            # [Gameplay] MaxHeroLevel
    (0x708518, '@Vars@MaxNormalLevel', None),      # [Gameplay] MaxUnitLevel
    (0x709E64, '@Vars@AbsoluteMaxLevel', None),
    (0x708200, '@Vars@ExpToLevel', 20),            # ExpForLevel[1..20]
    (0x709BC0, '@Vars@UnitGenericSettler', None),  # [System] SettlerUnitID
    (0x7094B0, '@Vars@SettlerScript', None),
    (0x708828, '@Vars@CreateUnitScript', None),
)
LEVEL_BONUS_PREFIX = '@Vars@LevelBonus'
LEVEL_BONUS_COUNT = 20

# The globals `RecalculateUnits` and its callees read through pointer slots
# (`Units.RecalculateUnits.pas`, var section): (slot, TD32 name, kind). `MagicWeaponBonusHit` is
# `ReadInteger([Gameplay] MagicWeaponBonusHit, 10)` ($00633890..$006338AA, D33.evidence.md);
# `UnitRecalculateScriptEnabled` is stored False ($006355CD) and True ($00635660) only when
# `ReadInteger([Scripts] UnitRecalculateEnabled, 0)` is 1 ($006355D0..$006355E5).
RECALCULATION_GLOBALS = (
    (0x70A070, '@Vars@MagicWeaponBonusHit', 'integer'),
    (0x709AF8, '@Vars@UnitRecalculateScriptEnabled', 'boolean'),
    # Region c's configured magnitudes (`Units.RecalculateUnits.pas`, the Endurance, Flame Blade,
    # Lionheart and ChosenUnitID blocks): `[System] ChosenUnitID` and `[Spells]` keys.
    (0x708E0C, '@Vars@UnitChosen', 'integer'),
    (0x70A0C8, '@Vars@EnduranceHpBonus', 'integer'),
    (0x709A34, '@Vars@FlameBladeAttackBonus', 'integer'),
    (0x709964, '@Vars@FlameBladeThrownBonus', 'integer'),
    (0x708440, '@Vars@FlameBladeMissileRangedBonus', 'integer'),
    (0x709094, '@Vars@LionheartHpBonus', 'integer'),
    (0x709FE4, '@Vars@LionheartoldHPBonus', 'integer'),
    # Region c's combat tail (`Units.RecalculateUnits.pas`, the Blazing March, Breakthrough,
    # Entangle and Terror blocks), `CombatInitialize`'s `MaxCombatEnchantments` and the participant
    # loader's `ShipNonCorporealWalk` (`F459.1.evidence.md`, R10, R13) and `CombatEndTurn`'s web burn and Herb Mastery heal
    # (`F857.1.evidence.md`).
    (0x709564, '@Vars@BlazingMarchAttackBonus', 'integer'),
    (0x70945C, '@Vars@BlazingMarchThrownBonus', 'integer'),
    (0x70A0CC, '@Vars@BlazingMarchBreathBonus', 'integer'),
    (0x707FDC, '@Vars@BlazingMarchMissileRangedBonus', 'integer'),
    (0x709B84, '@Vars@BreakthroughAffectRanged', 'integer'),
    (0x7081FC, '@Vars@BreakthroughAttackBonus', 'integer'),
    (0x709444, '@Vars@BreakthroughDefenseBonus', 'integer'),
    (0x709FD8, '@Vars@BreakthroughAttackBonus2', 'integer'),
    (0x708D9C, '@Vars@BreakthroughDefenseBonus2', 'integer'),
    (0x709390, '@Vars@BreakthroughAttackBonus3', 'integer'),
    (0x708128, '@Vars@BreakthroughDefenseBonus3', 'integer'),
    (0x708198, '@Vars@EntangleMovePenalty', 'integer'),
    (0x70930C, '@Vars@TerrorHitchancePenalty', 'integer'),
    (0x709CBC, '@Vars@MaxCombatEnchantments', 'integer'),
    (0x709568, '@Vars@ShipNonCorporealWalk', 'boolean'),
    (0x70974C, '@Vars@ImmolationWebBurn', 'integer'),
    (0x709714, '@Vars@HerbMasteryCombatHeal', 'integer'),
    # `GenerateCombatTerrain`'s road gate (`F459.4.evidence.md`, *Runtime constant*).
    (0x709BAC, '@Vars@RoadCompleted', 'integer'),
)
# The globals the click's routines read through pointer slots that `F855.evidence.md`'s binding
# table does not list (`Combat.ResolutionHelpers.pas` and `Combat.DamageHandling.pas`, var
# sections; `Combat.ResolutionHelpers.R5.2e.evidence.md`, `Combat.DamageHandling.R5.2f.evidence.md`).
ATTACK_GLOBALS = (
    (0x70A284, '@Vars@ToDefendCap', 'integer'),
    (0x7099EC, '@Vars@ToDefendCappedValue', 'integer'),
    (0x7099E8, '@Vars@ResistElementsResistBonus', 'integer'),
    (0x708F50, '@Vars@BlessResistBonus', 'integer'),
    (0x70A20C, '@Vars@ResistMagicBonus', 'integer'),
    (0x70920C, '@Vars@LargeShieldBonus', 'integer'),
    (0x708BA0, '@Vars@ResistElementsDefenseBonus', 'integer'),
    (0x70A264, '@Vars@ElementalArmorDefenseBonus', 'integer'),
    (0x708BF4, '@Vars@CCIrrecoverable', 'integer'),
    (0x708A54, '@Vars@DebugGod', 'boolean'),
    # `PerformMeleeAttack`'s First Strike gate (`Combat.PerformAttacks.pas`, var section),
    # `RangedPenalty`'s and `EffectiveDefense`'s Bless block (`Combat.ResolutionHelpers.pas`).
    (0x708E58, '@Vars@FirstStrikeCap', 'integer'),
    (0x708EFC, '@Vars@RangedPenaltyStarts', 'integer'),
    (0x708B6C, '@Vars@RangedPenaltyGap', 'integer'),
    (0x70A098, '@Vars@RangedPenaltyGrowth', 'integer'),
    (0x7095CC, '@Vars@RangedPenaltyBase', 'integer'),
    (0x708D50, '@Vars@HeroNoRangePenalty', 'boolean'),
    (0x708D4C, '@Vars@MagicNoRangePenalty', 'boolean'),
    (0x708148, '@Vars@BlessDefenseBonus', 'integer'),
)
# The globals the spell effects read through pointer slots that `F855.evidence.md`'s binding table
# does not list: `ChaosChannelsEffect`'s `CCRangedFBAllowed` (slot $708F6C, `F346.evidence.md`);
# `@Spells@UnitEnchantmentToSpellID`'s `Maxspells` (slot $70994C, `F856.1.evidence.md` extent 8);
# and `@Spells@CombatSpellEffect`'s Exaltation amount (slot $7080C8, `F856.1.evidence.md` extent 1).
SPELL_EFFECT_GLOBALS = (
    (0x708F6C, '@Vars@CCRangedFBAllowed', 'integer'),
    (0x70994C, '@Vars@Maxspells', 'integer'),
    (0x7080C8, '@Vars@ExaltationHealedamount', 'integer'),
)
# The building count `@City@refreshreplacedbuildings` loops to, `@Vars@Maxbuildings` (slot
# $709518, `F938.evidence.md`, NB).
CITY_GLOBALS = (
    (0x709518, '@Vars@Maxbuildings', 'integer'),
)
# `@Vars@BuildingTable` (slot $70A1C4), `array[1..100]` of $128-byte records, of which
# `@City@refreshreplacedbuildings` reads the dword `Replaces` (+$108) (`F938.evidence.md`, BT).
# Stated as the list of each member over b = 1..100, `@Vars@BuildingTable.<member>`.
BUILDING_TABLE = (0x70A1C4, '@Vars@BuildingTable', 100, 0x128, (('Replaces', 0x108),))
# `@Vars@SpellTable` (slot $708164), `array[0..400]` of $B8-byte records (`SpellScaled`'s bound and
# stride, `F273.1d.reconstruction.md`; the offsets of `SpellTableT`, `Typedec.pas`:449,
# `F264.1.evidence.md`, *`SpellTableT` layout*): the members `@Spells@SpellEffect` reads, the dword
# `SpellGroup` (+$2C); `OverlandBaseCost`, the dwords `Loc` (+$38) and `CCost` (+$3C) (TD32 record
# $11A30, `F853.2.evidence.md`); `IsOverlandSpell`, `Loc` (`F464.1.evidence.md`); and the admission
# screens (`SpellInvalidConditions`, `F853.2.evidence.md`; `ValidUnitSpellTarget`,
# `F264.1.evidence.md`, `F368.evidence.md` and `F347.evidence.md`), `SpellGroup`, the Boolean tags
# +$50 and +$55..+$5D and the dword `EnchantmentID` (+$90); and `GetSpellSaveModifier`, the dwords
# `savepen` (+$4C), `Undeadpen` (+$64), `fantasticpen` (+$68) and `normalpen` (+$6C), and
# `CombatSpellEffect`'s resistance roll, the dword `Realm` (+$34) (`F250.2.combat.reconstruction.md`;
# `Combat.ResolutionHelpers.pas`, `inferred_SpellEntryT`); and `CombatSummonUnit`, `Realm` and the
# dword `summonedunit` (+$8C) (`Spells.CombatSummonUnit.pas`); and the click's `DamageSpell`, the
# dwords `Attack` (+$48) and `hitchance` (+$60) and the Booleans `Doom`, `Piercing`, `Lightning`,
# `Area`, `irrecoverable` and `undeaddamage` (`Spells.DamageSpells.pas`, `SpellTableT`); and
# `IsUnitCurse` and `IsUnitBuff`, the Boolean `iscustom` (+$76) (`F856.1.evidence.md`, extents 6
# and 7). Each (member, offset, kind), an
# `integer` a dword and a `boolean` a byte holding 0 or 1. Stated as the list of each member over
# sp = 0..400, `@Vars@SpellTable.<member>`.
SPELL_TABLE = (0x708164, '@Vars@SpellTable', 401, 0xB8, (
    ('SpellGroup', 0x2C, 'integer'), ('Loc', 0x38, 'integer'), ('CCost', 0x3C, 'integer'),
    ('Illusion', 0x50, 'boolean'), ('Poison', 0x55, 'boolean'), ('Fire', 0x56, 'boolean'),
    ('Cold', 0x57, 'boolean'), ('Missile', 0x58, 'boolean'), ('Stoning', 0x59, 'boolean'),
    ('Death', 0x5A, 'boolean'), ('Nonmagic', 0x5B, 'boolean'), ('Corporeal', 0x5C, 'boolean'),
    ('Nonhero', 0x5D, 'boolean'), ('EnchantmentID', 0x90, 'integer'), ('savepen', 0x4C, 'integer'),
    ('Undeadpen', 0x64, 'integer'), ('fantasticpen', 0x68, 'integer'),
    ('normalpen', 0x6C, 'integer'), ('Realm', 0x34, 'integer'),
    ('summonedunit', 0x8C, 'integer'), ('Attack', 0x48, 'integer'), ('Doom', 0x51, 'boolean'),
    ('Piercing', 0x52, 'boolean'), ('Lightning', 0x53, 'boolean'), ('Area', 0x54, 'boolean'),
    ('hitchance', 0x60, 'integer'), ('irrecoverable', 0x94, 'boolean'),
    ('undeaddamage', 0x95, 'boolean'), ('iscustom', 0x76, 'boolean')))
T_BOOLEAN = 0x30   # TD32 type index of `Boolean`
# `@Vars@Rangedtypedata` (slot $70A144): 16-byte entries, 1-based, of which
# `@Units@Ismagicalranged` reads byte +$0D and `@Units@Ismissileranged` byte +$0C for rt in 1..100
# (F856.2.evidence.md; `CoM2 binary - map and city.md`). Stated as the list of each byte,
# `@Vars@Rangedtypedata.<member>`.
RANGED_TYPES = (0x70A144, '@Vars@Rangedtypedata', 100, 16, (('Ismagic', 0x0D), ('IsMissile', 0x0C)))


def check_profile_model(name, text):
    """Halt where `parse_ini` and the Windows profile API could read `text` differently."""
    sections, keys = set(), None
    for n, line in enumerate(text.splitlines(), 1):
        s = line.strip()
        if not s or s.startswith(';'):
            continue
        if s.startswith('[') and ']' in s:
            sec = s[1:s.index(']')].strip().lower()
            if sec in sections:
                raise SystemExit(f'{name}:{n}: section [{sec}] stated twice')
            sections.add(sec)
            keys = set()
        elif '=' in s and keys is not None:
            k, v = (x.strip() for x in s.split('=', 1))
            if k.lower() in keys:
                raise SystemExit(f'{name}:{n}: key {k!r} stated twice in its section')
            keys.add(k.lower())
            if len(v) >= 2 and v[0] == v[-1] and v[0] in '"\'':
                raise SystemExit(f'{name}:{n}: quoted value {v!r}')


def unit_types(m, data):
    """The template rows, each checked to be wholly described by its listed members."""
    table, _tix = data['@Vars@Unittable']
    if m.u32(caster_oracle.TEMPLATES) != table:
        raise SystemExit('the template slot does not hold @Vars@Unittable')
    top = m.i32(data['@Vars@Maxunittypes'][0])
    if not 0 <= top <= caster_oracle.TEMPLATE_MAX:
        raise SystemExit(f'@Vars@Maxunittypes is {top}, outside 0..{caster_oracle.TEMPLATE_MAX}')
    flat = layout.flatten(layout.UNITT)
    rows = []
    for t in range(top + 1):
        base = table + t * caster_oracle.STRIDE
        raw = m.read(base, caster_oracle.STRIDE)
        record = caster_oracle.read_record(m, base)
        fields = {}
        for name, off, size, count in flat:
            span = raw[off:off + size * count]
            if size == 31:
                text = record[name]
                if any(span[1 + len(text):]):
                    raise SystemExit(f'template {t}: bytes past the text of {name}')
                if text:
                    fields[name] = text
                continue
            value = record.get(name)
            if value:
                fields[name] = {str(k): v for k, v in value.items()} if isinstance(value, dict) else value
            elif any(span):
                raise SystemExit(f'template {t}: nonzero bytes in {name}, which reads as zero')
        rows.append({'type': t, 'fields': fields})
    return rows


def ustr(m, p):
    """A Delphi UnicodeString at `p` (its length dword at p-4); nil is empty."""
    return m.read(p, 2 * m.i32(p - 4)).decode('utf-16le') if p else ''


def read_var(m, data, name, count):
    if name not in data:
        raise SystemExit(f'no TD32 data symbol {name}')
    a, tix = data[name]
    if count is not None:
        return list(struct.unpack('<%di' % count, m.read(a, 4 * count)))
    if tix == T_INTEGER:
        return m.i32(a)
    if tix == T_STRING:
        return ustr(m, m.u32(a))
    raise SystemExit(f'{name}: TD32 type {tix:#x} is neither Integer nor string')


def loaded_vars(m, data):
    slots = []
    f855 = open(os.path.join(CASTER_DOCS, 'F855.evidence.md'), encoding='utf-8').read()
    for slot, name in re.findall(r'^\| \$(00[0-9A-F]{6}) \| `(@Vars@\w+)`', f855, re.M):
        slots.append((int(slot, 16), name, None))
    if not slots:
        raise SystemExit('F855.evidence.md: no @Vars@ binding rows')
    slots.extend(LEVEL_GLOBALS)
    out = {}
    for slot, name, count in slots:
        if name not in data:
            raise SystemExit(f'no TD32 data symbol {name}')
        if m.u32(slot) != data[name][0]:
            raise SystemExit(f'slot {slot:#x} does not hold the address of {name}')
        out[name] = read_var(m, data, name, count)
    bonus = sorted(n for n in data if n.startswith(LEVEL_BONUS_PREFIX))
    if len({data[n][1] for n in bonus}) != 1:
        raise SystemExit('the level-bonus tables are not of one TD32 type')
    for name in bonus:
        out[name] = read_var(m, data, name, LEVEL_BONUS_COUNT)
    for slot, name, kind in (RECALCULATION_GLOBALS + ATTACK_GLOBALS
                            + SPELL_EFFECT_GLOBALS + CITY_GLOBALS):
        if name not in data:
            raise SystemExit(f'no TD32 data symbol {name}')
        a, tix = data[name]
        if m.u32(slot) != a:
            raise SystemExit(f'slot {slot:#x} does not hold the address of {name}')
        if kind == 'boolean':
            if tix != T_BOOLEAN or m.read(a, 1)[0] > 1:
                raise SystemExit(f'{name} is not a Boolean holding 0 or 1')
            out[name] = m.read(a, 1)[0]
        else:
            out[name] = read_var(m, data, name, None)
    slot, name, count, stride, members = RANGED_TYPES
    if name not in data or m.u32(slot) != data[name][0]:
        raise SystemExit(f'slot {slot:#x} does not hold the address of {name}')
    for field, member in members:
        flags = [m.read(data[name][0] + rt * stride - stride + member, 1)[0]
                 for rt in range(1, count + 1)]
        if any(f > 1 for f in flags):
            raise SystemExit(f'{name}: an {field} byte is neither 0 nor 1')
        out[f'{name}.{field}'] = flags
    slot, name, count, stride, members = SPELL_TABLE
    if name not in data or m.u32(slot) != data[name][0]:
        raise SystemExit(f'slot {slot:#x} does not hold the address of {name}')
    for field, member, kind in members:
        values = []
        for sp in range(count):
            at = data[name][0] + sp * stride + member
            if kind == 'boolean':
                v = m.read(at, 1)[0]
                if v > 1:
                    raise SystemExit(f'{name}[{sp}].{field} is neither 0 nor 1')
            else:
                v = m.i32(at)
            values.append(v)
        out[f'{name}.{field}'] = values
    slot, name, count, stride, members = BUILDING_TABLE
    if name not in data or m.u32(slot) != data[name][0]:
        raise SystemExit(f'slot {slot:#x} does not hold the address of {name}')
    for field, member in members:
        out[f'{name}.{field}'] = [m.i32(data[name][0] + b * stride - stride + member)
                                  for b in range(1, count + 1)]
    return out


def write_js(path, header, consts):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(header)
        for name, body in consts:
            f.write(f'const {name} = {body};\n')
    print(f'-> {os.path.relpath(path, ROOT)}')


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in VERSIONS:
        raise SystemExit(f'Usage: generate_com2_engine_data.py <{"|".join(VERSIONS)}>')
    version = sys.argv[1]
    stem, label = VERSIONS[version]
    m, _cached = caster_machine.boot_cached(version)
    caster = Caster(m.path)
    data = caster.data

    table = data['@Vars@Unittable'][0]
    bss = [(caster.imagebase + va, raw) for name, va, raw in caster.sections if name == '.bss']
    nxt = min(caster.imagebase + va for _n, va, _r in caster.sections if caster.imagebase + va > bss[0][0])
    if not (bss[0][0] <= table and table + (caster_oracle.TEMPLATE_MAX + 1) * caster_oracle.STRIDE <= nxt):
        raise SystemExit('@Vars@Unittable is not inside .bss')

    rows = unit_types(m, data)
    up = stem.upper()
    body = '[\n' + ',\n'.join('  ' + json.dumps(r, separators=(', ', ': '), ensure_ascii=False)
                              for r in rows) + '\n]'
    write_js(os.path.join(ROOT, 'Calculator', f'unit_types_{stem}.js'),
             f'// Build product of tools/generate_com2_engine_data.py: {label} @Vars@Unittable after startup.\n',
             [(f'{up}_UNIT_TYPES', body)])

    files, ini = caster_machine.game_files(version)
    for name in INI_FILES:
        if name not in ini:
            raise SystemExit(f'{version}: the virtual install has no {name}')
        raw = next(v for k, v in files.items() if k.endswith('\\data\\' + name))
        check_profile_model(name, raw.decode('latin1'))
    ini_body = '{\n' + ',\n'.join(
        f'  {json.dumps(name)}: {{\n' + ',\n'.join(
            f'    {json.dumps(sec)}: ' + json.dumps(keys, separators=(', ', ': '), ensure_ascii=False)
            for sec, keys in ini[name].items()) + '\n  }'
        for name in INI_FILES) + '\n}'
    vars_ = loaded_vars(m, data)
    vars_body = '{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in vars_.items()) + '\n}'
    write_js(os.path.join(ROOT, 'Calculator', f'ini_{stem}.js'),
             f'// Build product of tools/generate_com2_engine_data.py: {label} INI tables and loaded globals.\n',
             [(f'{up}_INI', ini_body), (f'{up}_VARS', vars_body)])
    print(f'{len(rows)} templates, {len(INI_FILES)} INI files, {len(vars_)} globals')


if __name__ == '__main__':
    main()
