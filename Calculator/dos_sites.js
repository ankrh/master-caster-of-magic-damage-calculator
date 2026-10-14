// --- The click's sites and their explanations ---
//
// The sites at which a request is refused or left unstored and their explanations follow the
// click's (DOS_REQUEST_REFUSALS).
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

// --- The no-effect marks' explanations ---
//
// Every no-effect mark (dosNoEffectMarks, `dos_prepare.js`; dosMatchupNoEffectJudgements,
// `dos_card.js`) is explained by noEffectExplanation: a message stating the reason in plain words
// and a detail of plain sentences on what the game does. Neither names an engine routine, address
// or record field; the sites they explain are cited in the comments here. The mark shows both on
// hover (`renderNoEffectMarks`, `ui.js`).

// The explanation `{ message, detail }` of a no-effect mark: `No effect: <reason>.`, or `No effect
// on this attack: <reason>.` for a mark judged on this attack alone, and the detail's sentences
// `sentences`. Text that reads as code (a hexadecimal address or a snake_case name) halts.
function noEffectExplanation(reason, sentences, { onThisAttack = false } = {}) {
  const message = `No effect${onThisAttack ? ' on this attack' : ''}: ${reason}.`;
  const detail = sentences.join(' ');
  for (const text of [message, detail]) {
    if (/0x[0-9A-Fa-f]|\b[A-Za-z0-9]+_[A-Za-z0-9_]+\b/.test(text)) {
      throw new Error(`noEffectExplanation: ${JSON.stringify(text)} reads as code.`);
    }
  }
  return { message, detail };
}

// --- The sites at which a request is refused or left unstored ---
//
// Every site at which a MoM 1.31 request's preparation can be refused or left unstored
// (`refused` or `unstored`, `131:0x<ADDRESS>`, dosNativeOutcomes, `dos_prepare.js`): the combat
// target screen's (`Combat_Spell_Target_Screen`, native/combat_casts.c), the combat resolver's
// (`Spell_Resolve` and its islands, native/combat_casts.c) and the overland cast's
// (`OverlandCast_B29D4`, its picker `Overland_Target_Picker` and `ChaosChannels_A4EEE`,
// native/overland.c, and `Apply_Chaos_Channels`, native/unitcalc.c); and the Undead marker's
// Ruling's refusals (`ruling:<name>`, DOS_NATIVE_RULING_REFUSALS; `undead_marker`,
// native/prepare.c). Each entry is the reason in plain words, a string or a function of the
// outcome, and the detail's sentences. The game's own refusal messages are those of
// F404.target-screen.evidence.md, *Tests per record*. `tools/unit_checks/resolution_steps.js`
// holds the table to the sites the native code can name.

// One site, as the table's entry: its key, `131:0x<address>`, the reason, and the sentences.
function dosOutcomeSite(address, reason, sentences) {
  return [`131:0x${address}`, Object.freeze({ reason, sentences })];
}
const DOS_COMBAT_REFUSED = 'In combat, the game does not let this spell target this unit.';
const DOS_OVERLAND_REFUSED = 'The game does not let this spell be cast on this unit.';
// The game's own message, quoted.
const dosGameSays = text => `The game says: "${text}"`;
// An overland screen test of the unit type's ability (OverlandCast_B29D4): the ability in plain
// words.
const dosTypeAbilitySite = (address, ability) => dosOutcomeSite(address,
  `the unit already has ${ability} of its own`,
  [DOS_OVERLAND_REFUSED, dosGameSays('That unit already has that special ability.')]);
// Apply_Chaos_Channels' reroll rejects the stated outcome for the unit's type, so no draw can
// store it, and the outcome is refused (CLAUDE.md, *Rulings*: a spell with random outcomes).
const dosChaosRerollSite = (address, reason) => dosOutcomeSite(address, reason,
  ['Chaos Channels picks its outcome at random, and picks again whenever this outcome comes up '
    + 'for this unit, so the unit never gets it.']);
// The resolver's resistance check against a curse (Combat_Resistance_Check, 131:0x98FCB): no face
// of the curse Ruling's d10 exceeds the unit's resistance plus the spell's modifier, so the check
// returns no margin and the island stores nothing (curse_roll, native/combat_casts.c).
const dosCurseRollSite = address => dosOutcomeSite(address,
  'no roll of the die can let this curse land: the unit\'s resistance to it, with the spell\'s '
    + 'modifier, is 10 or more',
  ['A curse lands only when a ten-sided die rolls above the unit\'s resistance to it.',
    'A curse that no roll can land is taken to have failed.']);

const DOS_REQUEST_REFUSALS = Object.freeze(Object.fromEntries([
  // Combat_Spell_Target_Screen: no target-type test admits the unit (131:0x85F0F..0x8635A); a
  // class-16 curse admits an enemy unit only when its race is below the first magical realm race
  // (0x0F). Of the classes the port casts through the screen, only class 16's type
  // (TARGET_TYPE_ENEMY_NORMAL) can fail on the enemy unit a curse targets; any other class halts.
  dosOutcomeSite('8692E', outcome => {
    const spell = DOS_SPELL_DATA_131[outcome.spell];
    if (!spell || spell.type !== SPELL_CLASS_MUNDANE_CURSE) {
      throw new Error('dosRequestExplanation: the target screen\'s type tests refused spell '
        + `${outcome.spell}, which is not a class-16 curse.`);
    }
    return `${spell.name} targets only units whose race is not a magical realm race, and this `
      + 'unit\'s race is one';
  }, [DOS_COMBAT_REFUSED]),
  // Combat_Spell_Target_Screen, Web's body: the unit is Non-Corporeal.
  dosOutcomeSite('860AF', 'Web cannot target a Non-Corporeal unit', [DOS_COMBAT_REFUSED]),
  // Combat_Spell_Target_Screen, Web's body: the unit's Web_HP is positive.
  dosOutcomeSite('86181', 'the unit is already held by a web', [DOS_COMBAT_REFUSED]),
  // Combat_Spell_Target_Screen: the unit's Combat_Effects already carry the spell's effect bits.
  dosOutcomeSite('8620E', 'the unit already has this curse', [DOS_COMBAT_REFUSED]),
  // Combat_Spell_Target_Screen: a Sorcery curse on a unit with Illusions Immunity.
  dosOutcomeSite('86295', 'the unit has Illusion Immunity, which refuses every Sorcery curse',
    [DOS_COMBAT_REFUSED]),
  // Combat_Spell_Target_Screen: a Death curse on a unit with Death Immunity.
  dosOutcomeSite('862EA', 'the unit has Death Immunity, which refuses every Death curse',
    [DOS_COMBAT_REFUSED]),
  // Combat_Spell_Target_Screen: the unit's Combat_Effects already carry Haste.
  dosOutcomeSite('8640B', 'the unit is already hasted', [DOS_COMBAT_REFUSED]),
  // Combat_Spell_Target_Screen: the unit's persistent, item or battle enchantments already carry
  // the spell's effect bits.
  dosOutcomeSite('86487', 'the unit already has this enchantment', [DOS_COMBAT_REFUSED]),
  // Overland_Target_Picker: the picked unit's owner is not the caster's player.
  dosOutcomeSite('50419', 'an overland spell can target only its caster\'s own units',
    [DOS_OVERLAND_REFUSED]),
  // OverlandCast_B29D4: the unit's enchantments already carry the spell's effect bits.
  dosOutcomeSite('B30B5', 'the unit already has this enchantment',
    [DOS_OVERLAND_REFUSED, dosGameSays('That unit already has <name> cast on it')]),
  // OverlandCast_B29D4: the unit's enchantments carry Iron Skin.
  dosOutcomeSite('B311D', 'Stone Skin cannot be cast on a unit that has Iron Skin',
    [DOS_OVERLAND_REFUSED, dosGameSays('Stone Skin is not cumulative with Iron Skin')]),
  // OverlandCast_B29D4: the unit's enchantments carry Elemental Armor.
  dosOutcomeSite('B317A', 'Resist Elements cannot be cast on a unit that has Elemental Armor',
    [DOS_OVERLAND_REFUSED, dosGameSays('Resist Elements is not cumulative with Elemental Armor')]),
  // OverlandCast_B29D4: a game bug, reproduced: the test reads Wraith Form's bit (0x20), and its
  // message names Magic Immunity.
  dosOutcomeSite('B31D7', 'Resist Magic cannot be cast on a unit that has Wraith Form',
    [DOS_OVERLAND_REFUSED, dosGameSays('Resist Magic is not cumulative with Magic Immunity'),
      'The message names Magic Immunity, but the game checks for Wraith Form: a game bug, '
        + 'reproduced here.']),
  // OverlandCast_B29D4: the helper 131:0x986BD finds the unit type Fantastic or the unit Undead.
  dosOutcomeSite('B323B', 'only normal units may have this spell cast on them, and this unit is '
    + 'Fantastic or Undead',
  [DOS_OVERLAND_REFUSED, dosGameSays('Only normal units may have <name> cast on them')]),
  // OverlandCast_B29D4's tests of the unit type's Attribs_2 Immolation and Cause Fear bits,
  // Attribs_1 Illusions Immunity and Magic Immunity bits, and Abilities Plane Shift,
  // Invisibility, Non Corporeal, Wind Walking and Regeneration bits.
  dosTypeAbilitySite('B32A4', 'Immolation'),
  dosTypeAbilitySite('B3303', 'Cause Fear'),
  dosTypeAbilitySite('B3362', 'Illusion Immunity'),
  dosTypeAbilitySite('B33C1', 'Magic Immunity'),
  dosTypeAbilitySite('B3421', 'Plane Shift'),
  dosTypeAbilitySite('B3480', 'Invisibility'),
  dosTypeAbilitySite('B34E0', 'Non-Corporeal'),
  dosTypeAbilitySite('B353F', 'Wind Walking'),
  dosTypeAbilitySite('B359E', 'Regeneration'),
  // OverlandCast_B29D4: the helper 131:0x986BD finds the unit type Fantastic and the unit is not
  // Undead.
  dosOutcomeSite('B35FE', 'only normal units and created undead may have Black Channels cast on '
    + 'them, and this unit is Fantastic',
  [DOS_OVERLAND_REFUSED,
    dosGameSays('Only normal units and created undead may have <name> cast on them')]),
  // ChaosChannels_A4EEE: the unit type is Fantastic.
  dosOutcomeSite('A4F82', 'only normal units may be Chaos Channeled, and this unit is Fantastic',
    [DOS_OVERLAND_REFUSED, dosGameSays('Only normal units may be Chaos Channeled.')]),
  // ChaosChannels_A4EEE: the unit's mutations carry a Chaos Channels outcome or Undead.
  dosOutcomeSite('A4F9A', 'the unit is Undead or already has a Chaos Channels outcome',
    [DOS_OVERLAND_REFUSED, dosGameSays('Only normal units may be Chaos Channeled.'),
      'Each marked outcome counts as a cast of its own.']),
  // Apply_Chaos_Channels: the Wings outcome is rejected for a flying, or a sailing, unit type;
  // the Fire Breath outcome for a unit type whose ranged strength exceeds 3, or whose ranged type
  // is neither none nor thrown.
  dosChaosRerollSite('A4E25', 'Chaos Channels never gives wings to a unit that already flies'),
  dosChaosRerollSite('A4E36', 'Chaos Channels never gives wings to a unit with Sailing'),
  dosChaosRerollSite('A4E5E', 'Chaos Channels never gives Fire Breath to a unit whose ranged '
    + 'strength is above 3'),
  dosChaosRerollSite('A4E71', 'Chaos Channels never gives Fire Breath to a unit with a ranged '
    + 'attack other than a thrown one'),
  // Spell_Resolve's class-14 island F250_MT_fragment_notation rejects every spell but Web on a
  // Magic Immune unit; of the class-14 records the port casts, that is Mind Storm, and any other
  // halts. A unit with Magic Immunity and Mind Storm both marked had Magic Immunity when Mind
  // Storm was attempted (CLAUDE.md, *Rulings*).
  dosOutcomeSite('8246B', outcome => {
    const spell = DOS_SPELL_DATA_131[outcome.spell];
    if (!spell || spell.name !== 'Mind Storm') {
      throw new Error('dosRequestExplanation: the class-14 island rejected spell '
        + `${outcome.spell}, which is not Mind Storm.`);
    }
    return 'Mind Storm fails against a unit with Magic Immunity';
  }, ['The spell is cast, but it does not take hold.',
    'With both marked, the unit is taken to have had Magic Immunity when Mind Storm was cast.']),
  // Spell_Resolve's class-13/16 island A32_apply_class_16_effect, and its class-5 case
  // F471_Resolve_Class5.
  dosCurseRollSite('822AD'),
  dosCurseRollSite('82DA0'),
  // The Undead marker's refusals (DOS_NATIVE_RULING_REFUSALS; `undead_marker`, native/prepare.c;
  // CLAUDE.md, *Rulings*: a card that states an already-converted unit). The unit type is
  // Fantastic, and no path that gives a unit the Undead marker admits it
  // (F777.undead-paths.evidence.md); a combat-summon type is Battle_Unit_Is_Summoned_Creature's,
  // 131:0x9F0B2.
  ...[['UNDEAD_HERO', 'the unit is a Fantastic hero'],
    ['UNDEAD_DEATH_RACE', 'the unit is a Fantastic Death unit'],
    ['UNDEAD_COMBAT_SUMMON', 'the unit is a Fantastic unit of a combat-summoned type (an '
      + 'Elemental, Phantom Beast, Phantom Warriors or Demon)'],
  ].map(([name, plain]) => [`ruling:${name}`, Object.freeze({
    reason: `no game path makes this unit undead: ${plain}`,
    sentences: ['A unit marked Undead is taken to have been made undead in the game, and nothing '
      + 'in the game makes this unit undead.'] })]),
]));

// The explanation, `{ message, detail }`, of the request outcome `outcome` (dosNativeOutcomes)
// that was refused or left unstored, by the site that did so, and the stage of its last attempt
// where conversions were admitted. An outcome naming no site, or a site with no entry, halts.
function dosRequestExplanation(outcome) {
  const site = outcome.refused || outcome.unstored;
  if (!site) {
    throw new Error(`dosRequestExplanation: request '${outcome.key}' names no site that refused `
      + 'it or left it unstored.');
  }
  const entry = DOS_REQUEST_REFUSALS[site];
  if (!entry) {
    throw new Error(`dosRequestExplanation: request '${outcome.key}' was refused or left `
      + `unstored at ${site}, which the table does not explain.`);
  }
  const reason = typeof entry.reason === 'function' ? entry.reason(outcome) : entry.reason;
  // The game's messages name the spell where they read `<name>`.
  const sentences = entry.sentences.map(sentence => {
    if (!sentence.includes('<name>')) return sentence;
    const spell = DOS_SPELL_DATA_131[outcome.spell];
    if (!spell) {
      throw new Error(`dosRequestExplanation: request '${outcome.key}' names no spell for its `
        + 'message.');
    }
    return sentence.replaceAll('<name>', spell.name);
  });
  return noEffectExplanation(reason, outcome.stage
    ? [...sentences, `This was its last attempt, made ${outcome.stage}.`] : sentences);
}

// The explanation, `{ message, detail }`, of the control labelled `label` that the traced prepared
// units `units` (dosPrepareUnit; one card's, or both cards' for a global) read the same without
// (dosNoEffectMarks, `dos_prepare.js`): as changing nothing where its own cause states no write
// that changes a value, and otherwise as applied with nothing the attack uses changed.
function dosNoEffectExplanation(units, control, label) {
  if (!label) throw new Error(`dosNoEffectExplanation: control '${control}' has no label.`);
  const writes = units.some(unit => {
    if (!unit.traced) {
      throw new Error(`dosNoEffectExplanation: card ${unit.side}'s preparation is not traced, `
        + `so its writes for '${control}' are not logged.`);
    }
    return unit.log.some(entry => entry.cause === control && entry.before !== entry.after);
  });
  const both = units.length > 1;
  const elsewhere = `On ${both ? 'other units' : 'another unit'}, it may have an effect.`;
  if (!writes) {
    return noEffectExplanation(`${label} changes nothing on ${both ? 'either unit' : 'the unit'}`,
      [`The game applies nothing for it to ${both ? 'these units' : 'this unit'}.`, elsewhere]);
  }
  return noEffectExplanation(`${label} is applied, but changes nothing this attack uses`,
    [`With or without it, ${both ? 'both units have' : 'the unit has'} the same stats and `
      + 'abilities as far as this attack is concerned.', elsewhere]);
}

// The explanation, `{ message, detail }`, of a marked control labelled `label` the card, computed
// again `condition` (`without <label>`, or `with <label> at <off value>`), shows the same attack
// for (dosMatchupNoEffectJudgements, `dos_card.js`). The control may change another attack.
function dosMatchupNoEffectExplanation(condition, label) {
  return noEffectExplanation(`its results are the same ${condition}`,
    ['Every number this attack shows, including each chance and each hover breakdown, comes out '
      + 'exactly the same.',
      `Against another unit or with other settings, ${label} may have an effect.`],
    { onThisAttack: true });
}
