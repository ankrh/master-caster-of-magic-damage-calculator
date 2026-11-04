# INSTRUMENT: CoM2 1.05.11 unit records after a card's preparation, computed by Caster.exe itself: `caster_oracle.py`'s protocol with three more of the game's own steps. Read by tools/caster_records_compare.js.
"""`tools/caster_oracle.py`'s protocol, extended by three steps a card's preparation needs.

It is a separate module, not an edit of `caster_oracle.py`, so that the attack oracle's result
cache, keyed by the sources of the modules it loads (`caster_attack_oracle.fingerprint`), is not
invalidated by it. Each step is the game's own routine unless marked CONVENTION:

  3b. "units_ini", {row: {key: value}}: CONVENTION each stated section replaces section `[row]` of
      the virtual `UNITS.INI` (`caster_machine.Win`, which answers `GetPrivateProfileStringW`), a
      value `true` read as `Yes`; then `@Init@LoadUnitsINI` ($628D34) runs once more over the
      table. The loader reads rows 0..`Maxunittypes` (`[$708AF8]^`, read once at $628D88,
      F273.1e.reconstruction.md); CONVENTION, where a stated row lies above it, `Maxunittypes` is
      raised to that row for the call and restored after it. Rows the spec does not state reload
      as startup loaded them. The section stays replaced for the rest of the spec only.
  3c. "build_city", {"owner", "race", "plane", "x", "y", "enchantments": {ce: player},
      "plane_size": [x, y], "ores": [{"x", "y", "ore"}]}: the city that built a unit, in slot 1,
      stated as step 3a states a city (`EmptyCitySlot`, the stated tile, owner and race,
      `SetCityEnchantmentOwner` for each enchantment, `ResetAllCityData`,
      `RefreshCityNodeLairStatus`), its tile Grassland; CONVENTION the plane's `PlaneSizeX`/`Y`
      (`GD + $1AB7018`, `+ $1AB701C`, a word per plane), which `ValidCoords` reads, and each ore
      tile's `OreType` with `Corruption` 0 (`GameDataType.Map`, `MapTileT` +$0C and +$08), which
      `CreateUnit.CAS`'s `OREINRANGE` reads. A spec with "build_city" states no "city".
  4a. A unit with "built": `@Units@Newunitfromcity(1, type, False)` ($596D64) in place of
      `NewUnit`, which runs the city's `CreateUnit` script; CONVENTION the unit has since moved to
      its stated tile (`plane`, `overlandx`, `overlandy`).
  4b. A unit's "experience": its `BaseUnits` `experience` (CONVENTION, written after the unit's
      "record") and `@Units@UnitEXPToLevel(slot)` ($5A7F30), the stored level of it
      (F854.1.evidence.md).
  12b. A unit's "damage", after step 12, the damage it holds at the click (CLAUDE.md, Rulings:
      Damage Taken): CONVENTION the damage the unit holds then, which before the click only a Dark
      Force unit's `CombatEndTurn` damage deals ($5BCBB0) and which the Damage Taken includes, is
      cleared (`Totaldamage`, `Irrecoverabledamage`, `Undeaddamage`); then, where the unit is
      `incombat`, `@Combat@Dealdamage(slot, damage, 0, 0, False)` ($5B41C0), regular damage dealt
      during the combat, and `RecalculateUnits(True, -1, -1, -1)`, the call that closes the attack
      that dealt it ($5B3E4F). A unit that takes no part in the combat receives none.
  10b. CONVENTION, CLAUDE.md's Ruling that every Terror cower roll before the click is resisted:
      `CombatEndTurn`'s Terror `ResistanceRoll` returns 0, resisted, whatever its face
      (`caster_oracle.py` answers its draw with face 0, which a unit whose resistance is below 1
      does not resist).

Each cast record also carries "request", the index of the spec request it is. CONVENTION a
request's stated draws that its cast did not draw (its admission refused it, or its effect ended
before the draw) are reported as "undrawn" instead of halting the run.

Usage:
    python tools/caster_preparation_oracle.py spec.json|-
A JSON list of specs runs as a batch, each from the post-startup machine; the records are read as
`caster_oracle.py --all-fields` reads them.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import caster_machine  # noqa: E402
import caster_oracle as co  # noqa: E402

VERSION = 'com2_1.05.11'
P_MAXUNITTYPES = 0x708AF8      # pointer to `Maxunittypes`, read by the loader at $628D88
BUILD_CITY = 1
PLANE_SIZE_X = co.layout.GAMEDATA_COMPILED['PlaneSizeX']
PLANE_SIZE_Y = co.layout.GAMEDATA_COMPILED['PlaneSizeY']
_TILE = co.layout.offsets(co.layout.MAPTILET)
TILE_LANDTYPE, TILE_ORETYPE, TILE_CORRUPTION = _TILE['LandType'], _TILE['OreType'], _TILE['Corruption']


class PreparationOracle(co.Oracle):
    def __init__(self, m, version):
        super().__init__(m, version)
        self.terror_hook = m.hook_code(
            co.TERROR_ROLL_RETURN, lambda uc, *a: uc.reg_write(co.UC_X86_REG_EAX, 0))

    def run(self, spec):
        self.spec = spec
        return super().run(spec)

    def make_units(self, units):
        self.units_ini(self.spec.get('units_ini'))
        if self.spec.get('build_city'):
            self.build_city(self.spec['build_city'])
        slots = []
        for k, u in enumerate(units):
            if not u.get('built'):
                slots += super().make_units([u])
                continue
            self.call('@Units@Newunitfromcity', eax=BUILD_CITY, edx=self.template(u['type']), ecx=0)
            slot = self.maxunits()
            if co.read_field(self.m, self.base(slot), 'owner') != co.num(u.get('owner', 0)):
                raise SystemExit(f'unit {k}: the building city is not its owner\'s')
            co.write_fields(self.m, self.base(slot), {
                'plane': co.num(u.get('plane', co.DEFAULT_TILE[0])),
                'overlandx': co.num(u.get('x', co.DEFAULT_TILE[1])),
                'overlandy': co.num(u.get('y', co.DEFAULT_TILE[2]))}, co.UNIT_FIELDS, f'unit {k}')
            self.trace.append(f'CONVENTION unit {k} (slot {slot}): moved from the city to its tile')
            if u.get('record'):
                co.write_fields(self.m, self.base(slot), u['record'], co.UNIT_FIELDS, f'unit {k}')
            slots.append(slot)
        for k, (u, slot) in enumerate(zip(units, slots)):
            if u.get('experience') is not None:
                co.write_fields(self.m, self.base(slot), {'experience': co.num(u['experience'])},
                                co.UNIT_FIELDS, f'unit {k}')
                self.trace.append(f'CONVENTION unit {k} (slot {slot}): experience {u["experience"]}')
                self.call('@Units@UnitEXPToLevel', eax=slot)
        return slots

    def build_city(self, c):
        if self.spec.get('city') is not None:
            raise SystemExit('build_city: the spec also states a city')
        m = self.m
        plane, x, y = co.num(c['plane']), co.num(c['x']), co.num(c['y'])
        m.w32(self.gd + co.MAXCITIES, BUILD_CITY)
        self.call('@City@EmptyCitySlot', eax=BUILD_CITY)
        co.write_fields(m, self.city_base(), {'plane': plane, 'x': x, 'y': y,
                                              'Owner': co.num(c['owner']), 'Race': co.num(c['race'])},
                        co.CITY_FIELDS, 'build city')
        for ce, owner in c.get('enchantments', {}).items():
            self.call('@Castercore@SetCityEnchantmentOwner', eax=BUILD_CITY, edx=co.num(ce),
                      ecx=co.num(owner))
        self.call('@City@ResetAllCityData')
        self.call('@Map@RefreshCityNodeLairStatus')
        m.w32(self.tile(plane, x, y), co.LT_GRASSLAND)
        sx, sy = c['plane_size']
        m.write(self.gd + PLANE_SIZE_X + (plane - 1) * 2, co.num(sx).to_bytes(2, 'little'))
        m.write(self.gd + PLANE_SIZE_Y + (plane - 1) * 2, co.num(sy).to_bytes(2, 'little'))
        for ore in c.get('ores', []):
            t = self.tile(plane, co.num(ore['x']), co.num(ore['y']))
            m.w32(t - TILE_LANDTYPE + TILE_ORETYPE, co.num(ore['ore']))
            m.write(t - TILE_LANDTYPE + TILE_CORRUPTION, b'\0')
        self.trace.append(f'CONVENTION build city {BUILD_CITY}: {c}')

    def units_ini(self, sections):
        if not sections:
            return
        table = self.m.win.ini['units.ini']
        cell = self.m.u32(P_MAXUNITTYPES)
        top = self.m.i32(cell)
        high = top
        for row, keys in sections.items():
            row = co.num(row)
            if not 0 <= row <= co.TEMPLATE_MAX:
                raise SystemExit(f'units_ini: row {row} is outside 0..{co.TEMPLATE_MAX}')
            self.saved_sections.setdefault(str(row), table.get(str(row)))
            table[str(row)] = {k.lower(): ('Yes' if v is True else str(v)) for k, v in keys.items()}
            high = max(high, row)
            self.trace.append(f'CONVENTION UNITS.INI [{row}] := {keys}')
        self.m.w32(cell, high)
        try:
            self.call('@Init@LoadUnitsINI')
        finally:
            self.m.w32(cell, top)

    def request(self, k, r, slots, stage):
        n = len(self.casts)
        try:
            super().request(k, r, slots, stage)
        except SystemExit as err:
            # A stated draw the cast did not draw: its admission refused it, or its effect stored
            # before drawing (a resisted curse). CONVENTION the draw is dropped, not a halt.
            if len(self.casts) == n or 'stated draws were not drawn' not in str(err):
                raise
            cast = self.casts[n]
            cast['undrawn'] = cast.pop('_draws')
            self.cast = None
        finally:
            if len(self.casts) > n:
                self.casts[n]['request'] = k

    def click_records(self, units, slots):
        super().click_records(units, slots)
        dealt = False
        for k, (u, slot) in enumerate(zip(units, slots)):
            if 'damage' not in u:
                continue
            held = {f: co.read_field(self.m, self.base(slot), f)
                    for f in ('Totaldamage', 'Irrecoverabledamage', 'Undeaddamage')}
            if any(held.values()):
                co.write_fields(self.m, self.base(slot), {f: 0 for f in held}, co.UNIT_FIELDS,
                                f'unit {k}')
                self.trace.append(f'CONVENTION unit {k} (slot {slot}): held damage {held} cleared')
                dealt = True
            if not u['damage']:
                continue
            if not co.read_field(self.m, self.base(slot), 'incombat'):
                self.trace.append(f'unit {k} (slot {slot}): not in combat, no damage dealt')
                continue
            self.call('@Combat@Dealdamage', eax=slot, edx=co.num(u['damage']), ecx=0, stack=[0, 0])
            dealt = True
        if dealt:
            self.recalculate(True)


def run(spec, start):
    m, snap = start
    m.restore(snap)
    o = PreparationOracle(m, VERSION)
    o.saved_sections = {}
    try:
        slots = o.run(spec)
    except (caster_machine.Halt, SystemExit) as err:
        return {'protocol': o.trace, 'casts': o.casts, 'error': f'{type(err).__name__}: {err}'}
    finally:
        m.uc.hook_del(o.random_hook)
        m.uc.hook_del(o.terror_hook)
        for c in o.casts:
            c.pop('_draws', None)
        table = m.win.ini['units.ini']
        for row, section in o.saved_sections.items():
            if section is None:
                table.pop(row, None)
            else:
                table[row] = section
    units = [{'slot': slot, 'calculated': co.read_record(m, o.units(slot)),
              'base': co.read_record(m, o.base(slot))} for slot in slots]
    return {'protocol': o.trace, 'casts': o.casts, 'units': units}


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else '-'
    spec = json.load(sys.stdin if path == '-' else open(path))
    batch = spec if isinstance(spec, list) else [spec]
    start = co.machine(VERSION)
    results = [run(one, start) for one in batch]
    print(json.dumps(results if isinstance(spec, list) else results[0]))


if __name__ == '__main__':
    main()
