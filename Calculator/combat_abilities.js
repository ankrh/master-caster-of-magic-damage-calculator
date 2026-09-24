// --- Combat Resolution: shared predicates and ability stat steps ---
// Pure functions with no DOM dependencies. Depends on engine.js.
// First of the combat sources; see index.html for the load order.

// --- Combat Resolution ---
// Pure functions with no DOM dependencies. Depends on engine.js.

// Ability accessors — guard against absent abilities objects.
function hasAbil(ab, key) { return !!(ab && ab[key]); }
function abilVal(ab, key, def) { return (ab && ab[key] != null) ? ab[key] : def; }
function abilDefined(ab, key) { return ab != null && ab[key] != null; }

// The write side of the same object, folding **within one source**: several controls of one
// list can name one `calcKey` — Flame Blade and its Warlord relabel both name `flameBlade` — and
// how two grants of one effect combine is an engine rule, not marshalling.
//
// A boolean is a record flag, and both engine families combine the two grants with the bitwise
// set the flag derivation literally is: `if (ench & UE_GUARDIAN_WIND) bu->Attribs_1 |=
// USA_IMMUNITY_MISSILES` (`unitcalc.c`, com1:0x8F51A) and `if U.EnchantmentFlags[EncGuardianWind]
// then U.missileImmunity := True` (`Units.RecalculateUnits.pas` $0059FD93). Neither ever clears
// the bit, so a grant onto a unit that already carries it is idempotent and the two OR rather
// than stack. The remaining arms are what a single source needs from a fold: a `select` keeps
// whichever source left its default behind, a `numcheck` keeps whichever supplied a value
// (`null` and `0` stay distinct states), and a `signed` number takes the later write, its sign
// being a direction rather than a magnitude to maximize.
//
// **A numeric key does not fold here (F252.2).** Neither engine ever combines two numbers on one
// unit at input: the DOS builds keep a per-player *maximum* of each provider's shared value byte
// and the recompute adds that one winner (`combat.c` 131:0x9AA1C, `unitcalc.c` 131:0x900C5), and
// CoM2/Warlord's `AddtoAuraTable` retains only the higher value per owner/type before the aura
// pass adds it once ($005976CC). The maximum is therefore taken at the position the sum is made,
// not at the boundary the values arrive on, and the only calc keys any two defs name numerically
// are the provided/received pair `holyBonus` and `resistanceToAll`, which
// `PROVIDED_RECEIVED_CALC_KEYS` (`ability_gating.js`) keeps apart for exactly that reason. A
// second numeric value here would be a fold the engine does not make, so it halts.
// PROVENANCE[abilityCalcKeyMerge]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/combat.c@span:19:2479e7f72df0edd5cef33c89 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:14:3580d32230eb923ea4a5b467 | Reference docs/DOS reconstructed/unitcalc.c@span:5:a4af7b8e027f6d6b80cf20d1
function mergeAbilityCalcValue(def, currentValue, nextValue) {
  if (def.type === 'bool') return !!currentValue || !!nextValue;
  if (def.type === 'select') {
    const defaultValue = def.options && def.options[0] ? def.options[0][0] : 'none';
    return nextValue !== defaultValue ? nextValue : (currentValue === undefined ? defaultValue : currentValue);
  }
  if (def.type === 'numcheck') return nextValue != null ? nextValue : (currentValue === undefined ? null : currentValue);
  if (def.signed) return nextValue || 0;
  if (currentValue !== undefined) {
    throw new Error(`mergeAbilityCalcValue: calc key '${def.calcKey || def.key}' was given a `
      + `second numeric value (${JSON.stringify(currentValue)} then ${JSON.stringify(nextValue)}). `
      + 'Two numbers for one key are two engine sources, and neither engine family folds them at '
      + 'input: it keeps the maximum and adds the winner once at the position of the sum. Take '
      + 'the maximum at that step instead (F252.2).');
  }
  return Math.max(0, nextValue || 0);
}

// Compatibility 10%-100% To-Hit clamp for isolated calculations such as Energy Cannon.
// Ordered unit thresholds and modern common-then-channel normalization are region-e steps
// PROVENANCE[clampPct]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/combat.c@span:20:cb4fa9e7501e8b1aefe9a152 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:26:68e7e2b7c0ba44df6f0af0aa
// STAT-FORMULA[clampPct]
function clampPct(base, mod) {
  return Math.min(1.0, Math.max(0.1, (base + mod) / 100));
}

// CoM2: remaining HP of the wounded top figure in a stack.
// If remHP is an exact multiple of hpPerFig, all figures are at full HP → return hpPerFig.
// STAT-FORMULA[woundedTopFigureHp]
// PROVENANCE[woundedTopFigureHp]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Combat.DamageHandling.pas@span:30:ee8d05c1beac22182b95fbf9 | Reference docs/Caster binary/Combat.ApplyAttack.pas@span:14:2f5764024a52fb0aae3ebf95 | Reference docs/Caster binary/Combat.ApplyAttack.pas@span:15:910123b625584f9e2f6b856c
function woundedTopFigHP(remHP, hpPerFig) {
  return remHP % hpPerFig || hpPerFig;
}

// Weapon type bonuses: { atk, def, toHit }
// Magical/Mithril/Adamantium: +10% To Hit on eligible melee, missile, boulder, and
// thrown channels. The exact per-engine presence/type gates are applied in stats.js.
// Mithril: +1 atk (melee, missile, boulder, thrown), +1 def
// Adamantium: +2 atk (same types), +2 def
// Dispatch wrapper only: the independently sourced formulas are the material cases below.
// The option set of the `#aWeapon`/`#bWeapon` controls and of `MATRIX_WEAPON_OPTIONS`. Membership
// is tested before the switch so `normal` — the loadout's "no material" member — keeps the zero
// row in `default:` while a value outside the set stops the run instead of silently reading as an
// unequipped unit (`SPEC.md`, *Out-of-range values stop the run*).
const WEAPON_MATERIALS = Object.freeze(['normal', 'magic', 'mithril', 'adamantium']);

function weaponBonus(type) {
  if (!WEAPON_MATERIALS.includes(type)) {
    throw new Error(
      `weaponBonus: weapon material '${type}' is not one of ${WEAPON_MATERIALS.join('/')}, `
      + `the option set of the Weapon Type control and of MATRIX_WEAPON_OPTIONS.`);
  }
  switch (type) {
    // STAT-FORMULA[weaponBonus:magic]
    // PROVENANCE[weaponBonus:magic]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:40:69469f057ab9fbf0bae6bf1c | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:19:5cf2b9b947be869791070ddc | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:1:7171af67ce10b8422e044eff | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:1:7171af67ce10b8422e044eff
    case 'magic':      return { atk: 0, def: 0, toHit: 10 };
    // STAT-FORMULA[weaponBonus:mithril]
    // PROVENANCE[weaponBonus:mithril]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:40:69469f057ab9fbf0bae6bf1c | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:19:5cf2b9b947be869791070ddc | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:1:7171af67ce10b8422e044eff | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:1:7171af67ce10b8422e044eff
    case 'mithril':    return { atk: 1, def: 1, toHit: 10 };
    // STAT-FORMULA[weaponBonus:adamantium]
    // PROVENANCE[weaponBonus:adamantium]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:40:69469f057ab9fbf0bae6bf1c | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:19:5cf2b9b947be869791070ddc | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:1:7171af67ce10b8422e044eff | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:1:7171af67ce10b8422e044eff
    case 'adamantium': return { atk: 2, def: 2, toHit: 10 };
    default:           return { atk: 0, def: 0, toHit: 0 };   // 'normal': no material
  }
}

// The option set of the `#aArmor`/`#bArmor` controls and of `MATRIX_ARMOR_OPTIONS`, kept beside
// the weapon set because the two are one loadout. Armour has no bonus table: the whole of its
// effect is `armor === 'orihalcon'` in `stats.js`, a positive predicate that reads every other
// spelling as an ordinary suit rather than raising. This is the membership test that read is
// guarded by (`SPEC.md`, *Out-of-range values stop the run*).
const ARMOR_MATERIALS = Object.freeze(['normal', 'orihalcon']);

// The six rungs of the experience ladder: the option set of the Unit Level control and of
// `MATRIX_LEVEL_OPTIONS`. Membership is tested before `getLevelBonuses`' switches so `normal` --
// level 1, Recruit -- keeps the zero row in each `default:` arm, while a seventh value stops the
// run instead of being read as an unpromoted unit, which would hide the whole ladder behind a
// plausible number (`SPEC.md`, *Out-of-range values stop the run*).
const LEVEL_LADDER = Object.freeze(
  ['normal', 'regular', 'veteran', 'elite', 'ultra_elite', 'champion']);

// The ordinal of a rung, for the three effects that scale with experience rather than reading the
// bonus table: Discipline's two thresholds, Soul Flay's per-level penalty and Psycho Force's
// halved-Resistance term. It takes the same argument the tables do — the level the record carries
// at the reading step — so an unlisted value stops rather than ranking as an unpromoted unit,
// which would silently withhold those writes (`SPEC.md`, *Out-of-range values stop the run*).
// The ordinal is 0-based; the scripts' `ALevel` counts Recruit as 1, so the two reads of it (Soul
// Flay and Psycho Force) add 1 at their own sites.
function levelRankOf(level) {
  const rank = LEVEL_LADDER.indexOf(level);
  if (rank < 0) {
    throw new Error(
      `levelRankOf: experience level '${level}' is not one of ${LEVEL_LADDER.join('/')}, `
      + 'the option set of the Unit Level control.');
  }
  return rank;
}

// Level bonuses vary by game version.
// CoM2 and Warlord are confirmed against their own Levelbonus.INI `[Normal]` sections — every
// value below matches (see `Reference docs/CoM2 data tables.md`, *Level bonuses*). Level 1
// (`Recruit`) is all zeros, so it maps to 'normal' here and the ladder starts at 'regular'.
// Note this ladder is applied to heroes too, though Levelbonus.INI gives them a separate
// 9-step `[Hero]` table with a different shape — tracked as D27.
//
// The secondary-attack columns are named for the arrays the engine indexes, because it indexes
// four of them independently. `ApplyLevelBonus`'s normal arm reads `NormalMissileRanged` or
// `NormalMagicRanged` by the base ranged type, `NormalThrown`, and `NormalBreath` for both
// breaths (Units.RecalculateUnits.pas:548-571); `@Init@LoadLevelBonusINI` fills all four from
// separate `[Normal]` keys, so a mod can make them disagree even though both shipped
// `Levelbonus.INI` files have MissileRanged/MagicRanged and Thrown/Breath column-identical.
// `ranged`/`thrown` are a different fact and stay: the DOS ladders have no tables at all, and
// those two keys are the cumulative values of their inline increments — MoM's ungated
// `bu->ranged++` steps, and CoM 1's table walk with and without its `ranged_type >= 100`
// skip. `com_6.08` and `com2_1.05.11` share a branch below only because their numbers agree.
// PROVENANCE[levelBonusDispatch]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:38:c8bc5c66456b29de687f535f | Reference docs/DOS reconstructed/unitcalc.c@span:40:cda85f7ef3216bc02ae3032b | Reference docs/DOS reconstructed/unitcalc.c@span:39:48331d18d44f1fab33f12268 | TABLE=Reference docs/DOS reconstructed/unitcalc.c@span:7:deff2f84492feaf68541f42d | Reference docs/DOS reconstructed/unitcalc.c@span:40:055f8353efb25e678c811dbd | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:37:2f0f9a3f42c55833499bb275 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:30:084e7cb2c790a6a561442fc8 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:37:6b5d3a7845cdf5334f585bbd | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:30:13dab7d938ce88eaff0bde1c
// STAT-FORMULA[levelBonusDispatch]
function getLevelBonuses(level, version) {
  if (!LEVEL_LADDER.includes(level)) {
    throw new Error(
      `getLevelBonuses: experience level '${level}' has no row in the ${version} level table `
      + `(expected one of ${LEVEL_LADDER.join('/')}).`);
  }
  const isMoM = isMoMVersion(version);
  const isWarlord = isWarlordVersion(version);
  if (isMoM) {
    switch (level) {
      // STAT-FORMULA[levelBonuses:mom:regular]
      // PROVENANCE[levelBonuses:mom:regular]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:38:c8bc5c66456b29de687f535f | Reference docs/DOS reconstructed/unitcalc.c@span:40:cda85f7ef3216bc02ae3032b
      case 'regular':    return { atk: 1, ranged: 1, thrown: 1, def: 0, res: 1, hp: 0, toHit: 0 };
      // STAT-FORMULA[levelBonuses:mom:veteran]
      // PROVENANCE[levelBonuses:mom:veteran]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:38:c8bc5c66456b29de687f535f | Reference docs/DOS reconstructed/unitcalc.c@span:40:cda85f7ef3216bc02ae3032b
      case 'veteran':    return { atk: 1, ranged: 1, thrown: 1, def: 1, res: 2, hp: 0, toHit: 0 };
      // STAT-FORMULA[levelBonuses:mom:elite]
      // PROVENANCE[levelBonuses:mom:elite]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:38:c8bc5c66456b29de687f535f | Reference docs/DOS reconstructed/unitcalc.c@span:40:cda85f7ef3216bc02ae3032b
      case 'elite':      return { atk: 2, ranged: 2, thrown: 2, def: 1, res: 3, hp: 1, toHit: 10 };
      // STAT-FORMULA[levelBonuses:mom:ultraElite]
      // PROVENANCE[levelBonuses:mom:ultraElite]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:38:c8bc5c66456b29de687f535f | Reference docs/DOS reconstructed/unitcalc.c@span:40:cda85f7ef3216bc02ae3032b
      case 'ultra_elite':return { atk: 2, ranged: 2, thrown: 2, def: 2, res: 4, hp: 1, toHit: 20 };
      // STAT-FORMULA[levelBonuses:mom:champion]
      // PROVENANCE[levelBonuses:mom:champion]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:38:c8bc5c66456b29de687f535f | Reference docs/DOS reconstructed/unitcalc.c@span:40:cda85f7ef3216bc02ae3032b
      case 'champion':   return { atk: 3, ranged: 3, thrown: 3, def: 2, res: 5, hp: 2, toHit: 30 };
      default:           return { atk: 0, ranged: 0, thrown: 0, def: 0, res: 0, hp: 0, toHit: 0 };
    }
  } else if (isWarlord) {
    // Warlord differs from CoM2 only at Ultra Elite and Champion (regular/veteran/elite
    // match CoM2):
    //   Ultra Elite: +5% to-hit, +1 attack, +1 thrown/breath, +1 armor (vs Elite)
    //   Champion:    +5% to-hit, +1 attack, +2 armor, +1 resistance (vs Ultra Elite)
    // "attack" raises both melee and ranged (lockstep, as in CoM2). The +1 mp/level
    // gains don't affect damage. Champion does NOT gain the +1 hp that CoM2 grants.
    switch (level) {
      // STAT-FORMULA[levelBonuses:warlord:regular]
      // PROVENANCE[levelBonuses:warlord:regular]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:37:6b5d3a7845cdf5334f585bbd | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:30:13dab7d938ce88eaff0bde1c
      case 'regular':    return { atk: 1, ranged: 1, missileRanged: 1, magicRanged: 1, thrown: 0, breath: 0, def: 0, res: 1, hp: 0, toHit: 0 };
      // STAT-FORMULA[levelBonuses:warlord:veteran]
      // PROVENANCE[levelBonuses:warlord:veteran]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:37:6b5d3a7845cdf5334f585bbd | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:30:13dab7d938ce88eaff0bde1c
      case 'veteran':    return { atk: 2, ranged: 2, missileRanged: 2, magicRanged: 2, thrown: 1, breath: 1, def: 1, res: 1, hp: 0, toHit: 0 };
      // STAT-FORMULA[levelBonuses:warlord:elite]
      // PROVENANCE[levelBonuses:warlord:elite]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:37:6b5d3a7845cdf5334f585bbd | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:30:13dab7d938ce88eaff0bde1c
      case 'elite':      return { atk: 2, ranged: 2, missileRanged: 2, magicRanged: 2, thrown: 1, breath: 1, def: 2, res: 2, hp: 1, toHit: 0 };
      // STAT-FORMULA[levelBonuses:warlord:ultraElite]
      // PROVENANCE[levelBonuses:warlord:ultraElite]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:37:6b5d3a7845cdf5334f585bbd | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:30:13dab7d938ce88eaff0bde1c
      case 'ultra_elite':return { atk: 3, ranged: 3, missileRanged: 3, magicRanged: 3, thrown: 2, breath: 2, def: 3, res: 2, hp: 1, toHit: 5 };
      // STAT-FORMULA[levelBonuses:warlord:champion]
      // PROVENANCE[levelBonuses:warlord:champion]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:37:6b5d3a7845cdf5334f585bbd | TABLE=Reference docs/Script source/Warlord 1.5.12.9/Levelbonus.INI@span:30:13dab7d938ce88eaff0bde1c
      case 'champion':   return { atk: 4, ranged: 4, missileRanged: 4, magicRanged: 4, thrown: 2, breath: 2, def: 5, res: 3, hp: 1, toHit: 10 };
      default:           return { atk: 0, ranged: 0, missileRanged: 0, magicRanged: 0, thrown: 0, breath: 0, def: 0, res: 0, hp: 0, toHit: 0 };
    }
  } else {
    switch (level) {
      // STAT-FORMULA[levelBonuses:com2:regular]
      // PROVENANCE[levelBonuses:com2:regular]: VERIFIED versions=com_6.08,com2_1.05.11; sources=Reference docs/DOS reconstructed/unitcalc.c@span:39:48331d18d44f1fab33f12268 | TABLE=Reference docs/DOS reconstructed/unitcalc.c@span:7:deff2f84492feaf68541f42d | Reference docs/DOS reconstructed/unitcalc.c@span:40:055f8353efb25e678c811dbd | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:37:2f0f9a3f42c55833499bb275 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:30:084e7cb2c790a6a561442fc8
      case 'regular':    return { atk: 1, ranged: 1, missileRanged: 1, magicRanged: 1, thrown: 0, breath: 0, def: 0, res: 1, hp: 0, toHit: 0 };
      // STAT-FORMULA[levelBonuses:com2:veteran]
      // PROVENANCE[levelBonuses:com2:veteran]: VERIFIED versions=com_6.08,com2_1.05.11; sources=Reference docs/DOS reconstructed/unitcalc.c@span:39:48331d18d44f1fab33f12268 | TABLE=Reference docs/DOS reconstructed/unitcalc.c@span:7:deff2f84492feaf68541f42d | Reference docs/DOS reconstructed/unitcalc.c@span:40:055f8353efb25e678c811dbd | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:37:2f0f9a3f42c55833499bb275 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:30:084e7cb2c790a6a561442fc8
      case 'veteran':    return { atk: 2, ranged: 2, missileRanged: 2, magicRanged: 2, thrown: 1, breath: 1, def: 1, res: 1, hp: 0, toHit: 0 };
      // STAT-FORMULA[levelBonuses:com2:elite]
      // PROVENANCE[levelBonuses:com2:elite]: VERIFIED versions=com_6.08,com2_1.05.11; sources=Reference docs/DOS reconstructed/unitcalc.c@span:39:48331d18d44f1fab33f12268 | TABLE=Reference docs/DOS reconstructed/unitcalc.c@span:7:deff2f84492feaf68541f42d | Reference docs/DOS reconstructed/unitcalc.c@span:40:055f8353efb25e678c811dbd | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:37:2f0f9a3f42c55833499bb275 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:30:084e7cb2c790a6a561442fc8
      case 'elite':      return { atk: 2, ranged: 2, missileRanged: 2, magicRanged: 2, thrown: 1, breath: 1, def: 2, res: 2, hp: 1, toHit: 0 };
      // STAT-FORMULA[levelBonuses:com2:ultraElite]
      // PROVENANCE[levelBonuses:com2:ultraElite]: VERIFIED versions=com_6.08,com2_1.05.11; sources=Reference docs/DOS reconstructed/unitcalc.c@span:39:48331d18d44f1fab33f12268 | TABLE=Reference docs/DOS reconstructed/unitcalc.c@span:7:deff2f84492feaf68541f42d | Reference docs/DOS reconstructed/unitcalc.c@span:40:055f8353efb25e678c811dbd | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:37:2f0f9a3f42c55833499bb275 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:30:084e7cb2c790a6a561442fc8
      case 'ultra_elite':return { atk: 3, ranged: 3, missileRanged: 3, magicRanged: 3, thrown: 1, breath: 1, def: 3, res: 2, hp: 1, toHit: 0 };
      // STAT-FORMULA[levelBonuses:com2:champion]
      // PROVENANCE[levelBonuses:com2:champion]: VERIFIED versions=com_6.08,com2_1.05.11; sources=Reference docs/DOS reconstructed/unitcalc.c@span:39:48331d18d44f1fab33f12268 | TABLE=Reference docs/DOS reconstructed/unitcalc.c@span:7:deff2f84492feaf68541f42d | Reference docs/DOS reconstructed/unitcalc.c@span:40:055f8353efb25e678c811dbd | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:32:729bd94fe9ce2cb9428c8f67 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:20:9bf061ae7a53bd811c325d52 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:37:2f0f9a3f42c55833499bb275 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/Levelbonus.INI@span:30:084e7cb2c790a6a561442fc8
      case 'champion':   return { atk: 3, ranged: 3, missileRanged: 3, magicRanged: 3, thrown: 1, breath: 1, def: 3, res: 2, hp: 2, toHit: 10 };
      default:           return { atk: 0, ranged: 0, missileRanged: 0, magicRanged: 0, thrown: 0, breath: 0, def: 0, res: 0, hp: 0, toHit: 0 };
    }
  }
}

// `Ismagicalranged` (`Units.RecalculateUnits.pas:2968-2975`) and the DOS engines' shot-type band
// `>= 30` both answer one question: is this projectile a magical one. The two engine families
// spell their tokens differently — the modern rosters carry `magic`/`magic_lightning`, the DOS
// rosters the realm split their `Battle_Unit_Attack_Magic_Realm` table really has — and this
// predicate is called from both paths, so it names both vocabularies.
function isMagicalRangedType(rangedType) {
  return rangedType === 'magic' || rangedType === 'magic_lightning'
    || rangedType === 'magic_c' || rangedType === 'magic_n' || rangedType === 'magic_s';
}

// --- Live slot type reads (M14) ---
//
// The type-list tests the engines' own gates make, asked of the record at the reading step's own
// position rather than of a pair advanced before the walk. A slot's identity — which record field
// it is — is fixed; what stands in that field is sequence state.
//
// `physicalRanged` is the DOS material body's Missile/Boulder pair, `magicalRanged` is
// `Ismagicalranged` (Units.RecalculateUnits.pas:2968-2975), and `breath` is the two independent
// breath fields, which the DOS-shaped shared slot also carries one at a time.
function slotHasPhysicalRanged(u, channel) {
  const rangedType = u[channel.rangedTypeField];
  return rangedType === 'missile' || rangedType === 'boulder';
}

function slotHasMagicalRanged(u, channel) {
  return isMagicalRangedType(u[channel.rangedTypeField]);
}

function slotHasThrown(u, channel) {
  return u[channel.thrownTypeField] === 'thrown';
}

// The two breath elements a thrown-type field can name, beside the magical-ranged vocabulary
// above: the same list decides whether a slot carries a Breath and whether a Thrown attack is
// elemental, so it is one fact about the type token and is named once here.
function isBreathThrownType(thrownType) {
  return thrownType === 'fire' || thrownType === 'lightning';
}

function slotHasBreath(u, channel) {
  return isBreathThrownType(u[channel.thrownTypeField]);
}

// The record's two independent Breath *fields*, which `U.firebreath > 0` and
// `U.lightningbreath > 0` (Units.RecalculateUnits.pas:878-882) test without a type gate because
// each is a field of its own. Which field a modern slot is, is record structure; the DOS-shaped
// shared slot is one value standing for ranged, Thrown, Breath or a gaze, so there it stays a
// live identity read.
function isBreathFieldSlot(u, channel) {
  if (channel.channelKey) {
    return channel.channelKey === 'fireBreath' || channel.channelKey === 'lightningBreath';
  }
  return slotHasBreath(u, channel);
}

// `Caster.exe`'s conventional ranged channel: the `SRanged` field itself in the modern record —
// whatever type stands in it, including while it is typeless — and the DOS-shaped shared slot
// while a strength stands in it. The slot arm is a strength test because the engine's own gate is
// `if U.ranged > 0` (`Units.RecalculateUnits.pas`): one value stands in that slot for ranged,
// Thrown, Breath or a gaze alike, so its type says which field it is standing in for, not
// whether the engine's test passes (G05.M).
function isConventionalRangedSlot(u, channel) {
  if (!channel || !channel.isCoM2) return false;
  return channel.channelKey ? channel.channelKey === 'ranged'
    : u[channel.strengthField] > 0;
}

// `Ismagicalranged(rt)` is False for `rt < 1` and otherwise the entry's `Ismagic` byte
// (Units.RecalculateUnits.pas:2968-2975), so every gate the engine writes as
// `not Ismagicalranged(U.rangedtype)` also passes on a unit whose ranged type is zero: `SRanged`
// is a field of the record, present whether or not the unit owns a ranged attack. The modern
// `ranged` channel *is* that field, so those gates admit it while it is still typeless. The
// DOS-shaped shared slot is a different thing — there `'none'` means the one shared value is
// carrying a Thrown, Breath or gaze attack instead — so it keeps the two names the DOS material
// body admits.
function isNonMagicalRangedFieldSlot(u, channel) {
  if (channel.isCoM2 && channel.channelKey === 'ranged') {
    return !isMagicalRangedType(u[channel.rangedTypeField]);
  }
  return slotHasPhysicalRanged(u, channel);
}

// The modern record's three secondary channels other than Thrown: conventional Ranged and the
// two independent Breath fields.
function isModernSecondarySlot(u, channel) {
  if (!channel || !channel.isCoM2) return false;
  if (channel.channelKey) {
    return channel.channelKey === 'ranged' || channel.channelKey === 'fireBreath'
      || channel.channelKey === 'lightningBreath';
  }
  return u[channel.rangedTypeField] !== 'none' || slotHasBreath(u, channel);
}

// PROVENANCE[supremeLightEligibility]: VERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:24:b1236fda671c45bc369f8550 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:23:b19d1884df8862734b87977a | TABLE=Reference docs/Script source/CoM2 1.05.11 base/RangedType.INI@span:39:8f03d3b4a323d9fa0b89b64d | TABLE=Reference docs/Script source/CoM2 1.05.11 base/RangedType.INI@span:5:cf1a2cb09950084992b45e7f | TABLE=Reference docs/Script source/Warlord 1.5.12.9/RangedType.INI@span:39:8f03d3b4a323d9fa0b89b64d | TABLE=Reference docs/Script source/Warlord 1.5.12.9/RangedType.INI@span:12:e137b286525bf5559c9b2cdb
// STAT-FORMULA[supremeLightEligibility]
function supremeLightActiveForUnit(abilities, unitType, version, rangedContext = {}) {
  const isCoMPlus = isCoMPlusVersion(version);
  if (!isCoMPlus || !hasAbil(abilities, 'supremeLight')) return false;
  if (isCoM1Version(version)) {
    return isMagicalRangedType(rangedContext.liveRangedType)
      || unitType === 'fantastic_life' || unitType === 'normal_life'
      // The calculator's Caster flag is its representation of a nonzero mana pool.
      || hasAbil(abilities, 'caster')
      || hasAbil(abilities, 'focusMagic')
      || isMagicalRangedType(rangedContext.baseRangedType);
  }
  return isMagicalRangedType(rangedContext.liveRangedType)
    || unitType === 'fantastic_life' || unitType === 'normal_life'
    // The calculator's Caster flag is its representation of a nonzero mana pool.
    || hasAbil(abilities, 'caster')
    || isMagicalRangedType(rangedContext.baseRangedType);
}

// `u` is the *calculated* record as it stands at `c:survivalInstinct`: both blocks read the
// running unit (`bu->race`, `U.Fantastic`), and the step's own `when` supplies it.
//
// The two families do not ask the same question of that record, which is why this takes the
// record rather than a unit-type token (G05.D). `Caster.exe` tests `if U.Fantastic`, the flag.
// CoM 1 tests `bu->race >= RACE_FIRST_FANTASTIC` (com1:0x8F27F) — a **race-byte** compare, so a
// realm race carrying a cleared Fantastic bit is admitted and a Fantastic bit over a mundane race
// is not, neither of which the token can express. `Reference docs/F277.3.dos-stat-schedule.md`
// records the same reading. Until G05.D the CoM 1 rule lived only in `dos_stat_schedule.js`'s
// per-step override, so the flat composer answered CoM 1 with the modern rule and the two paths
// disagreed on exactly those two records; the rule has one home now.
// PROVENANCE[survivalInstinctEligibility]: VERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:10:392fb79051e1dfb503869c27 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:9:b1ed625810a6547724965296
// STAT-FORMULA[survivalInstinctEligibility]
function survivalInstinctActiveForUnit(abilities, u, version) {
  const isCoMPlus = isCoMPlusVersion(version);
  if (!isCoMPlus || !hasAbil(abilities, 'survivalInstinct')) return false;
  // One contract for both arms. The CoM 1 race-byte read and the modern Fantastic read ask two
  // different questions of the *same* running record, so a missing record is a boundary error for
  // either. Validating here rather than inside one arm stops `u && u.race` from answering a
  // silent `false` on the CoM 1 side while `legacyUnitTypeFromLiveRecord` throws on the modern one.
  if (!u || typeof u !== 'object') {
    throw new TypeError(`survivalInstinctActiveForUnit: the unit record is ${JSON.stringify(u)}, `
      + 'not a record. Both arms read the running record at `c:survivalInstinct`.');
  }
  if (isCoM1Version(version)) {
    return dosRaceByteForGate(u.race, 'Survival Instinct com_6.08') >= 15;
  }
  return legacyUnitTypeFromLiveRecord(u).startsWith('fantastic_');
}

// C09.c.D / C09.c.M: `carrierPresent` is the native enchantment carrier, and it stands in for the
// card's mark rather than beside it. The gate is a conjunction of two independent halves and only
// the ability half is the cast: once `buffs:landLinking:cast` is the single route into the record,
// a marked card clears its mark and the carrier is what says the cast landed. The **record** half
// — Fantastic — is not converted and stays exactly where it is, because it is positional: CoM 1
// reads `bu->race >= RACE_FIRST_FANTASTIC` at com1:0x8F765 and Caster reads `if U.Fantastic`, both
// against the running record at this block, which is the reading F173 pins.
//
// `unitType` is the *calculated* record as it stands at `c:landLinking`: both blocks read the
// running unit (`bu->race`, `U.Fantastic`), and the step's own `when` supplies it.
// PROVENANCE[landLinkingEligibility]: VERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:10:233068cc98f57fe5ee4a9d3f | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:16:df8d58cf51472b304559af37
// STAT-FORMULA[landLinkingEligibility]
function landLinkingActiveForUnit(abilities, unitType, version, carrierPresent) {
  const isCoMPlus = isCoMPlusVersion(version);
  if (!isCoMPlus || !(hasAbil(abilities, 'landLinking') || carrierPresent)) return false;
  return !!unitType && unitType.startsWith('fantastic_');
}

// `(U.Fireimmunity or U.lightningresist)` — the **calculated** record, at the block's own
// position, and the decode note beside it says "current Fire Immunity or Lightning Resistance"
// in as many words. So this is a read of the running record rather than of the ability set, and
// it is `c:innerPower`'s `when`: `b:insulation` writes both flags in the earlier region, and a
// pre-sequence constant answered from before that write (F200). The other two terms of the old
// constant moved to where they belong — the version test is the `c:innerPower` scope row
// (`steps.js`), and the enchantment's own presence is the step's emission gate.
// PROVENANCE[innerPowerEligibility]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:7:63976f145f718df520e80186
// STAT-FORMULA[innerPowerEligibility]
function innerPowerActiveForUnit(record) {
  return !!record.fireImmunity || !!record.lightningResist;
}

// PROVENANCE[misleadEligibility]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:29:f8b72704f1366630a616f50f
// STAT-FORMULA[misleadEligibility]
function misleadActiveForUnit(abilities, liveFantastic, version) {
  if (!isModernVersion(version) || !hasAbil(abilities, 'mislead')) return false;
  return !liveFantastic;
}

// STAT-FORMULA[destinyEligibility]
// PROVENANCE[destinyEligibility]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:19:e90777a680ce0ccd0df5ea87
function destinyActiveForUnit(abilities, version) {
  return isModernVersion(version) && hasAbil(abilities, 'destiny');
}

// The realm a unit belongs to. Prefer the record's own `race` because the compact compatibility
// token cannot represent a realm-tagged hero (notably a Sanctified Warlord hero). The second
// argument is that race value — `u.race` at a step's position, or the `liveRace` the derivation
// publishes for combat resolution — rather than an identity object (F267.5).
// Calculator compatibility projection; not an independent source-authored formula.
function realmOfUnitType(unitType, liveRace = null) {
  const liveRealm = {
    Life: 'life', Death: 'death', Chaos: 'chaos', Nature: 'nature',
    Sorcery: 'sorcery', Arcane: 'arcane', 'No Heal': 'unaligned',
  }[liveRace];
  if (liveRealm) return liveRealm;
  const us = String(unitType || '');
  if (us.startsWith('fantastic_')) return us.slice('fantastic_'.length);
  if (us.startsWith('normal_')) return us.slice('normal_'.length);
  return null;
}

// True for non-fantastic, non-hero units — plain 'normal' and any realm-tagged
// normal unit such as 'normal_life'. These share normal-unit behaviour for
// Weapon Immunity, Blood Lust targeting, Mislead, etc.
// Calculator compatibility projection; source-owned eligibility stays with each consumer.
function isNormalUnitType(unitType) {
  const us = String(unitType || '');
  return us === 'normal' || us.startsWith('normal_');
}

const MODERN_SUPERNATURAL_DEFAULTS = Object.freeze({ starts: 0, ratio: 34 });

function roundTiesToEven(value) {
  if (!Number.isFinite(value)) return 0;
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
}

// MODDING.INI supplies SupernaturalStarts and SupernaturalRatio. Caster.exe applies those inputs
// as Round((hits - starts) * ratio / 100.0), where Delphi Round uses ties-to-even. The optional
// settings argument keeps this the moddable formula while the UI uses both shipped tables' 0/34.
// CoM 6.08 preserves the $2000 trait on its roster records, but D39's complete resolver shows its
// only $2000 test is dead. Its live (hits - 5) >> 1 floor is instead gated by Destruction $0020,
// so Supernatural deliberately supplies no CoM 6.08 callback.
// PROVENANCE[supernaturalMinimumDamage]: VERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/combat.c@span:14:802be6a30fdc261073ab86f3 | Reference docs/DOS reconstructed/combat.c@span:13:b21e0acf44cfeb8be8521eb9 | Reference docs/Caster binary/Combat.ApplyAttack.pas@span:17:f435321610de7c4db53837da | Reference docs/Caster binary/Combat.ApplyAttack.pas@span:4:c13764d5e17557e6d5f483a4 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:5:a414079b477c39f4e9b9f6f5 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:5:a414079b477c39f4e9b9f6f5
// STAT-FORMULA[supernaturalMinimumDamage]
function supernaturalMinDamageForHits(hits, version, settings = MODERN_SUPERNATURAL_DEFAULTS) {
  const modern = isModernVersion(version);
  if (hits <= 0) return 0;
  if (modern) {
    const starts = Number.isFinite(settings.starts) ? settings.starts : 0;
    const ratio = Number.isFinite(settings.ratio) ? settings.ratio : 34;
    return Math.max(0, roundTiesToEven((hits - starts) * ratio / 100));
  }
  return 0;
}

function supernaturalMinDamageFn(abilities, version) {
  if (!isModernVersion(version)) return null;
  const hasSupernatural = hasAbil(abilities, 'supernatural');
  const destinyActive = destinyActiveForUnit(abilities, version);
  if (!hasSupernatural && !destinyActive) return null;
  return hits => supernaturalMinDamageForHits(hits, version);
}

// Compute ranged distance penalty for missile/boulder attacks.
// Returns a negative percentage modifier or 0.
// MoM: -10% per full 3 tiles.
// CoM: -10% per full 4 tiles.
// CoM2: -10% at 4 tiles, then -3% per additional tile.
// Long Range caps the penalty at -10% in all versions, by clamping the step count to 1 — but
// only when it is already positive.
// CoM 1, CoM2, and Warlord exempt heroes entirely.
// How the DOS divisor and the hero exemption were established:
// `Reference docs/MoM binary analysis.md`, *Ranged distance penalty*.
// PROVENANCE[distancePenalty]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/combat.c@span:33:22975a3fffd0f231133eb550 | Reference docs/Caster binary/Combat.ResolutionHelpers.pas@span:21:b13db6265b2feaabf81fb261 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:6:791acb631b8f903c2812da35 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:3:fd8ae8fc654e2f8ef8afd276 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:6:791acb631b8f903c2812da35 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:3:fd8ae8fc654e2f8ef8afd276
// STAT-FORMULA[distancePenalty]
function distancePenalty(distance, rangedType, longRange, version, isHero) {
  const coMPlus = isCoMPlusVersion(version);
  const modern = isModernVersion(version);
  if (rangedType !== 'missile' && rangedType !== 'boulder') return 0;
  if (coMPlus && isHero) return 0;
  let penalty = 0;
  if (modern) {
    if (distance >= 4) penalty = -10 - 3 * (distance - 4);
  } else if (coMPlus) {
    penalty = -10 * Math.floor(distance / 4);
  } else {
    penalty = -10 * Math.floor(distance / 3);
  }
  if (longRange && penalty < -10) penalty = -10;
  return penalty;
}

// --- Ability Stat Modifiers ---
// One ability or enchantment that modifies a stat is one step, declared at the position its
// engine region gives it. Nothing is summed here: `deriveUnitStats` splices these into the
// single stat sequence (SPEC.md, *Stat derivation contract*), so an ordering finding lands as a
// step move rather than as a re-bucketing.
//
// `abilities` is a map of ability key -> value (bool true/false, or number).
// `version` is the game version string (e.g. 'mom_1.31', 'com_6.08', 'com2_1.05.11').
//
// Phase is evidence, not decoration: which region of the engine makes the write. The phase
// model is SPEC.md, *Phases*; how a step is assigned to one is CLAUDE.md, *Step authoring*.
// Each non-obvious attribution below cites the file:line that justifies it.
//
// An effect an engine orders differently is emitted as **two version-exclusive steps** rather
// than one step carrying a version predicate, so the divergence is a position in the list
// instead of a condition inside a step: `supremeLight` / `supremeLight:coM1`, `holyBonus` /
// `holyBonus:aura`. A step carrying `beforeHolyArmor` runs before Holy Armor's live Defense
// threshold in modern region `c`; `afterWarp` runs after the engine's Warp Creature block
// (SPEC.md, *Warp Creature ordering*).

// The slot rule, in one place: a bonus never conjures a slot the unit does not have, so a write
// is skipped when `ctx.slots` says the slot is dead. That is the aura pass's own gate — "to melee/ranged
// when the corresponding base attack exists" — and it is the rule every ability
// write below shares. Blaze of Glory's armor-to-melee transfer is the deliberate exception: it
// is not a bonus, and it is not built here.
//
// `slot` names which of the record's gates the engine's own test corresponds to. These are gate
// names, not field names — several of them reach the same field and differ only in what the
// engine tested before writing it:
//   melee           `B.attack > 0`: the **permanent** record's melee field carrying strength,
//                   which is what every compiled melee-presence test reads
//                   (Units.RecalculateUnits.pas:466, :543, :637, :2530). The permanent-record phases settle
//                   that record, so the derivation supplies this one as a predicate over the run
//                   context and it is called rather than read (F133)
//   rtb             every secondary strength field the derivation carries: the DOS engines'
//                   one shared `.ranged` slot, or one per modern attack channel
//   ranged          `Caster.exe`'s narrow `unitT.ranged` — the conventional ranged attack only,
//                   so Thrown, both Breaths and the gazes never take the write
//   rangedField     the record's `U.ranged` field itself, whatever type stands in it, resolved
//                   against the record at the writing step's own position (`isRangedFieldSlot`)
//   rangedOrThrown  Caster.exe's conventional-ranged and Thrown fields, excluding both Breaths
//                   and every gaze field
//   rangedOrBreath  Caster.exe's conventional-ranged and two Breath fields, excluding Thrown and
//                   every gaze field
//   persistentRanged  `B.ranged > 0`: the permanent record's Ranged field carrying strength,
//                   tested without regard to what the calculated record holds — resolved
//                   against `ctx.base`, the record `a:baseCopy` publishes (F244.3i)
// and three that name the **DOS shared `.ranged` byte** by the test their own block makes on it.
// One byte carries conventional ranged, Thrown, Breath and a gaze there, so each of these writes
// the slot's strength field **and** the record's gaze mirrors of it (`channel.gazeMirrors`) —
// one field, one gate (F135):
//   rangedTyped     `bu->ranged_type != RAT_NONE`, the -1 sentinel and not a strength test, so a
//                   gaze template shipping strength 0 takes the write
//   rangedStrength  `bu->ranged > 0`, the byte's live strength at the block's own position
//   rangedUngated   no gate at all: the write reaches the byte whatever stands in it, and the
//                   region-`e` floor settles the result
// `whereStrength` is an optional extra test on the slot's live strength, for the blocks that
// make one (the aura pass's own `if U.ranged > 0`).
//
// The secondary-attack gates resolve against the derivation's slots (`ctx.channels`), one per
// record strength field: the DOS engines run one, the modern engines one per attack channel.
// Each slot carries its own `slots` gates and its own type fields, so one write lands on every
// field the engine writes and on no other.
//
// The modern record's independent **Doom Gaze field** is deliberately not in that list, and this
// function has no arm for it. It is a view of no attack slot, so no dead-slot abstraction covers
// it and a write reaches it only from a block that names it — of which the recalculation has
// exactly two, each written where its block is rather than through here: Focus Magic's
// `if U.doomgaze > 0 then` ($0059A66D) and Blazing Eyes ($005A1E16), which conjures the field
// where it is absent — `if U.doomgaze = 0` grants 3, otherwise +1. Both are steps of their own in
// `stats_sequence.js` (`c:focusMagic`, `c:blazingEyes`).
// A `doomGazeField` argument therefore falls through to `slotGateAdmits` and throws (F143).
const DOS_SHARED_SLOT_GATES = ['rangedTyped', 'rangedStrength', 'rangedUngated'];

// The channel list a step writes through. A context that names none is a DOS record, whose one
// shared slot stands for ranged, Thrown, Breath and the gazes at once — so the fallback is that
// slot's field triple. Every step that walks channels itself takes the list from here, so the
// DOS shape is stated once rather than re-spelled beside each walk.
function contextChannels(ctx) {
  return (ctx && ctx.channels)
    || [{ strengthField: 'rtb', rangedTypeField: 'rangedType', thrownTypeField: 'thrownType',
      slots: (ctx && ctx.slots) || null }];
}

function addToSlot(u, ctx, slot, value, whereStrength) {
  const slots = (ctx && ctx.slots) || null;
  if (slot === 'melee') {
    if (!slots || slots.melee(ctx)) u.atk += value;
    return;
  }
  const channels = contextChannels(ctx);
  for (const channel of channels) {
    if (!slotGateAdmits(u, channel, slot, ctx)) continue;
    if (whereStrength && !whereStrength(u[channel.strengthField])) continue;
    u[channel.strengthField] += value;
    // Only the three shared-byte gates carry the gaze mirrors with them. The modern gates name
    // record fields that hold no gaze, so a write through one of those reaches no gaze.
    if (!DOS_SHARED_SLOT_GATES.includes(slot)) continue;
    for (const mirror of channel.gazeMirrors || []) u[mirror] += value;
  }
}

// The secondary-strength gates, resolved against the record the sequence is mutating rather than
// predicted once before the walk (M14). Only `persistentRanged` is not a live read: it is
// `B.ranged > 0`, a fact of the permanent record, which answers the same at every position — so
// the slot carries a predicate over the run context and reads `ctx.base` through it, exactly as
// the `melee` gate does (F244.3i). `rtb` is the general dead-slot abstraction; the three DOS shared-byte gates
// below transcribe one block's own test instead, which is what a gaze record needs because its
// presence is a type fact and its strength may be empty. A slot with no gates at all — a caller that supplied none — admits every
// write, which is the shape the DOS-shaped fallback channel above relies on.
function slotGateAdmits(u, channel, gate, ctx) {
  if (gate === 'rangedField') return isRangedFieldSlot(u, channel);
  if (!channel || !channel.slots) return true;
  if (gate === 'persistentRanged') return !!channel.slots.persistentRanged(ctx);
  if (gate === 'rtb') return isLiveSlot(u, channel);
  if (gate === 'ranged') return isLiveSlot(u, channel) && u[channel.rangedTypeField] !== 'none';
  // The dead-slot rule's one source-backed exception: neither `Dec(U.ranged, 5)` nor
  // `Dec(U.thrown, 5)` has a positivity or a type gate (Units.RecalculateUnits.pas:2281-2295), so
  // each reaches its field while that field still stands empty and typeless, and the region-`e`
  // clamp settles the result. Being one of those two fields is all this gate asks (F100).
  if (gate === 'rangedOrThrown') return isModernRangedOrThrownSlot(u, channel);
  // `if U.ranged > 0`, `if U.firebreath > 0` and `if U.lightningbreath > 0` — three named record
  // fields, each carrying its own strength test, and Thrown named by none of them
  // (Units.RecalculateUnits.pas:1877-1884). Which field a slot is, is record structure; the
  // per-field strength test is the caller's `whereStrength` (F139).
  if (gate === 'rangedOrBreath') return isModernSecondarySlot(u, channel);
  // The three DOS shared-byte gates, each the test its own block makes on `bu->ranged` (F135).
  // `rangedUngated` has no test: `bu->ranged--` at Black Prayer (131:0x907F0, com1:0x9054A) and
  // `bu->ranged -= 5` at Mind Storm (131:0x9095E, com1:0x906D1) are unconditional stores, and the
  // terminal floor settles what they leave behind.
  if (gate === 'rangedUngated') return true;
  // `bu->ranged > 0` — the live byte, which is CoM 1's Holy Bonus block (com1:0x900E8).
  if (gate === 'rangedStrength') return u[channel.strengthField] > 0;
  if (gate === 'rangedTyped') return dosSharedSlotTyped(u, channel);
  throw new Error(`unknown slot gate ${gate}`);
}

// `bu->ranged_type != RAT_NONE` — Black Channels (131:0x8F437), CoM 1's Animated (com1:0x8F4EB)
// and CoM 1's Tactician hero grant (`> RAT_NONE`, com1:0x90AEC). `RAT_NONE` is the -1 sentinel,
// so **every** type passes, the three gaze types (raw 103/104/105) included, and a Gorgon shipping
// `Gaze(Stoning)` at Ranged 0 takes the write with its strength still empty. The calculator holds
// a gaze type in neither of the slot's two type fields — `GAZE_TYPES` is not in `RANGED_TYPES` or
// `THROWN_TYPES` (`data.js`) — so the record's gaze fact is the third term.
function dosSharedSlotTyped(u, channel) {
  if (!channel) return true;
  return u[channel.rangedTypeField] !== 'none'
    || u[channel.thrownTypeField] !== 'none'
    || (!channel.isCoM2 && channel.gazeType !== 'none');
}

// A slot is **alive** when the record shows an attack standing in it: a type that names one, or
// strength the permanent record supplied. This is the dead-slot rule (SPEC.md, *The step model*)
// asked at the writing step's own position, so a slot a later step fills is dead until that step
// runs and a slot an earlier step created is alive from there on. Strength alone does not settle
// it, because the ungated decrements drive a live field to zero and below and the region-`e`
// clamp settles the result.
function isLiveSlot(u, channel) {
  if (!channel) return true;
  return channel.calcBaseRtb > 0
    || u[channel.strengthField] > 0
    || u[channel.rangedTypeField] !== 'none'
    || u[channel.thrownTypeField] !== 'none';
}

// `Dec(U.thrown, 5)` and its neighbours name the modern record's Ranged and Thrown fields and
// exclude both Breaths (Units.RecalculateUnits.pas:2273-2295). Which field a slot is, is record
// structure for the modern channels; the DOS-shaped shared slot is one value standing for
// conventional ranged, Thrown, Breath or a gaze, so there it is a live identity read.
function isModernRangedOrThrownSlot(u, channel) {
  if (!channel || !channel.isCoM2) return false;
  if (channel.channelKey) {
    return channel.channelKey === 'ranged' || u[channel.rangedTypeField] !== 'none'
      || isThrownFieldSlot(u, channel);
  }
  return u[channel.rangedTypeField] !== 'none' || isThrownFieldSlot(u, channel);
}

// `SThrown` is a field of the record, not an attack the unit owns, so which slot is that field is
// a structural question asked of the record at the reading step's own position. The modern
// `thrown` channel is `SThrown` until an earlier write spends it: Lightning Blade assigns
// `SLightningBreath` and clears `SThrown` (CreateUnit.CAS!NOBARAY!+10..+15 ": new effect of Altar of Storm, all units recruit from the city gains +1 lightning breath, if unit already have thrown then convert innate thrown to innate lightning breath :" "ENDOFUNIQUEBUILDING"), and Focus Magic moves its
// contents into `SRanged` (Units.RecalculateUnits.pas:885-891). Neither leaves `SThrown` behind.
// The DOS-shaped shared slot is one value standing for conventional ranged, Thrown, Breath or a
// gaze, so it is the Thrown field while it carries Thrown or while it stands free — which is what
// the ungated `Dec(U.thrown, …)` writes reach, and what a later grant claims.
function isThrownFieldSlot(u, channel) {
  if (!channel) return false;
  const rangedType = u[channel.rangedTypeField];
  const thrownType = u[channel.thrownTypeField];
  if (channel.channelKey) {
    return channel.channelKey === 'thrown' && rangedType === 'none'
      && thrownType !== 'fire' && thrownType !== 'lightning';
  }
  return rangedType === 'none' && (thrownType === 'thrown' || thrownType === 'none');
}

// `U.ranged` names a **field of the unit record**, not an attack the unit owns, so which slot
// that field is cannot be answered by a type test alone (F96). The modern `ranged` channel is
// `SRanged` whatever type stands in it — including while it is typeless, which is why the
// region-`c` `not Ismagicalranged` writers reach it. The DOS-shaped shared slot is a different
// thing: one value stands for conventional ranged, Thrown, Breath or a gaze there, so it is the
// Ranged field only while it carries a conventional ranged type. The record is read at the
// calling step's own position, so a type write an earlier step made — `d:blazeOfGlory` empties
// the Ranged field and retypes the shared slot — is visible to it.
function isRangedFieldSlot(u, channel) {
  if (!channel) return false;
  if (channel.channelKey === 'ranged') return true;
  const field = channel.rangedTypeField;
  return !!field && u[field] !== 'none';
}

function getAbilityStatSteps(abilities, version, identityPredicates = {}) {
  const steps = [];
  // The record's secondary strength fields, and the two shapes an ability write over them takes:
  // `attackWrites` for a write that reaches the strength fields alone, `rtbWrites` for one that
  // also reaches the two gaze strengths.
  const declared = identityPredicates.strengthFields;
  const attackWrites = declared && declared.length ? [...declared] : ['rtb'];
  const rtbWrites = [...attackWrites, 'gaze', 'doomGaze'];
  const abilityStep = (id, phase, options) => {
    steps.push(statStep({ id, phase, ...options }));
  };
  // A position *within* region c, not a region of its own: every engine writes some of `c`
  // after its Warp Creature block, and which effects those are is the version divergence.
  // CoM 1 moved Warp to the front (0x907AA), so its Darkness, Supreme Light and Tactician all
  // land here; CoM2/Warlord run Warp late (+0x0BA3C) with only Tactician (+0x0C890) after it.
  const afterWarp = { afterWarp: true };
  // Caster.exe tests Holy Armor at +0x07407. These compiled unit-enchantment blocks have
  // already written their stats there; global/combat-global effects and curses have not.
  const beforeHolyArmor = { beforeHolyArmor: true };
  const isCoMPlus = isCoMPlusVersion(version);
  const isCoM1 = isCoM1Version(version);
  // The hero flag, not the compact unit-type token. Two blocks below branch on hero-ness, and
  // every engine spells that as a hero predicate over the unit record — `U.ishero`
  // (Units.RecalculateUnits.pas:2417), `_UNITS[].Hero_Slot >= 0` (com1:0x90AB4), `ISHERO(U)`
  // (UnitCalcPre.CAS!NOVAMPIRISM!+3 "IF ( ISHERO(U) = 0 ) THEN { GOTO", OLSpell.CAS!NOTMARKOFCONQUEROR!+7 "IF (ISHERO(TU)=0) THEN {") — never as a race or Fantastic test. Reading them off
  // the live token instead made any Fantastic conversion answer the hero question (F187).
  const isHeroUnit = !!identityPredicates.isHero;
  // Modern UnitT carries combatsummoned. Cast-mode identity consumers must read that native
  // field at their own position; the flat path retains the public ability projection fallback.
  const combatSummonedAt = identityPredicates.combatSummonedAt
    || (() => !!abilities.combatSummoned);
  // The two eligibility predicates that read the *calculated* identity. The caller supplies them
  // as functions of the running record, so each is answered where its own block stands (F163).
  const misleadEligibleAt = identityPredicates.misleadEligible || (() => true);
  const nativeMislead = !!identityPredicates.nativeMislead;
  const survivalInstinctEligibleAt = identityPredicates.survivalInstinctEligible || (() => true);
  // C05.a.D / C05.a.M: the Animate Dead block's gate, a function of the running record. The
  // fallback is this file's `() => true` convention, matching the two predicates above. It is not
  // the marked half: the engine has no marked route into this block, so defaulting to one would
  // let a future predicate-less caller silently reinstate mark-gating for `c:animated` - the
  // route `animatedEligible` (`stats.js`) exists to refuse.
  const animatedEligibleAt = identityPredicates.animatedEligible || (() => true);
  // The Outlander reform block's eligibility record (`deriveOutlanderReformRecord`,
  // `stats_identity.js`). Battle Armor and Magitek Engine are two of the nine states the
  // calculator used to carry as ability labels with no engine flag behind them, so each is the
  // gate of the step below rather than a key on the unit's ability map (F198, F244.3e). The
  // record also carries the `when` of the five permanent writes F244.3d and F244.3e positioned —
  // `armorclad`, `powerEngine`, `magitekScience`, `militaryDrilling` and `temporalEngineering` —
  // and the research states read outside that function.
  const outlanderReform = identityPredicates.outlanderReform || {};
  // What a stackmate provides. The provided/received pair is two quantities sharing one calc key,
  // so the boundary keeps them apart and the *candidates* are collected here while the comparison
  // between them is made inside the step, at the position each engine makes it
  // (`ability_gating.js`, `PROVIDED_RECEIVED_CALC_KEYS`; F252.2).
  const receivedAbilities = identityPredicates.receivedAbilities || {};
  // A candidate is absent or an integer. An absent one is no provider at all and drops out; a
  // value outside the domain stops the run naming the key, the side that supplied it and what was
  // expected, rather than being truncated or floored into range (`CLAUDE.md`, *Architecture*:
  // fail loud). Both engines carry these as signed record bytes, so a negative is in the domain —
  // it simply never reaches a step, because every consumer gates on a positive maximum.
  const auraCandidate = (value, key, side) => {
    if (value === undefined || value === null) return null;
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      throw new Error(`getAbilityStatSteps: '${key}' ${side} is ${JSON.stringify(value)}, which is `
        + 'not an integer. Holy Bonus and Resistance to All are whole signed record values in '
        + 'every engine; state an integer or state nothing.');
    }
    return value;
  };
  const providedAndReceived = key => [
    auraCandidate(abilVal(abilities, key, undefined), key, 'as the unit provides it'),
    auraCandidate(abilVal(receivedAbilities, key, undefined), key, 'as a stackmate provides it'),
  ].filter(value => value !== null);
  // The comparison itself, called from inside a step's `apply`. With no candidate there is no
  // provider and the sum takes nothing.
  const maxCandidate = candidates => (candidates.length ? Math.max(...candidates) : 0);

  // Holy Bonus: +X to melee attack, defense, resistance.
  // CoM v6.05+ and CoM2: also +X to ranged attack.
  //
  // CoM2/Warlord run it as **aura type 1 in region `e`**, after `d` and after the Warps — not
  // in `a`, where the pre-map judgment put it (CoM2 analysis, *The aura pass*).
  // The aura table merges sources by maximum rather than summing them, and since F252.2 the two
  // sources reach here as two values — the unit's own Holy Bonus and the one it receives — with
  // the maximum taken at this position rather than folded at the input boundary. Both attack
  // writes are gated on the **permanent**
  // record — `if B.attack > 0` and `if B.ranged > 0` (Units.RecalculateUnits.pas:2530,2535) —
  // and neither tests a type: the ranged half asks only whether the permanent record's Ranged
  // field carries strength, which is the `persistentRanged` gate. It reaches that one field, so
  // a Thrown or Breath attack takes no bonus, and a Ranged field the calculated record has since
  // emptied or retyped still takes it.
  //
  // MoM and CoM 1 keep phase a: intrinsic unit ability, no CAS implementation, and no aura
  // pass in either DOS recompute.
  const holyBonusCandidates = providedAndReceived('holyBonus');
  const hb = maxCandidate(holyBonusCandidates);
  if (hb > 0) {
    const isCoM2 = isModernVersion(version);
    // PROVENANCE[holyBonus]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:17:be00bc2f90338549d6e09741 | Reference docs/DOS reconstructed/unitcalc.c@span:24:355495d2e88ef940a57b8515
    if (isCoM2) {
      abilityStep('holyBonus', 'e', { writes: ['atk', 'def', 'res', ...attackWrites],
        apply: (u, ctx) => {
          // The maximum between provided and received is taken *here*, at the aura pass, which
          // is where `AddtoAuraTable` ($005973A4) has already discarded the loser and the
          // receiving loop ($005A6827) adds the survivor once (F252.2).
          const value = maxCandidate(holyBonusCandidates);
          addToSlot(u, ctx, 'melee', value); u.def += value; u.res += value;
          addToSlot(u, ctx, 'persistentRanged', value);
        } });
    } else if (isCoMPlus) {
      // CoM 1's ranged half is `if (bu->ranged > 0) bu->ranged += cl` (com1:0x900E8), a live
      // strength test on the one shared byte — so it reaches a gaze only once that byte carries
      // strength. MoM and CP have no ranged half at all (131:0x900C5 writes melee alone).
      abilityStep('holyBonus', 'a', { writes: ['atk', 'def', 'res', ...rtbWrites],
        apply: (u, ctx) => {
          // The per-controller battlefield maximum (131:0x9AA1C) is what the recompute adds, so
          // the comparison belongs at this step and not at the input boundary (F252.2).
          const value = maxCandidate(holyBonusCandidates);
          addToSlot(u, ctx, 'melee', value); u.def += value; u.res += value;
          addToSlot(u, ctx, 'rangedStrength', value);
        } });
    } else {
      abilityStep('holyBonus', 'a', { writes: ['atk', 'def', 'res'],
        apply: (u, ctx) => {
          const value = maxCandidate(holyBonusCandidates);
          addToSlot(u, ctx, 'melee', value); u.def += value; u.res += value;
        } });
    }
  }

  // Animate Dead's Animated buff in CoM/CoM2: +1 to every existing attack channel,
  // +1 defense, +10% To Hit, and Weapon Immunity (RecalculateUnits $0059F7D8..$0059FBD0).
  // Weapon Immunity is added in combat flow; the stat bonuses are applied here.
  // Phase c: a spell effect with no CAS implementation.
  // C05.a.D / C05.a.M: emitted for every in-scope build whether or not the card marks the key -
  // a step emitted only on a marked card could never fire from a carrier an admitted cast wrote -
  // and gated by `animatedEligibleAt`, which reads the carrier alone — both engine blocks do
  // (`if (ench & UE_ANIMATED)` com1:0x8F4D0, `if U.EnchantmentFlags[EncAnimated]` $0059F7D8).
  if (isCoMPlus) {
    // PROVENANCE[animated]: VERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:18:c8375636d2d3d88ca4eaae97 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:28:859998a2522c86efb243689d
    abilityStep('animated', 'c', { ...beforeHolyArmor,
      writes: ['atk', 'def', ...(isCoM1 ? rtbWrites : attackWrites), 'toHit'],
      when: (u, runCtx) => animatedEligibleAt(u, runCtx),
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'melee', 1); u.def += 1;
        // CoM 1 writes the one shared byte under `if (bu->ranged_type != RAT_NONE)`
        // (com1:0x8F4EB), so the gaze strengths in it move with it and a strength-0 gaze
        // template still takes the +1. The modern block writes ranged, Thrown and both Breaths
        // separately and leaves the independent gaze fields alone.
        if (isCoM1) addToSlot(u, ctx, 'rangedTyped', 1);
        else addToSlot(u, ctx, 'rtb', 1);
        u.toHit += 10;
      } });
  }

  // Resistance to All: +X to resistance.
  // CoM2/Warlord feed it into **aura type 3 in region `e`** — the Prayermaster aura — so it
  // runs after `d` and after the Warps, and competes with Prayermaster by maximum rather than
  // stacking with it (CoM2 analysis, *The aura pass*). MoM and CoM 1 keep phase a: intrinsic
  // ability, no CAS, no aura pass.
  const isModern = isModernVersion(version);
  const auraValue = key => Math.max(0, parseInt(abilVal(abilities, key, 0), 10) || 0);

  // Aura type 2: `if U.ranged > 0` (Units.RecalculateUnits.pas:2543) and nothing else — the
  // calculated record's Ranged field carrying strength at this position, with no type test.
  const guidingBeaconAura = isModern ? auraValue('guidingBeaconAura') : 0;
  if (guidingBeaconAura > 0) {
    abilityStep('guidingBeaconAura', 'e', { writes: attackWrites,
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'rangedField', guidingBeaconAura, strength => strength > 0);
      } });
  }

  // Aura type 3 is shared by Resistance to All and Prayermaster. BuildAuraTable keeps the
  // maximum per owner/type, so the sources compete rather than stack — and that is now three
  // candidates in one maximum, not two: the unit's own Resistance to All, the one it receives
  // from a stackmate, and Prayermaster (F252.2).
  const rtaCandidates = providedAndReceived('resistanceToAll');
  const rta = maxCandidate(rtaCandidates);
  // Aura type 3's candidate list: what the unit provides, what a stackmate provides, and
  // Prayermaster. One maximum over the three, taken at the step below.
  const auraType3Candidates = isModern
    ? [...rtaCandidates, auraValue('prayermasterAura')] : [];
  const prayermasterAura = maxCandidate(auraType3Candidates);
  if (prayermasterAura > 0) {
    // PROVENANCE[resistanceToAll]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:34:77eb7e2f668ac3b092fa3b7d | Reference docs/DOS reconstructed/unitcalc.c@span:24:355495d2e88ef940a57b8515
    abilityStep('resistanceToAll', 'e', {
      sourceId: 'prayermasterAura', sourceLabel: 'Prayermaster / Resistance to All',
      writes: ['res'], apply: u => { u.res += maxCandidate(auraType3Candidates); } });
  } else if (rta > 0) {
    abilityStep('resistanceToAll', 'a', {
      writes: ['res'], apply: u => { u.res += maxCandidate(rtaCandidates); } });
  }

  const divineBarrierAura = isModern ? auraValue('divineBarrierAura') : 0;
  if (divineBarrierAura > 0) {
    abilityStep('divineBarrierAura', 'e', { writes: ['def'],
      apply: u => { u.def += divineBarrierAura; } });
  }

  const soulLinkerAura = isModern ? auraValue('soulLinkerAura') : 0;
  if (soulLinkerAura > 0) {
    // The Fantastic test is the block's own, read where the block stands (F163).
    abilityStep('soulLinkerAura', 'e', { writes: ['toHit', 'toBlk'],
      when: u => !!u.fantastic,
      apply: u => { u.toHit += soulLinkerAura; u.toBlk += soulLinkerAura; } });
  }

  const leadershipAura = isModern ? auraValue('leadershipAura') : 0;
  if (leadershipAura > 0) {
    // PROVENANCE[leadershipAura]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:14:1ec384f5af2fc785c3b46a8e
    abilityStep('leadershipAura', 'e', { writes: ['atk', ...attackWrites],
      when: u => !u.fantastic,
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'melee', leadershipAura);
        const slots = ctx && ctx.slots;
        const channels = (ctx && ctx.channels)
          || [{ strengthField: 'rtb', rangedTypeField: 'rangedType', slots }];
        for (const channel of channels) {
          const liveRangedType = u[channel.rangedTypeField];
          // `not Ismagicalranged(U.rangedtype) and (U.ranged > 0)`
          // (Units.RecalculateUnits.pas:2583) is the whole gate: which record field the slot is,
          // that field's live type, and that field's live strength. `not Ismagicalranged` is
          // True for a zero ranged type (:2968-2975), so the type half admits the record's
          // `SRanged` field while it is still typeless; the DOS-shaped shared slot is not that
          // field and keeps the two names it can stand for.
          const nonMagicalRanged = channel.channelKey === 'ranged'
            ? !isMagicalRangedType(liveRangedType)
            : (liveRangedType === 'missile' || liveRangedType === 'boulder');
          if (isRangedFieldSlot(u, channel) && u[channel.strengthField] > 0 && nonMagicalRanged) {
            u[channel.strengthField] += Math.trunc(leadershipAura / 2);
          }
        }
      } });
  }

  // Lucky: +10% To Hit, +10% To Block, +1 Resistance.
  // The v1.31 enemy melee penalty (-10% To Hit) is applied in resolveCombat.
  // Permanent and early-hook sources establish the Lucky ability flag. The actual stat write
  // is the compiled `+0x044C7` block in region c and does not stack regardless of flag source.
  // PROVENANCE[lucky]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:13:bf74c9101f80f286adb7d2a0 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:12:761ca75657bf39dc15095e55
  // Read the current record after its positioned grants. The origin registry owns the
  // producer inventory; this compiled region-c write is shared by all Lucky sources.
  abilityStep('lucky', 'c', { ...beforeHolyArmor, writes: ['res', 'toHit', 'toBlk'],
    when: u => !!u.lucky,
    apply: u => { u.res += 1; u.toHit += 10; u.toBlk += 10; } });

  // Lucky Star's aura: while any friendly unit in the combat carries the enchantment, every
  // friendly unit — the enchanted one included — gets phase-b +1 melee/ranged/armor/resistance
  // (UnitCalcPre.CAS!NOTOURHERO!+2 "IF (GETENCHANTMENTFLAG(UOT,EncLuckyStar,0)>0) THEN { LUCKYSTAR=LUCKYSTAR+1; }", UnitCalcPre.CAS!NOTGUARDIAN!+2..+14 ": Effect of Lucky Star on other friendly units :" "!NOLUCKYSTAR!"). Multiple copies do not stack; the scan counts them but
  // the grant is gated on a non-zero count. The separate Lucky grant at UnitCalcPre.CAS!NOTUPHILL!+3 "IF GETENCHANTMENTFLAG(U,EncLuckyStar,0) THEN {"
  // reaches only the enchanted unit, so it is the plain `lucky` control, not this one.
  // The 1.5.12.7 script is the fixed army-wide form; `Reference docs/Source discrepancies.md`
  // §10 records the earlier build's enchanted-unit-only bug.
  //
  // The block names four stats and their four bonus mirrors and nothing else: `SAttack`,
  // `SRanged`, `SDefense` and `SResist` (UnitCalcPre.CAS!NOTGUARDIAN!+5..+12 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1));" "SETSTAT(U,SResistBuff,0,(GetStat(U,SResistBuff,0)+1));"). `SRanged` is the record's
  // conventional-ranged field, written with no test of what stands in it, so the write is the
  // `rangedField` gate ungated; Thrown, both Breaths and `SDoomGaze` are named by no line of the
  // block and take nothing (F139).
  if (isWarlordVersion(version) && hasAbil(abilities, 'luckyStar')) {
    // PROVENANCE[luckyStar]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:11:2cd8ef385c4ba4e42016a04d
    abilityStep('luckyStar', 'b', { writes: ['atk', 'def', 'res', ...attackWrites],
      apply: (u, ctx) => {
        // `SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1))` (UnitCalcPre.CAS!NOTGUARDIAN!+5 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1));") is reached by
        // a jump over the whole block on `LUCKYSTAR=0` and by no other test, so the melee write
        // has no presence gate to transcribe (F142).
        u.atk += 1; u.def += 1; u.res += 1;
        addToSlot(u, ctx, 'rangedField', 1);
      } });
  }

  // Prayer / High Prayer: combat enchantments.
  // Prayer: +10% To Hit (all attacks except immolation/spells), +10% To Block, +1 Resistance.
  // High Prayer: +2 Melee Atk, +2 Defense, +3 Resistance, +10% To Hit, +10% To Block.
  // CoM2 and earlier: High Prayer supersedes Prayer (not cumulative).
  // Warlord: They stack, but To Hit and To Block do not stack — Prayer's contribution
  // when stacked is only +1 Melee Atk, +1 Defense, +1 Resistance.
  // The v1.31 enemy melee To Hit malus (-10%) is applied in resolveCombat.
  // Phase c for both spells' own effects (no CAS implementation); the Warlord stacking
  // top-up is phase b — UnitCalcPre.CAS!NORAGE!+4..+16 ": Extended effect of combat enchantment" "!NOPRAYER!", gated on both globals being present.
  // MoM (0x9025C-0x9039D) and CoM 1 (0x9028x-0x9039A) implement both prayers identically,
  // including High Prayer's `jmp` past the Prayer block that makes them non-cumulative,
  // and neither writes `.ranged`. Both blocks sit *before* CoM 1's Warp Creature at
  // 0x9074C, so they take no part in the post-Warp ordering.
  const hasPrayer = hasAbil(abilities, 'prayer');
  const hasHighPrayer = hasAbil(abilities, 'highPrayer');
  if (hasHighPrayer) {
    // PROVENANCE[highPrayer]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:25:9e2e521e9eba230ae2bc6977 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:16:1211c780f887c8558d60d073
    abilityStep('highPrayer', 'c', { writes: ['atk', 'def', 'res', 'toHit', 'toBlk'],
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'melee', 2); u.def += 2; u.res += 3; u.toHit += 10; u.toBlk += 10;
      } });
    if (hasPrayer && isWarlordVersion(version)) {
      // PROVENANCE[prayer]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:11:cd3b7dd8d55f06aacde8812c | Reference docs/DOS reconstructed/unitcalc.c@span:19:ff7bdd24b7f56fef70abb02b | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:22:b3cdb6f87df741fb103a6989
      // `SETSTAT(U,SAttack,0,((GetStat(U,SAttack,0))+1))` (UnitCalcPre.CAS!NORAGE!+7 "SETSTAT(U,SAttack,0,((GetStat(U,SAttack,0))+1));") sits under the
      // both-globals test alone and carries no melee-presence gate (F142). The DOS and base-CoM2
      // Prayer blocks are compiled and keep theirs.
      abilityStep('prayer', 'b', { writes: ['atk', 'def', 'res'],
        apply: u => { u.atk += 1; u.def += 1; u.res += 1; } });
    }
  } else if (hasPrayer) {
    abilityStep('prayer', 'c', { writes: ['res', 'toHit', 'toBlk'],
      apply: u => { u.res += 1; u.toHit += 10; u.toBlk += 10; } });
  }

  // Black Prayer (debuff): -1 all conventional attack strengths, -1 Defense, -2 Resistance.
  // Phase c — curse with no CAS implementation.
  if (hasAbil(abilities, 'blackPrayer')) {
    // PROVENANCE[blackPrayer]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:17:6726e65e7d4815dc6beb7e5a | Reference docs/DOS reconstructed/unitcalc.c@span:17:7bda7e6636c6c0560ea2ecee | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:16:57700011d70aa83ec35b9eaa
    abilityStep('blackPrayer', 'c', {
      writes: ['atk', 'def', 'res', ...(isModern ? attackWrites : rtbWrites)],
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'melee', -1); u.def -= 1; u.res -= 2;
        // `bu->ranged--` is an unconditional store in every DOS build (131:0x907F0, com1:0x9054A)
        // — no strength test and no type test — so it reaches the one shared byte whatever
        // stands in it, gaze strengths included, and the region-`e` floor settles the result.
        // The modern engines hold the gazes in fields of their own that this block never names.
        if (isModern) addToSlot(u, ctx, 'rtb', -1);
        else addToSlot(u, ctx, 'rangedUngated', -1);
      } });
  }

  // Reinforce Magic: CoM2 global enchantment. All units gain +2 resistance.
  // The +2 magical ranged attack strength bonus is type-conditional: the
  // `reinforceMagic:ranged` step in stats_sequence.js.

  // Inner Power: CoM2 global enchantment. Units with Fire Immunity or Lightning Resist
  // gain +3 to all attack strengths, +2 defense, and +2 resistance. Emission is the enchantment
  // alone — a superset, as scope and emission are upper bounds (`SPEC.md`, *Version scope*) —
  // and `innerPowerActiveForUnit` is the gate, answered on the record at this step's own rank so
  // that `b:insulation`'s Fire Immunity and Lightning Resist count (F200).
  // Phase c: UnitCalcPre.CAS!NOTWATERELEMENTALTACTIC!+3..+9 "IF (HASGLOBAL(W,GEInnerPower)=0) THEN { GOTO" "!NOINNERPOWER!" grants only Mountaineer — the stat bonuses are binary.
  //
  // The block writes Resistance and Defense unconditionally and then makes three separate
  // strength tests (Units.RecalculateUnits.pas:1866-1885): melee on the **permanent** record's
  // `B.attack > 0`, which is the `melee` gate, and then `U.ranged`, `U.firebreath` and
  // `U.lightningbreath`, each on its own live `> 0`. Its decode note says in as many words that
  // it does not alter Thrown, and no line names `U.doomgaze`, so neither takes a write (F139).
  if (hasAbil(abilities, 'innerPower')) {
    // PROVENANCE[innerPower]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:19:cb6a5d278f05325e495f0d20
    abilityStep('innerPower', 'c', { writes: ['atk', 'def', 'res', ...attackWrites],
      when: u => innerPowerActiveForUnit(u),
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'melee', 3); u.def += 2; u.res += 2;
        addToSlot(u, ctx, 'rangedOrBreath', 3, strength => strength > 0);
      } });
  }

  // Mislead/Liability supplies Misfortune aura type 10. The checkbox represents the current
  // unit receiving that aura; its live non-Fantastic gate is resolved by misleadActiveForUnit.
  // The engine applies all four writes atomically in region e after the terminal clamps. Its
  // ranged write is gated on `if B.ranged > 0` (Units.RecalculateUnits.pas:2599) — the
  // permanent record's Ranged field carrying strength, with no type test — which is the
  // `ctx.slots.persistentRanged` gate, read off `ctx.base` at this step's own rank, so Thrown
  // and Breath are unaffected.
  if (hasAbil(abilities, 'mislead') || nativeMislead) {
    // PROVENANCE[mislead]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:15:bc3d65175e46c59dd1bcbd1f
    abilityStep('mislead', 'e', { writes: ['atk', 'def', 'res', ...attackWrites],
      when: u => misleadEligibleAt(u),
      apply: (u, ctx) => {
        // The melee write has no slot gate here: the engine's four writes are atomic and it
        // tests the persistent ranged slot only.
        u.atk -= 1;
        u.def -= 1;
        u.res -= 1;
        addToSlot(u, ctx, 'persistentRanged', -1);
      } });
  }

  // Stone Skin / Iron Skin: +1 / +5 Defense. Iron Skin supersedes Stone Skin.
  // Both phase c. UnitCalc.CAS!NOTCCBREATH!-39..-36 "If (GetEnchantmentFlag(U,EncStoneSkin,0)>0) THEN {" "}" looks like a Stone Skin implementation but sits inside
  // the file's `Example - ... End of Example` header comment; UnitCalcPre.CAS!NOTRIGHTEOUSWARD!+20 "%AND (GETENCHANTMENTFLAG(U,EncIronSkin,1)=0)"
  // and UnitCalcPre.CAS!NOSACRED!+4 "SETENCHANTMENTFLAG(U,EncIronSkin,0,1);" only
  // set the Iron Skin flag. Neither applies a stat.
  //
  // C09.a.D / C09.a.M convert both gates to the record. Each reads the projected boolean OR the
  // native carrier — the disjunction `c:trueSight` uses (`stats_sequence.js`) — because native
  // execution clears the mark and admits a cast instead, so a gate reading the ability map alone
  // would make an admitted Iron Skin vanish.
  //
  // **The else-arm is per build, and both shapes are real.** MoM compiles one `if` / `else if`:
  // 131:0x8F4F9 is `jmp 0x8F52C`, so a unit holding both bits gets +5 and never +6. CoM 1 has no
  // else-arm at all — it dropped the Stone Skin block and reused 0x0800 for Focus Magic, and its
  // Iron Skin block stands alone at com1:0x8F71F — and the modern engine compiles neither the
  // block nor the flag. `c:stoneSkin` is `SCOPE_MOM` (`steps.js`), so the else-arm exists in
  // exactly the two builds that compile it, and the Iron Skin step's own gate carries no Stone
  // Skin term in any build. The suppression is therefore a property of the Stone Skin step, which
  // is the only one of the two that MoM's `else` actually constrains.
  const ironSkinPresentAt = (u, ctx) => hasAbil(abilities, 'ironSkin')
    || unitEnchantmentPresent(u, version, 'ironSkin', ctx.base);
  const stoneSkinPresentAt = (u, ctx) => hasAbil(abilities, 'stoneSkin')
    || unitEnchantmentPresent(u, version, 'stoneSkin', ctx.base);
  // PROVENANCE[ironSkin]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:6:7157204464b034c8f40530d5 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:5:1e9389176cf9e793db19626f
  abilityStep('ironSkin', 'c', { ...beforeHolyArmor, writes: ['def'],
    when: ironSkinPresentAt,
    apply: u => { u.def += 5; } });
  // PROVENANCE[stoneSkin]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:10:e6801f056adc81573e92ef9b
  abilityStep('stoneSkin', 'c', { ...beforeHolyArmor, writes: ['def'],
    when: (u, ctx) => !ironSkinPresentAt(u, ctx) && stoneSkinPresentAt(u, ctx),
    apply: u => { u.def += 1; } });

  // Holy Armor: the `holyArmor` step in stats_sequence.js (version- and stat-conditional).

  // Lionheart: +3 Melee Attack (only if base > 0 — the melee slot gate discards it otherwise),
  // +3 Resistance. RTB bonus (non-magic ranged/thrown only) and HP bonus
  // (version/figs-dependent) are part of the `lionheart` step in stats_sequence.js.
  // Phase c — spell with no CAS implementation.

  // Flame Blade is one write to melee and secondary strength together, so the whole block is
  // the `c:flameBlade` step in stats.js — its strength half needs the per-channel type tests
  // this builder never receives. What stays here is the enchantment Flame Blade supersedes:
  // the engine's Metal Fires block will not fire while `UE_FLAME_BLADE` is set.
  // Fiery Blade is a Lava Smelter grant, so the non-stacking gate reads it off the record at this
  // block's own position rather than as a pre-sequence constant (F202).
  if (hasAbil(abilities, 'metalFires')) {
    // One compiled block, one step. `unitcalc.c` 131:0x9065F is the whole of Metal Fires, and
    // its `!FANTASTIC && !FLAME_BLADE` branch makes three writes: melee at 0x906C1, the
    // missile/Thrown strength at 0x906FC, and `Weapon_Plus1 = 1` at 0x90723. The first two are
    // this step; the third is not a stat write and sits with `metalFiresActive` in stats.js.
    // The strength test is the engine's own — missile class or Thrown, so boulder, magic ranged
    // and breath take nothing — and it reads the type live at this position, which is where
    // the block stands: far after Flame Blade's at 0x8F56E, not beside it.
    // The block is compiled into MoM 1.31 and CP 1.60 alone, which is `SCOPE_MOM` (`steps.js`).
    // PROVENANCE[metalFires]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:24:8c88e810ad0fd6705c30bb95
    abilityStep('metalFires', 'c', { ...beforeHolyArmor,
      writes: ['atk', ...attackWrites, 'Weapon_Plus1'],
      when: (u, ctx) => !u.fantastic
        && !unitEnchantmentPresent(u, version, 'flameBlade', ctx.base),
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'melee', 1);
        for (const channel of contextChannels(ctx)) {
          if (u[channel.rangedTypeField] === 'missile'
            || u[channel.thrownTypeField] === 'thrown') {
            u[channel.strengthField] += 1;
          }
        }
        // C08.D: the block's third write, `if (bu->Weapon_Plus1 == 0) bu->Weapon_Plus1 = 1`
        // (`unitcalc.c` 131:0x9071C->0x90723), is a real engine write under the same eligibility
        // this step already carries. It used to live only in `metalFiresActiveAt`'s publish-time
        // reconstruction (`stats.js`), which native execution never consults — cast mode reads
        // `Weapon_Plus1` itself — so the magic-weapon upgrade was silently lost the moment Metal
        // Fires joined the cast scope. Declaring it here gives the engine's write one home that
        // both execution paths reach; flat DOS records carry the field too (`stats.js`), and the
        // set-to-1 form means the flat publisher's own answer is unchanged.
        if (!u.Weapon_Plus1) u.Weapon_Plus1 = 1;
      } });
  }

  // Blazing March: CoM/CoM2 combat enchantment. +3 melee attack to all units.
  // The missile bonus (+3, thrown too in Warlord) is type-conditional: the
  // `blazingMarch:ranged` step in stats_sequence.js.
  // MODDING.INI confirms all four magnitudes, breath included: BlazingMarchAttackBonus=3,
  // MissileRangedBonus=3, BreathBonus=0 both versions, ThrownBonus 0 (CoM2) / 3 (Warlord).
  // Phase c — no CAS implementation.

  // Breakthrough: the CGBreakthrough combat global (CoM2 and Warlord), read at
  // `inferred_CombatGlobals[ownCG][CGBreakthrough] > 0` ($005A376D..$005A3DDE). The control's two
  // non-`none` values are one engine fact, the global being up: the block derives its three
  // packages from the unit, never from which option was chosen.
  const breakthroughVal = isModernVersion(version)
    ? abilVal(abilities, 'breakthrough', 'none')
    : 'none';
  // Phase c: UnitCalcPre.CAS!NOTTACTICIANHERO!+10 "SETCOMBATGLOBAL( W,CGBreakthrough,1,1 );" only grants the CGBreakthrough combat global via the
  // Chaos Conduit item power — the stat effect itself is binary.
  if (breakthroughVal !== 'none') {
    const combatSummoned = identityPredicates.combatSummoned != null
      ? !!identityPredicates.combatSummoned : !!abilities.combatSummoned;
    // G08. `if U.noncorporeal then` reads the calculated record at the block. Cast mode reads
    // that field; the flat path keeps the template mark.
    const nonCorporealAt = identityPredicates.nonCorporealAt
      || (() => !!abilities.nonCorporeal);
    // G08. The block lies in the combat-global section that `if not B.incombat then goto
    // R5_1b_End` skips ($005A2F0E), so an overland pass runs none of the three packages.
    const inCombatAt = identityPredicates.breakthroughInCombatAt || (() => true);
    // The executable derives three independent packages from direct predicates, and they are
    // structurally independent: a Noncorporeal combat summon takes the second and the third.
    // The normal package's admission is `(not U.combatsummoned) and (not B.Fantastic)`
    // ($005A376D..$005A3DDE) — the summoned term reads the calculated record, the Fantastic
    // term the **permanent** one, the same `B.` selector as the `B.attack > 0` melee gate
    // inside the package. There is no live-Fantastic term at the block, so a unit converted
    // to Fantastic mid-pipeline (Chaos Channels, Undead, Blood Lust, Spirit Link) keeps the
    // normal package (F179). Its ammunition term, `(not ((U.ranged > 0) and (U.ammo > 0))) or
    // (BreakthroughAffectRanged > 0)`, is always true in both shipped builds, whose MODDING.INI
    // sets `BreakthroughAffectRanged=1`; `BreakthroughDefenseBonus=0` is why the package writes no
    // Defense. `U.wallcrusher := True` is its last write (G08). Nothing modelled reads the flag:
    // Wall Crusher is not applied to the city-wall bonus (CLAUDE.md, *Deliberate deviations*).
    //
    // `B.Fantastic` is the record `a:baseCopy` publishes, not the unit's training-time flag:
    // `buffs:destiny` writes it True ($0059A390) and `buffs:spiritLink:fantastic` clears it,
    // both ahead of the copy. So the term is the step's own `when` over `ctx.base` rather than
    // a decision about whether to create the step — which is also what makes the exclusion
    // visible in the chain, as a step present and unfired (F244.3h).
    // PROVENANCE[breakthrough:normal]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:16:3ca5011dcfb4738952b30067 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:8:06d8d5bae6b5fee3340ddf09 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:8:06d8d5bae6b5fee3340ddf09
    abilityStep('breakthrough:normal', 'c', { writes: ['atk', 'wallCrusher'],
      when: (u, ctx) => inCombatAt(ctx) && !combatSummonedAt(u) && !ctx.base.fantastic,
      apply: (u, ctx) => { addToSlot(u, ctx, 'melee', 1); u.wallCrusher = true; } });
    // PROVENANCE[breakthrough:noncorporeal]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:9:fa4543aa4289101fada66dad
    if (abilities.nonCorporeal || identityPredicates.nonCorporealAt) {
      abilityStep('breakthrough:noncorporeal', 'c', { writes: ['atk', 'def'],
        when: (u, ctx) => inCombatAt(ctx) && nonCorporealAt(u),
        apply: (u, ctx) => { addToSlot(u, ctx, 'melee', 1); u.def += 1; } });
    }
    // PROVENANCE[breakthrough:combatSummoned]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:9:0f491fbb9d925602e7b57300
    if (combatSummoned || identityPredicates.combatSummonedAt) {
      abilityStep('breakthrough:combatSummoned', 'c', { writes: ['atk', 'def'],
        when: (u, ctx) => inCombatAt(ctx) && combatSummonedAt(u),
        apply: (u, ctx) => { addToSlot(u, ctx, 'melee', 1); u.def += 1; } });
    }
  }

  // Giant Strength: +1 melee attack. +1 thrown bonus is `giantStrength:thrown` in
  // stats_sequence.js
  // (thrown only, not missile).
  // Phase c — spell with no CAS implementation. (CreateUnit.CAS!NOTARCHMAGE!+33..+35 "SETSTAT(U,SAttack,ABase,ATK+1);" "}"'s SGiantStrength is
  // the Natural Selection coal-ore grant, a different effect, stepped in stats_sequence.js.)

  // Chaos Channels (Demon-Skin Armor): +6 Defense in MoM 1.31 (bug: applied twice in combat),
  // +3 Defense in MoM 1.40+/CP 1.60/CoM/CoM2 (Insecticide fix).
  // The constant is +3 in every build; 1.31's 6 is that +3 applied twice. Why, and why the
  // Fandom wiki's "documented +2" is wrong: `Reference docs/MoM binary analysis.md`,
  // *`BU_Apply_Specials` runs twice, and only 1.31 lets mutations apply twice*.
  // Fire Breath option is handled in stats.js (modifies thrownType/rtb).
  // Phase c: UnitCalcPre.CAS's EncCCArmor references only set or test the flag.
  // C04.M: on the modern builds the block's own test is `U.EnchantmentFlags[EncCCArmor]`
  // ($0059F4A3), the aggregate the carrier or the admitted [93] request fills, so the step is
  // emitted wherever the mark was attempted (native preparation clears it) and gated on the flag.
  const modernCCArmor = isModernVersion(version);
  if (modernCCArmor ? !!identityPredicates.ccDefenseRequested : abilVal(abilities, 'ccDefense', false)) {
    // PROVENANCE[chaosChannels:armor]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:7:bd2b6b86ac7fbcc85505a039 | Reference docs/DOS reconstructed/unitcalc.c@span:13:55dbda9953bbaf8f2f1bb81f | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:8:490bf1c3cfe8b5827cde324a
    const ccArmorDef = isMoM131Version(version) ? 6 : 3;
    abilityStep('chaosChannels:armor', 'c', { ...beforeHolyArmor, writes: ['def'],
      ...(modernCCArmor ? { when: u => !!u.EnchantmentFlags.EncCCArmor } : {}),
      apply: u => { u.def += ccArmorDef; } });
  }

  // Black Channels: +2 melee attack (discarded by the melee slot gate when the unit has none),
  // +1 all ranged/thrown/breath/gaze,
  // +1 defense, +1 resistance, +1 HP per figure. Death realm; MoM only.
  // Phase c — MoM-only enchantment, so there is no CAS to consult.
  if (hasAbil(abilities, 'blackChannels')) {
    // PROVENANCE[blackChannels]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:19:4a92e2a9611b35504558f854
    abilityStep('blackChannels', 'c', { ...beforeHolyArmor,
      writes: ['atk', 'def', 'res', 'hp', ...rtbWrites],
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'melee', 2); u.def += 1; u.res += 1; u.hp += 1;
        // `if (bu->ranged_type != RAT_NONE) bu->ranged += 1` (131:0x8F437) — the -1 sentinel and
        // not a strength test, so a gaze template shipping strength 0 takes the +1 on the one
        // shared byte.
        addToSlot(u, ctx, 'rangedTyped', 1);
      } });
  }

  // Weakness: -2 (MoM) or -3 (CoM/CoM2) melee attack. RTB penalty is type-specific — the
  // `c:weakness` and `d:weakness` steps in stats_sequence.js.
  // Phase c for the melee penalty — Warlord's UnitCalc.CAS!NOTENGINEERCOUNT!+2..+8 ": Modified Weakness effect :" "!NOTWEAKNESS!" adds only the -3 to
  // fire/lightning breath (phase d, applied in stats_sequence.js).

  // Rust (Warlord): -3 melee attack. The matching -3 to physical ranged (missile/boulder),
  // weapon stripping, thrown removal, and Large Shield removal are handled in stats.js.
  // Phase d — UnitCalc.CAS!NOTCITY!+10..+22 "unit loses 1/2 of melee/physical range/thrown strength :" "!NOTRUST!".
  // Emit the native block for every Warlord recalculation. Its positioned `when`
  // reads EncRust from the running calculated record (stats.js / cast_execution.js),
  // so a requested but refused cast cannot manufacture the melee write.
  if (isWarlordVersion(version)) {
    // PROVENANCE[rust]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:10:98745d26b4fbf74694b1a932
    // `SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)-3))` (UnitCalc.CAS!NOTCITY!+13 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)-3));") is ungated, while the
    // ranged half three lines down tests `GetStat(U,SRangedType,0)>0 %AND <30` (UnitCalc.CAS!NOTCITY!+17 "IF (GetStat(U,SRangedType,0)>0) %AND (GetStat(U,SRangedType,0)<30) THEN {") — the same
    // block gating one channel and not the other, so melee takes the write unconditionally and
    // `e:clamp` floors the result (F142).
    abilityStep('rust', 'd', { writes: ['atk'],
      apply: u => { u.atk -= 3; } });
  }

  // Mind Storm: DOS: -5 melee, -5 to the shared ranged/Thrown/Breath/Gaze slot,
  // -5 defense, -5 resistance. CoM2/Warlord: -3 melee, -5 conventional ranged and
  // Thrown only, -5 defense, -5 resistance; both Breath fields and all gazes are separate.
  // Phase c: UnitCalcPre.CAS!NOCHAOSEMBRACE!+26..+28 "IF GETCOMBATENCHANTMENTFLAG(U,EncMindStorm,0) THEN {" "}" only mirrors the combat flag to overland.
  // DOS emission is unconditional because its cast writes Combat_Effects; the step's live bit
  // read is the gate. C03.M: modern emission is keyed to the attempted request (native
  // preparation clears the mark, so it survives in `nativeMarkedAbilities`), and the gate is the
  // block's own test, `U.EnchantmentFlags[EncMindStorm]` (`Units.RecalculateUnits.pas`:2284).
  if (!isModern || identityPredicates.mindStormRequested) {
    // PROVENANCE[mindStorm]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:21:5aef6d0a81b854a2f8a97a63 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:12:b93fe4b2bed30f6662144a8f
    const mindStormMelee = isCoMPlusVersion(version) ? -3 : -5;
    abilityStep('mindStorm', 'c', {
      writes: ['atk', 'def', 'res', ...(isModern ? attackWrites : rtbWrites)],
      when: (u, runCtx) => (isModern
        ? unitEnchantmentPresent(u, version, 'mindStorm', runCtx.base)
        : dosCombatEffectPresent(u, 'mindStorm')),
      apply: (u, ctx) => {
        addToSlot(u, ctx, 'melee', mindStormMelee); u.def -= 5; u.res -= 5;
        if (isModern) {
          addToSlot(u, ctx, 'rangedOrThrown', -5);
        } else {
          // `bu->ranged -= 5` is unconditional in both DOS families (131:0x9095E, com1:0x906D1),
          // so it reaches the one shared byte with no strength or type test and the region-`e`
          // floor settles the result.
          addToSlot(u, ctx, 'rangedUngated', -5);
        }
      } });
  }

  // Supreme Light is not built here. The engine writes its three stats as one block whose
  // defence component is a live read of Resistance, so it is one step in stats_sequence.js —
  // `supremeLight` in region `e` for CoM2/Warlord, `supremeLight:coM1` after CoM 1's Warp.

  // Survival Instinct: CoM/CoM2 global enchantment. Applies only to fantastic creatures;
  // eligibility is resolved by survivalInstinctActiveForUnit using the effective combat unit type.
  // Phase c — no CAS implementation in either calc file.
  if (hasAbil(abilities, 'survivalInstinct')) {
    // PROVENANCE[survivalInstinct]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:9:b1ed625810a6547724965296
    abilityStep('survivalInstinct', 'c', { writes: ['def', 'res', 'toHit'],
      when: u => survivalInstinctEligibleAt(u),
      apply: u => { u.def += 1; u.res += 2; u.toHit += 10; } });
  }

  // Guardian retort: CoM/CoM2 units gain +1 resistance, +10% To Hit,
  // and +10% To Defend.
  // Region c at +0x0B092 ("Guardian retort while defending a settlement"), not the a the
  // pre-map judgment gave it. UnitCalcPre.CAS!ENDOFMARIONETTESPELLSELECT!+133..+135 "IF RETORT(W,Guardian) THEN {" "}" grants only a hero ability to
  // Marionettes, so Warlord adds nothing and inherits the position. Nothing between a and c
  // reads Resistance, To Hit or To Defend, so this is faithful without being observable.
  if (hasAbil(abilities, 'guardian') && isCoMPlus) {
    // PROVENANCE[guardian]: VERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:13:db312d02daf8f891ea293893 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:14:1687b0fe505cf275355adb4e
    abilityStep('guardian', 'c', { writes: ['res', 'toHit', 'toBlk'],
      apply: u => { u.res += 1; u.toHit += 10; u.toBlk += 10; } });
  }

  // Tactician retort:
  // CoM/CoM2: non-hero units gain +1 defense; heroes gain +2 defense, +2 resistance,
  //           and +2 to all attack strengths.
  // Warlord:  all units gain +1 defense (no hero distinction).
  //           Teleporting units also gain First Strike; Non-Corporeal units gain
  //           Negate First Strike — those ability grants are applied in normalizeCombatUnit.
  //
  // Warlord reaches its flat +1 by *subtracting* from the binary's hero grant rather than
  // replacing it: UnitCalcPre.CAS!NOTPLANEWALKERHERO!+5..+17 ": remove old bonus for tactician :" "!NOTTACTICIANHERO!" takes back -2 atk, -2 ranged, -1 defense and
  // -2 resistance from heroes in combat, which is exactly the CoM2 hero bonus less one
  // point of defense. So the hero case is the binary's grant plus a phase-b clawback. Net
  // values are unchanged either way, but the clawback runs in `b`, *before* the grant it
  // takes back — the one place in the sequence where a step's input is written after it.
  // That falls out of the engine's own split across two files and is left as it is.
  //
  // Both engines write it in the recompute, not the precalc, and both write it late:
  // CoM2/Warlord at +0x0C890, after Warp and Shatter and just before the `UnitCalc` hook;
  // CoM 1 at 0x90AB4-0x90AF6 — guarded on the retort byte `[player*0x4C8 - 0x60CF]` and, for
  // the hero half, on `_UNITS[].Hero_Slot >= 0` — after its own early Warp block. So it is
  // region c in both, and after the Warps in both (CoM2 analysis, *Associating a block with its enchantment*).
  // One id across all three CoM engines and both unit classes: the hero and non-hero grants are
  // mutually exclusive branches of the same region-`c` write, and the Warlord clawback is the
  // same enchantment writing again in a different region, so the phase carries that distinction.
  // PROVENANCE[tactician]: VERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:17:74a62c399fece2ea93dcbdc3 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:27:69075629fb02a3678e0526aa | Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:15:e1a9888013d858dd0217c1a9
  if (hasAbil(abilities, 'tactician') && isCoMPlus) {
    const isWarlord = isWarlordVersion(version);
    if (isHeroUnit) {
      abilityStep('tactician', 'c', { ...afterWarp,
        writes: ['atk', 'def', 'res', ...(isCoM1 ? rtbWrites : attackWrites)],
        apply: (u, ctx) => {
          addToSlot(u, ctx, 'melee', 2); u.def += 2; u.res += 2;
          if (isCoM1) {
            // `if (bu->ranged_type > RAT_NONE) bu->ranged += 2` (com1:0x90AEC) — the sentinel
            // test again, so the one shared byte takes it whatever type stands there.
            addToSlot(u, ctx, 'rangedTyped', 2);
          } else {
            addToSlot(u, ctx, 'ranged', 2, strength => strength > 0);
          }
        } });
      if (isWarlord) {
        // The Warlord clawback `SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)-2))`
        // (UnitCalcPre.CAS!NOTPLANEWALKERHERO!+8 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)-2));") is reached under the retort and in-combat tests only and carries
        // no melee-presence gate; the compiled region-`c` grant above keeps `B.attack > 0` (F142).
        abilityStep('tactician', 'b', { writes: ['atk', 'def', 'res', ...attackWrites],
          apply: (u, ctx) => {
            u.atk -= 2; u.def -= 1; u.res -= 2;
            addToSlot(u, ctx, 'ranged', -2);
          } });
      }
    } else {
      abilityStep('tactician', 'c', { ...afterWarp, writes: ['def'],
        apply: u => { u.def += 1; } });
    }
  }

  // Favored Terrain (Warlord): a unit fighting on its favored combat tile gains
  // +5% To Hit and +1 defense. With the Tactician retort the terrain bonus is
  // doubled (and Tactician also grants First Strike + Negate First Strike — see
  // `d:tactician:strikeFlags`, `stats_sequence.js`).
  // Phase d — UnitCalc.CAS!NOTANGLINGROOT!+2..+44 ": new bonus for Terrain bonus module, First Strike and Nagate First Strike require tactician to trigger :" "!ENDOFTACTICIANEFFECT!", with the doubled branch at UnitCalc.CAS!TACTICIANEFFECT!+2..+11 "IF ( ( (GETSTAT(U,AForester,0)>0) %AND TREE )" "}".
  if (hasAbil(abilities, 'favoredTerrain') && isWarlordVersion(version)) {
    const mult = hasAbil(abilities, 'tactician') ? 2 : 1;
    // PROVENANCE[favoredTerrain]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:29:8a7eccc577a846564d7742f8
    // The control states the premise that the unit stands on a tile its flags name; the flags
    // themselves are the calculated record's at this position (F343). With none of the three no
    // tile can satisfy the test, so the block writes nothing.
    abilityStep('favoredTerrain', 'd', { writes: ['def', 'toHit'],
      when: u => !!(u.forester || u.mountaineer || u.waterWalking),
      apply: u => { u.def += 1 * mult; u.toHit += 5 * mult; } });
  }

  // Land Linking (+2 melee, breath and defense to fantastic units) is one hand-written
  // region-c step in stats_sequence.js: its Breath half needs the per-channel mod this
  // builder never receives. UnitCalcPre.CAS!NODIVINEPROTECT!+5 "IF (GetEnchantmentFlag(U,EncLandLink,0)=0) %AND (GETITEMPOWER(U,55)=0) THEN { GOTO" is the separate Nature Link upgrade
  // (+1 resistance), not this bonus.

  // Mystic Surge: +2 Defense, -2 Resistance. The unaligned-fantastic conversion is the separate
  // No Heal normalization block at $005A0420, `c:noHealConversion`, which Raise Dead also
  // reaches through the same flag; the -10% To Block is in resolveCombat (MODDING.INI MysticSurgeToDefPenalty=10,
  // both versions).
  // Phase c — SpellMysticSurge.CAS sets enchantment flags only; no stat application.
  const mysticSurgePresentAt = identityPredicates.mysticSurgePresentAt
    || (() => hasAbil(abilities, 'mysticSurge'));
  if (hasAbil(abilities, 'mysticSurge') || identityPredicates.emitMysticSurgeStep) {
    // PROVENANCE[mysticSurge]: VERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:8:185c85844cf35c344b38d022 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:9:de8c9dc3bc0bf7ec94ba9028
    // C10.d.M: on the modern builds the same block also sets `U.EnchantmentFlags[EncMagic]` and
    // `U.CombatEnchantmentFlags[EncNoHeal]` ($005A016D..$005A0420), the second of which is what
    // `c:noHealConversion` reads immediately below. Its combat movement, `Displayrace` and
    // `attackflags.mysticsurge` writes are not record fields here; the published `mysticSurge`
    // ability carries the last (`stats.js`).
    const modernSurge = isModernVersion(version);
    abilityStep('mysticSurge', 'c', { ...beforeHolyArmor,
      writes: modernSurge ? ['def', 'res', 'EnchantmentFlags', 'CombatEnchantmentFlags'] : ['def', 'res'],
      when: (u, runCtx) => mysticSurgePresentAt(u, runCtx),
      apply: u => {
        u.def += 2; u.res -= 2;
        if (modernSurge) {
          u.EnchantmentFlags.EncMagic = true;
          u.CombatEnchantmentFlags.EncNoHeal = true;
        }
      } });
  }

  // Artificer retort (Warlord): mechanical units gain +1 melee, +1 ranged,
  // +1 armor, +2 resistance. Magic Weapons component handled in stats.js.
  // Training-time: CreateUnit.CAS!NOLOGISTIC!+7..+18 ": new effect of Artificer retort, mechanical units gain magic weapon, +1 resistance, and land mechanical units get +1 movement :" "}" writes these at index 1 (ABase) when the unit is
  // built, so they are part of the base before the encounter-time pipeline starts.
  // Resistance is +2. The helptext was stale at +1 until v1.5.12.6.2 corrected it; the shipped
  // helptext now agrees with the script. See `Reference docs/Source discrepancies.md` §6.
  // `CreateUnit.CAS!NOLOGISTIC!+7 ": new effect of Artificer retort, mechanical units gain magic weapon, +1 resistance, and land mechanical units get +1 movement :"`'s own comment is still stale at +1.
  const isWarlord = isWarlordVersion(version);
  // Armorclad is a permanent mechanical hull upgrade, +6 Defense written to ABase. Two routes
  // reach it and both are cited: `CreateUnit.CAS!HASEVILPRESENCE!+92..+93 "SETENCHANTMENTFLAG(U,EncArmorClad,ABase,1);" "SETSTAT(U,SDefense,1,(GetStat(U,SDefense,1)+6));"` when the city builds the unit, and the
  // upgrade protocol at `OverlandEndTurn.CAS!NOTENGINEADDED!+6..+7 "SETENCHANTMENTFLAG(U,EncArmorClad,1,1);" "SETSTAT(U,SDefense,1,(GetStat(U,SDefense,1)+6));"` for a unit that predates the reform. The
  // second is guarded on the marker the first sets — `IF (GETENCHANTMENTFLAG(U,EncArmorClad,1)>0)
  // THEN { GOTO "NOTARMORCLAD"; }` (`OverlandEndTurn.CAS!NOTENGINEADDED!+3 "IF (GETENCHANTMENTFLAG(U,EncArmorClad,1)>0) THEN { GOTO"`) — so the +6 lands once however the unit got there, which
  // is why one step at one position states both (F203). The block's third site, Xenoveterinary's
  // Fantastic route at `OverlandEndTurn.CAS!NOPNEUMA!+6..+8 "IF (SPELLSTATE(W,STArmorClad)=2) THEN {" "SETSTAT(U,SDefense,1,(GetStat(U,SDefense,1)+6));"`, is not modelled and its control says so.
  // Both cited spans carry `SETENCHANTMENTFLAG(U,EncArmorClad,…)` on the line above the +6, so the
  // flag and the Defense write are one block and this step makes both (F244.3d). Until then the
  // flag was merged into the ability map by the reform derivation and read back here, which
  // is the pre-sequence hoist F244 retires: the reform block's own gate is the step's `when` now,
  // and the record carries the flag from this position onward — which is what lets
  // `training:magitekScience` below read it the way `OverlandEndTurn.CAS` does.
  if (isWarlord) {
    // PROVENANCE[armorclad]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:4:f33e8912a11fbfe562941d50 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:7:37971f89b0a249ec2951a825
    abilityStep('armorclad', 'training', { writes: ['armorclad', 'def'],
      when: () => !!outlanderReform.armorclad,
      apply: u => { u.armorclad = true; u.def += 6; } });
  }

  // The Outlander reform's other four permanent writes — `training:militaryDrilling`,
  // `training:powerEngine`, `training:temporalDrive` and `training:magitekScience`, each named for
  // the research state that makes it — are each their own `training` step at the
  // `CreateUnit.CAS` position its block takes (F244.3d, F244.3e). All four used to be merged into
  // the ability map before the sequence; F202 left them there on the rule that a permanent write
  // carrying no stat delta earns no step, and F244 overturned that half of the rule — every
  // modification of the record is a positioned write, delta or not.
  //
  // Each has two entrances, creation and the overland upgrade pass, and takes the creation
  // position for the reason `training:armorclad` does: the upgrade site is guarded on the marker
  // creation left, so the write lands once however the unit got there, and this chain is
  // `CreateUnit.CAS`'s order.
  //
  // The gates come from `outlanderReform` rather than the record because the record cannot answer
  // them at this phase — `deriveOutlanderReformRecord` states why beside the `reform` fields. Two
  // exceptions *are* record reads, and both are the same shape: Resist Magic's Armorclad term,
  // which the overland route spells `IF (GETENCHANTMENTFLAG(U,EncArmorClad,1)=0) THEN { GOTO
  // "NOMAGITEKSCI"; }`, and the Anti-Gravity Drive's Power Engine term, spelled
  // `IF (GETENCHANTMENTFLAG(U,EncPowerEngine,1)>0)`. In each case the creation route nests the
  // write inside the block that has just set the flag, so the two routes agree.
  if (isWarlord) {
    // Discipline. Neither cited line carries a stat delta; what the flag then does is
    // `c:discipline`, which reads it off the record at region `c`. The value is the calculator's
    // overland/combat distinction, which the engine's single `EncDiscipline` flag does not carry:
    // the training grant is the overland one, and a Discipline cast in combat overwrites it at
    // `buffs:discipline:cast` (`permanentCastFlagSteps`, `stats_identity.js`).
    // PROVENANCE[militaryDrilling]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:6:3d4acfcb7c86c692f4f2e3bf | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:8:c9863144b34f17c601e6caea
    abilityStep('militaryDrilling', 'training', {
      sourceId: 'militaryDrilling', sourceLabel: 'Military Drilling',
      writes: ['discipline'],
      // The block's `BASEFANTASTIC(U)` test, read off the record at this rank rather than off
      // the projection the permanent phases leave; `deriveOutlanderReformRecord` states which
      // history that represents and that the source does not settle it (F245).
      when: u => !!outlanderReform.militaryDrilling && !u.fantastic,
      apply: u => { u.discipline = 'overland'; } });
    // Power Engine. The four movement writes beside it are outside the calculator's record
    // (F139), so the flag is this step's only field; `training:energyCannon` and
    // `d:energyCannonThreshold` are what read it, at their own positions.
    // PROVENANCE[powerEngine]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:5:f7cf1f9b8f6d91366b0c9152 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:11:05ef1a8abac620396bab0309
    abilityStep('powerEngine', 'training', {
      sourceId: 'heatPowerEngine', sourceLabel: 'Heat Power Engine',
      writes: ['powerEngine'],
      when: () => !!outlanderReform.powerEngine,
      apply: u => { u.powerEngine = true; } });
    // The Anti-Gravity Drive. One block, three permanent writes and one internal branch:
    // `SETENCHANTMENTFLAG(U,EncHaste,ABase,1)` unconditionally, then `SETSTAT(U,AFlying,1,1)` and
    // `SETSTAT(U,AIllusionImmunity,1,1)` for a Sailing unit. Selector `ABase`/`1` throughout — the
    // permanent record — so the whole block is one `training` write, and the movement stats the
    // enclosing Power Engine block writes beside it are outside the calculator's record (F139).
    // It sits between `training:powerEngine` and `training:energyCannon` because that is where
    // `CreateUnit.CAS` puts it: nested inside the Heat Power Engine block, ahead of the Beam
    // Weapon conversion in the same nest.
    //
    // Until F244.3e all three were merged into the ability map before the sequence, on the F202
    // rule that a permanent write carrying no stat delta earns no step — the last of F209's four
    // rulings standing on that criterion, and F244 overturned it. `flying` in particular is read
    // at a rank: `b:bombsGrenades`'s qualification gate, `GETSTAT(U,AFlying,1)`, takes it off the
    // record now instead of off the pre-sequence map (`stats.js`).
    //
    // The Power Engine term is a record read for the reason `training:magitekScience`'s Armorclad
    // term is: the overland entrance spells it `IF (GETENCHANTMENTFLAG(U,EncPowerEngine,1)>0)`,
    // and the creation entrance nests this block inside the one that has just set the flag. So
    // the two routes agree and the step reads `u.powerEngine`, written one rank earlier.
    //
    // The block has **four** entrances, not two: the summon handlers repeat it verbatim on a newly
    // created unit at `OLSpell.CAS!NOHQ!+2..+9 "IF (SPELLSTATE(W,STMagitekAntiGravityDrive)<>2) THEN { GOTO" "}"` and
    // `COSpell.CAS!NOHQ!+2..+9 "IF (SPELLSTATE(W,STMagitekAntiGravityDrive)<>2) THEN { GOTO" "}"`, each with the same
    // `GETENCHANTMENTFLAG(U,EncPowerEngine,1)` guard. All four write the permanent record and all
    // four are idempotent, so one step at the creation position stands for the set — the same
    // argument `training:armorclad` makes for its two (F203).
    // `sailing` stays a map read: `GETSTAT(U,ASailing,1)` is the permanent record and no write in
    // the corpus reaches it, so it is a template fact with no rank of its own.
    // PROVENANCE[temporalDrive]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:7:d663db11faa7be37301ed7ca | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:9:66829b6647911d55d4180bdf
    // C10.a.M. The Haste destination is the native carrier now, not the scalar, exactly as
    // `training:magitekScience`'s Resist Magic destination became one. The span the anchor above
    // already cites writes `SETENCHANTMENTFLAG(U,EncHaste,ABase,1)` - the **permanent** selector,
    // which is `EnchantmentFlags` and not one of the three layers `a:modernEnchantmentMerge` folds
    // into it - so this `training` write lands before that merge and the merge preserves it
    // (`aggregate[flag] || layers...`, `mergeModernEnchantmentFlags`). `flying` and
    // `illusionImmunity` are `SETSTAT` writes to stats with no enchantment flag of their own and
    // stay scalar; only Haste moves. Leaving Haste on the scalar would have deleted this grant
    // outright once the modern projection began reading the carrier.
    abilityStep('temporalDrive', 'training', {
      sourceId: 'temporalEngineering', sourceLabel: 'Temporal Engineering',
      writes: ['EnchantmentFlags', 'flying', 'illusionImmunity'], recordValues: true,
      when: u => !!outlanderReform.temporalEngineering && !!u.powerEngine,
      apply: u => {
        u.EnchantmentFlags[requiredModernEnchantmentFlag('haste', version)] = true;
        if (hasAbil(abilities, 'sailing')) {
          u.flying = true;
          u.illusionImmunity = true;
        }
      } });
    // Resist Magic. Despite both prose sources naming Battle Armor, the executing scripts grant it
    // only alongside the permanent `EncArmorClad` flag; the transient +3 Battle Armor branch has
    // no such grant. What the flag then does is `effectiveResistance:resistMagic`
    // (`combat_effects.js`), which owns the spans that prove the +5 — this anchor cites the write.
    // PROVENANCE[magitekScience]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:6:92b7f4c9ec5d4507e1e257f5 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:8:2d405357fc65484ca287929b
    // C01.M. The destination is the native carrier now, not the scalar. Both spans the anchor
    // above already cites write `SETENCHANTMENTFLAG(U,EncResistMagic,...,1)` - the permanent
    // selector, which is `EnchantmentFlags` and not one of the three layers
    // `a:modernEnchantmentMerge` folds into it. This step is a `training` write, so it lands
    // before that merge and the merge preserves it (`aggregate[flag] || layers...`,
    // `mergeModernEnchantmentFlags`). Leaving it on the scalar would have deleted the grant
    // outright once the modern projection began reading the carrier, and no fixture in the corpus
    // would have said so - `magitekScienceResistMagicWarlord` is added by C01.M for that reason.
    abilityStep('magitekScience', 'training', {
      sourceId: 'magitekScience', sourceLabel: 'Magitek Material Science',
      writes: ['EnchantmentFlags'], recordValues: true,
      when: u => !!outlanderReform.magitekScience && !!u.armorclad,
      apply: u => { u.EnchantmentFlags[UNIT_ENCHANTMENT_FIELDS.resistMagic.modern] = true; } });
  }

  // Battle Armor is the in-combat regular non-mechanical branch of the
  // Armorclad reform. UnitCalcPre.CAS!NOTSAPIENS!+4..+11 "IF (SPELLSTATE(W,STArmorClad)<>2) THEN { GOTO" "SETSTAT(U,SDefenseBuff,0,(GetStat(U,SDefenseBuff,0)+3));" applies +3 Defense.
  // The block's `BASEFANTASTIC(U)>0` term is the step's own `when` now, read off `ctx.base` at
  // this region-`b` rank, so the step is composed whenever the research and Mechanical halves
  // admit it and reports itself skipped for a permanently Fantastic unit rather than being
  // absent from the chain (F262, the shape F244.3h gave `c:breakthrough:normal`).
  if (isWarlord && outlanderReform.battleArmorEligible) {
    // PROVENANCE[battleArmor]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:10:c7c2d7da26a07332de4fa4f3
    abilityStep('battleArmor', 'b', { writes: ['def'],
      when: (u, ctx) => outlanderBattleArmorAt(ctx, outlanderReform),
      apply: u => { u.def += 3; } });
  }

  // Magitek Engineering applies in UnitCalcPre.CAS to Power Engine units. One block, four writes
  // — two movement stats the calculator has no record for, `SToDefend` +20, and
  // `SETSTAT(U,ALargeShield,0,1)` at `UnitCalcPre.CAS!NOXENOVET!+9 "SETSTAT(U,ALargeShield,0,1);"` — so the ability write is a field of this step and
  // not a pre-sequence grant. That is what puts it at a rank the region-`d` Fortification block
  // can read (F200).
  if (isWarlord && outlanderReform.magitekEngine) {
    // PROVENANCE[magitekEngine]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:8:d96a238f19276a8e5adea472
    abilityStep('magitekEngine', 'b', { writes: ['toBlk', 'largeShield'],
      apply: u => { u.toBlk += 20; u.largeShield = true; } });
  }

  // The Artificer retort's permanent write set is `SAttack`, `SRanged`, `SDefense`, `SResist` and
  // the four movement stats, all on record selector 1 (CreateUnit.CAS!NOLOGISTIC!+8..+17 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {" "SETSTAT(U,SCombatMovesLeft,1,(GetStat(U,SCombatMovesLeft,1)+2));"). `SRanged` is the
  // record's conventional-ranged field, written with no test of what stands in it, so the write
  // is the `rangedField` gate ungated; Thrown, both Breaths and `SDoomGaze` are named by no line
  // of the block and take nothing. The movement stats are outside the calculator's record (F139).
  // The block's own gate is `GetStat(U,SCustomAttribute,1)=1` (`CreateUnit.CAS!NOLOGISTIC!+8 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {"`) — the
  // permanent Mechanical flag — so it is a record read at this step's position (F202). That rank
  // is what settles the Rebuild case: `CreateUnit.CAS` runs once, when the city builds the unit,
  // and Rebuild is cast on a unit that already exists, so this gate never saw the later
  // `buffs:rebuild` write and a Rebuilt unit takes no part of the retort's package (F208).
  // The block reads the producing city's owner (`CreateUnit.CAS~"W=CITYOWNER(C);"`), and
  // Fantastic units cannot be built in a city (CLAUDE.md, F341), so the step also carries the
  // permanent Fantastic term at its own rank. The retort's one other entrance, the Air Support
  // Doctrine summon branch (`OLSpell.CAS`, `COSpell.CAS`), clears the drone's Fantastic flag first
  // and is not modelled (T04).
  if (isWarlord && hasAbil(abilities, 'artificer')) {
    // PROVENANCE[artificer]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:12:bcf7fbdc48f5aef331e51d9d
    abilityStep('artificer', 'training',
      { writes: ['atk', 'def', 'res', 'weaponMaterial', ...attackWrites],
        when: u => !!u.mechanical && !u.fantastic,
        apply: (u, ctx) => {
          // The Magic Weapons half is the block's first line,
          // `SETENCHANTMENTFLAG(U,EncMagic,1,1)` (CreateUnit.CAS!NOLOGISTIC!+9 "SETENCHANTMENTFLAG(U,EncMagic,1,1);") — a write to
          // the persistent weapon-quality field, so it lands on the record here rather than
          // feeding a pre-sequence constant (F244.2). It is a floor rather than an assignment:
          // `EncMagic` beside an `EncMithril` or `EncAdamant` the city's ore block already set
          // leaves the quality the higher flag gives, which is what `weaponMaterial` already
          // holding a material means.
          if (u.weaponMaterial === 'normal') u.weaponMaterial = 'magic';
          // `SETSTAT(U,SAttack,1,(GetStat(U,SAttack,0)+1))` (CreateUnit.CAS!NOLOGISTIC!+10 "SETSTAT(U,SAttack,1,(GetStat(U,SAttack,0)+1));") has no
          // melee-presence gate, and it writes the **permanent** record — so on a unit whose
          // permanent melee was 0 it is what makes `B.attack > 0` true for every later block
          // that asks (F142).
          u.atk += 1; u.def += 1; u.res += 2;
          addToSlot(u, ctx, 'rangedField', 1);
        } });
  }

  // Mechanical Expert (Warlord): with an engineer or mechanic anywhere on the friendly side,
  // every friendly Mechanical unit gains +20% To Hit and +10% To Defend.
  // Phase d — UnitCalc.CAS!NOTGOBLINCOUNT!+2..+36 ": Effect of Engineers and Mechaniacs, all mechanical units on the same side gains +20%% To-Hit and 10% To-Defend while Engineers or Mechaniacs presence in combat. :" ": Modified Weakness effect :". The scan at UnitCalc.CAS!NOTGOBLINCOUNT!+5..+27 "FOR N=1 TO NMAXCOMBAT;" "NEXT N;" counts a unit when it carries
  // `HAMechanicalMaster` or its permanent `STypeID` is one of eight (UnitCalc.CAS!NOTGOBLINCOUNT!+13..+20 "%OR (GETSTAT(UOT,STypeID,1)=52)" "%OR (GETSTAT(UOT,STypeID,1)=363)"); that scan is
  // outside the one-attacker-one-defender scope, so this control asserts the presence rather
  // than deriving it, and the eight are named in the tooltip instead (F196).
  // The recipient's own gate, `GETSTAT(U,SCustomAttribute,1)<>1` (UnitCalc.CAS!NOTGOBLINCOUNT!+3 "IF (GETSTAT(U,SCustomAttribute,1)<>1) THEN { GOTO"), is a
  // **permanent**-record read, which is what `u.mechanical` carries — so a Rebuilt hero, whose
  // Rebuild writes only the calculated record, is not Mechanical here (F217.3, see `b:rebuild`).
  if (isWarlord && hasAbil(abilities, 'mechanicalExpert')) {
    // PROVENANCE[mechanicalExpert]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:31:5cf138553247cd4344245e09
    abilityStep('mechanicalExpert', 'd', { writes: ['toHit', 'toBlk'],
      when: u => !!u.mechanical,
      apply: u => { u.toHit += 20; u.toBlk += 10; } });
  }

  // Rebuild (Warlord): +2 melee, +2 armor and the Mechanical flag. Death/Illusion Immunity and
  // Armor Piercing are granted in normalizeCombatUnit.
  // The two unit classes are handled by deliberately ISHERO-complementary code, in
  // different phases. Non-heroes: OLSpell.CAS!NOTMARKOFCONQUEROR!+2..+16 "IF (SP<>SRebuild) THEN { GOTO" "ENDOFOLSPELL" writes both stats at index 1
  // (ABase) when the spell is cast, so it is a `buffs`-phase write.
  // Heroes: UnitCalcPre.CAS!NOHEROAUGMENT!+2..+10 ": Hero augmentation effect of Rebuild spell :" "SETSTAT(U,ADeathImmunity,0,1);" re-applies them at index 0 on every recalc — phase b.
  // The Marionette Wanderer's strayed branch grants Rebuild, so the flag is a record field read
  // here rather than a pre-sequence constant (F202).
  // `SCustomAttribute` 1 is Mechanical (`MASTER.CAS~"SCustomAttribute=118;"`). Only the non-hero branch writes it:
  // `SETSTAT(TU,SCustomAttribute,1,1)` (OLSpell.CAS!NOTMARKOFCONQUEROR!+8 "SETSTAT(TU,SCustomAttribute,1,1);") writes the **permanent** record, which is
  // the record `u.mechanical` carries and the record every Mechanical reader in the scripts asks
  // for. The hero branch's `SETSTAT(U,SCustomAttribute,0,1)` (UnitCalcPre.CAS!NOHEROAUGMENT!+5 "SETSTAT(U,SCustomAttribute,0,1);") writes the
  // calculated record instead, and no script line anywhere reads `SCustomAttribute` selector 0 for
  // value 1 — the file's one selector-0 read, `CombatEndTurn.CAS!NOTTRAPTILE!+10 "IF (GETSTAT(U,SCustomAttribute,0)=2) THEN { GOTO"`, tests value 2 (Clergy). So
  // the hero write reaches no consumer and this step models none (F217.3): a Rebuilt hero is not
  // Mechanical to `d:mechanicalExpert` (`GETSTAT(U,SCustomAttribute,1)`, UnitCalc.CAS!NOTGOBLINCOUNT!+3 "IF (GETSTAT(U,SCustomAttribute,1)<>1) THEN { GOTO"), to the
  // Mechanical Master hero bonus (UnitCalc.CAS!NOTNIGHTGOBLIN!+6 "IF (GETSTAT(U,SCustomAttribute,1)<>1) THEN { GOTO"), to the display (DisAbil.CAS!NOTCOUNTGOBLIN!-116 "IF (GETSTAT(U,SCustomAttribute,1)=1) THEN {"), or to the permanent
  // derivations, whose `permanentMechanical` already carries the same `&& !isHero`
  // (stats_identity.js:913-914).
  // Its position is the whole content of the F208 ruling: the non-hero write is a cast-time write
  // and `training:artificer` a training-time one, so the retort's gate cannot see it, while
  // `d:mechanicalExpert`, four regions later, can (`SPEC.md`, *Phases*).
  if (isWarlord) {
    // PROVENANCE[rebuild]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508 | Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:8:ff5769532c07ec8df9389ec0
    // Neither branch gates the melee write: `SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+2))`
    // (UnitCalcPre.CAS!NOHEROAUGMENT!+6 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+2));") for the hero re-application, and
    // `SETSTAT(TU,SAttack,1,GETSTAT(TU,SAttack,1)+2)` (OLSpell.CAS!NOTMARKOFCONQUEROR!+9 "SETSTAT(TU,SAttack,1,GETSTAT(TU,SAttack,1)+2);") for the permanent
    // non-hero write (F142).
    abilityStep('rebuild', isHeroUnit ? 'b' : 'buffs',
      { writes: isHeroUnit ? ['atk', 'def'] : ['atk', 'def', 'mechanical'],
        when: u => !!u.rebuild,
        apply: u => {
          u.atk += 2; u.def += 2;
          if (!isHeroUnit) u.mechanical = true;
        } });
  }

  // Malnourished (Warlord): recruited under a Drought curse — permanent −1 melee, −2 armor.
  // Training-time: CreateUnit.CAS!HASEVILPRESENCE!+4..+8 ": If city suffer from famine, impaired newly trained units' attack and defense :" "SETSTAT(U,SMalnourished,ABase,1);" writes both at index 1 (ABase).
  if (isWarlord && hasAbil(abilities, 'malnourished')) {
    // PROVENANCE[malnourished]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:5:66825b694152a9b945a1d0b6
    // `SETSTAT(U,SAttack,ABase,(GetStat(U,SAttack,ABase)-1))` (CreateUnit.CAS!HASEVILPRESENCE!+6 "SETSTAT(U,SAttack,ABase,(GetStat(U,SAttack,ABase)-1));") is ungated;
    // a permanent melee already at 0 goes to -1 here and `e:clamp` floors it (F142).
    // The famine block reads the training city (`GETCITYDATA(C,CDFOOD)`), and Fantastic units
    // cannot be built in a city (CLAUDE.md, F341): the running `u.fantastic` at this `training`
    // rank is the permanent flag, the read Natural Selection's gate makes (`stats.js`).
    abilityStep('malnourished', 'training', { writes: ['atk', 'def'],
      when: u => !u.fantastic,
      apply: u => { u.atk -= 1; u.def -= 2; } });
  }

  // Spirit Link (Warlord, Conjurer signature): +2 Resistance. OLSpell.CAS writes the bonus
  // permanently to ABase when the spell lands, before the encounter-time pipeline. Its later
  // non-fantastic targeting status is handled at the target-gating sites; the phase-c EncMagic
  // write deliberately survives that phase-d identity change.
  if (isWarlord && (hasAbil(abilities, 'spiritLink') || identityPredicates.emitSpiritLinkStep)) {
    abilityStep('spiritLink', 'buffs', { writes: ['res'], apply: u => { u.res += 2; } });
  }

  // Rally (Warlord, Charismatic retort exclusive combat enchantment): all friendly
  // units gain +2 Resistance until the end of combat.
  // Phase b — UnitCalcPre.CAS!NOPRAYER!+3..+8 "IF (HASCOMBATGLOBAL(W,CGRally,1)=0) THEN { GOTO" "!NOUPLIFTSPEECH!" (labelled "Rousing Speech" in the script).
  if (isWarlord && hasAbil(abilities, 'rally')) {
    // PROVENANCE[rally]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:5:489ddb7eb9cdcfbb11f54431
    abilityStep('rally', 'b', { writes: ['res'], apply: u => { u.res += 2; } });
  }

  // Dishearten Prophesy (Warlord, Astrologer retort exclusive city curse): garrison
  // units defending the cursed city suffer -2 Resistance in combat. Only the
  // resistance debuff is modeled (the +4 city unrest is outside this calculator).
  // Phase b — UnitCalcPre.CAS!NOLUCKYSTAR!+7..+10 "IF (CITYENCHANT(C,CEDisheartenProphesy)>0) THEN {" "}".
  if (isWarlord && hasAbil(abilities, 'disheartenProphecy')) {
    // PROVENANCE[disheartenProphecy]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:10:dff452481f1564630c441f62
    abilityStep('disheartenProphecy', 'b', { writes: ['res'], apply: u => { u.res -= 2; } });
  }

  return steps;
}
