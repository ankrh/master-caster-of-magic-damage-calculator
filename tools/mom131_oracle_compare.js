// INSTRUMENT: MoM 1.31 fixture derived stats against the game's own routines (tools/mom131_oracle.py). Read by whoever checks the MoM 1.31 fixture corpus against the binary.
'use strict';

// For every fixture whose version resolves to mom_1.31, map each card onto a MoM 1.31 engine
// state, run WIZARDS.EXE's own Load_Battle_Unit / Calc_Battlefield_Bonuses / BU_Construct /
// BU_Apply_Battlefield_Effects over it (tools/mom131_oracle.py), and set the result beside the
// calculator's `deriveUnitStats` for the same card. It reports; it asserts nothing.
//
// The mapping below is this instrument's own reading of the card, not the calculator's: it is
// built from the reconstruction's field constants (`Reference docs/DOS reconstructed/unitcalc.c`
// `UE_*`, `USA_*`, `BUE_*`, `CE_*`, `UM_*`, `ATT_*`) and never from calculator tables, so a
// disagreement can come from the calculator, from the fixture, or from this mapping. Read each
// one before believing it. A card using anything the mapping does not state is skipped, and the
// skip reason is printed.
//
// Conventions the mapping adopts (each is a choice, not a derivation):
//   - card a belongs to the tactical attacker (player 0), card b to the defender (player 1);
//   - a custom card is one unit-type row (a on row 39, b on row 40) with the card's numbers;
//     `toHitMod` is the row's To_Hit; `toHitRtbMod` and `toBlkMod` have no engine field, so the
//     to-hit and to-block comparisons subtract the card's base modifiers from the calculator's
//     published chance and compare the remainder with the engine's stored increments;
//   - a roster card is its own unexpanded row (`templateId` is the type index);
//   - a marked unit enchantment is an overland enchantment on the permanent record, except
//     Berserk, a combat spell, which goes on the battle record;
//   - a marked curse is a Combat_Effects bit; a side spell (Prayer, High Prayer, Metal Fires) is
//     cast by the marked unit's side, Black Prayer by the other side.
//
// Usage: node tools/mom131_oracle_compare.js [fixtureName ...] [--all] [--json]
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
  magic_n: 37, thrown: 100, fire: 101, lightning: 102 };
const LEVELS = { normal: 0, regular: 1, veteran: 2, elite: 3, ultra_elite: 4, champion: 5 };
const WEAPONS = { normal: 0, magic: 1, mithril: 2, adamantium: 3 };

// Innate (template) abilities: [row field, bit].
const INNATE = {
  fireImmunity: ['attribs_1', 0x0001], stoningImmunity: ['attribs_1', 0x0002],
  missileImmunity: ['attribs_1', 0x0004], illusionImmunity: ['attribs_1', 0x0008],
  coldImmunity: ['attribs_1', 0x0010], magicImmunity: ['attribs_1', 0x0020],
  deathImmunity: ['attribs_1', 0x0040], poisonImmunity: ['attribs_1', 0x0080],
  weaponImmunity: ['attribs_1', 0x0100], lucky: ['attribs_1', 0x0400],
  immolation: ['attribs_2', 0x08], fear: ['attribs_2', 0x20],
  invisibility: ['abilities', 0x0040], nonCorporeal: ['abilities', 0x0800],
  createUndead: ['abilities', 0x0080],
  armorPiercing: ['attack_attributes', 0x0001], doom: ['attack_attributes', 0x0010],
  illusion: ['attack_attributes', 0x0040], dispelEvil: ['attack_attributes', 0x0800],
};
const DOS_SPECIAL = {
  poison: ['attack_attributes', 0x0004], lifeSteal: ['attack_attributes', 0x0008],
  stoningTouch: ['attack_attributes', 0x0080], deathTouch: ['attack_attributes', 0x0200],
  resistanceToAll: ['attribs_2', 0x40], holyBonus: ['attribs_2', 0x80],
};
// Requests. UE_* on the permanent record unless noted.
const UNIT_ENCHANTMENTS = {
  enchantment_immolation: 0x00000001, guardianWind: 0x00000002, enchantment_fear: 0x00000008,
  blackChannels: 0x00000010, wraithForm: 0x00000020, resistElements: 0x00000200,
  elementalArmor: 0x00000400, stoneSkin: 0x00000800, ironSkin: 0x00001000,
  enchantment_invisibility: 0x00008000, resistMagic: 0x00040000,
  enchantment_magicImmunity: 0x00080000, flameBlade: 0x00100000, eldritchWeapon: 0x00200000,
  trueSight: 0x00400000, holyWeapon: 0x00800000, bless: 0x02000000, lionheart: 0x04000000,
  giantStrength: 0x08000000, holyArmor: 0x20000000, righteousness: 0x40000000,
  invulnerability: 0x80000000,
};
const BATTLE_ENCHANTMENTS = { berserk: 0x00000004 };
const COMBAT_EFFECTS = { vertigo: 0x0001, mindStorm: 0x0008, shatter: 0x0010, weakness: 0x0020,
  blackSleep: 0x0040, warpAttack: 0x0080, warpDefense: 0x0100, warpResist: 0x0200,
  haste: 0x0800 };
const MUTATIONS = { ccDefense: 0x04, ccFlight: 0x08, ccFireBreath: 0x10, undead: 0x20 };
// [attacker-cast index, defender-cast index]
const OWN_SIDE_SPELLS = { metalFires: [0x0A, 0x0B], prayer: [0x0C, 0x0D], highPrayer: [0x0E, 0x0F] };
const ENEMY_SIDE_SPELLS = { blackPrayer: [0x06, 0x07] };   // indexed by the caster's side
const PLAYER_GLOBALS = { holyArms: 19, charmOfLife: 21 };
const IGNORED = new Set(['marionettePrimary']);
const NODES = { none: -1, sorcery: 0, nature: 1, chaos: 2 };

function int(v, what) {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new Error(`${what} is ${JSON.stringify(v)}`);
  return n;
}

// Returns { spec } or { skip: reason }.
function specFor(state) {
  const g = state.globals;
  const skip = (why) => ({ skip: why });
  const spec = { combat: { attacker: 0, defender: 1, structure: 0, node_type: -1,
    combat_enchantments: {} }, players: [{ globals: {} }, { globals: {} }], units: [] };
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
    if (c.cityWalls !== 'none') return skip(`${side}: cityWalls`);
    if (c.armor !== 'normal') return skip(`${side}: armor ${c.armor}`);
    if (c.generic) return skip(`${side}: generic`);
    const unit = { owner: OWNER[side], level: LEVELS[c.level], weapon: WEAPONS[c.weapon],
      mutations: 0, enchantments: 0, damage: int(c.dmg, 'dmg'),
      battle: { enchantments: 0, combat_effects: 0 } };
    if (unit.level === undefined || unit.weapon === undefined) {
      return skip(`${side}: level ${c.level} / weapon ${c.weapon}`);
    }
    const input = cardInput(state, side);
    const innate = Object.keys(input.innateAbilities).filter(k => input.innateAbilities[k]);
    const marked = Object.keys(input.markedAbilities)
      .filter(k => input.markedAbilities[k] && input.markedAbilities[k] !== 'none'
        && !IGNORED.has(k) && !innate.includes(k));
    if (id.templateId !== null && id.templateId !== undefined) {
      unit.type = int(id.templateId, 'templateId');
    } else {
      if (!(id.baseRace in RACES)) return skip(`${side}: race ${id.baseRace}`);
      if (!(c.rtbType in RANGED_TYPES)) return skip(`${side}: rtbType ${c.rtbType}`);
      const toHit = int(c.toHitMod, 'toHitMod');
      if (toHit % 10) return skip(`${side}: toHitMod ${toHit}`);
      const row = { melee: int(c.atk, 'atk'), ranged: int(c.rtb, 'rtb'),
        ranged_type: RANGED_TYPES[c.rtbType], ammo: 0, to_hit: toHit / 10,
        defense: int(c.def, 'def'), resist: int(c.res, 'res'), hits: int(c.hp, 'hp'),
        figures: int(c.figs, 'figs'), race: RACES[id.baseRace], spec_att: 0, attribs_1: 0,
        attribs_2: 0, abilities: id.baseFantastic ? 0x0001 : 0, attack_attributes: 0,
        move_flags: 0 };
      for (const k of innate) {
        if (k in DOS_SPECIAL && c.dosSpecial.flags[k]) continue;   // carried by dosSpecial below
        if (!(k in INNATE)) return skip(`${side}: innate ${k}`);
        const [field, bit] = INNATE[k];
        row[field] |= bit;
      }
      const ds = c.dosSpecial;
      if (int(ds.magnitude, 'magnitude')) {
        row.spec_att = int(ds.magnitude, 'magnitude');
        for (const [k, on] of Object.entries(ds.flags)) {
          if (!on) continue;
          const [field, bit] = DOS_SPECIAL[k];
          row[field] |= bit;
        }
      }
      unit.type = ROWS[side];
      unit.row = row;
    }
    const landed = realmRef.deriveUnitStats(input).abilities;
    for (const k of marked) {
      const v = input.markedAbilities[k];
      // The oracle runs no cast admission. A request the calculator refused is dropped from the
      // engine state and the fixture is labelled, so what is compared is the stat routines alone.
      if (landed[k] === false) { (spec.refused = spec.refused || []).push(`${side}:${k}`); continue; }
      if (k in UNIT_ENCHANTMENTS) unit.enchantments = (unit.enchantments | UNIT_ENCHANTMENTS[k]) >>> 0;
      else if (k in BATTLE_ENCHANTMENTS) unit.battle.enchantments |= BATTLE_ENCHANTMENTS[k];
      else if (k in COMBAT_EFFECTS) unit.battle.combat_effects |= COMBAT_EFFECTS[k];
      else if (k in MUTATIONS) unit.mutations |= MUTATIONS[k];
      else if (k in OWN_SIDE_SPELLS) spec.combat.combat_enchantments[OWN_SIDE_SPELLS[k][OWNER[side]]] = 1;
      else if (k in ENEMY_SIDE_SPELLS) spec.combat.combat_enchantments[ENEMY_SIDE_SPELLS[k][1 - OWNER[side]]] = 1;
      else if (k in PLAYER_GLOBALS) spec.players[OWNER[side]].globals[PLAYER_GLOBALS[k]] = 1;
      else return skip(`${side}: request ${k}=${JSON.stringify(v)}`);
    }
    spec.units.push(unit);
  }
  return { spec };
}

let realmRef = null;
function useRealm(realm) { realmRef = realm; }
function cardInput(state, side) {
  return realmRef.cardStateToDerivationInput(state[side], state.globals);
}

const clip = (p) => Math.max(0, Math.min(1, p));
const near = (x, y) => Math.abs(x - y) < 1e-9;

function compareSide(c, d, e) {
  const rows = [];
  const cmp = (what, calc, engine) => rows.push({ what, calc, engine, ok: calc === engine });
  cmp('figures', d.figs, e.Max_Figures);
  cmp('melee', d.atk, e.melee);
  cmp('ranged', d.rtb, e.ranged);
  cmp('defense', d.def, e.defense);
  cmp('resist', d.res, e.resist);
  cmp('hits', d.hp, e.hits);
  // To hit and to block: the card's base modifiers are removed from the calculator side; the
  // engine side is 30% plus 10% per stored increment (the card's toHitMod is already in tohit).
  // Clamping of a chance belongs to combat-time assembly, which the oracle does not run, so a
  // chance the engine's increments put outside [0.1, 1] is shown but not compared.
  const hitM = 0.3 + (e.tohit + e.melee_tohit) / 10;
  const hitR = 0.3 + (e.tohit - int(c.toHitMod, 'toHitMod') / 10) / 10
    + int(c.toHitRtbMod, 'toHitRtbMod') / 100 + e.ranged_tohit / 10
    // The distance penalty is combat-time; the calculator folds it into the published chance.
    + (d.rtbDistPenalty || 0) / 100;
  const block = 0.3 + int(c.toBlkMod, 'toBlkMod') / 100 + e.toblock / 10;
  const chance = (what, calc, engine) => {
    const inRange = engine >= 0.1 - 1e-9 && engine <= 1 + 1e-9;
    rows.push({ what, calc, engine: Math.round(engine * 1e6) / 1e6,
      ok: inRange ? near(calc, engine) : true, note: inRange ? undefined : 'not compared: outside [0.1, 1]' });
  };
  chance('toHitMelee', d.toHitMelee, hitM);
  // A Doom attack publishes no to-hit chance on the calculator side.
  if ((d.rtb > 0 || e.ranged > 0) && !(e.attack_attributes & 0x0010)) chance('toHitRanged', d.toHitRtb, hitR);
  chance('toBlock', d.toBlock, block);
  return rows;
}

function main() {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const asJson = args.includes('--json');
  const only = args.filter(a => !a.startsWith('--'));
  const { realm, presetVersions } = prepareRealm(VERSION);
  useRealm(realm);
  const names = Object.keys(realm.PRESETS).filter(n =>
    (realm.PRESETS[n].version || presetVersions[n]) === VERSION && (!only.length || only.includes(n)));

  const jobs = [];
  const skipped = {};
  for (const name of names) {
    const state = realm.presetToCardState(name, realm.PRESETS[name], { origin: ORIGIN, version: VERSION });
    const r = specFor(state);
    if (r.skip) { (skipped[r.skip] = skipped[r.skip] || []).push(name); continue; }
    jobs.push({ name, state, spec: r.spec });
  }
  const out = execFileSync('python', [path.join(__dirname, 'mom131_oracle.py'), '-'],
    { input: JSON.stringify(jobs.map(j => j.spec)), maxBuffer: 1 << 28 }).toString();
  const results = JSON.parse(out);

  const report = [];
  jobs.forEach((job, i) => {
    const res = results[i];
    if (res.error) { report.push({ name: job.name, error: res.error }); return; }
    const sides = {};
    ['a', 'b'].forEach((side, k) => {
      const d = realm.deriveUnitStats(cardInput(job.state, side));
      sides[side] = compareSide(job.state[side], d, res.units[k]);
    });
    report.push({ name: job.name, spec: job.spec, sides, refused: job.spec.refused,
      agree: Object.values(sides).every(rows => rows.every(r => r.ok)) });
  });

  if (asJson) { console.log(JSON.stringify({ report, skipped }, null, 1)); return; }
  const bad = report.filter(r => r.error || !r.agree);
  console.log(`MoM 1.31 fixtures: ${names.length}; compared ${jobs.length}; `
    + `agree ${report.filter(r => r.agree).length}; disagree ${bad.length}; `
    + `skipped ${names.length - jobs.length}`);
  for (const r of (all ? report : bad)) {
    if (r.error) { console.log(`\n${r.name}: ORACLE ERROR ${r.error}`); continue; }
    console.log(`\n${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}`);
    for (const [side, rows] of Object.entries(r.sides)) {
      const shown = all ? rows : rows.filter(x => !x.ok);
      if (shown.length) {
        console.log(`  ${side}: ` + shown.map(x => `${x.what} calc ${x.calc} engine ${x.engine}`
          + (x.ok ? '' : ' <<') + (x.note ? ` (${x.note})` : '')).join('; '));
      }
    }
  }
  console.log('\nskipped, by first unmapped feature:');
  for (const [why, list] of Object.entries(skipped).sort((x, y) => y[1].length - x[1].length)) {
    console.log(`  ${list.length}  ${why}`);
  }
}

// tools/mom131_attack_compare.js reads the same card-to-engine mapping.
module.exports = { VERSION, specFor, useRealm };

if (require.main === module) main();
