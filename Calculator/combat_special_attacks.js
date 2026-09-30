// --- Combat Resolution: special attacks ---
// The DOS shared special-value byte's consumers, the gaze and doom distributions, and the phase
// breakdown labels.

// --- The DOS shared special-value byte ---

// The DOS record carries one `Spec_Att_Attrib` byte (+0x15) and every consumer below reads it:
// the touch riders as a save modifier (the code negates it at the read site), Holy Bonus and
// Resistance to All as the magnitude a per-player maximum is taken over. So the record is one
// number plus flags, not a number each. The third element is the sign that consumer's
// calculator ability value carries, which is how the rosters have always stored it.
//
// Poison Touch's repeat count shares the roster's single `Gaze/Poison` column, and is modelled
// here as a consumer of the same byte, but the reconstruction names its loop bound separately
// (`Poison_Strength`, `combat.c`) and no evidence document states that field's offset. That one
// membership is therefore uncited — a T8-class gap, listed here rather than folded into the
// citation below.
//
// The gazes read the same byte but are selected by `ranged_type` (103/104/105) rather than by a
// flag of their own, so they take no entry here; the shared strength/type slot selects them.
// Holy Bonus and Resistance to All are this unit's *provided* value; the received side is a
// separate control, and the two are the innate and the marked half of the card's ability input.
const DOS_SPECIAL_CONSUMERS = [
  ['stoningTouch', 'Stoning Touch', -1],
  ['deathTouch', 'Death Touch', -1],
  ['lifeSteal', 'Life Steal', -1],
  ['poison', 'Poison Touch', 1],
  ['holyBonus', 'Holy bonus', 1],
  ['resistanceToAll', 'Res. to all', 1],
];

// Dispel Evil, CoM 1 Exorcise, and Destruction dispatch alongside the touch riders but their
// modifiers are literals in the DOS code — -4, -3, and 0 — so they never read the byte. They
// therefore stay ordinary ability values rather than joining this block, which is reserved for
// the byte's consumers.

// Consumers the shared slot's type selects rather than a flag, so they get no DOS control.
const DOS_GAZE_KEYS = ['stoningGaze', 'deathGaze', 'doomGaze'];

// CoM2 and Warlord replaced the shared byte with independent per-effect fields.
function dosSpecialIsActive(version) {
  return isDOSVersion(version);
}

// Build the combined gaze damage distribution delivered by `atk` against `def`.
// Includes the hidden physical ranged component, followed by doom gaze (exact damage),
// stoning-kill rolls and death-kill rolls.
// Blur applies only to the hidden physical ranged component, not doom gaze.
//
// The hidden component is rolled **once per attacking figure**: it runs inside
// `BU_ProcessAttack`'s per-figure loop, whose bound is the gazer's own figure count
// (WIZARDS.EXE body 0x99F5A, back-edge 0x9A576, identical in CP 1.60 and CoM 1). The two
// kill loops sit *before* that loop and are bounded by the **defender's** figure count
// (0x99E0C stoning, 0x99EAB death), so they resolve once per attack — hence `defAlive`
// below but `atkAlive` above.
//
// `doomFigs` is the count the doom damage is delivered over. `BU_ProcessAttack` assigns
// `hits = attack_strength` for ranged type 104 inside that same per-figure loop (0x9A1E6 ->
// 0x9A204), which makes the doom damage scale with the gazer's figure count; the caller passes
// the gazer's living figures.
// The only part of a gaze that is scored against the target's Defense is its conventional
// component, and Black Sleep turns even that into Doom damage. Read by the builder below and by
// the hover chain a gaze row's base-roll histogram shows: a pure kill or Doom gaze consults no
// Defense at all, so it must not claim it was scored against one (F222.5).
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
  // Doom Gaze: exact damage, no rolls, no immunities, delivered `doomFigs` times.
  if (doomStr > 0) {
    dist = convolveDists(dist, calcDoomDist(Math.max(1, doomFigs), doomStr));
  }
  // The death-gaze kill rolls, convolved **independently** of the stoning loop's. The two loops
  // are sequential and mutually blind: both iterate `0 .. Cur_Figures-1` over an unchanging
  // `Cur_Figures` (0x99E07 and 0x99EA6 re-read `es:[bx+0xd]`, which nothing between 0x99D97
  // and 0x99EAE writes) and neither identifies a figure, so a figure that fails both rolls is
  // charged twice — `hits` into `local_damage[2]` from the stoning loop at 0x99D73-0x99E0F and
  // `hits` into `local_damage[0]` from the death loop at 0x99E11-0x99EAE. It is not only a
  // bucket split: `BU_ApplyDamage` derives `figures_lost` from the sum of the three buckets
  // (`total / bu->hits`, 0x8747E) and clamps only in overkill (0x874D3), so the second charge
  // raises expected kills across the normal range too. The joint per-figure probability this
  // replaced was true of the figure count and false of the damage record, which is what the
  // calculator publishes (`Reference docs/DOS reconstructed/combat.c`, `BU_ProcessAttack`).
  // The stoning loop is routed through the rider channel instead (`gazeCallCompute`,
  // `combat_phases.js`), because it is the one part of the gaze that writes the irreversible
  // bucket (`combat.c:4419`).
  if (deathFail > 0) {
    dist = convolveDists(dist, buildGazeKillDist(def, defAlive, defRemHP, deathFail));
  }
  return dist;
}

// One gaze kill loop's damage: one resistance roll per *defending* figure, each failure
// charging that figure's full `hits`. Split out of `buildGazeDist` so the stoning loop can
// be convolved into its own damage bucket and its own histogram while the death loop stays on
// the gaze's base distribution.
function buildGazeKillDist(def, defAlive, defRemHP, fail) {
  if (defAlive <= 0 || defRemHP <= 0) return [1];
  return calcFigureKillDmgDist(defAlive, fail, def.hp);
}

// Build a deterministic doom damage distribution.
// Doom damage skips attack rolls and defense rolls: total = figs * str. Nothing truncates it
// inside the phase (`CLAUDE.md`, *Architecture*), so the total is exact even past the target.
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
    immolation = false,
  } = params;
  let out = label;
  if (poisonTouch) out += ' + Poison Touch';
  if (stoningTouch) out += ' + Stoning Touch';
  if (deathTouch) out += ' + Death Touch';
  if (dispelEvil) out += ' + Dispel Evil';
  if (lifeSteal) out += ' + Life Steal';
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
    immolation,
  } = params;
  return appendBreakdownTouchLabels(thrownAttackName(thrownType, hasted),
    { poisonTouch, stoningTouch, deathTouch, dispelEvil, lifeSteal, immolation });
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
    immolation,
  } = params;
  return appendBreakdownTouchLabels(side + ' ' + gazeLabel(stoningGaze, deathGaze, doomGaze), {
    poisonTouch,
    stoningTouch,
    deathTouch,
    dispelEvil,
    lifeSteal,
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
