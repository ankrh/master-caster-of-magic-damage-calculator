// --- The card's phase labels ---
// The names the card gives its phase rows and their attacks, built from the flags the click
// publishes: the JavaScript port's (resolveCombat, Calculator/combat.js) and the engine module's
// (dosNativeCardResolve, Calculator/dos_native.js). Presentation only: no number is computed here.

// --- Attack names ---
// The name of the ordinary attack roll a phase makes. `melee` is the base-roll slot in every
// phase (`DOS_NATIVE_CARD_RIDERS`, Calculator/dos_native.js), so the slot holds the gaze's own
// damage in a gaze row and the Thrown or Breath roll in a Thrown row; the UI labels it with the
// row's own attack rather than printing "Melee" there. A row that resolves two directions at once
// (melee + counter, 2nd strike + counter) names one attack per side, which is why these are
// per-side names and not one string. The phase-label builders below compose their `label` out of
// the same functions, so the row heading and the rider panel inside it cannot drift apart.
// `rangedType` is the call's attack_ranged_type: RAT_THROWN, RAT_FIRE_BREATH or
// RAT_LIGHTNING_BREATH.
function thrownAttackName(rangedType, hasted) {
  const name = { [RAT_THROWN]: 'Thrown', [RAT_FIRE_BREATH]: 'Fire Breath',
    [RAT_LIGHTNING_BREATH]: 'Lightning Breath' }[rangedType];
  if (!name) {
    throw new Error(`thrownAttackName: ranged type ${rangedType} is no thrown or breath attack.`);
  }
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
    rangedType,
    hasted,
    poisonTouch,
    stoningTouch,
    deathTouch,
    dispelEvil,
    lifeSteal,
    destruction,
    immolation,
  } = params;
  return appendBreakdownTouchLabels(thrownAttackName(rangedType, hasted),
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
