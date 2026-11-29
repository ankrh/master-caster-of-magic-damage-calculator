// INSTRUMENT: combination sweep (MoM 1.31, MoM CP 1.60, CoM 1, CoM2, Warlord), seeded cases that mark many effects at once, each compared with the build's executable: a DOS build's by both DOS instruments, CoM2's and Warlord's by both Caster instruments. Read by whoever runs a sweep row (F792, F821, F861, F923) and diagnoses its disagreements.
'use strict';

// Each case is a fixture-shaped object (the preset applier's input, `presetToCardState`) added
// to the realm's in-memory corpus under a generated name, never to the corpus files. It is then
// compared as a fixture of the build --version names is: its records and admissions by
// tools/oracle_compare.js (`compareFixtures`), and its attack distributions and click verdict by tools/attack_compare.js
// (`compareFixture`, auto mode, enumeration bounded by --seconds, then sampled --samples times
// with --oracle-seed as its --seed, that tool's defaults where not given, save CoM2's samples).
// A CoM2 or Warlord case's records and admissions are compared by tools/caster_records_compare.js
// (`compareFixtures`), and its click by tools/caster_attack_compare.js (`compareFixture`, the same
// options): the click stated to Caster.exe with the records the port's preparation leaves, and the
// records the click leaves.
//
// Every case's card is also compared with the matrix's cell on the same prepared pair
// (`matrixAgreement`, tools/preset_evaluation.js, solved with no deadline): the cell's means are
// the expectations of the card's totals, or the cell refuses with the card's statement. A cell the
// solve sampled is reported, not compared. --matrix-only runs that comparison alone, with no
// executable.
//
// The marks are the build's control table's rows (`CONTROL_TABLES`): on each side its requests,
// curses included, its mutation, wizard globals, retort, received bonuses, ally and summon rows,
// and on a custom side its innate abilities and DOS special flags; in CoM2, whose panel rows are all
// of one kind, a row the roster record states is a custom side's innate ability and the others are
// the card's own, a select row (Discipline, Undead earlier) a mark per value; Warlord's as CoM2's,
// with its ally, home race, square, summon square, dice and creation-city rows read the same way
// (a select a mark per value, a number its strength, NUM_ABILITIES); in the globals, the global
// requests and settings, each select setting by value, each number setting NUM_GLOBALS names by
// value, and each side's City position by value. A side is a non-hero roster unit or a custom
// unit with random numbers, a Level the support table ports, Weapon and Damage Taken. A CoM2
// custom unit draws its To hit, To block and one of the modern attack channels, and a numeric
// innate ability its strength (NUM_ABILITIES).
//
// Two kinds of case, in this order:
//   - covering: each is the best of CANDIDATES random cases, each starting from a pair of marks no
//     earlier case marked together, by how many such pairs it adds (the AETG greedy
//     construction), so a long enough run marks every pair together in some case. The summary
//     reports the share covered;
//   - heavy: random cases with HEAVY_MARKS marks.
// Each case draws these shares once, before its candidates compete:
//   --roster-share (default 0.5): the share of sides that are roster units, the least used first;
//   --ranged-share, where given: the share of cases whose click is ranged, made by an attacker
//     with a ranged attack the control can click with, at distance 2..MAX_DISTANCE or, at the
//     share ADJACENT_SHOT, 1; the Ranged attack control is then no mark;
//   --city-share, where given: the share of cases with a city on the square, stated by at least
//     one city mark; the others carry no city mark and no City position.
// A mark the case's other marks make meaningless (a City position with no city, a curse the
// engine refuses) is still marked: the comparison covers the refusal too.
//
// A case the applier refuses is reported as invalid, with its reason. The run stops starting new
// cases once --hours has passed; a case in flight finishes. Cases, results and the summary are
// written to --out (default ~/.cache/dos-combination-sweep/<version>/seed-<seed>, for CoM2 and
// Warlord ~/.cache/caster-combination-sweep/<version>/seed-<seed>); the attack
// oracle's cache (attack_compare.js) makes a rerun of the same seed resume.
//
// A sampled attack comparison flags any bin past its limit, so over many sampled cases a few
// agreeing ones are flagged by chance. A sampled attack disagreement is therefore sampled once
// more with another oracle seed (RECHECK_SEEDS), and the case disagrees only if that sample
// disagrees too; the summary counts the cases re-sampled and those the second sample cleared.
//
// --focus NAME (FOCUS_SETS) restricts the covered combinations to that set's marks, --strength
// at a time (2, pairs, or 3, triples): each side draws --side-marks of them and then
// --background-marks of the others, which are not counted; a custom side then has several
// figures and, at the share FOCUS_ATTACKS, a thrown, breath or gaze attack. --fragile-share is the
// share of sides that keep at most FRAGILE_LEFT of their total HP.
//
// --anchor NAME (ANCHOR_SETS) restricts the covered combinations to those with at least one mark
// of that set's keys present in the version; the marks are drawn as without it, each covering
// candidate starting from an uncovered anchored combination. With --focus, the covered combinations
// are those of the focus marks with an anchor among them. The summary then reports anchored
// combinations.
//
// --exclude KEY,KEY... leaves those control keys out of the marks altogether (Warlord's Gods Play
// Dices flag and ally controls, say, which the attack instrument skips).
//
// --roster-unit NAME deals that non-hero roster unit on the share --roster-unit-share (default 0.5)
// of sides, drawn per case before the other unit draws; an attacker making a ranged click it cannot
// make is drawn as usual. The summary reports how many sides it was dealt on. Without it, no draw is
// made for it.
//
// --replay DIR runs DIR/cases.json's cases as stored instead of generating any, and writes to
// --out, by default DIR (its cases.json is then left as it is). The generation options are
// ignored; --focus, --anchor and --strength still choose the combinations the coverage line counts
// over the stored marks against today's marks, and the stored mark ids the version no longer offers
// are listed. With --plan it states each case to the applier and reports those it refuses.
//
// --plan generates the cases and prints the coverage after each tenth of them, without
// running any; with --out, it also writes cases.json there.
//
// Usage: node tools/combination_sweep.js
//          --version mom_1.31|mom_cp_1.60.00|com_6.08|com2_1.05.11|com2_warlord_1.5.12.9
//          [--seed N] [--cases N] [--heavy N] [--hours H]
//          [--seconds S] [--samples N] [--oracle-seed S] [--roster-share X] [--ranged-share X]
//          [--city-share X]
//          [--side-marks LO,HI] [--global-marks LO,HI] [--focus NAME] [--strength 2|3]
//          [--background-marks LO,HI] [--fragile-share X] [--anchor NAME]
//          [--roster-unit NAME [--roster-unit-share X]] [--exclude KEY,...] [--replay DIR] [--out DIR]
//          [--cache DIR | --no-cache] [--plan] [--matrix-only]
// Requires python with unicorn on PATH (see tools/oracle.py), and for CoM2 and Warlord numpy
// (tools/caster_attack_oracle.py).

const fs = require('fs');
const os = require('os');
const path = require('path');
const { prepareRealm, resolvePreset, matrixAgreement } = require('./preset_evaluation');
const { bindings } = require('./calculator_sources');
const { versionOption, useRealm, compareFixtures } = require('./oracle_compare');
const { compareFixture } = require('./attack_compare');
const casterAttack = require('./caster_attack_compare');
const casterRecords = require('./caster_records_compare');

// The oracle seeds a sampled disagreement is re-sampled with: the first that is not the run's.
const RECHECK_SEEDS = ['1', '2'];

const CANDIDATES = 30;            // covering: random candidates per case
const COVER_MARKS = [7, 10];      // covering: marks per side, inclusive range (--side-marks)
const COVER_GLOBALS = [1, 3];     // covering: global marks (--global-marks)
const HEAVY_MARKS = [8, 15];      // heavy: marks in all
const RECEIVED_BONUSES = [1, 2, 3, 5, 10];
const CUSTOM_RANGES = { figs: [1, 8], atk: [0, 10], def: [0, 8], res: [0, 10], hp: [1, 12],
  rtb: [1, 8] };
const TO_HIT = [-20, -10, 0, 10, 20, 30];
const MAX_DISTANCE = 6;
// CoM2 and Warlord: the Ranged attack distance offers 3, which states 1 to 3, up to 9 (`fields.js`).
const MIN_DISTANCE_COM2 = 3;
const MAX_DISTANCE_COM2 = 9;
const ADJACENT_SHOT = 0.15;       // --ranged-share: the share of ranged clicks made at the nearest distance
// A roster unit's ranged attack the Ranged attack control can click with (`units_mom.js`).
const CLICK_RANGED = /^(Missile|Boulder|Magic)/;
const TWINNED = new Set();        // innate keys a request control shares (`main`)
// --focus: named sets of control keys. `dynamic` holds the mechanics that change a unit during
// the attack (strike order, repeats, riders, heals, counters, walls) and the immunities and
// resistance changes that gate them.
const FOCUS_SETS = {
  dynamic: new Set(['firstStrike', 'negateFirstStrike', 'immolation', 'fear', 'createUndead',
    'armorPiercing', 'destruction', 'dispelEvil', 'fireImmunity', 'stoningImmunity',
    'deathImmunity', 'poisonImmunity', 'magicImmunity', 'weaponImmunity', 'lifeSteal', 'poison',
    'stoningTouch', 'deathTouch', 'undead', 'haste', 'enchantment_immolation', 'enchantment_fear',
    'webbed', 'blackSleep', 'ccFireBreath', 'resistMagic', 'blackPrayer', 'wraithForm',
    'cityWalls', 'wallOfFire']),
  // CoM 1's: `dynamic`'s mechanics under CoM 1's keys (Exorcise for Dispel Evil, no Black
  // Channels), with CoM 1's own that change a unit during the attack or gate it (Doom, Terror,
  // Lionheart, Exaltation) and its conversions (Animated earlier, Raise Dead, Animate Dead, Blood
  // Lust).
  dynamicCom1: new Set(['firstStrike', 'negateFirstStrike', 'immolation', 'fear', 'createUndead',
    'armorPiercing', 'destruction', 'exorcise', 'doom', 'fireImmunity', 'stoningImmunity',
    'deathImmunity', 'poisonImmunity', 'magicImmunity', 'weaponImmunity', 'lifeSteal', 'poison',
    'stoningTouch', 'deathTouch', 'undead', 'haste', 'enchantment_immolation', 'enchantment_fear',
    'webbed', 'blackSleep', 'ccFireBreath', 'resistMagic', 'blackPrayer', 'wraithForm', 'terror',
    'lionheart', 'exaltation', 'animatedEarlier', 'raiseDead', 'animated', 'bloodLust',
    'cityWalls', 'wallOfFire']),
  // CoM2's: `dynamicCom1`'s under CoM2's keys, with the gazes, the other immunities and the
  // controls that gate the attack's rolls (Lucky, Destiny, Charm of Life, Illusion, Invisibility,
  // True Sight, Dark Force, Supernatural).
  dynamicCom2: new Set(['firstStrike', 'negateFirstStrike', 'immolation', 'fear', 'createUndead',
    'armorPiercing', 'destruction', 'exorcise', 'doom', 'fireImmunity', 'stoningImmunity',
    'deathImmunity', 'poisonImmunity', 'magicImmunity', 'weaponImmunity', 'missileImmunity',
    'illusionImmunity', 'lifeSteal', 'poison', 'stoningTouch', 'deathTouch', 'deathGaze',
    'stoningGaze', 'undeadEarlier', 'haste', 'enchantment_immolation', 'enchantment_fear', 'webbed',
    'blackSleep', 'ccFireBreath', 'resistMagic', 'blackPrayer', 'wraithForm', 'terror',
    'lionheart', 'exaltation', 'raiseDead', 'animated', 'bloodLust', 'cityWalls', 'wallOfFire',
    'invisibility', 'trueSight', 'lucky', 'destiny', 'charmOfLife', 'illusion', 'innateDarkForce',
    'supernatural']),
  // Warlord's: `dynamicCom2`'s that Warlord offers (not Destiny), with Warlord's own that change a
  // unit during the attack or gate it, and its conversions.
  dynamicWarlord: new Set(['firstStrike', 'negateFirstStrike', 'immolation', 'fear', 'createUndead',
    'armorPiercing', 'destruction', 'exorcise', 'doom', 'fireImmunity', 'stoningImmunity',
    'deathImmunity', 'poisonImmunity', 'magicImmunity', 'weaponImmunity', 'missileImmunity',
    'illusionImmunity', 'lifeSteal', 'poison', 'stoningTouch', 'deathTouch', 'deathGaze',
    'stoningGaze', 'undeadEarlier', 'haste', 'enchantment_immolation', 'enchantment_fear', 'webbed',
    'blackSleep', 'ccFireBreath', 'resistMagic', 'blackPrayer', 'wraithForm', 'terror',
    'lionheart', 'exaltation', 'raiseDead', 'animated', 'bloodLust', 'cityWalls', 'wallOfFire',
    'invisibility', 'trueSight', 'lucky', 'charmOfLife', 'illusion', 'innateDarkForce',
    'supernatural', 'rage', 'zeal', 'berserkWarlord', 'hierophany', 'revenant', 'vampirism',
    'shadowStrike', 'venom', 'rust', 'blazeOfGlory', 'fieryFury', 'soulFlay', 'divineProtection',
    'luckyStar', 'apotheosis', 'spiritLink']),
};
// --anchor: named sets of control keys, any of which a covered combination must contain.
// `newControls`: Eternal Night, Mass Invisibility, Flying Fortress, Wind Walking, Ally has Wind Walking.
const ANCHOR_SETS = {
  // `sailing`: a card's Sailing, which with no city states a water combat; with --city-share 0.
  sailing: new Set(['sailing']),
  newControls: new Set(['eternalNightHeld', 'massInvisibility', 'flyingFortress', 'windWalking',
    'allyWindWalking']),
  // `com1New`: the controls CoM 1 offers and neither MoM 1.31 nor CP 1.60 does.
  com1New: new Set(['doom', 'exorcise', 'caster', 'combatSummoned', 'demonNoGrant', 'endurance',
    'bloodLust', 'landLinking', 'focusMagic', 'spellLock', 'animatedEarlier', 'raiseDead',
    'animated', 'mysticSurge', 'exaltation', 'blazingMarch', 'supremeLight', 'terror',
    'survivalInstinct', 'tactician', 'guardian', 'eternalNight', 'chaosSurge', 'eternalNightOthers', 'badMoon',
    'natureConjunction', 'spellWardNature', 'spellWardSorcery', 'spellWardChaos',
    'spellWardLife', 'spellWardDeath', 'strategicDefender']),
};
// --anchor: sets derived from the control tables. `warlordNew`: the controls Warlord offers and
// CoM2 does not.
const DERIVED_ANCHORS = {
  warlordNew: core => {
    const com2 = new Set(core.CONTROL_TABLES['com2_1.05.11'].map(row => row.key));
    return new Set(core.CONTROL_TABLES[core.version].map(row => row.key).filter(k => !com2.has(k)));
  },
};
// The number globals the sweep draws, each a mark per value: CoM 1's holder counts, Chaos Surge
// 1..5 (CLAUDE.md, *Rulings*: "how many players hold Chaos Surge, 0 to 5") and Eternal Night's other
// holders 1..3 (its field's range).
// CoM2's, each 1..3 of its wider counts (CLAUDE.md, *Rulings*: 0 to 14, others 0 to 12).
const NUM_GLOBALS_BY_VERSION = {
  'com2_1.05.11': { chaosSurge: [1, 3], blazingEyes: [1, 3], eternalNightOthers: [1, 3] },
  // Warlord's: CoM2's, its Hurricane holders 1..2 (its field's range) and the combat city's unrest,
  // which states Gospel of Evangelism where nonzero (`fields.js`), 1..5.
  'com2_warlord_1.5.12.9': { chaosSurge: [1, 3], blazingEyes: [1, 3], eternalNightOthers: [1, 3],
    hurricaneHolders: [1, 2], gospelOfEvangelism: [1, 5] },
};
const NUM_GLOBALS_DOS = { chaosSurge: [1, 5], eternalNightOthers: [1, 3] };
// CoM2: a numeric ability's strength, by control type: a `numcheck` (the touches and gazes, Life
// Steal, Exorcise, Destruction) its resistance modifier, a `num` (Poison, Doom Gaze, Holy Bonus,
// Resistance to All) its strength.
const NUM_ABILITIES = { numcheck: [-5, 0], num: [1, 5] };
const MODERN_CHANNELS = ['thrown', 'fireBreath', 'lightningBreath'];
const MODERN_CHANNEL_TYPE = { thrown: 'thrown', fireBreath: 'fire', lightningBreath: 'lightning' };
const MODERN_RANGED_TYPES = ['missile', 'boulder', 'magic', 'magic_lightning'];
const TO_BLOCK = [-10, 0, 0, 10, 20];
const FOCUS_ATTACKS = 0.6;        // --focus: a custom side's share with a thrown, breath or gaze
const FRAGILE_LEFT = 0.3;         // --fragile-share: the most of its total HP a fragile side keeps

function option(args, name, fallback) {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
}

// mulberry32: a seeded generator of floats in [0, 1).
function generator(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The marks a case can carry, from the version's control table: { id, side, key, kind, value }.
// `side` is 'a', 'b' or null for the globals; `customOnly` marks those a roster side cannot state.
function markUniverse(core) {
  const marks = [];
  for (const row of core.CONTROL_TABLES[core.version]) {
    // CoM2's ability, summon and request rows, and Warlord's besides them its ally, home race,
    // square, summon square, dice and creation-city rows: an innate ability where the roster record
    // states the row, the card's own otherwise; a select row's mark is one of its values, a numeric
    // row's carries its type.
    if (core.modern && (['unitsIni', 'summon', 'request'].includes(row.kind) || core.warlord
      && ['ally', 'homeRace', 'square', 'summonSquare', 'dice', 'creationCity'].includes(row.kind))) {
      const def = core.abilityUiDefs().find(d => core.cardStateAbilityUiKey(d) === row.key);
      if (!def) throw new Error(`markUniverse: no ability control ${row.key}`);
      const customOnly = core.rosterRecordStatesAbility(def, core.version);
      for (const side of ['a', 'b']) {
        if (def.type === 'select') {
          for (const [value] of def.options.slice(1)) {
            marks.push({ id: `${side}.${row.key}=${value}`, side, key: row.key, kind: 'panel', value,
              customOnly });
          }
        } else {
          marks.push({ id: `${side}.${row.key}`, side, key: row.key, kind: 'panel', customOnly,
            numeric: def.type === 'bool' ? undefined : def.type });
        }
      }
      continue;
    }
    if (['request', 'mutation', 'wizardGlobal', 'retort', 'wizardData', 'research',
      'receivedBonus', 'ally', 'summon', 'perSide', 'innate', 'specialFlag'].includes(row.kind)) {
      for (const side of ['a', 'b']) {
        marks.push({ id: `${side}.${row.key}`, side, key: row.key, kind: row.kind,
          customOnly: row.kind === 'innate' || row.kind === 'specialFlag' });
      }
    } else if (row.kind === 'globalRequest' || row.kind === 'global') {
      if (row.key === 'rangedDist') continue;            // drawn with rangedCheck
      const field = core.globalField(row.key);
      // `city`: 'states' for a mark that states a city on the square (`GLOBAL_FIELDS`' city rows).
      const city = field.city ? 'states' : undefined;
      if (field.type === 'bool') {
        marks.push({ id: `g.${row.key}`, side: null, key: row.key, kind: row.kind, value: true, city });
      } else if (field.type === 'select') {
        const off = core.fieldValues(field, core.version)[0];
        for (const value of core.fieldValues(field, core.version).filter(v => v !== off)) {
          marks.push({ id: `g.${row.key}=${value}`, side: null, key: row.key, kind: row.kind, value,
            city });
        }
      } else if (field.type === 'num' && core.numGlobals[row.key]) {
        const [lo, hi] = core.numGlobals[row.key];
        if (lo < Math.max(1, field.min ?? 0) || hi > (field.max ?? Infinity)) {
          throw new Error(`markUniverse: NUM_GLOBALS ${row.key} ${lo}..${hi} is outside its field`);
        }
        for (let value = lo; value <= hi; value++) {
          marks.push({ id: `g.${row.key}=${value}`, side: null, key: row.key, kind: row.kind, value,
            city });
        }
      } else {
        throw new Error(`markUniverse: global ${row.key} is a ${field.type} control the sweep `
          + 'does not draw');
      }
    }
  }
  const position = core.cardField('cityPosition');
  for (const value of core.fieldValues(position).slice(1)) {
    for (const side of ['a', 'b']) {
      marks.push({ id: `${side}.cityPosition=${value}`, side, key: 'cityPosition', kind: 'position',
        value, city: 'position' });
    }
  }
  return marks;
}

const int = (rand, [lo, hi]) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = (rand, list) => list[Math.floor(rand() * list.length)];

// A side's unit: with `roster`, { unitName } for the least used roster unit so far (`draw.usage`);
// otherwise a custom card's numbers. With `ranged`, a unit the
// Ranged attack control can click with: a roster unit with a missile, boulder or magic ranged
// attack, or a custom card with one of those types.
// With `pinned`, the roster unit --roster-unit names.
function drawUnit(rand, core, draw, ranged, roster, pinned = false) {
  // The Levels the build's support table ports (`DOS_SUPPORT_TABLES`; CoM2's `casterSupportTable`,
  // which also names its Weapon and Armor values).
  const table = core.supportTable(core.version);
  const ported = table.level;
  const levels = core.fieldValues(core.cardField('level'), core.version).filter(l => l in ported);
  const weapons = core.modern ? table.weapon : core.fieldValues(core.cardField('weapon'));
  const unit = { level: pick(rand, levels), weapon: pick(rand, weapons) };
  // The Armor values the table ports, drawn only where it ports more than Normal (CoM 1's
  // Orihalcon), so that the other builds' draws are unchanged.
  const armors = table.armor;
  unit.armor = armors.length > 1 ? pick(rand, armors) : 'normal';
  if (pinned) {
    unit.unitName = draw.rosterUnit.name;
    unit.total = draw.rosterUnit.figures * draw.rosterUnit.hp;
  } else if (roster) {
    const deck = ranged ? core.rangedRoster : core.roster;
    const least = Math.min(...deck.map(u => draw.usage.get(u.name) || 0));
    const record = pick(rand, deck.filter(u => (draw.usage.get(u.name) || 0) === least));
    unit.unitName = record.name;
    unit.total = record.figures * record.hp;
  } else if (core.modern) {
    for (const [key, range] of Object.entries(CUSTOM_RANGES)) {
      if (key !== 'rtb') unit[key] = int(rand, range);
    }
    if (draw.focus) unit.figs = int(rand, [2, CUSTOM_RANGES.figs[1]]);
    unit.hitChance = pick(rand, TO_HIT);
    unit.toBlkMod = pick(rand, TO_BLOCK);
    // One modern attack channel: a ranged one the control clicks with, or for a melee click none
    // (at 0.4) or a thrown or breath channel.
    const strength = int(rand, CUSTOM_RANGES.rtb);
    unit.modernAttacks = {};
    if (ranged || (!draw.focus && rand() < 0.2)) {
      unit.modernAttacks.ranged = { strength, type: pick(rand, MODERN_RANGED_TYPES) };
    } else if (draw.focus ? rand() < FOCUS_ATTACKS : rand() >= 0.4) {
      const channel = pick(rand, MODERN_CHANNELS);
      unit.modernAttacks[channel] = { strength, type: MODERN_CHANNEL_TYPE[channel] };
    }
    unit.identity = { baseRace: pick(rand, core.versionBaseRaces(core.version)),
      baseFantastic: rand() < 0.3 };
    unit.total = unit.figs * unit.hp;
  } else {
    for (const [key, range] of Object.entries(CUSTOM_RANGES)) unit[key] = int(rand, range);
    // A focused run's custom units have several figures, and most melee ones a thrown, breath or
    // gaze attack.
    if (draw.focus) unit.figs = int(rand, [2, CUSTOM_RANGES.figs[1]]);
    unit.toHitMod = pick(rand, TO_HIT);
    const types = core.fieldValues(core.cardField('rtbType'))
      .filter(t => (ranged ? core.DOS_RANGED_TYPES : core.DOS_ATTACK_TYPES).includes(t));
    const special = types.filter(t => !core.DOS_RANGED_TYPES.includes(t));
    unit.rtbType = ranged ? pick(rand, types)
      : draw.focus ? (rand() < FOCUS_ATTACKS ? pick(rand, special) : 'none')
        : rand() < 0.4 ? 'none' : pick(rand, types);
    if (unit.rtbType === 'none') unit.rtb = 0;
    unit.identity = { baseRace: pick(rand, core.versionBaseRaces(core.version)),
      baseFantastic: rand() < 0.3 };
    unit.total = unit.figs * unit.hp;
  }
  // A fragile side keeps at most FRAGILE_LEFT of its total HP, and at least 1.
  unit.dmg = rand() < draw.fragileShare
    ? unit.total - int(rand, [1, Math.max(1, Math.floor(unit.total * FRAGILE_LEFT))])
    : rand() < 0.6 ? 0 : int(rand, [1, Math.max(1, unit.total - 1)]);
  return unit;
}

// The marks of `universe` a case with units `units` can carry.
function eligible(universe, units) {
  return universe.filter(m => !m.customOnly || !units[m.side].unitName);
}

// Draws marks of `pool` until there are `count` with the marks `chosen` it starts from, at most
// one value of each key per side.
function drawMarks(rand, pool, count, start = []) {
  const chosen = [...start];
  const keys = new Set(start.map(m => `${m.side}.${m.key}`));
  const left = [...pool];
  while (chosen.length < count && left.length) {
    const mark = left.splice(Math.floor(rand() * left.length), 1)[0];
    const slot = `${mark.side}.${mark.key}`;
    if (keys.has(slot)) continue;
    keys.add(slot);
    chosen.push(mark);
  }
  return chosen;
}

// The keys of every `k` of `marks` (2 or 3) together, ids in sorted order.
function combos(marks, k) {
  const ids = marks.map(m => m.id).sort();
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      if (k === 2) { out.push(`${ids[i]}|${ids[j]}`); continue; }
      for (let l = j + 1; l < ids.length; l++) out.push(`${ids[i]}|${ids[j]}|${ids[l]}`);
    }
  }
  return out;
}

// The fixture for units `units` and marks `marks`; `ranged` true or false states the Ranged attack
// control, undefined leaves it to the marks.
function fixture(core, rand, units, marks, ranged) {
  const preset = { version: core.version, summary: 'combination sweep case' };
  for (const side of ['a', 'b']) {
    const u = units[side];
    const card = { level: u.level, weapon: u.weapon, armor: u.armor, dmg: u.dmg, abilities: {} };
    if (u.unitName) preset[`${side}UnitName`] = u.unitName;
    else if (core.modern) {
      for (const key of ['figs', 'atk', 'def', 'res', 'hp', 'hitChance', 'toBlkMod', 'modernAttacks',
        'identity']) card[key] = u[key];
    } else {
      for (const key of [...Object.keys(CUSTOM_RANGES), 'toHitMod', 'rtbType', 'identity']) {
        card[key] = u[key];
      }
    }
    const flags = {};
    for (const m of marks.filter(x => x.side === side)) {
      if (m.kind === 'position') card.cityPosition = m.value;
      else if (m.kind === 'receivedBonus') card.abilities[m.key] = pick(rand, RECEIVED_BONUSES);
      else if (m.kind === 'specialFlag') flags[m.key] = true;
      else if (m.value !== undefined) card.abilities[m.key] = m.value;
      else if (m.numeric) card.abilities[m.key] = int(rand, NUM_ABILITIES[m.numeric]);
      else card.abilities[m.key] = true;
    }
    // An innate control that shares its key with a request control is stated beside it, as the
    // applier requires (`assertPresetAbilityKeysUnambiguous`).
    for (const key of Object.keys(card.abilities)) {
      if (TWINNED.has(key)) card.abilities[`enchantment_${key}`] ??= false;
    }
    if (!u.unitName && !core.modern) {
      const keys = ['stoningTouch', 'deathTouch', 'lifeSteal', 'poison', 'holyBonus',
        'resistanceToAll'];
      card.dosSpecial = { magnitude: Object.keys(flags).length ? int(rand, [1, 5]) : 0,
        flags: Object.fromEntries(keys.map(k => [k, !!flags[k]])) };
    }
    preset[side] = card;
  }
  for (const m of marks.filter(x => x.side === null)) preset[m.key] = m.value;
  if (ranged !== undefined) preset.rangedCheck = ranged;
  if (preset.rangedCheck) {
    const near = core.modern ? MIN_DISTANCE_COM2 : 1;
    const far = core.modern ? MAX_DISTANCE_COM2 : MAX_DISTANCE;
    preset.rangedDist = ranged === undefined ? int(rand, [near, far])
      : rand() < ADJACENT_SHOT ? near : int(rand, [near + 1, far]);
  }
  return preset;
}

// The pairs a case can mark together: two marks of different slots, as `pairs` keys them.
function universeCombos(universe, k) {
  const out = [];
  const slot = m => `${m.side}.${m.key}`;
  const add = marks => {
    if (new Set(marks.map(slot)).size < marks.length) return;
    out.push({ key: marks.map(m => m.id).sort().join('|'), marks });
  };
  for (let i = 0; i < universe.length; i++) {
    for (let j = i + 1; j < universe.length; j++) {
      if (k === 2) { add([universe[i], universe[j]]); continue; }
      for (let l = j + 1; l < universe.length; l++) add([universe[i], universe[j], universe[l]]);
    }
  }
  return out;
}

// The combinations of `markable` a run covers, `draw.strength` at a time: those of the focus marks
// (all marks without --focus) that, with --anchor, have an anchor mark among them.
function coverage(markable, draw) {
  const inFocus = m => !draw.focus || draw.focus.has(m.key);
  const anchored = key => !draw.anchor || key.split('|').some(id => draw.anchor.has(id));
  const all = universeCombos(markable.filter(inFocus), draw.strength).filter(p => anchored(p.key));
  const covers = marks => combos(marks.filter(inFocus), draw.strength).filter(anchored);
  return { inFocus, all, covers };
}

// The cases of `dir`/cases.json, and their coverage against today's marks `universe`; a stored mark
// id the version no longer has (`unknown`) covers nothing.
function replay(dir, universe, draw, version) {
  const cases = JSON.parse(fs.readFileSync(path.join(dir, 'cases.json'), 'utf8'));
  for (const c of cases) {
    if (c.preset.version !== version) throw new Error(`--replay: ${c.name} is a ${c.preset.version} case`);
  }
  const byId = new Map(universe.map(m => [m.id, m]));
  const unknown = new Set(cases.flatMap(c => c.marks).filter(id => !byId.has(id)));
  const { all, covers } = coverage(universe, draw);
  const covered = new Set(cases.flatMap(c => covers(c.marks.filter(id => byId.has(id))
    .map(id => byId.get(id)))));
  return { cases, covered: covered.size, universePairs: all.length, unknown };
}

// `draw`: { rosterShare, rangedShare } (rangedShare null: the Ranged attack control is a mark like
// the others).
function generate(core, universe, seed, count, heavy, sizes, draw, onCase) {
  const rand = generator(seed);
  const covered = new Set();
  const cases = [];
  draw.usage = new Map();
  const markable = draw.rangedShare === null ? universe
    : universe.filter(m => m.key !== 'rangedCheck');
  // The combinations covered are of the focus marks (all marks without --focus), `draw.strength`
  // at a time; the others are background, drawn `sizes.background` per side.
  const { inFocus, all, covers } = coverage(markable, draw);
  for (let n = 0; n < count; n++) {
    if (onCase) onCase(n, covered.size);
    const isHeavy = n >= count - heavy;
    const uncovered = isHeavy ? [] : all.filter(p => !covered.has(p.key));
    // The case's shares are drawn once, before its candidates compete, so that the covering
    // choice cannot shift them.
    const ranged = draw.rangedShare === null ? undefined : rand() < draw.rangedShare;
    const roster = { a: rand() < draw.rosterShare, b: rand() < draw.rosterShare };
    const city = draw.cityShare === null ? undefined : rand() < draw.cityShare;
    // --roster-unit: drawn only when given, so that runs without it generate as before.
    const pinned = !draw.rosterUnit ? { a: false, b: false }
      : { a: rand() < draw.rosterUnitShare && !(ranged && !draw.rosterUnitRanged),
        b: rand() < draw.rosterUnitShare };
    const cityMarks = markable.filter(m => m.city === 'states');
    let best = null;
    for (let c = 0; c < (isHeavy ? 1 : CANDIDATES); c++) {
      const units = { a: drawUnit(rand, core, draw, ranged, roster.a, pinned.a),
        b: drawUnit(rand, core, draw, false, roster.b, pinned.b) };
      const pool = eligible(markable, units).filter(m => city !== false || !m.city);
      // A covering candidate starts from a combination no case has marked yet that its units can
      // carry (AETG).
      const ids = new Set(pool.map(m => m.id));
      const feasible = uncovered.filter(p => p.marks.every(m => ids.has(m.id)));
      const forced = feasible.length ? pick(rand, feasible).marks : [];
      let marks;
      if (isHeavy) marks = drawMarks(rand, pool, int(rand, HEAVY_MARKS));
      else {
        marks = ['a', 'b', null].flatMap(side => {
          const own = pool.filter(m => m.side === side);
          const focus = drawMarks(rand, own.filter(inFocus), int(rand, side ? sizes.side : sizes.global),
            forced.filter(m => m.side === side));
          if (!side || !draw.focus) return focus;
          return drawMarks(rand, own.filter(m => !inFocus(m)),
            focus.length + int(rand, sizes.background), focus);
        });
      }
      // A city case states a city: one of its marks does where none drawn does.
      if (city && !marks.some(m => m.city === 'states')) {
        const taken = new Set(marks.map(m => `${m.side}.${m.key}`));
        marks.push(pick(rand, cityMarks.filter(m => !taken.has(`${m.side}.${m.key}`))));
      }
      const gain = covers(marks).filter(p => !covered.has(p)).length;
      if (!best || gain > best.gain) best = { units, marks, gain, ranged };
    }
    for (const p of covers(best.marks)) covered.add(p);
    for (const u of [best.units.a, best.units.b]) {
      if (u.unitName) draw.usage.set(u.unitName, (draw.usage.get(u.unitName) || 0) + 1);
    }
    cases.push({ name: `sweep${seed}_${String(n).padStart(3, '0')}`, kind: isHeavy ? 'heavy' : 'covering',
      marks: best.marks.map(m => m.id),
      preset: fixture(core, rand, best.units, best.marks, best.ranged) });
  }
  return { cases, covered: covered.size, universePairs: all.length };
}

function census(list) {
  const out = {};
  for (const why of list) out[why] = (out[why] || 0) + 1;
  return Object.entries(out).sort((x, y) => y[1] - x[1]);
}

async function main() {
  const args = process.argv.slice(2);
  const seed = Number(option(args, '--seed', '1'));
  const count = Number(option(args, '--cases', '50'));
  const heavy = Number(option(args, '--heavy', String(Math.round(count * 0.3))));
  const hours = Number(option(args, '--hours', '1'));
  const seconds = option(args, '--seconds', '120');
  const version = versionOption(args);
  const replayDir = option(args, '--replay', null);
  const warlord = version === 'com2_warlord_1.5.12.9';
  const modern = version === 'com2_1.05.11' || warlord;
  const out = option(args, '--out', replayDir ?? path.join(os.homedir(), '.cache',
    modern ? 'caster-combination-sweep' : 'dos-combination-sweep', version, `seed-${seed}`));
  const passed = ['--version', version, '--seconds', seconds];
  // A CoM2 or Warlord case that does not enumerate is sampled 250 000 times unless --samples says
  // otherwise.
  const samples = option(args, '--samples', modern ? '250000' : undefined);
  if (samples !== undefined) passed.push('--samples', samples);
  const oracleSeed = option(args, '--oracle-seed', undefined);
  if (oracleSeed !== undefined) passed.push('--seed', oracleSeed);
  if (args.includes('--no-cache')) passed.push('--no-cache');
  const cache = option(args, '--cache', undefined);
  if (cache !== undefined) passed.push('--cache', cache);

  const prepared = prepareRealm(version);
  const { realm, context } = prepared;
  // The records instrument's realm.
  if (modern) {
    casterRecords.useRealm(prepared, version);
    casterAttack.useVersion(version);
  } else useRealm(prepared, version);
  const core = bindings(context, ['CONTROL_TABLES', 'VERSION_DATA', 'versionBaseRaces',
    'fieldValues', 'cardField', 'globalField', 'DOS_RANGED_TYPES', 'THROWN_TYPES', 'GAZE_TYPES',
    'dosSupportTable', 'casterSupportTable', 'abilityUiDefs', 'cardStateAbilityUiKey',
    'rosterRecordStatesAbility']);
  core.DOS_ATTACK_TYPES = [...core.DOS_RANGED_TYPES, ...core.THROWN_TYPES, ...core.GAZE_TYPES];
  core.version = version;
  core.modern = modern;
  core.warlord = warlord;
  core.supportTable = modern ? core.casterSupportTable : core.dosSupportTable;
  core.numGlobals = NUM_GLOBALS_BY_VERSION[version] || NUM_GLOBALS_DOS;
  core.roster = Object.values(core.VERSION_DATA[version]).filter(u => !u.isHero);
  core.rangedRoster = core.roster.filter(u => u.ranged > 0 && CLICK_RANGED.test(u.ranged_type || ''));
  const excluded = new Set((option(args, '--exclude', '') || '').split(',').filter(Boolean));
  const offered = markUniverse(core);
  for (const key of excluded) {
    if (!offered.some(m => m.key === key)) throw new Error(`--exclude ${key}: no mark ${key}`);
  }
  const universe = offered.filter(m => !excluded.has(m.key));
  for (const m of universe) {
    if ((m.kind === 'innate' || (m.kind === 'panel' && m.customOnly))
      && universe.some(x => x.key === `enchantment_${m.key}`)) TWINNED.add(m.key);
  }
  const plan = args.includes('--plan');
  const matrixOnly = args.includes('--matrix-only');
  const step = Math.max(1, Math.round(count / 10));
  const range = (name, fallback) => {
    const v = option(args, name, null);
    if (v === null) return fallback;
    const r = v.split(',').map(Number);
    if (r.length !== 2 || !r.every(Number.isInteger) || r[0] > r[1]) throw new Error(`${name} ${v}`);
    return r;
  };
  const sizes = { side: range('--side-marks', COVER_MARKS), global: range('--global-marks', COVER_GLOBALS),
    background: range('--background-marks', [0, 0]) };
  const share = (name, fallback) => {
    const v = option(args, name, fallback);
    if (v === null) return null;
    const x = Number(v);
    if (!(x >= 0 && x <= 1)) throw new Error(`${name} ${v}`);
    return x;
  };
  const focusName = option(args, '--focus', null);
  if (focusName !== null && !FOCUS_SETS[focusName]) throw new Error(`--focus ${focusName}`);
  const focus = focusName === null ? null : FOCUS_SETS[focusName];
  for (const key of focus || []) {
    if (!universe.some(m => m.key === key)) throw new Error(`--focus ${focusName}: no mark ${key}`);
  }
  const strength = Number(option(args, '--strength', '2'));
  if (strength !== 2 && strength !== 3) throw new Error(`--strength ${strength}`);
  const anchorName = option(args, '--anchor', null);
  if (anchorName !== null && !ANCHOR_SETS[anchorName] && !DERIVED_ANCHORS[anchorName]) {
    throw new Error(`--anchor ${anchorName}`);
  }
  // The anchor marks are those of the set's keys the version offers; a set none of whose keys it
  // offers is refused.
  const anchorKeys = anchorName === null ? null
    : ANCHOR_SETS[anchorName] || DERIVED_ANCHORS[anchorName](core);
  const anchor = anchorName === null ? null
    : new Set(universe.filter(m => anchorKeys.has(m.key)).map(m => m.id));
  if (anchor && !anchor.size) throw new Error(`--anchor ${anchorName}: no mark in ${version}`);
  const unitName = option(args, '--roster-unit', null);
  const rosterUnit = unitName === null ? null : core.roster.find(u => u.name === unitName);
  if (unitName !== null && !rosterUnit) throw new Error(`--roster-unit ${unitName}: no non-hero roster unit`);
  if (unitName === null && args.includes('--roster-unit-share')) {
    throw new Error('--roster-unit-share without --roster-unit');
  }
  const draw = { rosterShare: share('--roster-share', '0.5'),
    rangedShare: share('--ranged-share', null), cityShare: share('--city-share', null),
    fragileShare: share('--fragile-share', '0'), focus, strength, anchor, rosterUnit,
    rosterUnitShare: rosterUnit && share('--roster-unit-share', '0.5'),
    rosterUnitRanged: rosterUnit && core.rangedRoster.includes(rosterUnit) };
  const what = (anchor ? 'anchored ' : '') + (strength === 2 ? 'pairs' : 'triples');
  if (anchor) console.log(`anchor marks: ${[...anchor].sort().join(' ')}`);
  const replayed = replayDir === null ? null : replay(replayDir, universe, draw, version);
  const { cases, covered, universePairs } = replayed
    || generate(core, universe, seed, count, heavy, sizes, draw,
      plan ? (n, size) => { if (n && n % step === 0) console.log(`${n} cases: ${size} ${what}`); } : null);
  if (replayed) {
    console.log(`replaying ${cases.length} cases of ${path.join(replayDir, 'cases.json')}; coverage `
      + `against today's marks` + (replayed.unknown.size
      ? `, ${replayed.unknown.size} stored mark ids no longer offered: ${[...replayed.unknown].join(' ')}` : ''));
  }
  const dealt = rosterUnit && cases.reduce((s, c) => s + ['a', 'b']
    .filter(side => c.preset[`${side}UnitName`] === rosterUnit.name).length, 0);
  if (plan) {
    console.log(`${cases.length} cases (${cases.filter(c => c.kind === 'heavy').length} heavy): `
      + `${covered} of ${universePairs} ${what} (${(100 * covered / universePairs).toFixed(1)}%)`
      + (rosterUnit ? `; ${rosterUnit.name} on ${dealt} of ${2 * cases.length} sides` : ''));
    // A replay states each case to the applier, which runs no oracle.
    if (replayed) {
      const invalid = [];
      for (const c of cases) {
        try { realm.presetToCardState(c.name, c.preset); } catch (err) { invalid.push(`${c.name}: ${err.message}`); }
      }
      console.log(`applier: ${cases.length - invalid.length} of ${cases.length} cases load`);
      for (const line of invalid) console.log(`  ${line}`);
    }
    if (option(args, '--out', null) === null) return;
  }
  if (!replayed || path.resolve(out) !== path.resolve(replayDir)) {
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'cases.json'), JSON.stringify(cases, null, 1));
  }
  if (plan) return;

  const started = Date.now();
  const results = [];
  for (const c of cases) {
    if ((Date.now() - started) / 3600e3 >= hours) break;
    const t0 = Date.now();
    const result = { name: c.name, kind: c.kind, marks: c.marks };
    if (c.name in realm.PRESETS) throw new Error(`${c.name} is already a fixture`);
    try {
      realm.presetToCardState(c.name, c.preset);
    } catch (err) {
      result.invalid = err.message;
      results.push(result);
      continue;
    }
    realm.PRESETS[c.name] = c.preset;
    try {
      matrixInto(realm, c.name, c.preset, result);
      if (!matrixOnly) {
        if (modern) await compareCaster(realm, context, c.name, passed, oracleSeed, result);
        else compareDos(realm, c.name, passed, oracleSeed, result);
      }
    } catch (err) {
      result.halt = err.stack.split('\n').slice(0, 3).join(' | ');
    } finally {
      delete realm.PRESETS[c.name];
    }
    result.wallSeconds = (Date.now() - t0) / 1000;
    results.push(result);
    process.stderr.write(`[${results.length}/${cases.length}] ${c.name} (${c.kind}): `
      + `${verdict(result)}, ${result.wallSeconds.toFixed(1)} s\n`);
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
  }
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
  summary(version, results, cases, covered, universePairs, what, universe, out,
    (Date.now() - started) / 1000);
  if (rosterUnit) console.log(`${rosterUnit.name} dealt on ${dealt} of ${2 * cases.length} sides`);
}

// The matrix's cell of case `name` beside its card (`matrixAgreement`) into `result`; a card the
// port does not compute has none.
function matrixInto(realm, name, preset, result) {
  const { card, pending } = resolvePreset(realm, name, preset);
  if (!card) {
    result.matrixPending = pending;
    return;
  }
  const m = matrixAgreement(realm, card);
  if (m.unsupported) result.matrixUnsupported = m.unsupported.join('; ');
  else if (m.sampled) result.matrixSampled = true;
  else {
    result.matrixAgree = m.same && (m.refused || m.caps);
    if (m.refused && m.same && !m.worded) result.matrixWorded = { cell: m.cell, card: m.card };
    if (!result.matrixAgree) {
      result.matrixDiff = m.refused ? { refused: true, cell: m.cell, card: m.card }
        : { means: m.means, expected: m.expected, caps: m.caps };
    }
  }
}

// The records comparison `records` of one fixture (tools/oracle_compare.js's or
// tools/caster_records_compare.js's `compareFixtures`) into `result`.
function recordsInto(records, result) {
  if (records.pending.length) result.pending = records.pending[0].reasons;
  const skip = Object.keys(records.skipped)[0];
  if (skip) result.skip = skip;
  const r = records.report[0];
  if (r) {
    if (r.error) result.recordsError = r.error;
    else if (r.ended) result.recordsEnded = r.ended;
    else {
      result.recordsAgree = r.agree;
      if (!r.agree) {
        result.recordsDiff = Object.fromEntries(Object.entries(r.sides)
          .map(([side, rows]) => [side, rows.filter(x => !x.ok)]).filter(([, rows]) => rows.length));
      }
    }
  }
}

// The DOS comparison of fixture `name` into `result`: its records by tools/oracle_compare.js, and
// its attack by tools/attack_compare.js, a sampled disagreement re-sampled (RECHECK_SEEDS).
function compareDos(realm, name, passed, oracleSeed, result) {
  recordsInto(compareFixtures(realm, [name], false), result);
  if (!result.pending && !result.skip) {
    let a = compareFixture(realm, name, passed);
    if (a.method === 'sample' && !a.error && !a.agree) {
      const seed = RECHECK_SEEDS.find(x => x !== oracleSeed);
      const recheck = [...passed];
      const at = recheck.indexOf('--seed');
      if (at >= 0) recheck[at + 1] = seed;
      else recheck.push('--seed', seed);
      const again = compareFixture(realm, name, recheck);
      if (again.method !== 'sample') {
        throw new Error(`${name}: the re-sample with oracle seed ${seed} ran as ${again.method}`);
      }
      result.resampled = { seed, firstDiff: Object.fromEntries(Object.entries(a.sides)
        .filter(([, x]) => x.fail).map(([side, x]) => [side, { calcMean: x.calcMean,
          engineMean: x.engineMean, worst: x.worst }])) };
      again.timing = { ...again.timing, seconds: a.timing.seconds + again.timing.seconds };
      a = again;
    }
    if (a.skip) result.attackSkip = a.skip;
    else {
      result.method = a.method;
      result.oracleSeconds = a.timing.seconds;
      if (a.error) result.attackError = a.error.split('\n').pop();
      else {
        result.attackAgree = a.agree;
        result.attackRecordsAgree = a.recordsAgree;
        result.clickVerdict = a.verdict;
        if (a.method === 'ruling') {
          result.ruling = a.ruling;
          result.calcRefusal = a.calcRefusal;
        } else if (!a.agree || !a.recordsAgree) {
          result.attackDiff = Object.fromEntries(Object.entries(a.sides).filter(([, s]) => s.fail)
            .map(([side, s]) => [side, { calcMean: s.calcMean, engineMean: s.engineMean,
              worst: s.worst }]));
          result.records = a.records.rows;
        }
      }
    }
  }
}

// The CoM2 comparison of fixture `name` into `result`: its preparation's records and admissions by
// tools/caster_records_compare.js, and its attack and the records the click leaves by
// tools/caster_attack_compare.js, a sampled disagreement re-sampled (RECHECK_SEEDS). A records skip
// does not stop the attack comparison, which states the port's records to the game.
async function compareCaster(realm, context, name, passed, oracleSeed, result) {
  recordsInto(casterRecords.compareFixtures(realm, [name]), result);
  if (result.pending) return;
  if (result.skip) {
    result.recordsSkip = result.skip;
    delete result.skip;
  }
  const run = async args => {
    const t0 = Date.now();
    const a = await casterAttack.compareFixture(realm, context, name, args);
    return { ...a, timing: { seconds: (Date.now() - t0) / 1000 } };
  };
  let a = await run(passed);
  if (a.method === 'sample' && !a.error && !a.agree) {
    const seed = RECHECK_SEEDS.find(x => x !== oracleSeed);
    const recheck = [...passed];
    const at = recheck.indexOf('--seed');
    if (at >= 0) recheck[at + 1] = seed;
    else recheck.push('--seed', seed);
    const again = await run(recheck);
    if (again.method !== 'sample') {
      throw new Error(`${name}: the re-sample with oracle seed ${seed} ran as ${again.method}`);
    }
    result.resampled = { seed, firstDiff: Object.fromEntries(Object.entries(a.sides)
      .filter(([, x]) => x.fail).map(([side, x]) => [side, { calcMean: x.calcMean,
        engineMean: x.engineMean, worst: x.worst }])) };
    again.timing.seconds += a.timing.seconds;
    a = again;
  }
  if (a.skip) {
    // The card's own pending inputs are the DOS sweep's `pending`; any other skip is the mapping's.
    if (a.skip.startsWith('pending: ')) result.pending = a.skip.slice(9).split('; ');
    else result.attackSkip = a.skip;
    return;
  }
  result.method = a.method;
  result.oracleSeconds = a.timing.seconds;
  if (a.error) { result.attackError = a.error.split('\n').pop(); return; }
  result.attackAgree = a.agree;
  result.attackRecordsAgree = a.recordsAgree;
  if (!a.totalsCompared) result.totalsNotCompared = true;
  // The game's fields the click record overwrote, where they differ from the port's.
  if (a.preClick && a.preClick.length) result.preClick = a.preClick;
  if (a.method === 'ruling') {
    result.ruling = a.ruling;
    result.calcRefusal = a.calcRefusal;
    return;
  }
  if (a.method === 'refusal') {
    result.refusal = a.refusal;
    result.calcRefusal = a.calcRefusal;
    result.engineRefusal = a.engineRefusal;
    if (a.counts) result.counts = a.counts;
    return;
  }
  if (!a.agree || !a.recordsAgree) {
    result.attackDiff = Object.fromEntries(Object.entries(a.sides).filter(([, s]) => s.fail)
      .map(([side, s]) => [side, { calcMean: s.calcMean, engineMean: s.engineMean,
        worst: s.worst }]));
    result.clickRecords = a.records;
  }
}

function verdict(r) {
  if (r.invalid) return 'invalid';
  if (r.halt) return 'HALT';
  if (r.pending) return 'pending';
  const matrix = r.matrixAgree === false ? 'MATRIX DISAGREES' : r.matrixAgree ? 'matrix agrees'
    : r.matrixSampled ? 'matrix sampled' : r.matrixPending ? 'card pending' : null;
  if (r.skip || r.attackSkip || r.recordsAgree === undefined && !r.recordsError && !r.recordsEnded
    && !r.recordsSkip) {
    return [r.skip || r.attackSkip ? 'skipped' : null, matrix].filter(Boolean).join(', ');
  }
  const parts = [r.recordsSkip ? `records skipped (${r.recordsSkip})` : r.recordsError ? 'records ERROR'
    : r.recordsEnded ? 'records not compared (ended at combat entry)' : r.recordsAgree ? 'records agree' : 'RECORDS DISAGREE'];
  if (r.attackError) parts.push('attack ERROR');
  else if (r.attackAgree !== undefined) {
    parts.push((r.attackAgree && r.attackRecordsAgree ? 'attack agree' : 'ATTACK DISAGREES')
      + (r.resampled ? ` (re-sampled with oracle seed ${r.resampled.seed})` : ''));
  }
  if (r.clickVerdict) {
    parts.push({ same: 'verdict same', 'other test': 'same verdict, OTHER TEST',
      disagrees: 'VERDICT DISAGREES' }[r.clickVerdict.agreement]);
  }
  if (r.method) parts.push(r.refusal ? `refusal, ${r.refusal}` : r.method);
  if (r.preClick) parts.push('PORT AND GAME DIFFER BEFORE THE CLICK RECORD');
  if (matrix) parts.push(matrix);
  return parts.join(', ');
}

function summary(version, results, cases, covered, universePairs, what, universe, out, wall) {
  const count = f => results.filter(f).length;
  const compared = results.filter(r => r.attackAgree !== undefined || r.attackError);
  const sampled = compared.filter(r => r.method === 'sample');
  console.log(`${version} combination sweep: ${results.length} of ${cases.length} cases run in `
    + `${(wall / 60).toFixed(1)} min; results in ${out}`);
  console.log(`marks: ${universe.length}; ${what} marked together: ${covered} of ${universePairs} `
    + `(${(100 * covered / universePairs).toFixed(1)}%) over all ${cases.length} generated cases`);
  console.log(`invalid ${count(r => r.invalid)}; halted ${count(r => r.halt)}; pending `
    + `${count(r => r.pending)}; skipped by the mapping ${count(r => r.skip || r.attackSkip)}`);
  console.log(`records: agree ${count(r => r.recordsAgree === true)}; disagree `
    + `${count(r => r.recordsAgree === false)}; oracle errors ${count(r => r.recordsError)}; `
    + `ended at combat entry, not compared ${count(r => r.recordsEnded)}; skipped by the CoM2 `
    + `records mapping ${count(r => r.recordsSkip)}`);
  console.log(`attack: compared ${compared.length}; agree ${count(r => r.attackAgree && r.attackRecordsAgree)}; `
    + `disagree ${count(r => r.attackAgree === false || r.attackRecordsAgree === false)}; oracle errors `
    + `${count(r => r.attackError)}; held to a Ruling ${count(r => r.ruling)}; `
    + `enumeration timeouts ${sampled.length} of `
    + `${count(r => r.method && r.method !== 'ruling' && r.method !== 'refusal')}; `
    + `sampled disagreements re-sampled ${count(r => r.resampled)}, cleared by the re-sample `
    + `${count(r => r.resampled && r.attackAgree)}`);
  const verdicts = results.filter(r => r.clickVerdict);
  if (verdicts.length) console.log(`click verdicts (DOS): compared ${verdicts.length}; same ${count(r => r.clickVerdict
    && r.clickVerdict.agreement === 'same')}; same verdict, other test ${count(r => r.clickVerdict
    && r.clickVerdict.agreement === 'other test')}; disagree ${count(r => r.clickVerdict
    && r.clickVerdict.agreement === 'disagrees')}; refused or invalid in the game `
    + `${count(r => r.clickVerdict && r.clickVerdict.game.verdict !== 'admitted')}`);
  // CoM2: the click's verdicts, the card's beside the game's (tools/caster_attack_compare.js).
  const refusals = results.filter(r => r.refusal);
  if (refusals.length || results.some(r => r.preClick)) {
    console.log(`click verdicts, refused by the card or the game: ${refusals.length}; same verdict `
      + `and test ${count(r => r.refusal === 'same verdict and test')}; same verdict, other test `
      + `${count(r => r.refusal === 'same verdict, other test')}; verdict disagrees `
      + `${count(r => r.refusal === 'verdict disagrees')}; port and game differ before the click `
      + `record ${count(r => r.preClick)}`);
  }
  console.log(`matrix: agree ${count(r => r.matrixAgree === true)}; disagree `
    + `${count(r => r.matrixAgree === false)} (of which refusing tests differ `
    + `${count(r => r.matrixDiff && r.matrixDiff.refused)}); same refusing test, other message `
    + `${count(r => r.matrixWorded)}; sampled, not compared ${count(r => r.matrixSampled)}; `
    + `unsupported ${count(r => r.matrixUnsupported)}; card not computed ${count(r => r.matrixPending)}`);
  const secs = compared.filter(r => !r.ruling).map(r => r.oracleSeconds).sort((x, y) => x - y);
  if (secs.length) {
    console.log(`oracle seconds per compared case: median ${secs[secs.length >> 1].toFixed(1)}, `
      + `max ${secs[secs.length - 1].toFixed(0)}, total ${secs.reduce((s, x) => s + x, 0).toFixed(0)}`);
  }
  for (const [title, list] of [
    ['invalid, by reason', results.filter(r => r.invalid).map(r => r.invalid)],
    ['pending, by unsupported input', results.filter(r => r.pending).flatMap(r => r.pending)],
    ['skipped, by reason', results.filter(r => r.skip || r.attackSkip).map(r => r.skip || r.attackSkip)],
    ['records skipped, by reason (CoM2)', results.filter(r => r.recordsSkip).map(r => r.recordsSkip)],
    ['halted', results.filter(r => r.halt).map(r => r.halt)],
    ['oracle errors', results.filter(r => r.recordsError || r.attackError)
      .map(r => r.recordsError || r.attackError)]]) {
    if (!list.length) continue;
    console.log(`\n${title}:`);
    for (const [why, n] of census(list)) console.log(`  ${n}  ${why}`);
  }
  const bad = results.filter(r => r.recordsAgree === false || r.attackAgree === false
    || r.attackRecordsAgree === false || r.matrixAgree === false || r.preClick
    || r.refusal && r.refusal !== 'same verdict and test'
    || r.clickVerdict && r.clickVerdict.agreement !== 'same');
  for (const r of bad) {
    console.log(`\n${r.name} (${r.kind}): ${verdict(r)}; marks ${r.marks.join(' ')}`);
    if (r.recordsDiff) {
      for (const [side, rows] of Object.entries(r.recordsDiff)) {
        console.log(`  ${side}: ` + rows.map(x => `${x.what} port ${x.port} engine ${x.engine}`).join('; '));
      }
    }
    if (r.clickVerdict && r.clickVerdict.agreement !== 'same') {
      const say = v => `${v.verdict}${v.kind ? ` ${v.kind}` : ''} at ${v.site}`;
      console.log(`  click: card ${say(r.clickVerdict.card)}, game ${say(r.clickVerdict.game)}`);
    }
    if (r.refusal || r.ruling) {
      console.log(`  click: ${r.refusal || `ruling: ${r.ruling}`}; card `
        + `${r.calcRefusal || 'makes the click'}${r.engineRefusal ? `; game ${r.engineRefusal}` : ''}`
        + (r.counts ? `; standing, card ${r.counts.calc}, game ${r.counts.engine}` : ''));
    }
    if (r.preClick) {
      console.log('  before the click record, port / game: ' + r.preClick.map(x => `${x.side} `
        + `${x.field} ${x.port} / ${x.engine}`).join(', '));
    }
    if (r.attackDiff) {
      for (const [side, s] of Object.entries(r.attackDiff)) {
        console.log(`  ${side}: mean calc ${s.calcMean.toFixed(4)} engine ${s.engineMean.toFixed(4)}`);
      }
    }
    if (r.matrixDiff) {
      const d = r.matrixDiff;
      console.log(d.refused ? `  matrix: cell ${JSON.stringify(d.cell)} card ${JSON.stringify(d.card)}`
        : `  matrix: means ${d.means.map(x => x.toPrecision(17))} card ${d.expected.map(x => x.toPrecision(17))}`
          + (d.caps ? '' : '; caps differ from the card HP'));
    }
    // CoM2: the records the click leaves, calc / engine mean, where they differ.
    if (r.clickRecords) {
      const rows = r.clickRecords.filter(x => Math.abs(x.calc - x.engine) >= 1e-9);
      if (rows.length) {
        console.log('  records: ' + rows.map(x => `${x.side} ${x.metric} ${x.calc.toFixed(4)} / `
          + `${x.engine.toFixed(4)}`).join('; '));
      }
    }
  }
}

main().catch(err => { console.error(err); process.exitCode = 1; });
