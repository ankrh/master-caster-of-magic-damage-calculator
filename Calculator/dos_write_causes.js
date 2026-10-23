// --- The causes of the engine port's record writes ---
//
// Every write the native recorder makes (native/recorder.c) states its cause: the reason, read off
// the branch the write stands in, that the write was made; so does every term a routine states for
// a total it computes without storing the parts (TRACE_TERM), such as a unit's hit points. This is
// the one list of those causes.
// tools/build_native.js declares each to C as CAUSE_<KEY> (the key in upper snake case), numbered
// from 1 in the list's order (DOS_NATIVE_WRITE_CAUSES, `dos_abi.js`); a write stating no cause of
// the list halts (record_put). The write log names each write's cause by its key
// (dosNativeTrace, `dos_module.js`).
//
// A cause that is a MoM 1.31 page control is named by that control's key and carries no label of
// its own: its display name is the control's label (`control_tables.js`), or, in a version that
// states the same fact by another control (`CONTROL_CAUSE_ALIASES`), that control's. Any other cause but an
// inactive one has its display name here, and may have a second one for the write log (`logLabel`), which names the
// engine state the display name leaves out. Each cause has a kind:
//   change     the write moves the field for this cause;
//   reset      the write sets the field to its unit-type value, its initial value, or a value
//              combat setup assigns, whatever it held before;
//   recompute  the write stores a total recomputed from several causes at once (a unit's hit
//              points, its level, its movement points);
//   stated     the translation states the value from a card or globals control, a convention or a
//              ruling (PUT_STATED); the write's source names which;
//   inactive   the write stands in a branch whose condition nothing in MoM 1.31 is found to set, so
//              the cause has no display name; the recorder halts on it with its `halt` message
//              (record_put, trace_term, native/recorder.c).
// A change that holds the field to a bound, whatever moved it there, or that replaces the value
// outright, is marked `bound`: the hover chain names the value it is held to rather than an amount
// (formatChainByCause, `ui_card.js`).
'use strict';

const DOS_WRITE_CAUSES = (() => {
  const control = key => ({ key, kind: 'change', control: true });
  const named = (key, kind, label, extra = {}) => ({ key, kind, label, ...extra });
  const inactive = (key, halt) => ({ key, kind: 'inactive', halt });
  const list = [
    // Resets.
    named('unitType', 'reset', 'Unit-type value'),
    named('initial', 'reset', 'Initial value'),
    named('persistentUnit', 'reset', 'Persistent unit record'),
    named('combatSetup', 'reset', 'Combat setup'),
    // Recomputed totals.
    named('hitPoints', 'recompute', 'Hit points per figure'),
    named('unitLevel', 'recompute', 'Experience level'),
    named('movement', 'recompute', 'Movement points'),
    // Translation-stated values.
    named('card', 'stated', 'Card'),
    named('globals', 'stated', 'Globals'),
    named('convention', 'stated', 'Convention'),
    named('ruling', 'stated', 'Ruling'),
    // Changes no page control states.
    named('levelBonus', 'change', 'Experience level bonus'),
    named('experienceCap', 'change', 'Experience cap', { bound: true }),
    named('levelCap', 'change', 'Level cap', { bound: true }),
    named('weaponQuality', 'change', 'Weapon material'),
    named('fantasticWeapon', 'change', 'Magic weapon of a Fantastic or generic unit'),
    named('heroWeapon', 'change', 'Magic weapon of a hero'),
    named('heroAgility', 'change', 'Hero ability: Agility'),
    named('heroSuperAgility', 'change', 'Hero ability: Super Agility'),
    named('heroBlademaster', 'change', 'Hero ability: Blademaster'),
    named('heroSuperBlademaster', 'change', 'Hero ability: Super Blademaster'),
    named('heroMight', 'change', 'Hero ability: Might'),
    named('heroSuperMight', 'change', 'Hero ability: Super Might'),
    named('heroArcanePower', 'change', 'Hero ability: Arcane Power'),
    named('heroSuperArcanePower', 'change', 'Hero ability: Super Arcane Power'),
    named('heroCastingSkill', 'change', 'Hero ability: Caster'),
    named('heroLucky', 'change', 'Hero ability: Lucky'),
    named('heroNoble', 'change', 'Hero ability: Noble'),
    named('heroPrayermaster', 'change', 'Hero ability: Prayermaster'),
    named('heroSuperPrayermaster', 'change', 'Hero ability: Super Prayermaster'),
    named('heroLeadership', 'change', 'Hero ability: Leadership'),
    named('heroSuperLeadership', 'change', 'Hero ability: Super Leadership'),
    named('heroConstitution', 'change', 'Hero ability: Constitution'),
    named('heroSuperConstitution', 'change', 'Hero ability: Super Constitution'),
    named('famous', 'change', 'Famous retort'),
    named('deathRace', 'change', 'Death creature'),
    control('massInvisibility'),
    control('eternalNightHeld'),
    named('leadershipSide', 'change', "Side's Leadership"),
    named('holyBonusSide', 'change', "Side's Holy Bonus"),
    named('resistanceToAllSide', 'change', "Side's Resistance to All"),
    named('cityStructure', 'change', 'Defending a city'),
    named('cityEnchantments', 'change', "The city's enchantments"),
    named('targetScreen', 'change', 'Spell target screen'),
    named('regeneration', 'change', 'Regeneration'),
    named('damageTaken', 'change', 'Damage Taken'),
    // The conversions that make a roster Zombies or Werewolves card's unit from High Men Spearmen
    // (CLAUDE.md, *Rulings*; `in_place_conversion`, native/prepare.c).
    named('zombieMastery', 'change', 'Zombie Mastery'),
    named('lycanthropy', 'change', 'Lycanthropy'),
    named('extraHits', 'change', 'Extra hits'),
    named('floorAtZero', 'change', 'Floor at zero', { bound: true }),
    // The terms of a rider's effective defense and resistance (Battle_Unit_Defense_Special,
    // Combat_Effective_Resistance, and the save modifier BU_ProcessAttack passes).
    named('illusionDefense', 'change', 'Illusion', { bound: true }),
    named('missileImmunityDefense', 'change', 'Missile Immunity', { bound: true }),
    named('fireImmunityDefense', 'change', 'Fire Immunity', { bound: true }),
    named('magicImmunityDefense', 'change', 'Magic Immunity', { bound: true }),
    named('righteousnessDefense', 'change', 'Righteousness', { bound: true }),
    named('weaponImmunityFloor', 'change', 'Weapon Immunity', { bound: true }),
    named('cityWallsNoIntactSegment', 'change', 'City walls, no intact wall on the square'),
    named('heroCharmed', 'change', 'Hero ability: Charmed'),
    named('specialValue', 'change', 'Special value'),
    named('itemPowerStoning', 'change', 'Item power: Stoning',
      { logLabel: 'Item power: Stoning (attack channel bit 0x80)' }),
    named('itemPowerDeath', 'change', 'Item power: Death',
      { logLabel: 'Item power: Death (attack channel bit 0x200)' }),
    // Inactive causes.
    inactive('combatEffect0400', 'the cause is inactive: Combat_Effects bit 0x0400 is set, and '
      + 'nothing examined in MoM 1.31 sets it (F736, Reference docs/DOS reconstructed/'
      + 'F736.mind-twist.evidence.md)'),
    // Page controls, and between them a roster row's Caster bit, which no MoM 1.31 control states
    // (`MOM131_CONTROLS`); it keeps its place, which numbers the causes after it.
    control('lucky'),
    named('caster', 'change', 'Caster'),
    ...['undead', 'nonCorporeal', 'poison', 'holyBonus', 'resistanceToAll',
      'holyArms', 'chaosSurgeHeld', 'nodeAura', 'cityWalls', 'wallOfFire', 'wallOfDarkness',
      'heavenlyLight', 'cloudOfShadow', 'enchantment_holyBonus', 'enchantment_resistanceToAll',
      'enchantment_magicImmunity', 'guardianWind', 'flameBlade', 'eldritchWeapon',
      'enchantment_immolation', 'holyWeapon', 'trueSight', 'resistMagic', 'resistElements',
      'elementalArmor', 'haste', 'bless', 'holyArmor', 'invulnerability', 'ironSkin', 'lionheart',
      'heroism', 'enchantment_invisibility', 'enchantment_flying', 'enchantment_waterWalking',
      'windWalking', 'wraithForm', 'enchantment_fear', 'stoneSkin', 'giantStrength',
      'righteousness', 'ccDefense', 'ccFireBreath', 'ccFlight', 'blackChannels', 'berserk', 'prayer', 'highPrayer', 'metalFires',
      'blur', 'trueLight', 'darkness', 'webbed', 'blackPrayer', 'mindStorm', 'warpResist',
      'weakness', 'blackSleep', 'shatter', 'vertigo', 'warpAttack', 'warpDefense', 'warpReality',
      'charmOfLife', 'crusade', 'warlordRetort', 'largeShield', 'armorPiercing', 'magicImmunity',
      'dispelEvil'].map(control),
    // CP 1.60's own writes: the bonus hit points `BU_HitPoints` returns beside the hits, which
    // `BU_Construct` stores (160:0x8F2F7), and the to-hit both attack kinds share, which
    // `BU_Apply_Specials` moves into `tohit` (160:0x8F23A..0x8F266).
    named('goldHits', 'recompute', 'Bonus hit points'),
    named('tohitNormalisation', 'change', 'To hit shared by melee and ranged attacks'),
    // CoM 1's own writes in its constructor family (`unitcalc.c`, R6.1a and R6.1b): the type
    // tests of Zombies, Golem and Catapult, which are no control, and the effects of the CoM 1
    // spells and globals, named as CoM 1's control table names them (`COM1_CONTROLS`), which are
    // also the causes of those spells' requests (Spell Lock's, the overland writer's store).
    named('zombiesToBlock', 'change', 'Zombies'),
    named('golemResistElements', 'change', 'Golem'),
    named('catapultWeapon', 'change', 'Catapult'),
    named('endurance', 'change', 'Endurance'),
    named('bloodLust', 'change', 'Blood Lust'),
    // Animate Dead's request, which makes the return's writes, and the `UE_ANIMATED` block of the
    // constructor, which the enchantment it stores selects.
    named('animated', 'change', 'Animate Dead'),
    named('animatedEnchantment', 'change', 'Animated'),
    named('animatedEarlier', 'change', 'Animated earlier'),
    named('mysticSurge', 'change', 'Mystic Surge'),
    named('landLinking', 'change', 'Land Linking'),
    named('focusMagic', 'change', 'Focus Magic'),
    named('spellLock', 'change', 'Spell Lock'),
    named('orihalcon', 'change', 'Orihalcon'),
    named('survivalInstinct', 'change', 'Survival Instinct'),
    // CoM 1's own writes in its recompute, Calc_Battlefield_Bonuses and combat start (`unitcalc.c`,
    // R6.1c, R6.1d; `combat.c`, R6.5d, F399, F424, F426).
    named('badMoon', 'change', 'Bad Moon'),
    named('natureConjunction', 'change', 'Green Conjunction'),
    named('blazingMarch', 'change', 'Blazing March'),
    named('terror', 'change', 'Terror'),
    named('guardianRetort', 'change', 'Guardian retort'),
    named('guidingBeaconAura', 'change', 'Guiding Beacon aura'),
    named('divineBarrierAura', 'change', 'Divine Barrier aura'),
    named('soulLinkerAura', 'change', 'Soul Linker aura'),
    named('supplyCommanderAura', 'change', 'Supply Commander aura'),
    named('supremeLight', 'change', 'Supreme Light'),
    named('spellWard', 'change', 'Spell Ward'),
    named('tacticianRetort', 'change', 'Tactician retort'),
    // `COM1_TOHIT_FLOOR` holds `tohit` at -2 steps, a 10% chance per die (com1:0x90B00).
    named('tohitFloor', 'change', 'Floor at 10% To hit', { bound: true }),
    named('flyingFortress', 'change', 'Flying Fortress'),
    named('uranusBlessing', 'change', "Uranus' Blessing"),
    named('guardianNode', 'change', 'Guardian Spirit node'),
    named('herbMastery', 'change', 'Herb Mastery'),
    named('exaltation', 'change', 'Exaltation'),
    named('raiseDead', 'change', 'Raise Dead'),
    // CoM 1's combat-summon loader (`combat.c`, R9-G1a-R1) and the record its summon creates.
    named('combatSummoned', 'change', 'Combat Summoned'),
    // CoM 1's own terms of a rider's effective defense and save modifier (`combat.c`, R6.2c,
    // R6.2e, R6.5b): Weapon Immunity's +8, the 2 more off Life Steal's save where the attack
    // channel has bit 0x40, whose meaning is not established, and the modifiers Poison and Cause
    // Fear pass.
    named('weaponImmunityDefense', 'change', 'Weapon Immunity'),
    named('lifeStealChannel', 'change', 'Attack channel bit 0x40'),
    named('poisonSave', 'change', 'Poison'),
    named('causeFearSave', 'change', 'Cause Fear'),
  ];
  const kinds = ['change', 'reset', 'recompute', 'stated', 'inactive'];
  const controls = new Map(MOM131_CONTROLS.map(row => [row.key, row]));
  const seen = new Set();
  for (const cause of list) {
    const where = `DOS_WRITE_CAUSES: '${cause.key}'`;
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(cause.key)) throw new Error(`${where} is no key.`);
    const name = dosWriteCauseName(cause.key);
    if (seen.has(name)) throw new Error(`${where} is listed twice, as CAUSE_${name}.`);
    seen.add(name);
    if (!kinds.includes(cause.kind)) throw new Error(`${where} has kind ${cause.kind}.`);
    if (!!cause.control !== controls.has(cause.key)) {
      throw new Error(cause.control ? `${where} names no MoM 1.31 control.`
        : `${where} is a MoM 1.31 control; it is named by its key, with no label of its own.`);
    }
    if (cause.kind === 'inactive') {
      if (cause.control || cause.label !== undefined || cause.logLabel !== undefined) {
        throw new Error(`${where} is inactive, and an inactive cause has no name.`);
      }
      if (typeof cause.halt !== 'string' || !/^[ -~]+$/.test(cause.halt)) {
        throw new Error(`${where} is inactive with no printable halt message.`);
      }
      continue;
    }
    if (cause.halt !== undefined) throw new Error(`${where} carries a halt and is not inactive.`);
    if (!cause.control && (typeof cause.label !== 'string' || !cause.label)) {
      throw new Error(`${where} has no display name.`);
    }
    if (cause.logLabel !== undefined && (cause.control || typeof cause.logLabel !== 'string'
        || !cause.logLabel)) {
      throw new Error(`${where} has a write-log name it cannot carry.`);
    }
  }
  return Object.freeze(list.map(cause => Object.freeze(cause)));
})();

// The C name of the cause `key`, without its CAUSE_ prefix: the key in upper snake case.
function dosWriteCauseName(key) {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
}

// The cause of each code the module writes, the list's order from 1, and the code of each key.
const DOS_WRITE_CAUSE_BY_CODE = Object.freeze([null, ...DOS_WRITE_CAUSES]);
const DOS_WRITE_CAUSE_CODE = Object.freeze(Object.fromEntries(
  DOS_WRITE_CAUSES.map((cause, k) => [cause.key, k + 1])));

// The cause the module wrote as `code`; a code outside the list halts.
function dosWriteCauseOfCode(code) {
  const cause = DOS_WRITE_CAUSE_BY_CODE[code];
  if (!cause) throw new Error(`Native trace: write cause ${code} is not declared.`);
  return cause;
}

// The code of the cause `key`; a key outside the list halts.
function dosWriteCauseCode(key) {
  if (!Object.hasOwn(DOS_WRITE_CAUSE_CODE, key)) {
    throw new Error(`dosWriteCauseCode: '${key}' is no write cause.`);
  }
  return DOS_WRITE_CAUSE_CODE[key];
}

// The display name of the cause `key` in `version`: a control's label in that version's table,
// or the list's own; in the write log (`log`), the list's write-log name where it has one. An
// inactive cause, which no write that completes states, halts.
// The control causes a version names by another of its controls, by version: CoM 1 states who
// holds Eternal Night by the card's Eternal Night control and the globals' count, and Chaos Surge
// by its holder count (`COM1_CONTROLS`), where MoM 1.31 has one global for each.
const CONTROL_CAUSE_ALIASES = Object.freeze({
  'com_6.08': Object.freeze({ eternalNightHeld: 'eternalNight', chaosSurgeHeld: 'chaosSurge',
    dispelEvil: 'exorcise' }),
});
function dosWriteCauseLabel(key, version, { log = false } = {}) {
  const cause = DOS_WRITE_CAUSES[dosWriteCauseCode(key) - 1];
  if (cause.kind === 'inactive') throw new Error(`dosWriteCauseLabel: '${key}' is inactive.`);
  if (!cause.control) return log && cause.logLabel ? cause.logLabel : cause.label;
  const rowKey = (CONTROL_CAUSE_ALIASES[version] || {})[key] || key;
  const row = CONTROL_TABLES[version] && CONTROL_TABLES[version].find(entry => entry.key === rowKey);
  if (!row) throw new Error(`dosWriteCauseLabel: ${version} has no control '${key}'.`);
  return row.label;
}
