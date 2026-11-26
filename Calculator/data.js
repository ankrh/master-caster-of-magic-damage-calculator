// --- Constants ---

// Normalized ranged type from unit DB display strings.
//
// The two engine families classify a projectile differently, so their rosters speak different
// vocabularies and this map covers both. The DOS engines carry a real realm table —
// `Battle_Unit_Attack_Magic_Realm`, 21 entries, 131:0x9A7A9 — so their records keep
// `Magic(C)`/`Magic(N)`/`Magic(S)`. `Caster.exe` attaches no realm to a projectile at all,
// so the modern rosters carry one magical token,
// `Magic`, plus `Magic-lightning` for id 30, the lightning-bolt projectile.
const RANGED_TYPE_NORMALIZE = {
  'Missile': 'missile', 'Boulder': 'boulder',
  'Magic': 'magic', 'Magic-lightning': 'magic_lightning',
  'Magic(C)': 'magic_c', 'Magic(N)': 'magic_n', 'Magic(S)': 'magic_s',
  'Gaze(Stoning)': 'gaze_stoning', 'Gaze(Multiple)': 'gaze_multiple',
  'Gaze(Death)': 'gaze_death',
};

// The projectile tokens each engine family's card offers. `MODERN_RANGED_TYPES` is also the
// modern Ranged channel's option list and `DOS_RANGED_TYPES` the conventional-ranged head of the
// shared slot's (`CARD_FIELDS`, `fields.js`); a token outside its version's set cannot be selected
// there.
const MODERN_RANGED_TYPES = ['missile', 'boulder', 'magic', 'magic_lightning'];
const DOS_RANGED_TYPES = ['missile', 'boulder', 'magic_c', 'magic_n', 'magic_s'];
const THROWN_TYPES = ['thrown', 'fire', 'lightning'];
const GAZE_TYPES = ['gaze_stoning', 'gaze_multiple', 'gaze_death'];

// What the shared slot itself can hold: the DOS projectile vocabulary, the thrown/breath tokens
// and the gazes, plus `none`, and the modern rosters' two projectiles no DOS record spells
// (`magic`, `magic_lightning`), which a CoM2 or Warlord roster card states here. No port executes
// those two: a card stating one is unsupported with the projectile named (`dosTranslateCard` and
// `dosPreparationInput`, `dos_translate.js`). The slot's control offers them as hidden options
// (`CARD_FIELDS`, `fields.js`), since no DOS unit has them and the slot is hidden in the modern
// versions.
const MODERN_SLOT_RANGED_TYPES = MODERN_RANGED_TYPES.filter(type => !DOS_RANGED_TYPES.includes(type));
const SHARED_SLOT_ATTACK_TYPES = ['none', ...DOS_RANGED_TYPES, ...THROWN_TYPES, ...GAZE_TYPES,
  ...MODERN_SLOT_RANGED_TYPES];

// --- Definition layout helper ---
// ABILITY_DEFS (abilities.js) is authored through it.
function twoColumnMajor(items) {
  const leftColumnLength = Math.ceil(items.length / 2);
  const leftColumn = items.slice(0, leftColumnLength);
  const rightColumn = items.slice(leftColumnLength);
  return leftColumn.flatMap((leftItem, index) => {
    const rightItem = rightColumn[index];
    return rightItem ? [leftItem, rightItem] : [leftItem];
  });
}

// --- Version ids ---
// The canonical id for each supported version. Presets reference these rather than
// repeating the literal, so a version bump is one edit here instead of hundreds.
//
// Use the constant when a preset means "this game", which is almost always. Write the
// literal only to pin a *specific build* — that is what distinguishes a deliberate pin
// from an ordinary reference, so a future bump can tell them apart. Today there are none:
// only one build of each game is supported at a time, and the version-difference pairs in
// TEST_TREE compare different games, never two builds of the same one.
//
// These ids also appear in index.html's <option> list, which is the authoritative set —
// anything not offered there cannot be selected or restored (`restoredPageState`, `ui_state.js`).
const V_MOM_131 = 'mom_1.31';
const V_MOM_CP  = 'mom_cp_1.60.00';
const V_COM     = 'com_6.08';
const V_COM2    = 'com2_1.05.11';
const V_WARLORD = 'com2_warlord_1.5.12.9';

// --- Version -> Unit Data mapping ---
// Each *_UNITS_DATA const is defined in its own units_<version>.js file
// (units_mom.js, units_com.js, units_com2.js, units_warlord.js).
const VERSION_DATA = {
  [V_MOM_131]: MOM_UNITS_DATA,
  [V_MOM_CP]:  MOM_UNITS_DATA,
  [V_COM]:     COM_UNITS_DATA,
  [V_COM2]:    COM2_UNITS_DATA,
  [V_WARLORD]: WARLORD_UNITS_DATA,
};

// Cross-version unit name aliases (bidirectional, covers MoM/CoM/CoM2 renames)
const UNIT_NAME_ALIASES = {
  // MoM ↔ CoM/CoM2
  'Shamans': 'Shaman',       'Shaman': 'Shamans',
  'Chimeras': 'Chimera',     'Chimera': 'Chimeras',
  'Phantom Warriors': 'Phantom Warrior', 'Phantom Warrior': 'Phantom Warriors',
  'Pegasai': 'Pegasi',       'Pegasi': 'Pegasai',
  'Archangel': 'Arch Angel', 'Arch Angel': 'Archangel',
  'Orc Warrior': 'Orc Archer', 'Orc Archer': 'Orc Warrior',
  // CoM 6.08 ↔ CoM2
  'Dwarven Engineers':  'Dwarf Engineers',  'Dwarf Engineers':  'Dwarven Engineers',
  'Dwarven Halberdiers':'Dwarf Halberdiers','Dwarf Halberdiers':'Dwarven Halberdiers',
  'Dwarven Swordsmen':  'Dwarf Swordsmen',  'Dwarf Swordsmen':  'Dwarven Swordsmen',
  'Carrack': 'Lizardman Carrack', 'Lizardman Carrack': 'Carrack',
  'Horde':   'Orc Horde',         'Orc Horde':         'Horde',
  'Saints':  'Draconian Saints',  'Draconian Saints':  'Saints',
};

// Cross-version base race aliases (bidirectional): one race id under the DOS rosters' spelling
// and the modern rosters'. Race 4 is Dwarven in MoM 1.31's `unit_types.race` bytes and Dwarf in
// each modern `UNITS.INI`; race 14 is Generic (`rt_Generic`, `unitcalc.c`) and Special.
const BASE_RACE_ALIASES = Object.freeze({
  'Dwarven': 'Dwarf',   'Dwarf': 'Dwarven',
  'Generic': 'Special', 'Special': 'Generic',
});

// The base race a unit that names none of its own takes. Racelessness is not a state either
// engine family has — a DOS record carries a race byte from creation and `DOS_RACE_BYTES` encodes
// no unset value — so the `Base race / realm` select offers no empty option and no *card state*
// may state one: `statedBaseRace` halts on it, and `createUnitIdentity` (`card_state.js`)
// applies that same rule, so no layer below the card produces the retired
// value either. Barbarian is the substitute because it is inert: DOS byte 0, outside every
// race-name gate and every realm-name equality, and below every realm-byte
// threshold including `mom_1.31`'s 14. This is the one home for that
// choice — the retired-value migration in `ui_state.js`, the card defaults in `ui_units.js` and
// the ablation defaults in `tools/preset_vacuity_sweep.js` all read it.
const DEFAULT_BASE_RACE = 'Barbarian';

// The `races.ini` and unit template rows of each version this build carries them for (CoM2's
// and Warlord's, generated into `ini_<v>.js` and `unit_types_<v>.js`), whose `races.ini` section
// ids are the `Race` ids a `UNITS.INI` section can state.
const VERSION_RACES_INI = Object.freeze({
  [V_COM2]: Object.freeze({ races: COM2_INI['races.ini'], unitTypes: COM2_UNIT_TYPES }),
  [V_WARLORD]: Object.freeze({ races: WARLORD_INI['races.ini'], unitTypes: WARLORD_UNIT_TYPES }),
});

// The races of a version's `races.ini` that no roster unit's template row carries, keyed by the
// section's `Name`, each `{ id, realm }`: a custom card can state them although no roster unit
// has them (CoM2 and Warlord: race 21, `Mystic`, the `RCNoHeal` `CanHealNaturally` tests). Each
// goes with the realms (`realm`) when its section states no city data (`CityGrowth`). A section with an
// empty `Name` (race 14, which the roster names Special) halts if no roster unit carries it.
const _versionUnrosteredRaces = {};
function versionUnrosteredRaces(version) {
  if (_versionUnrosteredRaces[version]) return _versionUnrosteredRaces[version];
  const tables = VERSION_RACES_INI[version];
  const out = {};
  if (tables) {
    const carried = new Set(Object.values(VERSION_DATA[version])
      .map(unit => tables.unitTypes[unit.templateId].fields.race || 0));
    for (const [id, section] of Object.entries(tables.races)) {
      if (carried.has(Number(id))) continue;
      if (!section.name) {
        throw new Error(`versionUnrosteredRaces: ${version} races.ini race ${id} has no Name and `
          + 'no roster unit carries it.');
      }
      out[section.name] = Object.freeze({ id: Number(id), realm: !('citygrowth' in section) });
    }
  }
  _versionUnrosteredRaces[version] = Object.freeze(out);
  return _versionUnrosteredRaces[version];
}

// The base races a version offers: the races its roster states (`units_<version>.js`), on a
// modern version the races of its `races.ini` no roster unit has (`versionUnrosteredRaces`), and,
// on a DOS version, every other race a custom card can state (`DOS_RACE_BYTES`,
// `dos_translate.js`). The races of none of its Fantastic units come first and the realms after,
// each alphabetically; a race no roster unit has goes with the realms when `races.ini` gives it no
// city, or on a DOS version when its byte is `RACE_FIRST_FANTASTIC` or above. The `Base race /
// realm` select is built from this list (`populateBaseRaceOptions`, `ui_units.js`), and a card
// identity stating another race halts (`customCardIdentity`, `card_state.js`).
const _versionBaseRaces = {};
function versionBaseRaces(version) {
  if (_versionBaseRaces[version]) return _versionBaseRaces[version];
  const roster = VERSION_DATA[version];
  if (!roster) throw new Error(`versionBaseRaces: '${version}' is not a version this build has.`);
  const races = new Set();
  const realms = new Set();
  for (const unit of Object.values(roster)) {
    if (typeof unit.baseRace !== 'string' || !unit.baseRace) {
      throw new TypeError(`versionBaseRaces: ${version} roster unit ${JSON.stringify(unit.name)} `
        + `states base race ${JSON.stringify(unit.baseRace)}.`);
    }
    races.add(unit.baseRace);
    if (unit.baseFantastic) realms.add(unit.baseRace);
  }
  for (const [race, { realm }] of Object.entries(versionUnrosteredRaces(version))) {
    if (races.has(race)) {
      throw new Error(`versionBaseRaces: ${version} races.ini names '${race}', a roster race, `
        + 'for a race no roster unit carries.');
    }
    races.add(race);
    if (realm) realms.add(race);
  }
  if (!isModernVersion(version)) {
    for (const [race, byte] of Object.entries(DOS_RACE_BYTES)) {
      if (races.has(race)) continue;
      races.add(race);
      if (byte >= RACE_FIRST_FANTASTIC) realms.add(race);
    }
  }
  if (!races.has(DEFAULT_BASE_RACE)) {
    throw new Error(`versionBaseRaces: the ${version} roster states no '${DEFAULT_BASE_RACE}' unit, `
      + 'so the default base race is not one the version offers.');
  }
  const list = [...races].sort((x, y) => (realms.has(x) - realms.has(y))
    || (x < y ? -1 : x > y ? 1 : 0));
  _versionBaseRaces[version] = Object.freeze(list);
  return _versionBaseRaces[version];
}

// The base race a card holding `race` keeps when `version` is selected: the race itself where the
// version offers it, else its spelling in `BASE_RACE_ALIASES` where the version offers that, else
// `DEFAULT_BASE_RACE`.
function carriedBaseRace(race, version) {
  const offered = versionBaseRaces(version);
  if (offered.includes(race)) return race;
  const alias = BASE_RACE_ALIASES[race];
  return alias !== undefined && offered.includes(alias) ? alias : DEFAULT_BASE_RACE;
}
