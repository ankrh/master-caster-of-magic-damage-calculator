// --- Control tables ---
//
// One table per version that has one: every control the version offers, one row each, with its
// key, its description (the control's tooltip) and its kind, which says what the translation makes
// of a marked control. A version without a table is unported: its controls are gated by their
// defs' subgroups (`abilityVersionGated`, `globalEnchantmentAllowedForVersion`,
// `ability_gating.js`) and describe themselves as unported.
//
// For a version with a table:
//   - membership is the gating. A card ability or enchantment row is offered exactly when the
//     table has a panel row for its `uiKey`, a globals-frame control when it has a global row;
//   - the rows' order is the request order (`DOS_REQUEST_ORDER`, `dos_translate.js`);
//   - the support table's control sections are views of the rows (`dosControlSections`,
//     `dos_translate.js`).
// A control's label and control type are its def's (`abilities.js`, `enchantments.js`) or the
// globals frame's (`index.html`).
//
// Row kinds and their fields:
//   innate         `bit`: the `unit_types` row field and bit the control states;
//   caster         `bits`, `custom`: the row's Caster bits;
//   mutation       `bits`: the `_UNITS[].mutations` bits;
//   specialFlag    `bit`, `positiveOnly`: a DOS special block flag;
//   wizardGlobal   `index`: the owning wizard's `Globals[]` entry;
//   retort         `byte`: the owning wizard's `players[]` byte;
//   receivedBonus  `field`: the side maximum the value joins;
//   request        `group`, `request`: a marked spell's cast, and its place in the request list;
//   globalRequest  `group`, `request`: the same for a globals-frame combat enchantment;
//   global         a globals-frame setting the translation reads by its field.
// A request row may state `grants` instead of `tooltip`: it then describes itself as granting
// that ability, by the ability's own row.
//
// The MoM 1.31 descriptions follow the ported routines: `Combat_Effective_Resistance`,
// `Battle_Unit_Defense_Special` and `BU_ProcessAttack` (`dos_attack.js`), `Load_Battle_Unit`,
// `BU_Construct`, `BU_Apply_Specials`, `BU_Apply_Battlefield_Effects`, `BU_HitPoints` and
// `BU_Recompute_Hit_Points` (`dos_unitcalc.js`), and the spell target screens (`dos_overland.js`,
// `dos_combat.js`). X is the shared Special value, after the native Poison load-time copy and
// clear.

const MOM131_CONTROLS = Object.freeze([
  // Innate abilities: each the `unit_types` row bit it states (`unitcalc.c`:68-94,
  // `combat.c`:93-133). A custom card's row carries the marked ones; a roster card's controls must
  // agree with its row.
  { key: 'fireImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_FIRE],
    tooltip: "Sets effective defense to 50 against Fire Breath, Immolation\nand Wall of Fire. Defense dice still roll, so damage can survive.\nAn unopposed Illusion attack bypasses this defense." },
  { key: 'stoningImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_STONING],
    tooltip: "Blocks Stoning Gaze and Stoning Touch figure kills." },
  { key: 'missileImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_MISSILES],
    tooltip: "Sets effective defense to 50 against missile ranged attacks.\nDefense dice still roll, so damage can survive. Boulders are\nunchanged; unopposed Illusion bypasses this defense.\nMoM 1.31 bug: against nonmagical missiles, Weapon Immunity\nreplaces this with its minimum-defense-10 rule." },
  { key: 'illusionImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_ILLUSION],
    tooltip: "Sees invisible units and ignores their To Hit penalty.\nNegates the opposing unit’s Illusion attack.\nRefuses Sorcery curses including Vertigo and Mind Storm.\nMoM 1.31 bug: the defender’s own immunity disables its Blur;\nthe attacker’s immunity does not.\nWall of Darkness still requires True Sight." },
  { key: 'coldImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_COLD],
    tooltip: "Grants Cold Immunity.\nNot modeled: cold spell attacks, freezing prevention." },
  { key: 'magicImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_MAGIC],
    tooltip: "Sets effective defense to 50 against non-melee attacks with\na magic realm, including magical ranged, breath and gaze.\nDefense dice still roll; unopposed Illusion bypasses this defense.\nBlocks Immolation and Wall of Fire before their damage rolls.\nBlocks Stoning/Death gaze kills, Stoning/Death Touch, Life Steal,\nDispel Evil and Destruction.\nAdds +30 Resistance to magic-realm rolls; Cause Fear still rolls.\nRefuses unit curses including Weakness, Black Sleep, Shatter,\nVertigo, Warp Creature and Mind Storm.\nPoison Touch uses realm-less resistance and can still damage it." },
  { key: 'deathImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_DEATH],
    tooltip: "Blocks Death Gaze and Death Touch kills and Life Steal.\nSkips Cause Fear rolls.\nDeath-realm curse requests are refused by the target screen." },
  { key: 'poisonImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_POISON],
    tooltip: "Blocks Poison Touch damage." },
  { key: 'weaponImmunity', kind: 'innate', bit: ['Attribs_1', USA_IMMUNITY_WEAPON],
    tooltip: "Against nonmagical weapons, raises effective defense to at\nleast 10 after Armor Piercing. City-wall defense is added later.\nMoM 1.31 bug: Thrown bypasses it. Generic units and Fantastic\ncreatures carry magical weapons and also bypass it." },
  { key: 'lucky', kind: 'innate', bit: ['Attribs_1', USA_LUCKY],
    tooltip: "+10% To Hit, +10% To Block, +1 Resistance.\nThe increased To Block also reduces the opponent’s melee\nTo Hit by 10%, including counterattacks." },
  { key: 'fear', kind: 'innate', bit: ['Attribs_2', USA2_CAUSE_FEAR],
    tooltip: "Opponents with Death Immunity are unaffected.\nEach opposing figure resists with no save modifier or is\nremoved from the melee exchange. Uses Death-realm resistance.\nMagic Immunity and Righteousness each add +30 Resistance.\nMoM 1.31 bug: only the attacker’s Cause Fear fires.\nEvery failed defender roll also fears one attacker figure,\nbypassing the attacker’s immunity." },
  { key: 'immolation', kind: 'innate', bit: ['Attribs_2', USA2_IMMOLATION],
    tooltip: "Opponents with Magic Immunity or Righteousness are unaffected.\nFire Immunity sets effective defense to 50; dice still roll.\nStrength-4 fire area attack against all opposing figures.\nMoM 1.31 bug: runs alongside ranged attacks too, and includes\nfigures killed earlier in the same attack call.\nA call with zero attack strength discards its damage.\nNot modeled: web burning, freeze prevention." },
  { key: 'largeShield', kind: 'innate', bit: ['Abilities', UA_LARGE_SHIELD],
    tooltip: "+2 effective defense against non-melee attacks, including\nranged, thrown, breath, rolled gaze, Immolation and Wall of Fire.\nDoes not modify figure-killing resistance rolls." },
  { key: 'invisibility', kind: 'innate', bit: ['Abilities', UA_INVISIBILITY],
    tooltip: "Opponents with Illusion Immunity or True Sight are unaffected.\nThey can target this unit with ranged attacks. Other ranged\nattackers are refused and suffer −10% To Hit on all attacks." },
  { key: 'createUndead', kind: 'innate', bit: ['Abilities', UA_CREATE_UNDEAD],
    tooltip: "Opponents with Magic Immunity are unaffected.\nConventional attack and Poison damage become Undeath damage.\nStoning, Death Touch, Life Steal and spell damage keep their kind.\nNot modeled: post-combat raising." },
  { key: 'longRange', kind: 'innate', bit: ['Abilities', UA_LONG_RANGE],
    tooltip: "Caps missile and boulder distance penalties at −10% To Hit." },
  { key: 'nonCorporeal', kind: 'innate', bit: ['Abilities', UA_NONCORPOREAL],
    tooltip: "Allows water combat and melee across an intact city wall.\nThe city-wall defense bonus remains.\nNot modeled: movement, post-combat undead conversion." },
  { key: 'negateFirstStrike', kind: 'innate', bit: ['Abilities', UA_NEGATE_FIRST_STRIKE],
    tooltip: "Prevents the opposing attacker’s First Strike." },
  { key: 'armorPiercing', kind: 'innate', bit: ['attack_attributes', ATT_ARMOR_PIERCING],
    tooltip: "Halves effective defense, truncating toward zero.\nWeapon Immunity then raises defense to at least 10.\nThe city-wall defense bonus is added afterward." },
  { key: 'firstStrike', kind: 'innate', bit: ['attack_attributes', ATT_FIRST_STRIKE],
    tooltip: "Opponents with Negate First Strike are unaffected.\nThe attacking unit makes its melee and touch attack before\nthe defender retaliates. Does not apply when counterattacking." },
  { key: 'illusion', kind: 'innate', bit: ['attack_attributes', ATT_ILLUSIONARY],
    tooltip: "Opponents with Illusion Immunity or True Sight are unaffected.\nEffective defense becomes 0 before other defense bonuses.\nThe city-wall bonus remains. Invulnerability still reduces damage." },
  { key: 'dispelEvil', kind: 'innate', bit: ['attack_attributes', ATT_DISPEL_EVIL],
    tooltip: "Chaos and Death targets only.\nOpponents with Magic Immunity are unaffected.\nEach attacking figure rolls against the target’s resistance −4;\nfailure deals one figure’s full HP as Irrecoverable damage.\nUndead mutation adds another −5, making the modifier −9.\nUses Life-realm resistance.\nFires on each positive-strength attack call, including gaze." },
  // Destruction uses a literal zero modifier, independent of the shared value.
  { key: 'destruction', kind: 'innate', bit: ['attack_attributes', ATT_DESTRUCTION],
    tooltip: "Opponents with Magic Immunity are unaffected.\nEach attacking figure makes a Chaos-realm resistance roll\nwith modifier 0; failure deals one figure’s full HP\nas Irrecoverable damage. The Special value is unused.\nFires on each positive-strength attack call, including gaze." },

  // The Caster control: a roster card marking it names a row carrying either bit
  // (`unitcalc.c`, `USA_CASTER_20` / `USA_CASTER_40`), and a custom card's row carries `custom`
  // (`dos_translate.js`, translation conventions).
  { key: 'caster', kind: 'caster', bits: USA_CASTER_20 | USA_CASTER_40, custom: USA_CASTER_20,
    tooltip: "Uses mana for magical ranged attacks.\nThe click’s mana test and Haste repeat test still run.\nNot modeled: spellcasting, mana spent across clicks." },
  // A persistent mutation stated on `_UNITS[].mutations` (UC:126, read in Specials at UC:763).
  { key: 'undead', kind: 'mutation', bits: UM_UNDEAD,
    tooltip: "The unit becomes a Fantastic Death creature.\nGrants Death Immunity. Dispel Evil’s modifier becomes −9.\nMoM 1.31 bug: no Cold, Poison or Illusion Immunity is granted.\nNot modeled: natural healing and regeneration prevention." },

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
  { key: 'stoningTouch', kind: 'specialFlag', bit: ['attack_attributes', ATT_STONING_TOUCH],
    tooltip: "Opponents with Stoning Immunity or Magic Immunity are unaffected.\nEach attacking figure rolls against the target’s resistance −X;\nfailure deals one target figure’s full HP.\nUses Nature-realm resistance.\nFires on each attack call, including ranged and gaze,\nwhen that call has positive attack strength." },
  { key: 'deathTouch', kind: 'specialFlag', bit: ['attack_attributes', ATT_DEATH_TOUCH],
    tooltip: "Opponents with Death Immunity or Magic Immunity are unaffected.\nEach attacking figure rolls against the target’s resistance −X;\nfailure deals one target figure’s full HP.\nUses Death-realm resistance; Righteousness adds +30.\nFires on each attack call, including ranged and gaze,\nwhen that call has positive attack strength." },
  { key: 'lifeSteal', kind: 'specialFlag', bit: ['attack_attributes', ATT_LIFE_STEAL],
    tooltip: "Opponents with Death Immunity or Magic Immunity are unaffected.\nEach attacking figure rolls d10 against Death resistance −X.\nA positive margin deals Undeath damage and heals the source\nbefore later attack calls. Righteousness adds +30 Resistance.\nFires on each positive-strength attack call, including gaze.\nHealing restores Regular damage, then Undeath damage;\nIrrecoverable damage remains. Figures may return and excess\nhealing may become Extra Hits. Calculated HP and Extra Hits\nretain integer values without byte wrapping (deliberate deviation)." },
  { key: 'poison', kind: 'specialFlag', bit: ['attack_attributes', ATT_POISON], positiveOnly: true,
    tooltip: "Opponents with Poison Immunity are unaffected.\nX rolls per attacking figure: resist or take 1 damage.\nUses realm-less resistance with no save modifier.\nFires on each positive-strength attack call, including gaze.\nMoM 1.31 bug: combat loading copies Special value into Poison,\nthen clears Special value unless the attack is Multiple Gaze.\nOther special-value abilities read that cleared value." },
  { key: 'holyBonus', kind: 'specialFlag', bit: ['Attribs_2', BU_ATTRIBS2_HOLY_BONUS], positiveOnly: true,
    tooltip: "Supplies X to this side’s strongest Holy Bonus.\nAdds the side maximum to positive melee, defense and resistance.\nDoes not raise ranged, thrown, breath or gaze strength.\nPoison can clear its shared Special value when combat loads." },
  { key: 'resistanceToAll', kind: 'specialFlag', bit: ['Attribs_2', BU_ATTRIBS2_RESIST_ALL], positiveOnly: true,
    tooltip: "Supplies X to this side’s strongest resistance contribution.\nTakes the maximum with Prayermaster; Holy Bonus is added once.\nPoison can clear its shared Special value when combat loads." },

  // Conditions of the side's owning wizard, stated on `players[owner].Globals[]` (UC:297-303):
  // Holy Arms (UC:2607), Charm of Life (UC:1622), Crusade (`Calc_Unit_Level`, 131:0x977DC;
  // `BU_Recompute_Hit_Points`, 131:0x8E8C3). Eternal Night, whose one stat read sets the Darkness
  // slots (CB:3692-3712, 131:0x9A8E1), is not offered: the Darkness global states that end state
  // however it was reached, so `Globals[OE_ETERNAL_NIGHT]` is stated 0.
  { key: 'holyArms', kind: 'wizardGlobal', index: OE_HOLY_ARMS,
    tooltip: "The owning wizard has Holy Arms.\nFantastic and Undead units are excluded from this grant.\nEligible units receive Holy Weapon; its direct cast is separate." },
  { key: 'charmOfLife', kind: 'wizardGlobal', index: OE_CHARM_OF_LIFE,
    tooltip: "The owning wizard has Charm of Life.\nAdds one quarter of HP per figure, rounded down, with a minimum\nbonus of 1 HP per figure." },
  { key: 'crusade', kind: 'wizardGlobal', index: OE_CRUSADE,
    tooltip: "The owning wizard has Crusade.\nFantastic units are excluded.\n+1 level above experience, except on an Undead unit.\nMoM 1.31 bug: HP counts Crusade a second time, giving HP\nof one level higher; Undead units also receive that HP effect." },
  // The owning wizard's retort, the `players[owner]` byte it states (`dos_translate.js`,
  // translation conventions).
  { key: 'warlordRetort', kind: 'retort', byte: 'warlord',
    tooltip: "The owning wizard has the Warlord retort.\nFantastic units are excluded.\n+1 level above the unit’s experience." },
  // The strongest off-card contributions of the card's original side (CLAUDE.md, *Rulings*), each
  // the side maximum it joins (`dosApplyReceivedBattlefieldBonuses`, `dos_translate.js`).
  { key: 'enchantment_holyBonus', kind: 'receivedBonus', field: 'holy_bonus',
    tooltip: "States the strongest off-card Holy Bonus for the original side.\nTakes the maximum with participating units’ Holy Bonus.\nAdds that maximum to positive melee, defense and resistance.\nThe unit receives its current controller’s side bonus." },
  { key: 'enchantment_resistanceToAll', kind: 'receivedBonus', field: 'resistance_to_all',
    tooltip: "States the strongest off-card resistance contribution for\nthis unit’s original side, before Holy Bonus.\nTakes the maximum with participating Resistance to All and\nPrayermaster; Holy Bonus is added once.\nThe unit receives its current controller’s side bonus." },

  // The request list: the marked effects a click attempts, in the groups and the order it attempts
  // them — immunities, then buffs, then debuffs. The calculator has no cast history, so the order
  // within each group is an assumed cast order, declared here once and treated as a ruling rather
  // than a derivation (CLAUDE.md, *Architecture*). The overland requests run before the combat
  // loads and the combat requests after it, each in this order. A unit's preparation runs its own
  // card's requests and the marked globals'; where both cards mark one effect, the published
  // outcomes list card a's first (`dosPreparedRequestOutcomes`).
  // A request states the SPELLDAT record cast (dos_records.js) and whether the spell addresses its
  // caster's own side (a beneficial spell) or the enemy's (a curse; CLAUDE.md, *Rulings*: the target
  // screen). Whether a request is an overland or a combat cast is its record's
  // (`dosRequestIsOverland`, `dos_run.js`). A Warp Creature or Chaos Channels outcome also states
  // the `Random(3)` face its writer draws, assumed drawn (CLAUDE.md, *Rulings*: a spell whose effect
  // is drawn at random; `Warp_Creature_Writer`, `Apply_Chaos_Channels`). A global request is a
  // combat enchantment the globals frame states for the whole battlefield, cast by player 0, the
  // wizard of card a's side (CLAUDE.md, *Rulings*), through the store
  // (`F402_Resolve_Combat_Enchantment`). A row granting an ability describes itself by that
  // ability's description.
  { key: 'enchantment_magicImmunity', kind: 'request', group: 'immunities',
    request: { spell: SPELL_MAGIC_IMMUNITY, beneficial: true }, grants: 'magicImmunity' },
  { key: 'guardianWind', kind: 'request', group: 'immunities',
    request: { spell: SPELL_GUARDIAN_WIND, beneficial: true }, grants: 'missileImmunity' },
  // Unit enchantments, each on its caster's own unit.
  { key: 'flameBlade', kind: 'request', group: 'buffs',
    request: { spell: SPELL_FLAME_BLADE, beneficial: true },
    tooltip: "+2 to positive melee; +2 missile and thrown strength.\nUpgrades normal weapons to magic, bypassing Weapon Immunity.\nMetal Fires does not stack with it." },
  { key: 'eldritchWeapon', kind: 'request', group: 'buffs',
    request: { spell: SPELL_ELDRITCH_WEAPON, beneficial: true },
    tooltip: "Reduces target To Block by 10% against melee, missile and\nthrown attacks. Upgrades normal weapons to magic,\nbypassing Weapon Immunity." },
  { key: 'enchantment_immolation', kind: 'request', group: 'buffs',
    request: { spell: SPELL_IMMOLATION, beneficial: true }, grants: 'immolation' },
  { key: 'holyWeapon', kind: 'request', group: 'buffs',
    request: { spell: SPELL_HOLY_WEAPON, beneficial: true },
    tooltip: "+10% melee To Hit, even when melee strength is zero.\n+10% To Hit on missile, boulder and thrown attacks.\nUpgrades normal weapons to magic, bypassing Weapon Immunity.\nNo To Hit bonus for magical ranged, breath or gaze." },
  { key: 'trueSight', kind: 'request', group: 'buffs',
    request: { spell: SPELL_TRUE_SIGHT, beneficial: true },
    tooltip: "Grants Illusion Immunity and sees through Wall of Darkness.\nInvisible units can be targeted with ranged attacks; their\nTo Hit penalty and Illusion attacks are ignored." },
  { key: 'resistMagic', kind: 'request', group: 'buffs',
    request: { spell: SPELL_RESIST_MAGIC, beneficial: true },
    tooltip: "+5 resistance on magic-realm rolls, including Cause Fear,\nDeath and Stoning gazes/touches, Life Steal, Dispel Evil\nand Destruction. Does not affect realm-less Poison Touch." },
  { key: 'resistElements', kind: 'request', group: 'buffs',
    request: { spell: SPELL_RESIST_ELEMENTS, beneficial: true },
    tooltip: "+3 effective defense against Chaos/Nature non-melee attacks,\nincluding breath, magical ranged, Immolation and Wall of Fire.\n+3 resistance on Chaos/Nature rolls, including Stoning and\nDestruction. Elemental Armor supersedes both bonuses." },
  { key: 'elementalArmor', kind: 'request', group: 'buffs',
    request: { spell: SPELL_ELEMENTAL_ARMOR, beneficial: true },
    tooltip: "+10 effective defense against Chaos/Nature non-melee attacks,\nincluding breath, magical ranged, Immolation and Wall of Fire.\n+10 resistance on Chaos/Nature rolls, including Stoning and\nDestruction. Supersedes Resist Elements." },
  { key: 'haste', kind: 'request', group: 'buffs',
    request: { spell: SPELL_HASTE_131, beneficial: true },
    tooltip: "Repeats eligible melee, counterattack, thrown, breath and ranged\nattack calls. Gaze is not repeated.\nA ranged repeat needs at least 7 mana when Caster is present;\notherwise it needs at least 2 ammunition. A custom ranged unit\nwithout Caster starts with 4 ammunition.\nNot modeled: movement, mana and ammunition spent across clicks." },
  { key: 'bless', kind: 'request', group: 'buffs',
    request: { spell: SPELL_BLESS, beneficial: true },
    tooltip: "+3 effective defense against Chaos/Death attacks, including\ncreature melee, Chaos magical ranged, breath and gaze.\nAlso applies to Immolation and Wall of Fire.\n+3 resistance on Chaos/Death rolls, including Cause Fear,\nDeath Gaze, Death Touch, Life Steal and Destruction." },
  { key: 'holyArmor', kind: 'request', group: 'buffs',
    request: { spell: SPELL_HOLY_ARMOR, beneficial: true },
    tooltip: "+2 defense." },
  { key: 'invulnerability', kind: 'request', group: 'buffs',
    request: { spell: SPELL_INVULNERABILITY, beneficial: true },
    tooltip: "Grants Weapon Immunity.\nSubtracts 2 damage after each defense roll.\nAutomatic damage bypasses that reduction." },
  { key: 'ironSkin', kind: 'request', group: 'buffs',
    request: { spell: SPELL_IRON_SKIN, beneficial: true },
    tooltip: "+5 defense. Supersedes Stone Skin." },
  { key: 'lionheart', kind: 'request', group: 'buffs',
    request: { spell: SPELL_LIONHEART, beneficial: true },
    tooltip: "+3 to positive melee; +3 missile, boulder and thrown strength.\n+3 Resistance and +3 HP per figure." },
  { key: 'heroism', kind: 'request', group: 'buffs',
    request: { spell: SPELL_HEROISM, beneficial: true },
    tooltip: "Non-Fantastic, non-Undead units only.\nOrdinary units below Elite fight as Elite; heroes below Commander\nfight as Commander. Warlord retort and Crusade add their levels.\nAt Elite or Commander and above, the cast removes itself\nand the level remains." },
  { key: 'enchantment_invisibility', kind: 'request', group: 'buffs',
    request: { spell: SPELL_INVISIBILITY, beneficial: true }, grants: 'invisibility' },
  { key: 'wraithForm', kind: 'request', group: 'buffs',
    request: { spell: SPELL_WRAITH_FORM, beneficial: true },
    tooltip: "Grants Weapon Immunity and Non-Corporeal.\nAllows water combat and melee across an intact city wall.\nDoes not remove the city-wall defense bonus." },
  { key: 'enchantment_fear', kind: 'request', group: 'buffs',
    request: { spell: SPELL_CLOAK_OF_FEAR, beneficial: true }, grants: 'fear' },
  { key: 'stoneSkin', kind: 'request', group: 'buffs',
    request: { spell: SPELL_STONE_SKIN, beneficial: true },
    tooltip: "+1 defense. Iron Skin supersedes it." },
  { key: 'giantStrength', kind: 'request', group: 'buffs',
    request: { spell: SPELL_GIANT_STRENGTH, beneficial: true },
    tooltip: "+1 positive melee and +1 thrown strength." },
  { key: 'righteousness', kind: 'request', group: 'buffs',
    request: { spell: SPELL_RIGHTEOUSNESS, beneficial: true },
    tooltip: "Sets effective defense to 50 against Chaos/Death non-melee\nattacks, including Chaos magical ranged, breath and Death gaze.\nDefense dice still roll; unopposed Illusion bypasses this defense.\nBlocks Immolation and Wall of Fire before their damage rolls.\n+30 resistance on Chaos/Death rolls, including Cause Fear,\nLife Steal, Death Gaze, Death Touch and Destruction.\nThe rolls still run; sufficiently strong save penalties can win." },
  // Chaos Channels' options: `Random(3) - 1` is 0 Wings, 1 Fire Breath, 2 Armor (UC:133-136).
  { key: 'ccDefense', kind: 'request', group: 'buffs',
    request: { spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 3 },
    tooltip: "Fantastic, Undead and already-mutated units cannot receive it.\nThe unit becomes a Fantastic Chaos creature and gains +3 defense.\nMoM 1.31 bug: defense is applied twice in combat, for +6." },
  { key: 'ccFireBreath', kind: 'request', group: 'buffs',
    request: { spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 2 },
    tooltip: "Fantastic, Undead and already-mutated units cannot receive it.\nA base None/Thrown slot at most 3 becomes Fire Breath 2.\nThe unit becomes a Fantastic Chaos creature.\nMoM 1.31 bug: the slot is assigned again late in combat,\ndiscarding node, Black Prayer and Mind Storm changes to it." },
  { key: 'ccFlight', kind: 'request', group: 'buffs',
    request: { spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 1 },
    tooltip: "Fantastic, Undead and already-mutated units cannot receive it.\nA unit whose base type flies cannot draw this outcome.\nThe unit becomes a Fantastic Chaos creature and gains Flying.\nFlying allows water combat and crossing city walls, avoids\nWall of Fire, and changes melee targeting.\nNot modeled: movement." },
  { key: 'blackChannels', kind: 'request', group: 'buffs',
    request: { spell: SPELL_BLACK_CHANNELS, beneficial: true },
    tooltip: "+2 to positive melee, +1 shared ranged/thrown/breath/gaze,\n+1 defense, +1 Resistance and +1 HP per figure.\nThe unit becomes a Fantastic Death creature.\nGrants Cold, Illusion, Poison and Death Immunity.\nMarks Undead; Dispel Evil’s modifier becomes −9." },
  { key: 'berserk', kind: 'request', group: 'buffs',
    request: { spell: SPELL_BERSERK, beneficial: true },
    tooltip: "Doubles positive melee after unit enchantments but before\nbattlefield bonuses. Sets defense to −20 before battlefield\nbonuses and curses; negative final defense is displayed as zero." },
  // Combat enchantments: a side spell on the card is its side's (the descriptions of Prayer, High
  // Prayer, Metal Fires and Blur), and Black Prayer's penalty is the enemy's cast.
  { key: 'prayer', kind: 'request', group: 'buffs',
    request: { spell: SPELL_PRAYER, beneficial: true },
    tooltip: "+10% To Hit, +10% To Block, +1 Resistance.\nThe extra To Block also reduces enemy melee To Hit by 10%.\nHigh Prayer supersedes it." },
  { key: 'highPrayer', kind: 'request', group: 'buffs',
    request: { spell: SPELL_HIGH_PRAYER, beneficial: true },
    tooltip: "+2 to positive melee, +2 defense, +3 Resistance,\n+10% To Hit and +10% To Block. Supersedes Prayer.\nThe extra To Block also reduces enemy melee To Hit by 10%." },
  { key: 'metalFires', kind: 'request', group: 'buffs',
    request: { spell: SPELL_METAL_FIRES, beneficial: true },
    tooltip: "Non-Fantastic units only.\n+1 positive melee, +1 missile and thrown strength.\nUpgrades normal weapons to magic, bypassing Weapon Immunity.\nDoes not stack with Flame Blade." },
  { key: 'blur', kind: 'request', group: 'buffs',
    request: { spell: SPELL_BLUR, beneficial: true },
    tooltip: "States Blur for the side this unit fights on.\nEach conventional hit has a 10% chance to be negated\nbefore defense rolls. Automatic and spell damage bypass it.\nMoM 1.31 bug: a negation skips the next roll, so at most\nceil(hits / 2) hits are negated.\nMoM 1.31 bug: this unit’s own Illusion Immunity disables Blur;\nthe opponent’s Illusion Immunity is ignored." },
  { key: 'trueLight', kind: 'globalRequest', group: 'buffs',
    request: { spell: SPELL_TRUE_LIGHT, caster: 0 },
    tooltip: "Life units: +1 positive melee and shared ranged/thrown/breath/gaze,\n+1 defense and +1 Resistance. Death units lose 1 from those stats.\nStates True Light for the whole battle, from any source.\nTrue Light and Darkness may both hold." },
  { key: 'darkness', kind: 'globalRequest', group: 'buffs',
    request: { spell: SPELL_DARKNESS, caster: 0 },
    tooltip: "Death units: +1 positive melee and shared ranged/thrown/breath/gaze,\n+1 defense and +1 Resistance. Life units lose 1 from those stats.\nStates Darkness for the whole battle, from any source.\nTrue Light and Darkness may both hold." },
  // The user's condition on the no-roll-can-land curse Ruling (2026-09-29): "approve B, but we
  // need to make sure that all resistance-reducing curses land first". The debuffs that lower a
  // unit's resistance come first: Black Prayer (-2, 131:0x90800) and Mind Storm (-5, 0x9096E), which
  // roll no resistance check, then Warp Creature's Resistance outcome (0, 0x90AC9), which rolls one;
  // then the curses whose admission rolls against resistance. True Light and Darkness, which lower a
  // Death or a Life unit's resistance (0x905F5, 0x904AB), are buffs and come before every debuff.
  // Webbed, which rolls no resistance check, comes first: the other debuffs are taken to be cast
  // after its web was destroyed, so their stores, such as Black Sleep's movement (131:0x8237F),
  // follow its stated state.
  // Webbed states Web cast and its web destroyed since (`dosStateDestroyedWeb`).
  { key: 'webbed', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_WEB, beneficial: false, destroyedWeb: true },
    tooltip: "The enemy wizard’s Web landed, and its web has since been\ndestroyed, so only the remnants remain.\nNon-Corporeal units are unaffected; Magic Immunity does not protect.\nThe unit cannot fly for the rest of the battle: it attacks and is\nattacked as a ground unit, including across city walls." },
  { key: 'blackPrayer', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_BLACK_PRAYER, beneficial: false },
    tooltip: "The opposing wizard’s Black Prayer affects this side.\n−1 melee and shared ranged/thrown/breath/gaze strength,\n−1 defense and −2 Resistance." },
  { key: 'mindStorm', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_MIND_STORM, beneficial: false },
    tooltip: "Units with Illusion or Magic Immunity are unaffected.\n−5 melee and shared ranged/thrown/breath/gaze strength,\ndefense and Resistance." },
  { key: 'warpResist', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_WARP_CREATURE, beneficial: false, draw: 3 },
    tooltip: "Units with Magic Immunity are unaffected.\nSets displayed Resistance to 0 after battlefield bonuses.\nConditional roll bonuses, including Resist Magic, still apply." },
  { key: 'weakness', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_WEAKNESS, beneficial: false },
    tooltip: "Units with Magic Immunity or Death Immunity are unaffected.\n−2 melee and −2 missile strength.\nMoM 1.31 bug: Thrown is unaffected.\nBoulder, magical ranged, breath and gaze are unchanged." },
  { key: 'blackSleep', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_BLACK_SLEEP, beneficial: false },
    tooltip: "Units with Magic Immunity or Death Immunity are unaffected.\nThe sleeping unit cannot attack or counterattack.\nIncoming conventional attacks deal full strength automatically,\nskipping hit and defense rolls. Riders still use their own rules.\nA state leaving a side without an active participant is refused." },
  { key: 'shatter', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_SHATTER, beneficial: false },
    tooltip: "Units with Magic Immunity are unaffected.\nTargets whose current race is not a magical realm race.\nReduces melee and shared ranged/thrown/breath/gaze strengths\nabove 1 to 1. Creates no attack." },
  { key: 'vertigo', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_VERTIGO, beneficial: false },
    tooltip: "Units with Illusion or Magic Immunity are unaffected.\n−20% common To Hit, affecting melee and the shared ranged slot.\n−1 defense." },
  { key: 'warpAttack', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_WARP_CREATURE, beneficial: false, draw: 1 },
    tooltip: "Units with Magic Immunity are unaffected.\nSubtracts trunc((melee + 1) / 2) from melee strength,\nafter battlefield bonuses. Positive strengths round down\nto half. Other attack strengths are unchanged." },
  { key: 'warpDefense', kind: 'request', group: 'debuffs',
    request: { spell: SPELL_WARP_CREATURE, beneficial: false, draw: 2 },
    tooltip: "Units with Magic Immunity are unaffected.\nSubtracts trunc((defense + 1) / 2) from defense,\nafter battlefield bonuses. Positive defense rounds down\nto half. Negative final defense is displayed as zero." },
  { key: 'warpReality', kind: 'globalRequest', group: 'debuffs',
    request: { spell: SPELL_WARP_REALITY, caster: 0 },
    tooltip: "Non-Chaos units: −20% common To Hit, affecting melee and the\nshared ranged/thrown/breath/gaze attack. Chaos units are exempt." },

  // The globals frame's other controls: battlefield settings the translation reads by their field
  // (`dosTranslateUnitState`, `dos_translate.js`).
  { key: 'wallOfFire', kind: 'global',
    tooltip: "The city has Wall of Fire; ignored in water combat.\nA ground attacker crossing the fire line receives a strength-5\nfire area attack at 30% To Hit before melee. Flying, Teleporting\nand Merging units avoid it. Magic Immunity and Righteousness\nprevent its damage; Fire Immunity supplies 50 defense dice." },
  { key: 'wallOfDarkness', kind: 'global',
    tooltip: "The city has Wall of Darkness; ignored in water combat.\nRanged attacks from outside against units inside are refused,\nunless the attacker has True Sight. Illusion Immunity alone\ndoes not see through it." },
  { key: 'heavenlyLight', kind: 'global',
    tooltip: "The city has Heavenly Light; ignored in water combat.\nProvides True Light for the whole battle. Stops Eternal Night\nfrom supplying Darkness; the Darkness control states whether\nDarkness holds anyway." },
  { key: 'cloudOfShadow', kind: 'global',
    tooltip: "The city has Cloud of Shadow; ignored in water combat.\nProvides Darkness for the whole battle." },
  // MoM 1.31 reads player 0's Chaos Surge alone (131:0x8F11C), so the control states whether
  // player 0 holds it.
  { key: 'chaosSurgeHeld', kind: 'global',
    tooltip: "Card A’s wizard, player 0, holds Chaos Surge.\nMoM 1.31 bug: that wizard’s flag affects Chaos units on both sides.\n+2 positive melee and shared ranged/thrown/breath/gaze strength.\nNo Resistance bonus. Chaos Channels assigns Fire Breath 2\nafterward, replacing that slot’s bonus." },
  { key: 'nodeAura', kind: 'global',
    tooltip: "Units of the node’s realm: +2 melee, +2 positive shared\nranged/thrown/breath/gaze, +2 defense and +2 Resistance.\nFantastic status is not required." },
  { key: 'rangedCheck', kind: 'global',
    tooltip: "Requests a ranged click at the stated distance.\nThe engine decides whether it is ranged, melee or refused." },
  { key: 'rangedDist', kind: 'global',
    tooltip: "Distance between the units’ squares. Missile and boulder attacks\nlose 10% To Hit per full 3 tiles; magical ranged has no penalty.\nLong Range caps the penalty at 10%. Heroes still pay it.\nIf no valid pair of squares can realize the distance and\npositions, the click is refused with zero damage." },
  { key: 'cityWalls', kind: 'global',
    tooltip: "The city’s walls; ignored in water combat.\nA unit inside gets extra defense against an attacker outside:\n+3 on an intact wall square; +1 on a damaged wall or inner square.\nDamaged means every segment was damaged by Wall Crusher.\nMoM 1.31: when a Wall Crusher clicks an invisible unit hidden on an intact wall, the click can target the wall instead; neither unit takes damage." },
  { key: 'strategicDefender', kind: 'global',
    tooltip: "The side defending the combat square owns its city.\nThe other side is the strategic attacker.\nCard A always makes the click being calculated." },
﻿].map(row => Object.freeze(row)));

const CONTROL_TABLES = Object.freeze({ 'mom_1.31': MOM131_CONTROLS });

// Where each kind's controls are: the card's ability panels, the DOS special block, the globals
// frame.
const CONTROL_KIND_PLACES = Object.freeze({
  innate: 'panel', caster: 'panel', mutation: 'panel', wizardGlobal: 'panel', retort: 'panel',
  receivedBonus: 'panel', request: 'panel', specialFlag: 'specialFlags', global: 'globals',
  globalRequest: 'globals',
});

const REQUEST_GROUPS = Object.freeze(['immunities', 'buffs', 'debuffs']);

// The version's request rows, in the request list's order. Halts on a group out of that order. It
// reads the rows alone, so the translation can derive its request order when it loads.
function controlRequestRows(version) {
  const rows = CONTROL_TABLES[version];
  if (!rows) throw new Error(`controlRequestRows: ${version} has no control table.`);
  let group = 0;
  const requests = rows.filter(row => row.kind === 'request' || row.kind === 'globalRequest');
  for (const row of requests) {
    const index = REQUEST_GROUPS.indexOf(row.group);
    if (index < group) {
      throw new Error(`controlRequestRows: ${version} row '${row.key}' states group `
        + `${JSON.stringify(row.group)}, out of the order ${REQUEST_GROUPS.join(', ')}.`);
    }
    group = index;
  }
  return requests;
}

// The version's table by place, each a map from key to row with its tooltip resolved, or `null`
// for a version with no table. Built once per version, on first use; it halts on a row whose kind,
// key or description is not one its place has.
const controlTableMemo = new Map();
function controlTable(version) {
  if (!Object.hasOwn(CONTROL_TABLES, version)) return null;
  if (controlTableMemo.has(version)) return controlTableMemo.get(version);
  controlRequestRows(version);
  const places = { panel: new Map(), specialFlags: new Map(), globals: new Map() };
  const keys = {
    panel: new Set(abilityUiDefs().map(def => def.uiKey)),
    specialFlags: new Set(DOS_SPECIAL_CONSUMERS.map(([key]) => key)),
    globals: new Set(REQUIRED_GLOBAL_FIELDS.filter(field => field !== 'version')),
  };
  for (const row of CONTROL_TABLES[version]) {
    const place = CONTROL_KIND_PLACES[row.kind];
    const where = `controlTable: ${version} row '${row.key}'`;
    if (!place) throw new Error(`${where} has kind ${JSON.stringify(row.kind)}.`);
    if (!keys[place].has(row.key)) throw new Error(`${where} names no ${place} control.`);
    if (places[place].has(row.key)) throw new Error(`${where} is stated twice.`);
    let tooltip = row.tooltip;
    if (row.grants !== undefined) {
      const granted = places.panel.get(row.grants);
      if (tooltip !== undefined || !granted) {
        throw new Error(`${where} grants '${row.grants}', which needs no tooltip of its own and `
          + 'an earlier panel row.');
      }
      tooltip = 'Grants ' + abilityDefByKey(row.grants).label + '.\n' + granted.tooltip;
    }
    if (typeof tooltip !== 'string' || !tooltip) throw new Error(`${where} has no tooltip.`);
    places[place].set(row.key, Object.freeze({ ...row, tooltip }));
  }
  if (places.specialFlags.size && places.specialFlags.size !== keys.specialFlags.size) {
    throw new Error(`controlTable: ${version} states some DOS special block flags, not all of `
      + `${[...keys.specialFlags].join(', ')}.`);
  }
  // The page hides only the globals a version can withhold (`GLOBAL_ENCHANTMENT_CONTROL_IDS`).
  const unhideable = [...keys.globals].filter(key => !GLOBAL_ENCHANTMENT_CONTROL_IDS.includes(key)
    && !places.globals.has(key));
  if (unhideable.length) {
    throw new Error(`controlTable: ${version} withholds ${unhideable.join(', ')}, which the page `
      + 'cannot hide.');
  }
  const table = Object.freeze(places);
  controlTableMemo.set(version, table);
  return table;
}
