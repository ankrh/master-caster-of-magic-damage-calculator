// --- Control tables ---
//
// One table per version: every control the version offers, one row each, with its key, its label,
// its description (the control's tooltip) and its kind, which says what the translation makes of
// a marked control.
//   - membership is the gating. A card ability or enchantment control is offered exactly when the
//     table has a panel row for its `uiKey`, a DOS special block flag when it has a special-flag
//     row, and a globals-frame control when it has a global row (`abilityVersionGated`,
//     `globalEnchantmentAllowedForVersion`, `ability_gating.js`). The globals some table has no
//     row for are the ones the page hides and the gating clears (`GLOBAL_ENCHANTMENT_CONTROL_IDS`,
//     `card_state.js`), and a DOS port holds a global its table has no row for to that cleared
//     value (`dosCreatePreparationContext`, `dos_translate.js`);
//   - a row's label is the control's label in that version, which the page renders on a version
//     switch (`refreshControlLabels`, `ui_abilities.js`);
//   - in a DOS table, the rows' order is the request order within a stage, and the order of the
//     conversions, the rows that state `conversion` (`controlConversionRows`; `DOS_REQUEST_ORDER`,
//     `dos_translate.js`); CoM2's are its request list's (`COM2_REQUESTS`);
//   - the support table's control sections are views of the rows (`dosControlSections`,
//     `dos_translate.js`).
//   - a panel row's control type is its kind's (`CONTROL_KIND_TYPES`), which is what the
//     translation reads of the control; a row of a kind that fixes none takes its def's
//     (`abilities.js`, `enchantments.js`). The globals frame's controls take their field's type.
//
// Row kinds and their fields:
//   innate         `bit`: the `unit_types` row field and bit the control states, and `mask`, where
//                  stated, the bits of that field any one of which marks a roster card's control
//                  (by default the bit);
//   unitsIni       a CoM2 ability: its unit type's `UNITS.INI` key, which a roster card's template
//                  row states and a custom card's section (`CASTER_CUSTOM_ABILITY_KEYS`,
//                  `caster_translate.js`);
//   mutation       `bits`: the `_UNITS[].mutations` bits the conversion stores;
//                  `animated`, where true: the conversion is CoM 1's Animated earlier, whose stage
//                  also sets `_UNITS[].enchantments` to Animate Dead's bit alone
//                  (`animated_earlier`, `native/prepare.c`);
//   specialFlag    `bit`, `positiveOnly`: a DOS special block flag;
//   wizardGlobal   `index`: the owning wizard's `Globals[]` entry (DOS), or its
//                  `GlobalEnchantments[index]` (CoM2);
//   retort         `byte`: the owning wizard's `players[]` byte (DOS), or `index`: its
//                  `Retorts[index]` (CoM2);
//   wizardData     `index`, `value`: the owning wizard's `Custom[index]` is `value` (Warlord);
//   research       `index`: the owning wizard has researched spell `index` (Warlord);
//   homeRace       the owning wizard's home race, `StartingRace` (Warlord);
//   square         the kind of the unit's square on the tactical map (Warlord);
//   summonSquare   the kind of the square a card's Earth Elemental summon targeted (Warlord);
//   dice           the dice flag Gods Play Dices' hash stored on the unit at combat entry (Warlord);
//   creationCity   `role`: what the row states of the city that built the card's unit (Warlord):
//                  `built`, that one did; `race`, its race; `fortress`, that it is its owner's
//                  fortress; `famine`, that it starves; `building`, `index`, that it has building
//                  `index`; `enchantment`, `index`, that it holds city enchantment `index`;
//                  `drawn`, `index`, city enchantment `index` and the outcome of the draw its
//                  `CreateUnit.CAS` block makes; `ore`, `index`, the `OREINRANGE` count of ore
//                  `index` (`casterCreationCity`, `caster_translate.js`);
//   receivedBonus  `field`: the side maximum the value joins (DOS), or the aura it enters the aura
//                  table as (CoM2, `COM2_CONTROLS`);
//   ally           `member`: the NativePreparation or CasterPreparation member stating the
//                  off-card units of the card's original side that the engine reads: a flag that
//                  another unit of that side holds an effect, or in Warlord a count of such units;
//   summon         how the card's unit was summoned during the combat. A DOS row states `member`,
//                  the NativePreparation flag: `combat_summoned`, that it was (CoM 1's Combat
//                  Summoned; `native/prepare.c`), and `demon_lost_draw`, that a Demon's draw in the
//                  combat-summon loader withheld the grant (`BU_UnitLoadToBattle`,
//                  `native/combat_start.c`); CoM2's are read by key (`CASTER_SUMMON_KEYS`,
//                  `casterCardSummon`, `caster_translate.js`);
//   perSide        a battlefield effect the card's owning wizard holds, which both sides'
//                  preparations read: it travels in `globals.perSide` (`CROSS_SIDE_ENCHANTMENT_KEYS`,
//                  `card_state.js`; `dosHolderPlayers`, `dos_translate.js`; `casterStatedWizards`,
//                  `caster_translate.js`, where `index` is its `GlobalEnchantments` entry);
//   request        a marked spell's cast. A DOS row states `request`, `curse` and
//                  `resistanceRoll`: the cast, whether it is a curse, cast by the enemy, and whether
//                  the routine that applies the curse rolls against the unit's resistance
//                  (`controlRequestRows`: the cast order); CoM2's state these in its request list
//                  (`COM2_REQUESTS`);
//   globalRequest  the cast of a globals-frame combat enchantment: a DOS row's `request`, and
//                  CoM2's request list's row;
//   global         a globals-frame setting the translation reads by its field;
//   unportedPanel, unportedSpecialFlag, unportedGlobal
//                  by place, a paused version's control, whose port does not execute it
//                  (`unportedControls`).
// A request or mutation row stating `conversion` is one of the version's conversions
// (`controlConversionRows`); every DOS mutation row states it (`dosRequestOrder`).
// A panel row may state `grants`, the keys of the panel rows it grants, instead of `tooltip`: its
// description is then one generated Grants line, naming each granted row by its own label and
// referring to that row's tooltip, between the row's optional `tooltipBefore` and `tooltipAfter`
// lines. A granted request row is a spell, whose tooltip the line refers to by the spell's label;
// any other granted row is an ability, and the line refers to the ability tooltips.
// A global row may state `applies`, the key of the globals-frame spell (a `globalRequest` row) whose
// effect it supplies, instead of `tooltip`: its description is then two lines generated from that
// spell's label, an Applies line referring to the spell's tooltip and a line saying that the two
// do not stack, followed by the row's optional `tooltipAfter` lines.
//
// The MoM 1.31 descriptions follow the ported routines: `Combat_Effective_Resistance`,
// `Battle_Unit_Defense_Special` and `BU_ProcessAttack` (`native/shared_routines.c`,
// `native/attack_calls.c`), `Load_Battle_Unit`, `BU_Construct`, `BU_Apply_Specials`,
// `BU_Apply_Battlefield_Effects`, `BU_HitPoints` and `BU_Recompute_Hit_Points`
// (`native/unitcalc.c`), and the spell target screens (`native/overland.c`,
// `native/combat_casts.c`). X is the shared Special value, after the native Poison load-time copy and
// clear.

// Flying's effects, from the readers of the battle record's flying bit and
// `Battle_Unit_Is_Flying` (`native/click_admission.c`, `native/attack_calls.c`): the innate
// row's description.
const MOM131_FLYING_TOOLTIP = "Opponents that neither fly nor have a thrown, breath or gaze attack\n"
  + "cannot melee the unit.\nCan melee flying units and take part in water combat.\n"
  + "Blocks Wall of Fire.";

const MOM131_CONTROLS = Object.freeze([
  // Innate abilities: each the `unit_types` row bit it states (the `USA_*`, `UA_*` and `ATT_*`
  // bits, `dos_globals.h`). A custom card's row carries the marked ones; a roster card's
  // controls must agree with its row. Cold Immunity (`USA_IMMUNITY_COLD`) has no row: no ported
  // routine reads it, so a roster row keeps its bit and a custom card's row states it 0. Caster
  // (`USA_CASTER_20` / `USA_CASTER_40`) has none either: a roster row keeps its bits, which set
  // its `mana_max` (`BU_Construct`, 131:0x8EF3A..0x8EF58), and a custom card's row states them 0
  // and carries ammunition instead (`dosTranslateCard`). Their one ported reader, the Haste ranged
  // repeat (`haste_ranged_repeat`, native/attack_calls.c), would pass a custom row at either
  // branch: at mana 20 for `USA_CASTER_20`, and at the 4 ammunition a row without it carries.
  { key: 'fireImmunity', label: 'Fire Immunity', kind: 'innate',
    bit: ['Attribs_1', USA_IMMUNITY_FIRE],
    tooltip: "50 defense against Fire Breath, Immolation and Wall of Fire." },
  { key: 'stoningImmunity', label: 'Stoning Immunity', kind: 'innate',
    bit: ['Attribs_1', USA_IMMUNITY_STONING],
    tooltip: "Blocks Stoning Gaze and Stoning Touch." },
  { key: 'missileImmunity', label: 'Missile Immunity', kind: 'innate',
    bit: ['Attribs_1', USA_IMMUNITY_MISSILES],
    tooltip: "50 defense against missile attacks.\nMoM 1.31 bug: against normal weapons, Weapon Immunity replaces\nMissile Immunity." },
  { key: 'illusionImmunity', label: 'Illusion Immunity', kind: 'innate',
    bit: ['Attribs_1', USA_IMMUNITY_ILLUSION],
    tooltip: "Blocks Illusion and Invisibility.\nBlocks Vertigo and Mind Storm.\nMoM 1.31 bug: Wall of Darkness still blocks ranged attacks." },
  { key: 'magicImmunity', label: 'Magic Immunity', kind: 'innate',
    bit: ['Attribs_1', USA_IMMUNITY_MAGIC],
    tooltip: "50 defense against magical ranged, breath and gaze attacks.\nBlocks Stoning Gaze, Death Gaze, Stoning Touch, Death Touch, Life Steal,\nDispel Evil, Destruction, Create Undead, Immolation and Wall of Fire.\nBlocks Weakness, Black Sleep, Shatter, Warp Creature, Vertigo,\nMind Storm and Cause Fear." },
  { key: 'deathImmunity', label: 'Death Immunity', kind: 'innate',
    bit: ['Attribs_1', USA_IMMUNITY_DEATH],
    tooltip: "Blocks Death Gaze, Death Touch, Life Steal and Cause Fear.\nBlocks Weakness and Black Sleep.\nMoM 1.31 bug: does not block Create Undead." },
  { key: 'poisonImmunity', label: 'Poison Immunity', kind: 'innate',
    bit: ['Attribs_1', USA_IMMUNITY_POISON],
    tooltip: "Blocks Poison Touch." },
  { key: 'weaponImmunity', label: 'Weapon Immunity', kind: 'innate',
    bit: ['Attribs_1', USA_IMMUNITY_WEAPON],
    tooltip: "At least 10 defense against melee, missile and boulder attacks\nfrom units without magical weapons.\nFantastic and Generic units (Trireme, Galley, Warship and Catapult)\nhave magical weapons.\nMoM 1.31 bug: thrown attacks bypass Weapon Immunity." },
  { key: 'lucky', label: 'Lucky', kind: 'innate', bit: ['Attribs_1', USA_LUCKY],
    tooltip: "+10% To hit, +10% To block and +1 resistance.\nMoM 1.31 bug: opponents' melee attacks on the unit also get −10% To hit." },
  { key: 'fear', label: 'Cause Fear', kind: 'innate', bit: ['Attribs_2', USA2_CAUSE_FEAR],
    tooltip: "When the unit attacks in melee, each defending figure makes a resistance\ncheck vs Death; each failure keeps a figure out of the counterattack.\nMoM 1.31 bug: the defenders check again, and each failure also keeps\none of the attacker's figures out of the melee attack.\nMoM 1.31 bug: figures killed in earlier phases also make the checks.\nMoM 1.31 bug: Cause Fear has no effect when the unit defends." },
  { key: 'immolation', label: 'Immolation', kind: 'innate', bit: ['Attribs_2', USA2_IMMOLATION],
    tooltip: "Each of the unit's melee attacks also makes a strength-4 attack at 30%\nTo hit on every opposing figure; no figure takes more than its HP.\nMoM 1.31 bug: Immolation also triggers on ranged, thrown, breath and\ngaze attacks.\nMoM 1.31 bug: Immolation also strikes figures killed in earlier phases.\nMoM 1.31 bug: Immolation does nothing on an attack lowered to\nstrength 0." },
  { key: 'largeShield', label: 'Large Shield', kind: 'innate', bit: ['Abilities', UA_LARGE_SHIELD],
    tooltip: "+2 defense, except against melee." },
  { key: 'invisibility', label: 'Invisibility', kind: 'innate', bit: ['Abilities', UA_INVISIBILITY],
    tooltip: "Opponents cannot target the unit with ranged attacks.\nOpponents' other attacks on the unit have −10% To hit." },
  { key: 'createUndead', label: 'Create Undead', kind: 'innate',
    bit: ['Abilities', UA_CREATE_UNDEAD],
    tooltip: "Damage from the unit's hits and Poison Touch is undeath damage." },
  { key: 'longRange', label: 'Long Range', kind: 'innate', bit: ['Abilities', UA_LONG_RANGE],
    tooltip: "The unit's missile and boulder attacks lose at most 10% To hit to distance." },
  { key: 'nonCorporeal', label: 'Non-Corporeal', kind: 'innate',
    bit: ['Abilities', UA_NONCORPOREAL],
    tooltip: "Can take part in water combat." },
  { key: 'flying', label: 'Flying', kind: 'innate', bit: ['Move_Flags', MV_FLYING],
    tooltip: MOM131_FLYING_TOOLTIP },
  // Teleporting's and Merging's one reader that changes a number is `Check_Wall_Of_Fire_Attack`
  // (`native/attack_calls.c`, 131:0x9EDDA..0x9EE03); `BU_Can_Melee_Across_City_Wall`'s reads
  // change none under the City positions Ruling, and the others are movement and the computer's
  // target choice.
  { key: 'teleporting', label: 'Teleporting', kind: 'innate', bit: ['Move_Flags', MV_TELEPORT],
    tooltip: "Blocks Wall of Fire." },
  { key: 'merging', label: 'Merging', kind: 'innate', bit: ['Move_Flags', MV_MERGING],
    tooltip: "Blocks Wall of Fire." },
  { key: 'negateFirstStrike', label: 'Negate First Strike', kind: 'innate',
    bit: ['Abilities', UA_NEGATE_FIRST_STRIKE],
    tooltip: "Blocks First Strike." },
  { key: 'armorPiercing', label: 'Armor Piercing', kind: 'innate',
    bit: ['attack_attributes', ATT_ARMOR_PIERCING],
    tooltip: "The unit's attacks halve the target's defense, rounded down." },
  { key: 'firstStrike', label: 'First Strike', kind: 'innate',
    bit: ['attack_attributes', ATT_FIRST_STRIKE],
    tooltip: "When the unit attacks in melee, it strikes before the counterattack,\nand figures it kills do not counterattack." },
  { key: 'illusion', label: 'Illusion', kind: 'innate', bit: ['attack_attributes', ATT_ILLUSIONARY],
    tooltip: "The target has defense 0 against the unit's attacks." },
  { key: 'dispelEvil', label: 'Dispel Evil', kind: 'innate',
    bit: ['attack_attributes', ATT_DISPEL_EVIL],
    tooltip: "Against Chaos and Death units, each attacking figure forces a\nresistance check vs Life at −4; each failure destroys one figure\n(irreversible damage). The check is at −9 against undead units.\nAlso applies to the unit's ranged, thrown, breath and gaze attacks.\nMoM 1.31 bug: Dispel Evil does nothing on an attack lowered to\nstrength 0." },
  // Destruction uses a literal zero modifier, independent of the shared value.
  { key: 'destruction', label: 'Destruction', kind: 'innate',
    bit: ['attack_attributes', ATT_DESTRUCTION],
    tooltip: "Each attacking figure forces a resistance check vs Chaos;\neach failure destroys one figure (irreversible damage).\nAlso applies to the unit's ranged, thrown, breath and gaze attacks.\nMoM 1.31 bug: Destruction does nothing on an attack lowered to\nstrength 0." },

  // The DOS special block's flags: each consumer's bit beside the shared `Spec_Att_Attrib` byte
  // the block's magnitude states (`combat.c`, `BU_ProcessAttack` and `Calc_Battlefield_Bonuses`;
  // `unitcalc.c`, `Load_Battle_Unit`, for Poison). They are the special block's controls, not
  // ability rows. `positiveOnly` marks a consumer whose bit is stated only when the signed byte is
  // positive, where the game sets it. The bits reach a battle record only through Load_Battle_Unit's
  // copy of the unit type row (`unitcalc.c`, 131:0x8EAC1..0x8EAEA): `scan_mom_binary.py census`
  // finds no other store to them, nor to the row's fields, and every shipped row carrying one states
  // a byte of 1 to 15 (`unit_types_mom131.js`). At a byte of 0 the bits are inert
  // (131:0x9A370..0x9A385, 0x9A9E7, 0x9AA3B); below 0, Poison's would also clear the byte
  // (131:0x8EC27..0x8EC4A). Stoning Touch, Death Touch and Life Steal roll at -abs of the byte
  // whatever it is (CB:4958-4984), and the Necromancer row carries Life Steal at 0.
  { key: 'stoningTouch', label: 'Stoning Touch', kind: 'specialFlag',
    bit: ['attack_attributes', ATT_STONING_TOUCH],
    tooltip: "Each attacking figure forces a resistance check vs Nature at −X;\neach failure destroys one figure (irreversible damage).\nAlso applies to the unit's ranged, thrown, breath and gaze attacks.\nMoM 1.31 bug: Stoning Touch does nothing on an attack lowered to\nstrength 0." },
  { key: 'deathTouch', label: 'Death Touch', kind: 'specialFlag',
    bit: ['attack_attributes', ATT_DEATH_TOUCH],
    tooltip: "Each attacking figure forces a resistance check vs Death at −X;\neach failure destroys one figure (regular damage).\nAlso applies to the unit's ranged, thrown, breath and gaze attacks.\nMoM 1.31 bug: Death Touch does nothing on an attack lowered to\nstrength 0." },
  { key: 'lifeSteal', label: 'Life Steal', kind: 'specialFlag',
    bit: ['attack_attributes', ATT_LIFE_STEAL],
    tooltip: "Each attacking figure forces a resistance check vs Death at −X;\neach failure deals 1 undeath damage per point the check fails by.\nThe unit heals as much damage as Life Steal deals.\nAlso applies to the unit's ranged, thrown, breath and gaze attacks.\nMoM 1.31 bug: Life Steal does nothing on an attack lowered to\nstrength 0.\nMoM 1.31 bug: when Life Steal heals a dead figure back only partly, the\ndamage left on it is also added as extra HP, divided among the figures." },
  { key: 'poison', label: 'Poison Touch', kind: 'specialFlag',
    bit: ['attack_attributes', ATT_POISON], positiveOnly: true,
    tooltip: "Each attacking figure forces X resistance checks;\neach failure deals 1 damage.\nAlso applies to the unit's ranged, thrown, breath and gaze attacks.\nMoM 1.31 bug: Poison Touch does nothing on an attack lowered to\nstrength 0." },
  { key: 'holyBonus', label: 'Holy bonus', kind: 'specialFlag',
    bit: ['Attribs_2', BU_ATTRIBS2_HOLY_BONUS], positiveOnly: true,
    tooltip: "+X melee, +X defense and +X resistance.\nOnly the army's highest value is applied (see Received holy bonus tooltip)." },
  { key: 'resistanceToAll', label: 'Resistance to all', kind: 'specialFlag',
    bit: ['Attribs_2', BU_ATTRIBS2_RESIST_ALL], positiveOnly: true,
    tooltip: "+X resistance.\nOnly the army's highest value is applied\n(see Received resistance to all tooltip)." },

  // Conditions of the side's owning wizard, stated on `players[owner].Globals[]` (the `OE_*`
  // indices, `unitcalc.c`): Holy Arms (`BU_Construct`, 131:0x8F1A8), Charm of Life
  // (`BU_HitPoints`, 131:0x8E82B), Crusade (`Calc_Unit_Level`, 131:0x977DC;
  // `BU_Recompute_Hit_Points`, 131:0x8E8C3). Eternal Night, which applies to the units of both
  // sides whichever wizard holds it, is a globals-frame control (`eternalNightHeld`, below).
  { key: 'holyArms', label: 'Holy Arms', kind: 'wizardGlobal', index: OE_HOLY_ARMS,
    tooltipBefore: 'Valid targets: normal units.', grants: ['holyWeapon'] },
  { key: 'charmOfLife', label: 'Charm of Life', kind: 'wizardGlobal', index: OE_CHARM_OF_LIFE,
    tooltip: "+25% HP, rounded down; at least +1 HP." },
  { key: 'crusade', label: 'Crusade', kind: 'wizardGlobal', index: OE_CRUSADE,
    tooltip: "+1 level for normal units.\nMoM 1.31 bug: Crusade's bonus to the unit's HP is doubled.\nMoM 1.31 bug: undead units get the HP of the next level." },
  // The owning wizard's retort, the `players[owner]` byte it states (`dos_translate.js`,
  // translation conventions).
  { key: 'warlordRetort', label: 'Warlord retort', kind: 'retort', byte: 'warlord',
    tooltip: "+1 level for normal and undead units." },
  // The strongest off-card contributions of the card's original side (CLAUDE.md, *Rulings*), each
  // the side maximum it joins (`apply_received_battlefield_bonuses`, `native/combat_start.c`).
  { key: 'enchantment_holyBonus', label: 'Received holy bonus', kind: 'receivedBonus',
    field: 'holy_bonus',
    tooltip: "The strongest Holy Bonus among the units of this army\n(see Holy bonus tooltip)." },
  { key: 'enchantment_resistanceToAll', label: 'Received resistance to all', kind: 'receivedBonus',
    field: 'resistance_to_all',
    tooltip: "The strongest Resistance to All or Prayermaster among the units of\nthis army (see Resistance to all tooltip)." },
  // Another unit of the card's original side holds Wind Walking: `FUN_9E979`'s water test exempts
  // the whole side when any of its units does (combat.c, 131:0x9E9A1..0x9EA28), and reads nothing
  // else of that unit (`match_prepared_units`, `native/click_admission.c`).
  { key: 'allyWindWalking', label: 'Ally has Wind Walking', kind: 'ally',
    member: 'ally_wind_walking',
    tooltip: 'Another unit of this army has Wind Walking: the unit can take part in\n'
      + 'water combat.' },

  // The request list: the marked spells a click attempts, in the order it attempts them within a
  // stage (CLAUDE.md, *Rulings*: marked effects are admitted in stages). The calculator has no cast
  // history, so that order is an assumed cast order, declared here once and treated as a ruling
  // rather than a derivation (CLAUDE.md, *Architecture*). The overland requests run before the
  // combat loads, once before any conversion and once more after each admitted conversion; the
  // conversions among these rows (`conversion`) run in their rows' order (`controlConversionRows`).
  // The combat requests run after the combat loads. The rows are in the three groups of the
  // cast-order Ruling (CLAUDE.md, *Rulings*; `controlRequestRows`): the spells cast on the
  // caster's own unit and the globals, then the curses (`curse`) that roll no resistance check,
  // then those that roll one (`resistanceRoll`). A unit's preparation runs its own card's
  // requests and the marked globals'; where both cards mark one effect, the published outcomes
  // list card a's first (`dosPreparedRequestOutcomes`).
  // A request states the SPELLDAT record cast (dos_records.js) and whether the spell addresses its
  // caster's own side (a beneficial spell) or the enemy's (a curse; CLAUDE.md, *Rulings*: the target
  // screen). Whether a request is an overland or a combat cast is its record's
  // (`request_is_overland`, `native/prepare.c`). A Warp Creature or Chaos Channels outcome also states
  // the `Random(3)` face its writer draws, assumed drawn (CLAUDE.md, *Rulings*: a spell whose effect
  // is drawn at random; `Warp_Creature_Writer`, `Apply_Chaos_Channels`). A global request is a
  // combat enchantment the globals frame states for the whole battlefield, cast by player 0, the
  // wizard of card a's side (CLAUDE.md, *Rulings*), through the store
  // (`F402_Resolve_Combat_Enchantment`). A row granting abilities refers to their descriptions.
  { key: 'enchantment_magicImmunity', label: 'Magic Immunity', kind: 'request',
    request: { spell: SPELL_MAGIC_IMMUNITY, beneficial: true }, grants: ['magicImmunity'] },
  { key: 'guardianWind', label: 'Guardian Wind', kind: 'request',
    request: { spell: SPELL_GUARDIAN_WIND, beneficial: true }, grants: ['missileImmunity'] },
  // Unit enchantments, each on its caster's own unit.
  { key: 'flameBlade', label: 'Flame Blade', kind: 'request',
    request: { spell: SPELL_FLAME_BLADE, beneficial: true },
    tooltip: "Valid targets: normal units.\n+2 melee, thrown and missile strength.\nGives magical weapons.\nSupersedes Metal Fires." },
  { key: 'eldritchWeapon', label: 'Eldritch Weapon', kind: 'request',
    request: { spell: SPELL_ELDRITCH_WEAPON, beneficial: true },
    tooltip: "Valid targets: normal units.\nThe unit's melee, thrown and missile attacks give the target −10% To block.\nGives magical weapons." },
  { key: 'enchantment_immolation', label: 'Immolation', kind: 'request',
    request: { spell: SPELL_IMMOLATION, beneficial: true }, grants: ['immolation'] },
  { key: 'holyWeapon', label: 'Holy Weapon', kind: 'request',
    request: { spell: SPELL_HOLY_WEAPON, beneficial: true },
    tooltip: "Valid targets: normal units.\n+10% To hit for melee, missile and boulder attacks.\nGives magical weapons.\nMoM 1.31 bug: thrown attacks do not get the +10% To hit." },
  { key: 'trueSight', label: 'True Sight', kind: 'request',
    request: { spell: SPELL_TRUE_SIGHT, beneficial: true },
    tooltipBefore: 'Valid targets: units without Illusion Immunity.', grants: ['illusionImmunity'],
    tooltipAfter: 'Can make ranged attacks through Wall of Darkness.' },
  { key: 'resistMagic', label: 'Resist Magic', kind: 'request',
    request: { spell: SPELL_RESIST_MAGIC, beneficial: true },
    tooltip: "+5 resistance, except against Poison Touch." },
  { key: 'resistElements', label: 'Resist Elements', kind: 'request',
    request: { spell: SPELL_RESIST_ELEMENTS, beneficial: true },
    tooltip: "+3 defense vs Chaos and Nature, except against melee.\n+3 resistance vs Chaos and Nature." },
  { key: 'elementalArmor', label: 'Elemental Armor', kind: 'request',
    request: { spell: SPELL_ELEMENTAL_ARMOR, beneficial: true },
    tooltip: "+10 defense vs Chaos and Nature, except against melee.\n+10 resistance vs Chaos and Nature.\nSupersedes Resist Elements." },
  { key: 'haste', label: 'Haste', kind: 'request',
    request: { spell: SPELL_HASTE_131, beneficial: true },
    tooltip: "Repeats the unit's ranged, thrown, breath and melee attacks and its\ncounterattack." },
  { key: 'bless', label: 'Bless', kind: 'request',
    request: { spell: SPELL_BLESS, beneficial: true },
    tooltip: "+3 defense and +3 resistance vs Chaos and Death, including melee." },
  { key: 'holyArmor', label: 'Holy Armor', kind: 'request',
    request: { spell: SPELL_HOLY_ARMOR, beneficial: true },
    tooltip: "Valid targets: normal units.\n+2 defense." },
  { key: 'invulnerability', label: 'Invulnerability', kind: 'request',
    request: { spell: SPELL_INVULNERABILITY, beneficial: true },
    grants: ['weaponImmunity'],
    tooltipAfter: "Each attacking figure deals 2 less damage to each of the unit's figures\n"
      + 'it reaches.' },
  { key: 'ironSkin', label: 'Iron Skin', kind: 'request',
    request: { spell: SPELL_IRON_SKIN, beneficial: true },
    tooltip: "+5 defense.\nSupersedes Stone Skin." },
  { key: 'lionheart', label: 'Lionheart', kind: 'request',
    request: { spell: SPELL_LIONHEART, beneficial: true },
    tooltip: "+3 melee, thrown, missile and boulder strength.\n+3 resistance and +3 HP." },
  { key: 'heroism', label: 'Heroism', kind: 'request',
    request: { spell: SPELL_HEROISM, beneficial: true },
    tooltip: "Valid targets: normal units.\nExperience level of at least Elite." },
  { key: 'enchantment_invisibility', label: 'Invisibility', kind: 'request',
    request: { spell: SPELL_INVISIBILITY, beneficial: true }, grants: ['invisibility'] },
  { key: 'enchantment_flying', label: 'Flight', kind: 'request',
    request: { spell: SPELL_FLIGHT, beneficial: true }, grants: ['flying'] },
  { key: 'enchantment_waterWalking', label: 'Water Walking', kind: 'request',
    request: { spell: SPELL_WATER_WALKING, beneficial: true },
    tooltip: 'Can take part in water combat.' },
  // Wind Walking: the overland writer stores `UE_WIND_WALKING` on the persistent record, which
  // `FUN_9E979`'s water test reads (131:0x9E9CD), and MoM 1.31's `Battle_Unit_Is_Flying` beside
  // Flight (131:0x763BE), which CP 1.60 skips (160:0x763C6). The overland screen refuses a unit
  // type with the ability (131:0xB353F).
  { key: 'windWalking', label: 'Wind Walking', kind: 'request',
    request: { spell: SPELL_WIND_WALKING, beneficial: true },
    tooltip: 'Valid targets: units without innate Wind Walking.\n'
      + 'Can take part in water combat.\n'
      + 'MoM 1.31 bug: the unit counts as flying (see Flying tooltip).\n'
      + 'MoM 1.31 bug: the unit can melee flying units, but its melee attack\n'
      + 'deals them no damage, and they still counterattack.' },
  { key: 'wraithForm', label: 'Wraith Form', kind: 'request',
    request: { spell: SPELL_WRAITH_FORM, beneficial: true },
    tooltipBefore: 'Valid targets: units without Non-Corporeal.',
    grants: ['nonCorporeal', 'weaponImmunity'] },
  { key: 'enchantment_fear', label: 'Cloak of Fear', kind: 'request',
    request: { spell: SPELL_CLOAK_OF_FEAR, beneficial: true }, grants: ['fear'] },
  { key: 'stoneSkin', label: 'Stone Skin', kind: 'request',
    request: { spell: SPELL_STONE_SKIN, beneficial: true },
    tooltip: '+1 defense.' },
  { key: 'giantStrength', label: 'Giant Strength', kind: 'request',
    request: { spell: SPELL_GIANT_STRENGTH, beneficial: true },
    tooltip: '+1 melee and thrown strength.' },
  { key: 'righteousness', label: 'Righteousness', kind: 'request',
    request: { spell: SPELL_RIGHTEOUSNESS, beneficial: true },
    tooltip: '50 defense vs Chaos and Death, except melee.\n'
      + '+30 resistance vs Chaos and Death.\nBlocks Immolation and Wall of Fire.\n'
      + 'Blocks Weakness, Black Sleep, Shatter and Warp Creature.' },
  // Chaos Channels' options: `Random(3) - 1` is 0 Wings, 1 Fire Breath, 2 Armor
  // (`Apply_Chaos_Channels`, 131:0xA4E14; the `CHAOS_CHANNELS_OPTION_*` values, `unitcalc.c`).
  { key: 'ccDefense', label: 'Chaos Channels: +Defense', kind: 'request', conversion: true,
    request: { spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 3 },
    tooltip: 'Valid targets: normal units without a Chaos Channels outcome.\n+3 defense.\n'
      + 'The unit becomes a Fantastic Chaos unit.\n'
      + 'MoM 1.31 bug: the +3 defense is applied twice, for +6.' },
  { key: 'ccFireBreath', label: 'Chaos Channels: +Fire Breath', kind: 'request', conversion: true,
    request: { spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 2 },
    tooltip: 'Valid targets: normal units without a Chaos Channels outcome, and\n'
      + 'with no ranged attack or a thrown attack of strength 3 or less.\n'
      + 'Gives a strength-2 Fire Breath attack, replacing any thrown attack.\n'
      + 'The unit becomes a Fantastic Chaos unit.\n'
      + 'The breath stays at 2: bonuses that would raise its strength, such as\n'
      + 'level, do not apply.\n'
      + 'MoM 1.31 bug: a node aura, Black Prayer and Mind Storm do not change\n'
      + 'the breath strength either.' },
  { key: 'ccFlight', label: 'Chaos Channels: +Flight', kind: 'request', conversion: true,
    request: { spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 1 },
    tooltipBefore: 'Valid targets: normal units without innate Flying or Sailing, and\n'
      + 'without a Chaos Channels outcome.\nThe unit becomes a Fantastic Chaos unit.',
    grants: ['flying'] },
  // A persistent mutation on `_UNITS[].mutations` (`UM_UNDEAD`, read by `BU_Apply_Specials` at
  // 131:0x8F3DC), which a roster card states as well as a custom one (`UNIT_RECORD_KINDS`). The
  // Undead marker is a conversion after the first stage, admitted by its Ruling (CLAUDE.md,
  // *Rulings*: a card that states an already-converted unit; `undead_marker`, `native/prepare.c`).
  { key: 'undead', label: 'Undead', kind: 'mutation', conversion: true, bits: UM_UNDEAD,
    tooltip: "Valid targets: normal units, and Fantastic units other than Death units,\nElementals, Phantom Beasts and Phantom Warriors.\nMakes the unit a Fantastic Death unit, with Death Immunity.\nMoM 1.31 bug: the unit gains no Poison or Illusion Immunity." },
  { key: 'blackChannels', label: 'Black Channels', kind: 'request', conversion: true,
    request: { spell: SPELL_BLACK_CHANNELS, beneficial: true },
    tooltipBefore: 'Valid targets: normal and undead units.\n'
      + '+2 melee and +1 ranged, thrown, breath and gaze strength.\n'
      + '+1 defense, +1 resistance and +1 HP.\n'
      + 'The unit becomes undead: a Fantastic Death unit with Death Immunity.',
    grants: ['illusionImmunity', 'poisonImmunity'] },
  { key: 'berserk', label: 'Berserk', kind: 'request',
    request: { spell: SPELL_BERSERK, beneficial: true },
    tooltip: 'Doubles melee strength.\nSets defense to 0.' },
  // Combat enchantments: a side spell on the card is its side's (the descriptions of Prayer, High
  // Prayer, Metal Fires, Blur and Mass Invisibility), and Black Prayer's penalty is the enemy's
  // cast. The store keeps each in its caster side's byte of `combat_enchantments` (`0x827D2`,
  // `Reference docs/DOS reconstructed/F402.combat-enchantment-store.evidence.md`).
  { key: 'prayer', label: 'Prayer', kind: 'request',
    request: { spell: SPELL_PRAYER, beneficial: true },
    tooltip: '+10% To hit, +10% To block and +1 resistance.\n'
      + "MoM 1.31 bug: opponents' melee attacks on the unit also get −10% To hit." },
  { key: 'highPrayer', label: 'High Prayer', kind: 'request',
    request: { spell: SPELL_HIGH_PRAYER, beneficial: true },
    tooltip: '+2 melee, +2 defense, +3 resistance, +10% To hit and +10% To block.\n'
      + 'Supersedes Prayer.\n'
      + "MoM 1.31 bug: opponents' melee attacks on the unit also get −10% To hit." },
  { key: 'metalFires', label: 'Metal Fires', kind: 'request',
    request: { spell: SPELL_METAL_FIRES, beneficial: true },
    tooltip: 'Valid targets: normal units.\n+1 melee, missile and thrown strength.\n'
      + 'Gives magical weapons.' },
  { key: 'blur', label: 'Blur', kind: 'request',
    request: { spell: SPELL_BLUR, beneficial: true },
    tooltip: 'Each hit scored on the unit has a 10% chance to be negated.\n'
      + 'Does not apply to Immolation or Wall of Fire.\n'
      + 'MoM 1.31 bug: each negated hit also cancels the roll for another hit,\n'
      + 'so at most half the hits, rounded up, are negated.\n'
      + "MoM 1.31 bug: the unit's own Illusion Immunity disables Blur, and the\n"
      + "attacker's Illusion Immunity does not." },
  // Mass Invisibility: the store sets its side's slot (F402, 131:0x827F9), and
  // `BU_Apply_Battlefield_Effects` ORs the Invisibility enchantment into the battle record of each
  // unit of that side (131:0x9072B..0x9075D), which every reader of Invisibility tests beside the
  // persistent record's. It has no target screen (131:0x83C01..0x83C08).
  { key: 'massInvisibility', label: 'Mass Invisibility', kind: 'request',
    request: { spell: SPELL_MASS_INVISIBILITY, beneficial: true }, grants: ['invisibility'] },
  { key: 'trueLight', label: 'True Light', kind: 'globalRequest',
    request: { spell: SPELL_TRUE_LIGHT, caster: 0 },
    tooltip: 'Life units: +1 melee, ranged, thrown, breath and gaze strength,\n'
      + '+1 defense and +1 resistance.\n'
      + 'Death units: −1 melee, ranged, thrown, breath and gaze strength,\n'
      + '−1 defense and −1 resistance.' },
  { key: 'darkness', label: 'Darkness', kind: 'globalRequest',
    request: { spell: SPELL_DARKNESS, caster: 0 },
    tooltip: 'Death units: +1 melee, ranged, thrown, breath and gaze strength,\n'
      + '+1 defense and +1 resistance.\n'
      + 'Life units: −1 melee, ranged, thrown, breath and gaze strength,\n'
      + '−1 defense and −1 resistance.' },
  { key: 'warpReality', label: 'Warp Reality', kind: 'globalRequest',
    request: { spell: SPELL_WARP_REALITY, caster: 0 },
    tooltip: 'Non-Chaos units: −20% To hit.' },
  // The curses, in the cast-order Ruling's groups (CLAUDE.md, *Rulings*): first those whose
  // routine rolls no resistance check, Web and Mind Storm (the resolver's class-14 case) and Black
  // Prayer (the class-0x0A combat-enchantment store, `F402_Resolve_Combat_Enchantment`); then those
  // that roll one (`resistanceRoll`), the class-13/16 island's check (131:0x82280..0x822A6,
  // `A32_apply_class_16_effect`) for Weakness, Black Sleep, Shatter and Vertigo, and the class-5
  // case's (131:0x82D73..0x82D99) for Warp Creature (`native/combat_casts.c`). So Black Prayer
  // (-2, 131:0x90800) and Mind Storm (-5, 0x9096E) lower a unit's resistance before any curse rolls
  // against it, and Warp Creature's Resistance outcome (0, 0x90AC9) comes first among those that
  // roll (the user's condition on the no-roll-can-land curse Ruling, 2026-09-29: "approve B, but
  // we need to make sure that all resistance-reducing curses land first"). True Light and
  // Darkness, which lower a Death or a Life unit's resistance (0x905F5, 0x904AB), and Warp Reality
  // are combat enchantments of the globals frame, before every curse. Webbed comes first: the
  // other curses are taken to be cast after its web was destroyed, so their stores, such as Black
  // Sleep's movement (131:0x8237F), follow its stated state.
  // Webbed states Web cast and its web destroyed since (`state_destroyed_web`,
  // `native/combat_casts.c`).
  { key: 'webbed', label: 'Web', kind: 'request', curse: true,
    request: { spell: SPELL_WEB, beneficial: false, destroyedWeb: true },
    tooltip: 'Valid targets: units without Non-Corporeal.\n'
      + 'The unit cannot fly, but can still take part in water combat.' },
  { key: 'blackPrayer', label: 'Black Prayer', kind: 'request', curse: true,
    request: { spell: SPELL_BLACK_PRAYER, beneficial: false },
    tooltip: '−1 melee, ranged, thrown, breath and gaze strength.\n'
      + '−1 defense and −2 resistance.' },
  { key: 'mindStorm', label: 'Mind Storm', kind: 'request', curse: true,
    request: { spell: SPELL_MIND_STORM, beneficial: false },
    tooltip: '−5 melee, ranged, thrown, breath and gaze strength.\n'
      + '−5 defense and −5 resistance.' },
  { key: 'warpResist', label: 'Warp Creature: Resistance', kind: 'request', curse: true,
    resistanceRoll: true, request: { spell: SPELL_WARP_CREATURE, beneficial: false, draw: 3 },
    tooltip: 'Valid targets: resistance < 11.\n'
      + 'Sets resistance to 0.' },
  { key: 'weakness', label: 'Weakness', kind: 'request', curse: true,
    resistanceRoll: true, request: { spell: SPELL_WEAKNESS, beneficial: false },
    tooltip: 'Valid targets: resistance < 12.\n'
      + '−2 melee and missile strength.\n'
      + 'MoM 1.31 bug: thrown strength is unaffected.' },
  { key: 'blackSleep', label: 'Black Sleep', kind: 'request', curse: true,
    resistanceRoll: true, request: { spell: SPELL_BLACK_SLEEP, beneficial: false },
    tooltip: 'Valid targets: resistance < 12.\n'
      + 'Cannot attack or counterattack, gaze attacks included.\n'
      + 'Attacks on the unit hit automatically: no To hit or defense rolls.\n'
      + 'Blur and Invulnerability do not reduce that damage.\n'
      + 'Resistance checks against the unit are made as usual.' },
  { key: 'shatter', label: 'Shatter', kind: 'request', curse: true,
    resistanceRoll: true, request: { spell: SPELL_SHATTER, beneficial: false },
    tooltip: 'Valid targets: normal units with resistance < 10.\n'
      + 'Melee, ranged, thrown, breath and gaze strength above 1 becomes 1.' },
  { key: 'vertigo', label: 'Vertigo', kind: 'request', curse: true,
    resistanceRoll: true, request: { spell: SPELL_VERTIGO, beneficial: false },
    tooltip: 'Valid targets: resistance < 10.\n'
      + '−20% To hit and −1 defense.' },
  { key: 'warpAttack', label: 'Warp Creature: Attack', kind: 'request', curse: true,
    resistanceRoll: true, request: { spell: SPELL_WARP_CREATURE, beneficial: false, draw: 1 },
    tooltip: 'Valid targets: resistance < 11.\n'
      + 'Halves melee strength, rounded down.' },
  { key: 'warpDefense', label: 'Warp Creature: Defense', kind: 'request', curse: true,
    resistanceRoll: true, request: { spell: SPELL_WARP_CREATURE, beneficial: false, draw: 2 },
    tooltip: 'Valid targets: resistance < 11.\n'
      + 'Halves defense, rounded down.' },

  // The globals frame's other controls: battlefield settings the translation reads by their field
  // (`dosCreatePreparationContext`, `dos_translate.js`).
  { key: 'wallOfFire', label: 'Wall of Fire', kind: 'global',
    tooltip: 'When a unit outside the city makes a melee attack on a unit inside, each\n'
      + 'of its figures takes a strength-5 attack at 30% To hit; no figure takes\n'
      + 'more damage than its HP.' },
  { key: 'wallOfDarkness', label: 'Wall of Darkness', kind: 'global',
    tooltip: 'Units outside the city cannot make ranged attacks on units inside.' },
  // Heavenly Light's True Light slot is the one Eternal Night's scan tests (131:0x9A8F1).
  { key: 'heavenlyLight', label: 'Heavenly Light', kind: 'global', applies: 'trueLight',
    tooltipAfter: 'Blocks Eternal Night.' },
  { key: 'cloudOfShadow', label: 'Cloud of Shadow', kind: 'global', applies: 'darkness' },
  // Eternal Night: `Calc_Battlefield_Bonuses` sets the Darkness slot of the holder's combat side
  // (131:0x9A8E1..0x9A936), and `BU_Apply_Battlefield_Effects` reads either slot for every unit,
  // so the holder changes no number; the control states that player 0 holds it.
  { key: 'eternalNightHeld', label: 'Eternal Night', kind: 'global', applies: 'darkness' },
  // MoM 1.31 reads player 0's Chaos Surge alone (131:0x8F11C), so the control states whether
  // player 0 holds it.
  { key: 'chaosSurgeHeld', label: 'Chaos Surge', kind: 'global',
    tooltip: 'Chaos units: +2 melee, ranged, thrown, breath and gaze strength.\n'
      + "MoM 1.31 bug: only the human player's Chaos Surge has an effect." },
  { key: 'nodeAura', label: 'Node aura', kind: 'global',
    tooltip: "Units of the node's realm: +2 melee (even without a melee attack),\n"
      + 'ranged, thrown, breath and gaze strength, +2 defense and +2 resistance.' },
  { key: 'rangedCheck', label: 'Ranged attack', kind: 'global',
    tooltip: 'At distance 1, the game makes a ranged click a melee attack when ranged\n'
      + 'strength is at most half the melee strength, or the target is immune to\n'
      + 'the ranged attack.' },
  { key: 'rangedDist', label: 'Ranged attack distance', kind: 'global',
    tooltip: "The ranged attack's distance in squares; adjacent units are 1 apart.\n"
      + 'Missile and boulder attacks: −10% To hit per full 3 squares of distance.' },
  { key: 'cityWalls', label: 'City walls', kind: 'global',
    tooltip: 'Units inside the city get +3 defense against attacks from outside it,\n'
      + 'or +1 behind damaged walls.\n'
      + 'Illusion and Armor Piercing do not reduce this bonus.\n'
      + 'Does not apply to Immolation.\n'
      + 'MoM 1.31 bug: units on inner squares get only +1.' },
  // No Overland defender row: card B's side is the strategic defender (CLAUDE.md, *Rulings*;
  // `dosCreatePreparationContext`, `dos_translate.js`).
].map(row => Object.freeze(row)));

// The paused versions' tables: the controls each offers, by place, with its labels. Their port has
// not started, so every row describes itself as unported (`UNPORTED_CONTROL_TOOLTIP`,
// `ability_gating.js`) and none is a request.
function unportedControls({ panel, specialFlags, globals }) {
  const row = (kind, key, label) => Object.freeze({ key, label, kind,
    tooltip: UNPORTED_CONTROL_TOOLTIP });
  return Object.freeze([
    ...panel.map(([key, label]) => row('unportedPanel', key, label)),
    ...specialFlags.map(([key, label]) => row('unportedSpecialFlag', key, label)),
    ...globals.map(([key, label]) => row('unportedGlobal', key, label)),
  ]);
}

// CP 1.60's table. CP 1.60 keeps MoM 1.31's records, so a control whose port has started is
// MoM 1.31's row, the same kind, bits, index, field or request, with CP 1.60's own description
// (`CP160_DESCRIPTIONS`): the unit-type bits, the DOS special
// block, the owning wizard's globals and retort, the Received bonuses (CLAUDE.md, *Rulings*), the
// battlefield settings, the Undead marker and every request, in 1.31's request order (`MOM131_REQUEST_KEYS`). Chaos Surge is MoM 1.31's control:
// CP 1.60 reads every player's flag (`BU_Construct`, 160:0x8F177), so whether any wizard holds it
// is all its count can change. Animate Dead and Raise Dead are not offered: as in 1.31, nothing
// either writes is read on the click's path that a card does not state otherwise
// (`Reference docs/DOS reconstructed/F468.raise-animate-dead.evidence.md`, *What the click reads,
// CP 1.60* and *What the click reads, CP 1.60 Raise Dead*), and a version offers controls only for
// what changes its calculated numbers (CLAUDE.md, *Input/output contract*). CP 1.60
// offers one control 1.31 does not, Flying Fortress, which its click reads and 1.31's does not
// (`BU_Can_Melee_Across_City_Wall`, 160:0x87D3C). It offers no other: its reconstructed routines
// read Caster, Cold Immunity,
// Charmed (`HSA_CHARMED`), Doom Damage (`ATT_DOOM_DAMAGE`, on no CP 1.60 unit row), a combat
// summon (`Battle_Unit_Is_Summoned_Creature`, by unit type) and lightning as 1.31's do
// (`Reference docs/DOS reconstructed/F789.cp160-diff-map.md`;
// `F412.lightning-resist.evidence.md`).
//
// CP 1.60's descriptions, one entry per ported row. `MOM131_DESCRIPTION` keeps MoM 1.31's
// description, where every routine that decides the described numbers runs the same code in CP
// 1.60: identical in `F789.cp160-diff-map.md` (among them `Combat_Effective_Resistance`,
// `CMB_AttackRoll`, `CMB_DefenseRoll`, `Calc_Unit_Level`, `BU_Apply_Level_Bonus`,
// `Check_Wall_Of_Fire_Attack`, `Apply_Battle_Unit_Damage_From_Spell`, `BU_Can_Reach_Target`,
// `ChaosChannels_A4EEE`), or differing only in clusters whose `#if BUILD` arms in `native/` leave
// the described effect as it is. Any other entry is CP 1.60's own, from those arms:
//   - Battle_Unit_Defense_Special tests Weapon Immunity before the immunity mask, and the mask as
//     a byte (160:0x9A65F..0x9A68C), and Battle_Unit_Attack_Immunities counts Thrown as a weapon
//     attack (160:0x9922C);
//   - the magic-weapon upgrade starts at the first Fantastic race, not at Generic (160:0x8F221);
//   - BU_ProcessAttack makes no strength abort (160:0x99ED2), subtracts no To Block from melee To
//     hit (160:0x99C34), adds the ranged To hit on every call but melee (160:0x99B71), makes the
//     Immolation call on melee calls only (160:0x99D3D), lets Death Immunity block Create Undead
//     (160:0x9A35D), gives a defender on the inner four squares +3 behind walls (160:0x99F7C), and
//     rolls Blur once per hit, waived by the attacker's Illusion Immunity (160:0x9A239..0x9A2A8);
//   - BU_AttackTarget makes the defender's Cause Fear check on the attacker's figures
//     (160:0x996CA, 0x998D6), and its Haste ranged repeat reads the attacker's own record
//     (160:0x99380..0x993F3);
//   - Check_Attack_Ranged lets Illusion Immunity see through Wall of Darkness (160:0x877EC);
//   - Apply_Specials gives a Death-race unit Poison and Illusion Immunity (160:0x8F817), runs Holy
//     Weapon in its relocated tail (160:0x8F1C5..0x8F203), and the second call, from
//     BU_Apply_Battlefield_Effects, passes no mutations (160:0x90A1D), so a Chaos Channels outcome
//     applies once and later battlefield effects change its breath;
//   - Weakness compares Thrown raw (160:0x90920), and Black Sleep clears Move_Flags (160:0x90868);
//   - BU_Recompute_Hit_Points has no Crusade block (160:0x8E8C3..0x8E8FD);
//   - Apply_Chaos_Channels rejects Fire Breath on a row with any ranged strength (160:0xA4E4F);
//   - the class-1/15 screen refuses Resist Magic on the Magic Immunity enchantment (160:0xB31D7),
//     and its helper refuses a Chaos Channels outcome (160:0x986D4). The class-15 spells' refusal
//     is not stated: their overland requests run before every conversion (CLAUDE.md, *Rulings*),
//     so it changes no number; Black Channels, itself a conversion, states it;
//   - BU_Construct reads every player's Chaos Surge (160:0x8F17E), which the control states.
const MOM131_DESCRIPTION = Symbol('MoM 1.31 description');
const CP160_DESCRIPTIONS = Object.freeze({
  fireImmunity: MOM131_DESCRIPTION,
  stoningImmunity: MOM131_DESCRIPTION,
  missileImmunity: { tooltip: '50 defense against missile attacks.' },
  illusionImmunity: { tooltip: 'Blocks Illusion and Invisibility.\n'
    + "The unit's attacks ignore Blur.\nBlocks Vertigo and Mind Storm.\n"
    + 'Can make ranged attacks through Wall of Darkness.' },
  magicImmunity: MOM131_DESCRIPTION,
  deathImmunity: { tooltip: 'Blocks Death Gaze, Death Touch, Life Steal, Create Undead and '
    + 'Cause Fear.\nBlocks Weakness and Black Sleep.' },
  poisonImmunity: MOM131_DESCRIPTION,
  weaponImmunity: { tooltip: 'At least 10 defense against melee, thrown, missile and boulder '
    + 'attacks\nfrom units without magical weapons.\n'
    + 'Fantastic units have magical weapons.' },
  lucky: { tooltip: '+10% To hit, +10% To block and +1 resistance.' },
  fear: { tooltip: 'In melee, each opposing figure makes a resistance check vs Death;\n'
    + 'each failure keeps that figure from attacking.\n'
    + 'MoM CP 1.60 bug: figures killed in earlier phases also make the checks.' },
  immolation: { tooltip: "Each of the unit's melee attacks also makes a strength-4 attack at 30%\n"
    + 'To hit on every opposing figure; no figure takes more than its HP.\n'
    + 'MoM CP 1.60 bug: Immolation also strikes figures killed in earlier\nphases.' },
  largeShield: MOM131_DESCRIPTION,
  invisibility: MOM131_DESCRIPTION,
  createUndead: MOM131_DESCRIPTION,
  longRange: MOM131_DESCRIPTION,
  nonCorporeal: MOM131_DESCRIPTION,
  flying: MOM131_DESCRIPTION,
  teleporting: MOM131_DESCRIPTION,
  merging: MOM131_DESCRIPTION,
  negateFirstStrike: MOM131_DESCRIPTION,
  armorPiercing: MOM131_DESCRIPTION,
  firstStrike: MOM131_DESCRIPTION,
  illusion: MOM131_DESCRIPTION,
  dispelEvil: { tooltip: 'Against Chaos and Death units, each attacking figure forces a\n'
    + 'resistance check vs Life at −4; each failure destroys one figure\n'
    + '(irreversible damage). The check is at −9 against undead units.\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  destruction: { tooltip: 'Each attacking figure forces a resistance check vs Chaos;\n'
    + 'each failure destroys one figure (irreversible damage).\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  stoningTouch: { tooltip: 'Each attacking figure forces a resistance check vs Nature at −X;\n'
    + 'each failure destroys one figure (irreversible damage).\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  deathTouch: { tooltip: 'Each attacking figure forces a resistance check vs Death at −X;\n'
    + 'each failure destroys one figure (regular damage).\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  lifeSteal: { tooltip: 'Each attacking figure forces a resistance check vs Death at −X;\n'
    + 'each failure deals 1 undeath damage per point the check fails by.\n'
    + 'The unit heals as much damage as Life Steal deals.\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  poison: { tooltip: 'Each attacking figure forces X resistance checks;\n'
    + 'each failure deals 1 damage.\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  holyBonus: MOM131_DESCRIPTION,
  resistanceToAll: MOM131_DESCRIPTION,
  holyArms: MOM131_DESCRIPTION,
  charmOfLife: MOM131_DESCRIPTION,
  crusade: { tooltip: '+1 level for normal units.' },
  warlordRetort: MOM131_DESCRIPTION,
  enchantment_holyBonus: MOM131_DESCRIPTION,
  enchantment_resistanceToAll: MOM131_DESCRIPTION,
  allyWindWalking: MOM131_DESCRIPTION,
  wallOfFire: MOM131_DESCRIPTION,
  wallOfDarkness: MOM131_DESCRIPTION,
  heavenlyLight: MOM131_DESCRIPTION,
  cloudOfShadow: MOM131_DESCRIPTION,
  eternalNightHeld: MOM131_DESCRIPTION,
  chaosSurgeHeld: { tooltip: 'Chaos units: +2 melee, ranged, thrown, breath and gaze strength.' },
  nodeAura: MOM131_DESCRIPTION,
  rangedCheck: MOM131_DESCRIPTION,
  rangedDist: MOM131_DESCRIPTION,
  cityWalls: { tooltip: 'Units inside the city get +3 defense against attacks from outside it,\n'
    + 'or +1 on a damaged wall square.\n'
    + 'Illusion and Armor Piercing do not reduce this bonus.\n'
    + 'Does not apply to Immolation.' },
  undead: { tooltip: 'Valid targets: normal units, and Fantastic units other than Death units,\n'
    + 'Elementals, Phantom Beasts and Phantom Warriors.\n'
    + 'Makes the unit a Fantastic Death unit with Death, Poison and Illusion\nImmunity.' },
  enchantment_magicImmunity: { grants: ['magicImmunity'], tooltipAfter: 'Supersedes Resist Magic.' },
  guardianWind: MOM131_DESCRIPTION,
  flameBlade: MOM131_DESCRIPTION,
  eldritchWeapon: MOM131_DESCRIPTION,
  enchantment_immolation: MOM131_DESCRIPTION,
  holyWeapon: { tooltip: 'Valid targets: normal units.\n'
    + '+10% To hit for melee, thrown, missile and boulder attacks.\nGives magical weapons.' },
  trueSight: { tooltipBefore: 'Valid targets: units without Illusion Immunity.',
    grants: ['illusionImmunity'] },
  resistMagic: MOM131_DESCRIPTION,
  resistElements: MOM131_DESCRIPTION,
  elementalArmor: MOM131_DESCRIPTION,
  haste: { tooltip: "Repeats the unit's ranged, thrown, breath and melee attacks and its\n"
    + 'counterattack.' },
  bless: MOM131_DESCRIPTION,
  holyArmor: MOM131_DESCRIPTION,
  invulnerability: MOM131_DESCRIPTION,
  ironSkin: MOM131_DESCRIPTION,
  lionheart: MOM131_DESCRIPTION,
  heroism: MOM131_DESCRIPTION,
  enchantment_invisibility: MOM131_DESCRIPTION,
  enchantment_flying: MOM131_DESCRIPTION,
  enchantment_waterWalking: MOM131_DESCRIPTION,
  windWalking: { tooltip: 'Valid targets: units without innate Wind Walking.\n'
    + 'Can take part in water combat.' },
  wraithForm: MOM131_DESCRIPTION,
  enchantment_fear: MOM131_DESCRIPTION,
  stoneSkin: MOM131_DESCRIPTION,
  giantStrength: MOM131_DESCRIPTION,
  righteousness: MOM131_DESCRIPTION,
  ccDefense: { tooltip: 'Valid targets: normal units without a Chaos Channels outcome.\n'
    + '+3 defense.\nThe unit becomes a Fantastic Chaos unit.' },
  ccFireBreath: { tooltip: 'Valid targets: normal units without a Chaos Channels outcome, and\n'
    + 'with no ranged or thrown attack.\nGives a strength-2 Fire Breath attack.\n'
    + 'The unit becomes a Fantastic Chaos unit.\n'
    + "Level, Chaos Surge and the unit's enchantments do not raise the breath;\n"
    + 'a node aura, Black Prayer and Mind Storm do change it.' },
  ccFlight: MOM131_DESCRIPTION,
  blackChannels: { tooltipBefore: 'Valid targets: normal units without a Chaos Channels outcome, '
    + 'and\nundead units.\n'
    + '+2 melee and +1 ranged, thrown, breath and gaze strength.\n'
    + '+1 defense, +1 resistance and +1 HP.\n'
    + 'The unit becomes undead: a Fantastic Death unit with Death Immunity.',
    grants: ['illusionImmunity', 'poisonImmunity'] },
  berserk: MOM131_DESCRIPTION,
  prayer: { tooltip: '+10% To hit, +10% To block and +1 resistance.' },
  highPrayer: { tooltip: '+2 melee, +2 defense, +3 resistance, +10% To hit and +10% To block.\n'
    + 'Supersedes Prayer.' },
  metalFires: MOM131_DESCRIPTION,
  blur: { tooltip: 'Each hit scored on the unit has a 10% chance to be negated.\n'
    + 'Does not apply to Immolation or Wall of Fire.' },
  massInvisibility: MOM131_DESCRIPTION,
  trueLight: MOM131_DESCRIPTION,
  darkness: MOM131_DESCRIPTION,
  warpReality: MOM131_DESCRIPTION,
  webbed: MOM131_DESCRIPTION,
  blackPrayer: MOM131_DESCRIPTION,
  mindStorm: MOM131_DESCRIPTION,
  warpResist: MOM131_DESCRIPTION,
  weakness: { tooltip: 'Valid targets: resistance < 12.\n'
    + '−2 melee, thrown and missile strength.' },
  blackSleep: { tooltip: 'Valid targets: resistance < 12.\n'
    + 'Cannot attack or counterattack, gaze attacks included.\n'
    + 'Attacks on the unit hit automatically: no To hit or defense rolls.\n'
    + 'Blur and Invulnerability do not reduce that damage.\n'
    + 'Resistance checks against the unit are made as usual.\n'
    + 'The unit loses Flying.' },
  shatter: MOM131_DESCRIPTION,
  vertigo: MOM131_DESCRIPTION,
  warpAttack: MOM131_DESCRIPTION,
  warpDefense: MOM131_DESCRIPTION,
});
const DESCRIPTION_FIELDS = Object.freeze(['tooltip', 'tooltipBefore', 'tooltipAfter', 'grants',
  'applies']);
function portedMoM131Controls(keys) {
  return keys.map(key => {
    const row = MOM131_CONTROLS.find(entry => entry.key === key);
    if (!row) throw new Error(`Control tables: MoM 1.31 has no row '${key}' to port.`);
    if (!Object.hasOwn(CP160_DESCRIPTIONS, key)) {
      throw new Error(`Control tables: CP 1.60 states no description for '${key}'.`);
    }
    const description = CP160_DESCRIPTIONS[key];
    if (description === MOM131_DESCRIPTION) return row;
    const rest = Object.fromEntries(Object.entries(row)
      .filter(([field]) => !DESCRIPTION_FIELDS.includes(field)));
    return Object.freeze({ ...rest, ...description });
  });
}
// MoM 1.31's Undead marker and request rows, by key, in its table's order.
const MOM131_REQUEST_KEYS = Object.freeze(MOM131_CONTROLS
  .filter(row => ['mutation', 'request', 'globalRequest'].includes(row.kind)).map(row => row.key));
const MOM_CP_CONTROLS = Object.freeze([
  ...portedMoM131Controls(['fireImmunity', 'stoningImmunity', 'missileImmunity',
    'illusionImmunity', 'magicImmunity', 'deathImmunity', 'poisonImmunity', 'weaponImmunity',
    'lucky', 'fear', 'immolation', 'largeShield', 'invisibility', 'createUndead', 'longRange',
    'nonCorporeal', 'flying', 'teleporting', 'merging', 'negateFirstStrike', 'armorPiercing',
    'firstStrike', 'illusion', 'dispelEvil', 'destruction', 'stoningTouch', 'deathTouch',
    'lifeSteal', 'poison', 'holyBonus', 'resistanceToAll', 'holyArms', 'charmOfLife', 'crusade',
    'warlordRetort', 'enchantment_holyBonus', 'enchantment_resistanceToAll', 'allyWindWalking',
    'wallOfFire', 'wallOfDarkness', 'heavenlyLight', 'cloudOfShadow',
    'eternalNightHeld', 'chaosSurgeHeld', 'nodeAura', 'rangedCheck', 'rangedDist', 'cityWalls']),
  // Flying Fortress, city enchantment index 8, which CP 1.60's `BU_Can_Melee_Across_City_Wall`
  // reads at battlefield +0x1586 (160:0x87D3C..0x87D6A; `native/click_admission.c`). MoM 1.31
  // reads it only in the movement map, so only CP 1.60 offers it.
  { key: 'flyingFortress', label: 'Flying Fortress', kind: 'global',
    tooltip: 'Units that neither fly nor teleport cannot make melee attacks from\n'
      + 'outside the city on units inside, or from inside on units outside.' },
  ...portedMoM131Controls(MOM131_REQUEST_KEYS),
  // No Overland defender row: card B's side is the strategic defender (CLAUDE.md, *Rulings*;
  // `dosCreatePreparationContext`, `dos_translate.js`).
]);
for (const key of Object.keys(CP160_DESCRIPTIONS)) {
  if (!MOM_CP_CONTROLS.some(row => row.key === key)) {
    throw new Error(`Control tables: CP 1.60 describes '${key}', which it does not port.`);
  }
}

// CoM 1's table. CoM 1 keeps 1.31's `unit_types` fields (`F449.1.com1-records.evidence.md`), and
// each innate and special-flag row states the bit the CoM 1 roster's label of that ability is
// (`Unit rosters/CoM 6.08 unit data.txt`, which agrees with `unit_types_com1.js` on every flag
// label, each one bit; `MoM binary analysis.md`, *CoM 1 Troll and Draconian rows*). The roster's
// "Automatic Damage" is Doom (`ATT_DOOM_DAMAGE`), and its Exorcise is the bit 1.31 names
// Dispel Evil (`ATT_DISPEL_EVIL`; `tools/parse_tweaker_unit_data.py`, COM_TOKEN_RENAMES). Caster
// is the one row of two bits, `USA_CASTER_20` and `USA_CASTER_40` (`mask`): `BU_Construct` stores
// a `mana_max` of 20 or 40 from them (com1:0x8EF45..0x8EF5B), and its readers on the click's path
// test only `mana_max != 0` (Supreme Light, com1:0x909F2; Focus Magic's +15, com1:0x8F7EF, which
// nothing on the path reads), so which bit a row carries changes no number. A roster card's
// control is marked where its row carries either bit, and a custom card that marks it states
// `USA_CASTER_20` (`dosTranslateCard`, dos_translate.js). Combat Summoned
// states that the unit was summoned during the combat (kind `summon`). The overland unit
// enchantments and the combat spells and enchantments are requests (`COM1_OVERLAND_ENCHANTMENTS`,
// `COM1_COMBAT_REQUESTS`), the conversions `COM1_CONVERSION_ROWS`; the wizard, received, ally and
// globals rows are `COM1_WIZARD_CONTROLS` and `COM1_GLOBALS`. The control set is the user's (2026-10-20): Lightning Resist, Cold
// Immunity and Charmed are dropped, and Supernatural, which has no attack effect in CoM 1, is not
// offered. Each row's description is `COM1_DESCRIPTIONS`' (`com1Described`).
// CoM 1's overland unit enchantments, each a request on its caster's own unit with its CoM 1
// SPELLDAT record (dos_records.js), in the request list's order: MOM131_CONTROLS' order (see its
// comment on the list) for the spells both versions offer, then CoM 1's own. Each record's
// eligibility makes it an overland cast (`request_is_overland`, `native/prepare.c`; CLAUDE.md,
// *Rulings*): the spells CoM 1's combat book also holds are cast overland, and Endurance, Blood
// Lust (a conversion, `COM1_CONVERSION_ROWS`), Land Linking, Focus Magic, Spell Lock, Holy Armor,
// Water Walking and Wind Walking can be cast only overland (eligibility 1). Each runs the overland
// cast routine's class-1/15 case and the writer (`OverlandCast_B29D4`, native/overland.c;
// `Reference docs/DOS reconstructed/F404.target-screen.evidence.md`, *CoM 1*).
const COM1_OVERLAND_ENCHANTMENTS = Object.freeze([
  ['enchantment_magicImmunity', 'Magic Immunity', SPELL_MAGIC_IMMUNITY],
  ['guardianWind', 'Guardian Wind', SPELL_GUARDIAN_WIND],
  ['flameBlade', 'Flame Blade', SPELL_FLAME_BLADE_COM1],
  ['enchantment_immolation', 'Immolation', SPELL_IMMOLATION],
  ['holyWeapon', 'Holy Weapon', SPELL_HOLY_WEAPON],
  ['trueSight', 'True Sight', SPELL_TRUE_SIGHT],
  ['resistMagic', 'Resist Magic', SPELL_RESIST_MAGIC],
  ['resistElements', 'Resist Elements', SPELL_RESIST_ELEMENTS],
  ['elementalArmor', 'Elemental Armor', SPELL_ELEMENTAL_ARMOR],
  ['bless', 'Bless', SPELL_BLESS],
  ['holyArmor', 'Holy Armor', SPELL_HOLY_ARMOR],
  ['invulnerability', 'Invulnerability', SPELL_INVULNERABILITY],
  ['ironSkin', 'Iron Skin', SPELL_IRON_SKIN],
  ['lionheart', 'Lionheart', SPELL_LIONHEART],
  ['heroism', 'Heroism', SPELL_HEROISM],
  ['enchantment_invisibility', 'Invisibility', SPELL_INVISIBILITY],
  ['enchantment_flying', 'Flight', SPELL_FLIGHT],
  ['enchantment_waterWalking', 'Water Walking', SPELL_WATER_WALKING],
  ['windWalking', 'Wind Walking', SPELL_WIND_WALKING],
  ['wraithForm', 'Wraith Form', SPELL_WRAITH_FORM_COM1],
  ['enchantment_fear', 'Cloak of Fear', SPELL_CLOAK_OF_FEAR],
  ['endurance', 'Endurance', SPELL_ENDURANCE],
  ['landLinking', 'Land Linking', SPELL_LAND_LINKING_COM1],
  ['focusMagic', 'Focus Magic', SPELL_FOCUS_MAGIC_COM1],
  ['spellLock', 'Spell Lock', SPELL_SPELL_LOCK],
].map(([key, label, spell]) => ({ key, label, kind: 'request',
  request: Object.freeze({ spell, beneficial: true }) })));
// CoM 1's marked conversions (`conversion`), in the order they are admitted (`controlConversionRows`):
// Chaos Channels' three outcomes, each an overland cast of record 93 whose `Random(3)` face the
// control states (`Apply_Chaos_Channels`, native/unitcalc.c; CoM 1's eligibility 1 makes it an
// overland cast only); the Undead marker, a persistent mutation as in MoM 1.31 (its CoM 1
// admission is `undead_marker_refusal`'s, native/prepare.c); Animated earlier, a unit Animate Dead
// returned in an earlier combat, whose stage makes the return's persistent stores (CLAUDE.md,
// *Rulings*; `animated_earlier`, native/prepare.c); and Blood Lust, an overland unit enchantment
// as `COM1_OVERLAND_ENCHANTMENTS`' rows are, whose request is its enchantment store and whose
// stage states the constructor's Undead store (`state_blood_lust_undead`, native/prepare.c).
const COM1_CONVERSION_ROWS = Object.freeze([
  ...[
    ['ccDefense', 'CC: +Defense', 3], ['ccFireBreath', 'CC: +Fire Breath', 2],
    ['ccFlight', 'CC: +Flight', 1],
  ].map(([key, label, draw]) => ({ key, label, kind: 'request', conversion: true,
    request: Object.freeze({ spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw }) })),
  { key: 'undead', label: 'Undead', kind: 'mutation', conversion: true, bits: UM_UNDEAD },
  { key: 'animatedEarlier', label: 'Animated earlier', kind: 'mutation', conversion: true,
    bits: UM_UNDEAD, animated: true },
  { key: 'bloodLust', label: 'Blood Lust', kind: 'request', conversion: true,
    request: Object.freeze({ spell: SPELL_BLOOD_LUST_COM1, beneficial: true }) },
]);
// CoM 1's combat unit spells, each a combat cast through the combat target screen and the
// resolver (`Combat_Spell_Target_Screen`, `Spell_Resolve`, native/combat_casts.c;
// F449.5e.com1-spell-resolution.evidence.md, *The control set's combat-castable spells*): the
// returns, Raise Dead and Animate Dead, on its caster's own unit, killed and returned (the combat
// stage's conversions, `run_combat_stage`, native/prepare.c; CLAUDE.md, *Rulings*, as F818
// proposes them); Haste, Mystic Surge, whose grant draws select its own bit, and Exaltation on
// its caster's own unit; the combat enchantments, class 10, which have no target screen and store
// their side's slot (`F402_Resolve_Combat_Enchantment`): a card's Prayer, High Prayer, Blur,
// Blazing March, Supreme Light and Mass Invisibility its own side's, cast by its own side, and the
// globals' Darkness and Warp Reality cast by player 0 (CLAUDE.md, *Rulings*), which CoM 1's
// battlefield routines read without a side test (F449.5b); and the curses, cast by the enemy, in
// MOM131_CONTROLS' order (see its comment on the curses), with Black Prayer after Webbed and Terror
// after it, neither rolling resistance: Terror's cast is its slot's store, and its cower roll is
// the preparation pass's, not the cast's (CLAUDE.md, *Rulings*: taken as resisted). The curses
// that roll one (`roll`) are those of the class-13/16 island, whose check is 1.31's bytes
// (`A32_apply_class_16_effect`), and Warp Creature, the class-5 case's check (com1:0x82D73). Terror's request is its slot's store, and the preparation
// pass's mark it states (`state_terror_mark`, native/prepare.c; CLAUDE.md, *Rulings*, as F818
// proposes it). Webbed states Web cast and its web
// destroyed since, as in MoM 1.31 (`state_destroyed_web`, native/combat_casts.c). A Warp Creature
// outcome states the `Random(3)` face its writer draws (CoM 1's writer is CP 1.60's,
// `Warp_Creature_Writer`). Record 0x66, Metal Fires' in 1.31, is Blazing March in CoM 1.
const COM1_COMBAT_REQUESTS = Object.freeze([
  { key: 'raiseDead', label: 'Raise Dead', spell: SPELL_RAISE_DEAD, beneficial: true },
  { key: 'animated', label: 'Animate Dead', spell: SPELL_ANIMATE_DEAD, beneficial: true },
  { key: 'haste', label: 'Haste', spell: SPELL_HASTE_COM1, beneficial: true },
  { key: 'mysticSurge', label: 'Mystic Surge', spell: SPELL_MYSTIC_SURGE_COM1, beneficial: true },
  { key: 'exaltation', label: 'Exaltation', spell: SPELL_EXALTATION_COM1, beneficial: true },
  { key: 'prayer', label: 'Prayer', spell: SPELL_PRAYER, beneficial: true },
  { key: 'highPrayer', label: 'High Prayer', spell: SPELL_HIGH_PRAYER, beneficial: true },
  { key: 'blur', label: 'Blur', spell: SPELL_BLUR_COM1, beneficial: true },
  { key: 'blazingMarch', label: 'Blazing March', spell: SPELL_METAL_FIRES, beneficial: true },
  { key: 'supremeLight', label: 'Supreme Light', spell: SPELL_SUPREME_LIGHT_COM1,
    beneficial: true },
  { key: 'massInvisibility', label: 'Mass Invisibility', spell: SPELL_MASS_INVISIBILITY,
    beneficial: true },
  { key: 'darkness', label: 'Darkness', spell: SPELL_DARKNESS, global: true },
  { key: 'warpReality', label: 'Warp Reality', spell: SPELL_WARP_REALITY_COM1, global: true },
  { key: 'webbed', label: 'Web', spell: SPELL_WEB, destroyedWeb: true },
  { key: 'blackPrayer', label: 'Black Prayer', spell: SPELL_BLACK_PRAYER },
  { key: 'terror', label: 'Terror', spell: SPELL_TERROR_COM1 },
  { key: 'mindStorm', label: 'Mind Storm', spell: SPELL_MIND_STORM },
  { key: 'warpResist', label: 'Warp Creature: Resistance', spell: SPELL_WARP_CREATURE, draw: 3,
    roll: true },
  { key: 'weakness', label: 'Weakness', spell: SPELL_WEAKNESS, roll: true },
  { key: 'blackSleep', label: 'Black Sleep', spell: SPELL_BLACK_SLEEP, roll: true },
  { key: 'shatter', label: 'Shatter', spell: SPELL_SHATTER, roll: true },
  { key: 'vertigo', label: 'Vertigo', spell: SPELL_VERTIGO, roll: true },
  { key: 'warpAttack', label: 'Warp Creature: Attack', spell: SPELL_WARP_CREATURE, draw: 1,
    roll: true },
  { key: 'warpDefense', label: 'Warp Creature: Defense', spell: SPELL_WARP_CREATURE, draw: 2,
    roll: true },
].map(({ key, label, spell, beneficial = false, draw, destroyedWeb, global, roll }) => (global
  ? { key, label, kind: 'globalRequest', request: Object.freeze({ spell, caster: 0 }) }
  : { key, label, kind: 'request', ...(beneficial ? {} : { curse: true }),
    ...(roll ? { resistanceRoll: true } : {}),
    request: Object.freeze({ spell, beneficial, ...(draw ? { draw } : {}),
      ...(destroyedWeb ? { destroyedWeb } : {}) }) })));
// CoM 1's other ported card controls: the owning wizard's globals (`Globals[]`, read by
// `BU_Construct`, `BU_Apply_Specials`, `BU_HitPoints` and `Calc_Unit_Level`, native/unitcalc.c)
// and retorts (`players[]` bytes: Warlord, read by `Calc_Unit_Level`; Tactician +0x67 and Guardian
// +0x6A, read by `BU_Apply_Battlefield_Effects`), stated on the card's owner; Eternal Night, which
// states that the card's owning wizard holds it (CLAUDE.md, *Rulings*, as F818 proposes it) and
// which every preparation reads for both sides (`perSide`; `dosHolderPlayers`, dos_translate.js);
// the received side maxima (CLAUDE.md, *Rulings*, as F818 proposes them); and the Ally has Wind
// Walking control.
const COM1_WIZARD_CONTROLS = Object.freeze([
  ...[
    ['holyArms', 'Holy Arms', OE_HOLY_ARMS],
    ['charmOfLife', 'Charm of Life', OE_CHARM_OF_LIFE],
    ['crusade', 'Crusade', OE_CRUSADE],
    ['survivalInstinct', 'Survival Instinct', OE_SURVIVAL_INSTINCT],
  ].map(([key, label, index]) => ({ key, label, kind: 'wizardGlobal', index })),
  ...[
    ['warlordRetort', 'Warlord retort', 'warlord'],
    ['tactician', 'Tactician retort', 'tactician'],
    ['guardian', 'Guardian retort', 'guardian'],
  ].map(([key, label, byte]) => ({ key, label, kind: 'retort', byte })),
  { key: 'eternalNight', label: 'Eternal Night', kind: 'perSide' },
  ...[
    ['enchantment_holyBonus', 'Received holy bonus', 'holy_bonus'],
    ['enchantment_resistanceToAll', 'Received res. to all', 'resistance_to_all'],
  ].map(([key, label, field]) => ({ key, label, kind: 'receivedBonus', field })),
  { key: 'allyWindWalking', label: 'Ally has Wind Walking', kind: 'ally',
    member: 'ally_wind_walking' },
]);
// CoM 1's globals-frame settings, each read by its field (`dosCreatePreparationContext`,
// dos_translate.js; native/translate.c): the attack's, the node aura, the city's walls and
// enchantments, Spell Ward one checkbox per realm (user, 2026-10-20), Chaos Surge as
// the count of its holders and Eternal Night as the count of holders other than the cards' owners
// (CLAUDE.md, *Rulings*, as F818 proposes them), the Bad Moon and Green Conjunction events,
// and the Overland defender control.
const COM1_GLOBALS = Object.freeze([
  ['rangedCheck', 'Ranged attack'], ['rangedDist', 'Ranged attack distance'],
  ['nodeAura', 'Node aura'], ['chaosSurge', 'Chaos Surge holders'],
  ['eternalNightOthers', 'Eternal Night, other holders'], ['badMoon', 'Bad Moon'],
  ['natureConjunction', 'Green Conjunction'], ['cityWalls', 'City walls'],
  ['wallOfFire', 'Wall of Fire'], ['wallOfDarkness', 'Wall of Darkness'],
  ['heavenlyLight', 'Heavenly Light'], ['cloudOfShadow', 'Cloud of Shadow'],
  ['flyingFortress', 'Flying Fortress'],
  ['spellWardLife', 'Spell Ward: Life'], ['spellWardDeath', 'Spell Ward: Death'],
  ['spellWardChaos', 'Spell Ward: Chaos'], ['spellWardNature', 'Spell Ward: Nature'],
  ['spellWardSorcery', 'Spell Ward: Sorcery'], ['strategicDefender', 'Overland defender'],
].map(([key, label]) => ({ key, label, kind: 'global' })));
// CoM 1's descriptions, one entry per offered row (`com1Described`). Each ported row's entry
// states what CoM 1's port runs: the `COM1` arms of the constructor family, the recompute and
// `Calc_Unit_Level` (native/unitcalc.c; F449.5a, F449.5b, F449.5c), of `Calc_Battlefield_Bonuses`,
// `FUN_9E8C0`, the preparation pass and `BU_UnitLoadToBattle` (native/combat_start.c; F399,
// *CoM 1*, F449.5h, F455.3, F457.3), of `Battle_Unit_Defense_Special`, `BU_ProcessAttack`,
// `BU_CauseFear` and `Check_Wall_Of_Fire_Attack` (native/attack_calls.c; F449.5d), of
// `Combat_Effective_Resistance` and `Battle_Unit_Heal` (native/shared_routines.c), of the click's
// tests (native/click_admission.c, native/plan.c; F449.3) and of the target screens and the
// resolver (native/combat_casts.c, native/overland.c; F404, *CoM 1*, F449.5e, F449.5f, F457.1,
// F457.2, F457.4), all under `Reference docs/DOS reconstructed/`. A curse's `resistance < N` is
// 10 less its `Spell_Resistance_Modifier` (`DOS_SPELL_ADJUSTMENTS_COM1`,
// native/engine_constants.h). The generic To hit's floor of 10% is `COM1_TOHIT_FLOOR`
// (com1:0x90B00). Where the helptext or the manual disagrees, the description states the binary
// (`Reference docs/Source discrepancies.md`).
const COM1_TOHIT_FLOOR_LINE = 'To hit does not drop below 10%.';
// The class-15 spells' targets, and Holy Arms': a unit whose type is below row 0x97, whatever
// its mutations and race (`OverlandCast_B29D4`, com1:0xB323A; `Combat_Spell_Target_Screen`,
// com1:0x8632D..0x8633B; `BU_Apply_Specials`, com1:0x8F16C).
const COM1_CLASS15_TARGETS_LINE =
  'Valid targets: normal units, including those made undead or Fantastic.';
const COM1_RETURN_ENCHANTMENTS_LINE = 'It keeps only the enchantments that can be cast in combat.';
const COM1_SPELL_WARD_TOOLTIP = realm => `${realm} units: −20% To hit, −3 defense and `
  + `−3 resistance.\n${COM1_TOHIT_FLOOR_LINE}`;
// The Overland defender's description, CoM 1's and CoM2's.
const OVERLAND_DEFENDER_TOOLTIP = 'The army defending overland; a city on the combat square belongs to it.';
const COM1_DESCRIPTIONS = Object.freeze({
  fireImmunity: { tooltip: '100 defense against Fire Breath, Immolation and Wall of Fire.' },
  stoningImmunity: { tooltip: 'Blocks Stoning Gaze and Stoning Touch.' },
  missileImmunity: { tooltip: '100 defense against missile attacks.' },
  illusionImmunity: { tooltip: 'Blocks Illusion and Invisibility.\n'
    + "The unit's attacks ignore Blur.\nBlocks Vertigo and Mind Storm.\n"
    + 'Can make ranged attacks through Wall of Darkness.' },
  magicImmunity: { tooltip: '100 defense against magical ranged and gaze attacks.\n'
    + 'Blocks Stoning Gaze, Death Gaze, Stoning Touch, Death Touch, Life Steal,\n'
    + "Exorcise, Destruction's resistance checks, Create Undead, Immolation and\n"
    + 'Wall of Fire.\n'
    + 'Blocks Weakness, Black Sleep, Shatter, Warp Creature, Vertigo,\n'
    + 'Mind Storm and Cause Fear.' },
  deathImmunity: { tooltip: 'Blocks Death Gaze, Death Touch, Life Steal, Create Undead and '
    + 'Cause Fear.\nBlocks Black Sleep.' },
  poisonImmunity: { tooltip: 'Blocks Poison Touch.' },
  weaponImmunity: { tooltip: '+8 defense against melee, thrown, missile and boulder attacks from '
    + 'units\nwithout magical weapons.\nFantastic units have magical weapons.' },
  lucky: { tooltip: '+10% To hit, +10% To block and +1 resistance.' },
  fear: { tooltip: 'In melee, each opposing figure makes a resistance check vs Death at −3;\n'
    + 'each failure keeps that figure from attacking.\n'
    + 'CoM 6.08 bug: figures killed in earlier phases also make the checks.' },
  immolation: { tooltip: "Each of the unit's melee attacks also makes a strength-10 attack at 30%\n"
    + 'To hit on every opposing figure; no figure takes more than its HP.\n'
    + 'CoM 6.08 bug: Immolation also strikes figures killed in earlier phases.' },
  largeShield: { tooltip: '+3 defense, except against melee.' },
  invisibility: { tooltip: 'Opponents cannot target the unit with ranged attacks from more than\n'
    + '1 square away.\nEach hit scored on the unit has a 20% chance to be negated.\n'
    + 'Does not apply to Immolation or Wall of Fire.' },
  createUndead: { tooltip: "Damage from the unit's hits and Poison Touch is undeath damage." },
  longRange: { tooltip: "The unit's missile and boulder attacks lose at most 10% To hit to "
    + 'distance.' },
  nonCorporeal: { tooltip: 'Can take part in water combat.' },
  negateFirstStrike: { tooltip: 'Blocks First Strike.' },
  flying: { tooltip: MOM131_FLYING_TOOLTIP },
  teleporting: { tooltip: 'Blocks Wall of Fire.' },
  merging: { tooltip: 'Blocks Wall of Fire.' },
  armorPiercing: { tooltip: "The unit's attacks halve the target's defense, rounded down." },
  firstStrike: { tooltip: 'When the unit attacks in melee, it strikes before the counterattack,\n'
    + 'and figures it kills do not counterattack.\n'
    + 'No effect on a target whose front figure has 25 HP or more left.' },
  doom: { tooltip: "Each attacking figure deals half its attack's strength, rounded down, as\n"
    + 'damage: no To hit or defense rolls.\n'
    + 'Blur, Invisibility and Invulnerability do not reduce that damage.' },
  destruction: { tooltip: 'Each attacking figure forces a resistance check vs Chaos;\n'
    + 'each failure deals 100 irrecoverable damage.\n'
    + 'Each attacking figure deals at least (hits scored − 5) / 2 damage, rounded\n'
    + 'down, unless the target has 100 defense against the attack.\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  illusion: { tooltip: "The target has defense 0 against the unit's attacks." },
  combatSummoned: { tooltip: "The unit was summoned during the combat: the card's Level and "
    + 'Weapon\nare ignored, and the unit has magical weapons.\n'
    + 'Paladins become Life units, and Centaurs and Catapults Nature units.\n'
    + 'Catapults get Magic weapons.\n'
    + 'A Demon gets Death Touch and Life Steal at −4 and loses its mana, unless\n'
    + 'Demon: Caster type is marked.\n'
    + 'Spells that can be cast only overland have no effect on the unit.' },
  demonNoGrant: { tooltip: 'Only for a Combat Summoned Demon.\n'
    + "The Demon's summoning did not give it Death Touch or Life Steal, and it\n"
    + 'keeps its mana.' },

  enchantment_magicImmunity: {
    tooltipBefore: 'Valid targets: units without innate Magic Immunity.',
    grants: ['magicImmunity'], tooltipAfter: 'Supersedes Resist Magic.' },
  guardianWind: { grants: ['missileImmunity'] },
  flameBlade: { tooltip: `${COM1_CLASS15_TARGETS_LINE}\n`
    + '+3 melee and +2 missile strength.\nGives magical weapons.' },
  enchantment_immolation: { tooltipBefore: 'Valid targets: units without innate Immolation.',
    grants: ['immolation'] },
  holyWeapon: { tooltip: `${COM1_CLASS15_TARGETS_LINE}\n`
    + '+10% To hit for melee, thrown, missile and boulder attacks.\nGives magical weapons.' },
  trueSight: { tooltipBefore: 'Valid targets: units without innate Illusion Immunity.',
    grants: ['illusionImmunity'] },
  resistMagic: { tooltip: '+5 resistance, except against Poison Touch.' },
  resistElements: { tooltip: '+4 defense against magical ranged, breath and gaze attacks, '
    + 'Immolation\nand Wall of Fire.\n+4 resistance vs Nature.' },
  elementalArmor: { tooltip: '+12 defense against magical ranged, breath and gaze attacks, '
    + 'Immolation\nand Wall of Fire.' },
  bless: { tooltip: '+5 defense against Chaos and Death breath and gaze attacks.\n'
    + '+5 resistance vs Chaos and Death.' },
  holyArmor: { tooltip: `${COM1_CLASS15_TARGETS_LINE}\n`
    + '+2 defense; a unit with more than 5 defense gets +10% To block instead.' },
  invulnerability: { grants: ['weaponImmunity'],
    tooltipAfter: "Each attacking figure deals 2 less damage to each of the unit's figures\n"
      + 'it reaches.' },
  ironSkin: { tooltip: '+5 defense.' },
  lionheart: { tooltip: '+3 melee, missile and boulder strength.\n+3 resistance.\n'
    + '+HP: 8 divided by the figure count, rounded down.' },
  heroism: { tooltip: `${COM1_CLASS15_TARGETS_LINE}\nExperience level of at least Elite.` },
  enchantment_invisibility: { tooltipBefore: 'Valid targets: units without innate Invisibility.',
    grants: ['invisibility'] },
  enchantment_flying: { grants: ['flying'] },
  enchantment_waterWalking: { tooltip: 'Can take part in water combat.' },
  windWalking: { tooltip: 'Valid targets: units without innate Wind Walking.\n'
    + 'Can take part in water combat.' },
  wraithForm: { grants: ['nonCorporeal', 'weaponImmunity'],
    tooltipAfter: 'Gives magical weapons.' },
  enchantment_fear: { tooltipBefore: 'Valid targets: units without innate Cause Fear.',
    grants: ['fear'] },
  endurance: { tooltip: '+2 defense.' },
  bloodLust: { tooltipBefore: 'Doubles melee strength against normal units.\n'
    + 'The unit becomes undead: a Fantastic Death unit.',
    grants: ['deathImmunity', 'illusionImmunity'] },
  landLinking: { tooltip: 'Fantastic units: +2 melee (even without a melee attack), breath and gaze\n'
    + 'strength, and +2 defense.' },
  focusMagic: { tooltip: 'Magical ranged, breath and gaze attacks: +3 strength.\n'
    + 'A unit with none gets a Sorcery magical ranged attack in place of its\n'
    + "missile, boulder or thrown attack, at that attack's strength, at least 3.\n"
    + 'Weapon quality does not raise it.' },
  spellLock: { tooltip: 'Blocks Exorcise.' },

  undead: { tooltipBefore: 'Valid targets: units not Combat Summoned.\n'
    + 'Makes the unit a Fantastic Death unit.', grants: ['deathImmunity', 'illusionImmunity'] },
  // A Grants line naming three abilities passes a line's 75 characters, so it is written out.
  animatedEarlier: { tooltip: 'Valid targets: units that are not undead, heroes or Combat '
    + 'Summoned.\n'
    + 'Animate Dead returned the unit in an earlier combat.\n'
    + 'The unit is undead: a Fantastic Death unit.\n'
    + '+1 melee, ranged, thrown, breath and gaze strength.\n'
    + '+1 defense and +10% To hit.\n'
    + 'Grants Weapon Immunity, Death Immunity and Illusion Immunity (see ability\n'
    + 'tooltips).\n'
    + 'Crusade gives the unit no level.\n'
    + 'Loses Orihalcon.' },
  ccDefense: { tooltip: 'Valid targets: normal units without a Chaos Channels outcome.\n'
    + '+3 defense.\nThe unit becomes a Fantastic Chaos unit.' },
  ccFireBreath: { tooltip: 'Valid targets: normal units without a Chaos Channels outcome, and\n'
    + 'with no ranged or thrown attack.\nGives a strength-4 Fire Breath attack.\n'
    + 'The unit becomes a Fantastic Chaos unit.\nLevel does not raise the breath.' },
  ccFlight: { tooltipBefore: 'Valid targets: normal units without innate Flying, and without a '
    + 'Chaos\nChannels outcome.\nThe unit becomes a Fantastic Chaos unit.',
    grants: ['flying'] },

  raiseDead: { tooltip: 'Valid targets: normal units.\n'
    + 'The unit died earlier in the combat and was returned.\n'
    + "The unit's race becomes Fantastic, no realm.\n"
    + COM1_RETURN_ENCHANTMENTS_LINE },
  // A Grants line naming three abilities passes a line's 75 characters, so it is written out.
  animated: { tooltip: 'Valid targets: units that are not undead, heroes or Combat Summoned.\n'
    + 'The unit died earlier in the combat and returns undead: a Fantastic Death\nunit.\n'
    + "The unit keeps the level it had before it died, Crusade's included.\n"
    + '+1 melee, ranged, thrown, breath and gaze strength.\n'
    + '+1 defense and +10% To hit.\n'
    + 'Grants Weapon Immunity, Death Immunity and Illusion Immunity (see ability\n'
    + 'tooltips).\n' + COM1_RETURN_ENCHANTMENTS_LINE },
  haste: { tooltip: "Repeats the unit's ranged, thrown, breath and melee attacks, but not its\n"
    + 'counterattack.' },
  mysticSurge: { tooltip: "The unit's attacks give the target −10% To block.\n"
    + "+2 defense and −2 resistance.\nThe unit's race becomes Fantastic, no realm.\n"
    + 'Gives magical weapons.\n'
    + 'Mark any random extra enchantments it got with their own controls.' },
  exaltation: { tooltip: 'Valid targets: units that are not undead, Zombies, Skeletons, raised or\n'
    + 'Mystic Surged.\n'
    + 'Each figure gets extra HP: 8 divided by the figure count, rounded down.' },
  prayer: { tooltip: '+10% To hit, +10% To block and +1 resistance.' },
  highPrayer: { tooltip: '+2 melee, +2 defense, +3 resistance, +10% To hit and +10% To block.\n'
    + 'Supersedes Prayer.' },
  blur: { tooltip: 'Each hit scored on the unit has a 20% chance to be negated, or 30% with\n'
    + 'Invisibility.\nDoes not apply to Immolation or Wall of Fire.' },
  blazingMarch: { tooltip: '+3 melee and missile strength.\nGives magical weapons.' },
  supremeLight: { tooltip: 'Units with a magical ranged attack or mana, Life units and units '
    + 'with\nFocus Magic:\n+2 melee (even without a melee attack), ranged, thrown, breath '
    + 'and gaze\nstrength.\n'
    + '+1 defense per 3 resistance, rounded toward zero.' },
  massInvisibility: { grants: ['invisibility'] },
  darkness: { tooltip: 'Death units: +1 melee, ranged, thrown, breath and gaze strength,\n'
    + '+1 defense and +1 resistance.\n'
    + 'Life units: −1 melee, ranged, thrown, breath and gaze strength,\n'
    + '−1 defense and −1 resistance.' },
  warpReality: { tooltip: `Non-Chaos units: −20% To hit.\n${COM1_TOHIT_FLOOR_LINE}` },
  webbed: { tooltip: 'Valid targets: units without Non-Corporeal.\n'
    + 'The unit cannot fly, but can still take part in water combat.' },
  blackPrayer: { tooltip: '−1 melee, ranged, thrown, breath and gaze strength.\n'
    + '−1 defense and −2 resistance.' },
  terror: { tooltip: `−10% To hit.\n${COM1_TOHIT_FLOOR_LINE}` },
  mindStorm: { tooltip: '−3 melee and −5 ranged, thrown, breath and gaze strength.\n'
    + '−5 defense and −5 resistance.' },
  warpResist: { tooltip: 'Valid targets: resistance < 15.\n'
    + 'Sets resistance to 0.' },
  weakness: { tooltip: 'Valid targets: resistance < 17.\n−3 melee, ranged and thrown strength.' },
  blackSleep: { tooltip: 'Valid targets: resistance < 12.\n'
    + 'Cannot attack or counterattack, gaze attacks included.\n'
    + 'Attacks on the unit hit automatically at full strength: no To hit or\n'
    + 'defense rolls.\n'
    + 'Blur, Invisibility and Invulnerability do not reduce that damage.\n'
    + 'Resistance checks against the unit are made as usual.\n'
    + 'The unit loses Flying.' },
  shatter: { tooltip: 'Valid targets: normal units with resistance < 12.\n'
    + 'Melee, ranged, thrown, breath and gaze strength above 1 becomes 1.' },
  vertigo: { tooltip: 'Valid targets: resistance < 14.\n−30% To hit and −10% To block.\n'
    + COM1_TOHIT_FLOOR_LINE },
  warpAttack: { tooltip: 'Valid targets: resistance < 15.\n'
    + 'Halves melee, ranged, thrown, breath and gaze strength, rounded down.' },
  warpDefense: { tooltip: 'Valid targets: resistance < 15.\n'
    + 'Divides defense by 3, rounded toward zero.' },

  holyArms: { tooltipBefore: COM1_CLASS15_TARGETS_LINE, grants: ['holyWeapon'] },
  charmOfLife: { tooltip: '+25% HP, rounded down; at least +1 HP.' },
  crusade: { tooltip: '+1 level for normal units other than undead ones.\n'
    + 'CoM 6.08 bug: with Heroism, an undead unit below Elite still gets\n'
    + "Crusade's level." },
  survivalInstinct: { tooltip: 'Fantastic units: +10% To hit, +1 defense and +2 resistance.' },
  warlordRetort: { tooltip: '+1 level for normal units, undead ones included.' },
  tactician: { tooltip: '+1 defense.' },
  guardian: { tooltip: 'When this army defends its city: +10% To hit, +10% To block and\n'
    + '+1 resistance.' },
  eternalNight: { tooltip: 'Applies Darkness (see Darkness tooltip).\n'
    + 'Does not stack with Darkness.\n'
    + 'Non-Death units of the other army: −1 resistance.' },
  enchantment_holyBonus: { tooltip: 'The strongest Holy Bonus among the other units of this army\n'
    + '(see Holy bonus tooltip).' },
  enchantment_resistanceToAll: { tooltip: 'The strongest Resistance to All or Prayermaster among '
    + 'the other units of\nthis army (see Res. to all tooltip).' },
  allyWindWalking: { tooltip: 'Another unit of this army has Wind Walking: the unit can take '
    + 'part in\nwater combat.' },

  rangedCheck: { tooltip: 'At distance 1, the game makes a ranged click a melee attack when ranged\n'
    + 'strength is at most half the melee strength, or the target is immune to\n'
    + 'the ranged attack.' },
  rangedDist: { tooltip: "The ranged attack's distance in squares; adjacent units are 1 apart.\n"
    + 'Missile and boulder attacks: −10% To hit per full 4 squares of distance.' },
  nodeAura: { tooltip: "Units of the node's realm: +2 melee (even without a melee attack),\n"
    + 'ranged, thrown, breath and gaze strength, +2 defense and +2 resistance.' },
  chaosSurge: { tooltip: 'The number of wizards holding Chaos Surge, N. With N above 0, Chaos\n'
    + 'units get +(N+2) melee, +(N+1) ranged, thrown, breath and gaze\n'
    + 'strength, and +(N+1) resistance.' },
  eternalNightOthers: { tooltip: "Wizards other than the two armies' owners that hold Eternal "
    + 'Night.\nApplies Darkness (see Darkness tooltip) when above 0.\n'
    + 'Does not stack with Darkness.\n'
    + 'Non-Death units: −1 resistance per holder.' },
  badMoon: { tooltip: 'All units: −2 resistance.' },
  natureConjunction: { tooltip: 'Fantastic units other than Death units: +2 defense and +2 '
    + 'resistance.' },
  cityWalls: { tooltip: 'Units inside the city get +3 defense against attacks from outside it,\n'
    + 'or +1 on a damaged wall square.\n'
    + 'Illusion and Armor Piercing do not reduce this bonus.\n'
    + 'Does not apply to Immolation.' },
  wallOfFire: { tooltip: 'When a unit of the attacking army outside the city makes a melee '
    + 'attack\non a unit inside, each of its figures takes a strength-10 attack at 30%\n'
    + 'To hit; no figure takes more damage than its HP.' },
  wallOfDarkness: { tooltip: 'Units outside the city cannot make ranged attacks on units '
    + 'inside.' },
  heavenlyLight: { tooltip: "Units of the city's army: +1 melee, ranged, thrown, breath and "
    + 'gaze\nstrength, +1 defense and +1 resistance.\n'
    + 'Normal units with Normal weapons: +10% To hit for melee, thrown, missile\n'
    + 'and boulder attacks.\nGives magical weapons.\n'
    + "Also stands for a node melded by the defenders' Guardian Spirit: same\n"
    + 'bonus, and the combat counts as a city combat.' },
  cloudOfShadow: { tooltip: 'Applies Darkness (see Darkness tooltip).\n'
    + 'The attacking army: Black Prayer and Terror (see their tooltips).\n'
    + 'Does not stack with Darkness, Black Prayer or Terror.' },
  flyingFortress: { tooltip: 'Units that neither fly nor teleport cannot make melee attacks '
    + 'from\noutside the city on units inside, or from inside on units outside.\n'
    + "Grants Flying to the units of the city's army (see ability tooltip)." },
  spellWardNature: { tooltip: COM1_SPELL_WARD_TOOLTIP('Nature') },
  spellWardSorcery: { tooltip: COM1_SPELL_WARD_TOOLTIP('Sorcery') },
  spellWardChaos: { tooltip: COM1_SPELL_WARD_TOOLTIP('Chaos') },
  spellWardLife: { tooltip: COM1_SPELL_WARD_TOOLTIP('Life') },
  spellWardDeath: { tooltip: COM1_SPELL_WARD_TOOLTIP('Death') },
  strategicDefender: { tooltip: OVERLAND_DEFENDER_TOOLTIP },

  stoningTouch: { tooltip: 'Each attacking figure forces a resistance check vs Nature at −X;\n'
    + 'each failure destroys one figure (irrecoverable damage).\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  deathTouch: { tooltip: 'Each attacking figure forces a resistance check vs Death at −X;\n'
    + 'each failure destroys one figure (regular damage).\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  lifeSteal: { tooltip: 'Each attacking figure forces a resistance check vs Death at −X;\n'
    + 'each failure deals 1 undeath damage per point the check fails by.\n'
    + 'The unit heals as much damage as Life Steal deals; healing beyond its\n'
    + 'full HP becomes extra HP, divided among its figures.\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  poison: { tooltip: 'Each attacking figure forces X resistance checks at −1;\n'
    + 'each failure deals 1 damage.\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
  holyBonus: { tooltip: '+X melee, ranged, thrown, breath and gaze strength, +X defense and\n'
    + '+X resistance.\nOnly the army\'s highest value is applied\n'
    + '(see Received holy bonus tooltip).' },
  resistanceToAll: { tooltip: "+X resistance.\nOnly the army's highest value is applied\n"
    + '(see Received res. to all tooltip).' },
  caster: { tooltip: 'The unit has mana (see Supreme Light tooltip).' },
  exorcise: { tooltip: 'Against Fantastic units, each attacking figure forces a resistance check '
    + 'vs\nLife at −3; each failure destroys one figure (irrecoverable damage).\n'
    + 'The check is at −6 against undead units.\n'
    + "Also applies to the unit's ranged, thrown, breath and gaze attacks." },
});
// A CoM 1 row with its description.
function com1Described(row) {
  if (!Object.hasOwn(COM1_DESCRIPTIONS, row.key)) {
    throw new Error(`Control tables: CoM 1 states no description for '${row.key}'.`);
  }
  return Object.freeze({ ...row, ...COM1_DESCRIPTIONS[row.key] });
}
const COM1_CONTROLS = Object.freeze([
  ...[
    ['fireImmunity', 'Fire Immunity', 'Attribs_1', USA_IMMUNITY_FIRE],
    ['stoningImmunity', 'Stoning Immunity', 'Attribs_1', USA_IMMUNITY_STONING],
    ['missileImmunity', 'Missile Immunity', 'Attribs_1', USA_IMMUNITY_MISSILES],
    ['illusionImmunity', 'Illusion Immunity', 'Attribs_1', USA_IMMUNITY_ILLUSION],
    ['magicImmunity', 'Magic Immunity', 'Attribs_1', USA_IMMUNITY_MAGIC],
    ['deathImmunity', 'Death Immunity', 'Attribs_1', USA_IMMUNITY_DEATH],
    ['poisonImmunity', 'Poison Immunity', 'Attribs_1', USA_IMMUNITY_POISON],
    ['weaponImmunity', 'Weapon Immunity', 'Attribs_1', USA_IMMUNITY_WEAPON],
    ['lucky', 'Lucky', 'Attribs_1', USA_LUCKY],
    ['fear', 'Cause Fear', 'Attribs_2', USA2_CAUSE_FEAR],
    ['immolation', 'Immolation', 'Attribs_2', USA2_IMMOLATION],
    ['largeShield', 'Large Shield', 'Abilities', UA_LARGE_SHIELD],
    ['invisibility', 'Invisibility', 'Abilities', UA_INVISIBILITY],
    ['createUndead', 'Create Undead', 'Abilities', UA_CREATE_UNDEAD],
    ['longRange', 'Long Range', 'Abilities', UA_LONG_RANGE],
    ['nonCorporeal', 'Non-Corporeal', 'Abilities', UA_NONCORPOREAL],
    ['negateFirstStrike', 'Negate First Strike', 'Abilities', UA_NEGATE_FIRST_STRIKE],
    ['flying', 'Flying', 'Move_Flags', MV_FLYING],
    ['teleporting', 'Teleporting', 'Move_Flags', MV_TELEPORT],
    ['merging', 'Merging', 'Move_Flags', MV_MERGING],
    ['armorPiercing', 'Armor Piercing', 'attack_attributes', ATT_ARMOR_PIERCING],
    ['firstStrike', 'First Strike', 'attack_attributes', ATT_FIRST_STRIKE],
    ['doom', 'Doom', 'attack_attributes', ATT_DOOM_DAMAGE],
    ['destruction', 'Destruction', 'attack_attributes', ATT_DESTRUCTION],
    ['illusion', 'Illusion', 'attack_attributes', ATT_ILLUSIONARY],
    ['exorcise', 'Exorcise', 'attack_attributes', ATT_DISPEL_EVIL],
  ].map(([key, label, field, bit]) => ({ key, label, kind: 'innate', bit: [field, bit] })),
  { key: 'caster', label: 'Caster', kind: 'innate', bit: ['Attribs_1', USA_CASTER_20],
    mask: USA_CASTER_MASK },
  // The combat-summon loader's conversions (`BU_UnitLoadToBattle`, `native/combat_start.c`), and
  // the face of its Demon's `Random(4)` (com1:0x75D27): marked, a face other than 1, which
  // withholds the grant; unmarked, 1, which gives it (CLAUDE.md, *Rulings*, as F818 proposes it:
  // the card states the drawn outcome). It moves no number on a unit the loader does not load as a
  // Demon below battle slot 0x13.
  { key: 'combatSummoned', label: 'Combat Summoned', kind: 'summon', member: 'combat_summoned' },
  { key: 'demonNoGrant', label: 'Demon: Caster type', kind: 'summon', member: 'demon_lost_draw' },
  ...COM1_OVERLAND_ENCHANTMENTS,
  ...COM1_CONVERSION_ROWS,
  ...COM1_COMBAT_REQUESTS,
  ...COM1_WIZARD_CONTROLS,
  ...COM1_GLOBALS,
  ...[
    ['stoningTouch', 'Stoning Touch', ATT_STONING_TOUCH],
    ['deathTouch', 'Death Touch', ATT_DEATH_TOUCH],
    ['lifeSteal', 'Life Steal', ATT_LIFE_STEAL],
  ].map(([key, label, bit]) => ({ key, label, kind: 'specialFlag',
    bit: ['attack_attributes', bit] })),
  ...[
    ['poison', 'Poison Touch', 'attack_attributes', ATT_POISON],
    ['holyBonus', 'Holy bonus', 'Attribs_2', BU_ATTRIBS2_HOLY_BONUS],
    ['resistanceToAll', 'Res. to all', 'Attribs_2', BU_ATTRIBS2_RESIST_ALL],
  ].map(([key, label, field, bit]) => ({ key, label, kind: 'specialFlag', bit: [field, bit],
    positiveOnly: true })),
].map(com1Described));
for (const key of Object.keys(COM1_DESCRIPTIONS)) {
  if (!COM1_CONTROLS.some(row => row.key === key)) {
    throw new Error(`Control tables: CoM 1 describes '${key}', which it does not offer.`);
  }
}

// CoM2's table, the control set the user decided (2026-10-25; `TASKS.md`, *CoM2 control set*).
// Each row's kind is what the Caster translation reads it as (`casterTranslateCard`,
// caster_translate.js), which refuses a marked control its support table does not execute:
//   - unitsIni, an ability, from a roster card's template row or a custom card's `UNITS.INI`
//     section;
//   - summon, Combat Summoned and its Lesser Demon sub-control (`casterCardSummon`);
//   - request and globalRequest, a cast of the request list (`COM2_REQUESTS`), on the card or in
//     the globals frame, and mutation, the Undead marker, a stage of that list;
//   - wizardGlobal, retort, perSide, receivedBonus, ally and global, engine state the translation
//     states from the row's own fields.
// CoM2's stat scripts do not run (`UnitCalc.CAS` begins with
// `HALT`), so the compiled `RecalculateUnits` (native/caster/recalculate.c; `Reference
// docs/Caster binary/Units.RecalculateUnits.pas`) decides each row's stats:
//   - wizardGlobal, `index` the owning wizard's `GlobalEnchantments[index]` (MASTER.CAS's `GE…`
//     ids), each read off `Wizards[U.owner]`: Holy Arms (20), Charm of Life (22), Crusade (18),
//     Survival Instinct (24), Wind Mastery (27), Reinforce Magic (29) and Inner Power (33);
//   - retort, `index` the owning wizard's `Retorts[index]` (MASTER.CAS's retort ids): Warlord (4),
//     Tactician (6) and Guardian (8, read off the strategic defender's wizard with a combat city);
//   - perSide, `index` as wizardGlobal: a global the card's original side's wizard holds whose
//     effect reaches the other card's units too (CLAUDE.md, *Rulings*), Eternal Night (1, read
//     for every player) and Ruler of Underworld (30, King of the Underworld: the owner's own in
//     combat, every other player's in `ApplyMagicWeapons`, :612–625);
//   - receivedBonus, `field`: the aura the stated contribution enters `BuildAuraTable`'s table
//     as (CLAUDE.md, *Rulings*), Holy Bonus (`holy_bonus`, kind 1) and Prayermaster
//     (`resistance_to_all`, kind 3) (`AddtoAuraTable`, :2753–2767);
//   - global: the globals frame's settings, read by their fields
//     (`casterCreatePreparationContext`, caster_translate.js): the Ranged attack and its
//     distance, which the click reads; the node aura; Chaos Surge and Blazing Eyes, counted over
//     every player (:1821–1845, :1887–1898); Eternal Night and Ruler of Underworld held by
//     players who own neither card's side; Bad Moon, Good Moon, Nature Conjunction and Chaos
//     Conjunction, `GD.Events[5]`, `[4]`, `[3]` and `[2]`; and the combat city's settings and the
//     Overland defender (below).
// Dropped (the control set): Charmed and the five hero auras. Not
// offered (CLAUDE.md, *Purpose and scope*): Stone Skin, which CoM2 does not define, and the spells
// the control set lists. Each row's description is `COM2_DESCRIPTIONS`' (`com2Described`).
//
// CoM2's descriptions, one entry per offered row. Each states what the Caster port runs: the
// recalculation (native/caster/recalculate.c); `ApplyAttack`, `EffectiveDefense`,
// `GetEffectiveResistance`, `RangedPenalty` and `DamageSpell` (native/caster/apply_attack.c),
// the figure loop and `DefenseRoll` (native/caster/frontier_steps.c), `Dealdamage` and
// `Combatheal` (native/caster/frontier_state.c); the click's admission and its
// `PerformRangedAttack` and `PerformMeleeAttack` plans (native/caster/click.c); the combat start
// and `CombatEndTurn` (native/caster/combat_start.c); and the casts' screens and effects
// (native/caster/spelltargeting.c, combat_spells.c, spelleffect.c, spells.c, requests.c), each
// citing its reconstruction under `Reference docs/Caster binary/`. A rider's X is its `UNITS.INI`
// value, the save modifier its resistance check adds (`ResistanceRoll`), or for Poison its number
// of checks and for Doom Gaze its strength. A curse's `resistance < N` is 10 less the spell's
// save modifier (`GetSpellSaveModifier`: `spells.ini`'s savepen; Mislead's halved count of the
// caster's Fantastic units is 0, a side holding one card's unit): `ResistanceRoll_cast`
// (combat_spells.c) refuses a cast whose threshold no die passes. A group-15 spell's normal-unit
// test reads the persistent record, which only Destiny of the conversions makes Fantastic
// (`ValidUnitSpellTarget`, $0053DCC5; $0059A3E3), and a group-16 curse's the calculated one
// ($0053DD20). The suspected game bugs are `Reference docs/CoM2 apparent bugs.md`'s. Where the
// helptext disagrees, the description states the binary (`Reference docs/Source
// discrepancies.md`).
const COM2_VERSION_NAME = 'CoM2 1.05.11';
const COM2_TOHIT_FLOOR_LINE = 'To hit does not drop below 10%.';
const COM2_GROUP15_TARGETS_LINE =
  'Valid targets: normal units, including those made undead or Fantastic.';
const COM2_RIDER_DELIVERY_LINE = "Also applies to the unit's ranged, thrown and breath attacks.";
const COM2_GAZE_BACK_LINE = 'The unit also gazes at a unit that attacks it in melee.';
const COM2_CHAOS_UNDEAD_LINE = 'An undead unit with this outcome is both a Chaos and a Death unit.';
const COM2_LEVEL_TOOLTIP = '+1 level for normal units, including those made undead or Fantastic\n'
  + '(except by Destiny).';
const COM2_DARKNESS_TWICE_LINES = 'Applies Darkness (see Darkness tooltip); Death units get its bonus twice,\n'
  + 'except to resistance.\n'
  + 'Does not stack with Darkness.';
const COM2_SPELL_WARD_TOOLTIP = realm => `${realm} units of both armies: −20% To hit, −3 defense `
  + `and −3 resistance.\n${COM2_TOHIT_FLOOR_LINE}`;
const COM2_DESCRIPTIONS = Object.freeze({
  // The gazes, made in `PerformMeleeAttack` alone, the attacker's and then the target's back at
  // it ($005B3757..$005B396B); a Death or Stoning Gaze has no strength, and its kills are
  // `HpPerFigure` each, Death's regular and Stoning's irrecoverable (`ApplyAttack`,
  // $005B2568..$005B275B); a Doom Gaze is one figure's full Doom (`figs` 1, $005B1F9F).
  stoningGaze: { tooltip: 'In melee, each opposing figure makes a resistance check vs Nature at X;\n'
    + 'each failure destroys one figure (irrecoverable damage).\n'
    + COM2_GAZE_BACK_LINE },
  deathGaze: { tooltip: 'In melee, each opposing figure makes a resistance check vs Death at X;\n'
    + 'each failure destroys one figure (regular damage).\n' + COM2_GAZE_BACK_LINE },
  doomGaze: { tooltip: 'In melee, deals X damage to the target: no To hit or defense rolls.\n'
    + 'Blur, Invisibility and Invulnerability do not reduce that damage.\n'
    + COM2_GAZE_BACK_LINE },
  // The riders of `attackflags`, merged into every call but a gaze's ($005B2994..$005B2E6D).
  stoningTouch: { tooltip: 'Each attacking figure forces a resistance check vs Nature at X;\n'
    + 'each failure destroys one figure (irrecoverable damage).\n'
    + COM2_RIDER_DELIVERY_LINE },
  deathTouch: { tooltip: 'Each attacking figure forces a resistance check vs Death at X;\n'
    + 'each failure destroys one figure (regular damage).\n' + COM2_RIDER_DELIVERY_LINE },
  lifeSteal: { tooltip: 'Each attacking figure forces a resistance check vs Death at X;\n'
    + 'each failure deals 1 undeath damage per point the check fails by.\n'
    + 'The unit heals the damage Life Steal deals, except irrecoverable damage.\n'
    + 'Healing left over becomes extra HP for its living figures, rounded down.\n' + COM2_RIDER_DELIVERY_LINE },
  poison: { tooltip: 'Each attacking figure forces X resistance checks at −1;\n'
    + 'each failure deals 1 damage.\n' + COM2_RIDER_DELIVERY_LINE },
  exorcise: { tooltip: 'Against Fantastic units, each attacking figure forces a resistance check '
    + 'vs\nLife at X, or at X − 3 against undead units;\n'
    + 'each failure destroys one figure (irrecoverable damage).\n' + COM2_RIDER_DELIVERY_LINE },
  // Destruction's failure assigns 150 to the call's irrecoverable result ($005B2DC2).
  destruction: { tooltip: 'Each attacking figure forces a resistance check vs Chaos at X;\n'
    + 'if any fails, the attack deals 150 irrecoverable damage.\n'
    + COM2_RIDER_DELIVERY_LINE },
  // The auras of `BuildAuraTable` and the second loop (Holy Bonus, kind 1; Prayermaster, 3).
  holyBonus: { tooltip: '+X melee and ranged strength, +X defense and +X resistance.\n'
    + "Only the army's highest value is applied (see Received holy bonus\ntooltip)." },
  resistanceToAll: { tooltip: "+X resistance.\nOnly the army's highest value is applied (see "
    + 'Received res. to all\ntooltip).' },
  createUndead: { tooltip: "Damage from the unit's attack rolls, Doom Damage and Poison Touch is\n"
    + 'undeath damage.' },
  armorPiercing: { tooltip: "The unit's attacks halve the target's defense, rounded down." },
  largeShield: { tooltip: '+3 defense against ranged attacks, Immolation and Wall of Fire.' },
  lightningResist: { tooltip: 'Lightning breath and lightning ranged attacks have no Armor '
    + 'Piercing\nagainst the unit.' },
  // Melee Fear reads the attacker's persistent Death Immunity ($005B1D1C).
  fear: { tooltip: 'In melee, each opposing figure makes a resistance check vs Death at −3;\n'
    + 'each failure keeps that figure from attacking.\n'
    + `${COM2_VERSION_NAME} bug: Death Immunity from Animate Dead, Animated earlier by\n`
    + 'Animate Dead or Blood Lust does not block Cause Fear.' },
  longRange: { tooltip: "The unit's missile and boulder attacks lose at most 10% To hit to "
    + 'distance.' },
  lucky: { tooltip: '+10% To hit, +10% To block and +1 resistance.' },
  // Cold Immunity: Ice Bolt's screen and `CombatSpellEffect`'s refusal of a Cold spell
  // ($0053CD0A, $005C9DF1), and `ApplyDamageSpell`'s Frozen gate ($005C1B3E).
  coldImmunity: { tooltip: 'Blocks Frozen.' },
  magicImmunity: { tooltip: '100 defense against magical ranged and breath attacks.\n'
    + 'Blocks Stoning Gaze, Death Gaze, Stoning Touch, Death Touch, Life Steal,\n'
    + 'Exorcise, Destruction, Create Undead, Cause Fear, Immolation and Wall of\n'
    + 'Fire.\n'
    + 'Blocks Warp Creature, Vertigo, Weakness, Black Sleep, Shatter, Mislead,\n'
    + 'Mind Storm and Frozen.\n'
    + 'Blocks Animate Dead, Animated earlier and the Undead marker.' },
  deathImmunity: { tooltip: 'Blocks Death Gaze, Death Touch, Life Steal, Create Undead and Cause '
    + 'Fear.\nBlocks Black Sleep and Mislead.\n'
    + 'Blocks the Undead marker and Animated earlier by Necromancy.' },
  missileImmunity: { tooltip: '100 defense against missile attacks.' },
  merging: { tooltip: 'Blocks Wall of Fire.\nBlocks Buried.' },
  // Doom: `DoomDamagePercentage` (50) of each figure's strength, truncated ($005B2E83..$005B2EAF).
  doom: { tooltip: "Each attacking figure deals half its attack's strength, rounded down, as\n"
    + 'damage: no To hit or defense rolls.\n'
    + 'Blur, Invisibility and Invulnerability do not reduce that damage.\n'
    + COM2_RIDER_DELIVERY_LINE },
  negateFirstStrike: { tooltip: 'Blocks First Strike.' },
  fireImmunity: { tooltip: '100 defense against Fire Breath, Immolation and Wall of Fire.' },
  nonCorporeal: { tooltip: 'Can take part in water combat.\nBlocks Web, Frozen and Buried.\n'
    + 'Blocks the Undead marker and Animated earlier by Necromancy.' },
  // First Strike's gate: `FirstStrikeCap` (999) of HP left on the front figure ($005B3B00).
  firstStrike: { tooltip: 'When the unit attacks in melee, it strikes before the counterattack,\n'
    + 'and figures it kills do not counterattack.' },
  poisonImmunity: { tooltip: 'Blocks Poison Touch.' },
  flying: { tooltip: 'Opponents that neither fly nor have a thrown, breath or gaze attack\n'
    + 'cannot melee the unit.\nCan take part in water combat.\nBlocks Wall of Fire.\n'
    + 'Blocks Buried.' },
  stoningImmunity: { tooltip: 'Blocks Stoning Gaze and Stoning Touch.' },
  illusion: { tooltip: "The target has defense 0 against the unit's attacks." },
  // Supernatural: `Round(hits * SupernaturalRatio / 100)`, 34, below 80 defense ($005B3075).
  supernatural: { tooltip: 'Each attacking figure deals at least 34% of its hits scored, rounded '
    + 'to\nnearest, unless the target has 80 or more defense against the attack.\n'
    + COM2_RIDER_DELIVERY_LINE },
  illusionImmunity: { tooltip: "Blocks Illusion.\nThe unit's attacks ignore Invisibility and "
    + 'Blur, and it can make ranged\nattacks through Wall of Darkness.\n'
    + 'Blocks Vertigo, Mind Storm and Mislead.' },
  teleporting: { tooltip: 'Blocks Wall of Fire.' },
  immolation: { tooltip: "Each of the unit's melee attacks also makes a strength-10 attack at "
    + '30%\nTo hit on every opposing figure; no figure takes more than its HP.\n'
    + 'Blocks Frozen.' },
  invisibility: { tooltip: 'Opponents cannot make ranged attacks on the unit.\n'
    + 'Each hit scored on the unit has a 20% chance to be negated, or 30% with\nBlur.\n'
    + 'Does not apply to Immolation or Wall of Fire.' },
  weaponImmunity: { tooltip: '+8 defense against melee, thrown, missile and boulder attacks from\n'
    + 'units without magical weapons.\nFantastic units have magical weapons.' },
  // Blood Sucker: `BloodsuckerDamage` and `BloodsuckerHealing`, 3 each ($005B3216..$005B3295).
  bloodSucker: { tooltip: "When one of the unit's attacks deals damage, it deals 3 more, and "
    + 'the unit\nheals 3 damage.' },
  combatSummoned: { tooltip: 'Only for a roster unit that a combat summon creates.\n'
    + "The unit was summoned during the combat: the card's Level, Weapon and Armor\n"
    + 'are ignored.\n'
    + "The unit is a Fantastic unit of its summon's realm, with magical weapons.\n"
    + 'Spells that can be cast only overland have no effect on the unit.\n'
    + 'In water combat, only a unit that flies, sails, walks on water or is\n'
    + 'Non-Corporeal can be summoned.' },
  lesserDemon: { tooltip: 'Only for a Demon.\n'
    + "A Demon Lord's Summon Demon made the unit during the combat (see Combat\n"
    + 'Summoned tooltip).\nThe unit has no mana, and its Life Steal is at −2.' },
  waterWalking: { tooltip: 'Can take part in water combat.' },
  innateWindWalking: { tooltip: 'Can take part in water combat.' },
  enchantment_waterWalking: { grants: ['waterWalking'] },
  windWalking: { grants: ['innateWindWalking'] },
  caster: { tooltip: 'The unit has mana (see Supreme Light tooltip).' },
  // Sailing in a stated city refuses the matchup (CLAUDE.md, *Deliberate deviations*).
  sailing: { tooltip: "Can take part in water combat.\nWith no city, either unit's Sailing "
    + 'makes the combat a water combat.\nWith a city, the matchup is considered invalid.' },
  transport: { tooltip: 'Takes no part in combat on land unless it flies.\nOn water, '
    + 'a flying transport lets every unit of its army take part.' },
  // `Meleeattackvalid`'s intact-wall refusal no click meets, since the gate's square admits the
  // melee (click_squares, native/caster/click.c); `CrushWall`'s `destroywall` before the attack
  // is not modelled (CLAUDE.md, *Deliberate deviations*).
  wallCrusher: { tooltip: 'Not modeled: the unit breaks an intact wall before attacking a unit on it,\n'
    + "cutting that unit's city-wall bonus from +3 to +1." },
  amplifier: { tooltip: 'Wall of Fire deals +1 damage to units of the other army.\n'
    + "Exaltation gives units of its own army 9 rather than 8 (see Exaltation\ntooltip)." },
  noHealing: { tooltip: 'The unit cannot heal naturally.' },
  innateDarkForce: { tooltip: '+10% To hit and +10% To block.' },

  enchantment_magicImmunity: { tooltipBefore: 'Valid targets: units without innate Magic Immunity.',
    grants: ['magicImmunity'] },
  guardianWind: { grants: ['missileImmunity'] },
  flameBlade: { tooltip: `${COM2_GROUP15_TARGETS_LINE}\n+3 melee and +2 missile strength.\n`
    + 'Gives magical weapons.' },
  enchantment_immolation: { tooltipBefore: 'Valid targets: units without innate Immolation.',
    grants: ['immolation', 'coldImmunity'] },
  holyWeapon: { tooltip: `${COM2_GROUP15_TARGETS_LINE}\n`
    + '+10% To hit for melee, thrown, missile and boulder attacks.\nGives magical weapons.' },
  trueSight: { tooltipBefore: 'Valid targets: units without innate Illusion Immunity.',
    grants: ['illusionImmunity'] },
  // Resist Magic [41]: the target screen refuses a unit with persistent Magic Immunity
  // (`ValidUnitSpellTarget` C13, $0053E12E..$0053E138); `GetEffectiveResistance`'s
  // `ResistMagicBonus` (5) on every roll with a realm ($00595C9D).
  resistMagic: { tooltip: 'Valid targets: units without innate Magic Immunity.\n'
    + '+5 resistance, except against Poison Touch.' },
  resistElements: { tooltip: '+4 defense against magical ranged and breath attacks, Immolation '
    + 'and\nWall of Fire.\n+4 resistance vs Nature.' },
  elementalArmor: { tooltip: '+12 defense against magical ranged and breath attacks, Immolation '
    + 'and\nWall of Fire.' },
  bless: { tooltip: '+5 defense against Immolation and Wall of Fire.\n'
    + '+5 resistance vs Chaos and Death.' },
  holyArmor: { tooltip: `${COM2_GROUP15_TARGETS_LINE}\n`
    + '+2 defense; a unit with more than 5 defense gets +10% To block instead.' },
  invulnerability: { grants: ['weaponImmunity'],
    tooltipAfter: "Each attacking figure deals 2 less damage to each of the unit's figures\n"
      + 'it reaches.\n'
      + 'Immolation and Wall of Fire deal 2 less to each figure.' },
  ironSkin: { tooltip: '+5 defense.' },
  lionheart: { tooltip: '+3 melee, missile and boulder strength.\n+3 resistance.\n'
    + '+HP: 8 divided by the figure count, rounded down.' },
  // Heroism's admission refuses an Elite unit ($0053DD99); its store makes level 4 ($0059A0B0).
  heroism: { tooltip: `${COM2_GROUP15_TARGETS_LINE}\n`
    + 'The unit is Elite, before Crusade and the Warlord retort.' },
  enchantment_invisibility: { tooltipBefore: 'Valid targets: units without innate Invisibility.',
    grants: ['invisibility'] },
  enchantment_flying: { grants: ['flying'] },
  wraithForm: { grants: ['nonCorporeal', 'weaponImmunity'],
    tooltipAfter: 'Gives magical weapons.' },
  enchantment_fear: { tooltipBefore: 'Valid targets: units without innate Cause Fear.',
    grants: ['fear'] },
  endurance: { tooltip: '+HP: 4 divided by the figure count, rounded down; at least +1.' },
  // A Grants line naming four abilities passes a line's 75 characters, so it is written out.
  bloodLust: { tooltip: 'Doubles melee and thrown strength against normal units.\n'
    + 'The unit becomes undead: a Fantastic Death unit.\n'
    + 'Grants Cold Immunity, Death Immunity, Illusion Immunity and No Healing\n'
    + '(see ability tooltips).' },
  landLinking: { tooltip: 'Fantastic units: +2 melee and breath strength and +2 defense.' },
  // Focus Magic's ranged arms, each gated on the persistent ranged attack ($0059A7B4..$0059AB47).
  focusMagic: { tooltip: '+3 breath and Doom Gaze strength.\n'
    + 'Magical ranged attacks: +3 strength.\n'
    + 'A missile or boulder attack becomes a magical ranged attack.\n'
    + 'A unit with no ranged attack gets one: its thrown attack becomes a\n'
    + 'magical ranged attack of the same strength, or strength 3 without one.' },
  spellLock: { tooltip: 'Blocks Exorcise.' },
  // Discipline's tiers read the calculated level ($0059EE9A..$0059F328); the card states the
  // layer it was cast in (CLAUDE.md, *Rulings*).
  discipline: { tooltip: `${COM2_GROUP15_TARGETS_LINE}\n`
    + '+1 defense, or +2 at Regular and above.\n'
    + 'Veteran and above: +1 melee, missile and boulder strength.\n'
    + 'Cast in combat, Elite and above: grants Negate First Strike (see ability\n'
    + 'tooltip).' },
  // Destiny: `RemoveNormalUniteffects` ($005C4E6B), then the recalculation's block
  // ($0059A382..$0059A624); the requests it clears are cast again after it (requests.c). Neither
  // clears the city's weapon grants, which `CreateUnit.CAS` stores in `BaseUnits.EnchantmentFlags`
  // (scripts.c) and `ApplyMagicWeapons` ($00598D91) reads, nor sets `EncMagic`.
  destiny: { tooltip: 'Valid targets: normal units, including those made undead or Fantastic.\n'
    + 'The unit becomes a Fantastic Life unit at level 1, with no experience.\n'
    + 'Its Weapon and Armor still apply.\n'
    + 'Doubled melee, ranged, thrown and breath strength, and doubled HP.\n'
    + '+4 defense and +4 resistance.\n'
    + 'Grants Supernatural (see ability tooltip).\n'
    + 'Spells marked here that need a normal unit have no effect.' },

  undead: { tooltip: 'Valid targets: units not Combat Summoned.\n'
    + 'The unit was raised undead after an earlier combat: a Fantastic Death unit.\n'
    + 'Grants Cold Immunity, Death Immunity, Illusion Immunity and No Healing\n'
    + '(see ability tooltips).' },
  animatedEarlierWay: { tooltip: 'Valid targets: units not Combat Summoned.\n'
    + 'An earlier combat animated the unit, which survived it: Necromancy at that\n'
    + "combat's end, or this army's Animate Dead.\n"
    + 'The unit is undead: a Fantastic Death unit.\n'
    + '+1 melee, ranged, thrown and breath strength.\n'
    + '+1 defense and +10% To hit.\n'
    + 'Grants Weapon Immunity, Cold Immunity, Death Immunity, Illusion Immunity\n'
    + 'and No Healing (see ability tooltips).' },
  ccDefense: { tooltip: 'Valid targets: normal units without a Chaos Channels outcome.\n'
    + '+3 defense.\nThe unit becomes a Fantastic Chaos unit.\n' + COM2_CHAOS_UNDEAD_LINE },
  ccFireBreath: { tooltip: 'Valid targets: normal units without a Chaos Channels outcome, and\n'
    + 'with no ranged or fire breath attack.\nGives a strength-4 Fire Breath attack.\n'
    + 'The unit becomes a Fantastic Chaos unit.\nLevel does not raise the breath.\n'
    + COM2_CHAOS_UNDEAD_LINE },
  ccFlight: { tooltipBefore: 'Valid targets: normal units without innate Flying, and without a '
    + 'Chaos\nChannels outcome.\nThe unit becomes a Fantastic Chaos unit.', grants: ['flying'],
    tooltipAfter: COM2_CHAOS_UNDEAD_LINE },

  // The combat stage's returns (CLAUDE.md, *Rulings*): Raise Dead's `RemoveAllEnchantments` and
  // `EncNoHeal` ($005CD245, $005CD265), Animate Dead's `RemoveAllCurses` and stores
  // ($005CD41B..$005CD4C1), each followed by the recalculation's blocks.
  raiseDead: { tooltip: 'Valid targets: normal units.\n'
    + 'The unit died earlier in the combat and was returned.\n'
    + 'The unit becomes Fantastic, of no realm.\n'
    + 'The unit cannot heal naturally (see No Healing tooltip).\n'
    + 'It keeps only the enchantments that can be cast in combat.' },
  animated: { tooltip: 'Valid targets: units that are not undead or Combat Summoned.\n'
    + 'The unit died earlier in the combat and returns undead: a Fantastic Death\nunit.\n'
    + '+1 melee, ranged, thrown and breath strength.\n'
    + '+1 defense and +10% To hit.\n'
    + 'Grants Weapon Immunity, Cold Immunity, Death Immunity, Illusion Immunity\n'
    + 'and No Healing (see ability tooltips).' },
  // Haste's repeats: the volleys, the gazes, breaths and thrown attack, and the melee
  // ($005B33AF, $005B3757..$005B3B8B); the counterattack is one call.
  haste: { tooltip: "Repeats the unit's ranged, gaze, breath, thrown and melee attacks, but "
    + 'not\nits counterattack.' },
  // Mystic Surge: the recalculation's block and `EncNoHeal` ($005A0191..$005A04A1), whose race
  // `CanHealNaturally` refuses; its script's draws write nothing (CLAUDE.md, *Deliberate
  // deviations*).
  mysticSurge: { tooltip: "The unit's attacks give the target −10% To block.\n"
    + '+2 defense and −2 resistance.\nThe unit becomes Fantastic, of no realm.\n'
    + 'The unit cannot heal naturally (see No Healing tooltip).\n'
    + 'Gives magical weapons.\n'
    + 'Mark any random extra enchantments it got with their own controls.' },
  // Exaltation: `ExaltationHealedamount` (8) by `Combatheal`'s overheal arm, cast before the
  // card's damage (native/caster/prepare.c).
  exaltation: { tooltip: 'Each figure gets extra HP: 8 divided by the figure count, rounded '
    + 'down.' },
  prayer: { tooltip: '+10% To hit, +10% To block and +1 resistance.' },
  highPrayer: { tooltip: '+2 melee, +2 defense, +3 resistance, +10% To hit and +10% To block.\n'
    + 'Supersedes Prayer.' },
  blazingMarch: { tooltip: '+3 melee and missile strength.\nGives magical weapons.' },
  supremeLight: { tooltip: 'Units with a magical ranged attack or mana, and Life units:\n'
    + '+2 melee and ranged strength.\n'
    + '+1 defense per 3 resistance, rounded toward zero.' },
  // Breakthrough's three packages ($005A3814..$005A3DD6), the first for a unit neither
  // persistent Fantastic nor combat-summoned.
  breakthrough: { tooltip: 'Normal units: +1 melee strength; grants Wall Crusher (see ability '
    + 'tooltip).\nNon-Corporeal and Combat Summoned units: +1 melee strength and +1 '
    + 'defense.' },
  massInvisibility: { grants: ['invisibility'] },
  // The destroyed web of the Webbed control (state_destroyed_web, native/caster/requests.c),
  // cast after the combat entry's participation test.
  webbed: { tooltip: 'The unit cannot fly, but can still take part in water combat.' },
  // Frozen: Ice Bolt's store ($005C1BCC), which the recalculation reads as no Flying
  // ($005A5C37), and the half-turn's reset that leaves a frozen unit no moves ($005BC2EA).
  frozen: { tooltip: 'Cannot attack.\nThe unit loses Flying.' },
  // Buried: Cracks Call's target screen ($0053D120, $0053D15B) and its script's tests
  // (SpellCracksCall_CAS, native/caster/scripts_com2.c); the half-turn's reset that leaves a
  // buried unit no moves ($005BC262), and `Dealdamage`'s move of a buried unit's damage to
  // irrecoverable ($005B4271); and the wall-segment Ruling (run_combat_request,
  // native/caster/requests.c).
  buried: { tooltip: 'Valid targets: Fantastic units, not on a sea or floating square.\n'
    + 'Cannot attack.\nAll damage the unit takes is irrecoverable damage.\n'
    + 'On a wall square, needs City walls Damaged: Cracks Call breaks the segment.' },
  blackPrayer: { tooltip: '−1 melee, ranged, thrown and breath strength.\n'
    + '−1 defense and −2 resistance.' },
  terror: { tooltip: `−10% To hit.\n${COM2_TOHIT_FLOOR_LINE}` },
  mindStorm: { tooltip: '−3 melee and −5 ranged and thrown strength.\n'
    + '−5 defense and −5 resistance.' },
  warpResist: { tooltip: 'Valid targets: resistance < 15.\nSets resistance to 0.' },
  warpAttack: { tooltip: 'Valid targets: resistance < 15.\n'
    + 'Halves melee, ranged, thrown and breath strength, rounded down.' },
  warpDefense: { tooltip: 'Valid targets: resistance < 15.\n'
    + 'Divides defense by 3, rounded down.' },
  vertigo: { tooltip: 'Valid targets: resistance < 14.\n−25% To hit and −7% To block.\n'
    + COM2_TOHIT_FLOOR_LINE },
  weakness: { tooltip: 'Valid targets: resistance < 17.\n−3 melee, ranged and thrown strength.' },
  // Black Sleep: the attacker's exit ($005B19C4), the target's full Doom ($005B279A, $005C1629)
  // and no moves at the half-turn's reset ($005BC152).
  blackSleep: { tooltip: 'Valid targets: resistance < 12.\n'
    + 'Cannot attack or counterattack, gaze attacks included.\n'
    + 'Attacks on the unit hit automatically at full strength: no To hit or\n'
    + 'defense rolls.\n'
    + 'Blur, Invisibility and Invulnerability do not reduce that damage.\n'
    + 'Resistance checks against the unit are made as usual.\n'
    + 'The unit loses Flying.' },
  shatter: { tooltip: 'Valid targets: normal units with resistance < 12.\n'
    + 'Melee, ranged, thrown and breath strength above 1 becomes 1.' },
  // Mislead's Misfortune aura (kind 10) on its own army's units on its square.
  mislead: { tooltip: 'Valid targets: normal units with resistance < 10.\n'
    + '−1 melee and ranged strength, −1 defense and −1 resistance.' },

  holyArms: { tooltipBefore: COM2_GROUP15_TARGETS_LINE, grants: ['holyWeapon'] },
  charmOfLife: { tooltip: '+25% HP, rounded down; at least +1 HP.' },
  crusade: { tooltip: COM2_LEVEL_TOOLTIP },
  survivalInstinct: { tooltip: 'Fantastic units: +10% To hit, +1 defense and +2 resistance.' },
  reinforceMagic: { tooltip: '+2 resistance and +2 magical ranged strength.' },
  innerPower: { tooltip: 'Units with Fire Immunity or Lightning Resist: +3 melee, ranged and\n'
    + 'breath strength, +2 defense and +2 resistance.' },
  windMastery: { grants: ['flying'] },
  warlordRetort: { tooltip: COM2_LEVEL_TOOLTIP },
  tactician: { tooltip: '+1 defense.' },
  guardian: { tooltip: 'When this army defends its city: +10% To hit, +10% To block and\n'
    + '+1 resistance.' },
  eternalNight: { tooltip: `${COM2_DARKNESS_TWICE_LINES}\n`
    + 'Non-Death units of the other army: −1 resistance.' },
  rulerOfUnderworld: { grants: ['wraithForm'],
    tooltipAfter: "The other army's Magic, Mithril and Adamantium weapons are not magical\n"
    + 'weapons; their To hit and strength bonuses remain.' },
  enchantment_holyBonus: { tooltip: 'The strongest Holy Bonus among the other units of this army '
    + 'on its\nsquare (see Holy bonus tooltip).' },
  enchantment_resistanceToAll: { tooltip: 'The strongest Resistance to All or Prayermaster among '
    + 'the other units of\nthis army on its square (see Res. to all tooltip).' },
  allyWindWalking: { tooltip: 'Another unit of this army on its square has Wind Walking: the '
    + 'unit can take\npart in water combat.' },

  rangedCheck: { tooltip: null },
  // `RangedPenalty` ($005B1800..$005B1927).
  rangedDist: { tooltip: "The ranged attack's distance in squares; adjacent units are 1 apart.\n"
    + 'Missile and boulder attacks: −10% To hit at 4 or more squares, and −3% more\n'
    + 'for each square beyond 4.' },
  darkness: { tooltip: 'Death units: +1 melee, ranged, thrown and breath strength, +1 defense\n'
    + 'and +1 resistance.\n'
    + 'Life units: −1 melee, ranged, thrown and breath strength, −1 defense and\n'
    + '−1 resistance.' },
  warpReality: { tooltip: `Non-Chaos units: −20% To hit.\n${COM2_TOHIT_FLOOR_LINE}` },
  // `DamageSpell`'s Trunc(str * 1.34) for the spells of `SChaosConjunctionScaled`
  // ($005C1141..$005C118D): of the click's two, Immolation (99) and not Wall of Fire (87).
  chaosConjunction: { tooltip: 'Immolation: strength 13 instead of 10.\n'
    + 'Does not apply to Wall of Fire.' },
  // Blur, the side `CGADEnemy` names: in the click, the Defender card's side for its
  // counterattack too ($005B2F26..$005B2F55; `Caster binary/Combat.ApplyAttack.R5.2c.evidence.md`).
  defenderBlur: { tooltip: "Cast by the Defender card's army.\n"
    + 'Each hit scored on its units has a 20% chance to be negated, or 30% with\n'
    + 'Invisibility.\nDoes not apply to Immolation or Wall of Fire.\n'
    + `${COM2_VERSION_NAME} bug: the hits of its units' counterattacks are negated\nas well.` },
  nodeAura: { tooltip: "The aura of the combat square's node.\n"
    + 'Units of its realm: +2 melee, ranged and breath strength, +2 defense and\n'
    + '+2 resistance.' },
  chaosSurge: { tooltip: 'The number of wizards holding Chaos Surge, N. With N above 0, Chaos\n'
    + 'units get +(N+2) melee, +(N+1) ranged and breath strength, and +(N+1)\n'
    + 'resistance.' },
  blazingEyes: { tooltip: 'The number of wizards holding Blazing Eyes, N. With N above 0, '
    + 'Chaos\nunits get a strength-(N+2) Doom Gaze, or +N to the Doom Gaze they have.' },
  eternalNightOthers: { tooltip: "The number of wizards other than the two armies' owners "
    + 'holding Eternal\nNight. Above 0, it applies Darkness (see Darkness tooltip); Death '
    + 'units get\nits bonus twice, except to resistance.\n'
    + 'Does not stack with Darkness.\n'
    + 'Non-Death units: −1 resistance per holder.' },
  rulerOfUnderworldOther: { tooltip: "A wizard other than the two armies' owners holds Ruler of "
    + 'Underworld.\nMagic, Mithril and Adamantium weapons are not magical weapons; their\n'
    + 'To hit and strength bonuses remain.' },
  badMoon: { tooltip: 'Normal units: −3 resistance.' },
  goodMoon: { tooltip: 'Normal units: +1 melee and ranged strength, and +1 defense.' },
  natureConjunction: { tooltip: 'Fantastic units: +2 melee and ranged strength, +2 defense and +2\n'
    + 'resistance.' },
  cityWalls: { tooltip: 'Units inside the city get +3 defense against attacks from outside it, '
    + 'or\n+1 on a damaged wall square.\n'
    + 'Illusion removes this bonus with the defense; Armor Piercing halves it.\n'
    + 'Does not apply to Wall of Fire or Immolation.' },
  wallOfFire: { tooltip: 'When a unit of the attacking army outside the city makes a melee '
    + 'attack\non a unit inside, each of its figures takes a strength-10 attack at 30%\n'
    + 'To hit; no figure takes more damage than its HP.' },
  // Wall of Darkness's one reader, `Rangedattackvalid` ($005BB6E0..$005BB72A;
  // `Caster binary/F901.evidence.md`).
  wallOfDarkness: { tooltip: 'Units outside the city cannot make ranged attacks on units '
    + 'inside.' },
  heavenlyLight: { tooltip: "Units of the city's army: +1 melee and ranged strength, +1 defense "
    + 'and\n+1 resistance.\n'
    + 'Normal units with Normal weapons: +10% To hit for melee, thrown, missile\n'
    + 'and boulder attacks.\n'
    + 'Gives magical weapons.\n'
    + "Also stands for a node melded by the defenders' Guardian Spirit: same\n"
    + 'bonus, and the combat counts as a city combat.' },
  // Cloud of Shadow's slots (`CombatInitialize`, $00594E51..$00594E84) and Mana Leak's drain at
  // each half-turn start of the other side's (`CombatEndTurn`, $005BBBFD..$005BBDF9): two such
  // starts precede the click when card A's side is the attacking army (native/caster/prepare.c).
  cloudOfShadow: { tooltip: 'Applies Darkness (see Darkness tooltip).\n'
    + 'The attacking army: Black Prayer and Terror (see their tooltips).\n'
    + 'Does not stack with Darkness, Black Prayer or Terror.\n'
    + "The attacking army's units have two fewer magical ranged shots." },
  flyingFortress: { tooltip: 'Units outside the city that do not fly cannot make melee attacks '
    + 'on units\ninside.\n'
    + "Grants Flying to the units of the city's army (see ability tooltip)." },
  spellWardLife: { tooltip: COM2_SPELL_WARD_TOOLTIP('Life') },
  spellWardDeath: { tooltip: COM2_SPELL_WARD_TOOLTIP('Death') },
  spellWardChaos: { tooltip: COM2_SPELL_WARD_TOOLTIP('Chaos') },
  spellWardNature: { tooltip: COM2_SPELL_WARD_TOOLTIP('Nature') },
  spellWardSorcery: { tooltip: COM2_SPELL_WARD_TOOLTIP('Sorcery') },
  strategicDefender: { tooltip: OVERLAND_DEFENDER_TOOLTIP },
});
// A CoM2 row with its description.
function com2Described(row) {
  if (!Object.hasOwn(COM2_DESCRIPTIONS, row.key)) {
    throw new Error(`Control tables: CoM2 states no description for '${row.key}'.`);
  }
  return Object.freeze({ ...row, ...COM2_DESCRIPTIONS[row.key] });
}
const COM2_CONTROLS = Object.freeze([
  ...[
    ['stoningGaze', 'Stoning Gaze'], ['stoningTouch', 'Stoning Touch'],
    ['deathGaze', 'Death Gaze'], ['deathTouch', 'Death Touch'], ['doomGaze', 'Doom Gaze'],
    ['createUndead', 'Create Undead'], ['lifeSteal', 'Life Steal'], ['poison', 'Poison Touch'],
    ['holyBonus', 'Holy bonus'], ['resistanceToAll', 'Res. to all'], ['exorcise', 'Exorcise'],
    ['destruction', 'Destruction'], ['armorPiercing', 'Armor Piercing'],
    ['largeShield', 'Large Shield'], ['lightningResist', 'Lightning Resist'],
    ['fear', 'Cause Fear'], ['longRange', 'Long Range'], ['lucky', 'Lucky'],
    ['coldImmunity', 'Cold Immunity'],
    ['magicImmunity', 'Magic Immunity'], ['deathImmunity', 'Death Immunity'],
    ['missileImmunity', 'Missile Immunity'], ['merging', 'Merging'], ['doom', 'Doom Damage'],
    ['negateFirstStrike', 'Negate First Strike'], ['fireImmunity', 'Fire Immunity'],
    ['nonCorporeal', 'Non-Corporeal'], ['firstStrike', 'First Strike'],
    ['poisonImmunity', 'Poison Immunity'], ['flying', 'Flying'],
    ['stoningImmunity', 'Stoning Immunity'], ['illusion', 'Illusion'],
    ['supernatural', 'Supernatural'], ['illusionImmunity', 'Illusion Immunity'],
    ['teleporting', 'Teleporting'], ['immolation', 'Immolation'],
    ['invisibility', 'Invisibility'], ['weaponImmunity', 'Weapon Immunity'],
    ['bloodSucker', 'Blood Sucker'],
    // Water Walking and Wind Walking, a custom card's `UNITS.INI` `Waterwalking` and
    // `Windwalking`: on water `InitIncombatStatus` sets aside a unit that is not `Seaworthy` and
    // whose side has no island, and each makes the unit seaworthy, Wind Walking also its side an
    // island (`Caster binary/F459.1.evidence.md`, R13 and R15).
    ['waterWalking', 'Water Walking'], ['innateWindWalking', 'Wind Walking'],
    // A custom card's `UNITS.INI` keys that a click reads (`Reference docs/Caster binary/CoM2
    // custom-card keys.md`): `Caster`, of which only `maxmp > 0` is read (Supreme Light,
    // `Units.RecalculateUnits.pas`:2618); `Sailing`, which `Seaworthy` reads and which with no
    // city states water (CLAUDE.md, *Rulings*); `Transport`, which `InitIncombatStatus` reads
    // (R13); `WallCrusher`, which `Meleeattackvalid`'s `CrushWall` reads ($005BB3E1);
    // `Amplifier`, which `AmplifiedDamage` reads on Wall of Fire's damage ($005C19A4) and
    // `AmplifiedHeal` on Exaltation's amount ($005BEE53); `NoHealing`, which `CanHealNaturally`
    // reads in `Combatheal`'s overheal arm, Life Steal's and Exaltation's ($005B152D);
    // and `DarkForce`, which `RecalculateUnits` reads ($0059DEE6) and whose `CombatEndTurn`
    // damage before the click is part of the card's Damage Taken (CLAUDE.md, *Rulings*).
    ['caster', 'Caster'], ['sailing', 'Sailing'], ['transport', 'Transport'],
    ['wallCrusher', 'Wall Crusher'], ['amplifier', 'Amplifier'], ['noHealing', 'No Healing'],
    ['innateDarkForce', 'Dark Force'],
  ].map(([key, label]) => ({ key, label, kind: 'unitsIni' })),
  ...[
    // Combat Summoned, and its Lesser Demon sub-control: a Demon Lord's Summon Demon made the
    // unit (CLAUDE.md, *Rulings*; `Spells.CombatSummonUnit.pas`:134–146).
    ['combatSummoned', 'Combat Summoned'], ['lesserDemon', 'Lesser Demon'],
  ].map(([key, label]) => ({ key, label, kind: 'summon' })),
  ...[
    ['resistElements', 'Resist Elements'], ['elementalArmor', 'Elemental Armor'],
    ['prayer', 'Prayer'], ['highPrayer', 'High Prayer'], ['trueSight', 'True Sight'],
    ['bless', 'Bless'], ['invulnerability', 'Invulnerability'], ['holyWeapon', 'Holy Weapon'],
    ['lionheart', 'Lionheart'], ['holyArmor', 'Holy Armor'], ['heroism', 'Heroism'],
    ['exaltation', 'Exaltation'], ['enchantment_fear', 'Cloak of Fear'],
    ['animated', 'Animate Dead'], ['blackSleep', 'Black Sleep'], ['blackPrayer', 'Black Prayer'],
    ['raiseDead', 'Raise Dead'], ['weakness', 'Weakness'], ['wraithForm', 'Wraith Form'],
    ['terror', 'Terror'], ['ccDefense', 'CC: +Defense'], ['ccFireBreath', 'CC: +Fire Breath'],
    ['ccFlight', 'CC: +Flight'], ['enchantment_immolation', 'Immolation'],
    ['flameBlade', 'Flame Blade'], ['shatter', 'Shatter'], ['warpAttack', 'Warp: Attack'],
    ['warpDefense', 'Warp: Defense'], ['warpResist', 'Warp: Resist'], ['ironSkin', 'Iron Skin'],
    ['enchantment_invisibility', 'Invisibility'], ['enchantment_magicImmunity', 'Magic Immunity'],
    ['guardianWind', 'Guardian Wind'], ['enchantment_flying', 'Flight'],
    ['massInvisibility', 'Mass Invisibility'], ['resistMagic', 'Resist Magic'],
    ['haste', 'Haste'], ['vertigo', 'Vertigo'], ['mindStorm', 'Mind Storm'],
    ['supremeLight', 'Supreme Light'], ['endurance', 'Endurance'], ['bloodLust', 'Blood Lust'],
    ['mysticSurge', 'Mystic Surge'], ['blazingMarch', 'Blazing March'],
    ['landLinking', 'Land Linking'], ['focusMagic', 'Focus Magic'], ['spellLock', 'Spell Lock'],
    // Discipline states whether it was cast overland or in combat (CLAUDE.md, *Rulings*), and
    // Breakthrough's package is picked by the unit (`Units.RecalculateUnits.pas`:2086–2120).
    ['discipline', 'Discipline'], ['breakthrough', 'Breakthrough'], ['webbed', 'Web'],
    ['destiny', 'Destiny'], ['mislead', 'Mislead'],
    // Frozen: the other side's Ice Bolt (`spells.ini` [13]) left the unit Frozen (CLAUDE.md,
    // *Rulings*): `CombatSpellEffect`'s SpellGroup 4 arm, whose `ApplyDamageSpell` stores the
    // combat-layer `EncFrozen` (`Reference docs/Caster binary/F933.evidence.md`).
    ['frozen', 'Frozen'],
    // Buried: the other side's Cracks Call (`spells.ini` [11]) buried the unit (CLAUDE.md,
    // *Rulings*): `CombatSpellEffect`'s arm for it, whose `SpellCracksCall.CAS` stores the
    // combat-layer `EncBuried` (Caster binary/F856.3.evidence.md, F950.evidence.md).
    ['buried', 'Buried'],
    // Animated earlier states which of its two ways an earlier combat animated the unit
    // (CLAUDE.md, *Rulings*).
    ['animatedEarlierWay', 'Animated earlier'],
    // The Water Walking and Wind Walking spells (`spells.ini` [8], [63]), group-1 unit
    // enchantments cast overland: the recalculation sets `Waterwalking` and `windwalking` from
    // their enchantments (`Units.RecalculateUnits.pas`:1466–1474), the fields the abilities above
    // state.
    ['enchantment_waterWalking', 'Water Walking'], ['windWalking', 'Wind Walking'],
  ].map(([key, label]) => ({ key, label, kind: 'request' })),
  // The Undead marker is a statement of the card, not of the roster record (CLAUDE.md, *Rulings*:
  // a card that states an already-converted unit), as in the DOS versions.
  { key: 'undead', label: 'Undead', kind: 'mutation' },
  ...[
    ['holyArms', 'Holy Arms', 20], ['charmOfLife', 'Charm of Life', 22],
    ['crusade', 'Crusade', 18], ['survivalInstinct', 'Survival Instinct', 24],
    ['reinforceMagic', 'Reinforce Magic', 29], ['innerPower', 'Inner Power', 33],
    ['windMastery', 'Wind Mastery', 27],
  ].map(([key, label, index]) => ({ key, label, kind: 'wizardGlobal', index })),
  ...[
    ['warlordRetort', 'Warlord retort', 4], ['tactician', 'Tactician retort', 6],
    ['guardian', 'Guardian retort', 8],
  ].map(([key, label, index]) => ({ key, label, kind: 'retort', index })),
  { key: 'eternalNight', label: 'Eternal Night', kind: 'perSide', index: 1 },
  { key: 'rulerOfUnderworld', label: 'Ruler of Underworld', kind: 'perSide', index: 30 },
  { key: 'enchantment_holyBonus', label: 'Received holy bonus', kind: 'receivedBonus',
    field: 'holy_bonus' },
  { key: 'enchantment_resistanceToAll', label: 'Received res. to all', kind: 'receivedBonus',
    field: 'resistance_to_all' },
  // Another unit of the card's original side on the combat square holds Wind Walking (CLAUDE.md,
  // *Rulings*): `InitIncombatStatus` reads it as that side's unit, whose `windwalking` gives the
  // side an island on water (`Caster binary/F459.1.evidence.md`, R13; native/caster/combat_start.c).
  { key: 'allyWindWalking', label: 'Ally has Wind Walking', kind: 'ally',
    member: 'ally_wind_walking' },
  ...[
    ['darkness', 'Darkness'], ['warpReality', 'Warp Reality'], ['defenderBlur', 'Blur'],
  ].map(([key, label]) => ({ key, label, kind: 'globalRequest' })),
  // The combat square's node aura, `NodeAuraOn` on its tile, which `RecalculateUnits` reads at
  // each participant's persistent tile, the combat square ($005A2671; `applynodeaura`,
  // $0059718C; `Caster binary/F897.evidence.md`; user, 2026-11-04): Nature units (race 16),
  // Sorcery units (17) and Chaos units (`IsChaosUnit`: race 18, or a Chaos Channels outcome with
  // Undead); melee where the persistent record's attack is above 0, ranged and each breath where
  // the unit has it, never thrown or gaze.
  { key: 'nodeAura', label: 'Node aura', kind: 'global' },
  ...[
    ['rangedCheck', 'Ranged attack'], ['rangedDist', 'Ranged attack distance'],
    ['chaosSurge', 'Chaos Surge holders'], ['blazingEyes', 'Blazing Eyes holders'],
    ['eternalNightOthers', 'Eternal Night, other holders'],
    ['rulerOfUnderworldOther', 'Ruler of Underworld, another holder'],
    ['badMoon', 'Bad Moon'], ['goodMoon', 'Good Moon'],
    ['natureConjunction', 'Nature Conjunction'], ['chaosConjunction', 'Chaos Conjunction'],
  ].map(([key, label]) => ({ key, label, kind: 'global' })),
  // The combat city's settings, which state the city the translation makes on the combat square
  // (`casterCombatCity`, caster_translate.js), the strategic defender's: City walls, its City
  // Walls building and, damaged, every wall segment in state 2 (CLAUDE.md, *Rulings*), read by
  // `ApplyAttack`'s wall bonus ($005B27A7..$005B28D1) and by `Meleeattackvalid`
  // ($005BB3E1..$005BB541), whose refusal of a melee onto a wall square no click meets, since the
  // gate's square admits it (CLAUDE.md, *Rulings*: City positions; click_squares,
  // native/caster/click.c); Wall of Fire, `FirewallEffect` in `PerformMeleeAttack`
  // ($005B3619..$005B36C2, $005C1C48) and `DamageSpell` with `SpellTable[SWallofFire]`,
  // strength 10 at 30%; Wall of Darkness,
  // `Rangedattackvalid` ($005BB6E0..$005BB72A); Heavenly Light, the defending city's package
  // ($0059DF6D..$0059E49E), which the defenders' node also gives; Flying Fortress,
  // `Meleeattackvalid` ($005BB552..$005BB594) and the defenders' Flying ($005A57F4..$005A5856);
  // Cloud of Shadow, city enchantment 7 (spell 185): `CombatInitialize` stores 2 into the
  // strategic defender's (`Defender`'s, side 1) Darkness, Black Prayer, Terror and Mana Leak
  // slots whoever holds it ($00594E51..$00594E84; `Caster binary/F899.evidence.md`), every
  // reader testing the slot above 0, and `SpellInvalidConditions` C9 refusing that side's cast
  // of one of them ($006593EE); and the wards, the block at $005A5D36..$005A6077
  // (native/caster/recalculate.c).
  ...[
    ['cityWalls', 'City walls'], ['wallOfFire', 'Wall of Fire'],
    ['wallOfDarkness', 'Wall of Darkness'], ['heavenlyLight', 'Heavenly Light'],
    ['cloudOfShadow', 'Cloud of Shadow'], ['flyingFortress', 'Flying Fortress'],
    ...[['spellWardLife', 'Life'], ['spellWardDeath', 'Death'], ['spellWardChaos', 'Chaos'],
      ['spellWardNature', 'Nature'], ['spellWardSorcery', 'Sorcery']]
      .map(([key, realm]) => [key, `Spell Ward: ${realm}`]),
  ].map(([key, label]) => ({ key, label, kind: 'global' })),
  // The Overland defender: which card's side is the strategic defender, and so owns the combat
  // city, and which the strategic attacker, whose unit moved onto the combat square
  // (`casterStrategicDefender`, caster_translate.js): `nonlaircombat`'s `Attacker` and
  // `Defender` (native/caster/prepare.c), which every later read of the two sides takes.
  { key: 'strategicDefender', label: 'Overland defender', kind: 'global' },
].map(com2Described));
for (const key of Object.keys(COM2_DESCRIPTIONS)) {
  if (!COM2_CONTROLS.some(row => row.key === key)) {
    throw new Error(`Control tables: CoM2 describes '${key}', which it does not offer.`);
  }
}

// The CoM2 request list: the marked spells a preparation attempts, in the order it attempts them
// within a stage (CLAUDE.md, *Rulings*: marked effects are admitted in stages). The calculator has
// no cast history, so that order is an assumed cast order, declared here once and treated as a
// ruling rather than a derivation (CLAUDE.md, *Architecture*). Each row names its COM2_CONTROLS key,
// the `spells.ini` spell its cast is (the executable's id; `@Vars@SpellTable`, COM2_VARS), and
// whom it addresses: its caster's own side for a beneficial spell, the enemy for a curse, or, for a
// globals-frame control, the whole battlefield (`global`), stored for card A's side (CLAUDE.md,
// *Rulings*: the globals frame's Darkness and Warp Reality), or the tactical defender's army
// (`defenderGlobal`), card B's side's, which casts it (the globals frame's Blur). Whether a request
// is an overland or a combat cast is its spell's (`IsOverlandSpell`, native/caster/spelltargeting.c).
// - The conversions (`conversion`) are admitted in their rows' order, the order CLAUDE.md's
//   *Rulings* give CoM2's: the Chaos Channels outcomes, the Undead marker (`marker`, a card
//   statement rather than a cast), Animated earlier (`animated`, likewise), Blood Lust and Destiny
//   in the overland stages, then Raise Dead and Animate Dead, the combat stage's.
// - A combat global (`SpellGroup` 10) is stored for the side whose half-turn casts it
//   (`CombatSpellEffect`, F856.3.evidence.md), its caster's: an army's own for a beneficial one,
//   and the enemy's for a curse (Black Prayer, Terror), which the recalculation reads as the
//   other side's (`Units.RecalculateUnits.pas`, region c).
// - The rows that are no conversion are in the three groups of the cast-order Ruling (CLAUDE.md,
//   *Rulings*; `com2RequestCastGroup`): the side spells and the globals; then the curses whose
//   cast rolls no resistance check, Black Prayer and Terror (combat globals, `SpellGroup` 10),
//   Mind Storm and Web (group 14, which `CombatSpellEffect` exempts, $005CA088..$005CA0AC),
//   Frozen's Ice Bolt (group 4, whose arm the dispatch reaches before the roll, $005CA082) and
//   Buried's Cracks Call (group 5, whose arm the dispatch reaches likewise), so a unit Web or
//   Frozen took Flying from can be buried; then those whose cast rolls one (`roll`: groups 13
//   and 16 and Warp Creature, `CombatSpellEffect`'s `ResistanceRoll`, $005CA006..$005CA0EC). So Black Prayer and Mind Storm, which the
//   recalculation applies as -2 and -5 (`Units.RecalculateUnits.pas`, region c), lower a unit's
//   resistance before any curse rolls against it, and Warp Creature's Resistance outcome comes
//   first among those that roll (the user's condition on the no-roll-can-land curse Ruling,
//   2026-09-29).
// - In the combat stage the order holds within each half-turn's casts (CLAUDE.md, *Rulings*: in
//   CoM2 the half-turns are made by `CombatEndTurn`; `run_half_turn`, native/caster/requests.c):
//   card A's side's benefiting casts and globals, then card B's side's casts, then card A's
//   side's curses.
// A row marking an outcome of a spell drawn at random (the Chaos Channels and Warp Creature rows)
// states that its outcome was drawn (CLAUDE.md, *Rulings*); the draw each states is its effect
// routine's: Warp Creature's `WarpCreatureEffect` (native/caster/combat_spells.c), and Chaos
// Channels' `ChaosChannelsEffect` (native/caster/spells.c).
// The addressings of a globals-frame request (COM2_REQUESTS): card A's side casts a `global`, and
// card B's a `defenderGlobal`.
const COM2_GLOBAL_ADDRESSES = Object.freeze(['global', 'defenderGlobal']);
// The addressing of a card request its card's side casts in both cards' preparations (Warlord's
// `sideGlobal` rows, WARLORD_REQUEST_ROWS).
const SIDE_GLOBAL_ADDRESSES = 'sideGlobal';
const COM2_REQUEST_ROWS = Object.freeze([
  ['ccDefense', 93, 'own', 'conversion'], ['ccFireBreath', 93, 'own', 'conversion'],
  ['ccFlight', 93, 'own', 'conversion'], ['undead', 0, 'own', 'marker'],
  ['animatedEarlierWay', 0, 'own', 'animated'],
  ['bloodLust', 179, 'own', 'conversion'], ['destiny', 229, 'own', 'conversion'],
  ['raiseDead', 137, 'own', 'conversion'], ['animated', 195, 'own', 'conversion'],
  ['enchantment_magicImmunity', 69, 'own'], ['guardianWind', 44, 'own'],
  ['flameBlade', 86, 'own'], ['enchantment_immolation', 99, 'own'], ['holyWeapon', 124, 'own'],
  ['trueSight', 131, 'own'], ['resistMagic', 41, 'own'], ['resistElements', 2, 'own'],
  ['elementalArmor', 21, 'own'], ['haste', 77, 'own'], ['bless', 121, 'own'],
  ['holyArmor', 126, 'own'], ['invulnerability', 143, 'own'], ['ironSkin', 24, 'own'],
  ['lionheart', 141, 'own'], ['enchantment_invisibility', 62, 'own'], ['wraithForm', 168, 'own'],
  ['enchantment_fear', 164, 'own'], ['endurance', 123, 'own'], ['mysticSurge', 94, 'own'],
  ['landLinking', 16, 'own'], ['focusMagic', 47, 'own'], ['spellLock', 54, 'own'],
  ['discipline', 221, 'own'], ['prayer', 140, 'own'], ['highPrayer', 151, 'own'],
  ['blazingMarch', 102, 'own'], ['supremeLight', 152, 'own'],
  ['breakthrough', 236, 'own'], ['heroism', 130, 'own'], ['enchantment_flying', 56, 'own'],
  ['enchantment_waterWalking', 8, 'own'], ['windWalking', 63, 'own'],
  ['massInvisibility', 74, 'own'], ['exaltation', 148, 'own'],
  ['darkness', 169, 'global'], ['warpReality', 117, 'global'], ['defenderBlur', 48, 'defenderGlobal'],
  ['blackPrayer', 174, 'enemy'], ['mindStorm', 67, 'enemy'], ['terror', 181, 'enemy'],
  ['webbed', 5, 'enemy'], ['frozen', 13, 'enemy'], ['buried', 11, 'enemy'],
  ['warpResist', 89, 'enemy', 'roll'], ['warpAttack', 89, 'enemy', 'roll'],
  ['warpDefense', 89, 'enemy', 'roll'], ['vertigo', 53, 'enemy', 'roll'],
  ['weakness', 162, 'enemy', 'roll'], ['blackSleep', 165, 'enemy', 'roll'],
  ['shatter', 88, 'enemy', 'roll'], ['mislead', 230, 'enemy', 'roll'],
].map(([key, spell, addresses, role = null]) => ({ key, spell, addresses, role })));
// A modern version's request list (`name`, its label) from its rows `[key, spell, addresses,
// role]`, each a row of its controls `controls` of the kind it addresses; halts when the page
// loads on a row its controls do not offer, on a roll stated by no curse, and on a request,
// global request or mutation control the list does not name.
function modernRequestList(name, controls, rows) {
  const list = Object.freeze(rows.map(({ key, spell, addresses, role }) => {
    const global = COM2_GLOBAL_ADDRESSES.includes(addresses);
    const place = global ? 'globals' : 'panel';
    const kind = global ? 'globalRequest' : role === 'marker' ? 'mutation' : 'request';
    if (!controls.some(row => row.key === key && row.kind === kind)) {
      throw new Error(`Control tables: the ${name} request list names '${key}', which the ${name} `
        + `${place} does not offer.`);
    }
    const conversion = ['conversion', 'marker', 'animated'].includes(role);
    if (role === 'roll' && addresses !== 'enemy') {
      throw new Error(`Control tables: the ${name} request '${key}' rolls but is no curse.`);
    }
    return Object.freeze({ key, spell, addresses, conversion, resistanceRoll: role === 'roll',
      marker: role === 'marker', animated: role === 'animated', unitCast: role === 'unit',
      statement: role === 'statement' });
  }));
  for (const row of controls) {
    if (['request', 'globalRequest', 'mutation'].includes(row.kind)
        && !list.some(entry => entry.key === row.key)) {
      throw new Error(`Control tables: the ${name} ${row.kind} row '${row.key}' is not on the `
        + 'request list.');
    }
  }
  return list;
}
const COM2_REQUESTS = modernRequestList('CoM2', COM2_CONTROLS, COM2_REQUEST_ROWS);
// The cast-order group of a CoM2 request row, as `requestCastGroup`'s: 0 for a side spell or a
// global, 1 for a curse that rolls no resistance check, 2 for one that rolls one. The rows that
// are no conversion are in non-decreasing group order; halts when the page loads otherwise.
function com2RequestCastGroup(row) {
  if (row.addresses !== 'enemy') return 0;
  return row.resistanceRoll ? 2 : 1;
}
COM2_REQUESTS.filter(row => !row.conversion).reduce((group, row) => {
  if (com2RequestCastGroup(row) < group) {
    throw new Error(`Control tables: the CoM2 request '${row.key}' is in cast-order group `
      + `${com2RequestCastGroup(row)} and follows group ${group}.`);
  }
  return com2RequestCastGroup(row);
}, 0);

// The Warlord request list, as COM2_REQUESTS (`spells.ini`, `WARLORD_INI`, states each spell):
// its overland requests, each a spell `IsOverlandSpell` admits (native/caster/spelltargeting.c),
// cast on the card's own unit, then its combat requests, each cast in combat only.
// - The conversions are admitted in their rows' order, the order CLAUDE.md's *Rulings* give
//   Warlord's: in the overland stages the Chaos Channels outcomes, the Undead marker, Animated
//   earlier, Spirit Link, Rebuild, Vampirism and Apotheosis, and in the combat stage Revenant,
//   Raise Dead and Animate Dead.
// - The rows that are no conversion are in the cast-order Ruling's groups (CLAUDE.md, *Rulings*:
//   within a stage, the requests are assumed cast in three groups): those that benefit the unit's
//   own side and the globals frame's, then the curses that make no resistance roll, then those that
//   make one, each in CoM2's order where CoM2 offers the spell, then Warlord's own. Hierophany is
//   the first curse, ahead of both curse groups (CLAUDE.md, *Rulings*: in Warlord Hierophany is
//   cast before every other request that hinders the unit's side; WARLORD_FIRST_CURSE).
// - A `unit` row is a spell `spells.ini` marks `Disabled`, cast by an off-card unit of the side it
//   addresses whose `UNITS.INI` `SpellAbility` is that spell (CLAUDE.md, *Rulings*): Flame Blade
//   [281] by Combat Engineers, Discipline [271] by the Centurion, Zeal [240] by Inquisitors and
//   Berserk [280] by Medicinemans (`Reference docs/Warlord control set.md`, D7).
// - A `roll` row makes a resistance roll: `CombatSpellEffect`'s (WARLORD_SCRIPT_ROLLS names the
//   one whose roll is its script's instead).
// - A `sideGlobal` row is a card control stating that the card's side holds a combat enchantment
//   whose script blocks also read the opponent's slot (CLAUDE.md, *Rulings*: True Light and Eye of
//   Heaven): the card's side casts it, as a globals-frame row's side does, in both cards'
//   preparations, from the globals' `perSide` (CROSS_SIDE_ENCHANTMENT_KEYS, card_state.js;
//   casterOrderedRequests, caster_translate.js).
// - A `statement` row is no cast, spell 0: it states a state the other side left on the unit before
//   the click, by a draw whose damage is the card's Damage Taken (`Reference docs/Warlord control
//   set.md`, D8): Frozen (CLAUDE.md, *Rulings*: the Warlord Frozen control), a Freezing Rain draw
//   `CombatEndTurn.CAS` makes. It addresses the enemy, and is made among the curses that make no
//   resistance roll, in the half-turn of the other side's curses on the unit (run_statement,
//   native/caster/requests.c).
// - Buried is the other side's Cracks Call [11], a combat cast after that statement
//   (CLAUDE.md, *Rulings*: the Warlord Buried control), whose `CombatSpellEffect` arm the dispatch
//   reaches before any resistance roll (native/caster/combat_spells.c).
const WARLORD_REQUEST_ROWS = Object.freeze([
  ['ccDefense', 93, 'own', 'conversion'], ['ccFireBreath', 93, 'own', 'conversion'],
  ['ccFlight', 93, 'own', 'conversion'], ['undead', 0, 'own', 'marker'],
  ['animatedEarlierWay', 0, 'own', 'animated'], ['spiritLink', 344, 'own', 'conversion'],
  ['rebuild', 338, 'own', 'conversion'], ['vampirism', 257, 'own', 'conversion'],
  ['apotheosis', 229, 'own', 'conversion'], ['revenant', 256, 'own', 'conversion'],
  ['raiseDead', 137, 'own', 'conversion'], ['animated', 195, 'own', 'conversion'],
  ['enchantment_magicImmunity', 69, 'own'], ['guardianWind', 44, 'own'],
  ['enchantment_immolation', 99, 'own'], ['holyWeapon', 124, 'own'], ['trueSight', 131, 'own'],
  ['resistMagic', 41, 'own'], ['resistElements', 2, 'own'], ['elementalArmor', 21, 'own'],
  ['haste', 77, 'own'], ['bless', 121, 'own'], ['holyArmor', 126, 'own'],
  ['invulnerability', 143, 'own'], ['ironSkin', 24, 'own'], ['lionheart', 141, 'own'],
  ['enchantment_invisibility', 62, 'own'], ['wraithForm', 168, 'own'],
  ['enchantment_fear', 164, 'own'], ['endurance', 123, 'own'], ['natureLink', 16, 'own'],
  ['focusMagic', 47, 'own'], ['spellLock', 54, 'own'], ['tacticalDrill', 221, 'own'],
  ['heroism', 130, 'own'], ['enchantment_flying', 56, 'own'],
  ['enchantment_waterWalking', 8, 'own'], ['windWalking', 63, 'own'], ['bloodLust', 237, 'own'],
  ['transmuteEquipment', 264, 'own'], ['divineProtection', 278, 'own'], ['sanctify', 138, 'own'],
  ['fieryFury', 86, 'own'], ['insulation', 252, 'own'], ['shadowStrike', 255, 'own'],
  ['colossalStrength', 246, 'own'], ['venom', 244, 'own'], ['planewalking', 265, 'own'],
  ['prayer', 140, 'own'], ['highPrayer', 151, 'own'], ['blazingMarch', 102, 'own'],
  ['supremeLight', 152, 'own'], ['breakthrough', 236, 'own'], ['massInvisibility', 74, 'own'],
  ['exaltation', 148, 'own'], ['rally', 345, 'own'], ['beatOfSwiftness', 254, 'own'],
  ['aetherSurge', 266, 'own'], ['blazeOfGlory', 253, 'own'], ['luckyStar', 341, 'own'],
  ['mysticSurge', 94, 'own'], ['ownTrueLight', 270, 'sideGlobal'],
  ['eyeOfHeaven', 279, 'sideGlobal'],
  ['flameBladeWarlord', 281, 'own', 'unit'], ['disciplineCombat', 271, 'own', 'unit'],
  ['zeal', 240, 'own', 'unit'], ['berserkWarlord', 280, 'own', 'unit'],
  ['darkness', 169, 'global'], ['warpReality', 117, 'global'],
  ['defenderBlur', 48, 'defenderGlobal'],
  ['hierophany', 239, 'enemy', 'roll'],
  ['blackPrayer', 174, 'enemy'], ['mindStorm', 67, 'enemy'], ['terror', 181, 'enemy'],
  ['webbed', 5, 'enemy'], ['weakness', 162, 'enemy'], ['temporalTwist', 273, 'enemy'],
  ['soulFlay', 268, 'enemy'], ['frozen', 0, 'enemy', 'statement'], ['buried', 11, 'enemy'],
  ['warpResist', 89, 'enemy', 'roll'], ['warpAttack', 89, 'enemy', 'roll'],
  ['warpDefense', 89, 'enemy', 'roll'], ['vertigo', 53, 'enemy', 'roll'],
  ['blackSleep', 165, 'enemy', 'roll'], ['shatter', 272, 'enemy', 'roll'],
  ['liability', 230, 'enemy', 'roll'], ['rust', 88, 'enemy', 'roll'],
  ['nausea', 343, 'enemy', 'roll'],
].map(([key, spell, addresses, role = null]) => ({ key, spell, addresses, role })));
// The Warlord curse whose resistance roll is its script's, not `CombatSpellEffect`'s: Hierophany
// [239], of group 14, which the compiled cast rolls none for, and whose `COSpell.CAS` block rolls
// `RND(10)` against the unit's resistance (`COSpell.CAS!NOTPERSUASIVE!`; native/caster/
// scripts_warlord.c). Each such row is a `roll` row.
const WARLORD_SCRIPT_ROLLS = Object.freeze(['hierophany']);

// Warlord's ported rows, by key, each the engine state the translation states from it
// (`casterTranslateCard`, `casterCreatePreparationContext`, caster_translate.js):
//   - wizardGlobal, `index` the owning wizard's `GlobalEnchantments[index]`: Zombie Mastery (3),
//     which `UnitCalcPre.CAS!NOTNATURELINK!` reads, Inner Power (33),
//     `UnitCalcPre.CAS!NOTWATERELEMENTALTACTIC!`'s, and Angelic Guardians (45),
//     `UnitCalc.CAS!NOTZEAL!`'s; and Holy Arms (20), Charm of Life (22), Clairvoyance (26) and
//     Reinforce Magic (29), which only the compiled recalculation reads, as CoM2's
//     (`Units.RecalculateUnits.pas`), Clairvoyance's Forester then read by the favored-terrain
//     block before `UnitCalc.CAS!TACTICIANEFFECT!`;
//   - perSide, `index` as wizardGlobal: Eternal Night (1), whose holders `ETERNALNIGHTCOUNT`
//     counts with the other holders the globals state (`UnitCalcPre.CAS!NOTUPHILL!`,
//     `UnitCalcPre.CAS!NOBLOODANDIRON!`, `UnitCalc.CAS!NOANGELICGUARDIAN!`); and Great Unbinding
//     (50), which `UnitCalcPre.CAS!NOETERNALNIGHT!`'s block and `EnterCombat.CAS`'s Confusion
//     block read of the unit's wizard and of `OPPONENT` (CLAUDE.md, *Rulings*);
//   - retort, `index` the owning wizard's `Retorts[index]`: Tactician (6), `UnitCalcPre.CAS!NOTWATERELEMENTALAUTO!`'s,
//     and Warlord (4), which the compiled level reads, as CoM2's, and the theoretical level that
//     Soul Flay reads (`UnitCalcPre.CAS~"IF (RETORT(W,Warlord)>0) THEN { THEORECTICALLEVEL"`);
//   - wizardData, `index` and `value`: the owning wizard's `Custom[index]` is `value`, the
//     Outlander wizard's `WDMuggleWizard` (7) 1, as `EnterGame.CAS` stores it
//     (`EnterGame.CAS~"SETWIZARDDATA(0,WDMuggleWizard,1);"`);
//   - research, `index`: the owning wizard has researched spell `index`, its `Spells[index]` 2, as
//     `SPELLSTATE(W, ST…)=2` tests it (`Reference docs/Warlord control set.md`, the research rows):
//     the Outlander reforms the combat part of `UnitCalcPre.CAS` reads, Ballistics Training (387),
//     Explosive (386), Magitek Engineering (`STMagitekPowerEngine`, 395), Radio (379),
//     Xenopsychology (377) and Xenoveterinary (396); and the five Masteries the Specialist block
//     reads, Gaia (320), AEther (321), Chaos (322), Life (323) and Death (324), each with `retort`
//     the Specialist retort (3) the block also requires (`UnitCalcPre.CAS!NOGOBLINPOX!`), which
//     no other read on the click's path takes;
//   - global, the globals frame's Uphill Battle, game option `SUphillBattle` (35), which
//     `SCORINGOPTION` reads (`UnitCalcPre.CAS!NOCONJURERINGPACT!`); and the combat city's
//     Gospel of Evangelism, `CEGospelOfEvangelism` (38) held by the strategic attacker, and its
//     Pestilence, `CEPestilence` (6) held by the strategic attacker, whose siege test
//     (`EnterCombat.CAS~"IF ( (CITYENCHANT(C,CEPestilence)>-1)"`) stores the defender's `CGPLAGUE`,
//     which `UnitCalcPre.CAS!NOTRUELIGHT!`'s Plague block reads (CLAUDE.md, *Rulings*: the Plague
//     event); its Dishearten Prophecy, `CEDisheartenProphesy` (40) held by player 2, which the
//     block after `UnitCalcPre.CAS!NOLUCKYSTAR!` reads; and its
//     unrest, `Custom[CDUNREST]`, which `UnitCalcPre.CAS!NOWALLOFFIRE!` reads, and its race, which
//     `UnitCalcPre.CAS!NOTSPECIALIST!` reads (`casterCombatCity`, caster_translate.js); its Cloud
//     of Shadow, `CECloudofShadow` (7), which `UnitCalc.CAS!NOTDEFENDER!` reads; and the Eternal
//     Night holders other than the cards' wizards (casterStatedWizards);
//   - homeRace, the owning wizard's `StartingRace`, which `HOMERACE` reads: Blood and Iron
//     (`UnitCalcPre.CAS!NOSOULFLAY!`, wizardGlobal 46), and the Guardian retort (8) with Lord
//     Protector researched (332), `UnitCalcPre.CAS!NOTSPECIALIST!`'s;
//   - `otherCard`, a row a script also reads of the other card's wizard, which each preparation
//     states from the other card's control as a fixed setting (CLAUDE.md, *Rulings*: in Warlord a
//     script's read of the other card's wizard): Tactician, which the sneak attack reads of both
//     wizards (`EnterCombat.CAS~"IF (RETORT(A,Tactician)=0)"`, `UnitCalc.CAS!DROPSHIP!`), and Home
//     race, which Lord Liberator reads of the strategic attacker past its research test, which no
//     input passes (`UnitCalcPre.CAS~"IF ( CITYRACE(C) <> HOMERACE(A) )"`; casterOtherCardWizard,
//     caster_translate.js);
//   - global, the combat city's Moats, Hive Network, Baray and Hillfort (MASTER.CAS `BMoats` 41,
//     `BHiveNetwork` 48, `BBaray` 49, `BHillfort` 50), which `ISBUILT` reads
//     (`UnitCalcPre.CAS!NOTWATERELEMENTALAUTO!`, `UnitCalc.CAS!NOTDEFENDER!`,
//     `UnitCalc.CAS!NOTFIRSTTURN!` onward); and the terrain the Warlord terrain Ruling states
//     (CLAUDE.md, *Rulings*): the combat tile's land type and corruption, the climate and the sea
//     map (casterWarlordTerrain, caster_translate.js);
//   - square, the kind of the unit's own square on the tactical map, `CT` of `UnitCalcPre.CAS`
//     and `UnitCalc.CAS` (the same Ruling);
//   - summon, Combat Summoned and its Lesser Demon sub-control, as CoM2's (CLAUDE.md, *Rulings*;
//     casterCardSummon, caster_translate.js); global, the Combat tile mineral, and summonSquare,
//     the kind of the square a card's Earth Elemental summon targeted, which `COSpell.CAS`'s Earth
//     Elemental block reads (`COSpell.CAS!NOTBUDDING!` onward; the Warlord mineral Ruling);
//   - dice, the dice flag Gods Play Dices' hash stored on the unit, whose statement on either card
//     turns game option `SGodsPlayDices` (36) on (CLAUDE.md, *Rulings*: the hashed-outcomes Ruling;
//     `EnterCombat.CAS!GODSARENOTGAMBLERS!-18 "DICE=%I(100*%F(TILESUM*U/100));"`, casterGameOptions,
//     caster_translate.js), which `UnitCalcPre.CAS!GODNOTPLAYDICE!`'s block reads;
//   - global, the globals frame's off-card Poxbearers unit on card A's side, which with either
//     card's Poxbearers unit states the Goblin Pox slots, a fixed setting (CLAUDE.md, *Rulings*: in
//     Warlord Goblin Pox is a fixed setting; casterPoxbearers, caster_translate.js), which
//     `UnitCalcPre.CAS!NOPLAGUE!`'s block reads;
//   - global, the globals frame's City walls, the combat city's City Walls building
//     (`BCityWalls`), intact or with every segment damaged (CLAUDE.md, *Rulings*: the city-context
//     and damaged-walls Rulings), which `EnterCombat.CAS!NOTIMESTOP!`'s Disrupt block reads; and its
//     Overland defender, the strategic defender's side (the strategic attacker and defender Ruling),
//     which every script's `ATTACKER()` and `DEFENDER()` reads;
//   - global, the globals frame's Wall of Fire, Wall of Darkness and Flying Fortress, the combat
//     city's enchantments the click's tests read (`HasWallOfFire`, `HasWallOfDarkness`,
//     `HasFlyingCity`, and Flying Fortress's floating squares in `GenerateCombatCity`;
//     native/caster/combat_start.c), which no script on the click's path reads
//     but `EnterCombat.CAS`'s Lava Smelter block (`EnterCombat.CAS~"IF (ISBUILT(C,BLavaSmelter)=1)"`),
//     on a building no control states; and the Ranged attack and its distance, the click's own
//     settings (native/caster/click.c);
//   - global, the globals frame's node aura, the combat tile's `NodeAuraOn` (CLAUDE.md, *Rulings*:
//     the node-aura Ruling), which only the compiled recalculation reads ($005A2671; no script
//     reads a node aura, only the combat tile's land type, `combatTerrain`); the combat city's
//     Heavenly Light, `Enchantments[22]`, which only the compiled defenders' package reads
//     ($0059DFF6; the click's scripts read `CEHeavenlyLight` only of the creation city, its own
//     control, and of the caster's fortress in Air Support Doctrine's summon, not executed); and
//     the events Chaos Conjunction, Nature Conjunction, Good Moon and Bad Moon (`GD.Events[2]` to
//     `[5]`), which only the compiled `DamageSpell` ($005C1141) and recalculation ($005A2741 to
//     $005A2BEC) read: no script on the click's path reads `EVENTTURN` of them;
//   - global, the globals frame's Spell Wards, the combat city's `Enchantments[10..14]`
//     (`CENatureWard`..`CEDeathWard`), as CoM2's, which only the compiled recalculation reads
//     ($005A5D36..$005A607F; CLAUDE.md, *Deliberate deviations*: a spell ward's counter of combat
//     spells is not modelled): no script on the click's path reads a ward;
//   - global, the globals frame's Chaos Surge and Chaos Embrace holders, as CoM2's: the
//     `GlobalEnchantments` 11 and 32 (`GEChaosSurge`, `GEBlazingEyes`) of players 0 upward
//     (CASTER_HOLDER_COUNTS, caster_translate.js; CLAUDE.md, *Rulings*), which only the compiled
//     recalculation reads ($005A1286, $005A1E26; no script on the click's path reads them or
//     `CHAOSEMBRACECOUNT`); and the Hurricane holders, the slots of `CGHurricane` (24) the storm
//     of `EnterCombat.CAS` stores (CLAUDE.md, *Rulings*: the hashed-outcomes Ruling), which only
//     the block after `UnitCalc.CAS!NOAETHERSURGE!` reads (hurricane_stated,
//     native/caster/scripts_warlord.c);
//   - receivedBonus, `field` as CoM2's: the off-card units' strongest contribution, which
//     `BuildAuraTable` enters under the Holy Bonus and Prayermaster kinds (CLAUDE.md, *Rulings*;
//     native/caster/recalculate.c); no Warlord script reads the aura table or these kinds;
//   - ally, the off-card units of the card's original side in the combat that the scripts' loops
//     over the combat tile's units and over every unit visit (CLAUDE.md, *Rulings*: a Warlord
//     script's loop over the units on the combat tile; ally_units, native/caster/scripts_warlord.c):
//     a unit with Wind Walking, which `UnitCalc.CAS!THEIRTURN!`'s count reads and, as in CoM2,
//     `InitIncombatStatus` reads as a unit of the card's side (CLAUDE.md, *Rulings*: the Ally has
//     Wind Walking control; native/caster/combat_start.c); a unit with Lucky Star, which
//     `UnitCalcPre.CAS!NOTOURHERO!`'s count reads; that many Goblins, and one Goblin Warboss
//     (type 350) besides them, which `UnitCalc.CAS!NOTCOUNTGOBLIN!`'s count reads; and an engineer,
//     which `UnitCalc.CAS!NOTCOUNTMECHANIC!`'s count reads;
//   - what `CreateUnit.CAS` reads of the owning wizard: Rocketry (390), Military Drilling (389),
//     Heat Power Engine (385), Temporal Engineering (`STMagitekAntiGravityDrive`, 397), Armorclad
//     (391) and Magitek Science (`STMagitekMaterialScience`, 394) researched; the Alchemist (1) and
//     Artificer (13) retorts; Crusade (18), Survival Instinct (24), Enlightenment (16) and Natural
//     Selection (44), which the compiled recalculation reads as in CoM2 and `UnitCalcPre.CAS` reads
//     Crusade with; and creationCity, the city that built the unit (WARLORD_CREATION_BUILDINGS, …);
//   - research, Obsolescence Rearmament (384), which only `OverlandEndTurn.CAS`'s pass reads: its
//     mark states that the pass ran on the unit (CLAUDE.md, *Rulings*), a stage the preparation
//     runs where the owner has researched it (native/caster/prepare.c);
//   - request, each row of the request list (WARLORD_REQUEST_ROWS) on the card, and
//     globalRequest, each in the globals frame;
//   - unitsIni, the unit's abilities (WARLORD_UNITS_INI_ROWS), as CoM2's: a roster card's template
//     row states them, and a custom card's section the key or `CustomN` slot each control states
//     (CASTER_CUSTOM_ABILITY_KEYS, CASTER_CUSTOM_SLOT_KEYS, caster_translate.js).
const WARLORD_UNITS_INI_ROWS = Object.freeze(['stoningGaze', 'stoningTouch', 'deathGaze',
  'deathTouch', 'doomGaze', 'createUndead', 'lifeSteal', 'poison', 'holyBonus', 'resistanceToAll',
  'exorcise', 'destruction', 'armorPiercing', 'largeShield', 'lightningResist', 'fear',
  'longRange', 'lucky', 'coldImmunity', 'magicImmunity', 'deathImmunity', 'missileImmunity',
  'merging', 'doom', 'negateFirstStrike', 'fireImmunity', 'nonCorporeal', 'firstStrike',
  'poisonImmunity', 'flying', 'stoningImmunity', 'illusion', 'supernatural', 'illusionImmunity',
  'teleporting', 'immolation', 'invisibility', 'weaponImmunity', 'amplifier', 'mountaineer',
  'bloodSucker', 'rage', 'customAttribute', 'sailing', 'forester', 'sapiens', 'lordOfStorm',
  'waterWalking', 'mariner', 'caster', 'transport', 'wallCrusher', 'noHealing',
  'innateWindWalking', 'innateDarkForce']);
const WARLORD_PORTED = Object.freeze({
  ...Object.fromEntries(WARLORD_UNITS_INI_ROWS.map(key => [key, { kind: 'unitsIni' }])),
  zombieMastery: { kind: 'wizardGlobal', index: 3 },
  outlanderWizard: { kind: 'wizardData', index: 7, value: 1 },
  ballisticsTraining: { kind: 'research', index: 387 },
  explosive: { kind: 'research', index: 386 },
  magitekEngineering: { kind: 'research', index: 395 },
  radio: { kind: 'research', index: 379 },
  xenopsychology: { kind: 'research', index: 377 },
  xenoveterinary: { kind: 'research', index: 396 },
  uphillBattle: { kind: 'global', option: 35 },
  godsPlayDicesFlag: { kind: 'dice' },
  poxHost: { kind: 'global' },
  cityWalls: { kind: 'global' },
  strategicDefender: { kind: 'global' },
  nodeAura: { kind: 'global' },
  heavenlyLight: { kind: 'global' },
  chaosConjunction: { kind: 'global' },
  badMoon: { kind: 'global' },
  goodMoon: { kind: 'global' },
  natureConjunction: { kind: 'global' },
  chaosSurge: { kind: 'global' },
  blazingEyes: { kind: 'global' },
  hurricaneHolders: { kind: 'global' },
  wallOfFire: { kind: 'global' },
  wallOfDarkness: { kind: 'global' },
  flyingFortress: { kind: 'global' },
  spellWardLife: { kind: 'global' },
  spellWardDeath: { kind: 'global' },
  spellWardChaos: { kind: 'global' },
  spellWardNature: { kind: 'global' },
  spellWardSorcery: { kind: 'global' },
  rangedCheck: { kind: 'global' },
  rangedDist: { kind: 'global' },
  enchantment_holyBonus: { kind: 'receivedBonus', field: 'holy_bonus' },
  enchantment_resistanceToAll: { kind: 'receivedBonus', field: 'resistance_to_all' },
  allyWindWalking: { kind: 'ally', member: 'ally_wind_walking' },
  luckyStarAlly: { kind: 'ally', member: 'ally_lucky_star' },
  allyGoblins: { kind: 'ally', member: 'ally_goblins' },
  allyWarboss: { kind: 'ally', member: 'ally_warboss' },
  mechanicalExpert: { kind: 'ally', member: 'ally_engineer' },
  innerPower: { kind: 'wizardGlobal', index: 33 },
  holyArms: { kind: 'wizardGlobal', index: 20 },
  charmOfLife: { kind: 'wizardGlobal', index: 22 },
  clairvoyance: { kind: 'wizardGlobal', index: 26 },
  reinforceMagic: { kind: 'wizardGlobal', index: 29 },
  warlordRetort: { kind: 'retort', index: 4 },
  greatUnbinding: { kind: 'perSide', index: 50 },
  tactician: { kind: 'retort', index: 6, otherCard: true },
  gaiaMastery: { kind: 'research', index: 320, retort: 3 },
  aetherMastery: { kind: 'research', index: 321, retort: 3 },
  chaosMastery: { kind: 'research', index: 322, retort: 3 },
  lifeMastery: { kind: 'research', index: 323, retort: 3 },
  deathMastery: { kind: 'research', index: 324, retort: 3 },
  bloodAndIron: { kind: 'wizardGlobal', index: 46 },
  guardian: { kind: 'retort', index: 8 },
  lordProtector: { kind: 'research', index: 332 },
  homeRace: { kind: 'homeRace', otherCard: true },
  gospelOfEvangelism: { kind: 'global' },
  pestilence: { kind: 'global' },
  disheartenProphecy: { kind: 'global' },
  cityRace: { kind: 'global' },
  cityUnrest: { kind: 'global' },
  angelicGuardians: { kind: 'wizardGlobal', index: 45 },
  eternalNight: { kind: 'perSide', index: 1 },
  eternalNightOthers: { kind: 'global' },
  windMastery: { kind: 'wizardGlobal', index: 27 },
  rulerOfUnderworld: { kind: 'perSide', index: 30 },
  rulerOfUnderworldOther: { kind: 'global' },
  stateOfRot: { kind: 'perSide', index: 47 },
  energyBeamWeapons: { kind: 'research', index: 398 },
  psychoConverter: { kind: 'research', index: 399 },
  pneumaReactor: { kind: 'research', index: 400 },
  cloudOfShadow: { kind: 'global' },
  hillfort: { kind: 'global' },
  fortification: { kind: 'global' },
  baray: { kind: 'global' },
  hiveNetwork: { kind: 'global' },
  combatSquare: { kind: 'square' },
  rocketry: { kind: 'research', index: 390 },
  militaryDrilling: { kind: 'research', index: 389 },
  heatPowerEngine: { kind: 'research', index: 385 },
  temporalEngineering: { kind: 'research', index: 397 },
  armorcladReform: { kind: 'research', index: 391 },
  magitekScience: { kind: 'research', index: 394 },
  obsolescenceRearmament: { kind: 'research', index: 384 },
  alchemist: { kind: 'retort', index: 1 },
  artificer: { kind: 'retort', index: 13 },
  crusade: { kind: 'wizardGlobal', index: 18 },
  survivalInstinct: { kind: 'wizardGlobal', index: 24 },
  enlightenment: { kind: 'wizardGlobal', index: 16 },
  naturalSelection: { kind: 'wizardGlobal', index: 44 },
  creationCity: { kind: 'creationCity', role: 'built' },
  creationCityRace: { kind: 'creationCity', role: 'race' },
  creationFamine: { kind: 'creationCity', role: 'famine' },
  ...Object.fromEntries(WARLORD_CREATION_BUILDINGS.map(([key, , index]) =>
    [key, { kind: 'creationCity', role: 'building', index }])),
  ...Object.fromEntries(WARLORD_CREATION_ENCHANTMENTS.map(([key, , index, role]) =>
    [key, { kind: 'creationCity', role, index }])),
  ...Object.fromEntries(WARLORD_CREATION_ORES.map(([key, , index]) =>
    [key, { kind: 'creationCity', role: 'ore', index }])),
  combatTerrain: { kind: 'global' },
  combatCorrupted: { kind: 'global' },
  climate: { kind: 'global' },
  seaMap: { kind: 'global' },
  combatMineral: { kind: 'global' },
  combatSummoned: { kind: 'summon' },
  lesserDemon: { kind: 'summon' },
  earthElementalSquare: { kind: 'summonSquare' },
  ...Object.fromEntries(WARLORD_REQUEST_ROWS.map(({ key, addresses, role }) => [key,
    { kind: COM2_GLOBAL_ADDRESSES.includes(addresses) ? 'globalRequest'
      : role === 'marker' ? 'mutation' : 'request' }])),
});
function warlordControls(rows) {
  const keys = new Set(rows.map(row => row.key));
  for (const key of Object.keys(WARLORD_PORTED)) {
    if (!keys.has(key)) {
      throw new Error(`Control tables: Warlord ports '${key}', which it does not offer.`);
    }
  }
  return Object.freeze(rows.map(row => (WARLORD_PORTED[row.key]
    ? Object.freeze({ ...row, ...WARLORD_PORTED[row.key] }) : row)));
}

// Warlord's controls, as its control set decided them (`Reference docs/Warlord control set.md`,
// whose verdicts and D1-D10 answers state each row's source): every row unported until the row that
// ports its effect gives it its kind. The inputs only a ported script defines (the creation city
// and the neutral options' drawn outcomes) are added with their ports (user, 2026-11-21); Lord
// Liberator's are not offered (user, 2026-11-24). A ported row (WARLORD_PORTED)
// takes its kind in its unported row's place, and its description from WARLORD_DESCRIPTIONS once
// the page publishes Warlord results (warlordDescribedRows).
const WARLORD_CONTROLS = warlordControls(unportedControls({
  panel: [
    // The unit's `UNITS.INI` keys.
    ['stoningGaze', 'Stoning Gaze'], ['stoningTouch', 'Stoning Touch'],
    ['deathGaze', 'Death Gaze'], ['deathTouch', 'Death Touch'], ['doomGaze', 'Doom Gaze'],
    ['createUndead', 'Create Undead'], ['lifeSteal', 'Life Steal'], ['poison', 'Poison Touch'],
    ['holyBonus', 'Holy bonus'], ['resistanceToAll', 'Res. to all'], ['exorcise', 'Exorcise'],
    ['destruction', 'Destruction'], ['armorPiercing', 'Armor Piercing'],
    ['largeShield', 'Large Shield'], ['lightningResist', 'Lightning Resist'],
    ['fear', 'Cause Fear'], ['longRange', 'Long Range'],
    ['lucky', 'Lucky'], ['coldImmunity', 'Cold Immunity'], ['magicImmunity', 'Magic Immunity'],
    ['deathImmunity', 'Death Immunity'], ['missileImmunity', 'Missile Immunity'],
    ['merging', 'Merging'], ['doom', 'Doom Damage'], ['negateFirstStrike', 'Negate First Strike'],
    ['fireImmunity', 'Fire Immunity'], ['nonCorporeal', 'Non-Corporeal'],
    ['firstStrike', 'First Strike'], ['poisonImmunity', 'Poison Immunity'], ['flying', 'Flying'],
    ['stoningImmunity', 'Stoning Immunity'], ['illusion', 'Illusion'],
    ['supernatural', 'Supernatural'], ['illusionImmunity', 'Illusion Immunity'],
    ['teleporting', 'Teleporting'], ['immolation', 'Immolation'],
    ['invisibility', 'Invisibility'], ['weaponImmunity', 'Weapon Immunity'],
    ['amplifier', 'Amplifier'], ['mountaineer', 'Mountaineer'], ['bloodSucker', 'Blood Sucker'],
    ['rage', 'Rage'], ['customAttribute', 'Custom attribute'], ['sailing', 'Sailing'],
    ['forester', 'Forester'], ['sapiens', 'Sapiens'], ['lordOfStorm', 'Lord of Storm'],
    ['waterWalking', 'Water Walking'], ['mariner', 'Mariner'], ['caster', 'Caster'],
    ['transport', 'Transport'], ['wallCrusher', 'Wall Crusher'], ['noHealing', 'No Healing'],
    ['innateWindWalking', 'Wind Walking'], ['innateDarkForce', 'Dark Force'],
    // The card's statements of the unit.
    ['undead', 'Undead'], ['combatSummoned', 'Combat Summoned'], ['lesserDemon', 'Lesser Demon'],
    ['animatedEarlierWay', 'Animated earlier'], ['frozen', 'Frozen'],
    ['buried', 'Buried'],
    // What the side's other units supply.
    ['enchantment_resistanceToAll', 'Received res. to all'],
    ['enchantment_holyBonus', 'Received holy bonus'], ['allyWindWalking', 'Ally has Wind Walking'],
    ['luckyStarAlly', 'Ally has Lucky Star'], ['mechanicalExpert', 'Ally engineer present'],
    ['allyGoblins', 'Ally Goblins'], ['allyWarboss', 'Ally Warboss present'],
    // Spells cast on the unit, and combat enchantments of its side.
    ['resistElements', 'Resist Elements'], ['elementalArmor', 'Elemental Armor'],
    ['prayer', 'Prayer'], ['highPrayer', 'High Prayer'], ['trueSight', 'True Sight'],
    ['bless', 'Bless'], ['invulnerability', 'Invulnerability'], ['holyWeapon', 'Holy Weapon'],
    ['lionheart', 'Lionheart'], ['holyArmor', 'Holy Armor'], ['heroism', 'Heroism'],
    ['exaltation', 'Exaltation'], ['enchantment_fear', 'Cloak of Fear'],
    ['animated', 'Animate Dead'], ['blackSleep', 'Black Sleep'], ['blackPrayer', 'Black Prayer'],
    ['raiseDead', 'Raise Dead'], ['weakness', 'Weakness'], ['wraithForm', 'Wraith Form'],
    ['terror', 'Terror'], ['ccDefense', 'CC: +Defense'], ['ccFireBreath', 'CC: +Fire Breath'],
    ['ccFlight', 'CC: +Flight'], ['enchantment_immolation', 'Immolation'], ['shatter', 'Shatter'],
    ['warpAttack', 'Warp: Attack'], ['warpDefense', 'Warp: Defense'],
    ['warpResist', 'Warp: Resist'], ['ironSkin', 'Iron Skin'],
    ['enchantment_invisibility', 'Invisibility'], ['enchantment_magicImmunity', 'Magic Immunity'],
    ['guardianWind', 'Guardian Wind'], ['enchantment_flying', 'Flight'],
    ['massInvisibility', 'Mass Invisibility'], ['resistMagic', 'Resist Magic'],
    ['haste', 'Haste'], ['vertigo', 'Vertigo'], ['mindStorm', 'Mind Storm'],
    ['supremeLight', 'Supreme Light'], ['endurance', 'Endurance'], ['bloodLust', 'Blood Lust'],
    ['mysticSurge', 'Mystic Surge'], ['blazingMarch', 'Blazing March'],
    ['focusMagic', 'Focus Magic'], ['spellLock', 'Spell Lock'],
    ['tacticalDrill', 'Tactical Drill'], ['disciplineCombat', 'Discipline'],
    ['breakthrough', 'Breakthrough'], ['webbed', 'Web'],
    ['enchantment_waterWalking', 'Water Walking'], ['windWalking', 'Wind Walking'],
    ['apotheosis', 'Apotheosis'], ['liability', 'Liability'], ['natureLink', 'Nature Link'],
    ['flameBladeWarlord', 'Flame Blade'], ['rebuild', 'Rebuild'], ['spiritLink', 'Spirit Link'],
    ['luckyStar', 'Lucky Star'], ['rally', 'Rally'], ['nausea', 'Conjuring Pact'],
    ['divineProtection', 'Divine Protection'], ['eyeOfHeaven', 'Eye of Heaven'],
    ['sanctify', 'Sanctify'], ['zeal', 'Zeal'], ['hierophany', 'Hierophany'],
    ['shadowStrike', 'Shadow Strike'], ['revenant', 'Revenant'], ['vampirism', 'Vampirism'],
    ['soulFlay', 'Soul Flay'], ['berserkWarlord', 'Berserk'],
    ['blazeOfGlory', 'Blaze of Glory'], ['fieryFury', 'Fiery Fury'], ['insulation', 'Insulation'],
    ['beatOfSwiftness', 'Beat of Swiftness'], ['rust', 'Rust'],
    ['colossalStrength', 'Colossal Strength'], ['venom', 'Venom'],
    ['transmuteEquipment', 'Transmute Equipment'], ['planewalking', 'Planewalking'],
    ['temporalTwist', 'Temporal Twist'], ['aetherSurge', 'Aether Surge'],
    ['ownTrueLight', 'True Light'],
    // The owning wizard: its global enchantments, retorts and research.
    ['holyArms', 'Holy Arms'], ['charmOfLife', 'Charm of Life'], ['crusade', 'Crusade'],
    ['survivalInstinct', 'Survival Instinct'], ['innerPower', 'Inner Power'],
    ['reinforceMagic', 'Reinforce Magic'], ['windMastery', 'Wind Mastery'],
    ['clairvoyance', 'Clairvoyance'], ['zombieMastery', 'Zombie Mastery'],
    ['bloodAndIron', 'Blood and Iron'], ['angelicGuardians', 'Angelic Guardians'],
    ['eternalNight', 'Eternal Night'], ['rulerOfUnderworld', 'Ruler of Underworld'],
    ['greatUnbinding', 'Great Unbinding'], ['stateOfRot', 'State of Rot'],
    ['guardian', 'Guardian retort'], ['tactician', 'Tactician retort'],
    ['warlordRetort', 'Warlord retort'], ['artificer', 'Artificer retort'],
    ['outlanderWizard', 'Outlander wizard'],
    ['ballisticsTraining', 'Ballistics Training'], ['explosive', 'Explosive reform'],
    ['magitekEngineering', 'Magitek Engineering'], ['radio', 'Radio'],
    ['xenopsychology', 'Xenopsychology'], ['xenoveterinary', 'Xenoveterinary'],
    ['energyBeamWeapons', 'Energy Beam Weapons'], ['psychoConverter', 'Psycho Converter'],
    ['pneumaReactor', 'Pneuma Reactor'], ['obsolescenceRearmament', 'Obsolescence Rearmament'],
    ['gaiaMastery', 'Specialist Gaia Mastery'], ['aetherMastery', 'Specialist AEther Mastery'],
    ['chaosMastery', 'Specialist Chaos Mastery'], ['lifeMastery', 'Specialist Life Mastery'],
    ['deathMastery', 'Specialist Death Mastery'], ['lordProtector', 'Lord Protector'],
    ['homeRace', 'Home race'], ['alchemist', 'Alchemist retort'],
    ['enlightenment', 'Enlightenment'], ['naturalSelection', 'Natural Selection'],
    ['rocketry', 'Rocketry'], ['militaryDrilling', 'Military Drilling'],
    ['heatPowerEngine', 'Heat Power Engine'], ['temporalEngineering', 'Temporal Engineering'],
    ['armorcladReform', 'Armorclad'], ['magitekScience', 'Magitek Science'],
    // The city that built the unit (`CreateUnit.CAS`).
    ['creationCity', 'Built in a city'], ['creationCityRace', 'Creation city race'],
    ['creationFamine', 'Creation city famine'],
    ...WARLORD_CREATION_BUILDINGS.map(([key, label]) => [key, label]),
    ...WARLORD_CREATION_ENCHANTMENTS.map(([key, label]) => [key, label]),
    ...WARLORD_CREATION_ORES.map(([key, label]) => [key, label]),
    // The unit's square on the tactical map, and a summoned Earth Elemental's.
    ['combatSquare', 'Combat square'], ['earthElementalSquare', 'Earth Elemental summon square'],
    ['godsPlayDicesFlag', 'Gods Play Dices: dice'],
  ],
  specialFlags: [],
  globals: [
    ['nodeAura', 'Node aura'], ['wallOfFire', 'Wall of Fire'], ['darkness', 'Darkness'],
    ['eternalNightOthers', 'Eternal Night, other holders'],
    ['rulerOfUnderworldOther', 'Ruler of Underworld, another holder'],
    ['chaosSurge', 'Chaos Surge holders'], ['rangedCheck', 'Ranged attack'],
    ['rangedDist', 'Ranged attack distance'], ['warpReality', 'Warp Reality'],
    ['chaosConjunction', 'Chaos Conjunction'], ['hurricaneHolders', 'Hurricane holders'],
    ['badMoon', 'Bad Moon'], ['goodMoon', 'Good Moon'],
    ['natureConjunction', 'Nature Conjunction'], ['defenderBlur', 'Blur'],
    ['poxHost', 'Off-card Poxbearers in the combat'], ['blazingEyes', 'Chaos Embrace holders'],
    ['uphillBattle', 'Uphill Battle'],
    ['combatTerrain', 'Combat tile terrain'], ['combatCorrupted', 'Combat tile corrupted'],
    ['combatMineral', 'Combat tile mineral'], ['climate', 'Climate'], ['seaMap', 'Sea map'],
    ['cityWalls', 'City walls'], ['wallOfDarkness', 'Wall of Darkness'],
    ['heavenlyLight', 'Heavenly Light'], ['cloudOfShadow', 'Cloud of Shadow'],
    ['flyingFortress', 'Flying Fortress'], ['disheartenProphecy', 'Dishearten Prophecy'],
    ['hillfort', 'Hillfort'], ['fortification', 'Moats'], ['baray', 'Baray'],
    ['hiveNetwork', 'Hive Network'], ['gospelOfEvangelism', 'Gospel of Evangelism'],
    ['pestilence', 'Pestilence'], ['cityRace', 'City race'], ['cityUnrest', 'City unrest'],
    ...[['spellWardLife', 'Life'], ['spellWardDeath', 'Death'], ['spellWardChaos', 'Chaos'],
      ['spellWardNature', 'Nature'], ['spellWardSorcery', 'Sorcery']]
      .map(([key, realm]) => [key, `Spell Ward: ${realm}`]),
    ['strategicDefender', 'Overland defender'],
  ],
}));
const WARLORD_REQUESTS = modernRequestList('Warlord', WARLORD_CONTROLS, WARLORD_REQUEST_ROWS);
// The curse cast before every other Warlord request that hinders the unit's side (CLAUDE.md,
// *Rulings*, the cast-order Ruling).
const WARLORD_FIRST_CURSE = 'hierophany';
// The cast-order group of a Warlord request row: com2RequestCastGroup's, except that
// WARLORD_FIRST_CURSE opens the curses, in group 1 whatever its roll.
function warlordRequestCastGroup(row) {
  return row.key === WARLORD_FIRST_CURSE ? 1 : com2RequestCastGroup(row);
}
// The Warlord rows that are no conversion are in non-decreasing cast-order group, as CoM2's are,
// and WARLORD_FIRST_CURSE is the first curse among them; halts when the page loads otherwise.
WARLORD_REQUESTS.filter(row => !row.conversion).reduce((group, row) => {
  const rowGroup = warlordRequestCastGroup(row);
  if (rowGroup < group) {
    throw new Error(`Control tables: the Warlord request '${row.key}' is in cast-order group `
      + `${rowGroup} and follows group ${group}.`);
  }
  return rowGroup;
}, 0);
if (WARLORD_REQUESTS.find(row => !row.conversion && row.addresses === 'enemy')?.key
    !== WARLORD_FIRST_CURSE) {
  throw new Error(`Control tables: the Warlord request list's first curse is not `
    + `'${WARLORD_FIRST_CURSE}'.`);
}

// Warlord's descriptions of its ported rows, by key, in COM2_DESCRIPTIONS' form. A ported row takes
// its entry once the page publishes Warlord results (warlordDescribedRows); until then every row
// keeps the unported description (TOOLTIPS.md). They follow the Caster port, which Warlord shares
// with CoM2 (COM2_DESCRIPTIONS' sources), with Warlord's own `spells.ini` (`WARLORD_INI`), and the
// Warlord scripts as native/caster/scripts_warlord.c ports them. A curse's `resistance < N` is 10
// less its `spells.ini` savepenalty, as CoM2's; a group-16 curse's target test is CoM2's, of normal
// units. A compiled effect reads Warlord's `MODDING.INI` (the WARLORD arm of caster_native.h's
// `VAR_` constants), which differs from CoM2's in Bless, Blazing March and Flame Blade.
// A group-15 spell's target test reads the persistent record's Fantastic (`ValidUnitSpellTarget`,
// $0053DCC5), which Apotheosis sets ($0059A3E3) and Spirit Link clears on a Fantastic unit
// (`OLSpell.CAS!NOTSENTIENTGRANTING!` block).
const WARLORD_GROUP15_TARGETS_LINE = 'Valid targets: normal units, including those made undead or '
  + 'Fantastic,\nand Fantastic units with Spirit Link.';
const WARLORD_VERSION_NAME = 'Warlord 1.5.12.9';
// A creation-city resource count's meaning: its uncorrupted tiles in the city's range that no
// other city's range covers, each of which `OREINRANGE` counts 2 (`GetOreAtCity`,
// native/caster/scripts.c).
const WARLORD_RESOURCE_TILES_LINE = "Uncorrupted tiles of it in the city's range that no other "
  + "city's range\ncovers.\n";
const WARLORD_DESCRIPTIONS = Object.freeze({
  // The unit's abilities (WARLORD_UNITS_INI_ROWS). Those whose effect is the compiled code's alone,
  // with the `MODDING.INI` values CoM2's also has, are CoM2's: no Warlord script on the click's
  // path reads them but the blocks of the controls whose descriptions state it.
  stoningGaze: COM2_DESCRIPTIONS.stoningGaze,
  deathGaze: COM2_DESCRIPTIONS.deathGaze,
  doomGaze: COM2_DESCRIPTIONS.doomGaze,
  stoningTouch: COM2_DESCRIPTIONS.stoningTouch,
  deathTouch: COM2_DESCRIPTIONS.deathTouch,
  lifeSteal: COM2_DESCRIPTIONS.lifeSteal,
  poison: COM2_DESCRIPTIONS.poison,
  exorcise: COM2_DESCRIPTIONS.exorcise,
  destruction: COM2_DESCRIPTIONS.destruction,
  createUndead: COM2_DESCRIPTIONS.createUndead,
  armorPiercing: COM2_DESCRIPTIONS.armorPiercing,
  largeShield: COM2_DESCRIPTIONS.largeShield,
  lightningResist: COM2_DESCRIPTIONS.lightningResist,
  longRange: COM2_DESCRIPTIONS.longRange,
  lucky: COM2_DESCRIPTIONS.lucky,
  coldImmunity: COM2_DESCRIPTIONS.coldImmunity,
  missileImmunity: COM2_DESCRIPTIONS.missileImmunity,
  merging: COM2_DESCRIPTIONS.merging,
  doom: COM2_DESCRIPTIONS.doom,
  negateFirstStrike: COM2_DESCRIPTIONS.negateFirstStrike,
  fireImmunity: COM2_DESCRIPTIONS.fireImmunity,
  firstStrike: COM2_DESCRIPTIONS.firstStrike,
  poisonImmunity: COM2_DESCRIPTIONS.poisonImmunity,
  stoningImmunity: COM2_DESCRIPTIONS.stoningImmunity,
  illusion: COM2_DESCRIPTIONS.illusion,
  supernatural: COM2_DESCRIPTIONS.supernatural,
  teleporting: COM2_DESCRIPTIONS.teleporting,
  innateWindWalking: COM2_DESCRIPTIONS.innateWindWalking,
  caster: COM2_DESCRIPTIONS.caster,
  transport: COM2_DESCRIPTIONS.transport,
  wallCrusher: COM2_DESCRIPTIONS.wallCrusher,
  amplifier: COM2_DESCRIPTIONS.amplifier,
  noHealing: COM2_DESCRIPTIONS.noHealing,
  innateDarkForce: COM2_DESCRIPTIONS.innateDarkForce,
  // The auras, as CoM2's.
  holyBonus: COM2_DESCRIPTIONS.holyBonus,
  resistanceToAll: COM2_DESCRIPTIONS.resistanceToAll,
  // Melee Fear reads the attacker's persistent Death Immunity ($005B1D1C); Animate Dead, Animated
  // earlier by Animate Dead, Vampirism, Revenant and Necropolis store `EncUndead`, whose Death
  // Immunity the compiled Undead block stores on the calculated record ($0059FBF4), and Divine
  // Protection's is `UnitCalcPre.CAS!NODIVINEPROTECT!` block's calculated store.
  fear: { tooltip: 'In melee, each opposing figure makes a resistance check vs Death at −3;\n'
    + 'each failure keeps that figure from attacking.\n'
    + `${WARLORD_VERSION_NAME} bug: Death Immunity from Animate Dead, Animated earlier\n`
    + 'by Animate Dead, Vampirism, Revenant, Divine Protection or a Necropolis\n'
    + 'does not block Cause Fear.' },
  // The curses' and conversions' refusals are the target screen's (`ValidUnitSpellTarget`'s tail,
  // Warlord's `spells.ini` tags), Conjuring Pact's the resistance of 100 Magic Immunity gives its
  // roll (`GetEffectiveResistance`, $00595BEF), the statements' run_statement's and Buried's
  // SpellCracksCall_CAS's (native/caster/requests.c, scripts_warlord.c), and the conversions'
  // CoM2's; Frozen reads the unit's Cold Immunity, Non-Corporeal and Immolation enchantment, not
  // the innate Immolation (`CombatEndTurn.CAS~"(GETENCHANTMENTFLAG(U,EncImmolation,0)=0) THEN {"`).
  magicImmunity: { tooltip: '100 defense against magical ranged and breath attacks.\n'
    + 'Blocks Stoning Gaze, Death Gaze, Stoning Touch, Death Touch, Life Steal,\n'
    + 'Exorcise, Destruction, Create Undead, Cause Fear, Immolation and Wall of\n'
    + 'Fire.\n'
    + 'Blocks Weakness, Mind Storm, Soul Flay, Warp: Resist, Warp: Attack, Warp:\n'
    + 'Defense, Vertigo, Black Sleep, Shatter, Liability, Rust and Conjuring Pact.\n'
    + 'Blocks Animate Dead, Animated earlier and the Undead marker.' },
  deathImmunity: { tooltip: 'Blocks Death Gaze, Death Touch, Life Steal, Create Undead and Cause '
    + 'Fear.\nBlocks Black Sleep and Liability.\n'
    + 'Blocks the Undead marker and Animated earlier by Necromancy.' },
  illusionImmunity: { tooltip: "Blocks Illusion.\nThe unit's attacks ignore Invisibility and "
    + 'Blur, and it can make ranged\nattacks through Wall of Darkness.\n'
    + 'Blocks Mind Storm, Vertigo and Liability.' },
  nonCorporeal: { tooltip: 'Can take part in water combat.\n'
    + 'Blocks Web, Frozen and Buried.\n'
    + 'Blocks the Undead marker and Animated earlier by Necromancy.' },
  flying: { tooltip: 'Opponents that neither fly nor have a thrown, breath or gaze attack\n'
    + 'cannot melee the unit.\nCan take part in water combat.\nBlocks Wall of Fire.\n'
    + 'Blocks Buried.' },
  immolation: { tooltip: "Each of the unit's melee attacks also makes a strength-10 attack at "
    + '30%\nTo hit on every opposing figure; no figure takes more than its HP.' },
  // `BlurInvisibilityTotalReduction=40` (`MODDING.INI`; `ApplyAttack`, $005B2FA1).
  invisibility: { tooltip: 'Opponents cannot make ranged attacks on the unit.\n'
    + 'Each hit scored on the unit has a 20% chance to be negated, or 40% with\nBlur.\n'
    + 'Does not apply to Immolation or Wall of Fire.' },
  // `WeaponImmunityDefenseBonus=10` (`MODDING.INI`; `EffectiveDefense`).
  weaponImmunity: { tooltip: '+10 defense against melee, thrown, missile and boulder attacks '
    + 'from\nunits without magical weapons.\nFantastic units have magical weapons.' },
  // `BloodsuckerDamage=2` and `BloodsuckerHealing=2` (`MODDING.INI`; $005B3271, $005B3290).
  bloodSucker: { tooltip: "When one of the unit's attacks deals damage, it deals 2 more, and "
    + 'the unit\nheals 2 damage.' },
  // Without a city a unit's Sailing does not state water (CLAUDE.md, *Rulings*: the Warlord
  // terrain Ruling); with one the matchup is refused (CLAUDE.md, *Deliberate deviations*).
  sailing: { tooltip: 'Can take part in water combat.\n'
    + 'With a city, the matchup is considered invalid.' },
  // The terrain flags: the favored-terrain block before `UnitCalc.CAS!TACTICIANEFFECT!` on the
  // unit's stated square, and its Tactician arm after it; Water Walking also `Seaworthy`'s.
  waterWalking: { tooltip: 'Can take part in water combat.\n'
    + 'On an Ice or Swamp square: +5% To hit and +1 defense, or more with the\n'
    + 'Tactician retort (see Tactician retort tooltip).' },
  forester: { tooltip: 'On a Forest or Pine square: +5% To hit and +1 defense, or more with '
    + 'the\nTactician retort (see Tactician retort tooltip).' },
  mountaineer: { tooltip: 'On a Rock 2 or Mountain square: +5% To hit and +1 defense, or more '
    + 'with\nthe Tactician retort (see Tactician retort tooltip).' },
  // Rage, `Custom17`: `UnitCalcPre.CAS!NORAGE!` block, before the compiled recalculation, of
  // `GETDAMAGE(U,0)`, the persistent total damage, and the persistent HP the recalculation has
  // copied.
  rage: { tooltip: '+1 melee strength per figure lost, even at melee strength 0, and +1 ranged\n'
    + 'strength per figure lost: its Damage Taken divided by its HP before\n'
    + 'bonuses, rounded down.' },
  // `Custom19` (`SCustomAttribute`): 1 Mechanical, read by `CreateUnit.CAS`, the reforms'
  // blocks and the engineer count; 2 Clergy, read by `UnitCalcPre.CAS!NOTSANCTIFY!` block and
  // `UnitCalc.CAS`'s Focus Magic and Sanctify blocks, whose mana the Supreme Light test reads; 3
  // Tangling Root, whose `UnitCalc.CAS!NOTANGLINGROOT!` block halts as a support gap.
  customAttribute: { tooltip: 'Mechanical: see the tooltips of the Artificer retort, Ally '
    + 'engineer\npresent, Armorclad, Heat Power Engine, Temporal Engineering, Magitek\n'
    + 'Science, Energy Beam Weapons, Psycho Converter, Pneuma Reactor,\n'
    + 'Obsolescence Rearmament and Creation city: Academy.\n'
    + 'Clergy: with Sanctify, the unit becomes Fantastic and gets mana (see\n'
    + 'Sanctify tooltip).\n'
    + `Tangling Root: not yet supported on ${WARLORD_VERSION_NAME}: a card that states\n`
    + 'it shows no result.' },
  // Sapiens, `Custom13` 14: the test after `UnitCalcPre.CAS!NOMAGITEKENGINE!`, which lets a
  // persistently Fantastic unit into the reforms up to `UnitCalcPre.CAS!NOTSAPIENS!`.
  sapiens: { tooltip: 'Fantastic units: Explosive reform, Ballistics Training, Xenopsychology '
    + 'and\nRadio apply as to normal units (see their tooltips).' },
  // Lord of Storm, `Custom2`: the skip of the Hurricane block (`UnitCalc.CAS!NOHURRICANE!`).
  lordOfStorm: { tooltip: 'Blocks Hurricane.' },
  // Mariner, `Custom1`: `UnitCalcPre.CAS!NOTMARINER!` block, on the squares the sea map states;
  // its movement changes no click.
  mariner: { tooltip: 'Mariner: on a sea map, grants Fire Immunity (see ability tooltip).\n'
    + 'Echo of Abyss: on a sea map or a Sorcery Node tile, +10% To block; grants\n'
    + 'Fire Immunity and Invisibility (see ability tooltips).' },

  // Hierophany [239], group 14: its script's roll against half the unit's resistance, a third for
  // a unit with base Undead, which clears the curse where that exceeds the face
  // (`COSpell.CAS!NOTHIEROPHANY!-15 "IF (SP<>SHierophany) THEN"`, rational division, `RND(10)`
  // 0..9), so no face lands it above 18, or above 27 for an undead unit; then its block
  // (`UnitCalc.CAS!NOEPIPHANY!-22 "EPIPHANY=%I((GetStat(U,SDefense,0))/2)"`).
  hierophany: { tooltip: 'Valid targets: resistance < 19, or < 28 for undead units.\n'
    + 'Loses half its defense, rounded down.\n'
    + 'Loses Poison, Stoning, Illusion, Death, Fire, Cold, Weapon, Missile and\n'
    + 'Magic Immunity, and Lightning Resist.\n'
    + 'Loses Negate First Strike, Merging, Flying, Non-Corporeal, Water Walking,\n'
    + 'Forester, Mountaineer and Teleporting.' },
  // The compiled curses, which no Warlord script on the click's path changes but Weakness, whose
  // block also lowers both breaths (`UnitCalc.CAS!NOTWEAKNESS!-3 "SETSTAT(U,SFireBreath,0"`);
  // Warlord's Weakness [162] is of group 14 and makes no roll. The CombatEndTurn draws that would
  // end Terror and Black Prayer store nothing (CLAUDE.md, *Rulings*).
  blackPrayer: { tooltip: '−1 melee, ranged, thrown and breath strength.\n'
    + '−1 defense and −2 resistance.' },
  mindStorm: { tooltip: '−3 melee and −5 ranged and thrown strength.\n'
    + '−5 defense and −5 resistance.' },
  terror: { tooltip: '−10% To hit.\nTo hit does not drop below 10%.' },
  webbed: { tooltip: 'The unit cannot fly, but can still take part in water combat.' },
  weakness: { tooltip: '−3 melee, ranged, thrown and breath strength.' },
  // Temporal Twist [273], the other side's combat enchantment
  // (`UnitCalc.CAS!NOTEMPORALTWIST!-13 "SETSTAT(U,AFirstStrike,0,0);"`); its movement loss leaves
  // at least 1 move.
  temporalTwist: { tooltip: 'Loses First Strike, Negate First Strike and Teleporting.' },
  // Soul Flay [268], group 14 (`UnitCalcPre.CAS!NOSOULFLAY!-11 "FLAY=THEORECTICALLEVEL;"`), by the
  // level `UnitCalcPre.CAS~": Theorectical Level of unit :"` computes before the compiled level
  // changes: the stored level (`UnitEXPToLevel`, 1 for a Fantastic unit), at least 4 under
  // Heroism, and 1 more each for the Warlord retort and Crusade, whatever the unit.
  soulFlay: { tooltip: '−1 melee and ranged strength, −2 defense and −2 resistance per level.\n'
    + 'Its level: Normal 1 to Elite 4 (Fantastic units 1), at least 4 with\n'
    + 'Heroism, and 1 more each with the Warlord retort and Crusade.' },
  frozen: { tooltip: 'Cannot attack.\nThe unit loses Flying.' },
  // Buried: Cracks Call's target screen (ValidCombatSpellTarget's arm 5, native/caster/
  // combat_spells.c) and its script's draw, which buries no unit of defense below 1
  // (SpellCracksCall_CAS, native/caster/scripts_warlord.c); CoM2's compiled Buried, and Warlord's
  // −10 To Defend (`UnitCalc.CAS~": additional effect of Buried :"`); and the intact-wall Ruling
  // (run_combat_request, native/caster/requests.c).
  buried: { tooltip: 'Valid targets: units with defense 1 or more, not on a sea or floating\n'
    + 'square.\n'
    + 'Cannot attack.\n−10% To block.\nAll damage the unit takes is irrecoverable damage.\n'
    + 'On a wall square, needs City walls Damaged: Cracks Call breaks the segment.' },
  warpResist: { tooltip: 'Valid targets: resistance < 15.\nSets resistance to 0.' },
  warpAttack: { tooltip: 'Valid targets: resistance < 15.\n'
    + 'Halves melee, ranged, thrown and breath strength, rounded down.' },
  warpDefense: { tooltip: 'Valid targets: resistance < 15.\n'
    + 'Divides defense by 3, rounded down.' },
  vertigo: { tooltip: 'Valid targets: resistance < 14.\n−25% To hit and −7% To block.\n'
    + 'To hit does not drop below 10%.' },
  blackSleep: { tooltip: 'Valid targets: resistance < 12.\n'
    + 'Cannot attack or counterattack, gaze attacks included.\n'
    + 'Attacks on the unit hit automatically at full strength: no To hit or\n'
    + 'defense rolls.\n'
    + 'Blur, Invisibility and Invulnerability do not reduce that damage.\n'
    + 'Resistance checks against the unit are made as usual.\n'
    + 'The unit loses Flying.' },
  // Warlord's Shatter [272], group 13, stores the compiled Shatter's flag (`EncShatter`, 11).
  shatter: { tooltip: 'Valid targets: resistance < 15.\n'
    + 'Melee, ranged, thrown and breath strength above 1 becomes 1.' },
  // Liability [230], CoM2's Mislead.
  liability: { tooltip: 'Valid targets: normal units with resistance < 10.\n'
    + '−1 melee and ranged strength, −1 defense and −1 resistance.' },
  // Rust [88], group 16, as the Rust deviation states it (CLAUDE.md, *Deliberate deviations*): its
  // compiled curse and `UnitCalc.CAS!NOTRUST!-11 "IF (GETENCHANTMENTFLAG(U,EncRust,0)=0)"`'s block,
  // the ranged penalty for types 1..29, missile and boulder (`RangedType.INI`); its second roll
  // (`COSpell.CAS!NOTRUST!-21 "IF (SP<>SRust) THEN"`) is not executed.
  rust: { tooltip: 'Valid targets: normal units with resistance < 15.\n'
    + '−3 melee, missile and boulder strength.\n'
    + 'No thrown attack; the unit loses Large Shield.\n'
    + 'Not modeled: its second roll, which strips magical weapons, Orihalcon,\n'
    + 'Transmute Equipment, Resist Elements, Elemental Armor, Flame Blade and\n'
    + 'Guardian Wind; leave those unmarked to state it.' },
  // Conjuring Pact [343], group 13: refused on a Fantastic unit (CLAUDE.md, *Purpose and scope*),
  // and on any other
  // `UnitCalcPre.CAS!NOCONJURERINGPACT!-4 "SETSTAT( U,SToHit,0,(GetStat(U,SToHit,0)-10) );"`.
  nausea: { tooltip: 'Valid targets: units that are not Fantastic, with resistance < 10.\n'
    + '−10% To hit and −10% To block.\nTo hit does not drop below 10%.' },
  // Wall of Darkness's one reader, `Rangedattackvalid`
  // (`Reference docs/Caster binary/F901.evidence.md`), which no Warlord script changes.
  wallOfDarkness: { tooltip: 'Units outside the city cannot make ranged attacks on units '
    + 'inside.' },

  // The buffs Warlord shares with CoM2, with CoM2's descriptions of the compiled recalculation's
  // effect, except those whose flags a Warlord script on the click's path also reads, which have
  // their own entries.
  enchantment_magicImmunity: COM2_DESCRIPTIONS.enchantment_magicImmunity,
  guardianWind: COM2_DESCRIPTIONS.guardianWind,
  enchantment_immolation: COM2_DESCRIPTIONS.enchantment_immolation,
  resistMagic: COM2_DESCRIPTIONS.resistMagic,
  resistElements: COM2_DESCRIPTIONS.resistElements,
  elementalArmor: COM2_DESCRIPTIONS.elementalArmor,
  haste: COM2_DESCRIPTIONS.haste,
  invulnerability: COM2_DESCRIPTIONS.invulnerability,
  ironSkin: COM2_DESCRIPTIONS.ironSkin,
  lionheart: COM2_DESCRIPTIONS.lionheart,
  enchantment_invisibility: COM2_DESCRIPTIONS.enchantment_invisibility,
  // Wraith Form: CoM2's grants, then for a Midget Submarine (type 361) off a sea map the block
  // before `UnitCalcPre.CAS!NOTCOMBATSUBMARINE!`, which grants Fire and Weapon Immunity, Lightning
  // Resist, Missile Immunity and Invisibility, and the block before
  // `UnitCalc.CAS!NOTCOMBATSUBMARINE!`, whose Wraith Form arm clears Flying and Sailing and skips
  // the surfaced arm that makes its torpedo (ranged type 14) thrown. On a sea map both blocks
  // take their sea arms whatever the enchantment. The calculated Sailing it clears changes no
  // result: the Sailing-and-city deviation reads the base record's (click_plan,
  // native/caster/click.c).
  wraithForm: { grants: ['nonCorporeal', 'weaponImmunity'],
    tooltipAfter: 'Gives magical weapons.\n'
      + 'Midget Submarine, off a sea map: grants Fire Immunity, Lightning Resist,\n'
      + 'Missile Immunity and Invisibility (see ability tooltips); its torpedo\n'
      + 'stays a ranged attack; the unit loses Flying.' },
  enchantment_fear: COM2_DESCRIPTIONS.enchantment_fear,
  endurance: COM2_DESCRIPTIONS.endurance,
  spellLock: COM2_DESCRIPTIONS.spellLock,
  // Flight: the compiled block ($0059E8E8), then the block after `UnitCalc.CAS!NOTDESTINY!` up to
  // `UnitCalc.CAS!NOTHEAVY!`, which takes Flying from types 189, 260, 261 and 331 for +1 thrown.
  // The Sailing `UnitCalc.CAS!ENDOFTACTICIANEFFECT!` block gives the Sacred Ancient (type 270)
  // without Flight or Wind Mastery is calculated only, which the Sailing-and-city deviation does
  // not read (click_plan, native/caster/click.c).
  enchantment_flying: { grants: ['flying'],
    tooltipAfter: 'Great Wyrms, Lesser and Great Gaia Lords and Sea Serpents do not fly;\n'
      + 'instead +1 thrown strength, or a strength-1 thrown attack without one.' },
  enchantment_waterWalking: COM2_DESCRIPTIONS.enchantment_waterWalking,
  windWalking: COM2_DESCRIPTIONS.windWalking,
  prayer: COM2_DESCRIPTIONS.prayer,
  supremeLight: COM2_DESCRIPTIONS.supremeLight,
  // Breakthrough's three packages ($005A3814..$005A3DD6), the first for a unit neither
  // persistent Fantastic nor combat-summoned; Spirit Link clears a Fantastic unit's persistent
  // Fantastic (the block before `OLSpell.CAS!NOTSENTIENTGRANTING!`).
  breakthrough: { tooltip: 'Normal units, and Fantastic units with Spirit Link: +1 melee '
    + 'strength;\ngrants Wall Crusher (see ability tooltip).\nNon-Corporeal and Combat Summoned '
    + 'units: +1 melee strength and +1 defense.' },
  massInvisibility: COM2_DESCRIPTIONS.massInvisibility,
  exaltation: COM2_DESCRIPTIONS.exaltation,
  mysticSurge: COM2_DESCRIPTIONS.mysticSurge,
  holyWeapon: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + '+10% To hit for melee, thrown, missile and boulder attacks.\nGives magical weapons.' },
  holyArmor: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + '+2 defense; a unit with more than 5 defense gets +10% To block instead.' },
  heroism: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + 'The unit is Elite, before Crusade and the Warlord retort.' },
  // `BlessDefenseBonus=7` and `BlessResistBonus=4` (`MODDING.INI`).
  bless: { tooltip: '+7 defense against Immolation and Wall of Fire.\n'
    + '+4 resistance vs Chaos and Death.' },
  // `BlazingMarchThrownBonus=3` (`MODDING.INI`), on a unit with a thrown attack ($005A3573).
  blazingMarch: { tooltip: '+3 melee, missile and thrown strength.\nGives magical weapons.' },
  // Warlord's Bloodlust [237] stores `EncFrenzy`, which the compiled recalculation does not read;
  // `UnitCalc.CAS!NOTFRENZY!` block sets the calculated `EncBloodLust` after it, which only
  // `ApplyAttack`'s doubling reads ($005B214E, native/caster/apply_attack.c). Cast overland (its
  // `CastingLocation` 3), so the block's combat No Heal store is not reached.
  bloodLust: { tooltip: 'Doubles melee and thrown strength against normal units.' },
  // High Prayer supersedes Prayer ($005A3014), and with both on the side
  // `UnitCalcPre.CAS!NOPRAYER!` block raises the calculated attack whatever it is.
  highPrayer: { tooltip: '+2 melee, +2 defense, +3 resistance, +10% To hit and +10% To block.\n'
    + 'Supersedes Prayer; with both, also +1 melee and ranged strength, +1\n'
    + 'defense and +1 resistance, the melee bonus even at melee strength 0.' },
  // True Sight's compiled Illusion Immunity ($0059E834), and `UnitCalc.CAS!NOTZEAL!`'s ranged To
  // Hit after it.
  trueSight: { tooltipBefore: 'Valid targets: units without innate Illusion Immunity.',
    grants: ['illusionImmunity'], tooltipAfter: '+5% To hit for ranged attacks.' },
  // Nature Link, CoM2's Land Linking (`EncLandLink`): the compiled block ($005A0A1F), whose Forester
  // and Mountaineer the favored-terrain block reads (`UnitCalc.CAS!NOTANGLINGROOT!` onward), and
  // `UnitCalcPre.CAS!NOTNATURELINK!` block.
  natureLink: { tooltipBefore: 'Fantastic units: +2 melee and breath strength and +2 defense.\n'
    + '+1 resistance.', grants: ['forester', 'mountaineer'] },
  // Focus Magic [47], cast overland: the compiled block ($0059A65F), then in combat
  // `UnitCalc.CAS!NOTFOCUSMAGIC!` block, which moves each touch from the attack and ranged flags to
  // the melee flags.
  focusMagic: { tooltip: COM2_DESCRIPTIONS.focusMagic.tooltip
    + "\nStoning Touch and Death Touch apply to the unit's melee attacks only." },
  // Tactical Drill [221] stores `EncDisciplineOld` (56), the compiled Discipline's overland flag
  // ($0059EE9A); Discipline [271] stores `EncDiscipline` (87), which
  // `UnitCalcPre.CAS!NOFIERYFURY!+12 "SETOLENCHANTMENTFLAG(U,EncDisciplineOld,0,1);"` copies to the
  // calculated overland 56, so neither reaches the combat layer's Negate First
  // Strike ($0059F2CC), and the overland tier is movement.
  tacticalDrill: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + '+1 defense, or +2 at Regular and above.\n'
    + 'Veteran and above: +1 melee, missile and boulder strength.' },
  disciplineCombat: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + '+1 defense, or +2 at Regular and above.\n'
    + 'Veteran and above: +1 melee, missile and boulder strength.\n'
    + 'Does not stack with Tactical Drill.' },
  // Flame Blade [281]: the compiled block with `FlameBladeThrownBonus=2` ($0059FE6B), and its
  // combat flag's Fire Breath, raised whatever it is (`UnitCalc.CAS!NOTZEAL!`, after it).
  flameBladeWarlord: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + '+3 melee, +2 missile and +2 thrown strength.\n'
    + '+1 Fire Breath strength; a unit without Fire Breath gets a strength-1\n'
    + 'Fire Breath attack.\nGives magical weapons.' },
  zeal: { grants: ['firstStrike', 'negateFirstStrike'] },
  berserkWarlord: { tooltip: '+15% To hit and −1 defense.' },
  // Transmute Equipment [264]: `OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!` block's magic, Adamantium and
  // Orihalcon flags, read by `ApplyMagicWeapons` (`MagicWeaponBonusHit` 10, material 2) and the
  // Orihalcon block ($005A0E6F).
  transmuteEquipment: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + 'Gives Adamantium weapons, which are magical weapons: +10% To hit for\n'
    + 'melee, thrown, missile and boulder attacks, +2 melee, missile, boulder\n'
    + 'and thrown strength, and +2 defense.\n'
    + 'Gives Orihalcon: +2 magical ranged strength and +1 resistance.' },
  // Divine Protection [278]: `UnitCalcPre.CAS!NODIVINEPROTECT!` block, before the compiled Lucky.
  divineProtection: { tooltipBefore: WARLORD_GROUP15_TARGETS_LINE,
    grants: ['deathImmunity', 'lucky'] },
  // Sanctify [138]: `UnitCalcPre.CAS!NOTSANCTIFY!` block, and `UnitCalc.CAS!NOTSANCTIFY!` block's race
  // and a clergy unit's mana of twice its resistance less its buff plus its penalty, which the
  // Supreme Light test after it reads ($005A707E).
  sanctify: { tooltip: 'The unit becomes a Life unit.\n'
    + 'Clergy units become Fantastic and get mana (see Supreme Light tooltip).' },
  // Fiery Fury [86]: `UnitCalcPre.CAS!NOFIERYFURY!` block, by the persistent Fantastic, whose Flame
  // Blade sets the calculated flag the compiled block reads, not the combat flag Fire Breath reads;
  // and `UnitCalcPre.CAS!NOFIERYDARKNESS!` block, by the persistent race.
  fieryFury: { tooltip: 'Fantastic units, but not those made undead or Fantastic other than by\n'
    + 'Apotheosis, become Chaos units with First Strike.\n'
    + 'Other units: +3 melee and +2 missile, boulder and thrown strength; gives\n'
    + 'magical weapons.\n'
    + 'Death units (not those made undead): +2 melee and ranged strength, +2\n'
    + 'defense and +2 resistance while any wizard holds Eternal Night, else +1\n'
    + 'each under Darkness; the melee bonus applies even at melee strength 0.' },
  // Insulation [252]: `UnitCalcPre.CAS!NOFIERYFURY!`'s next block.
  // A Grants line naming three abilities passes a line's 75 characters, so it is written out.
  insulation: { tooltip: 'Grants Fire Immunity, Lightning Resist and Cold Immunity (see ability\n'
    + 'tooltips).' },
  // Shadow Strike [255]: `UnitCalc.CAS!NOSHADOWSTRIKE!` block, after Colossal Strength and
  // Vampirism.
  shadowStrike: { tooltip: '+1 thrown strength, plus a third of its melee strength, rounded down;\n'
    + 'a unit without a thrown attack gets one.' },
  // Colossal Strength [246]: `UnitCalc.CAS!NOCOLOSSALSTRENGTH!` block, ranged types 1..29.
  colossalStrength: { tooltip: '+1 melee, missile, boulder and thrown strength, plus 40% of each,\n'
    + 'rounded down; the melee bonus applies even at melee strength 0.' },
  // Venom [244]: `UnitCalc.CAS!NOVENOM!` block, on the attack flags.
  venom: { grants: ['poisonImmunity'],
    tooltipAfter: 'Poison Touch 1, or +1 Poison Touch (see Poison Touch tooltip).' },
  // Planewalking [265]: `UnitCalc.CAS!NOTPLANEWALK!` block; Plane Shifting changes no click.
  planewalking: { grants: ['teleporting'] },
  // Rally [345], the side's `CGRally`: `UnitCalcPre.CAS!NOUPLIFTSPEECH!` block.
  rally: { tooltip: '+2 resistance.' },
  // Beat of Swiftness [254]: `UnitCalc.CAS!NOBEATOFSWIFTNESS!` block, `%R`, which rounds a half up.
  beatOfSwiftness: { tooltip: 'Loses a tenth of its defense, rounded to nearest; a half rounds up.' },
  // Aether Surge [266]: `UnitCalc.CAS!NOAETHERSURGE!` block's mana, for a unit with the in-combat
  // marker `EnterCombat.CAS` stores on the units on the combat tile at entry, read by the Supreme
  // Light test after it ($005A707E).
  aetherSurge: { tooltip: 'The unit has mana (see Supreme Light tooltip), unless it was summoned\n'
    + 'during the combat.' },
  // Blaze of Glory [253]: `UnitCalc.CAS!NOBLAZEOFGLORY!` block, after the First Strike every other
  // block grants.
  blazeOfGlory: { tooltip: 'Its defense is added to its melee strength, and its defense becomes '
    + '0.\nIts ranged strength is added to its thrown strength, and becomes 0.\n'
    + 'Grants Armor Piercing and Wall Crusher (see ability tooltips).\n'
    + 'The unit loses First Strike.' },
  // Lucky Star [341]: `UnitCalcPre.CAS!NOTUPHILL!`'s Lucky, before the compiled Lucky, and
  // `UnitCalcPre.CAS!NOLUCKYSTAR!` block, whose count includes the unit.
  luckyStar: { grants: ['lucky'],
    tooltipAfter: '+1 melee and ranged strength, +1 defense and +1 resistance; the melee\n'
      + 'bonus applies even at melee strength 0.\nDoes not stack with Ally has Lucky Star.' },
  // True Light [270], held by either side (`UnitCalcPre.CAS!NOTRUELIGHT!` block), by the race and
  // `EncUndead` before the compiled recalculation; the To Hit limit after the scripts ($005A6620).
  ownTrueLight: { tooltip: 'Death and undead units of both armies: −1 melee and ranged strength, '
    + '−1\ndefense and −1 resistance.\n'
    + 'Life units of both armies: +1 melee and ranged strength, +1 defense and\n'
    + '+1 resistance; the melee bonus applies even at melee strength 0.\n'
    + 'Does not stack with the other army\'s True Light.\n'
    + 'Units of the other army with an Illusion attack: −10% To hit.\n'
    + 'To hit does not drop below 10%.' },
  // Eye of Heaven [279]: the side's True Sight (`UnitCalcPre.CAS!ENDOFCOMBAT!` onward) and the
  // opposing side's gazes (`UnitCalc.CAS!IMMUNETOROT!` onward).
  eyeOfHeaven: { tooltip: "This army's units: True Sight (see True Sight tooltip).\n"
    + "The other army's units lose Stoning Gaze, Death Gaze and Doom Gaze." },

  // The conversions. Chaos Channels, the Undead marker, Animated earlier and the returns are
  // CoM2's compiled stores; `OLSpell.CAS!NOTCHAOSCHANNELS!` block copies a Chaos Channels outcome
  // to the base layer, and no Warlord script on the click's path changes what they write.
  ccDefense: COM2_DESCRIPTIONS.ccDefense,
  ccFireBreath: COM2_DESCRIPTIONS.ccFireBreath,
  ccFlight: COM2_DESCRIPTIONS.ccFlight,
  undead: COM2_DESCRIPTIONS.undead,
  animatedEarlierWay: COM2_DESCRIPTIONS.animatedEarlierWay,
  raiseDead: COM2_DESCRIPTIONS.raiseDead,
  animated: COM2_DESCRIPTIONS.animated,
  // Spirit Link [344]: `OLSpell.CAS!NOTSENTIENTGRANTING!` block's base stores;
  // `UnitCalcPre.CAS!NOSPIRITLINK!` block's calculated Fantastic, which the compiled recalculation
  // reads ($005A0AA9, $005A123B, $005A1688), and `UnitCalc.CAS!NOTICEAGE!`'s clear after it, which
  // the attacks, spells and auras read; the compiled level of a unit not persistently Fantastic
  // ($0059A196).
  spiritLink: { tooltip: '+2 resistance.\n'
    + 'While its stats are computed the unit counts as Fantastic: it has magical\n'
    + 'weapons, and Survival Instinct, Nature Link and Xenoveterinary give it\n'
    + 'their Fantastic bonuses. Attacks, spells and auras treat it as a normal\n'
    + 'unit.\n'
    + 'A Fantastic unit stops being Fantastic on its persistent record: its\n'
    + 'level is 1, which Heroism, Crusade and the Warlord retort raise, and it\n'
    + 'counts as Sapiens (see Sapiens tooltip).' },
  // Rebuild [338]: `OLSpell.CAS!NOTREBUILD!` block's base stores, the Armor Piercing on the attack
  // flags and the custom attribute 1, Mechanical.
  rebuild: { tooltip: '+2 melee strength and +2 defense; the melee bonus applies even at melee\n'
    + 'strength 0.\n'
    + 'Grants Armor Piercing, Illusion Immunity and Death Immunity (see ability\n'
    + 'tooltips).\n'
    + 'Its Custom attribute becomes Mechanical (see Custom attribute tooltip).' },
  // Vampirism [257]: `OLSpell.CAS!NOTVAMPIRISM!` block's base `EncUndead`, the compiled Undead
  // block ($0059FBF4), and `UnitCalc.CAS!NOVAMPIRISM!` block.
  vampirism: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + 'The unit becomes undead: a Fantastic Death unit.\n'
    + 'Half the sum of its thrown and breath strengths, rounded down, is added\n'
    + 'to its melee strength, even at 0; its thrown and breath attacks become\n'
    + 'strength 1.\n'
    + 'Grants Create Undead, Blood Sucker, Cold Immunity, Death Immunity,\n'
    + 'Illusion Immunity and No Healing (see ability tooltips).' },
  // Apotheosis [229], CoM2's Destiny, and `UnitCalc.CAS!NOTDESTINY!`'s No Healing clear for a unit
  // with base `EncUndead`. `RemoveNormalUniteffects` does not clear the creation city's grants,
  // which `CreateUnit.CAS` stores on the base record.
  apotheosis: { tooltip: `${WARLORD_GROUP15_TARGETS_LINE}\n`
    + 'The unit becomes a Fantastic Life unit at level 1, with no experience.\n'
    + "Its creation city's grants still apply.\n"
    + 'Doubled melee, ranged, thrown and breath strength, and doubled HP.\n'
    + '+4 defense and +4 resistance.\n'
    + 'Grants Supernatural (see ability tooltip).\n'
    + 'An undead unit can heal naturally.\n'
    + 'Spells marked here that need a normal unit have no effect.' },
  // Revenant [256], a combat cast: `COSpell.CAS~"IF (SP=SRevenant) THEN {"`'s base `EncUndead`,
  // the compiled Undead block, and `UnitCalcPre.CAS!NOTREVENANT!` block's Death Touch.
  revenant: { tooltip: 'The unit becomes undead: a Fantastic Death unit.\n'
    + 'Grants Cold Immunity, Death Immunity, Illusion Immunity and No Healing\n'
    + '(see ability tooltips).\n'
    + 'Death Touch at 0, for its melee attacks only, replaces any Death Touch\n'
    + 'it has (see Death Touch tooltip).' },

  // The owning wizard: its global enchantments, retorts and research, read where the owner's
  // `HASGLOBAL`, `RETORT` or `SPELLSTATE(W, …)=2` is tested: by the compiled recalculation
  // (native/caster/recalculate.c, as CoM2's), by `UnitCalcPre.CAS` and `UnitCalc.CAS` at every
  // recalculation, by `CreateUnit.CAS` for a unit Built in a city, and by the Obsolescence
  // Rearmament pass (native/caster/scripts_warlord.c). A script's normal-unit test reads the
  // persistent Fantastic (`BASEFANTASTIC`, $0058762F), which Apotheosis sets ($0059A3E3) and Spirit
  // Link clears; a unit's level is the calculated one, 1 at Recruit and 4 at Elite.
  // Zombie Mastery [3]: `UnitCalcPre.CAS!NOTNATURELINK!` block, by the calculated `EncUndead` or
  // type 174.
  zombieMastery: { tooltip: 'Undead units and Zombies: +1 melee and ranged strength and +1 '
    + 'resistance;\nthe melee bonus applies even at melee strength 0.' },
  // The compiled Crusade ($0059A21F) on a unit not persistently Fantastic, and the Holy Armor of
  // `CreateUnit.CAS!HASEVILPRESENCE!` onward, on the base overland layer: the wizard has not
  // researched Tattoo Magic (347), whose arm stores `EncDummyArmor` instead.
  crusade: { tooltip: '+1 level for normal units, including those made undead or Fantastic\n'
    + '(except by Apotheosis).\n'
    + "Built in a city with an Armorer's Guild and a Cathedral or Temple: grants\n"
    + 'Holy Armor (see Holy Armor tooltip).' },
  // The compiled Survival Instinct ($005A1711), and `CreateUnit.CAS!NOTARCHMAGE!`'s To Defend of
  // 7/2, 5/2 and 3/2 per `OREINRANGE` count, which counts each unshared square 2.
  survivalInstinct: { tooltip: 'Fantastic units: +10% To hit, +1 defense and +2 resistance.\n'
    + 'Built in a city: +7% To block per unshared Gems square in its range, +5%\n'
    + 'per unshared Gold square and +3% per unshared Silver square.' },
  // The compiled Inner Power ($005A19DB), and the Mountaineer of the block before
  // `UnitCalcPre.CAS!NOINNERPOWER!`, which the favored-terrain block reads.
  innerPower: { tooltipBefore: COM2_DESCRIPTIONS.innerPower.tooltip, grants: ['mountaineer'] },
  // The compiled Wind Mastery ($005A21A6). The Sacred Ancient's calculated Sailing it lifts
  // (`UnitCalc.CAS!ENDOFTACTICIANEFFECT!` block) changes no result: the Sailing-and-city deviation
  // reads the base record's (click_plan, native/caster/click.c).
  windMastery: { grants: ['flying'] },
  // Blood and Iron [46]: `UnitCalcPre.CAS!NOSOULFLAY!` block, by the calculated race and the Chaos
  // Channels flags. Its last store raises the ranged penalty where the resistance penalty is meant;
  // the resistance itself is lowered.
  bloodAndIron: { tooltip: 'Normal units, including those made undead or Fantastic (except by\n'
    + "Apotheosis), of the wizard's home race (see Home race tooltip) or with a\n"
    + 'Chaos Channels outcome: +10% To hit, +10% To block and +1 resistance.\n'
    + 'Other such units: −1 melee and ranged strength, −1 defense and −1\n'
    + 'resistance.' },
  // Angelic Guardians [45]: the block before `UnitCalc.CAS!NOANGELICGUARDIAN!`, on the attack
  // flags, where Exorcise 100 is none.
  angelicGuardians: { tooltip: 'Life units and normal units (including those made undead or '
    + 'Fantastic,\nexcept by Apotheosis) without Exorcise: Exorcise at 0, or at −1 for Life\n'
    + 'units (see Exorcise tooltip).\n'
    + 'Units with Exorcise: Exorcise 2 lower, or 3 lower for Life units.' },
  // The compiled Eternal Night ($005A22C8, $005A41C2), `UnitCalcPre.CAS!NOBLOODANDIRON!` block's
  // Poor Vision, by the calculated race and `EncUndead`, and `UnitCalc.CAS!NOANGELICGUARDIAN!`
  // block's Night Goblin (type 356).
  eternalNight: { tooltip: `${COM2_DARKNESS_TWICE_LINES}\n`
    + 'Non-Death units of the other army: −1 resistance.\n'
    + 'Units of the other army other than Death, undead and Night Goblin units:\n'
    + '−2 ranged strength, unless their wizard also holds Eternal Night.\n'
    + 'Night Goblins of both armies: +10% To hit and +10% To block.' },
  // The compiled Ruler of Underworld ($0059EB17, $00598E6A); `UnitCalcPre.CAS!NOTMARINER!` block's
  // Midget Submarine (type 361); and the Pillar of Faith term for an Oracle,
  // `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!` to `CreateUnit.CAS!NOPILLAROFFAITH!`.
  rulerOfUnderworld: { grants: ['wraithForm'],
    tooltipAfter: `${COM2_DESCRIPTIONS.rulerOfUnderworld.tooltipAfter}\n`
      + "This army's Midget Submarines: Fire Immunity, Lightning Resist, Weapon\n"
      + 'Immunity, Missile Immunity and Invisibility (see ability tooltips).\n'
      + 'Built in a city with Pillar of Faith and an Oracle: +1 resistance (see\n'
      + 'Pillar of Faith tooltip).' },
  // State of Rot [47], the other card's holder read as `OPPONENT` (CLAUDE.md, *Rulings*):
  // `UnitCalc.CAS!NOTUNSTOPPABLE!` block, by the calculated `EncUndead` and `EncDestiny`; its
  // Regeneration and Supreme Light regeneration change no click.
  stateOfRot: { tooltip: 'Units of the other army, unless undead, under Apotheosis or of a '
    + 'wizard\nthat also holds State of Rot: grants No Healing (see ability tooltip).' },
  // Great Unbinding [50], the other card's holder read as `OPPONENT` (CLAUDE.md, *Rulings*):
  // `UnitCalcPre.CAS!NOETERNALNIGHT!` block, by the calculated Fantastic and the `EncUndead`,
  // Chaos Channels, `EncNecromancy`, `EncRevenant` and `EncVampirism` flags, before the compiled
  // To-hit floor ($005A6620). `EnterCombat.CAS`'s Confusion is taken as not drawn.
  greatUnbinding: { tooltip: 'Fantastic units of the other army, including those made undead or\n'
    + 'Fantastic, unless they have Spirit Link or their wizard also holds\n'
    + 'Great Unbinding: −20% To hit, −20% To block and −2 resistance.\n'
    + 'To hit does not drop below 10%.' },
  // Holy Arms [20]: the compiled grant ($005A1088) on a unit not persistently Fantastic, which
  // Apotheosis makes it earlier in the recalculation ($0059A3E3) and Spirit Link clears
  // (`OLSpell.CAS!NOTSENTIENTGRANTING!` block).
  holyArms: { tooltipBefore: 'Valid targets: normal units, including those made undead or '
    + 'Fantastic\n(except by Apotheosis), and Fantastic units with Spirit Link.',
  grants: ['holyWeapon'] },
  // Charm of Life [22] and Reinforce Magic [29]: the compiled recalculation's ($005A2405,
  // $005A1F8D), as CoM2's; no Warlord script reads them.
  charmOfLife: COM2_DESCRIPTIONS.charmOfLife,
  reinforceMagic: COM2_DESCRIPTIONS.reinforceMagic,
  // Clairvoyance [26]: the compiled Forester ($005A1921), which only the favored-terrain block
  // before `UnitCalc.CAS!TACTICIANEFFECT!` reads.
  clairvoyance: { grants: ['forester'] },
  // The compiled Warlord retort ($0059A2A5) on a unit not persistently Fantastic, as Crusade's,
  // and Soul Flay's theoretical level
  // (`UnitCalcPre.CAS~"IF (RETORT(W,Warlord)>0) THEN { THEORECTICALLEVEL"`).
  warlordRetort: { tooltip: '+1 level for normal units, including those made undead or Fantastic\n'
    + '(except by Apotheosis).' },
  // The compiled Guardian ($005A49B2), as CoM2's.
  guardian: { tooltip: `${COM2_DESCRIPTIONS.guardian.tooltip}\n`
    + 'Needed for Lord Protector (see Lord Protector tooltip).' },
  // Lord Protector [332]: `UnitCalcPre.CAS!NOTSPECIALIST!` block, outside the owner's turn, so for
  // the strategic defender's units (CLAUDE.md, *Rulings*: `OVERLANDACTIVEPLAYER`), by the base
  // race and the city on the unit's tile.
  lordProtector: { tooltip: "With the Guardian retort, units of the overland defender's army: +10%\n"
    + 'To hit, +10% To block and +1 resistance, when no city is stated, or in a\n'
    + "city of another race for units of the wizard's home race (see Home race\n"
    + 'tooltip).' },
  // `HOMERACE(W)`, read by Blood and Iron and Lord Protector; Lord Liberator is not offered.
  homeRace: { tooltip: "The wizard's home race (see Blood and Iron and Lord Protector tooltips)." },
  // The compiled Tactician ($005A61B0, a non-hero's package), and `UnitCalc.CAS!TACTICIANEFFECT!`
  // on the unit's stated square. Its sneak attack and strategic-combat block store only the
  // calculated record, which the click's recalculation rebuilds (`UnitCalc.CAS!SKIPFIRSTTURN!`,
  // `UnitCalcPre.CAS!NOTWATERELEMENTALAUTO!`).
  tactician: { tooltip: '+1 defense.\n'
    + 'On its favored terrain (Forester on Forest or Pine, Mountaineer on Rock 2\n'
    + 'or Mountain, Water Walking on Ice or Swamp): First Strike and Negate\n'
    + 'First Strike, and +10% To hit and +2 defense instead of +5% To hit and +1\n'
    + 'defense.\n'
    + 'Teleporting units get First Strike; Non-Corporeal units get Negate First\n'
    + 'Strike.' },
  // The Specialist retort with each of the five Masteries: `UnitCalcPre.CAS!NOGOBLINPOX!` block, by
  // the calculated race and flags, one package whatever the number of realms.
  gaiaMastery: { tooltip: 'Nature units: +10% To hit, +10% To block and +2 resistance.\n'
    + 'Does not stack with another Mastery.' },
  aetherMastery: { tooltip: 'Sorcery units: +10% To hit, +10% To block and +2 resistance.\n'
    + 'Does not stack with another Mastery.' },
  chaosMastery: { tooltip: 'Chaos units, units with a Chaos Channels outcome and Fantastic units\n'
    + 'with Fiery Fury: +10% To hit, +10% To block and +2 resistance.\n'
    + 'Does not stack with another Mastery.' },
  lifeMastery: { tooltip: 'Life units: +10% To hit, +10% To block and +2 resistance.\n'
    + 'Does not stack with another Mastery.' },
  deathMastery: { tooltip: 'Death units and undead units: +10% To hit, +10% To block and +2\n'
    + 'resistance.\nDoes not stack with another Mastery.' },

  // The Outlander wizard (`WDMuggleWizard`) gates the combat reforms from
  // `UnitCalcPre.CAS!NOOUTLANDER!` to `UnitCalcPre.CAS!NOTCOMBATOUTLANDER!` and from
  // `UnitCalc.CAS!COMBATOVERRIDE!` to `UnitCalc.CAS!NOTCOMBATOUTLANDER!`, not `CreateUnit.CAS` or
  // the Obsolescence Rearmament pass.
  outlanderWizard: { tooltip: 'Needed for the combat bonuses of the Outlander reforms (see the '
    + 'research\ntooltips).' },
  // The block before `UnitCalcPre.CAS!NOXENOVET!`, by the calculated Fantastic: `%I` of a quarter
  // of the HP.
  xenoveterinary: { tooltip: 'Outlander wizards, Fantastic units: +25% HP, rounded down, at least '
    + '+1 HP;\n+10% To hit.' },
  // The block before `UnitCalcPre.CAS!NOMAGITEKENGINE!` (`STMagitekPowerEngine`), by the
  // calculated Power Engine.
  magitekEngineering: { tooltip: 'Outlander wizards, units with a Power Engine (see Heat Power '
    + 'Engine\ntooltip): +20% To block; grants Large Shield (see ability tooltip).' },
  // The reforms from `UnitCalcPre.CAS!NOMAGITEKENGINE!` to `UnitCalcPre.CAS!NOTSAPIENS!`, for a
  // unit not persistently Fantastic or of `SMultiLabel` 14, Sapiens. Explosive, before
  // `UnitCalcPre.CAS!NOEXPLOSIVE!`: for a unit with base melee or Flying, thrown
  // `%I(8-(figures/2))`; for the blackpowder upgrade, +2 ranged and twice the Fire Breath.
  explosive: { tooltip: 'Outlander wizards, normal units (including those made undead or '
    + 'Fantastic,\nexcept by Apotheosis) and Fantastic units with Sapiens:\n'
    + 'Units with a melee attack or innate Flying: +8 thrown strength, less half\n'
    + 'its figures, rounded down; a unit without a thrown attack gets one.\n'
    + 'Grants Wall Crusher (see ability tooltip).\n'
    + 'Units with the blackpowder upgrade (see Rocketry tooltip): +2 ranged\n'
    + 'strength and doubled Fire Breath strength.' },
  // Ballistics Training, before `UnitCalcPre.CAS!NOBALLISTICS!`.
  ballisticsTraining: { tooltip: 'Outlander wizards, normal units (including those made undead or '
    + 'Fantastic,\nexcept by Apotheosis) and Fantastic units with Sapiens: +10% To hit for\n'
    + 'ranged attacks, and +20% To hit for thrown and breath attacks.' },
  // Xenopsychology and Radio, after `UnitCalcPre.CAS!NOBALLISTICS!`.
  xenopsychology: { tooltip: 'Outlander wizards, normal units (including those made undead or '
    + 'Fantastic,\nexcept by Apotheosis) and Fantastic units with Sapiens: +1 resistance.' },
  radio: { tooltip: 'Outlander wizards, normal units (including those made undead or '
    + 'Fantastic,\nexcept by Apotheosis) and Fantastic units with Sapiens: +10% To hit, +10%\n'
    + 'To block and +1 resistance.' },
  // `UnitCalcPre.CAS!NOTSAPIENS!` block, for a unit neither Mechanical nor base Armorclad; and
  // `CreateUnit.CAS`'s Armorclad for a Mechanical unit, before `CreateUnit.CAS!NOMECHUPGRADE!`.
  armorcladReform: { tooltip: 'Outlander wizards, normal units (including those made undead or '
    + 'Fantastic,\nexcept by Apotheosis) other than Mechanical ones: +3 defense.\n'
    + 'Built in a city, Mechanical units become Armorclad: +6 defense.' },
  // `UnitCalc.CAS!COMBATOVERRIDE!` block's Doom on the melee flags, for a calculated Armorclad unit
  // or one neither Mechanical nor base Fantastic; `UnitCalc.CAS!NOTOUTLANDERSOLDIER!` block's
  // Destruction on the ranged flags, for a base Power Engine and base ranged type 40, of a
  // fifteenth of the generic and ranged To Hit, at most 100, which exclude the 30 the attack roll
  // adds; and `CreateUnit.CAS`'s ranged type 40 (`RangedType.INI`'s `IsMagic`), half again the
  // strength and Doom on the ranged flags, before `CreateUnit.CAS!NOMECHUPGRADE!`.
  energyBeamWeapons: { tooltip: 'Outlander wizards, Armorclad units and normal units (including '
    + 'those made\nundead or Fantastic, except by Apotheosis) other than Mechanical ones:\n'
    + 'grants Doom Damage for melee attacks (see Doom Damage tooltip).\n'
    + 'Built in a city with Heat Power Engine researched, Mechanical units with\n'
    + 'ammunition: their ranged attack becomes a magical ranged attack with +50%\n'
    + 'strength, rounded down, and Doom Damage.\n'
    + 'Outlander wizards, units with that attack and a Power Engine: Destruction\n'
    + 'at −N for ranged attacks, or N lower than their Destruction, where N is\n'
    + 'its ranged To hit less 30%, at most 100, divided by 15 and rounded down\n'
    + '(see Destruction tooltip).' },
  // `UnitCalc.CAS!COMBATOVERRIDE!` block's `%I(r*l/2)`, of the calculated resistance and level.
  psychoConverter: { tooltip: 'Outlander wizards, Armorclad units and normal units (including '
    + 'those made\nundead or Fantastic, except by Apotheosis) other than Mechanical ones: +N%\n'
    + 'To hit and +N% To block, where N is its resistance times half its level,\n'
    + 'rounded down; its level is 1 at Recruit to 4 at Elite, at least 4 with\n'
    + 'Heroism, and 1 more each for Crusade and the Warlord retort.' },
  // `UnitCalc.CAS!COMBATOVERRIDE!` block's Life Steal on the attack flags, where 100 is none
  // (F925.4); and the Necropolis block after `CreateUnit.CAS!NOMECHUPGRADE!`, whose Frenzy is
  // Warlord's Blood Lust.
  pneumaReactor: { tooltip: 'Outlander wizards, Armorclad units and normal units (including '
    + 'those made\nundead or Fantastic, except by Apotheosis) other than Mechanical ones:\n'
    + 'Life Steal at −N, where N is half its resistance, rounded down; a unit\n'
    + 'with Life Steal at 0 or below has it N lower instead (see Life Steal\n'
    + 'tooltip).\n'
    + 'Built in a city with Necropolis: grants Blood Lust (see Blood Lust\n'
    + 'tooltip).' },

  // The research and retorts `CreateUnit.CAS` reads, for a unit Built in a city.
  // Alchemist: `CreateUnit.CAS!NOLOGISTIC!` block's base magic weapons, read by
  // `ApplyMagicWeapons` (`MagicWeaponBonusHit` 10).
  alchemist: { tooltip: 'Built in a city that is not Barbarian: gives Magic weapons, which are\n'
    + 'magical weapons: +10% To hit for melee, thrown, missile and boulder\nattacks.' },
  // Artificer: `CreateUnit.CAS~"IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {"`,
  // whose base attack is the calculated attack, which `NewUnit`'s `RecalculateUnits` computed
  // ($00596D4A), plus 1.
  artificer: { tooltip: 'Built in a city, Mechanical units: gives Magic weapons, which are '
    + 'magical\nweapons: +10% To hit for melee, thrown, missile and boulder attacks.\n'
    + '+1 ranged strength, +1 defense and +2 resistance.\n'
    + 'Its melee strength becomes its calculated melee strength when built, plus\n'
    + "1: bonuses and penalties it had then (such as Crusade's level) are kept\n"
    + 'and apply again; a unit without a melee attack can gain one.' },
  // Enlightenment and Military Drilling: the base Discipline (`EncDiscipline`, 87) of
  // `CreateUnit.CAS!HASEVILPRESENCE!` onward, which `UnitCalcPre.CAS` copies as the Discipline
  // [271] request's.
  enlightenment: { tooltip: 'Built in a city: grants Discipline (see Discipline tooltip).\n'
    + 'Does not stack with Military Drilling.' },
  militaryDrilling: { tooltip: 'Built in a city: grants Discipline (see Discipline tooltip).\n'
    + 'Does not stack with Enlightenment.' },
  // Natural Selection: the block before `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!`, each `OREINRANGE`
  // count 2 per unshared square. Nightshade's store adds to the resistance read before the block.
  naturalSelection: { tooltip: 'Built in a city, by the unshared ore squares in its range:\n'
    + '+1 resistance per 10 points, rounded down, counting Mithril 1, Adamantium\n'
    + '2, Orihalcon 3, Quork 5 and Crysx 10 per square.\n'
    + 'With Nightshade, +2 resistance per Nightshade square instead.\n'
    + 'With Wild Game, +1 ranged strength; grants Forester (see ability tooltip).\n'
    + 'With Coal, +1 melee strength, even at 0. With Iron, +1 defense.' },
  // Rocketry: the block before `CreateUnit.CAS!NOMILITARYWORKSHOP!`, as the Military Workshop's:
  // the blackpowder upgrade, Poison on the attack flags, a missile type (`RangedType.INI` 20..29,
  // `IsMissile`) made type 13, a boulder type, and Armor Piercing on the attack flags.
  rocketry: { tooltip: 'Built in a city, units with a missile, boulder, thrown or Fire Breath\n'
    + 'attack get the blackpowder upgrade:\n'
    + 'Poison Touch 1, or +1 Poison Touch (see Poison Touch tooltip).\n'
    + 'Missile attacks become boulder attacks.\n'
    + 'Units with a missile, boulder or thrown attack: grants Armor Piercing\n'
    + '(see ability tooltip); a unit with Armor Piercing or Doom Damage gets +2\n'
    + 'ranged and +4 thrown strength instead.\n'
    + '+4 Fire Breath strength.' },
  // Heat Power Engine: the base Power Engine of the block before `CreateUnit.CAS!NOMECHUPGRADE!`.
  heatPowerEngine: { tooltip: 'Built in a city, Mechanical units get a Power Engine (see Magitek\n'
    + 'Engineering, Temporal Engineering and Energy Beam Weapons tooltips).' },
  // Temporal Engineering (`STMagitekAntiGravityDrive`): the Heat Power Engine block's Haste, and a
  // sailing unit's base Flying and Illusion Immunity
  // (`CreateUnit.CAS~"IF (SPELLSTATE(W,STMagitekAntiGravityDrive)=2) THEN {"`). Its Stealth, the
  // block before `UnitCalcPre.CAS!NOTEMPORALDRIVE!`, skips a unit in combat, so it changes no
  // click.
  temporalEngineering: { tooltip: 'Built in a city with Heat Power Engine researched, Mechanical '
    + 'units:\ngrants Haste (see Haste tooltip); a unit with Sailing also gets Flying\n'
    + 'and Illusion Immunity (see ability tooltips).' },
  // Magitek Science (`STMagitekMaterialScience`): the Armorclad block's base Resist Magic.
  magitekScience: { tooltip: 'Built in a city with Armorclad researched, Mechanical units: grants '
    + 'Resist\nMagic (see Resist Magic tooltip).' },
  // Obsolescence Rearmament [384]: the pass to `OverlandEndTurn.CAS!SKIPOBSOLESCENCEUPGRADE!`
  // (OverlandEndTurn_CAS_obsolescence), a stage after the overland stages (CLAUDE.md, *Rulings*),
  // by the base flags.
  obsolescenceRearmament: { tooltip: "At an end of its owner's turn, the unit got the wizard's "
    + 'research\nupgrades (see the research tooltips), whether or not it was built in a\n'
    + 'city:\n'
    + 'Mechanical units: Heat Power Engine and Armorclad.\n'
    + 'Armorclad units: Magitek Science.\n'
    + 'Normal units: Military Drilling and Rocketry.\n'
    + 'Units with a Power Engine: Temporal Engineering, and Energy Beam Weapons\n'
    + 'for a unit with ammunition.\n'
    + 'With Xenoveterinary and Armorclad, Fantastic units also become Armorclad.\n'
    + 'With Pneuma Reactor, undead units get Blood Lust (see Blood Lust\n'
    + 'tooltip).' },

  // The city that built the unit: `CreateUnit.CAS` (CreateUnit_CAS, native/caster/scripts_warlord.c)
  // on the city casterCreationCity states (Calculator/caster_translate.js). A building or
  // enchantment row is read only there: the city is off the combat square. A building forbidden,
  // with its prerequisites (`buildings.ini`), to the city's race (`races.ini`) is refused; each
  // racial building's one race, and the races the others exclude, are those lists'. `ISBUILT`
  // reads the buildings the unit requires and those marked, each with its prerequisites. An
  // `OREINRANGE` count is 2 per unshared square. Evil Presence skips from `CITYENCHANT`'s test
  // before the Caravanserai block to `CreateUnit.CAS!HASEVILPRESENCE!`, the Magic Perimeter and
  // Sorcerer's Stone blocks, and the enchantment block after the famine block.
  // Built in a city: the Midget Submarine's (type 361) Invisibility before
  // `CreateUnit.CAS!HASEVILPRESENCE!`, which no other store makes; Holy Mother's, the Squires' and
  // the Gliders' stores are also UnitCalcPre_CAS_owner_turn's, made before the overland stages.
  creationCity: { tooltip: 'Only for units that are not Fantastic, Werewolves or Combat '
    + 'Summoned.\n'
    + 'The unit was built in a city of its race (see Creation city race\n'
    + 'tooltip), which has the buildings the unit requires and those its\n'
    + 'Creation city controls mark (see their tooltips), and every building\n'
    + 'each of them requires.\n'
    + 'Needed for the Creation city controls, and for the grants that research,\n'
    + 'retorts and global enchantments make to a unit built in a city.\n'
    + 'Midget Submarines: grants Invisibility (see Invisibility tooltip).' },
  // The generic-unit conversion, from `CreateUnit.CAS!NOLOGISTIC!` to
  // `CreateUnit.CAS!NOTGENERIC!`, of a unit of base race `RCGeneric` other than the Settlers (type
  // 44): movement, ammunition and spell abilities change no click; Dark Elf's ranged type 30 is
  // magical (`RangedType.INI`), and the Catapult is type 37. The race also refuses Built in a city
  // where a building the unit requires is forbidden to it (casterCreationCity).
  creationCityRace: { tooltip: 'Only for generic units, which become units of this race '
    + '(Settlers\nexcepted); other units are built in a city of their own race.\n'
    + 'Barbarian: grants Forester and Mountaineer (see ability tooltips); +10%\n'
    + 'To hit.\n'
    + 'Beastmen: +1 melee strength, even at 0, and +1 HP.\n'
    + 'Dark Elf: +2 resistance; a ranged attack becomes a magical ranged\n'
    + 'attack, and Catapults lose their ranged attack.\n'
    + 'Draconian: +1 resistance.\n'
    + 'Dwarf: grants Mountaineer (see ability tooltip); +3 defense and +2\n'
    + 'resistance.\n'
    + 'Gnoll: +2 melee strength, even at 0.\n'
    + 'Halfling: grants Lucky (see ability tooltip); −1 melee strength.\n'
    + 'High Elf: grants Forester (see ability tooltip); +10% To hit and +2\n'
    + 'resistance.\n'
    + 'High Men: −1 resistance.\n'
    + 'Klackon: +2 defense.\n'
    + 'Lizardmen: −1 resistance and +1 HP.\n'
    + 'Nomad: +3 resistance.\n'
    + 'Troll: +3 melee strength, even at 0, +3 HP and +1 resistance.\n'
    + 'Xuanyuan: −1 defense and +5 HP.\n'
    + 'Rakhshasa: grants Forester (see ability tooltip); +1 defense.\n'
    + 'Hawkmen: grants Mountaineer (see ability tooltip).\n'
    + 'Goblin: loses a fifth of its melee and ranged strength and half its HP,\n'
    + 'each rounded down; −10% To block and +2 figures.\n'
    + 'A unit that requires a building forbidden to the race cannot be built.' },
  // `CreateUnit.CAS!HASEVILPRESENCE!` block: `BASETURN()` is 1 and `POPUNITS` 1, and the city's
  // food 0 where it starves; the stat floor ($005A67C4) bounds the melee strength.
  creationFamine: { tooltip: '−1 melee strength and −2 defense.' },
  // The Sorcerer's Stone or Alchemist's Guild block, after the Magic Perimeter block: the ore level
  // (Mithril 1, Adamantium 2, Lava Smelter +1, both buildings +1), read by `ApplyMagicWeapons`
  // ($00598D88: material 1 for Mithril, 2 for Adamantium, `MagicWeaponBonusHit` 10) and the
  // Orihalcon block ($005A0E6F). Strategic Logistic's ores are not reached: no input states it.
  creationAlchemistsGuild: { tooltip: 'Not in Barbarian cities.\n'
    + 'Gives Magic weapons, which are magical weapons: +10% To hit for melee,\n'
    + 'thrown, missile and boulder attacks.\n'
    + 'With Mithril in range, Mithril weapons instead: also +1 melee, missile,\n'
    + 'boulder and thrown strength, and +1 defense.\n'
    + 'With Adamantium in range, Adamantium weapons instead: +2 in place of +1.\n'
    + "Lava Smelter, and Sorcerer's Stone, each raise the weapons a grade:\n"
    + 'Magic, Mithril, Adamantium, then Adamantium with Orihalcon.\n'
    + 'With Orihalcon in range, also gives Orihalcon: +2 magical ranged strength\n'
    + 'and +1 resistance.' },
  creationSorcerersStone: { tooltip: "Gives the weapons of an Alchemist's Guild (see Creation "
    + "city: Alchemist's\nGuild tooltip); with an Alchemist's Guild, one grade higher." },
  // The Magic Perimeter block, after the Artificer block: base `EncMagic`.
  creationMagicPerimeter: { tooltip: 'Gives Magic weapons, which are magical weapons: +10% To hit '
    + 'for melee,\nthrown, missile and boulder attacks.' },
  // The ore level's +1, and `CreateUnit.CAS!NOACADEMY!` block's pairs of ores in range.
  creationLavaSmelter: { tooltip: 'Only in Dwarf cities.\n'
    + "The city also has an Alchemist's Guild, whose weapons are one grade\n"
    + "higher (see Creation city: Alchemist's Guild tooltip).\n"
    + 'By the ores in range: Mithril and Adamantium grant Weapon Immunity, and\n'
    + 'Mithril and Crysx Missile Immunity (see ability tooltips); Mithril and\n'
    + 'Orihalcon grant Resist Elements, Adamantium and Orihalcon Elemental\n'
    + 'Armor, and Adamantium and Crysx Flame Blade (see their tooltips).' },
  // The block before `CreateUnit.CAS!NOMILITARYWORKSHOP!`, which Rocketry also enters.
  creationMilitaryWorkshop: { tooltip: 'Only in Xuanyuan cities.\n'
    + 'Gives the blackpowder upgrade, as Rocketry does (see Rocketry tooltip).\n'
    + 'Does not stack with Rocketry.' },
  // `CreateUnit.CAS!NOMILITARYWORKSHOP!` block: the Reptile Riders' (type 219) Water Walking, and
  // Mariner 1 where it has none.
  creationBaray: { tooltip: 'Only in Lizardmen cities.\n'
    + 'Grants Mariner (see ability tooltip).\n'
    + 'Reptile Riders: grants Water Walking (see ability tooltip).' },
  // The racial buildings, from `CreateUnit.CAS!NOBARAY!` to `CreateUnit.CAS!ENDOFUNIQUEBUILDING!`:
  // a city has at most one, of its race, and none of the Dark Elf, High Elf and Klackon cities the
  // block skips. A store raising an attack only where the unit has one says so; the others raise
  // the base value, whose stat floor ($005A67C4) bounds it.
  creationAltarOfStorm: { tooltip: 'Only in Barbarian cities.\n'
    + 'Its thrown attack becomes a Lightning Breath attack of 1 more strength; a\n'
    + 'unit without a thrown attack gets a strength-1 Lightning Breath attack.\n'
    + 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith\ntooltip).' },
  // `%I` of a quarter of the HP, at least 1.
  creationIdolOfDivineBull: { tooltip: 'Only in Beastmen cities.\n'
    + '+25% HP, rounded down, at least +1 HP.' },
  creationPoolOfRepentance: { tooltip: 'Only in Rakhshasa cities.\n'
    + '+1 defense and +1 resistance.' },
  creationDragonMound: { tooltip: 'Only in Draconian cities.\n'
    + '+1 defense.\n'
    + '+2 Fire Breath strength; a unit without Fire Breath gets a strength-2\n'
    + 'Fire Breath attack.' },
  // The Legionary is type 139, whose arm changes only movement.
  creationLudusAgoge: { tooltip: 'Only in Orc cities.\n'
    + 'Units other than Legionaries: +1 melee and ranged strength, +1\n'
    + 'resistance and +1 HP; the melee bonus applies even at melee strength 0.' },
  // Holy Mother is type 323 and the Settlers type 44.
  creationAltarOfTheSun: { tooltip: 'Only in Hawkmen cities.\n'
    + 'Holy Mothers: +1 melee strength, even at 0.\n'
    + 'Other units, Settlers excepted: +1 figure.\n'
    + 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith\ntooltip).' },
  // The Rage that `UnitCalcPre.CAS!NOHEROCOMBAT!` block reads; Hunters are type 210 and
  // Witchdoctors type 203, whose Poison 100 clears the flag.
  creationAltarOfTheMoon: { tooltip: 'Only in Gnoll cities.\n'
    + 'Grants Rage and Poison Immunity (see ability tooltips).\n'
    + '+2 ranged strength and +1 resistance.\n'
    + 'Hunters: Poison Touch 2 (see Poison Touch tooltip).\n'
    + 'Witchdoctors lose Poison Touch and get Life Steal at −1 (see Life Steal\n'
    + 'tooltip).\n'
    + 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith\ntooltip).' },
  // War Mammoths are type 145; Regeneration changes no click.
  creationFrostClubHall: { tooltip: 'Only in Troll cities.\n'
    + 'War Mammoths: grants Armor Piercing (see ability tooltip).\n'
    + 'Other units: grants Cold Immunity (see ability tooltip).' },
  // Monks are type 108, Inquisitors 231, Crusaders 111 and Paladins 113; the Sanctify flag is the
  // one `UnitCalcPre.CAS!NODOMAINOFENCHANTER!` block reads.
  creationSanctaBasilica: { tooltip: 'Only in High Men cities.\n'
    + '+3 resistance.\n'
    + 'Monks: grants Sanctify (see Sanctify tooltip); Exorcise at −1 (see\n'
    + 'Exorcise tooltip).\n'
    + 'Inquisitors: grants Sanctify; Exorcise at −3.\n'
    + 'Crusaders: grants Lucky (see ability tooltip).\n'
    + 'Paladins: grants Magic Immunity (see ability tooltip).\n'
    + 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith\ntooltip).\n'
    + 'The city also has a Cathedral (see Creation city: Cathedral tooltip).' },
  // Spell charges change no click.
  creationMotherFungus: { tooltip: 'Only in Goblin cities.\n'
    + '+2 melee strength, even at 0, and +2 ranged strength.\n'
    + '+10% To block.\n'
    + 'Poison Touch 1, or +1 Poison Touch (see Poison Touch tooltip).' },
  // Rocs are type 221; Mechanical is custom attribute 1; a magical ranged type is above 29.
  creationAcademy: { tooltip: 'Only in Halfling cities.\n'
    + 'Rocs, and units other than Mechanical ones with a magical ranged attack:\n'
    + '+2 figures.' },
  // `CreateUnit.CAS!NOPILLAROFFAITH!` block's mana, of the base resistance, which the Supreme
  // Light test reads ($005A707E); the ammunition changes no click.
  creationTreeOfMagic: { tooltip: 'Only in Dark Elf cities.\n'
    + 'The unit has mana (see Supreme Light tooltip).\n'
    + "The city also has an Alchemist's Guild (see Creation city: Alchemist's\n"
    + 'Guild tooltip).' },
  // The faith terms of `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!`'s Pillar of Faith block, where
  // `BParthenon` (24) is the Monastery.
  creationShrine: { tooltip: 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith '
    + 'tooltip).' },
  creationMonastery: { tooltip: 'Not in Barbarian, Gnoll, Klackon, Troll or Goblin cities.\n'
    + 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith\ntooltip).' },
  creationWitchesConvent: { tooltip: 'Only in Barbarian, Gnoll, Orc, Troll, Hawkmen and Goblin '
    + 'cities.\n'
    + 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith\ntooltip).' },
  creationCathedral: { tooltip: 'Only in Draconian, Dwarf, Halfling, High Elf, High Men and '
    + 'Hawkmen\ncities.\n'
    + "Needed for Crusade's Holy Armor (see Crusade tooltip).\n"
    + 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith\ntooltip).' },
  creationTemple: { tooltip: 'Only in Beastmen, Dark Elf, Lizardmen, Nomad, Orc, Rakhshasa and '
    + 'Hawkmen\ncities.\n'
    + "Needed for Crusade's Holy Armor (see Crusade tooltip).\n"
    + 'Counts toward Pillar of Faith (see Creation city: Pillar of Faith\ntooltip).' },
  creationOracle: { tooltip: 'Not in Goblin cities.\n'
    + "Needed for Ruler of Underworld's Pillar of Faith bonus (see Ruler of\n"
    + 'Underworld tooltip).' },
  creationArmorersGuild: { tooltip: 'Not in Barbarian, Gnoll, Halfling or Goblin cities.\n'
    + "Needed for Crusade's Holy Armor (see Crusade tooltip)." },
  creationHeavenlyLight: { tooltip: 'Counts toward Pillar of Faith (see Creation city: Pillar of '
    + 'Faith tooltip).' },
  // What Evil Presence skips (above), of what the controls state: Magic Perimeter's block and the
  // Sorcerer's Stone or Alchemist's Guild block (`CreateUnit.CAS~"ORELEVEL=0;"`), every building's
  // block and Pillar of Faith's (the span to `CreateUnit.CAS!HASEVILPRESENCE!`), and of the
  // research, retorts and global enchantments, Rocketry, Survival Instinct, Natural Selection and
  // the enchantment block's Crusade, Enlightenment, Military Drilling and mechanical upgrades (to
  // `CreateUnit.CAS!NOMECHUPGRADE!`). The Alchemist and Artificer retorts, the generic conversion,
  // the famine, Chaos Rift and Necropolis precede or follow the skipped spans.
  creationEvilPresence: { tooltip: "Blocks the grants of the city's buildings, Magic Perimeter, "
    + "Sorcerer's\nStone and Pillar of Faith.\n"
    + 'Blocks the grants to a unit built in a city of Crusade, Survival\n'
    + 'Instinct, Natural Selection, Enlightenment, Military Drilling, Rocketry,\n'
    + 'Heat Power Engine, Temporal Engineering, Energy Beam Weapons, Armorclad\n'
    + 'and Magitek Science.' },
  // `CreateUnit.CAS!NOMECHUPGRADE!`'s Necropolis block: base `EncUndead`, which the compiled
  // Undead block reads ($0059FBF4), and base `EncWraithForm`.
  creationNecropolis: { tooltip: 'The unit becomes undead: a Fantastic Death unit.\n'
    + 'Grants Cold Immunity, Death Immunity, Illusion Immunity and No Healing\n'
    + '(see ability tooltips).\n'
    + 'Grants Wraith Form (see Wraith Form tooltip).' },
  // The Pillar of Faith block before `CreateUnit.CAS!NOPILLAROFFAITH!`: eleven faith terms, the
  // Oracle's under Ruler of Underworld (`GEKingOfUnderworld`), added to the base resistance read
  // before them; and Lucky where the unit has no base Lucky and the stated draw is 5
  // (creation_draw).
  creationPillarOfFaith: { tooltip: '+1 resistance for each of the Heavenly Light, Shrine, '
    + 'Monastery,\n'
    + "Witches' Convent, Cathedral, Temple, Altar of Storm, Altar of the Sun,\n"
    + 'Altar of the Moon and Sancta Basilica the city has; an Oracle also counts\n'
    + 'with Ruler of Underworld (see Ruler of Underworld tooltip).\n'
    + 'Held, Lucky: grants Lucky (see ability tooltip).' },
  // The Chaos Rift block after `CreateUnit.CAS!NOMECHUPGRADE!`: the stated draw's base warp flag,
  // which the compiled warps read.
  creationChaosRift: { tooltip: "The warp the city's Chaos Rift gave the unit when it was built, "
    + 'with no\nresistance check (see the Warp tooltips).' },
  // The readers of each ore's `OREINRANGE` count: the Sorcerer's Stone or Alchemist's Guild block
  // (`CreateUnit.CAS~"ORELEVEL=0;"`), the Lava Smelter block before
  // `CreateUnit.CAS!NOLAVASMELTER!`, Natural Selection's before
  // `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!` and Survival Instinct's
  // (`CreateUnit.CAS~"OREGUILED=%I("`).
  creationMithrilSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + "Counted by Alchemist's Guild, Sorcerer's Stone, Lava "
    + 'Smelter and\nNatural Selection (see their tooltips).' },
  creationAdamantiumSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + "Counted by Alchemist's Guild, Sorcerer's Stone, Lava "
    + 'Smelter and\nNatural Selection (see their tooltips).' },
  creationOrihalconSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + "Counted by Alchemist's Guild, Sorcerer's Stone, Lava "
    + 'Smelter and\nNatural Selection (see their tooltips).' },
  creationCrysxSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Lava Smelter and Natural Selection (see their '
    + 'tooltips).' },
  creationQuorkSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Natural Selection (see Natural Selection '
    + 'tooltip).' },
  creationGemsSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Survival Instinct (see Survival Instinct '
    + 'tooltip).' },
  creationGoldSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Survival Instinct (see Survival Instinct '
    + 'tooltip).' },
  creationSilverSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Survival Instinct (see Survival Instinct '
    + 'tooltip).' },
  creationNightshadeSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Natural Selection (see Natural Selection '
    + 'tooltip).' },
  creationWildGameSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Natural Selection (see Natural Selection '
    + 'tooltip).' },
  creationCoalSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Natural Selection (see Natural Selection '
    + 'tooltip).' },
  creationIronSquares: { tooltip: WARLORD_RESOURCE_TILES_LINE
    + 'Counted by Natural Selection (see Natural Selection '
    + 'tooltip).' },

  // What the card's side's off-card units in the combat supply (ally_units,
  // native/caster/scripts_warlord.c), each visited as a unit of the card's original side. The Wind
  // Walking ally is CoM2's (`InitIncombatStatus`); the script's one count of it, before
  // `UnitCalc.CAS!NOTSAIL!`, runs only outside combat, where it visits none.
  allyWindWalking: COM2_DESCRIPTIONS.allyWindWalking,
  // The received auras, as CoM2's (`BuildAuraTable`, native/caster/recalculate.c).
  enchantment_holyBonus: COM2_DESCRIPTIONS.enchantment_holyBonus,
  enchantment_resistanceToAll: COM2_DESCRIPTIONS.enchantment_resistanceToAll,
  // The Lucky Star count before `UnitCalcPre.CAS!COMRADENOTSURVIVE!`, read by the block before
  // `UnitCalcPre.CAS!NOLUCKYSTAR!`, which the unit's own Lucky Star also enters.
  luckyStarAlly: { tooltip: 'Another unit of this army in the combat has Lucky Star: +1 melee and\n'
    + 'ranged strength, +1 defense and +1 resistance; the melee bonus applies\n'
    + 'even at melee strength 0.\nDoes not stack with Lucky Star.' },
  // The engineer count before `UnitCalc.CAS!NOTCOUNTMECHANIC!`, of types 52, 78, 110, 117, 144,
  // 292, 357 and 363 (`UNITS.INI`: Engineers, Combat Engineers, Mechaniacs, Clockwork Tinmen),
  // read up to `UnitCalc.CAS!NOTENGINEERCOUNT!` by a unit of custom attribute 1, Mechanical; the
  // unit itself is counted.
  mechanicalExpert: { tooltip: 'An engineer of this army is in the combat: Engineers, Combat '
    + 'Engineers,\nMechaniacs or Clockwork Tinmen.\n'
    + 'Mechanical units: +20% To hit and +10% To block; a Mechanical engineer\n'
    + 'gets them without one.' },
  // The Goblin count before `UnitCalc.CAS!NOTCOUNTGOBLIN!`, 3 for each Goblin of the owner the
  // unit included, and the Warbosses (type 350) among them; with one, the block before
  // `UnitCalc.CAS!NOWARBOSS!` adds the count, at most 20, for a unit of base race Goblin.
  allyGoblins: { tooltip: 'The number of other Goblin units of this army in the combat, not '
    + 'counting\na Warboss (see Ally Warboss present tooltip).\n'
    + "On the Attacker card, an Off-card Poxbearers in the combat is one of them." },
  allyWarboss: { tooltip: 'A Warboss of this army is in the combat.\n'
    + 'Goblin units: +3% To hit and +3% To block for each Goblin unit of this\n'
    + 'army in the combat, the unit and the Warboss included, at most +20%.\n'
    + 'A Warboss gets them without one.' },

  // The kind of the unit's own square, `CT` (script_unit_square), read by
  // `UnitCalcPre.CAS!NOTWATERELEMENTALTACTIC!`'s block (types 158 and 285), the favored-terrain
  // test before `UnitCalc.CAS!TACTICIANEFFECT!`, and the placement arm of `ValidCombatSpellTarget`
  // for a summon or a return ($0053CAAC, $0053CAEE; combat_spells.c). Inside the city its kind is
  // one the city's squares can hold (rewrite_refusal): `GenerateCombatCity`'s `CityTile`
  // ($0053F6D4) or Floating ($0053FB2D), as the first turn's rewrites and Baray's flood map them
  // (`UnitCalc.CAS!NOTSNEAKATTACK!` to `UnitCalc.CAS!NOBARAY!`).
  combatSquare: { tooltip: "The kind of the unit's square on the combat map.\n"
    + 'Water Elementals and Elementalists: on Ice, Swamp or Floating, +1 melee\n'
    + 'and ranged strength; on Sea, +2 melee and ranged strength, and its thrown\n'
    + 'strength gains half its ranged strength, rounded down.\n'
    + 'Forester units on Forest or Pine, Mountaineer units on Rock 2 or\n'
    + 'Mountain and Water Walking units on Ice or Swamp: +5% To hit and +1\n'
    + 'defense (see Tactician retort tooltip).\n'
    + 'A unit summoned or returned during the combat stood on such a square: a\n'
    + 'summon or a return cannot be cast on Mountain, nor a summon on Sea unless\n'
    + 'its unit flies, sails, walks on water or is Non-Corporeal.\n'
    + "Inside the city, the square is one of the city's: Rock on a Mountain,\n"
    + 'Volcano or Chaos Node tile, Ice on Tundra, Desert on Desert, else Grass\n'
    + '(see Climate tooltip); Floating under Flying Fortress; Sea with Baray. A\n'
    + 'unit inside the city on another kind is refused.' },
  // `COSpell.CAS!NOTBUDDING!` up to `COSpell.CAS!NOTEARTHELEMENTAL!`, by the square its summon
  // targeted (cospell_summon_square), whose placement the arm refuses on terrain 2 for a unit that
  // neither flies, walks on water nor sails, and on terrain 8 ($0053CAAC, $0053CAEE). Custom
  // attribute 3 is Tangling Root, whose `UnitCalc.CAS!NOTANGLINGROOT!` block halts as a support gap.
  earthElementalSquare: { tooltip: 'Only for an Earth Elemental summoned during the combat (see '
    + 'Combat\nSummoned tooltip).\nThe kind of the square its summon targeted:\n'
    + 'Grass: +4 resistance.\n'
    + 'Floating: grants Lightning Resist (see ability tooltip).\n'
    + 'Ice: grants Cold Immunity (see ability tooltip).\n'
    + 'Rock or Rock 2: +3 defense.\n'
    + 'Desert: grants Non-Corporeal (see ability tooltip).\n'
    + 'Swamp: −2 defense; grants Merging (see ability tooltip).\n'
    + 'Sea or Mountain: the summon cannot be cast there.\n'
    + `Forest or Pine: Tangling Root, not yet supported on ${WARLORD_VERSION_NAME}:\n`
    + 'a card that states it shows no result.' },
  // `EnterCombat.CAS!GODSARENOTGAMBLERS!`'s flags, stated (enter_combat_dice), and the resistance
  // block before `UnitCalcPre.CAS!GODNOTPLAYDICE!`; a summoned unit is not on the combat tile at
  // entry, and its card's flag is refused (casterTranslateCard, caster_translate.js).
  godsPlayDicesFlag: { tooltip: 'The dice flag the game option Gods Play Dices gave the unit when '
    + 'the\ncombat began: its resistance changes by the amount shown.\n'
    + 'A flag on either card turns Gods Play Dices on.\n'
    + 'Not for units summoned during the combat.' },

  // The globals frame. Its compiled settings are CoM2's, with Warlord's `MODDING.INI`
  // (`BlurInvisibilityTotalReduction=40`, VAR_BLURINVISIBILITYTOTALREDUCTION); each script block
  // that also reads one is named at its entry.
  rangedCheck: COM2_DESCRIPTIONS.rangedCheck,
  rangedDist: COM2_DESCRIPTIONS.rangedDist,
  // The compiled Darkness, and the Night Goblin block before `UnitCalc.CAS!NOTNIGHTGOBLIN!`, which
  // either side's Darkness enters.
  darkness: { tooltip: `${COM2_DESCRIPTIONS.darkness.tooltip}\n`
    + 'Night Goblins of both armies: +10% To hit and +10% To block; does not\n'
    + 'stack with Eternal Night.' },
  warpReality: COM2_DESCRIPTIONS.warpReality,
  // The compiled node aura ($005A2671), as CoM2's; no script reads it.
  nodeAura: COM2_DESCRIPTIONS.nodeAura,
  // `DamageSpell`'s Chaos Conjunction ($005C1141..$005C118D), as CoM2's: Warlord's `spells.ini`
  // keeps Immolation [99] at 10 and Wall of Fire [87], which the scaled set omits, at 12.
  chaosConjunction: COM2_DESCRIPTIONS.chaosConjunction,
  // The compiled events ($005A2741..$005A2E86), as CoM2's, each by the persistent record's
  // Fantastic, which Apotheosis sets ($0059A390) and Spirit Link clears on a Fantastic unit
  // (`OLSpell.CAS!NOTAIRSUPPORT!` block).
  badMoon: { tooltip: 'Normal units, including those made undead or Fantastic (except by\n'
    + 'Apotheosis), and Fantastic units with Spirit Link: −3 resistance.' },
  goodMoon: { tooltip: 'Normal units, including those made undead or Fantastic (except by\n'
    + 'Apotheosis), and Fantastic units with Spirit Link: +1 melee and ranged\n'
    + 'strength, and +1 defense.' },
  natureConjunction: { tooltip: 'Fantastic units without Spirit Link, and units under '
    + 'Apotheosis: +2 melee\nand ranged strength, +2 defense and +2 resistance.' },
  // The compiled Chaos Surge ($005A1274..$005A165C), as CoM2's; no script on the click's path
  // reads `GEChaosSurge`.
  chaosSurge: COM2_DESCRIPTIONS.chaosSurge,
  // The compiled Blazing Eyes ($005A1E19..$005A1F0C), Warlord's Chaos Embrace (`spells.ini` [227]
  // `EnchantmentID=32`); no script on the click's path reads `GEBlazingEyes` or
  // `CHAOSEMBRACECOUNT`.
  blazingEyes: { tooltip: 'The number of wizards holding Chaos Embrace, N. With N above 0, '
    + 'Chaos\nunits get a strength-(N+2) Doom Gaze, or +N to the Doom Gaze they have.' },
  // `CGHurricane`'s two slots, which the block after `UnitCalc.CAS!NOAETHERSURGE!` reads for every
  // unit alike, HURRICANESTR 1 plus one per slot held (hurricane_stated,
  // native/caster/scripts_warlord.c); its Sailing units' combat moves change no click.
  hurricaneHolders: { tooltip: 'The number of armies holding Hurricane, N. With N above 0, '
    + 'units\nwithout Lord of Storm lose Flying, and get −(10N+10)% To hit with ranged\n'
    + 'and thrown attacks and −(15N+15)% To hit with breath attacks.' },
  defenderBlur: { tooltip: "Cast by the Defender card's army.\n"
    + 'Each hit scored on its units has a 20% chance to be negated, or 40% with\n'
    + 'Invisibility.\nDoes not apply to Immolation or Wall of Fire.\n'
    + `${WARLORD_VERSION_NAME} bug: the hits of its units' counterattacks are negated\n`
    + 'as well.' },
  // The compiled Eternal Night of the other holders, and `ETERNALNIGHTCOUNT`, which counts them
  // (CLAUDE.md, *Rulings*): the Poor Vision block before `UnitCalcPre.CAS!NOETERNALNIGHT!` and
  // the Night Goblin block.
  eternalNightOthers: { tooltip: `${COM2_DESCRIPTIONS.eternalNightOthers.tooltip}\n`
    + 'Above 0, units other than Death, undead and Night Goblin units: −2 ranged\n'
    + 'strength, unless their wizard holds Eternal Night; Night Goblins: +10% To\n'
    + 'hit and +10% To block.' },
  rulerOfUnderworldOther: COM2_DESCRIPTIONS.rulerOfUnderworldOther,
  // Gods Play Dices aside, the one game option a control states, `SUphillBattle`: the block
  // before `UnitCalcPre.CAS!NOTUPHILL!`, in a combat of player 0's, for a unit of another player,
  // card B's (CLAUDE.md, *Rulings*: each card's side is a wizard's).
  uphillBattle: { tooltip: "The Defender card's army: +10% To hit, +10% To block and +1 "
    + 'resistance.' },
  // Goblin Pox, a fixed setting (CLAUDE.md, *Rulings*; goblin_pox_stated): the block before
  // `UnitCalcPre.CAS!NOGOBLINPOX!`, which either side's slot enters, by the base race.
  poxHost: { tooltip: "A Poxbearers unit of the Attacker card's army is in the combat: Goblin "
    + 'Pox.\n'
    + 'Goblin units of both armies: −1 melee and ranged strength and −1 defense.\n'
    + 'Other units of both armies: −3 melee and ranged strength, −3 defense and\n'
    + '−1 resistance.\n'
    + "Either card's unit being Poxbearers does the same; the two do not stack." },

  // The terrain (CLAUDE.md, *Rulings*: the Warlord terrain and mineral Rulings). The combat tile's
  // land type: water below Grassland (`IsNonlandTile`, $005DAB2C; casterCreatePreparationContext,
  // caster_translate.js); `CityTile` ($0053F6D4); the Echo of the Deep test before
  // `UnitCalcPre.CAS!NOTMARINER!`; and `EnterCombat.CAS!NOSNEAKATTACK!` to
  // `EnterCombat.CAS!NOTTACTICALSIEGE!`'s map switches, whose rewrites of the city's squares
  // (`UnitCalc.CAS!NOTSNEAKATTACK!` onward) the city's squares follow (rewrite_refusal).
  combatTerrain: { tooltip: 'The terrain of the overland square the combat is fought on.\n'
    + 'Ocean, Shore, Lake and River Mouth: the combat is a water combat; with a\n'
    + 'city, the matchup is invalid.\n'
    + "Sorcery Node: Echo of Abyss units get the sea map's bonus (see Sea map\n"
    + 'tooltip).\n'
    + "With a city, it decides the kind of the city's squares (see Combat square\n"
    + 'and Climate tooltips).' },
  // `CORRUPTTILECOMBAT`, read on the city's squares only by the green volcano's rewrite, before
  // `UnitCalc.CAS!NOTGREENVOLCANO!`; the corrupted tile's own rewrites skip them.
  combatCorrupted: { tooltip: "With Climate Frozen on a Volcano or Chaos Node tile, the city's "
    + 'squares\nstay Rock (see Climate tooltip).' },
  // `CLIMATE()` in `EnterCombat.CAS`'s map switches: of the rewrites reaching the city's squares,
  // those before `UnitCalc.CAS!NOTICYMOUNTAIN!`, `UnitCalc.CAS!NOTGREENVOLCANO!` and
  // `UnitCalc.CAS!NOTWINTERFOREST!` need Frozen (or Ice Age, which no control states); the
  // others skip the city's squares.
  climate: { tooltip: "Frozen: the city's squares change (see Combat square tooltip): on a\n"
    + 'Mountain tile Rock becomes Ice; on a Volcano or Chaos Node tile Rock\n'
    + 'becomes Grass, unless the tile is corrupted; on a Forest or Nature Node\n'
    + 'tile Grass becomes Ice.\n'
    + 'The other climates change no square a result reads.' },
  // The squares (1, 11) and (1, 12) the scripts read: the Mariner and Echo of the Deep tests up to
  // `UnitCalcPre.CAS!NOTMARINER!`, the Midget Submarine's (type 361) block up to
  // `UnitCalcPre.CAS!NOTCOMBATSUBMARINE!`, and its block after `UnitCalc.CAS!NOBEATOFSWIFTNESS!`,
  // whose torpedo is ranged type 14.
  seaMap: { tooltip: 'The combat map is a sea map.\n'
    + 'Mariner units: grants Fire Immunity (see ability tooltip).\n'
    + 'Echo of Abyss units, here or on a Sorcery Node tile: +10% To block;\n'
    + 'grants Fire Immunity and Invisibility (see ability tooltips).\n'
    + 'Midget Submarines: grants Fire Immunity, Lightning Resist, Weapon\n'
    + 'Immunity, Missile Immunity and Invisibility (see ability tooltips); the\n'
    + 'unit loses Flying.\n'
    + 'Without a sea map, a Midget Submarine that is not Non-Corporeal, in\n'
    + "Wraith Form or under its wizard's Ruler of Underworld: its ranged strength\n"
    + 'is added to its thrown strength, and becomes 0.' },
  // `COSpell.CAS!NOTBUDDING!` up to `COSpell.CAS!NOTEARTHELEMENTAL!`, by the overland square's
  // `OreType`: the base magic-weapon materials `ApplyMagicWeapons` reads ($00598D88), base
  // Orihalcon ($005A0E6F), Iron Skin and Immolation, and the base resistance.
  combatMineral: { tooltip: 'The ore on the overland square the combat is fought on.\n'
    + 'Only for an Earth Elemental summoned during the combat (see Combat\n'
    + 'Summoned tooltip):\n'
    + 'Adamantium: gives Adamantium weapons, which are magical weapons: +10% To\n'
    + 'hit for melee, thrown, missile and boulder attacks, +2 melee, missile,\n'
    + 'boulder and thrown strength, and +2 defense.\n'
    + 'Mithril: gives Mithril weapons, as Adamantium with +1 in place of +2.\n'
    + 'Orihalcon: gives Orihalcon: +2 magical ranged strength and +1 resistance.\n'
    + 'Iron: grants Iron Skin (see Iron Skin tooltip).\n'
    + 'Coal: grants Immolation (see Immolation tooltip).\n'
    + 'Nightshade: +3 resistance. Crysx: +2 resistance. Quork: +1 resistance.' },

  // The summon, CoM2's compiled `CombatSummonUnit`, and its square (combat_summon,
  // native/caster/requests.c): the placement arm reads the kind the card states, not a water
  // combat's map; an Earth Elemental's `COSpell.CAS` block follows the summon.
  combatSummoned: { tooltip: 'Only for a roster unit that a combat summon creates.\n'
    + "The unit was summoned during the combat: the card's Level, Weapon and Armor\n"
    + 'are ignored.\n'
    + "The unit is a Fantastic unit of its summon's realm, with magical weapons.\n"
    + 'Spells that can be cast only overland have no effect on the unit.\n'
    + "It was summoned on a square of its Combat square's kind, or for an Earth\n"
    + "Elemental its summon square's (see their tooltips)." },
  lesserDemon: COM2_DESCRIPTIONS.lesserDemon,

  // The combat city, the strategic defender's (CLAUDE.md, *Rulings*). City walls, Wall of
  // Darkness and the Overland defender are CoM2's; `EnterCombat.CAS`'s Disrupt for the city's
  // defenders (before `EnterCombat.CAS!NOTMANTHEWALL!`) changes spell charges only.
  cityWalls: COM2_DESCRIPTIONS.cityWalls,
  strategicDefender: COM2_DESCRIPTIONS.strategicDefender,
  // The compiled defenders' package ($0059DF6D..$0059E49E), as CoM2's, its To Hit tail by the
  // persistent record's Fantastic (Apotheosis, $0059A390; Spirit Link,
  // `OLSpell.CAS!NOTAIRSUPPORT!` block). It also stands for a node the defenders' Guardian Spirit
  // melded (user, 2026-10-21), whose node record no preparation states.
  heavenlyLight: { tooltip: "Units of the city's army: +1 melee and ranged strength, +1 defense "
    + 'and\n+1 resistance.\n'
    + 'Normal units with Normal weapons, including those made undead or Fantastic\n'
    + '(except by Apotheosis), and Fantastic units with Spirit Link: +10% To hit\n'
    + 'for melee, thrown, missile and boulder attacks.\n'
    + 'Gives magical weapons.\n'
    + "Also stands for a node melded by the defenders' Guardian Spirit: same\n"
    + 'bonus, and the combat counts as a city combat.' },
  // The compiled Wall of Fire, and the block before `UnitCalcPre.CAS!NOWALLOFFIRE!` for the city's
  // defenders not persistently Fantastic: the calculated magic flag, which `ApplyMagicWeapons`'s
  // To Hit test does not read, and ranged types 1..29.
  wallOfFire: { tooltip: `${COM2_DESCRIPTIONS.wallOfFire.tooltip}\n`
    + "Normal units of the city's army (including those made undead or\n"
    + 'Fantastic, except by Apotheosis): +1 melee, missile, boulder and thrown\n'
    + 'strength, the melee bonus even at melee strength 0; gives magical\n'
    + 'weapons.' },
  // The compiled Flying Fortress, and `GenerateCombatCity`'s floating squares ($0053FB2D).
  flyingFortress: { tooltip: `${COM2_DESCRIPTIONS.flyingFortress.tooltip}\n`
    + "The city's squares are Floating (see Combat square tooltip)." },
  // The compiled Cloud of Shadow, and `UnitCalc.CAS!NOTDEFENDER!`'s block for the strategic
  // attacker's units.
  cloudOfShadow: { tooltip: `${COM2_DESCRIPTIONS.cloudOfShadow.tooltip}\n`
    + "The attacking army's units: −10% To block." },
  // The compiled Spell Wards ($005A5D36..$005A607F), as CoM2's; no script reads a ward.
  spellWardLife: COM2_DESCRIPTIONS.spellWardLife,
  spellWardDeath: COM2_DESCRIPTIONS.spellWardDeath,
  spellWardChaos: COM2_DESCRIPTIONS.spellWardChaos,
  spellWardNature: COM2_DESCRIPTIONS.spellWardNature,
  spellWardSorcery: COM2_DESCRIPTIONS.spellWardSorcery,
  // The tactical siege blocks after `UnitCalc.CAS!NOTFIRSTTURN!` and `UnitCalc.CAS!NOHERO!`, for
  // the strategic defender's units, inside the city where they test the square (city_square_read);
  // `UnitCalcPre.CAS!NOTTACTICALCOMBAT!`'s Moats and Hillfort blocks run only before
  // `EnterCombat.CAS`, and the click's recalculation rebuilds what they store.
  hillfort: { tooltip: "Units of the city's army inside the city: grants Missile Immunity (see\n"
    + 'ability tooltip).' },
  // Moats with City walls None is an invalid matchup (CLAUDE.md, *Rulings*: in Warlord the Moats
  // control is refused where City walls is None; casterContextFromFacts, caster_translate.js):
  // Fortification requires and replaces City Walls (`buildings.ini` [41]), and each refresh of
  // the city's replaced buildings marks City Walls replaced while it stands
  // (`@City@refreshreplacedbuildings` `$005350D1`, `Reference docs/Caster binary/F938.evidence.md`).
  fortification: { tooltip: "Units of the city's army inside the city: grants Large Shield, or "
    + 'Missile\nImmunity to a unit with Large Shield (see ability tooltips).\n'
    + 'Needs City walls Intact or Damaged: Moats replaces the City Walls.' },
  // The block before `UnitCalc.CAS!NOTDEFENDER!` and the flood before `UnitCalc.CAS!NOBARAY!`,
  // sea where no Ice Age is held, as no control states one.
  baray: { tooltip: "Units of the city's army: grants Water Walking, and inside the city also\n"
    + 'Fire Immunity (see ability tooltips).\n'
    + "The city's squares are flooded to Sea (see Combat square tooltip)." },
  hiveNetwork: { tooltip: "Units of the city's army: grants Merging (see ability tooltip)." },
  // The strategic attacker's Gospel of Evangelism: the block before `UnitCalcPre.CAS!NOTGOSPEL!`,
  // `2*unrest` and `%I(0.4*unrest)`, truncated toward zero.
  gospelOfEvangelism: { tooltip: "Held by the attacking army's wizard.\n"
    + "Units of the city's army: −2% To hit per point of City unrest, and −N\n"
    + 'resistance, where N is 40% of the unrest, rounded toward zero; a negative\n'
    + 'unrest gives bonuses instead.\n'
    + 'To hit does not drop below 10%.' },
  // `EnterCombat.CAS!NOWETMODIFY!` to `EnterCombat.CAS!NOTSIEGE!`'s store of the strategic
  // defender's `CGPLAGUE`, and the block before `UnitCalcPre.CAS!NOPLAGUE!`.
  pestilence: { tooltip: "Units of the city's army: −3 melee and ranged strength, −3 defense, −6\n"
    + 'resistance and −10% To hit.\n'
    + 'To hit does not drop below 10%.' },
  // The block after `UnitCalcPre.CAS!NOLUCKYSTAR!`, which tests the holder above player 0; the
  // holder is player 2 (CASTER_CITY_ENCHANTMENT_GLOBALS, caster_translate.js; CLAUDE.md, *Rulings*).
  disheartenProphecy: { tooltip: "Units of the city's army: −2 resistance." },
  // `CITYRACE(C)`, read by `UnitCalcPre.CAS!NOTSPECIALIST!`'s block alone, Lord Liberator's being
  // unreachable; `CDUNREST`, read by the Gospel block alone.
  cityRace: { tooltip: "The city's race (see Lord Protector tooltip)." },
  cityUnrest: { tooltip: "The city's unrest (see Gospel of Evangelism tooltip)." },
});
// Each WARLORD_DESCRIPTIONS entry describes a ported Warlord row; halts when the page loads
// otherwise.
for (const key of Object.keys(WARLORD_DESCRIPTIONS)) {
  const row = WARLORD_CONTROLS.find(candidate => candidate.key === key);
  if (!row || /^unported/.test(row.kind)) {
    throw new Error(`Control tables: Warlord describes '${key}', which it does not port.`);
  }
}
// Warlord's rows once the page publishes Warlord results (`casterSupportTable`,
// caster_translate.js): each ported row with its description, halting on one with none, and each
// unported row with TOOLTIPS.md's not-yet-supported line.
function warlordDescribedRows() {
  if (!casterSupportTable(V_WARLORD).page) return WARLORD_CONTROLS;
  return WARLORD_CONTROLS.map(row => {
    if (/^unported/.test(row.kind)) {
      return Object.freeze({ ...row, tooltip: `Not yet supported on ${WARLORD_VERSION_NAME}: a `
        + 'card that marks it shows no result.' });
    }
    if (!Object.hasOwn(WARLORD_DESCRIPTIONS, row.key)) {
      throw new Error(`Control tables: Warlord states no description for '${row.key}'.`);
    }
    const { tooltip, ...described } = row;
    return Object.freeze({ ...described, ...WARLORD_DESCRIPTIONS[row.key] });
  });
}

const CONTROL_TABLES = Object.freeze({
  [V_MOM_131]: MOM131_CONTROLS,
  [V_MOM_CP]: MOM_CP_CONTROLS,
  [V_COM]: COM1_CONTROLS,
  [V_COM2]: COM2_CONTROLS,
  [V_WARLORD]: WARLORD_CONTROLS,
});

// Where each kind's controls are: the card's ability panels, the DOS special block, the globals
// frame.
const CONTROL_KIND_PLACES = Object.freeze({
  innate: 'panel', unitsIni: 'panel', mutation: 'panel', wizardGlobal: 'panel', retort: 'panel',
  wizardData: 'panel', research: 'panel', homeRace: 'panel', square: 'panel',
  summonSquare: 'panel', dice: 'panel',
  creationCity: 'panel',
  receivedBonus: 'panel', ally: 'panel', summon: 'panel', request: 'panel', perSide: 'panel',
  unportedPanel: 'panel',
  specialFlag: 'specialFlags', unportedSpecialFlag: 'specialFlags',
  global: 'globals', globalRequest: 'globals', unportedGlobal: 'globals',
});

// The panel kinds whose control states the unit's own record (`_UNITS[]`) rather than its unit
// type, so that a roster card states it as it states its level and Damage Taken
// (`rosterRecordStatesAbility`, `card_state.js`).
const UNIT_RECORD_KINDS = Object.freeze(['mutation']);

// The control type of each panel kind that fixes one: a marked bit is a checkbox, and a received
// side maximum is the number it joins. Absent, a row takes its def's type: a CoM2 ability's
// `UNITS.INI` value (`unitsIni`), a cast's checkbox or the select of its ways (`request`: CoM2's
// Discipline and Animated earlier), and a paused version's row (`unportedPanel`).
const CONTROL_KIND_TYPES = Object.freeze({
  innate: 'bool', mutation: 'bool', wizardGlobal: 'bool', retort: 'bool', wizardData: 'bool',
  research: 'bool',
  receivedBonus: 'num', summon: 'bool', perSide: 'bool',
});

// The DOS special block's flags, by key: each DOS version's special-flag rows, in its table's
// order. The card state carries one flag per key in every DOS version (`emptyDosSpecialBlock`,
// `card_state.js`), so every DOS table states the same keys in the same order, and no other table
// states one. Halts when the page loads otherwise, or when the tables and the engine versions
// differ.
const DOS_SPECIAL_CONSUMERS = (() => {
  const tabled = Object.keys(CONTROL_TABLES);
  if (tabled.length !== ENGINE_VERSIONS.length || ENGINE_VERSIONS.some(v => !tabled.includes(v))) {
    throw new Error(`Control tables: the tables name ${tabled.join(', ')}; the engine versions are `
      + `${ENGINE_VERSIONS.join(', ')}.`);
  }
  let keys = null;
  for (const version of ENGINE_VERSIONS) {
    const flags = CONTROL_TABLES[version]
      .filter(row => CONTROL_KIND_PLACES[row.kind] === 'specialFlags').map(row => row.key);
    if (!isDOSVersion(version)) {
      if (flags.length) {
        throw new Error(`Control tables: ${version} has no DOS special block but states `
          + `${flags.join(', ')}.`);
      }
      continue;
    }
    if (!flags.length || (keys && flags.join() !== keys.join())) {
      throw new Error(`Control tables: ${version} states the DOS special block flags `
        + `${JSON.stringify(flags)}; every DOS version states ${JSON.stringify(keys || flags)}.`);
    }
    keys = flags;
  }
  return Object.freeze(keys);
})();

// The cast-order group of a request row (CLAUDE.md, *Rulings*: within a stage, the requests are
// assumed cast in three groups): 0 for a spell on its caster's own unit or a globals-frame combat
// enchantment, 1 for a curse whose routine rolls no resistance check, 2 for one that rolls one.
function requestCastGroup(row) {
  if (!row.curse) return 0;
  return row.resistanceRoll ? 2 : 1;
}

// The version's request rows, in the request list's order. Halts on a row whose cast-order group
// (`requestCastGroup`) is below an earlier row's, on a curse that is not a request cast by the
// enemy, and on a resistance roll stated on a row that is no curse. It reads the rows alone, so
// the translation can derive its request order when it loads.
function controlRequestRows(version) {
  const rows = CONTROL_TABLES[version];
  if (!rows) throw new Error(`controlRequestRows: ${version} has no control table.`);
  const requests = rows.filter(row => row.kind === 'request' || row.kind === 'globalRequest');
  let group = 0;
  for (const row of requests) {
    if (row.curse !== undefined
        && (row.curse !== true || row.kind !== 'request' || row.request.beneficial !== false)) {
      throw new Error(`controlRequestRows: ${version} row '${row.key}' states curse `
        + `${JSON.stringify(row.curse)}; a curse is a request row cast by the enemy.`);
    }
    if (row.resistanceRoll !== undefined && (row.resistanceRoll !== true || !row.curse)) {
      throw new Error(`controlRequestRows: ${version} row '${row.key}' states resistanceRoll `
        + `${JSON.stringify(row.resistanceRoll)}; only a curse rolls.`);
    }
    if (requestCastGroup(row) < group) {
      throw new Error(`controlRequestRows: ${version} row '${row.key}' is in cast-order group `
        + `${requestCastGroup(row)} and follows group ${group}.`);
    }
    group = requestCastGroup(row);
  }
  return requests;
}

// A DOS version's conversions (CLAUDE.md, *Rulings*: marked effects are admitted in stages): its
// table's request and mutation rows that state `conversion`, admitted in their rows' order; CoM2's
// are its request list's (`COM2_REQUESTS`), and Warlord declares none. MoM 1.31's follow
// the conversion of a roster Zombies or Werewolves card, which the card's own unit undergoes
// before every marked one (`in_place_conversion`, `native/prepare.c`). The order is the one that
// lets a card marking several of them have each that some order of the game's own casts admits:
//   - the Chaos Channels outcomes first, in their rows' order: Chaos Channels refuses a unit with
//     a Chaos Channels outcome or Undead (131:0xA4F9A), and Black Channels (131:0xB35DE..0xB35FE)
//     and the Undead paths, whose race tests read Death (131:0x9C231, 0xAB4DF;
//     `F777.undead-paths.evidence.md`), admit a unit Chaos Channels made Chaos (131:0x8F6FE);
//   - the Undead marker before Black Channels, which admits an undead unit (131:0xB35FE) and
//     makes a unit Death (131:0x8F4A1), which the marker's paths refuse.
// CP 1.60's are 1.31's in the same order. Its Black Channels also refuses a unit with a Chaos
// Channels outcome (160:0x986D4), so no order admits both, and the order's other reasons stand
// (`Reference docs/DOS reconstructed/F404.target-screen.evidence.md`, *CP 1.60*).
// CoM 1's (CLAUDE.md, *Rulings*, as F818 proposes them) follow its in-place conversion too:
//   - the Chaos Channels outcomes first, for the same reason (its screen, 1.31's bytes, refuses
//     0x3C, com1:0xA4F9A);
//   - the Undead marker, which CoM 1 admits on any unit not Combat Summoned (undead_marker_refusal);
//   - Animated earlier after the Undead marker (CLAUDE.md, *Rulings*), whose admission refuses
//     an Undead unit (animated_earlier_refusal, native/prepare.c), so no order admits both;
//   - Blood Lust last, whose cast admits an Undead unit (`F329.evidence.md`) and whose
//     constructor block makes the unit Undead (com1:0x8F4AC), which the marker would halt on and
//     Chaos Channels refuses.
// Raise Dead and Animate Dead are the combat stage's conversions (run_combat_conversions,
// native/prepare.c), not overland ones, and are not marked.
// Halts on a row stating `conversion` other than true, or on a conversion row that is no request
// or mutation row.
function controlConversionRows(version) {
  const rows = CONTROL_TABLES[version];
  if (!rows) throw new Error(`controlConversionRows: ${version} has no control table.`);
  return rows.filter(row => {
    if (row.conversion === undefined) return false;
    if (row.conversion !== true || (row.kind !== 'request' && row.kind !== 'mutation')) {
      throw new Error(`controlConversionRows: ${version} row '${row.key}' states conversion `
        + `${JSON.stringify(row.conversion)}; a conversion is a request or mutation row.`);
    }
    return true;
  });
}

// A granting row's description: its `tooltipBefore` lines, the Grants line naming each granted
// panel row (`panel`, the table's panel rows by key) by its label, and its `tooltipAfter` lines.
// The Grants line refers to the abilities' tooltips, or to the one granted spell's by its label; a
// row granting a spell grants nothing else.
function grantsTooltip(row, panel, where) {
  if (row.tooltip !== undefined) throw new Error(`${where} grants and states a tooltip.`);
  if (!Array.isArray(row.grants) || row.grants.length === 0) {
    throw new Error(`${where} grants ${JSON.stringify(row.grants)}, not a list of panel rows.`);
  }
  const granted = row.grants.map(key => {
    const grantedRow = panel.get(key);
    if (!grantedRow || key === row.key) {
      throw new Error(`${where} grants '${key}', which is no other panel row.`);
    }
    return grantedRow;
  });
  const labels = granted.map(grantedRow => grantedRow.label);
  const names = labels.length === 1 ? labels[0]
    : labels.slice(0, -1).join(', ') + ' and ' + labels[labels.length - 1];
  let see;
  if (granted.some(grantedRow => grantedRow.kind === 'request')) {
    if (granted.length !== 1) {
      throw new Error(`${where} grants a spell beside other rows; its Grants line can refer to `
        + 'one spell tooltip only.');
    }
    see = ` (see ${labels[0]} tooltip).`;
  } else {
    see = labels.length === 1 ? ' (see ability tooltip).' : ' (see ability tooltips).';
  }
  const grants = 'Grants ' + names + see;
  for (const part of [row.tooltipBefore, row.tooltipAfter]) {
    if (part !== undefined && (typeof part !== 'string' || !part)) {
      throw new Error(`${where} states a line around its Grants line that is not text.`);
    }
  }
  return [row.tooltipBefore, grants, row.tooltipAfter].filter(part => part !== undefined).join('\n');
}

// An applying row's description, from the label of the globals-frame spell it applies (`rows`,
// the table's globals-frame rows by key), and its `tooltipAfter` lines.
function appliesTooltip(row, rows, where) {
  if (row.tooltip !== undefined) throw new Error(`${where} applies a spell and states a tooltip.`);
  if (row.kind !== 'global') throw new Error(`${where} applies a spell but is no global row.`);
  if (row.tooltipBefore !== undefined
      || (row.tooltipAfter !== undefined && (typeof row.tooltipAfter !== 'string' || !row.tooltipAfter))) {
    throw new Error(`${where} applies a spell and states a line before it, or one that is not text.`);
  }
  const applied = rows.get(row.applies);
  if (!applied || applied.kind !== 'globalRequest') {
    throw new Error(`${where} applies ${JSON.stringify(row.applies)}, which is no globals-frame `
      + 'spell row.');
  }
  return [`Applies ${applied.label} (see ${applied.label} tooltip).`,
    `Does not stack with ${applied.label}.`, row.tooltipAfter]
    .filter(part => part !== undefined).join('\n');
}

// The version's table by place, each a map from key to row with its tooltip resolved, and each
// panel row with its control type. Built once per version, on first use; it halts on a version
// with no table, and on a row whose kind or key is not one its place has, or that lacks its label
// or description.
const controlTableMemo = new Map();
function controlTable(version) {
  if (!Object.hasOwn(CONTROL_TABLES, version)) {
    throw new Error(`controlTable: ${JSON.stringify(version)} has no control table.`);
  }
  if (controlTableMemo.has(version)) return controlTableMemo.get(version);
  controlRequestRows(version);
  controlConversionRows(version);
  const places = { panel: new Map(), specialFlags: new Map(), globals: new Map() };
  const panelDefs = new Map(abilityUiDefs().map(def => [def.uiKey, def]));
  const keys = {
    panel: new Set(panelDefs.keys()),
    specialFlags: new Set(DOS_SPECIAL_CONSUMERS),
    globals: new Set(REQUIRED_GLOBAL_FIELDS.filter(field => field !== 'version')),
  };
  // The panel rows a Grants line can name, earlier or later in the table; a key stated twice
  // halts below.
  const panelRows = new Map(CONTROL_TABLES[version]
    .filter(row => CONTROL_KIND_PLACES[row.kind] === 'panel').map(row => [row.key, row]));
  // The globals-frame rows an applying row can name, likewise.
  const globalRows = new Map(CONTROL_TABLES[version]
    .filter(row => CONTROL_KIND_PLACES[row.kind] === 'globals').map(row => [row.key, row]));
  for (const row of version === V_WARLORD ? warlordDescribedRows() : CONTROL_TABLES[version]) {
    const place = CONTROL_KIND_PLACES[row.kind];
    const where = `controlTable: ${version} row '${row.key}'`;
    if (!place) throw new Error(`${where} has kind ${JSON.stringify(row.kind)}.`);
    if (!keys[place].has(row.key)) throw new Error(`${where} names no ${place} control.`);
    if (places[place].has(row.key)) throw new Error(`${where} is stated twice.`);
    if (typeof row.label !== 'string' || !row.label) throw new Error(`${where} has no label.`);
    let tooltip = row.tooltip;
    if (row.grants !== undefined && row.applies !== undefined) {
      throw new Error(`${where} both grants and applies.`);
    }
    if (row.applies !== undefined) tooltip = appliesTooltip(row, globalRows, where);
    if (row.grants !== undefined) tooltip = grantsTooltip(row, panelRows, where);
    else if (row.applies === undefined
        && (row.tooltipBefore !== undefined || row.tooltipAfter !== undefined)) {
      throw new Error(`${where} states lines around a Grants or Applies line but grants and `
        + 'applies nothing.');
    }
    // `tooltip: null` states that the control deliberately carries no tooltip.
    if (tooltip === null) tooltip = '';
    else if (typeof tooltip !== 'string' || !tooltip) throw new Error(`${where} has no tooltip.`);
    const type = place !== 'panel' ? {}
      : { type: CONTROL_KIND_TYPES[row.kind] || panelDefs.get(row.key).type };
    places[place].set(row.key, Object.freeze({ ...row, tooltip, ...type }));
  }
  const table = Object.freeze(places);
  controlTableMemo.set(version, table);
  return table;
}
