// --- The click's sites and their explanations ---
//
// The sites at which a request is refused or left unstored and their explanations follow the
// click's (DOS_REQUEST_REFUSALS).
//
// The sites that decide a DOS click's admission (native/click_admission.c), one table by site
// code, the formatter of the refusal or invalid matchup the card and the matrix explain the click
// with (dosClickOutcome), and the admitted click's exchange (dosClickExchange). tools/build_native.js
// declares the codes to C as SITE_<name> in the table's order (DOS_NATIVE_SITES, `dos_abi.js`);
// dosNativeAdmissionResult (`dos_card.js`) decodes the cell result's words by it, for the build
// of the module that made the click (`admission.build`).
//
// Each refusal has a `message` in plain words, and each invalid matchup a `reason`, which the page
// and the matrix show, and a
// `detail` naming the engine routine and address, which the resolution checks read
// (`tools/unit_checks/resolution_steps.js`). A site, and
// every address a detail names, is the click's build's: `<routine>@<build>:0x<address>` with the
// build named as dosNativeSite (`dos_module.js`) names it, and `<annotation>:0x<address>` in a
// detail. tools/port_site_audit.js resolves each site, for each build, in the reconstruction.
'use strict';

// The reconstruction's annotation token of the site build `build` (DOS_NATIVE_SITE_ANNOTATIONS,
// `dos_module.js`), by which a detail cites the build's addresses.
function dosSiteAnnotation(build) {
  const annotation = DOS_NATIVE_SITE_ANNOTATIONS[build];
  if (!annotation) throw new Error(`dosSiteAnnotation: ${build} is no site build.`);
  return annotation;
}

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
// null for one the admission does not report as its site; the engine site it names
// (dosEngineSite), or null for a code a ruling or deviation names; the test the card names;
// whether it decides the exchange (`exchange`); for a refused attack its message (`refusal`), and
// for an invalid matchup its reason (`invalid`), and either's detail, from the admission and the
// context the pair was prepared under; and the matrix rankings' group of a refused attack
// (`ranking`, NATIVE_REFUSAL_RANKING), null for a site no matchup query refuses at.
function dosClickSite(name, status, site, test, explanation = {}) {
  return Object.freeze({ name, status, site, test, wall: false, exchange: false, refusal: null,
    invalid: null, detail: null, ranking: null, ...explanation });
}

// An engine site: its routine, and the statement's address in each site build
// (DOS_NATIVE_SITE_BUILDS, `dos_module.js`). Every site the table names is at one address in the
// three builds, whose bytes are identical over Combat_Click_Grid_Square [0x6D1AB,0x6D3EE),
// Battle_Unit_Attack [0x9AD04,0x9AF46) and its wall arm's tests [0x9B1F4,0x9B2BF)
// (F449.3.com1-click.evidence.md for CoM 1), FUN_9E979 [0x9E979,0x9EAA0) and FUN_7B750's entry;
// FUN_75D93's exclusions keep their addresses (131:0x75E2B..0x75E39, 0x75FE7..0x75FF5  com1:=),
// and BU_AttackTarget's ranged gate is at one address (131:0x992EF  160:0x992EF
// com1:0x992EF).
function dosEngineSite(routine, address) {
  return Object.freeze({ routine,
    addresses: Object.freeze({ mom131: address, mom160: address, com1: address }) });
}
// The label of the engine site `site` (dosEngineSite) in the site build `build`:
// `<routine>@<build>:0x<address>`.
function dosEngineSiteLabel(site, build) {
  const address = site.addresses[build];
  if (!address) {
    throw new Error(`dosEngineSiteLabel: ${site.routine} states no address for ${build}.`);
  }
  return `${site.routine}@${build}:0x${address}`;
}

// --- Invalid matchups ---
//
// An invalid matchup is one that cannot be set up, as opposed to an attack the engine refuses
// once both units stand on the battlefield: a combat-entry test (dosEntrySite) or a placement of
// the City positions or the grid distance that the click reports (dosClickOutcome), and a unit
// whose Damage Taken leaves it no figure, which its preparation reports (dosNativePreparation,
// `dos_prepare.js`). Each is a statement `{ reason, test, site, detail }`, `reason` in plain
// words. The prepared unit, the card, its result and the matrix's cells carry these statements
// as `invalid`, apart from a refused attack (`refusal`) and from the inputs the port does not
// execute yet (`unsupported`).
function dosInvalidMatchupMessage(statements) {
  return `Invalid matchup: ${statements.map(statement => statement.reason).join('; ')}.`;
}

// A test of the click handler `Combat_Click_Grid_Square` after which it makes no
// `Battle_Unit_Attack` call: why in plain words, or a function of the refusal's arguments
// (dosClickOutcome) stating them, and in the engine's.
function dosClickHandlerSite(address, ranking, plain, why) {
  return dosClickSite(address, 'STOPPED', dosEngineSite('Combat_Click_Grid_Square', address),
    'Combat_Click_Grid_Square', { ranking,
      refusal: (...args) => 'Attack refused: '
        + `${typeof plain === 'function' ? plain(...args) : plain}.`,
      detail: (...args) => 'Refused by Combat_Click_Grid_Square '
        + `(${dosSiteAnnotation(args[0].build)}:0x${address}): `
        + `${typeof why === 'function' ? why(...args) : why}.` });
}

// A statement of `Battle_Unit_Attack` that decides which exchange it passes `BU_AttackTarget`,
// and why, in plain words and in the engine's. A click it makes the other kind of attack than the
// Ranged attack control states is converted, and refused (CLAUDE.md, *Rulings*).
const dosAttackKind = ranged => (ranged ? 'ranged' : 'melee');
function dosExchangeSite(address, ranking, plain, why) {
  return dosClickSite(address, 'ATTACK', dosEngineSite('Battle_Unit_Attack', address),
    'Battle_Unit_Attack', { exchange: true, ranking,
      refusal: ({ click }) => 'Attack refused: the game would make this '
        + `${dosAttackKind(!click.ranged)} attack a ${dosAttackKind(click.ranged)} attack, `
        + `because ${plain}.`,
      detail: ({ build, click }) => `Battle_Unit_Attack (${dosSiteAnnotation(build)}:0x`
        + `${address}) would make the attack a ${dosAttackKind(click.ranged)} exchange: ${why}. `
        + `The Ranged attack control states a ${dosAttackKind(!click.ranged)} attack, so the attack is refused (CLAUDE.md, `
        + '*Rulings*).' });
}

// A statement of `Battle_Unit_Attack`'s wall arm (combat.c, section F549), which makes no
// `BU_AttackTarget` call.
function dosWallSite(address, plain, why) {
  return dosClickSite(address, 'WALL', dosEngineSite('Battle_Unit_Attack', address),
    'Battle_Unit_Attack', { wall: true, ranking: NATIVE_REFUSAL_RANKING.DEFENDER,
      refusal: () => `No attack on either unit: ${plain}, so neither unit takes damage.`,
      detail: ({ build }) => `Battle_Unit_Attack's wall arm (${dosSiteAnnotation(build)}:0x`
        + `${address}): ${why}. It makes no BU_AttackTarget call.` });
}

// A combat-entry test that leaves a side without a combat participant, or the deviation that
// refuses the matchup, an invalid matchup: why in plain words; its detail a string, or a function of the build's annotation token.
function dosEntrySite(name, site, test, plain, detail) {
  return dosClickSite(name, 'ENTRY', site, test, {
    invalid: () => plain, detail: ({ build }) => (typeof detail === 'function'
      ? detail(dosSiteAnnotation(build)) : detail) });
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

const DOS_LOADER_EXCLUDES = 'the game leaves this unit out of the battle, so one side has no '
  + 'unit to fight';
const DOS_LOADER_EXCLUDES_DETAIL = at => 'The combat loader excludes the special transport '
  + `unit (${at}:0x75E39 or 0x75FF5), leaving a side without a combat participant.`;

const DOS_CLICK_SITES = Object.freeze([
  dosClickSite('NONE', null, null, null),
  // The clicked cell is the fill's background for an unseen defender, or in CoM 1 its move
  // target for a Teleporting or Merging attacker (direct_clicked_cell, native/click_admission.c).
  dosClickHandlerSite('6D3C1', NATIVE_REFUSAL_RANKING.DEFENDER, admission => (
    admission.click.clickedCell === CMB_GRID_MOVE_TARGET
      ? 'the click would move the Attacker onto the Defender\'s square, which the game lets a '
        + 'Teleporting or Merging unit move to'
      : 'the Attacker cannot see the Defender: it is invisible, and no unit on the Attacker\'s '
        + 'side has Illusion Immunity or stands next to it'),
  admission => (admission.click.clickedCell === CMB_GRID_MOVE_TARGET
    ? 'the target square is a move target: CoM 1\'s grid fill makes every cell whose move cost '
      + 'is not blocked, and cell 1, a move target for an active unit of move kind 6 or 7 with '
      + 'movement left (com1:0x6D695, 0x6C5C0..0x6C5E5)'
    : 'the target square holds no unit: the defender is invisible and no '
      + 'unit of the attacker\'s side has Illusion Immunity or stands within one square of it, so '
      + `the redraw gives it Image_Effect 5 (${dosSiteAnnotation(admission.build)}:0x7BF54) and `
      + 'the grid fill FUN_6D3EE writes no index on its square '
      + `(${dosSiteAnnotation(admission.build)}:0x6D61B)`)),
  dosClickHandlerSite('6D1F3', null, 'the target is on the Attacker\'s own side',
    'the target unit is on the attacker\'s side'),
  dosClickHandlerSite('6D209', null, 'the target is not an active unit in the battle',
    'the target unit\'s battle status is not 0'),
  dosClickHandlerSite('6D299', NATIVE_REFUSAL_RANKING.ATTACKER, (admission, context, attacker) => {
    const cause = dosMovementStoreCause(attacker);
    return `the Attacker has no movement left${cause ? ` (${cause})` : ''}`;
  },
    'the attacker has no movement points left'),
  dosClickHandlerSite('6D2ED', NATIVE_REFUSAL_RANKING.ATTACKER, 'the wall square is not next to the Attacker, and the Attacker '
    + 'has no missile, boulder or magical ranged attack',
  'the target wall square is not adjacent, and the attacker has no '
    + 'boulder, missile or magic ranged attack'),
  // A melee click is made with a missile, boulder or magic attacker's shots spent (CLAUDE.md,
  // *Rulings*), so its ranged attack cannot reach the flier (`BU_Can_Reach_Target`, 0x7645F).
  dosClickHandlerSite('6D30F', NATIVE_REFUSAL_RANKING.DEFENDER, (admission, context) => (context.globals.rangedCheck
    ? 'the Defender is flying, and the Attacker neither flies nor has a ranged, thrown, breath or '
      + 'gaze attack'
    : 'the Defender is flying, and in melee only an Attacker that flies or has a thrown, breath '
      + 'or gaze attack can reach it'),
  admission => `BU_Can_Reach_Target (${dosSiteAnnotation(admission.build)}:0x7645F) finds the `
    + 'defender flying, and the attacker neither flying nor with any ranged, thrown, breath or '
    + 'gaze attack'),
  // CP 1.60's `BU_Can_Melee_Across_City_Wall` refuses under Flying Fortress before its wall tests
  // (160:0x87D3C..0x87D6A), and an attacker those spare, flying or teleporting, the wall tests
  // spare too; so under Flying Fortress the refusal is Flying Fortress's.
  dosClickHandlerSite('6D36A', NATIVE_REFUSAL_RANKING.DEFENDER, (admission, context) => (context.globals.flyingFortress
    ? 'Flying Fortress stops a melee attack between a unit inside the city and one outside by an '
      + 'Attacker that neither flies nor teleports, and the Attacker has no missile, boulder or '
      + 'magical ranged attack'
    : 'the Defender stands on an intact city wall the Attacker cannot strike across from outside, '
      + 'and the Attacker has no missile, boulder or magical ranged attack'),
  (admission, context) => (context.globals.flyingFortress
    ? `BU_Can_Melee_Across_City_Wall (${dosSiteAnnotation(admission.build)}:0x87D3C..0x87D6A) `
      + 'finds Flying Fortress (city enchantment 8) on the battlefield, the attacker neither flying nor teleporting, and one '
      + 'unit inside the city\'s 4x4 and the other outside it, and the attacker has no boulder, '
      + 'missile or magic ranged attack to shoot with'
    : `BU_Can_Melee_Across_City_Wall (${dosSiteAnnotation(admission.build)}:0x87D2D) finds the `
      + 'defender on '
      + 'an intact city wall the attacker cannot strike across from outside, and the attacker has '
      + 'no boulder, missile or magic ranged attack to shoot with')),
  dosClickHandlerSite('6D3A9', NATIVE_REFUSAL_RANKING.ATTACKER, 'the Defender is not next to the Attacker, and the Attacker has '
    + 'no missile, boulder or magical ranged attack',
  'the defender is not adjacent, and the attacker has no boulder, '
    + 'missile or magic ranged attack'),
  // `Battle_Unit_Attack` refuses a ranged attack beyond distance 1 that `Check_Attack_Ranged`
  // does not report visible (0x9ADD0, testing 0x876C0).
  dosClickSite('9ADD0', 'REFUSED', dosEngineSite('Battle_Unit_Attack', '9ADD0'),
    'Battle_Unit_Attack', {
    ranking: NATIVE_REFUSAL_RANKING.DEFENDER,
    refusal: ({ click }) => {
      const why = DOS_CHECK_RANGED_REASONS[click.rangedCheck];
      if (!why) {
        throw new Error(`dosClickOutcome: Check_Attack_Ranged returned ${click.rangedCheck}, `
          + 'which refuses nothing.');
      }
      return `Attack refused: the Attacker cannot see the Defender to shoot at it: ${why}.`;
    },
    detail: ({ build, click }) => `Refused by Battle_Unit_Attack (${dosSiteAnnotation(build)}:`
      + `0x9ADD0), testing Check_Attack_Ranged (${dosSiteAnnotation(build)}:0x876C0), which `
      + `returns ${click.rangedCheck}.` }),
  dosExchangeSite('9AE23', null, 'the Defender is more than one square away',
    'the defender is more than one square away'),
  dosExchangeSite('9AE55', NATIVE_REFUSAL_RANKING.ATTACKER, 'next to the Defender, the Attacker\'s ranged strength is not more '
    + 'than half its melee strength',
  'at distance 1 the attacker\'s ranged strength does not exceed half its melee strength'),
  dosExchangeSite('9AE5C', NATIVE_REFUSAL_RANKING.ATTACKER, 'next to the Defender, the Attacker has no missile, boulder or '
    + 'magical ranged attack',
  'at distance 1 the attacker has no boulder, missile or magic ranged attack'),
  dosExchangeSite('9AE8E', NATIVE_REFUSAL_RANKING.DEFENDER, 'the Defender is next to the Attacker and has Missile Immunity',
    'at distance 1 the defender has Missile Immunity'),
  dosExchangeSite('9AEC0', NATIVE_REFUSAL_RANKING.DEFENDER, 'the Defender is next to the Attacker and has Magic Immunity',
    'at distance 1 the defender has Magic Immunity'),
  dosExchangeSite('9AEE1', NATIVE_REFUSAL_RANKING.DEFENDER, 'the Defender is next to the Attacker, which cannot see it',
    'at distance 1 Check_Attack_Ranged does not report the defender visible'),
  dosExchangeSite('9AECF', null, 'the Attacker\'s ranged strength is more than half its melee '
    + 'strength, its attack is a missile, boulder or magical ranged one, and the adjacent '
    + 'Defender is neither immune to it nor unseen',
  'at distance 1 the attacker shoots, since its ranged strength exceeds half its melee '
    + 'strength, its attack is a boulder, missile or magic one, and the defender is neither '
    + 'immune to it nor unseen'),
  dosWallSite('9B20E', 'the attack targets the city wall, and the Attacker has no Wall Crusher',
    'the attacker has no Wall Crusher ability'),
  dosWallSite('9B229', 'the attack targets the city wall, and the Attacker\'s side owns the city',
    'the attacker is controlled by the strategic defender'),
  dosWallSite('9B23B', 'the attack targets the city wall, and that wall segment is not intact',
    'the target segment is not an intact city wall'),
  dosWallSite('9B28F', 'the attack targets the wall, not the hidden unit standing on it',
    'the attack targets the wall, not the hidden unit standing on it'),
  dosEntrySite('SAILING_CITY', null, 'Sailing with a stated city', 'the calculator does not '
    + 'model a unit with Sailing in a city battle (city walls or a city enchantment is set)',
  'A deliberate deviation: Sailing with a stated city refuses the '
    + 'matchup (CLAUDE.md, deliberate deviations).'),
  dosEntrySite('75E39', dosEngineSite('FUN_75D93', '75E39'), 'FUN_75D93', DOS_LOADER_EXCLUDES,
    DOS_LOADER_EXCLUDES_DETAIL),
  dosEntrySite('9EA99', dosEngineSite('FUN_9E979', '9EA99'), 'FUN_9E979', 'a unit here '
    + 'cannot take part in a battle on water, so one side has no unit to fight',
  at => `The loaded unit fails the native water-participation test (${at}:0x9E979), leaving a `
    + 'side without a combat participant.'),
  // A card stating a unit summoned during the combat whose type neither flies nor is
  // Non-Corporeal, in a water battle (CLAUDE.md, *Rulings*); the combat spellbook (131:0x83F12)
  // is not reconstructed, so the code names no engine site.
  ...['a', 'b'].map(side => dosEntrySite(`SUMMON_WATER_${side.toUpperCase()}`, null,
    'combat spellbook', `the ${side === 'a' ? 'Attacker' : 'Defender'} is summoned during the `
      + 'combat, and a summon that neither flies nor is Non-Corporeal cannot be cast in a battle '
      + 'on water',
    at => `The combat spellbook's click loop refuses a summon in a water battle (g_C520 6, `
      + `${at}:0x8441D) whose unit type neither flies (unit_types +0x18 & 8, ${at}:0x84443) nor `
      + `is Non-Corporeal (+0x1E & 0x800, ${at}:0x84469), and stores no selection `
      + `(${at}:0x84471); a card stating such a unit summoned is an invalid matchup in a water `
      + 'battle (CLAUDE.md, *Rulings*).')),
  dosEntrySite('7B750', dosEngineSite('FUN_7B750', '7B750'), 'Combat_Ended', 'the battle is '
    + 'over before the attack, because one side has no unit left to fight',
  at => 'The native end-of-combat test leaves no opposing participants before the attack '
    + `(${at}:0x7B750).`),
  dosEntrySite('75FF5', dosEngineSite('FUN_75D93', '75FF5'), 'FUN_75D93', DOS_LOADER_EXCLUDES,
    DOS_LOADER_EXCLUDES_DETAIL),
  // `BU_AttackTarget`'s ranged gate, which the module reports in the
  // query flags, not as the click's site: a ranged exchange whose attacker has no `ranged`
  // strength, or which `Check_Attack_Ranged` does not report visible, returns before any attack
  // call (131:0x992EF, 0x992F9; the return at 0x99489). The engine books `RANGED_ATTACK_REFUSED`
  // into the defender's damage kinds on that return; a refused attack deals no damage to either
  // side (CLAUDE.md, *Rulings*). `Battle_Unit_Attack` passes a ranged flag only where
  // `Check_Attack_Ranged` reports the defender visible, so a click the gate refuses is one whose
  // attacker has no ranged strength, and one the click's own `Check_Attack_Ranged` does not
  // report visible halts.
  dosClickSite('RANGED_GATE', null, dosEngineSite('BU_AttackTarget', '992EF'),
    'BU_AttackTarget', {
    ranking: NATIVE_REFUSAL_RANKING.ATTACKER,
    refusal: ({ click }) => {
      if (click.rangedCheck !== CHECK_RANGED_VISIBLE) {
        throw new Error('dosClickOutcome: the ranged gate refused a click whose '
          + `Check_Attack_Ranged returned ${click.rangedCheck}.`);
      }
      return 'Attack refused: the Attacker has no ranged strength.';
    },
    detail: ({ build }) => `Refused by BU_AttackTarget (${dosSiteAnnotation(build)}:0x992EF): `
      + 'the attacker has no ranged strength.' }),
  // No pair of squares of the City positions' kinds lies at the click's distance (CLAUDE.md,
  // *Rulings*: positions).
  dosClickSite('CITY_POSITIONS', 'POSITION', null, 'city positions', {
    invalid: (admission, { globals, sides }) => {
      const distance = dosClickDistance(globals);
      return `no square ${DOS_CITY_POSITION_NAMES[sides.a.cityPosition]} `
        + `lies ${distance} ${distance === 1 ? 'square' : 'squares'} from one `
        + `${DOS_CITY_POSITION_NAMES[sides.b.cityPosition]}`;
    },
    detail: () => 'The City positions ruling (CLAUDE.md, *Rulings*: positions).' }),
  // With no city, no pair of combat grid squares realizes the distance.
  dosClickSite('GRID_DISTANCE', 'POSITION', null, 'combat grid distance', {
    invalid: (admission, { globals }) => 'no two squares of the combat '
      + `grid lie at distance ${dosClickDistance(globals)}; the most the grid allows is `
      + `${Math.max(COMBAT_GRID_WIDTH - 1, COMBAT_GRID_ROWS - 1)}`,
    detail: ({ build }) => `Columns 0..${COMBAT_GRID_WIDTH - 1} and rows `
      + `0..${COMBAT_GRID_ROWS - 1} (Range_To_Battle_Unit, ${dosSiteAnnotation(build)}:`
      + `0x9B53F..0x9B585; grid bounds, ${dosSiteAnnotation(build)}:0xDB876..0xDB890) `
      + '(CLAUDE.md, *Rulings*: positions).' }),
]);
const DOS_CLICK_SITE = Object.freeze(Object.fromEntries(
  DOS_CLICK_SITES.map(({ name }, code) => [name, code])));

// The label of the table entry `entry`'s engine site in the site build `build`
// (dosEngineSiteLabel), or null for an entry a ruling or deviation names.
function dosClickSiteLabel(entry, build) {
  return entry.site ? dosEngineSiteLabel(entry.site, build) : null;
}

// What the decoded admission `admission` (dosNativeAdmissionResult) reports, explained, for a pair
// prepared under `context` (dosCreatePreparationContext), whose attacker's preparation is
// `attacker` where the caller has it (dosPrepareUnit): `refusal`, a refused attack's test, its
// site in the admission's build, whether it is the wall arm's, its message, its detail and its
// ranking group; and `invalid`, the invalid matchup's statements (dosInvalidMatchupMessage). An
// admission that reports no site has neither: `refusal` null and `invalid` empty.
function dosClickOutcome(admission, context, attacker = null) {
  if (admission.refusal === null) return { refusal: null, invalid: [] };
  const entry = DOS_CLICK_SITES[admission.refusal];
  if (!entry || !(entry.refusal || entry.invalid)) {
    throw new Error(`dosClickOutcome: site code ${admission.refusal} explains no refusal.`);
  }
  const site = dosClickSiteLabel(entry, admission.build);
  const detail = entry.detail(admission, context);
  if (entry.invalid) {
    return { refusal: null, invalid: [{ reason: entry.invalid(admission, context), test: entry.test,
      site, detail }] };
  }
  if (!entry.ranking) {
    throw new Error(`dosClickOutcome: the refusal at ${entry.test} has no matrix ranking group.`);
  }
  return { refusal: { test: entry.test, site, ...(entry.wall ? { wall: true } : {}),
    message: entry.refusal(admission, context, attacker), detail, ranking: entry.ranking },
  invalid: [] };
}

// The exchange the admitted click `admission` makes: whether `Battle_Unit_Attack` passes
// `BU_AttackTarget` its ranged flag, which is the kind of attack the Ranged attack control
// states, and the statement that decided it, in the admission's build.
function dosClickExchange(admission) {
  const entry = DOS_CLICK_SITES[admission.click.code];
  if (!entry || !entry.exchange) {
    throw new Error(`dosClickExchange: site code ${admission.click.code} decides no exchange.`);
  }
  return { ranged: admission.click.ranged, site: dosClickSiteLabel(entry, admission.build) };
}

// --- The no-effect marks' explanations ---
//
// Every no-effect mark (dosNoEffectMarks, `dos_prepare.js`; dosMatchupNoEffectJudgements,
// `dos_card.js`) is explained, `{ message }`, by one of two templates: a request the game refuses
// or leaves without effect (dosRequestExplanation), and a control without which the attack's
// results are the same (dosSameResultsExplanation). Both are in plain words and name no engine
// routine, address or record field; the sites they explain are cited in the comments here. The
// mark shows the message on hover (`renderNoEffectMarks`, `ui.js`).

// The explanation `{ message }` with the message `message`. A message that reads as code (a
// hexadecimal address or a snake_case name) halts.
function noEffectExplanation(message) {
  if (/0x[0-9A-Fa-f]|\b[A-Za-z0-9]+_[A-Za-z0-9_]+\b/.test(message)) {
    throw new Error(`noEffectExplanation: ${JSON.stringify(message)} reads as code.`);
  }
  return { message };
}

// --- The sites at which a request is refused or left unstored ---
//
// Every site at which a MoM 1.31 or CP 1.60 request's preparation can be refused or left unstored
// (`refused` or `unstored`, `<build>:0x<ADDRESS>`, dosNativeOutcomes, `dos_prepare.js`): the combat
// target screen's (`Combat_Spell_Target_Screen`, native/combat_casts.c), the combat resolver's
// (`Spell_Resolve` and its islands, native/combat_casts.c) and the overland cast's
// (`OverlandCast_B29D4`, its picker `Overland_Target_Picker` and `ChaosChannels_A4EEE`,
// native/overland.c, and `Apply_Chaos_Channels`, native/unitcalc.c); CoM 1's Animated earlier's,
// which are Animate Dead's candidate tests (`animated_earlier_refusal`, native/prepare.c); and
// the Undead marker's Ruling's refusals (`ruling:<name>`, DOS_NATIVE_RULING_REFUSALS; `undead_marker`,
// native/prepare.c). Each entry is the reason in plain words, a string or a function of the
// outcome. The overland screen's tests are those of F404.target-screen.evidence.md, *Tests per
// record*. `tools/unit_checks/resolution_steps.js` holds the table to the sites the native code
// can name.

// The version of each build token a site key names.
const DOS_OUTCOME_SITE_VERSIONS = Object.freeze({ 131: 'mom_1.31', 160: 'mom_cp_1.60.00',
  com1: 'com_6.08' });
// One site of the builds `builds`, MoM 1.31's and CP 1.60's by default, as the table's entries:
// each key, `<build>:0x<address>`, with the reason, a string or a function of the outcome and its
// version. A CoM 1 site is listed where CoM 1's port can refuse a request there.
const dosOutcomeSite = (address, reason, builds = ['131', '160']) =>
  builds.map(build => [`${build}:0x${address}`, reason]);
const DOS_ALL_OUTCOME_BUILDS = Object.freeze(['131', '160', 'com1']);
// An overland screen test of the unit type's ability (OverlandCast_B29D4, 0xB29D4): the ability
// in plain words.
const dosTypeAbilitySite = (address, ability, builds) => dosOutcomeSite(address,
  `the unit already has ${ability} of its own`, builds);
// The resolver's resistance check against a curse (Combat_Resistance_Check, 131:0x98FCB): no face
// of the curse Ruling's d10 exceeds the unit's resistance plus the spell's modifier, so the check
// returns no margin and the island stores nothing (curse_roll, native/combat_casts.c).
const dosCurseRollSite = (address, builds) => dosOutcomeSite(address,
  'no roll of the die can let this curse land: the unit\'s resistance to it, with the spell\'s '
    + 'modifier, is 10 or more', builds);

const DOS_REQUEST_REFUSALS = Object.freeze(Object.fromEntries([
  // Combat_Spell_Target_Screen: no target-type test admits the unit (131:0x85F0F..0x8635A); a
  // class-16 curse admits an enemy unit only when its race is below the first magical realm race
  // (0x0F). Of the classes the port casts through the screen, class 16's type
  // (TARGET_TYPE_ENEMY_NORMAL) can fail on the enemy unit a curse targets, and a class-1 or
  // class-15 unit enchantment's type for its caster's own normal units (TARGET_TYPE_OWN_NORMAL)
  // on a unit that is not one: in MoM 1.31 and CP 1.60 a unit whose race is a magical realm race
  // (131:0x8632D), in CoM 1 a unit whose type is at or above the normal/fantastic cut 0x97
  // (com1:0x8632D..0x8633B). Any other class halts.
  ...dosOutcomeSite('8692E', (outcome, version) => {
    const spell = DOS_SPELL_DATA[version][outcome.spell];
    if (spell && spell.type === SPELL_CLASS_MUNDANE_CURSE) {
      return `${spell.name} targets only units whose race is not a magical realm race, and this `
        + 'unit\'s race is one';
    }
    if (spell && (spell.type === SPELL_CLASS_UNIT_ENCHANTMENT
        || spell.type === SPELL_CLASS_UNKNOWN_0F)) {
      return `only normal units may have ${spell.name} cast on them, and this unit's `
        + (version === 'com_6.08' ? 'type is not a normal unit type'
          : 'race is a magical realm race');
    }
    throw new Error('dosRequestExplanation: the target screen\'s type tests refused spell '
      + `${outcome.spell}, which is neither a class-16 curse nor a unit enchantment.`);
  }, DOS_ALL_OUTCOME_BUILDS),
  // Combat_Spell_Target_Screen: the grid the screen reads holds a unit only where its status is
  // 0 (FUN_6D3EE, 131:0x6D606); the CP 1.60 loader sets a sailing transport aside in a city
  // battle (160:0x76233).
  ...dosOutcomeSite('6D606', 'the game sets this unit aside from the battle, so no combat spell '
    + 'can target it', DOS_ALL_OUTCOME_BUILDS),
  // Combat_Spell_Target_Screen, CP 1.60: on the arm of a unit the caster does not control, a
  // target type for the caster's own units leaves for the refusal tail (160:0x85F24..0x85F26).
  ...dosOutcomeSite('85F26', 'this spell targets only its caster\'s own units', ['160']),
  // Combat_Spell_Target_Screen, Web's body: the unit is Non-Corporeal.
  ...dosOutcomeSite('860AF', 'Web cannot target a Non-Corporeal unit', DOS_ALL_OUTCOME_BUILDS),
  // Combat_Spell_Target_Screen, Web's body: the unit's Web_HP is positive.
  ...dosOutcomeSite('86181', 'the unit is already held by a web', DOS_ALL_OUTCOME_BUILDS),
  // Combat_Spell_Target_Screen: the unit's Combat_Effects already carry the spell's effect bits.
  ...dosOutcomeSite('8620E', 'the unit already has this curse', DOS_ALL_OUTCOME_BUILDS),
  // Combat_Spell_Target_Screen: a Sorcery curse on a unit with Illusions Immunity.
  ...dosOutcomeSite('86295', 'the unit has Illusion Immunity, which refuses every Sorcery curse',
    ['131', '160']),
  // CoM 1 skips the test for Creature Binding (com1:0x8626D).
  ...dosOutcomeSite('86295', 'the unit has Illusion Immunity, which refuses this Sorcery curse',
    ['com1']),
  // Combat_Spell_Target_Screen: a Death curse on a unit with Death Immunity.
  ...dosOutcomeSite('862EA', 'the unit has Death Immunity, which refuses every Death curse',
    ['131', '160']),
  // CoM 1 skips the test for Weakness (com1:0x86272), and makes it for Life Drain and Syphon Life
  // (com1:0x8613C, 0x86150).
  ...dosOutcomeSite('862EA', 'the unit has Death Immunity, which refuses this Death spell',
    ['com1']),
  // Combat_Spell_Target_Screen: the unit's Combat_Effects already carry Haste.
  ...dosOutcomeSite('8640B', 'the unit is already hasted', DOS_ALL_OUTCOME_BUILDS),
  // Combat_Spell_Target_Screen: the unit's persistent, item or battle enchantments already carry
  // the spell's effect bits (0x86487).
  ...dosOutcomeSite('86487', 'the unit already has this enchantment', DOS_ALL_OUTCOME_BUILDS),
  // Overland_Target_Picker: the picked unit's owner is not the caster's player.
  ...dosOutcomeSite('50419', 'an overland spell can target only its caster\'s own units',
    DOS_ALL_OUTCOME_BUILDS),
  // OverlandCast_B29D4: the unit's enchantments already carry the spell's effect bits.
  ...dosOutcomeSite('B30B5', 'the unit already has this enchantment', DOS_ALL_OUTCOME_BUILDS),
  // OverlandCast_B29D4: the unit's enchantments carry Iron Skin (0xB311D). CoM 1 runs the test for
  // its record 7, Fairy Dust, whose class never reaches the screen.
  ...dosOutcomeSite('B311D', 'Stone Skin cannot be cast on a unit that has Iron Skin'),
  ...dosOutcomeSite('B311D', 'this spell cannot be cast on a unit that has Iron Skin', ['com1']),
  // OverlandCast_B29D4: the unit's enchantments carry Elemental Armor.
  ...dosOutcomeSite('B317A', 'Resist Elements cannot be cast on a unit that has Elemental Armor'),
  // OverlandCast_B29D4: in MoM 1.31 a game bug, reproduced: the test reads Wraith Form's bit
  // (0x20), and its message names Magic Immunity. CP 1.60 reads Magic Immunity's (160:0xB31D7).
  ...dosOutcomeSite('B31D7', 'Resist Magic cannot be cast on a unit that has Wraith Form (a game '
    + 'bug, reproduced here)', ['131']),
  ...dosOutcomeSite('B31D7', 'Resist Magic cannot be cast on a unit that has Magic Immunity',
    ['160', 'com1']),
  // OverlandCast_B29D4: the helper 0x986BD finds the unit type Fantastic or the unit Undead, and
  // in CP 1.60 also a unit with a Chaos Channels outcome (160:0x986D4).
  ...dosOutcomeSite('B323B', 'only normal units may have this spell cast on them, and this unit is '
    + 'Fantastic or Undead', ['131']),
  ...dosOutcomeSite('B323B', 'only normal units may have this spell cast on them, and this unit is '
    + 'Fantastic, Undead or Chaos Channeled', ['160']),
  // OverlandCast_B29D4, CoM 1: the class-15 test finds the unit's type at or above the
  // normal/fantastic cut 0x97 (com1:0xB323A).
  ...dosOutcomeSite('B323A', 'only normal units may have this spell cast on them, and this unit\'s '
    + 'type is not a normal unit type', ['com1']),
  // OverlandCast_B29D4's tests of the unit type's Attribs_2 Immolation and Cause Fear bits,
  // Attribs_1 Illusions Immunity and Magic Immunity bits, and Abilities Plane Shift,
  // Invisibility, Non Corporeal, Wind Walking and Regeneration bits (0xB32A4..0xB359E). CoM 1
  // refuses at the same sites (`Reference docs/DOS reconstructed/F404.target-screen.evidence.md`,
  // *CoM 1 (F449.5g diff pass)*).
  ...dosTypeAbilitySite('B32A4', 'Immolation', DOS_ALL_OUTCOME_BUILDS),
  ...dosTypeAbilitySite('B3303', 'Cause Fear', DOS_ALL_OUTCOME_BUILDS),
  ...dosTypeAbilitySite('B3362', 'Illusion Immunity', DOS_ALL_OUTCOME_BUILDS),
  ...dosTypeAbilitySite('B33C1', 'Magic Immunity', DOS_ALL_OUTCOME_BUILDS),
  ...dosTypeAbilitySite('B3421', 'Plane Shift', DOS_ALL_OUTCOME_BUILDS),
  ...dosTypeAbilitySite('B3480', 'Invisibility', DOS_ALL_OUTCOME_BUILDS),
  ...dosTypeAbilitySite('B34E0', 'Non-Corporeal', DOS_ALL_OUTCOME_BUILDS),
  ...dosTypeAbilitySite('B353F', 'Wind Walking', DOS_ALL_OUTCOME_BUILDS),
  ...dosTypeAbilitySite('B359E', 'Regeneration', DOS_ALL_OUTCOME_BUILDS),
  // OverlandCast_B29D4: the helper 0x986BD finds the unit type Fantastic, or in CP 1.60 a Chaos
  // Channels outcome, and the unit is not Undead.
  ...dosOutcomeSite('B35FE', 'only normal units and created undead may have Black Channels cast on '
    + 'them, and this unit is Fantastic', ['131']),
  ...dosOutcomeSite('B35FE', 'only normal units and created undead may have Black Channels cast on '
    + 'them, and this unit is Fantastic or Chaos Channeled', ['160']),
  // CoM 1's block names record 0x5D, Chaos Channels, whose class never reaches the screen.
  ...dosOutcomeSite('B35FE', 'only normal units and created undead may have this spell cast on '
    + 'them, and this unit is Fantastic or Chaos Channeled', ['com1']),
  // ChaosChannels_A4EEE: the unit type is Fantastic. CoM 1's screen is 1.31's (F404, *CoM 1*).
  ...dosOutcomeSite('A4F82', 'only normal units may be Chaos Channeled, and this unit is Fantastic',
    DOS_ALL_OUTCOME_BUILDS),
  // ChaosChannels_A4EEE: the unit's mutations carry a Chaos Channels outcome or Undead.
  ...dosOutcomeSite('A4F9A', 'the unit is Undead or already has a Chaos Channels outcome (each '
    + 'marked outcome is a cast of its own)', DOS_ALL_OUTCOME_BUILDS),
  // Apply_Chaos_Channels' reroll (`unitcalc.c`, 0xA4E25..0xA4E71) rejects the stated outcome for
  // the unit's type, so no draw can store it, and the outcome is refused (CLAUDE.md, *Rulings*:
  // a spell with random outcomes): Wings for a flying, or a sailing, unit type; Fire Breath for a unit type whose ranged
  // strength exceeds 3, or whose ranged type is neither none nor thrown.
  ...dosOutcomeSite('A4E25', 'Chaos Channels never gives wings to a unit that already flies',
    DOS_ALL_OUTCOME_BUILDS),
  ...dosOutcomeSite('A4E36', 'Chaos Channels never gives wings to a unit with Sailing'),
  ...dosOutcomeSite('A4E5E', 'Chaos Channels never gives Fire Breath to a unit whose ranged '
    + 'strength is above 3', ['131']),
  // CP 1.60's and CoM 1's bound is 0 (160:0xA4E4F, com1:=; F449.5c).
  ...dosOutcomeSite('A4E5E', 'Chaos Channels never gives Fire Breath to a unit that has a ranged '
    + 'strength', ['160', 'com1']),
  ...dosOutcomeSite('A4E71', 'Chaos Channels never gives Fire Breath to a unit with a ranged '
    + 'attack other than a thrown one', DOS_ALL_OUTCOME_BUILDS),
  // Spell_Resolve's class-14 island F250_MT_fragment_notation rejects every spell but Web on a
  // Magic Immune unit (0x8246B); of the class-14 records the port casts, that is Mind Storm, and any other
  // halts. A unit with Magic Immunity and Mind Storm both marked had Magic Immunity when Mind
  // Storm was attempted (CLAUDE.md, *Rulings*).
  ...dosOutcomeSite('8246B', (outcome, version) => {
    const spell = DOS_SPELL_DATA[version][outcome.spell];
    if (!spell || spell.name !== 'Mind Storm') {
      throw new Error('dosRequestExplanation: the class-14 island rejected spell '
        + `${outcome.spell}, which is not Mind Storm.`);
    }
    return 'Mind Storm fails against a unit with Magic Immunity';
  }, DOS_ALL_OUTCOME_BUILDS),
  // CoM 1's class-14 island rejects a Chaos or Death spell on a unit whose enchantments carry
  // Shadow Attack (com1:0x82496..0x824A6); no class-14 record the card offers is either.
  ...dosOutcomeSite('824A6', 'this Chaos or Death curse fails against a unit with Shadow Attack',
    ['com1']),
  // CoM 1's combat target screen, the heal refusal of Heroic Heart, Healing and Exaltation
  // (com1:0x86368..0x863A0; MESSAGE.LBX 0x4A).
  ...dosOutcomeSite('863A0', 'Exaltation cannot heal an undead unit, Zombies, Skeletons, or a '
    + 'unit surged or raised into a Fantastic unit of no realm', ['com1']),
  // The combat target screen, the own arm's probe bodies (F457.4.com1-returns.evidence.md; in
  // MoM 1.31 and CP 1.60 SUM.mom-combat-summons.evidence.md, *The probe bodies*): the unit's
  // battle record already carries the ability the enchantment grants. CP 1.60's Cloak of Fear
  // body is not ported past its refusal (Combat_Spell_Target_Screen, native/combat_casts.c).
  ...['864FE', '8658B', '865D1', '86618', '8665E', '866A5', '866EB', '86731']
    .flatMap(address => dosOutcomeSite(address, 'the unit already has the ability this spell '
      + 'gives', DOS_ALL_OUTCOME_BUILDS)),
  ...dosOutcomeSite('86544', 'the unit already has the ability this spell gives', ['131', 'com1']),
  // CoM 1's combat target screen, the no-unit arm a return's square goes to
  // (F457_4_target_screen_no_unit_arm, native/combat_casts.c).
  ...dosOutcomeSite('86783', 'the spell targets no square', ['com1']),
  ...['8678E', '86799'].flatMap(address => dosOutcomeSite(address, 'the square is not on the '
    + 'caster\'s half of the battlefield', ['com1'])),
  ...dosOutcomeSite('867DB', 'an invisible unit stands on the square', ['com1']),
  ...dosOutcomeSite('86896', 'the square is outside the battlefield or blocked by the city',
    ['com1']),
  // CoM 1's returns (F468_Raise_Dead, F468_Animate_Dead): no dead unit the routine admits.
  ...dosOutcomeSite('AB1B8', 'Raise Dead returns only a non-Fantastic unit of its caster\'s side '
    + 'that died of regular damage, and not one summoned during the combat', ['com1']),
  ...dosOutcomeSite('AB5E5', 'Animate Dead returns only a dead unit that is not undead, not a hero '
    + 'and not summoned during the combat, nor a Magic Immune unit of the other side', ['com1']),
  // CoM 1's Animated earlier, admitted where Animate Dead's candidate tests admit the unit
  // (`animated_earlier_refusal`, native/prepare.c; F468_Animate_Dead, com1:0xAB52B..0xAB53F).
  ...dosOutcomeSite('AB52B', 'Animate Dead does not return an undead unit', ['com1']),
  ...dosOutcomeSite('AB533', 'Animate Dead does not return a hero', ['com1']),
  ...dosOutcomeSite('AB53A', 'Animate Dead does not return a unit summoned during the combat',
    ['com1']),
  // Spell_Resolve's class-13/16 island A32_apply_class_16_effect (0x822AD), and its class-5 case
  // F471_Resolve_Class5 (0x82DA0).
  ...dosCurseRollSite('822AD', DOS_ALL_OUTCOME_BUILDS),
  ...dosCurseRollSite('82DA0', DOS_ALL_OUTCOME_BUILDS),
  // The Undead marker's refusals (DOS_NATIVE_RULING_REFUSALS; `undead_marker`, native/prepare.c;
  // CLAUDE.md, *Rulings*: a card that states an already-converted unit). The unit type is
  // Fantastic, and no path that gives a unit the Undead marker admits it
  // (F777.undead-paths.evidence.md); a combat-summon type is Battle_Unit_Is_Summoned_Creature's,
  // 131:0x9F0B2.
  ...[['UNDEAD_HERO', 'the unit is a Fantastic hero'],
    ['UNDEAD_DEATH_RACE', 'the unit is a Fantastic Death unit'],
    ['UNDEAD_COMBAT_SUMMON', 'the unit is a Fantastic unit of a combat-summoned type (an '
      + 'Elemental, Phantom Beast, Phantom Warriors or Demon), or in CoM 1 was summoned during '
      + 'the combat'],
  ].map(([name, plain]) => [`ruling:${name}`, `no game path makes this unit undead: ${plain}`]),
  // CoM 1's returns (`run_recast_after_return`, native/prepare.c; CLAUDE.md, *Rulings*): the
  // return cleared an enchantment only an overland cast gives.
  ['ruling:RETURN_CLEARED', 'the unit was killed and returned, which cleared this enchantment, '
    + 'and it can be cast only overland'],
  // A unit summoned during the combat (`run_summoned_request`, native/prepare.c; CLAUDE.md,
  // *Rulings*: a card that states an already-converted unit): CoM 1's Combat Summoned, and in
  // MoM 1.31 and CP 1.60 a roster card of a type that exists only as a combat summon.
  ['ruling:SUMMONED_OVERLAND_ONLY', 'the unit was summoned during the combat, and this spell can '
    + 'be cast only overland'],
]));

// The explanation, `{ message }`, of the request outcome `outcome` (dosNativeOutcomes) that was
// refused or left unstored: `No effect: <reason>.`, by the site that did so. An outcome naming no
// site, or a site with no entry, halts.
function dosRequestExplanation(outcome) {
  const site = outcome.refused || outcome.unstored;
  if (!site) {
    throw new Error(`dosRequestExplanation: request '${outcome.key}' names no site that refused `
      + 'it or left it unstored.');
  }
  const reason = DOS_REQUEST_REFUSALS[site];
  if (!reason) {
    throw new Error(`dosRequestExplanation: request '${outcome.key}' was refused or left `
      + `unstored at ${site}, which the table does not explain.`);
  }
  return noEffectExplanation(`No effect: ${typeof reason === 'function'
    ? reason(outcome, DOS_OUTCOME_SITE_VERSIONS[site.split(':')[0]]) : reason}.`);
}

// The condition a card's ability or enchantment control `def` is judged at in `version`:
// `without <label>`.
function dosCardOffCondition(def, version) {
  const label = controlLabel(def, version);
  if (!label) {
    throw new Error(`dosCardOffCondition: control '${controlDefUiKey(def)}' has no label.`);
  }
  return `without ${label}`;
}

// The labels of the card fields judged as marked controls (DOS_JUDGED_CARD_FIELDS, `dos_prepare.js`),
// as the card names them (`cardPanelHtml`, `ui_card.js`).
const DOS_JUDGED_CARD_FIELD_LABELS = Object.freeze({ level: 'Level', weapon: 'Weapon',
  armor: 'Armor' });

// The condition the card field `key` is judged at, its off value, in `version`:
// `with <label> at <off value>`, the value named as `version`'s control names it (the Level's
// Recruit, `cardLevelOptions`, `fields.js`).
function dosCardFieldOffCondition(key, version) {
  const label = DOS_JUDGED_CARD_FIELD_LABELS[key];
  if (!label) throw new Error(`dosCardFieldOffCondition: card field '${key}' has no label.`);
  const field = cardField(key);
  const off = fieldOffValue(field);
  const options = field.levelOptions ? field.levelOptions(version) : field.options;
  return `with ${label} at ${options.find(([value]) => value === off)[1]}`;
}

// The condition the global `key` is judged at, its off value, in `version`: `without <label>`
// for a checkbox, `with <label> at <off value>` otherwise.
function dosGlobalOffCondition(key, version) {
  const label = globalControlLabel(key, version);
  if (!label) throw new Error(`dosGlobalOffCondition: global '${key}' has no label.`);
  const field = globalField(key);
  const off = fieldOffValue(field);
  if (field.type === 'bool') return `without ${label}`;
  return `with ${label} at ${field.type === 'select'
    ? field.options.find(([value]) => value === off)[1] : off}`;
}

// The explanation, `{ message }`, of a marked control without which the attack's results are the
// same, `condition` (dosCardOffCondition, dosGlobalOffCondition): judged on the prepared cards
// (dosNoEffectMarks, `dos_prepare.js`) or on the attack (dosMatchupNoEffectJudgements,
// `dos_card.js`).
function dosSameResultsExplanation(condition) {
  return noEffectExplanation(`No effect on this attack: its results are the same ${condition}.`);
}
