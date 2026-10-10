// --- The card's phase labels ---
// The names the card gives its phase rows and their attacks, built from the flags and riders the
// engine module's click publishes (dosNativeCardRowLabels, Calculator/dos_card.js).
// Presentation only: no number is computed here.

// --- Attack names ---
// The name of the ordinary attack roll a phase makes. `melee` is the base-roll slot in every
// phase (`DOS_NATIVE_CARD_RIDERS`, Calculator/dos_abi.js), so the slot holds the gaze's own
// damage in a gaze row and the Thrown or Breath roll in a Thrown row; the UI labels it with the
// row's own attack rather than printing "Melee" there. A row that resolves two directions at once
// (melee + counter, 2nd strike + counter) names one attack per side, which is why these are
// per-side names and not one string. A row's title (phaseTitle) is composed out of the same
// names, so the row heading and the rider panel inside it cannot drift apart.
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

function rangedAttackName(hasted) {
  return hasted ? 'Hasted Ranged' : 'Ranged';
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

// The name of a gaze row's base roll, by the gaze's ranged type `rangedType`: Multiple Gaze's
// automatic Doom damage, or the attack a Stoning or Death Gaze makes from its strength after its
// kills. The kills are riders of their own. The gaze row's title prefixes it with the side; a
// rider panel sits in a column that already states its side.
function gazeBaseLabel(rangedType) {
  if (rangedType === RAT_MULTIPLE_GAZE) return 'Doom Gaze';
  if (rangedType === RAT_STONING_GAZE || rangedType === RAT_DEATH_GAZE) return 'Hidden Gaze Attack';
  throw new Error(`gazeBaseLabel: ranged type ${rangedType} is no gaze.`);
}

// A phase row's title: the attack `attack` names, each rider of `riders` (entries of
// DOS_NATIVE_CARD_RIDERS, in its order) that has a title name, and the counterattack `counter`
// where the row resolves one.
function phaseTitle(attack, riders, counter = null) {
  const names = riders.filter(rider => rider.title).map(rider => ' + ' + rider.title).join('');
  return attack + names + (counter ? ' + ' + counter : '');
}
