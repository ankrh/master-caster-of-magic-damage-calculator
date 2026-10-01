// --- Combat Resolution: special attacks ---
// The DOS shared special-value byte's consumers, the gaze and doom distributions, and the phase
// breakdown labels.

// --- The DOS shared special-value byte ---

// MoM 1.31 Stoning Touch, Death Touch and Life Steal derive their save modifiers from
// -abs(Spec_Att_Attrib), the signed byte at battle-record +0x15. Holy Bonus and Resistance to
// All contribute that byte to their controller's maxima (131:0x9A9E7..0x9AA70).
// Load_Battle_Unit copies it to Poison_Strength (+0x42) when Poison is set, clearing the
// original except for Multiple Gaze (131:0x8EC27..0x8EC4A). Poison's loop reads the copy.
// PROVENANCE[specialSharedByte]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:9b2c29f9c80f922be6337abd | Reference docs/DOS reconstructed/combat.c@span:22:8606f1b6c8ad49544a9328a8 | Reference docs/DOS reconstructed/combat.c@span:30:7e5ed5c29daa27913922eaa2 | Reference docs/DOS reconstructed/combat.c@span:19:9f3b2730fef4d8df96e393e6 | Reference docs/DOS reconstructed/unitcalc.c@span:9:9ffc9a3dc2b8749dcf4a9e15 | Reference docs/DOS reconstructed/combat.c@span:22:843215602c719ec2e4553596
// ENGINE-CLAIM[specialSharedByte]
// This list joins those consumers for the card's shared value and flags. Its third element
// converts that value to each calculator ability's sign. Holy Bonus and Resistance to All
// here are provided values; the received maxima have separate controls.
const DOS_SPECIAL_CONSUMERS = [
  ['stoningTouch', 'Stoning Touch', -1],
  ['deathTouch', 'Death Touch', -1],
  ['lifeSteal', 'Life Steal', -1],
  ['poison', 'Poison Touch', 1],
  ['holyBonus', 'Holy bonus', 1],
  ['resistanceToAll', 'Res. to all', 1],
];

// MoM 1.31 Dispel Evil starts at -4, subtracting another 5 for the target's mutation bit
// 0x20; Destruction passes 0. Neither reads Spec_Att_Attrib, so neither joins this list.
// PROVENANCE[specialLiteralModifiers]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:30:9b5996d84f62375dd0a6337d | Reference docs/DOS reconstructed/combat.c@span:17:89b5526f261cd846ceed68ff
// ENGINE-CLAIM[specialLiteralModifiers]

// MoM 1.31 selects Stoning, Multiple and Death Gaze with ranged_type 103, 104 and 105.
// Their kill loops use Spec_Att_Attrib; Multiple Gaze also adds the automatic-damage flag.
// PROVENANCE[specialGazeTypes]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:4c7764d2c6980aae84363534 | Reference docs/DOS reconstructed/combat.c@span:22:aba2cb8696865380361abd46 | Reference docs/DOS reconstructed/combat.c@span:8:36444bb08a835ae8f530a9dd
// ENGINE-CLAIM[specialGazeTypes]
// These keys use the card's shared strength/type input rather than separate DOS controls.
const DOS_GAZE_KEYS = ['stoningGaze', 'deathGaze', 'doomGaze'];

// CoM2 and Warlord replaced the shared byte with independent per-effect fields.
function dosSpecialIsActive(version) {
  return isDOSVersion(version);
}

// MoM 1.31's conventional attack damage is rolled inside BU_ProcessAttack's Figs loop
// (131:0x99F5A..0x9A57E). Automatic damage jumps over attack rolls, Blur and defense
// (131:0x9A1E6..0x9A204); the target's Black Sleep sets that flag (131:0x99EBD).
// The gaze kill loops run before the Figs loop and consult no defense.
// PROVENANCE[specialGazeDefense]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:9:ee1d0f982653e516a3df4f34 | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:21:4c7764d2c6980aae84363534 | Reference docs/DOS reconstructed/combat.c@span:22:aba2cb8696865380361abd46 | Reference docs/DOS reconstructed/combat.c@span:12:094b897d2d91784cc0d1c49b | Reference docs/DOS reconstructed/combat.c@span:10:3044c1148946b222eed83c0b | Reference docs/DOS reconstructed/combat.c@span:20:c906572ff36f0d0682bbcc6c
// ENGINE-CLAIM[specialGazeDefense]
// The builder and the base-roll hover chain ask this same predicate about the supplied
// conventional component. A pure kill or automatic-damage component exposes no defense chain.
function gazeConsultsDefense(atk, conventionalAsDoom) {
  return (atk.effectiveGazeRanged || 0) > 0 && !conventionalAsDoom;
}

function buildGazeDist(atk, def, atkAlive, defAlive, defRemHP, deathFail, doomStr, defStat,
  defInvulnBonus, blurChance, conventionalAsDoom, defToBlock, doomFigs) {
  if (defAlive <= 0 || defRemHP <= 0) return [1];
  let dist = [1];
  if (atk.effectiveGazeRanged > 0) {
    const gazeFigs = Math.max(1, atkAlive);
    dist = gazeConsultsDefense(atk, conventionalAsDoom)
      ? calcTotalDamageDist(gazeFigs, atk.effectiveGazeRanged, atk.toHitRtb, defStat, defToBlock,
        def.hp, defInvulnBonus, blurChance)
      : calcDoomDist(gazeFigs, atk.effectiveGazeRanged);
  }
  // `doomStr` is the call's automatic_damage from gazeComponents (`combat_phases.js`),
  // including any channel-flag halving. `doomFigs` is its attacking-figure count.
  if (doomStr > 0) {
    dist = convolveDists(dist, calcDoomDist(Math.max(1, doomFigs), doomStr));
  }
  // MoM 1.31 runs independent Stoning and Death Gaze loops over the target's unchanged
  // Cur_Figures. Each failed roll adds the target's hits: Stoning to local_damage[2], Death
  // to local_damage[0] (131:0x99D73..0x99EAE). BU_ApplyDamage sums the buckets before
  // dividing by hits and limiting figure loss to Cur_Figures (131:0x87399..0x874D3).
  // PROVENANCE[specialIndependentGazeKills]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:4c7764d2c6980aae84363534 | Reference docs/DOS reconstructed/combat.c@span:22:aba2cb8696865380361abd46 | Reference docs/DOS reconstructed/combat.c@span:10:aac541683497ff7d56bd6318 | Reference docs/DOS reconstructed/combat.c@span:18:b8651823e3e56408ebfa6f97
  // ENGINE-CLAIM[specialIndependentGazeKills]
  // Convolve Death here; gazeCallCompute (`combat_phases.js`) routes Stoning through the
  // irreversible-damage rider channel and gives it a separate histogram.
  if (deathFail > 0) {
    dist = convolveDists(dist, buildGazeKillDist(def, defAlive, defRemHP, deathFail));
  }
  return dist;
}

// Each MoM 1.31 gaze kill loop rolls once per defending Cur_Figures and charges hits per
// failure (131:0x99D97..0x99EAE). This PMF sums those independent charges; it leaves Stoning
// and Death separate so the caller can assign their damage buckets and histograms.
// PROVENANCE[specialGazeKillDamage]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:4c7764d2c6980aae84363534 | Reference docs/DOS reconstructed/combat.c@span:22:aba2cb8696865380361abd46
// ENGINE-CLAIM[specialGazeKillDamage]
function buildGazeKillDist(def, defAlive, defRemHP, fail) {
  if (defAlive <= 0 || defRemHP <= 0) return [1];
  return calcFigureKillDmgDist(defAlive, fail, def.hp);
}

// MoM 1.31 automatic damage supplies attack_strength, halved when the channel's automatic
// flag is set, per Figs iteration; it skips the attack and defense rolls (131:0x9A1E6).
// PROVENANCE[specialDoomDamage]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:9:ee1d0f982653e516a3df4f34
// ENGINE-CLAIM[specialDoomDamage]
// `str` is that supplied per-figure damage. This deterministic PMF puts all mass at figs * str,
// retaining overkill inside the phase as required by `CLAUDE.md`, *Architecture*.
function calcDoomDist(figs, str) {
  const totalDmg = Math.max(0, figs * str);
  const dist = new Array(totalDmg + 1).fill(0);
  dist[totalDmg] = 1;
  return dist;
}

// --- Attack names ---
// The name of the ordinary attack roll a phase makes. `melee` is the base-roll slot in every
// phase (`TOUCH_RIDER_KEYS`, combat_fear_and_touch.js), so the slot holds the gaze's own damage
// in a gaze row and the Thrown or Breath roll in a Thrown row; the UI labels it with the row's
// own attack rather than printing "Melee" there. A row that resolves two directions at once
// (melee + counter, 2nd strike + counter) names one attack per side, which is why these are
// per-side names and not one string. The phase-label builders below compose their `label` out of
// the same functions, so the row heading and the rider panel inside it cannot drift apart.
function thrownAttackName(thrownType, hasted) {
  const name = thrownType === 'thrown' ? 'Thrown'
             : thrownType === 'fire' ? 'Fire Breath'
             : 'Lightning Breath';
  return hasted ? 'Hasted ' + name : name;
}

const FIRST_STRIKE_ATTACK_NAME = 'First Strike';

function meleeAttackName(hasted) {
  return hasted ? 'Hasted Melee' : 'Melee';
}

function secondStrikeAttackName(hasted) {
  return hasted ? 'Hasted 2nd Strike' : '2nd Strike';
}

function counterAttackName(hasted) {
  return hasted ? 'Hasted Counter-attack' : 'Counter-attack';
}

// Phase label for a gaze attack given which gaze types are active. Also the gaze row's attack
// name: the side prefix is added by `gazePhaseLabel`, and a rider panel sits in a column that
// already states its side.
function gazeLabel(stoning, death, doom) {
  const count = (stoning ? 1 : 0) + (death ? 1 : 0) + (doom ? 1 : 0);
  if (count > 1) return 'Gaze Attack';
  if (stoning) return 'Stoning Gaze';
  if (death) return 'Death Gaze';
  if (doom) return 'Doom Gaze';
  return 'Gaze';
}

function appendBreakdownTouchLabels(label, params) {
  const {
    poisonTouch = false,
    stoningTouch = false,
    deathTouch = false,
    dispelEvil = false,
    lifeSteal = false,
    destruction = false,
    immolation = false,
  } = params;
  let out = label;
  if (poisonTouch) out += ' + Poison Touch';
  if (stoningTouch) out += ' + Stoning Touch';
  if (deathTouch) out += ' + Death Touch';
  if (dispelEvil) out += ' + Dispel Evil';
  if (lifeSteal) out += ' + Life Steal';
  if (destruction) out += ' + Destruction';
  if (immolation) out += ' + Immolation';
  return out;
}

function thrownPhaseLabel(params) {
  const {
    thrownType,
    hasted,
    poisonTouch,
    stoningTouch,
    deathTouch,
    dispelEvil,
    lifeSteal,
    destruction,
    immolation,
  } = params;
  return appendBreakdownTouchLabels(thrownAttackName(thrownType, hasted),
    { poisonTouch, stoningTouch, deathTouch, dispelEvil, lifeSteal, destruction, immolation });
}

function gazePhaseLabel(side, params) {
  const {
    stoningGaze,
    deathGaze,
    doomGaze,
    poisonTouch,
    stoningTouch,
    deathTouch,
    dispelEvil,
    lifeSteal,
    destruction,
    immolation,
  } = params;
  return appendBreakdownTouchLabels(side + ' ' + gazeLabel(stoningGaze, deathGaze, doomGaze), {
    poisonTouch,
    stoningTouch,
    deathTouch,
    dispelEvil,
    lifeSteal,
    destruction,
    immolation,
  });
}

function firstStrikeBreakdownLabel(params) {
  return appendBreakdownTouchLabels(FIRST_STRIKE_ATTACK_NAME, params);
}

function secondStrikeCounterBreakdownLabel(params) {
  const { counterHasted, ...touchParams } = params;
  let label = appendBreakdownTouchLabels(secondStrikeAttackName(true), touchParams);
  label += ' + ' + counterAttackName(counterHasted);
  return label;
}

function counterBreakdownLabel(params) {
  const { counterHasted, ...touchParams } = params;
  return appendBreakdownTouchLabels(counterAttackName(counterHasted), touchParams);
}

function meleeBreakdownLabel(params) {
  const { hasted, counterHasted, ...touchParams } = params;
  let label = appendBreakdownTouchLabels(meleeAttackName(hasted), touchParams);
  label += ' + ' + counterAttackName(counterHasted);
  return label;
}
