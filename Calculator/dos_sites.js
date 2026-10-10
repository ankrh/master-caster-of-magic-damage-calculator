// --- The click's sites and their explanations ---
//
// The sites that decide a MoM 1.31 click's admission (native/click_admission.c), one table by site
// code, the formatter of the refusal the card and the matrix explain the click with
// (dosClickRefusal), and the admitted click's exchange (dosClickExchange). tools/build_native.js declares the codes to C as
// SITE_<name> in the table's order (DOS_NATIVE_SITES, `dos_abi.js`); dosNativeAdmissionResult
// (`dos_card.js`) decodes the cell result's words by it.
//
// Each explanation has a `message` in plain words, which the page and the matrix show, and a
// `detail` naming the engine routine and address, which the page shows on hover.
'use strict';

// Why `Check_Attack_Ranged` (131:0x876C0) does not report the defender visible, by its return.
const DOS_CHECK_RANGED_REASONS = Object.freeze({
  [CHECK_RANGED_INVISIBLE]: 'the Defender is invisible, and the Attacker has neither True Sight '
    + 'nor Illusion Immunity',
  [CHECK_RANGED_DARKNESS]: 'Wall of Darkness hides the Defender',
});

// The City positions' kinds, as the refusal of a city combat with no pair of squares of those
// kinds at the click's distance names them.
const DOS_CITY_POSITION_NAMES = Object.freeze({ outside: 'outside the city',
  wall: 'on a wall square', inner: 'on an inner square' });

// One site: its code's name (SITE_<name>); the click status it reports (DOS_NATIVE_CLICK_STATUS),
// null for one the admission does not report as its site; the engine site it names, or null for a
// code a ruling or deviation names; the test the card names; whether it decides the exchange
// (`exchange`); and for a refusal its message and detail, from the admission and the context the
// pair was prepared under.
function dosClickSite(name, status, site, test, explanation = {}) {
  return Object.freeze({ name, status, site, test, wall: false, exchange: false, refusal: null,
    detail: null, ...explanation });
}

// A test of the click handler `Combat_Click_Grid_Square` after which it makes no
// `Battle_Unit_Attack` call: why in plain words, or a function of the refusal's arguments
// (dosClickRefusal) stating them, and in the engine's.
function dosClickHandlerSite(address, plain, why) {
  return dosClickSite(address, 'STOPPED', `Combat_Click_Grid_Square@mom131:0x${address}`,
    'Combat_Click_Grid_Square', {
      refusal: (...args) => 'Attack refused: '
        + `${typeof plain === 'function' ? plain(...args) : plain}.`,
      detail: () => `Refused by the click handler Combat_Click_Grid_Square (131:0x${address}): `
        + `${why}.` });
}

// A statement of `Battle_Unit_Attack` that decides which exchange it passes `BU_AttackTarget`,
// and why, in plain words and in the engine's. A click it makes the other kind of attack than the
// Ranged attack control states is converted, and refused (CLAUDE.md, *Rulings*).
const dosAttackKind = ranged => (ranged ? 'ranged' : 'melee');
function dosExchangeSite(address, plain, why) {
  return dosClickSite(address, 'ATTACK', `Battle_Unit_Attack@mom131:0x${address}`,
    'Battle_Unit_Attack', { exchange: true,
      refusal: ({ click }) => 'Attack refused: the game would make this '
        + `${dosAttackKind(!click.ranged)} attack a ${dosAttackKind(click.ranged)} attack, `
        + `because ${plain}.`,
      detail: ({ click }) => `Battle_Unit_Attack (131:0x${address}) would make the click a `
        + `${dosAttackKind(click.ranged)} exchange: ${why}. The Ranged attack control states a `
        + `${dosAttackKind(!click.ranged)} attack, so the click is refused (CLAUDE.md, `
        + '*Rulings*).' });
}

// A statement of `Battle_Unit_Attack`'s wall arm (combat.c, section F549), which makes no
// `BU_AttackTarget` call.
function dosWallSite(address, plain, why) {
  return dosClickSite(address, 'WALL', `Battle_Unit_Attack@mom131:0x${address}`,
    'Battle_Unit_Attack', { wall: true,
      refusal: () => `No attack on either unit: ${plain}, so neither unit takes damage.`,
      detail: () => `Battle_Unit_Attack's wall arm (131:0x${address}): ${why}. It makes no `
        + 'BU_AttackTarget call.' });
}

// A combat-entry test that leaves a side without a combat participant, or the deviation that
// refuses the matchup.
function dosEntrySite(name, site, test, message, detail) {
  return dosClickSite(name, 'ENTRY', site, test, { refusal: () => message, detail: () => detail });
}

// The cause that left the attacker no movement, for the click handler's movement test
// (131:0x6D299): the display name (dosWriteCauseLabel) of the last logged write that moved its
// battle record's movement points, where that write is a change, such as Black Sleep's store
// (131:0x8237F), which a later recompute storing the same 0 does not replace; null where the
// preparation `attacker` (dosPrepareUnit) was not traced or the write is a recomputed total, which
// names no single cause.
function dosMovementStoreCause(attacker) {
  if (!attacker || !attacker.traced) return null;
  const store = attacker.log.findLast(entry => entry.record === attacker.battleKey
    && entry.field === 'movement_points' && entry.before !== entry.after);
  if (!store || store.causeKind !== 'change') return null;
  return dosWriteCauseLabel(store.cause, attacker.context.globals.version);
}

// The pair's distance as the click makes it: the ranged distance where the globals state a
// ranged attack, else 1.
function dosClickDistance(globals) {
  return globals.rangedCheck ? dosInteger(globals.rangedDist, 'Ranged attack distance') : 1;
}

const DOS_LOADER_EXCLUDES = 'Attack refused: the game leaves this unit out of the battle, so '
  + 'one side has no unit to fight.';
const DOS_LOADER_EXCLUDES_DETAIL = 'The combat loader excludes the special transport unit '
  + '(131:0x75E39 or 0x75FF5), leaving a side without a combat participant.';

const DOS_CLICK_SITES = Object.freeze([
  dosClickSite('NONE', null, null, null),
  dosClickHandlerSite('6D3C1', 'the Attacker cannot see the Defender: it is invisible, and no '
    + 'unit on the Attacker\'s side has Illusion Immunity or stands next to it',
  'the clicked cell holds no unit: the defender is invisible and no '
    + 'unit of the attacker\'s side has Illusion Immunity or stands within one square of it, so '
    + 'the redraw gives it Image_Effect 5 (131:0x7BF54) and the grid fill FUN_6D3EE writes no '
    + 'index on its square (131:0x6D61B)'),
  dosClickHandlerSite('6D1F3', 'the target is on the Attacker\'s own side',
    'the clicked unit is on the attacker\'s side'),
  dosClickHandlerSite('6D209', 'the target is not an active unit in the battle',
    'the clicked unit\'s battle status is not 0'),
  dosClickHandlerSite('6D299', (admission, context, attacker) => {
    const cause = dosMovementStoreCause(attacker);
    return `the Attacker has no movement left${cause ? ` (${cause})` : ''}`;
  },
    'the attacker has no movement points left'),
  dosClickHandlerSite('6D2ED', 'the wall square is not next to the Attacker, and the Attacker '
    + 'has no missile, boulder or magical ranged attack',
  'the clicked wall square is not adjacent, and the attacker has no '
    + 'boulder, missile or magic ranged attack'),
  // A melee click is made with a missile, boulder or magic attacker's shots spent (CLAUDE.md,
  // *Rulings*), so its ranged attack cannot reach the flier.
  dosClickHandlerSite('6D30F', (admission, context) => (context.globals.rangedCheck
    ? 'the Defender is flying, and the Attacker neither flies nor has a ranged, thrown, breath or '
      + 'gaze attack'
    : 'the Defender is flying, and in melee only an Attacker that flies or has a thrown, breath '
      + 'or gaze attack can reach it'),
  'BU_Can_Reach_Target (131:0x7645F) finds the defender flying, and '
    + 'the attacker neither flying nor with any ranged, thrown, breath or gaze attack'),
  dosClickHandlerSite('6D36A', 'the Defender stands on an intact city wall the Attacker cannot '
    + 'strike across from outside, and the Attacker has no missile, boulder or magical ranged '
    + 'attack',
  'BU_Can_Melee_Across_City_Wall (131:0x87D2D) finds the defender on '
    + 'an intact city wall the attacker cannot strike across from outside, and the attacker has '
    + 'no boulder, missile or magic ranged attack to shoot with'),
  dosClickHandlerSite('6D3A9', 'the Defender is not next to the Attacker, and the Attacker has '
    + 'no missile, boulder or magical ranged attack',
  'the defender is not adjacent, and the attacker has no boulder, '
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
      return `Attack refused: the Attacker cannot see the Defender to shoot at it: ${why}.`;
    },
    detail: ({ click }) => 'Refused by Battle_Unit_Attack (131:0x9ADD0), testing '
      + `Check_Attack_Ranged (131:0x876C0), which returns ${click.rangedCheck}.` }),
  dosExchangeSite('9AE23', 'the Defender is more than one square away',
    'the defender is more than one square away'),
  dosExchangeSite('9AE55', 'next to the Defender, the Attacker\'s ranged strength is not more '
    + 'than half its melee strength',
  'at distance 1 the attacker\'s ranged strength does not exceed half its melee strength'),
  dosExchangeSite('9AE5C', 'next to the Defender, the Attacker has no missile, boulder or '
    + 'magical ranged attack',
  'at distance 1 the attacker has no boulder, missile or magic ranged attack'),
  dosExchangeSite('9AE8E', 'the Defender is next to the Attacker and has Missile Immunity',
    'at distance 1 the defender has Missile Immunity'),
  dosExchangeSite('9AEC0', 'the Defender is next to the Attacker and has Magic Immunity',
    'at distance 1 the defender has Magic Immunity'),
  dosExchangeSite('9AEE1', 'the Defender is next to the Attacker, which cannot see it',
    'at distance 1 Check_Attack_Ranged does not report the defender visible'),
  dosExchangeSite('9AECF', 'the Attacker\'s ranged strength is more than half its melee '
    + 'strength, its attack is a missile, boulder or magical ranged one, and the adjacent '
    + 'Defender is neither immune to it nor unseen',
  'at distance 1 the attacker shoots, since its ranged strength exceeds half its melee '
    + 'strength, its attack is a boulder, missile or magic one, and the defender is neither '
    + 'immune to it nor unseen'),
  dosWallSite('9B20E', 'the click targets the city wall, and the Attacker has no Wall Crusher',
    'the attacker has no Wall Crusher ability'),
  dosWallSite('9B229', 'the click targets the city wall, and the Attacker\'s side owns the city',
    'the attacker is controlled by the strategic defender'),
  dosWallSite('9B23B', 'the click targets the city wall, and that wall segment is not intact',
    'the clicked segment is not an intact city wall'),
  dosWallSite('9B28F', 'the click targets the wall, not the hidden unit standing on it',
    'the click targets the wall, not the hidden unit standing on it'),
  dosEntrySite('SAILING_CITY', null, 'Sailing with a stated city', 'Attack refused: the '
    + 'calculator does not model a unit with Sailing in a city battle (city walls or a city '
    + 'enchantment is set).', 'A deliberate deviation: Sailing with a stated city refuses the '
    + 'matchup (CLAUDE.md, deliberate deviations).'),
  dosEntrySite('75E39', 'FUN_75D93@mom131:0x75E39', 'FUN_75D93', DOS_LOADER_EXCLUDES,
    DOS_LOADER_EXCLUDES_DETAIL),
  dosEntrySite('9EA99', 'FUN_9E979@mom131:0x9EA99', 'FUN_9E979', 'Attack refused: a unit here '
    + 'cannot take part in a battle on water, so one side has no unit to fight.', 'The loaded '
    + 'unit fails the native water-participation test (131:0x9E979), leaving a side without a '
    + 'combat participant.'),
  dosEntrySite('7B750', 'FUN_7B750@mom131:0x7B750', 'Combat_Ended', 'Attack refused: the battle '
    + 'is over before the attack, because one side has no unit left to fight.', 'The native '
    + 'end-of-combat test leaves no opposing participants before the click (131:0x7B750).'),
  dosEntrySite('75FF5', 'FUN_75D93@mom131:0x75FF5', 'FUN_75D93', DOS_LOADER_EXCLUDES,
    DOS_LOADER_EXCLUDES_DETAIL),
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
      return 'Attack refused: the Attacker has no ranged strength.';
    },
    detail: () => 'Refused by BU_AttackTarget (131:0x992EF): the attacker has no ranged '
      + 'strength.' }),
  // No pair of squares of the City positions' kinds lies at the click's distance (CLAUDE.md,
  // *Rulings*: positions).
  dosClickSite('CITY_POSITIONS', 'POSITION', null, 'city positions', {
    refusal: (admission, { globals, sides }) => `Attack refused: no square `
      + `${DOS_CITY_POSITION_NAMES[sides.a.cityPosition]} lies ${dosClickDistance(globals)} squares `
      + `from one ${DOS_CITY_POSITION_NAMES[sides.b.cityPosition]}.`,
    detail: () => 'The City positions ruling (CLAUDE.md, *Rulings*: positions).' }),
  // With no city, no pair of combat grid squares realizes the distance.
  dosClickSite('GRID_DISTANCE', 'POSITION', null, 'combat grid distance', {
    refusal: (admission, { globals }) => 'Attack refused: no two squares of the combat grid lie '
      + `at distance ${dosClickDistance(globals)}; the most the grid allows is `
      + `${Math.max(COMBAT_GRID_WIDTH - 1, COMBAT_GRID_ROWS - 1)}.`,
    detail: () => `Columns 0..${COMBAT_GRID_WIDTH - 1} and rows 0..${COMBAT_GRID_ROWS - 1} `
      + '(Range_To_Battle_Unit, 131:0x9B53F..0x9B585; grid bounds, 131:0xDB876..0xDB890) '
      + '(CLAUDE.md, *Rulings*: positions).' }),
]);
const DOS_CLICK_SITE = Object.freeze(Object.fromEntries(
  DOS_CLICK_SITES.map(({ name }, code) => [name, code])));

// The refusal the decoded admission `admission` (dosNativeAdmissionResult) reports, explained, for
// a pair prepared under `context` (dosCreatePreparationContext), whose attacker's preparation is
// `attacker` where the caller has it (dosPrepareUnit): the test, the site, whether it is the wall
// arm's, the message and its detail; null where the admission reports none.
function dosClickRefusal(admission, context, attacker = null) {
  if (admission.refusal === null) return null;
  const entry = DOS_CLICK_SITES[admission.refusal];
  if (!entry || !entry.refusal) {
    throw new Error(`dosClickRefusal: site code ${admission.refusal} explains no refusal.`);
  }
  return { test: entry.test, site: entry.site, ...(entry.wall ? { wall: true } : {}),
    message: entry.refusal(admission, context, attacker), detail: entry.detail(admission, context) };
}

// The exchange the admitted click `admission` makes: whether `Battle_Unit_Attack` passes
// `BU_AttackTarget` its ranged flag, which is the kind of attack the Ranged attack control
// states, and the statement that decided it.
function dosClickExchange(admission) {
  const entry = DOS_CLICK_SITES[admission.click.code];
  if (!entry || !entry.exchange) {
    throw new Error(`dosClickExchange: site code ${admission.click.code} decides no exchange.`);
  }
  return { ranged: admission.click.ranged, site: entry.site };
}
