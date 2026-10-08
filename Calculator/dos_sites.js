// --- The click's sites and their explanations ---
//
// The sites that decide a MoM 1.31 click's admission (native/click_admission.c), one table by site
// code, and the formatters of the refusal and the exchange the card and the matrix explain the
// click with (dosClickRefusal, dosClickExchange). tools/build_native.js declares the codes to C as
// SITE_<name> in the table's order (DOS_NATIVE_SITES, `dos_abi.js`); dosNativeAdmissionResult
// (`dos_card.js`) decodes the cell result's words by it.
'use strict';

// Why `Check_Attack_Ranged` (131:0x876C0) does not report the defender visible, by its return.
const DOS_CHECK_RANGED_REASONS = Object.freeze({
  [CHECK_RANGED_INVISIBLE]: 'the defender is invisible, and the attacker has neither True Sight '
    + 'nor Illusion Immunity',
  [CHECK_RANGED_DARKNESS]: 'Wall of Darkness hides the defender',
});

// The City positions' kinds, as the refusal of a city combat with no pair of squares of those
// kinds at the click's distance names them.
const DOS_CITY_POSITION_NAMES = Object.freeze({ outside: 'outside the city',
  wall: 'on a wall square', inner: 'on an inner square' });

// One site: its code's name (SITE_<name>); the click status it reports (DOS_NATIVE_CLICK_STATUS),
// null for one the admission does not report as its site; the engine site it names, or null for a
// code a ruling or deviation names; and for a refusal the test the card names and its message,
// from the admission and the context the pair was prepared under, or for an exchange why
// `Battle_Unit_Attack` chose it.
function dosClickSite(name, status, site, test, explanation = {}) {
  return Object.freeze({ name, status, site, test, wall: false, refusal: null, exchange: null,
    ...explanation });
}

// A test of the click handler `Combat_Click_Grid_Square` after which it makes no
// `Battle_Unit_Attack` call.
function dosClickHandlerSite(address, why) {
  return dosClickSite(address, 'STOPPED', `Combat_Click_Grid_Square@mom131:0x${address}`,
    'Combat_Click_Grid_Square', { refusal: () => 'Attack refused by the click handler '
      + `Combat_Click_Grid_Square (131:0x${address}): ${why}.` });
}

// A statement of `Battle_Unit_Attack` that decides which exchange it passes `BU_AttackTarget`.
function dosExchangeSite(address, why) {
  return dosClickSite(address, 'ATTACK', `Battle_Unit_Attack@mom131:0x${address}`,
    'Battle_Unit_Attack', { exchange: why });
}

// A statement of `Battle_Unit_Attack`'s wall arm (combat.c, section F549), which makes no
// `BU_AttackTarget` call.
function dosWallSite(address, why) {
  return dosClickSite(address, 'WALL', `Battle_Unit_Attack@mom131:0x${address}`,
    'Battle_Unit_Attack', { wall: true, refusal: () => `No unit attack: ${why} (131:0x${address}). `
      + 'Battle_Unit_Attack makes no BU_AttackTarget call, so neither unit takes damage.' });
}

// A combat-entry test that leaves a side without a combat participant, or the deviation that
// refuses the matchup.
function dosEntrySite(name, site, test, message) {
  return dosClickSite(name, 'ENTRY', site, test, { refusal: () => message });
}

// The pair's distance as the click makes it: the ranged distance where the globals state a
// ranged attack, else 1.
function dosClickDistance(globals) {
  return globals.rangedCheck ? dosInteger(globals.rangedDist, 'Ranged attack distance') : 1;
}

const DOS_LOADER_EXCLUDES = 'Attack refused: the combat loader excludes the special transport '
  + 'unit (131:0x75E39 or 0x75FF5), leaving a side without a combat participant.';

const DOS_CLICK_SITES = Object.freeze([
  dosClickSite('NONE', null, null, null),
  dosClickHandlerSite('6D3C1', 'the clicked cell holds no unit: the defender is invisible and no '
    + 'unit of the attacker\'s side has Illusions Immunity or stands within one square of it, so '
    + 'the redraw gives it Image_Effect 5 (131:0x7BF54) and the grid fill FUN_6D3EE writes no '
    + 'index on its square (131:0x6D61B)'),
  dosClickHandlerSite('6D1F3', 'the clicked unit is on the attacker\'s side'),
  dosClickHandlerSite('6D209', 'the clicked unit\'s battle status is not 0'),
  dosClickHandlerSite('6D299', 'the attacker has no movement points left'),
  dosClickHandlerSite('6D2ED', 'the clicked wall square is not adjacent, and the attacker has no '
    + 'boulder, missile or magic ranged attack'),
  dosClickHandlerSite('6D30F', 'BU_Can_Reach_Target (131:0x7645F) finds the defender flying, and '
    + 'the attacker neither flying nor with any ranged, thrown, breath or gaze attack'),
  dosClickHandlerSite('6D36A', 'BU_Can_Melee_Across_City_Wall (131:0x87D2D) finds the defender on '
    + 'an intact city wall the attacker cannot strike across from outside, and the attacker has '
    + 'no boulder, missile or magic ranged attack to shoot with'),
  dosClickHandlerSite('6D3A9', 'the defender is not adjacent, and the attacker has no boulder, '
    + 'missile or magic ranged attack'),
  // `Battle_Unit_Attack` refuses a ranged attack beyond distance 1 that `Check_Attack_Ranged`
  // does not report visible.
  dosClickSite('9ADD0', 'REFUSED', 'Battle_Unit_Attack@mom131:0x9ADD0', 'Battle_Unit_Attack', {
    refusal: ({ click }) => {
      const why = DOS_CHECK_RANGED_REASONS[click.rangedCheck];
      if (!why) {
        throw new Error(`dosClickRefusal: Check_Attack_Ranged returned ${click.rangedCheck}, `
          + 'which refuses nothing.');
      }
      return 'Attack refused by Battle_Unit_Attack (131:0x9ADD0), testing Check_Attack_Ranged '
        + `(131:0x876C0): ${why}.`;
    } }),
  dosExchangeSite('9AE23', 'the defender is more than one square away'),
  dosExchangeSite('9AE55', 'at distance 1 the attacker\'s ranged strength does not exceed half '
    + 'its melee strength'),
  dosExchangeSite('9AE5C', 'at distance 1 the attacker has no boulder, missile or magic ranged '
    + 'attack'),
  dosExchangeSite('9AE8E', 'at distance 1 the defender has Missiles Immunity'),
  dosExchangeSite('9AEC0', 'at distance 1 the defender has Magic Immunity'),
  dosExchangeSite('9AEE1', 'at distance 1 Check_Attack_Ranged does not report the defender '
    + 'visible'),
  dosExchangeSite('9AECF', 'at distance 1 the attacker shoots, since its ranged strength exceeds '
    + 'half its melee strength, its attack is a boulder, missile or magic one, and the defender '
    + 'is neither immune to it nor unseen'),
  dosWallSite('9B20E', 'the attacker has no Wall Crusher ability'),
  dosWallSite('9B229', 'the attacker is controlled by the strategic defender'),
  dosWallSite('9B23B', 'the clicked segment is not an intact city wall'),
  dosWallSite('9B28F', 'the click targets the wall, not the hidden unit standing on it'),
  dosEntrySite('SAILING_CITY', null, 'Sailing with a stated city', 'Attack refused: Sailing '
    + 'cannot participate with the stated city walls or city enchantments (CLAUDE.md, deliberate '
    + 'deviations).'),
  dosEntrySite('75E39', 'FUN_75D93@mom131:0x75E39', 'FUN_75D93', DOS_LOADER_EXCLUDES),
  dosEntrySite('9EA99', 'FUN_9E979@mom131:0x9EA99', 'FUN_9E979', 'Attack refused: the loaded '
    + 'unit fails the native water-participation test (131:0x9E979), leaving a side without a '
    + 'combat participant.'),
  dosEntrySite('7B750', 'FUN_7B750@mom131:0x7B750', 'Combat_Ended', 'Attack refused: the native '
    + 'end-of-combat test leaves no opposing participants before the click (131:0x7B750).'),
  dosEntrySite('75FF5', 'FUN_75D93@mom131:0x75FF5', 'FUN_75D93', DOS_LOADER_EXCLUDES),
  // `BU_AttackTarget`'s ranged gate (`combat.c`:4251-4270), which the module reports in the
  // query flags, not as the click's site: a ranged exchange whose attacker has no `ranged`
  // strength, or which `Check_Attack_Ranged` does not report visible, returns before any attack
  // call (131:0x992EF, 0x992F9; the return at 0x99489). The engine books `RANGED_ATTACK_REFUSED`
  // into the defender's damage kinds on that return; a refused attack deals no damage to either
  // side (CLAUDE.md, *Rulings*). `Battle_Unit_Attack` passes a ranged flag only where
  // `Check_Attack_Ranged` reports the defender visible, so a click the gate refuses is one whose
  // attacker has no ranged strength, and one the click's own `Check_Attack_Ranged` does not
  // report visible halts.
  dosClickSite('RANGED_GATE', null, 'BU_AttackTarget@mom131:0x992EF', 'BU_AttackTarget', {
    refusal: ({ click }) => {
      if (click.rangedCheck !== CHECK_RANGED_VISIBLE) {
        throw new Error('dosClickRefusal: the ranged gate refused a click whose '
          + `Check_Attack_Ranged returned ${click.rangedCheck}.`);
      }
      return 'Attack refused by BU_AttackTarget (131:0x992EF): the attacker has no ranged '
        + 'strength.';
    } }),
  // No pair of squares of the City positions' kinds lies at the click's distance (CLAUDE.md,
  // *Rulings*: positions).
  dosClickSite('CITY_POSITIONS', 'POSITION', null, 'city positions', {
    refusal: (admission, { globals, sides }) => `Attack refused: no square `
      + `${DOS_CITY_POSITION_NAMES[sides.a.cityPosition]} lies ${dosClickDistance(globals)} squares `
      + `from one ${DOS_CITY_POSITION_NAMES[sides.b.cityPosition]} (CLAUDE.md, *Rulings*: `
      + 'positions).' }),
  // With no city, no pair of combat grid squares realizes the distance.
  dosClickSite('GRID_DISTANCE', 'POSITION', null, 'combat grid distance', {
    refusal: (admission, { globals }) => 'Attack refused: no pair of combat grid squares '
      + `realizes distance ${dosClickDistance(globals)}: columns 0..${COMBAT_GRID_WIDTH - 1} and `
      + `rows 0..${COMBAT_GRID_ROWS - 1} allow at most distance `
      + `${Math.max(COMBAT_GRID_WIDTH - 1, COMBAT_GRID_ROWS - 1)} (Range_To_Battle_Unit, `
      + '131:0x9B53F..0x9B585; grid bounds, 131:0xDB876..0xDB890) (CLAUDE.md, *Rulings*: '
      + 'positions).' }),
]);
const DOS_CLICK_SITE = Object.freeze(Object.fromEntries(
  DOS_CLICK_SITES.map(({ name }, code) => [name, code])));

// The refusal the decoded admission `admission` (dosNativeAdmissionResult) reports, explained, for
// a pair prepared under `context` (dosCreatePreparationContext): the test, the site, whether it
// is the wall arm's, and the message; null where the admission reports none.
function dosClickRefusal(admission, context) {
  if (admission.refusal === null) return null;
  const entry = DOS_CLICK_SITES[admission.refusal];
  if (!entry || !entry.refusal) {
    throw new Error(`dosClickRefusal: site code ${admission.refusal} explains no refusal.`);
  }
  return { test: entry.test, site: entry.site, ...(entry.wall ? { wall: true } : {}),
    message: entry.refusal(admission, context) };
}

// The exchange the admitted click `admission` makes: whether `Battle_Unit_Attack` passes
// `BU_AttackTarget` its ranged flag, the statement that decided it, and why.
function dosClickExchange(admission) {
  const entry = DOS_CLICK_SITES[admission.click.code];
  if (!entry || !entry.exchange) {
    throw new Error(`dosClickExchange: site code ${admission.click.code} decides no exchange.`);
  }
  const { ranged } = admission.click;
  return { ranged, site: entry.site,
    message: `The engine makes this a ${ranged ? 'ranged' : 'melee'} attack, not the player: `
      + `Battle_Unit_Attack (131:0x${entry.name}) chooses it because ${entry.exchange}.` };
}
