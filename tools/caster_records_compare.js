// INSTRUMENT: CoM2 preparation records and request admissions, the engine port's beside Caster.exe's own (tools/caster_preparation_oracle.py). Read by whoever checks the CoM2 port's preparation against its binary, and by tools/combination_sweep.js.
'use strict';

// The modern counterpart of tools/oracle_compare.js. For every CoM2 fixture (or those named), each
// card is mapped onto engine state by this instrument's own reading of the card, not the port's
// translation; Caster.exe's own routines prepare it under emulation (tools/caster_oracle.py's
// protocol, with tools/caster_preparation_oracle.py's `UNITS.INI` section, experience and damage
// steps); and the records the click is made with are set field by field beside those the port's
// preparation (`prepareCards`, Calculator/caster_prepare.js) leaves, with each request's admission.
// It reports; it asserts nothing. A disagreement can come from the port, from the fixture or from
// this mapping: read each one before believing it.
//
// Compared: the whole persistent record (`BaseUnits`) and the whole calculated record (`Units`) of
// the card's unit at the click, every member but those `IGNORED` names, each array member by its
// nonzero elements; and each request's outcome: whether the port stored it and whether the game's
// admission admitted it and its cast stored anything (below).
//
// The bindings it takes from the calculator, each because an independent copy would be the port's
// own statement made twice: the request list `COM2_REQUESTS` (Calculator/control_tables.js), the
// assumed cast order the project CLAUDE.md makes a ruling, with each row's spell id, addressing and
// conversion role; the card-state readers (`abilityUiDefs`, `cardStateAbilityUiKey`,
// `abilityValueIsActive`, `unittypeIdsForVersion`); and the game's own data the generators read
// out of Caster.exe and its INI files (`COM2_UNIT_TYPES`, `COM2_INI`, `COM2_VARS`).
//
// Conventions of the mapping (each a choice, not a derivation):
//   - each card is its own spec: the project CLAUDE.md prepares each unit independently of its
//     opponent. Card a's unit is slot 1, owned by player 0; card b's is slot 2, owned by player 1,
//     after a slot-1 unit of player 0 stated `dead` and otherwise zeroed, which no unit loop reads.
//     Every unit is on plane 1 at (10, 10), the combat tile;
//   - the strategic defender is player 1 unless the Overland defender states card a's side, and
//     is then the combat's defender, the other player its attacker;
//   - a roster card is `NewUnit` of its template; a custom card is `NewUnit` of the row the
//     game's own `UNITS.INI` loader builds from a section stating only the card's keys (the
//     project CLAUDE.md's Ruling on a custom card's CoM2 unit): its special unit's type row, else
//     the first row the shipped `UNITS.INI` has none for. The keys: `Figures`, `Attack`,
//     `Defense`, `Resistance`, `HP`, `Ranged`, `Thrown`, `Firebreath`, `LightningBreath` as the
//     card states them; `Hit` and `ToDefend` 30 plus the card's To hit and To block points, the
//     loader's default of each being 30 (F273.1e.reconstruction.md); `Moves` 1 (the Ruling);
//     `Race`, the `races.ini` section of the card's race's name (`RACE_ALIASES` for the two the
//     roster spells otherwise); `Fantastic`; a ranged type's `RangedType`, the lowest
//     `RangedType.INI` id of its class (missile: `IsMissile`; boulder: neither; magic: `IsMagic`
//     but 30, the lightning bolt; magic_lightning: 30) and `Ammo` 4 (the Ruling); and each active
//     innate ability's key (`ABILITY_KEYS`), `Yes` for a key the loader reads with `booleanload`,
//     its number for one it reads as an integer, a checkbox on an integer key `CHECKBOX_VALUES`
//     (Caster's 20 mana and Transport's 1: the card states only that the key is set);
//   - a non-Fantastic unit whose Weapon is not Normal was built by `Newunitfromcity` in a city of
//     the card's player and the unit's race with Philosopher's Stone, at (20, 10) on plane 1 of 60
//     by 40 tiles, with the Weapon's ore at (21, 10) and, for Armor Orihalcon, Orihalcon at
//     (19, 10) (the city-build Ruling), and has since moved to the combat tile. A Fantastic unit
//     takes no grant, and Armor Orihalcon beside Normal weapons is no grant (the Rulings): such a
//     unit is `NewUnit`'s;
//   - the card's Level is its experience, `@Vars@ExpToLevel[level]` with Normal level 1 to Elite
//     level 4, stated after `NewUnit`, its stored level `UnitEXPToLevel`'s; its Damage Taken is
//     `Dealdamage` after the half-turns (tools/caster_preparation_oracle.py);
//   - the wizards: each card's wizard-global, retort and per-side rows on its player
//     (`GlobalEnchantments`, `Retorts`, by MASTER.CAS ids); Chaos Surge and Blazing Eyes holders
//     as players 0 upward, the other Eternal Night holders as players 2 upward, and the other Ruler
//     of Underworld holder as player 2; `GD.Maxwizards` the highest player stated, at least 1;
//     Bad Moon, Good Moon and Nature Conjunction as `GD.Events[5]`, `[4]` and `[3]` begun on turn 1;
//   - the combat city, where the globals state one (City walls other than None, or a city
//     enchantment: the project CLAUDE.md's Ruling on city context), is the oracle's city on the
//     combat tile, owned by the strategic defender, race 0 (no compared field reads it),
//     population 1000, City Walls (`BCityWalls`, 37) where City walls is not None, every segment
//     in state 2 where damaged, and the marked city enchantments (MASTER.CAS `CE…` ids) held by
//     its owner. `GD.Difficulty`, which the port does not state, is 1 (as
//     tools/caster_attack_compare.js states it);
//   - with no city, either card's Sailing makes the combat tile Ocean (land type 0), else it is
//     Grassland (the oracle's default);
//   - a marked request is a cast of its row's spell, in the request list's order: its stage is
//     overland where `spells.ini`'s `CastingLocation` is below 8 (`IsOverlandSpell`), else
//     combat, and Discipline's is the one its control names. A row addressing its own side is cast
//     by the card's player, a curse by the other player, a globals-frame row by player 0 (`global`)
//     or 1 (`defenderGlobal`). A spell targets the card's unit; a globals-frame one names its
//     caster's player-0 or own unit as the target the oracle needs for its half-turn, and is then
//     untargeted. The overland stages are the Ruling's: the overland requests that are no
//     conversion run once, and after each conversion (the Chaos Channels outcomes, Blood Lust and
//     Destiny, in the list's order) once more; then the combat requests, in the half-turns the
//     oracle assigns by caster and target. A Chaos Channels or Warp Creature outcome states its
//     draw: Chaos Channels' `Random(3)` face 0 Armor, 1 Flight, 2 Breath ($5C4288..$5C431A,
//     F346.evidence.md), Warp Creature's 0 Attack, 1 Defense, 2 Resistance ($5C8E94,
//     F250.2.combat.reconstruction.md). Where the game draws again, finding the outcome already
//     there, the spec runs again without that request, which is reported refused ("no draw
//     stands");
//   - an outcome. The port's: stored, or refused at its test (`requests`, casterRequestOutcomes).
//     The game's, of a request the stages run several times: stored where any run's admission
//     admitted it and some field its cast wrote on the target's persistent record still holds that
//     value at the click (so a store a later conversion removed, as Destiny's
//     `RemoveNormalUniteffects` does, is not in effect), or the spell is a combat global
//     (`SpellTypeGroup` 10), which writes the combat state; else the last run's refusal.
//
// The oracle's admission is the target screen alone (`ValidUnitSpellTarget`,
// `ValidCombatSpellTarget`, tools/caster_oracle.py steps 6 and 11): the Ruling's first screen,
// `SpellInvalidConditions`, which reads the literal player 0 and tests the cost the Ruling takes as
// passing, is not run. A request the port refuses there is labelled so; the game then stores it.
//
// Skipped, each with its reason: what the oracle protocol does not make (a unit a city built
// beside a combat city, since the oracle states one city; a Werewolves card's Lycanthropy conversion; a combat summon;
// the Undead marker; Animated earlier; Raise Dead and Animate Dead's returns; the received auras;
// the Wind Walking ally), a hero, and a request whose spell `spells.ini` states no
// `CastingLocation`. A fixture the port does not prepare is pending, with its reasons; one whose
// unit the port states an invalid matchup is skipped with it.
//
// Usage: node tools/caster_records_compare.js [fixtureName ...] [--all] [--json]
//   default prints disagreements and a skip census; --all prints every compared field of each.
// Requires python with unicorn on PATH (see tools/caster_oracle.py).

const { execFileSync } = require('child_process');
const path = require('path');
const { prepareRealm } = require('./preset_evaluation');
const { bindings, defaultSelectedVersion } = require('./calculator_sources');
const { layoutName } = require('./caster_attack_compare');

const VERSION = 'com2_1.05.11';
const ORACLE = path.join(__dirname, 'caster_preparation_oracle.py');
const PLAYER = { a: 0, b: 1 };
const LEVELS = { normal: 1, regular: 2, veteran: 3, elite: 4 };
const TILE = { plane: 1, x: 10, y: 10 };

// Each innate ability control's `UNITS.INI` key and how the loader reads it: `bool` by
// `booleanload`, `int` by `ReadInteger` (F273.1e.reconstruction.md, the key tables).
const ABILITY_KEYS = {
  stoningGaze: ['StoningGaze', 'int'], stoningTouch: ['StoningTouch', 'int'],
  deathGaze: ['DeathGaze', 'int'], deathTouch: ['DeathTouch', 'int'], doomGaze: ['DoomGaze', 'int'],
  createUndead: ['CreateUndead', 'bool'], lifeSteal: ['Life Steal', 'int'], poison: ['Poison', 'int'],
  holyBonus: ['HolyBonus', 'int'], resistanceToAll: ['Resistance To All', 'int'],
  exorcise: ['Exorcise', 'int'], destruction: ['Destruction', 'int'],
  armorPiercing: ['ArmorPiercing', 'bool'], largeShield: ['LargeShield', 'bool'],
  lightningResist: ['LightningResist', 'bool'], fear: ['Fear', 'bool'],
  longRange: ['LongRange', 'bool'], lucky: ['Lucky', 'bool'], coldImmunity: ['ColdImmunity', 'bool'],
  magicImmunity: ['MagicImmunity', 'bool'], deathImmunity: ['DeathImmunity', 'bool'],
  missileImmunity: ['MissileImmunity', 'bool'], merging: ['Merging', 'bool'], doom: ['Doom', 'bool'],
  negateFirstStrike: ['NegateFirstStrike', 'bool'], fireImmunity: ['FireImmunity', 'bool'],
  nonCorporeal: ['Noncorporeal', 'bool'], firstStrike: ['FirstStrike', 'bool'],
  poisonImmunity: ['PoisonImmunity', 'bool'], flying: ['Flying', 'bool'],
  stoningImmunity: ['StoningImmunity', 'bool'], illusion: ['Illusion', 'bool'],
  supernatural: ['Supernatural', 'bool'], illusionImmunity: ['IllusionImmunity', 'bool'],
  teleporting: ['Teleporting', 'bool'], immolation: ['Immolation', 'bool'],
  invisibility: ['Invisibility', 'bool'], weaponImmunity: ['WeaponImmunity', 'bool'],
  waterWalking: ['Waterwalking', 'bool'], innateWindWalking: ['Windwalking', 'bool'],
  bloodSucker: ['Bloodsucker', 'bool'], caster: ['Caster', 'int'], sailing: ['Sailing', 'bool'],
  transport: ['Transport', 'int'], wallCrusher: ['WallCrusher', 'bool'],
  amplifier: ['Amplifier', 'bool'], noHealing: ['NoHealing', 'bool'],
  createOutpost: ['CreateOutpost', 'bool'], innateDarkForce: ['DarkForce', 'bool'],
};
const CHECKBOX_VALUES = { Caster: 20, Transport: 1 };
// The card races `races.ini` names otherwise: the roster's Lizardman ("Lizardmen") and the
// generic Special units (section 14, unnamed).
const RACE_ALIASES = { Lizardman: 10, Special: 14 };
const CUSTOM_AMMO = 4;
const CUSTOM_MOVES = 1;
const LIGHTNING_RANGED_TYPE = 30;
// MASTER.CAS ids: `GEChaosSurge`, `GEBlazingEyes`, `GEEternalNight`, `GEKingOfUnderworld`.
const GE = { chaosSurge: 11, blazingEyes: 32, eternalNight: 1, kingOfUnderworld: 30 };
const HOLDERS = [['chaosSurge', GE.chaosSurge, 0], ['blazingEyes', GE.blazingEyes, 0],
  ['eternalNightOthers', GE.eternalNight, 2]];
// MASTER.CAS `EvNatureC`, `EvGoodMoon`, `EvBadMoon`.
const EVENTS = { natureConjunction: 3, goodMoon: 4, badMoon: 5 };
// MASTER.CAS `BCityWalls` and the `CE…` city enchantments the globals state.
const CITY_WALLS_BUILDING = 37;
const CITY_ENCHANTMENTS = { wallOfFire: 1, flyingFortress: 9, spellWardNature: 10,
  spellWardSorcery: 11, spellWardChaos: 12, spellWardLife: 13, spellWardDeath: 14,
  heavenlyLight: 22, wallOfDarkness: 24 };
const CITY_POPULATION = 1000;
const WALL_SEGMENTS = 12;
const DAMAGED_WALL = 2;
const DIFFICULTY = 1;
// The draws of the drawn outcomes (see the header), and Mystic Surge's: CoM2's
// `SpellMysticSurge.CAS` draws `R=RND(33)+1`, which grants nothing for R 32 (face 31), then the
// `RND(2)` of `(R=4) %AND (RND(2)=1)`, which the interpreter draws whatever R is (face 0), then
// ends its loop on `RND(100)>=70` (face 70): the outcome in which every draw is a no-op (the
// project CLAUDE.md's deviation on modern Mystic Surge's draws).
const DRAW_FACES = { ccDefense: [0], ccFlight: [1], ccFireBreath: [2], warpAttack: [0],
  warpDefense: [1], warpResist: [2], mysticSurge: [31, 0, 70] };
const COMBAT_GLOBAL_GROUP = 10;
// `@Uispell@SpellInvalidConditions`' extent ($006590A4..$006598CE), the screen the Ruling runs
// before the target screen, which the oracle protocol does not run (see the header).
const INVALID_CONDITIONS = [0x006590A4, 0x006598CE];
const OVERLAND_LOCATIONS = 8;
// The controls whose state the oracle protocol does not make (see the header).
const UNMAPPED = { combatSummoned: 'a combat summon', lesserDemon: 'a combat summon',
  undead: 'the Undead marker', animatedEarlierWay: 'Animated earlier',
  raiseDead: "Raise Dead's return", animated: "Animate Dead's return",
  enchantment_holyBonus: 'a received holy bonus', enchantment_resistanceToAll:
    'a received resistance to all', allyWindWalking: 'the Wind Walking ally' };
const WEREWOLF_TEMPLATE = 168;
// The city that built a non-Fantastic unit with a Weapon other than Normal (the project CLAUDE.md's
// city-build Ruling: Philosopher's Stone grants magic weapons, and with the ore in range Mithril,
// Adamantium or Orihalcon): MASTER.CAS `CEPhilStone` held by the card's player, and `OreMithril`,
// `OreAdamantium` or `OreOrihalcon` within its range, on a plane of 60 by 40 tiles.
const CE_PHILOSOPHERS_STONE = 27;
const WEAPON_ORES = { magic: null, mithril: 4, adamantium: 3 };
const ORE_ORIHALCON = 5;
const BUILD_CITY_TILE = { plane: 1, x: 20, y: 10 };
const WEAPON_ORE_TILE = { x: 21, y: 10 };
const ORIHALCON_TILE = { x: 19, y: 10 };
const BUILD_PLANE_SIZE = [60, 40];

// Members not compared: the name string, and the record head.
const IGNORED = new Set(['head', 'name']);

let R = null;
function useRealm({ realm, context }) {
  R = { realm, ...bindings(context, ['COM2_REQUESTS', 'COM2_UNIT_TYPES', 'COM2_INI', 'COM2_VARS',
    'abilityUiDefs', 'cardStateAbilityUiKey', 'abilityValueIsActive', 'unittypeIdsForVersion',
    'CONTROL_TABLES']) };
}

const marked = v => v !== undefined && v !== null && v !== false && v !== 'none' && v !== 0
  && v !== '0';

// The `UNITS.INI` section of custom card `card` (see the header), or { skip }.
function customSection(card) {
  const n = (key, v) => {
    const x = Number(v);
    if (!Number.isInteger(x)) throw new Error(`${key} ${v} is not an integer`);
    return x;
  };
  const m = card.modernAttacks;
  const keys = { Figures: n('figs', card.figs), Attack: n('atk', card.atk), Defense: n('def', card.def),
    Resistance: n('res', card.res), HP: n('hp', card.hp), Hit: 30 + n('hitChance', card.hitChance),
    ToDefend: 30 + n('toBlkMod', card.toBlkMod), Ranged: n('ranged', m.ranged),
    Thrown: n('thrown', m.thrown), Firebreath: n('fireBreath', m.fireBreath),
    LightningBreath: n('lightningBreath', m.lightningBreath), Moves: CUSTOM_MOVES };
  for (const field of ['toHitMod', 'hitMelee', 'hitRanged', 'hitThrown', 'hitBreath']) {
    if (Number(card[field])) return { skip: `custom card ${field} ${card[field]} (no UNITS.INI key)` };
  }
  const races = R.COM2_INI['races.ini'];
  const race = card.identity.baseRace in RACE_ALIASES ? RACE_ALIASES[card.identity.baseRace]
    : Object.keys(races).filter(id => races[id].name === card.identity.baseRace).map(Number);
  if (Array.isArray(race) && race.length !== 1) return { skip: `race ${card.identity.baseRace}` };
  keys.Race = Array.isArray(race) ? race[0] : race;
  if (m.rangedType !== 'none') {
    const table = R.COM2_INI['rangedtype.ini'];
    const cls = id => {
      const e = table[id];
      if (e.ismissile === 'Yes') return 'missile';
      if (e.ismagic !== 'Yes') return 'boulder';
      return Number(id) === LIGHTNING_RANGED_TYPE ? 'magic_lightning' : 'magic';
    };
    const id = Object.keys(table).filter(k => table[k].image !== undefined).map(Number)
      .sort((x, y) => x - y).find(k => cls(k) === m.rangedType);
    if (id === undefined) return { skip: `ranged type ${m.rangedType}` };
    keys.RangedType = id;
    keys.Ammo = CUSTOM_AMMO;
  }
  if (card.identity.baseFantastic) keys.Fantastic = true;
  for (const def of R.abilityUiDefs()) {
    if (def.source !== 'ability') continue;
    const ui = R.cardStateAbilityUiKey(def);
    const value = card.abilities[ui];
    if (!R.abilityValueIsActive(def, value, VERSION)) continue;
    if (ui in UNMAPPED) continue;
    if (!ABILITY_KEYS[ui]) return { skip: `custom ability ${ui}` };
    const [key, kind] = ABILITY_KEYS[ui];
    if (kind === 'bool') keys[key] = true;
    else keys[key] = value === true ? CHECKBOX_VALUES[key] : n(ui, value);
    if (keys[key] === undefined) return { skip: `custom ability ${ui} as a checkbox` };
  }
  const special = R.unittypeIdsForVersion(VERSION)[card.identity.specialUnit];
  return { row: Number.isInteger(special) ? special : R.COM2_UNIT_TYPES.length, keys };
}

// The card `card` on `side` as a spec unit, or { skip }.
function unitOf(card, side) {
  const id = card.identity;
  if (id.isHero) return { skip: 'a hero' };
  if (id.templateId === WEREWOLF_TEMPLATE) return { skip: "a Werewolves card (Lycanthropy's conversion)" };
  for (const [key, what] of Object.entries(UNMAPPED)) {
    if (marked(card.abilities[key])) return { skip: what };
  }
  if (!(card.level in LEVELS)) return { skip: `Level ${card.level}` };
  const unit = { owner: PLAYER[side], ...TILE,
    experience: R.COM2_VARS['@Vars@ExpToLevel'][LEVELS[card.level] - 1],
    damage: Number(card.dmg) };
  let section = null;
  if (Number.isInteger(id.templateId)) unit.type = id.templateId;
  else {
    section = customSection(card);
    if (section.skip) return section;
    unit.type = section.row;
  }
  const fields = Number.isInteger(id.templateId) ? R.COM2_UNIT_TYPES[id.templateId].fields : null;
  const sails = fields ? !!(fields.Sailing || fields.sailing) : !!section.keys.Sailing;
  const fantastic = fields ? !!(fields.Fantastic || fields.fantastic) : !!section.keys.Fantastic;
  // The city that built the unit (see the header).
  let city = null;
  if (card.weapon !== 'normal' && !fantastic) {
    if (!(card.weapon in WEAPON_ORES)) return { skip: `Weapon ${card.weapon}` };
    const ores = [];
    if (WEAPON_ORES[card.weapon] !== null) ores.push({ ...WEAPON_ORE_TILE, ore: WEAPON_ORES[card.weapon] });
    if (card.armor === 'orihalcon') ores.push({ ...ORIHALCON_TILE, ore: ORE_ORIHALCON });
    city = { owner: PLAYER[side], race: fields ? fields.race || 0 : section.keys.Race,
      ...BUILD_CITY_TILE, enchantments: { [CE_PHILOSOPHERS_STONE]: PLAYER[side] },
      plane_size: BUILD_PLANE_SIZE, ores };
    unit.built = true;
  }
  return { unit, section, sails, city };
}

// The rows of `COM2_REQUESTS` the card or globals mark, with their stage, caster and target, or
// { skip }.
function requestsOf(state, side, target, placeholder) {
  const out = [];
  const spells = R.COM2_INI['spells.ini'];
  const other = 1 - PLAYER[side];
  for (const row of R.COM2_REQUESTS) {
    const global = ['global', 'defenderGlobal'].includes(row.addresses);
    const value = global ? state.globals[row.key] : state[side].abilities[row.key];
    if (!marked(value)) continue;
    const spell = spells[row.spell];
    if (!spell || spell.castinglocation === undefined) {
      return { skip: `spell ${row.spell} (${row.key}) states no CastingLocation` };
    }
    const stage = row.key === 'discipline' ? (value === 'combat' ? 'combat' : 'overland')
      : Number(spell.castinglocation) < OVERLAND_LOCATIONS ? 'overland' : 'combat';
    const caster = row.addresses === 'own' ? PLAYER[side] : row.addresses === 'enemy' ? other
      : row.addresses === 'global' ? 0 : 1;
    const request = { spell: row.spell, stage, caster,
      target: row.addresses === 'global' ? placeholder : target };
    if (row.key in DRAW_FACES) request.draws = [...DRAW_FACES[row.key]];
    out.push({ key: row.key, side: global ? null : side, conversion: row.conversion,
      untargeted: Number(spell.spelltypegroup) === COMBAT_GLOBAL_GROUP || global, request });
  }
  return { requests: out };
}

// The staged request list (see the header): the overland requests that are no conversion, then
// each conversion followed by them again, then the combat requests.
function staged(requests) {
  const overland = requests.filter(r => r.request.stage === 'overland');
  const plain = overland.filter(r => !r.conversion);
  const out = [...plain];
  for (const conversion of overland.filter(r => r.conversion)) out.push(conversion, ...plain);
  out.push(...requests.filter(r => r.request.stage === 'combat'));
  return out.map(r => ({ ...r, request: { ...r.request } }));
}

// The spec of card `side` of fixture state `state`, with its request list, or { skip }.
function specOf(state, side) {
  const g = state.globals;
  const mine = unitOf(state[side], side);
  if (mine.skip) return mine;
  const otherSide = side === 'a' ? 'b' : 'a';
  const theirs = unitOf(state[otherSide], otherSide);
  const units = side === 'a' ? [mine.unit]
    : [{ owner: 0, ...TILE, record: { dead: 1 } }, mine.unit];
  const target = units.length - 1;
  const req = requestsOf(state, side, target, 0);
  if (req.skip) return req;
  const players = new Map();
  const hold = (p, kind, index) => {
    if (!players.has(p)) players.set(p, { retorts: {}, global_enchantments: {} });
    players.get(p)[kind][index] = 1;
  };
  const table = R.CONTROL_TABLES[VERSION];
  for (const s of ['a', 'b']) {
    for (const row of table) {
      if (row.kind === 'wizardGlobal' && state[s].abilities[row.key] === true) {
        hold(PLAYER[s], 'global_enchantments', row.index);
      } else if (row.kind === 'retort' && state[s].abilities[row.key] === true) {
        hold(PLAYER[s], 'retorts', row.index);
      } else if (row.kind === 'perSide' && g.perSide[s][row.key]) {
        hold(PLAYER[s], 'global_enchantments', row.index);
      }
    }
  }
  for (const [field, index, first] of HOLDERS) {
    for (let k = 0; k < Number(g[field] || 0); k++) hold(first + k, 'global_enchantments', index);
  }
  if (g.rulerOfUnderworldOther) hold(2, 'global_enchantments', GE.kingOfUnderworld);
  const wizards = Object.fromEntries([...players].map(([p, w]) => [String(p), w]));
  const game = { Maxwizards: Math.max(1, ...players.keys()) };
  for (const [field, k] of Object.entries(EVENTS)) if (g[field]) game[`Events[${k}].startturn`] = 1;
  const defender = g.strategicDefender === 'a' ? 0 : 1;
  const combat = { attacker: 1 - defender, defender, ...TILE };
  const spec = { wizards, game, units, combat,
    requests: staged(req.requests).map(r => r.request) };
  const enchantments = Object.keys(CITY_ENCHANTMENTS).filter(key => g[key]);
  if (g.cityWalls !== 'none' || enchantments.length) {
    spec.city = { owner: defender, race: 0, ...TILE,
      buildings: g.cityWalls !== 'none' ? { [CITY_WALLS_BUILDING]: 1 } : {},
      enchantments: Object.fromEntries(enchantments.map(key => [CITY_ENCHANTMENTS[key], defender])),
      fields: { Population: CITY_POPULATION } };
    spec.difficulty = DIFFICULTY;
    if (g.cityWalls === 'damaged') {
      combat.wall_states = Object.fromEntries(Array.from({ length: WALL_SEGMENTS },
        (_, k) => [k + 1, DAMAGED_WALL]));
    }
  } else if (mine.sails || (!theirs.skip && theirs.sails)) {
    spec.tiles = [{ ...TILE, land_type: 0 }];
  }
  if (mine.section) spec.units_ini = { [mine.section.row]: mine.section.keys };
  if (mine.city) {
    if (spec.city) return { skip: 'a unit a city built, beside a combat city (the oracle states one city)' };
    spec.build_city = mine.city;
  }
  return { spec, requests: staged(req.requests), slot: target };
}

function runOracle(specs) {
  if (!specs.length) return [];
  return JSON.parse(execFileSync('python', [ORACLE, '-'], { input: JSON.stringify(specs),
    maxBuffer: 1 << 30 }).toString());
}

// A record as the oracle names its members: each member by its layout name, an array as its
// 1-based nonzero elements.
function oracleShape(record) {
  const out = {};
  for (const [key, value] of Object.entries(record)) {
    const name = layoutName(key);
    if (name === null || IGNORED.has(key)) continue;
    if (Array.isArray(value)) {
      const e = {};
      value.forEach((v, k) => { if (v) e[k + 1] = Number(v); });
      out[name] = e;
    } else out[name] = typeof value === 'boolean' ? Number(value) : value;
  }
  return out;
}

function compareRecord(which, port, engine) {
  const rows = [];
  const p = oracleShape(port);
  for (const [name, value] of Object.entries(p)) {
    let e = engine[name];
    if (e === undefined) { rows.push({ what: `${which}.${name}`, port: value, engine: 'absent', ok: false }); continue; }
    if (typeof value === 'object') {
      e = Object.fromEntries(Object.entries(e).map(([k, v]) => [k, Number(v)]));
      const ok = JSON.stringify(Object.entries(value).sort()) === JSON.stringify(Object.entries(e).sort());
      rows.push({ what: `${which}.${name}`, port: JSON.stringify(value), engine: JSON.stringify(e), ok });
    } else rows.push({ what: `${which}.${name}`, port: value, engine: e, ok: value === e });
  }
  return rows;
}

// Each request's outcome, the port's beside the game's (see the header).
function compareCasts(portRequests, requests, casts, dropped, final) {
  const byKey = new Map();
  requests.forEach((r, k) => {
    const id = `${r.key} ${r.side}`;
    if (!byKey.has(id)) byKey.set(id, { r, runs: [] });
    const cast = casts.find(c => c.request === k);
    if (cast) byKey.get(id).runs.push(cast);
  });
  for (const r of dropped) {
    const id = `${r.key} ${r.side}`;
    if (!byKey.has(id)) byKey.set(id, { r, runs: [] });
    byKey.get(id).dropped = true;
  }
  return [...byKey.values()].map(({ r, runs, dropped: noDraw }) => {
    const port = portRequests.find(q => q.key === r.key && q.side === r.side);
    const stored = runs.find(c => !c.refused && (r.untargeted || persists(c, final)));
    const last = runs[runs.length - 1];
    const engine = stored ? 'stored' : noDraw ? 'refused: no draw stands'
      : !last ? 'not run' : last.refused ? `refused: ${last.refused}` : 'admitted, stored nothing';
    const unscreened = port && port.refused >= INVALID_CONDITIONS[0]
      && port.refused < INVALID_CONDITIONS[1];
    const portText = !port ? 'not reached' : port.stored ? 'stored'
      : port.ruledOut ? 'ruled out' : `refused at $${port.refused.toString(16).toUpperCase()}`
        + (unscreened ? ' (SpellInvalidConditions, which the oracle does not run)' : '');
    return { what: `request ${r.key}${r.side ? ` on ${r.side}` : ' (global)'}`, port: portText,
      engine, ok: !!port && !!port.stored === !!stored };
  });
}

// Whether a store of cast `cast` on the target's persistent record still holds in the final
// record `final`: some field, or array element, it changed holds the value it wrote.
function persists(cast, final) {
  return Object.entries(cast.target_base_writes || {}).some(([field, [before, after]]) => {
    if (after === null || typeof after !== 'object') return final[field] === after;
    const b = before || {};
    return Object.keys({ ...b, ...after }).some(k => (b[k] || 0) !== (after[k] || 0)
      && ((final[field] || {})[k] || 0) === (after[k] || 0));
  });
}

// A draw-exhaustion halt in a drawn request: the request index, or -1.
function noDrawRequest(result, requests) {
  if (!/the request states no draw/.test(result.error || '')) return -1;
  const last = result.casts[result.casts.length - 1];
  return last && 'request' in last && requests[last.request].request.draws ? last.request : -1;
}

// The fixtures `names` of the realm's corpus, each card mapped, run through the oracle and set
// beside the port's preparation: { report, skipped, pending }.
function compareFixtures(realm, names) {
  const jobs = [];
  const skipped = {};
  const pending = [];
  const skip = (why, name) => (skipped[why] = skipped[why] || []).push(name);
  for (const name of names) {
    const state = realm.presetToCardState(name, realm.PRESETS[name]);
    if (state.globals.version !== VERSION) throw new Error(`${name} is not ${VERSION}`);
    const prepared = realm.engineRoutines(VERSION).prepareCards(state.a, state.b, state.globals);
    const unsupported = [...new Set([prepared.a, prepared.b].flatMap(p => p.unsupported || []))];
    if (unsupported.length) { pending.push({ name, reasons: unsupported }); continue; }
    const invalid = [prepared.a, prepared.b].flatMap(p => p.invalid || []);
    if (invalid.length) { skip(`invalid matchup: ${invalid.map(x => x.reason || JSON.stringify(x)).join('; ')}`, name); continue; }
    const made = ['a', 'b'].map(side => specOf(state, side));
    const bad = made.find(m => m.skip);
    if (bad) { skip(bad.skip, name); continue; }
    jobs.push({ name, prepared, made: made.map(m => ({ ...m, dropped: [] })) });
  }
  let pendingRuns = jobs.flatMap(job => job.made.map(m => ({ job, m })));
  const results = new Map();
  // A spec whose drawn request finds no draw standing runs again without it.
  for (let round = 0; pendingRuns.length; round++) {
    const out = runOracle(pendingRuns.map(({ m }) => m.spec));
    const again = [];
    pendingRuns.forEach((run, i) => {
      const k = noDrawRequest(out[i], run.m.requests);
      if (k < 0 || round > 6) { results.set(run.m, out[i]); return; }
      const r = run.m.requests[k];
      run.m.dropped.push(r);
      const keep = (q) => !(q.key === r.key && q.side === r.side);
      run.m.requests = run.m.requests.filter(keep);
      run.m.spec = { ...run.m.spec, requests: run.m.requests.map(q => q.request) };
      again.push(run);
    });
    pendingRuns = again;
  }
  const report = [];
  for (const job of jobs) {
    const sides = {};
    let error = null;
    ['a', 'b'].forEach((side, k) => {
      const m = job.made[k];
      const res = results.get(m);
      if (res.error) { error = `${side}: ${res.error}`; return; }
      const engine = res.units[m.slot];
      const p = job.prepared[side];
      sides[side] = [...compareRecord('BaseUnits', p.state.BaseUnits[k], engine.base),
        ...compareRecord('Units', p.state.Units[k], engine.calculated)];
      const casts = compareCasts(p.requests, m.requests, res.casts, m.dropped, engine.base);
      if (casts.length) sides[`${side} casts`] = casts;
    });
    if (error) { report.push({ name: job.name, error }); continue; }
    report.push({ name: job.name, sides,
      agree: Object.values(sides).every(rows => rows.every(r => r.ok)) });
  }
  return { report, skipped, pending };
}

function main() {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const asJson = args.includes('--json');
  const only = args.filter(a => !a.startsWith('--'));
  const prepared = prepareRealm(defaultSelectedVersion());
  useRealm(prepared);
  const { realm } = prepared;
  const names = Object.keys(realm.PRESETS).filter(n => realm.PRESETS[n].version === VERSION
    && (!only.length || only.includes(n)));
  const t0 = Date.now();
  const { report, skipped, pending } = compareFixtures(realm, names);
  if (asJson) { console.log(JSON.stringify({ report, skipped, pending }, null, 1)); return; }
  const compared = report.filter(r => r.sides);
  const errors = report.filter(r => r.error);
  console.log(`${VERSION} fixtures: ${names.length}; compared ${compared.length}; agree `
    + `${compared.filter(r => r.agree).length}; disagree ${compared.filter(r => !r.agree).length}; `
    + `oracle errors ${errors.length}; pending ${pending.length}; skipped by the mapping `
    + `${Object.values(skipped).flat().length}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  for (const r of errors) console.log(`\n${r.name}: ORACLE ERROR ${r.error}`);
  for (const r of compared) {
    if (r.agree && !all) continue;
    console.log(`\n${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}`);
    for (const [side, rows] of Object.entries(r.sides)) {
      const shown = all ? rows : rows.filter(x => !x.ok);
      if (shown.length) {
        console.log(`  ${side}: ` + shown.map(x => `${x.what} port ${x.port} engine ${x.engine}`
          + (x.ok ? '' : ' <<')).join('; '));
      }
    }
  }
  if (pending.length) {
    console.log('\npending, by unsupported input:');
    const census = {};
    for (const p of pending) for (const why of p.reasons) census[why] = (census[why] || 0) + 1;
    for (const [why, n] of Object.entries(census).sort((x, y) => y[1] - x[1])) console.log(`  ${n}  ${why}`);
  }
  if (Object.keys(skipped).length) {
    console.log('\nskipped by the mapping, by first unmapped feature:');
    for (const [why, list] of Object.entries(skipped).sort((x, y) => y[1].length - x[1].length)) {
      console.log(`  ${list.length}  ${why}`);
    }
  }
}

module.exports = { useRealm, compareFixtures };

if (require.main === module) main();
