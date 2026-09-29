// INSTRUMENT: MoM 1.31 battle records, the engine port's beside WIZARDS.EXE's own routines (tools/mom131_oracle.py). Read by whoever checks the MoM 1.31 port against the binary.
'use strict';

// For every fixture whose version resolves to mom_1.31, map each card onto a MoM 1.31 engine
// state, run WIZARDS.EXE's own Load_Battle_Unit / Calc_Battlefield_Bonuses / BU_Construct /
// BU_Apply_Battlefield_Effects over it (tools/mom131_oracle.py), and set each battle record beside
// the one the engine port (`portResolveCards`, `Calculator/dos_run.js`) leaves at the click,
// field by field. It reports; it asserts nothing.
//
// The mapping below is this instrument's own reading of the card, not the port's translation: it
// is built from the reconstruction's field constants (`Reference docs/DOS reconstructed/unitcalc.c`
// `UE_*`, `USA_*`, `BUE_*`, `CE_*`, `UM_*`, `ATT_*`) and never from calculator tables, so a
// disagreement can come from the port, from the fixture, or from this mapping. Read each one
// before believing it. A card using anything the mapping does not state is skipped, and the
// skip reason is printed. A fixture the port does not execute (its translation is unsupported)
// is listed as pending with the port's reasons; `--oracle-only` still runs the oracle over the
// fixtures this mapping covers.
//
// Conventions the mapping adopts (each is a choice, not a derivation):
//   - card a's unit is player 0's and card b's player 1's; the strategic attacker and defender
//     (`combat.attacker`, `combat.defender`) are the players the globals' Strategic defender
//     names, and the preparation passes before the click are F399's for that case with player 0
//     as `g_BD8C`: two when the strategic attacker is player 0, one when it is the defender;
//   - a custom card is one unit-type row (a on row 39, b on row 40) with the card's numbers;
//     `toHitMod` is the row's To_Hit; `toHitRtbMod` and `toBlkMod` have no engine field;
//   - a custom card's Caster is `USA_CASTER_20` (0x2000), the bit two of the three 1.31 Caster
//     rows carry; the card has one control where the engine has two bits;
//   - a roster card is its own unexpanded row (`templateId` is the type index);
//   - a marked unit enchantment is an overland enchantment on the permanent record, except
//     Berserk, a combat spell, which goes on the battle record;
//   - a marked curse is a Combat_Effects bit; a side spell (Prayer, High Prayer, Metal Fires,
//     Blur) is cast by the marked unit's side, Black Prayer by the other side, and it is stated as
//     the byte the cast stores, without running the cast;
//   - the city, its walls and enchantments and the cards' city positions are not stated: the stat
//     protocol runs no routine that reads them (`Calc_Battlefield_Bonuses` takes structure 0, which the F399 path passes; F424).
//     `tools/mom131_attack_compare.js` states them for the attack.
//
// Usage: node tools/mom131_oracle_compare.js [fixtureName ...] [--all] [--json] [--oracle-only]
//   default prints disagreements and a skip census; --all prints every compared fixture.
// Requires python with unicorn on PATH (see tools/mom131_oracle.py).

const { execFileSync } = require('child_process');
const path = require('path');
const { prepareRealm, ORIGIN } = require('./preset_evaluation');

const VERSION = 'mom_1.31';
const ROWS = { a: 39, b: 40 };
const OWNER = { a: 0, b: 1 };

const RACES = {
  Barbarian: 0, Beastmen: 1, 'Dark Elf': 2, Draconian: 3, Dwarven: 4, Gnoll: 5, Halfling: 6,
  'High Elf': 7, 'High Men': 8, Klackon: 9, Lizardman: 10, Nomad: 11, Orc: 12, Troll: 13,
  Generic: 14, Nature: 16, Sorcery: 17, Chaos: 18, Life: 19, Death: 20,
};
const RANGED_TYPES = { none: 0xFF, boulder: 10, missile: 20, magic_c: 31, magic_s: 32,
  magic_n: 37, thrown: 100, fire: 101, lightning: 102, gaze_stoning: 103, gaze_multiple: 104,
  gaze_death: 105 };
const LEVELS = { normal: 0, regular: 1, veteran: 2, elite: 3, ultra_elite: 4, champion: 5 };
const WEAPONS = { normal: 0, magic: 1, mithril: 2, adamantium: 3 };

// Innate (template) abilities: [row field, bit].
const INNATE = {
  fireImmunity: ['Attribs_1', 0x0001], stoningImmunity: ['Attribs_1', 0x0002],
  missileImmunity: ['Attribs_1', 0x0004], illusionImmunity: ['Attribs_1', 0x0008],
  coldImmunity: ['Attribs_1', 0x0010], magicImmunity: ['Attribs_1', 0x0020],
  deathImmunity: ['Attribs_1', 0x0040], poisonImmunity: ['Attribs_1', 0x0080],
  weaponImmunity: ['Attribs_1', 0x0100], lucky: ['Attribs_1', 0x0400],
  caster: ['Attribs_1', 0x2000],
  immolation: ['Attribs_2', 0x08], fear: ['Attribs_2', 0x20],
  invisibility: ['Abilities', 0x0040], nonCorporeal: ['Abilities', 0x0800],
  createUndead: ['Abilities', 0x0080], largeShield: ['Abilities', 0x0002],
  longRange: ['Abilities', 0x0100], negateFirstStrike: ['Abilities', 0x8000],
  armorPiercing: ['attack_attributes', 0x0001], firstStrike: ['attack_attributes', 0x0002],
  doom: ['attack_attributes', 0x0010], destruction: ['attack_attributes', 0x0020],
  illusion: ['attack_attributes', 0x0040], dispelEvil: ['attack_attributes', 0x0800],
};
const DOS_SPECIAL = {
  poison: ['attack_attributes', 0x0004], lifeSteal: ['attack_attributes', 0x0008],
  stoningTouch: ['attack_attributes', 0x0080], deathTouch: ['attack_attributes', 0x0200],
  resistanceToAll: ['Attribs_2', 0x40], holyBonus: ['Attribs_2', 0x80],
};
// Requests. UE_* on the permanent record unless noted.
const UNIT_ENCHANTMENTS = {
  immolation: 0x00000001, guardianWind: 0x00000002, fear: 0x00000008,
  blackChannels: 0x00000010, wraithForm: 0x00000020, resistElements: 0x00000200,
  elementalArmor: 0x00000400, stoneSkin: 0x00000800, ironSkin: 0x00001000,
  invisibility: 0x00008000, resistMagic: 0x00040000,
  magicImmunity: 0x00080000, flameBlade: 0x00100000, eldritchWeapon: 0x00200000,
  trueSight: 0x00400000, holyWeapon: 0x00800000, bless: 0x02000000, lionheart: 0x04000000,
  giantStrength: 0x08000000, holyArmor: 0x20000000, righteousness: 0x40000000,
  invulnerability: 0x80000000,
};
const BATTLE_ENCHANTMENTS = { berserk: 0x00000004 };
const COMBAT_EFFECTS = { vertigo: 0x0001, mindStorm: 0x0008, shatter: 0x0010, weakness: 0x0020,
  blackSleep: 0x0040, warpAttack: 0x0080, warpDefense: 0x0100, warpResist: 0x0200,
  haste: 0x0800 };
const MUTATIONS = { ccDefense: 0x04, ccFlight: 0x08, ccFireBreath: 0x10, undead: 0x20 };
// [index when the caster is the strategic attacker, index otherwise] (F402: the store's odd byte
// is taken when the caster's player is not g_C586)
const OWN_SIDE_SPELLS = { metalFires: [0x0A, 0x0B], prayer: [0x0C, 0x0D], highPrayer: [0x0E, 0x0F],
  blur: [0x1C, 0x1D] };
const ENEMY_SIDE_SPELLS = { blackPrayer: [0x06, 0x07] };
const PLAYER_GLOBALS = { eternalNight: 0, holyArms: 19, charmOfLife: 21 };
const IGNORED = new Set(['marionettePrimary']);
const NODES = { none: -1, sorcery: 0, nature: 1, chaos: 2 };

// The BATTLE_UNIT fields compared: the stat and attack fields the stat routines write, and their
// accumulators. Movement, upkeep, positions and the display fields are not compared.
const COMPARED = ['melee', 'ranged', 'ranged_type', 'ammo', 'tohit', 'defense', 'resist', 'race',
  'Cur_Figures', 'hits', 'Max_Figures', 'Spec_Att_Attrib', 'Move_Flags', 'Attribs_1', 'Attribs_2',
  'Abilities', 'attack_attributes', 'Combat_Effects', 'melee_tohit', 'ranged_tohit', 'toblock',
  'Weapon_Plus1', 'melee_attack_attributes', 'ranged_attack_attributes', 'item_enchantments',
  'Extra_Hits', 'controller_idx', 'damage', 'front_figure_damage', 'enchantments', 'mana_max',
  'Poison_Strength', 'Gold_Melee', 'Gold_Ranged', 'Gold_Defense', 'Gold_Resist', 'Gold_Hits',
  'Grey_Melee', 'Grey_Ranged', 'Grey_Defense', 'Grey_Resist'];

function int(v, what) {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new Error(`${what} is ${JSON.stringify(v)}`);
  return n;
}

let realmRef = null;
// The prepared realm, and the three card-state readers the mapping needs beside its bindings.
function useRealm(realm) {
  const vm = require('vm');
  realmRef = { ...realm, ...vm.runInThisContext(
    '({ abilityUiDefs, cardStateAbilityUiKey, versionGatedClearedValue })') };
}

// The card's ability controls that are on, by source, as calc keys.
function markedKeys(card, source) {
  const out = [];
  for (const def of realmRef.abilityUiDefs()) {
    if (def.source !== source) continue;
    const uiKey = realmRef.cardStateAbilityUiKey(def);
    const value = card.abilities[uiKey];
    if (value === undefined || value === realmRef.versionGatedClearedValue(def)) continue;
    out.push(def.calcKey || def.key);
  }
  return out;
}

// Returns { spec } or { skip: reason }.
function specFor(state) {
  const g = state.globals;
  const skip = (why) => ({ skip: why });
  const defenderIsA = (g.strategicDefender || 'b') === 'a';
  const spec = { combat: { attacker: defenderIsA ? 1 : 0, defender: defenderIsA ? 0 : 1,
    structure: 0, node_type: -1, combat_enchantments: {}, passes: defenderIsA ? 1 : 2 },
    players: [{ globals: {} }, { globals: {} }], units: [] };
  if (g.nodeAura && g.nodeAura !== 'none') {
    if (!(g.nodeAura in NODES)) return skip(`nodeAura ${g.nodeAura}`);
    spec.combat.node_type = NODES[g.nodeAura];
  }
  const surge = int(g.chaosSurge || 0, 'chaosSurge');
  if (surge) spec.players[0].globals[10] = 1;          // 1.31 tests "any player"; one suffices
  if (surge > 1) spec.players[1].globals[10] = 1;
  if (g.trueLight) spec.combat.combat_enchantments[0x00] = 1;
  if (g.darkness) spec.combat.combat_enchantments[0x02] = 1;
  if (g.warpReality) spec.combat.combat_enchantments[0x04] = 1;
  for (const side of ['a', 'b']) {
    if (g.perSide[side].eternalNight) spec.players[OWNER[side]].globals[0] = 1;
    if (g.perSide[side].eyeOfHeaven) return skip(`${side}: eyeOfHeaven`);
  }
  for (const k of ['hurricane', 'poxHost', 'chaosConjunction']) if (g[k]) return skip(`global ${k}`);
  if (int(g.blazingEyes || 0, 'blazingEyes')) return skip('global blazingEyes');

  for (const side of ['a', 'b']) {
    const c = state[side];
    const id = c.identity;
    if (id.isHero) return skip(`${side}: hero`);
    if (c.armor !== 'normal') return skip(`${side}: armor ${c.armor}`);
    if (c.generic) return skip(`${side}: generic`);
    const unit = { owner: OWNER[side], level: LEVELS[c.level], weapon: WEAPONS[c.weapon],
      mutations: 0, enchantments: 0, damage: int(c.dmg, 'dmg'),
      battle: { enchantments: 0, combat_effects: 0 } };
    if (unit.level === undefined || unit.weapon === undefined) {
      return skip(`${side}: level ${c.level} / weapon ${c.weapon}`);
    }
    const innate = markedKeys(c, 'ability');
    const marked = markedKeys(c, 'enchantment').filter(k => !IGNORED.has(k) && !innate.includes(k));
    // Undead is a mutation of the permanent record (UM_UNDEAD), on a roster card as on a custom one.
    for (const k of innate) if (k in MUTATIONS) unit.mutations |= MUTATIONS[k];
    if (id.templateId !== null && id.templateId !== undefined) {
      unit.type = int(id.templateId, 'templateId');
    } else {
      if (!(id.baseRace in RACES)) return skip(`${side}: race ${id.baseRace}`);
      if (!(c.rtbType in RANGED_TYPES)) return skip(`${side}: rtbType ${c.rtbType}`);
      const toHit = int(c.toHitMod, 'toHitMod');
      if (toHit % 10) return skip(`${side}: toHitMod ${toHit}`);
      const row = { Melee: int(c.atk, 'atk'), Ranged: int(c.rtb, 'rtb'),
        ranged_type: RANGED_TYPES[c.rtbType], ammo: 0, To_Hit: toHit / 10,
        Defense: int(c.def, 'def'), Resist: int(c.res, 'res'), Hits: int(c.hp, 'hp'),
        Figures: int(c.figs, 'figs'), race: RACES[id.baseRace], Spec_Att_Attrib: 0, Attribs_1: 0,
        Attribs_2: 0, Abilities: id.baseFantastic ? 0x0001 : 0, attack_attributes: 0,
        Move_Flags: 0 };
      for (const k of innate) {
        if (k in DOS_SPECIAL && c.dosSpecial.flags[k]) continue;   // carried by dosSpecial below
        if (k in MUTATIONS) continue;                                // stated above
        if (!(k in INNATE)) return skip(`${side}: innate ${k}`);
        const [field, bit] = INNATE[k];
        row[field] |= bit;
      }
      const ds = c.dosSpecial;
      if (int(ds.magnitude, 'magnitude')) {
        row.Spec_Att_Attrib = int(ds.magnitude, 'magnitude');
        for (const [k, on] of Object.entries(ds.flags)) {
          if (!on) continue;
          const [field, bit] = DOS_SPECIAL[k];
          row[field] |= bit;
        }
      }
      unit.type = ROWS[side];
      unit.row = row;
    }
    // The oracle runs no cast admission: a marked request is written as landed.
    for (const k of marked) {
      if (k in UNIT_ENCHANTMENTS) unit.enchantments = (unit.enchantments | UNIT_ENCHANTMENTS[k]) >>> 0;
      else if (k in BATTLE_ENCHANTMENTS) unit.battle.enchantments |= BATTLE_ENCHANTMENTS[k];
      else if (k in COMBAT_EFFECTS) unit.battle.combat_effects |= COMBAT_EFFECTS[k];
      else if (k in MUTATIONS) unit.mutations |= MUTATIONS[k];
      else if (k in OWN_SIDE_SPELLS) {
        spec.combat.combat_enchantments[OWN_SIDE_SPELLS[k][OWNER[side] === spec.combat.attacker ? 0 : 1]] = 1;
      } else if (k in ENEMY_SIDE_SPELLS) {
        spec.combat.combat_enchantments[ENEMY_SIDE_SPELLS[k][1 - OWNER[side] === spec.combat.attacker ? 0 : 1]] = 1;
      }
      else if (k in PLAYER_GLOBALS) spec.players[OWNER[side]].globals[PLAYER_GLOBALS[k]] = 1;
      else return skip(`${side}: request ${k}`);
    }
    spec.units.push(unit);
  }
  return { spec };
}

// The port's battle record for side `side` at the click, as the oracle names its fields.
function portRecord(click, side) {
  const bu = click.run.g.BATTLE_UNIT[click.run.click.units[side]];
  const out = {};
  for (const field of COMPARED) {
    if (Array.isArray(bu[field])) bu[field].forEach((v, k) => { out[`${field}[${k}]`] = v; });
    else out[field] = bu[field];
  }
  return out;
}

function compareSide(port, engine) {
  const rows = [];
  for (const [field, value] of Object.entries(port)) {
    rows.push({ what: field, port: value, engine: engine[field], ok: value === engine[field] });
  }
  return rows;
}

function main() {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const asJson = args.includes('--json');
  const oracleOnly = args.includes('--oracle-only');
  const only = args.filter(a => !a.startsWith('--'));
  const { realm, presetVersions } = prepareRealm(VERSION);
  useRealm(realm);
  const names = Object.keys(realm.PRESETS).filter(n =>
    (realm.PRESETS[n].version || presetVersions[n]) === VERSION && (!only.length || only.includes(n)));

  const jobs = [];
  const skipped = {};
  const pending = [];
  for (const name of names) {
    const state = realm.presetToCardState(name, realm.PRESETS[name], { origin: ORIGIN, version: VERSION });
    const click = realm.portResolveCards(state.a, state.b, state.globals);
    if (!click.supported && !oracleOnly) { pending.push({ name, reasons: click.unsupported }); continue; }
    const r = specFor(state);
    if (r.skip) { (skipped[r.skip] = skipped[r.skip] || []).push(name); continue; }
    jobs.push({ name, click, spec: r.spec });
  }
  const out = jobs.length ? execFileSync('python', [path.join(__dirname, 'mom131_oracle.py'), '-'],
    { input: JSON.stringify(jobs.map(j => j.spec)), maxBuffer: 1 << 28 }).toString() : '[]';
  const results = JSON.parse(out);

  const report = [];
  jobs.forEach((job, i) => {
    const res = results[i];
    if (res.error) { report.push({ name: job.name, error: res.error }); return; }
    if (!job.click.supported) { report.push({ name: job.name, oracle: res.units }); return; }
    const sides = {};
    ['a', 'b'].forEach((side, k) => { sides[side] = compareSide(portRecord(job.click, side), res.units[k]); });
    report.push({ name: job.name, spec: job.spec, sides,
      agree: Object.values(sides).every(rows => rows.every(r => r.ok)) });
  });

  if (asJson) { console.log(JSON.stringify({ report, skipped, pending }, null, 1)); return; }
  const compared = report.filter(r => r.sides);
  const bad = report.filter(r => r.error || (r.sides && !r.agree));
  console.log(`MoM 1.31 fixtures: ${names.length}; port-supported and compared ${compared.length}; `
    + `agree ${compared.filter(r => r.agree).length}; disagree ${bad.length}; `
    + `pending ${pending.length}; skipped by the oracle mapping ${Object.values(skipped).flat().length}`);
  for (const r of (all ? report : bad)) {
    if (r.error) { console.log(`\n${r.name}: ORACLE ERROR ${r.error}`); continue; }
    if (!r.sides) continue;
    console.log(`\n${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}`);
    for (const [side, rows] of Object.entries(r.sides)) {
      const shown = all ? rows : rows.filter(x => !x.ok);
      if (shown.length) {
        console.log(`  ${side}: ` + shown.map(x => `${x.what} port ${x.port} engine ${x.engine}`
          + (x.ok ? '' : ' <<')).join('; '));
      }
    }
  }
  if (Object.keys(skipped).length) {
    console.log('\nskipped by the oracle mapping, by first unmapped feature:');
    for (const [why, list] of Object.entries(skipped).sort((x, y) => y[1].length - x[1].length)) {
      console.log(`  ${list.length}  ${why}`);
    }
  }
}

// tools/mom131_attack_compare.js reads the same card-to-engine mapping.
module.exports = { VERSION, specFor, useRealm };

if (require.main === module) main();
