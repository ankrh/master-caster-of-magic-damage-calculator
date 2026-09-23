// --- Where an ability key comes from (F244.3a) ---
// The origin table identifies the source and phase of every ability key. Template
// inputs seed the record; other producers write it at their own sequence position.
// tools/unit_checks/ability_origins.js checks the table against those producers.
//
// **Origin is not step phase.** A cast enchantment's origin is `buffs` because the cast writes the
// flag onto the unit's record; the stat package the recalculation then builds from that flag is a
// region-`c` step and stays there. The origin answers which writer put the flag on the unit, which
// is the question the record seed asks.
//
// The tokens. The six the item names, with two of its classes split because the split is what
// `ORIGIN_PHASE` needs:
//   template   a roster/card fact — the unit ships with it (`UNITS.INI`, the DOS unit record)
//   training   a permanent write made when the city built or upgraded the unit
//              (`CreateUnit.CAS`, `OverlandEndTurn.CAS`, a DOS constructor)
//   buffs      a beneficial cast's permanent write
//   debuffs    a curse's permanent write
//   regionA/B/C/D  a recalculation-time grant, by the region that makes it: `a` and `c` in the
//              binary, `b` in `UnitCalcPre.CAS` and `d` in `UnitCalc.CAS`. The item names
//              region-`b`/`d`; `a` (the Golem's Resist Elements) and `c` (True Sight's Illusion
//              Immunity) are the same class at two more ranks, and a row that named them `b` would
//              hand F244.3b the wrong phase
//   nonRecord  the permanent record never carries it: a global or combat enchantment, a wizard
//              retort or research state, a city/terrain/army condition, or a query input
//   derived    a calculator-internal key standing for no engine flag at all
//
// Each origin/version pair has one row. Separate rows for the same origin may have disjoint
// version scopes, so a version's producer account never names another engine's writer.
//
// **What the check pins, and what it does not.** `tools/unit_checks/ability_origins.js` re-derives
// two classes of `versions` and halts on a disagreement: a `template` row must cover exactly the
// versions a control offers the key in (`abilityVersionGated`, `ability_gating.js`), and a row whose
// producers are *all* steps must equal the union of their `STEP_VERSION_SCOPES` entries. Every
// other row — `cast:`, `input:`, `grant:`, `postChain:`, and any row mixing a step
// with one of those — carries a scope the check can only test for membership in the engine list
// and for covering the versions a control offers. Those scopes are read off the sources by hand,
// and a wrong one is not mechanically visible. What *is* enforced for every row is the producer
// grammar below: each producer form admits only the origins it can possibly stand for.
//
// Producer strings:
//   `control`                 the card control itself states the fact
//   `control:<key>`           a second control naming the same calc key states it
//   `cast:<text>`             the cast's own write, named where no calculator step makes it
//   `input:<text>`            what the control asks the user for, for a `nonRecord` row
//   `grant:<text>`            an engine grant made at training or recalculation time,
//                             named where no calculator step makes it
//   `step:<id>`               a positioned step that writes the key
//   `postChain:<name>`        a write made after the chain has run
//   `none`                    nothing writes it — see the defect list in `JOURNAL.md`
//
// **`admits`: which input key admits the row's write (F253.2).** A row's write does not always
// follow from the caller stating the row's own key. `training:lavaSmelter:flameBlade` writes
// `fieryBlade`, but its gate reads `lavaSmelterFieryBlade` — the mineral pair's control — so a
// caller stating `fieryBlade` raw admits nothing at all and the seed erases it. Where the
// admitting input differs from the row's key, the row says so:
//
//   `admits: ['<key>', …]`   the input keys this row's gate reads to admit the write
//   `admits: []`             no input key admits it — the gate is the unit's own record or
//                            identity (the strayed Marionette branch is the case: the Wanderer
//                            hero record chooses the branch)
//   omitted                  the row's own key **may** admit the write. That is the common case —
//                            a `debuffs:<curse>:cast` step reads the curse the card marked — but
//                            an omission is the permissive reading rather than a claim, and it is
//                            safe in one direction only: it can hide an erasure, never invent a
//                            halt. F253.2 audited every row of every seeded key that has an
//                            in-version row and **no** `template` row, which is where the erasure
//                            lives. Rows of `template`-origin keys — `armorPiercing`,
//                            `largeShield`, `poison` and the rest — are unaudited, so annotating
//                            one later can only tighten the halt.
//
// The keys named are the **input** keys a card or probe states, not record fields, and where a
// gate reads a derived record (`deriveOutlanderReformRecord`'s `reform`, `deriveMarionettePackage`'s
// package) they are the controls that record is built from. `seedNonStatRecordFields` asks it, so a
// stated key whose every in-version row is admitted by something else halts instead of being
// erased in silence; `tools/unit_checks/ability_origins.js` checks the grammar.
//
// A `cast:` or `input:` producer is a **mention**, not an audited anchor: the write is named, and
// the anchor for it lives on the step that reads the flag (`PROVENANCE[…]` in `stats_sequence.js`
// and `combat_abilities.js`) or on the transform that makes it (`stats_identity.js`). That is the
// same rule the F244.1 census used for its training rows, and for the same reason — restating the
// anchor here would give it two homes.
//
// Two things this table deliberately does not do. It does not say whether a key is a record field
// today (`POSITIONED_GRANT_FIELDS`, `POSITIONED_GRANT_WRITES`, `POSITIONED_GRANT_VALUE_WRITES` and
// `MAGIC_IMMUNITY_GATED_CURSES` in `stats_identity.js` own that, and the check reconciles the two),
// and it does not rank producers within an origin — the chain does that.

const ABILITY_ORIGINS = Object.freeze([
  'template', 'training', 'immunities', 'buffs', 'debuffs',
  'regionA', 'regionB', 'regionC', 'regionD', 'nonRecord', 'derived',
]);

// The phase a positioned write of a key of this origin takes (F244.3b), and what its `when` may
// read there: a `training` write runs before `a:baseCopy`, so its gate cannot read `ctx.base` at
// all; a `buffs` or `debuffs` write reads the record as the earlier phases left it, which is what
// makes a curse refusable by an immunity the `immunities` phase wrote; a region write reads the
// calculated record at its own rank. `null` is a key that never reaches the record, so it takes no
// step and no seed field.
const ORIGIN_PHASE = Object.freeze({
  template: 'template', training: 'training', immunities: 'immunities',
  buffs: 'buffs', debuffs: 'debuffs',
  regionA: 'a', regionB: 'b', regionC: 'c', regionD: 'd',
  nonRecord: null, derived: null,
});

// `immunities` is an ordinary marked origin. It was scaffolding until F252.4: the rows here used
// to double as a **seed suppression** — `abilityOriginIsMarkedImmunity` told
// `seedNonStatRecordFields` to leave the key at `false` however template-capable it was, because
// the phase write read the *merged* calc key and would otherwise have restated a bit the seed had
// already hoisted. That token is retired. The two rows now mean exactly what a `buffs` or
// `debuffs` row means: the card **marks** the enchantment, and the marked half alone is what the
// step reads, at the phase the CLAUDE.md table names for a marked immunity (the user's ruling of
// 2026-09-02). The innate control seeds at `template` like every other ability control, and the
// two meet as the idempotent OR at the grant position F252.2 ruled on (shape 1: same field, set
// onto the template's bit).


// A `debuffs`-origin key the curse lists do not carry, with why. The rule is deliberately
// asymmetric, because the two lists are subsets selected by immunity behaviour rather than
// exhaustive lists of detrimental casts: **every immunity-gated curse-list key has a `debuffs`
// origin, and every `debuffs` key is either on one of those lists or named here with its reason.**
// Those lists gate on Magic or Illusion Immunity; a curse outside them is one the engine's own
// rule does not block that way, or one whose absence is an open question. `rust` is the open one: its `spells.ini` record ([88])
// carries no `NonMagic`, and the rule the list states ("by default, spells are blocked by Magic
// Immunity") therefore puts it in — see `JOURNAL.md`, 2026-09-02, F244.3a.
const DEBUFFS_OUTSIDE_CURSE_LISTS = Object.freeze({
  hierophany: 'spells.ini [239] carries NonMagic, so Magic Immunity does not block it',
  mislead: 'the spell roll gates the targeted unit; the Misfortune/Jinx debuff then spreads '
    + 'army-wide with no per-unit check',
  soulFlay: 'no immunity term in the block; membership never asserted',
  rust: 'open — the stated membership rule would include it; nothing decides it here',
});

const ABILITY_KEY_ORIGINS = Object.freeze({
  holyArms: [
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:the owner holds the Holy Arms global enchantment'] },
  ],
  altarOfTheMoon: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held an Altar of the Moon'] },
  ],
  altarOfTheSun: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held an Altar of the Sun'] },
  ],
  alumniOfAcademy: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held the Academy'] },
  ],
  amplifier: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
  ],
  angelicGuardians: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Angelic Guardians global enchantment'] },
  ],
  animated: [
    // C05.a.D / C05.a.M. The CoM family's row is the positioned cast step; MoM keeps a prose
    // producer because it holds no carrier for a step to write - bit 0x10 is Black Channels there
    // and C05.b.D is blocked on finding the real backing store.
    { origin: 'buffs', versions: SCOPE_COM_PLUS,
      producers: ['step:buffs:animated:cast'] },
    { origin: 'buffs', versions: SCOPE_MOM,
      producers: ['cast:Animate Dead, whose MoM backing store is not located (C05.b.D)'] },
  ],
  arcaneWard: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:transmuteEquipment'],
      // The branch, not the key: `UnitCalcPre.CAS!STRAYEDMARIONETTE!` is entered by a Wanderer
      // hero record whose owner is not a Channeler, so no input key states this write and
      // `channeler` only steers away from it (`deriveMarionettePackage`, `stats_identity.js`).
      admits: [] },
  ],
  armorPiercing: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:militaryWorkshop'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:armorPiercing'] },
    // C12.M: Rebuild's OLSpell arm, the native path's permanent non-hero write.
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:rebuild:script:armorPiercing'], admits: ['rebuild'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:blazeOfGlory'] },
  ],
  armorclad: [
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:armorclad'],
      // `reform.armorclad` — the research state under an Outlander owner, and the permanent
      // Mechanical the block requires (`deriveOutlanderReformRecord`, `stats_identity.js`).
      admits: ['outlanderWizard', 'armorcladReform', 'mechanical', 'rebuild'] },
  ],
  armorcladReform: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  artificer: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Artificer retort'] },
  ],
  astrologer: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Astrologer retort'] },
  ],
  badMoon: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the Bad Moon world state'] },
  ],
  ballisticsTraining: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  beatOfSwiftness: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the CGBeatOfSwiftness combat global'] },
  ],
  berserk: [
    { origin: 'buffs', versions: SCOPE_MOM,
      producers: ['cast:Berserk writes EncBerserk on the unit'] },
  ],
  baseFantastic: [
    // Identity metadata, not an ability. Its home is the identity record
    // (`identity.baseFantastic`); `combat_abilities.js` and `combat_effects.js` read it off the
    // ability map only as a fallback when the identity record is absent. It stands for no engine
    // ability flag, so no positioned write follows from it.
    { origin: 'derived', versions: SCOPE_ALL,
      producers: ['none'] },
  ],
  berserkWarlord: [
    // C14.a gave the cast a positioned carrier, `buffs:berserkWarlord:cast`; the producer keeps
    // the prose form for the reason the `insulation` row gives. So do `blazeOfGlory` and
    // `shadowStrike`.
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:the Medicineman Berserk cast writes EncBerserk on the unit'] },
  ],
  blackChannels: [
    // C04.D. The cast is a positioned pair of steps now, writing `UE_BLACK_CHANNELS` 0x10 on the
    // permanent enchantment word and `UM_UNDEAD` 0x20 on the permanent mutation byte, rather than
    // standing as an unpositioned card mark.
    { origin: 'buffs', versions: SCOPE_MOM,
      producers: ['step:buffs:blackChannels:cast', 'step:buffs:blackChannels:cast:undead'] },
  ],
  blackPrayer: [
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:the CGBlackPrayer combat global'] },
  ],
  blackSleep: [
    { origin: 'debuffs', versions: SCOPE_ALL,
      producers: ['step:debuffs:blackSleep:cast'] },
  ],
  blackpowder: [
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:militaryWorkshop'],
      // The building or the reform that stands in for it, over an eligible attack channel
      // (`stats.js`, the channel's `blackpowder` term).
      admits: ['militaryWorkshop', 'outlanderWizard', 'rocketry'] },
  ],
  blazeOfGlory: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncBlazeOfGlory on the unit'] },
  ],
  blazingEyes: [
    // `Units.RecalculateUnits.pas:1892` `Wizards[j].GlobalEnchantments[GEBlazingEyes]`, tested
    // for every wizard index, not the owner's alone. Warlord renames the global Chaos Embrace and
    // keeps the same slot.
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:a wizard holds the Blazing Eyes / Chaos Embrace global enchantment'] },
  ],
  blazingMarch: [
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the CGBlazingMarch combat global'] },
    // G03.D. CoM 1 has no combat global of that name: it reads the side-indexed
    // `combat_enchantments` slot pair the two MoM builds compile as Metal Fires.
    { origin: 'nonRecord', versions: Object.freeze(['com_6.08']),
      producers: ['input:the CE_BLAZING_MARCH_ATTACKER/DEFENDER combat-enchantment slots 0x0A/0x0B'] },
  ],
  bless: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:bless:cast'] },
    // The owned Marionette's Life-ascension arm, `SETENCHANTMENTFLAG(U,EncBless,1,1)` - a permanent
    // write made inside the region-`b` hook, so the row is `regionB` and the step is (F244.3g).
    // The row was missing until then: the transform granted the key and the table had only the
    // cast row, which no check could catch because a transform row was never required.
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:bless'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`). The key itself is never read.
      admits: ['channeler', 'marionetteAscension', 'marionettePrimary'] },
  ],
  bloodLust: [
    { origin: 'buffs', versions: SCOPE_COM_PLUS,
      producers: ['cast:version-specific Blood Lust/Frenzy source routes'] },
  ],
  bloodSucker: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
    // `SETSTAT(U,ABloodsucker,0,1)` in the owned Marionette's Death-ascension arm. Missing from the
    // table until F244.3g for the same reason `bless`'s row was.
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:bloodSucker'] },
    // C06.M.d. `SETSTAT(U,ABloodsucker,0,1)` in late `UnitCalc.CAS`'s Vampirism block.
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:vampirism:bloodSucker'], admits: ['vampirism'] },
  ],
  blur: [
    // Not a unit enchantment in either family. The DOS builds read the side-indexed combat
    // enchantment (`combat.c` BLUR_ATTKR 0x1C / BLUR_DFNDR 0x1D, `combat_enchantments[...]`);
    // the modern builds read `inferred_CombatGlobals[i][CGBlur]` with `CGBlur = 3`
    // (`Combat.ApplyAttack.pas`:88 and :568). The side is `i := CGADEnemy`, which that source
    // describes as the "side opposite the current combat-turn side, not a direct Units[du] owner
    // lookup" — turn-relative, so the initiating strike reads the target side's Blur while a
    // counterattack reads the counterattacker's own. The calculator's projection of that onto one
    // card pair is `combat_effects.js`'s, not this table's. Neither family's recalculation routine
    // names the word at all, which is why there is no `c:` step on any build (G03.D/G03.M).
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:the side the unit fights on carries Blur'] },
  ],
  bombsGrenades: [
    { origin: 'derived', versions: SCOPE_WARLORD,
      producers: ['none'] },
  ],
  breakthrough: [
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the CGBreakthrough combat global'] },
  ],
  caster: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
  ],
  ccDefense: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['cast:Chaos Channels writes its permanent flag'] },
  ],
  ccFireBreath: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['cast:Chaos Channels writes its permanent flag'] },
  ],
  ccFlight: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['cast:Chaos Channels writes its permanent flag'] },
  ],
  channeler: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Wanderer has a Channeler owner'] },
  ],
  charismatic: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Charismatic retort'] },
  ],
  charmOfLife: [
    // A player/wizard global in both families: `unitcalc.c:1622` and `:1737`
    // `players[...].Globals[OE_CHARM_OF_LIFE]`, and `Units.RecalculateUnits.pas:1938`
    // `Wizards[U.owner].GlobalEnchantments[GECharmofLife]`.
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:the owner holds the Charm of Life global enchantment'] },
  ],
  charmed: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:strayedPackage'] },
  ],
  clergy: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
    // C12.M: Rebuild stores Custom19 = 1 on the permanent record, which ends a Clergy value 2.
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:rebuild:script:mechanical'], admits: ['rebuild'] },
  ],
  coal: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:coal near the training city'] },
  ],
  coldImmunity: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:insulation', 'step:b:marionette:books:coldImmunity'] },
    { origin: 'regionC', versions: SCOPE_MODERN,
      producers: ['step:c:immolation:coldImmunity', 'step:c:undead:immunities'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['postChain:applyHierophanyAbilityStrip'] },
  ],
  colossalStrength: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncColossalStrength on the unit'] },
  ],
  combatSummoned: [
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:the unit was summoned during this combat'] },
  ],
  counterImmunity: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:counterImmunity'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`). The key itself is never read.
      admits: ['channeler', 'marionetteAscension', 'marionettePrimary'] },
  ],
  createUndead: [
    { origin: 'template', versions: SCOPE_ALL, producers: ['control'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:vampirism:createUndead'], admits: ['vampirism'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:createUndead'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`). The key itself is never read.
      admits: ['channeler', 'marionetteAscension', 'marionettePrimary'] },
  ],
  darkForce: [
    // The item-power loop writes the calculated record: `if item.powers[IPDarkForce] then
    // U.darkforce := True` (`Units.RecalculateUnits.pas:1084-1085`), read back by its own stat
    // package at `:1395`. The loop runs after the UnitCalcPre hook, so the grant is region `c`.
    { origin: 'regionC', versions: SCOPE_MODERN,
      producers: ['grant:the item-power loop sets U.darkforce for an item with the Dark Force power'] },
  ],
  deathGaze: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
  ],
  deathImmunity: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:divineProtection', 'step:b:marionette:books:deathImmunity'] },
    // C12.M: Rebuild's OLSpell arm, the native path's permanent non-hero write.
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:rebuild:script:deathImmunity'], admits: ['rebuild'] },
    // C01.M.c. The modern Undead normalization's write, on the calculated record.
    { origin: 'regionC', versions: SCOPE_MODERN,
      producers: ['step:c:undead:immunities'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['postChain:applyHierophanyAbilityStrip'] },
  ],
  deathTouch: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
  ],
  destiny: [
    { origin: 'buffs', versions: SCOPE_MODERN,
      producers: ['cast:Destiny / Apotheosis writes B.race, B.Fantastic, B.level'] },
  ],
  destruction: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:destruction'] },
  ],
  discipline: [
    { origin: 'buffs', versions: SCOPE_MODERN,
      producers: ['step:buffs:discipline:cast'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:militaryDrilling'],
      admits: ['outlanderWizard', 'militaryDrilling'] },
  ],
  disheartenProphecy: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Dishearten Prophesy city curse (CITYENCHANT)'] },
  ],
  dispelEvil: [
    { origin: 'template', versions: SCOPE_MOM,
      producers: ['control'] },
  ],
  divineBarrierAura: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the strongest friendly Divine Barrier aura'] },
  ],
  divineProtection: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncDivineProtection on the unit'] },
  ],
  doom: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
  ],
  doomGaze: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
  ],
  dragonMound: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held a Dragon Mound'] },
  ],
  eldritchWeapon: [
    { origin: 'buffs', versions: SCOPE_MOM,
      producers: ['cast:Eldritch Weapon writes its flag on the unit'] },
  ],
  elementalArmor: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:elementalArmor:cast'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:lavaSmelter:elementalProtection'],
      admits: ['lavaSmelterElementalArmor', 'lavaSmelter'] },
  ],
  enchanter: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Enchanter retort'] },
  ],
  endurance: [
    { origin: 'buffs', versions: SCOPE_COM_PLUS,
      producers: ['step:buffs:endurance:cast'] },
  ],
  energyBeamWeapons: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  energyCannon: [
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:energyCannon'],
      // The Beam Weapon research over a Power Engine unit; the flag is the calculator's label
      // for the conversion, never an input.
      admits: ['outlanderWizard', 'energyBeamWeapons', 'heatPowerEngine', 'mechanical',
        'rebuild'] },
  ],
  energyCannonDestruction: [
    { origin: 'derived', versions: SCOPE_WARLORD,
      producers: ['postChain:deriveUnitStats'] },
  ],
  energyWeaponry: [
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:energyWeaponry'],
      admits: ['outlanderWizard', 'energyBeamWeapons'] },
  ],
  eternalNight: [
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:the Eternal Night global enchantment'] },
  ],
  exorcise: [
    { origin: 'template', versions: SCOPE_COM_PLUS,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:sanctaBasilica:monksExorcise', 'step:training:sanctaBasilica:inquisitorsExorcise'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:exorcise'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:angelicGuardians'], admits: ['angelicGuardians'] },
  ],
  explosive: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  eyeOfHeaven: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the CGEyeOfHeaven combat enchantment'] },
  ],
  favoredTerrain: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the unit stands on its favored combat tile'] },
  ],
  fear: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'buffs', versions: SCOPE_DOS,
      producers: ['cast:Cloak of Fear remains a distinct enchantment contribution at BU_CauseFear'] },
    { origin: 'buffs', versions: SCOPE_MODERN,
      producers: ['step:buffs:fear:combatSource'] },
    { origin: 'regionC', versions: SCOPE_MODERN,
      producers: ['step:c:fear:enchantment'] },
  ],
  fieryBlade: [
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:lavaSmelter:flameBlade'],
      // The mineral pair's own control, or the legacy selector beside it
      // (`lavaSmelterGrantSteps`, `stats_identity.js`). This is the case F253.2 was filed on.
      admits: ['lavaSmelterFieryBlade', 'lavaSmelter'] },
  ],
  fieryFury: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncFieryFury on the unit'] },
  ],
  fireImmunity: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:insulation', 'step:b:marionette:books:fireImmunity'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['postChain:applyHierophanyAbilityStrip'] },
  ],
  firstStrike: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:firstStrike'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:zeal', 'step:d:blazeOfGlory'] },
  ],
  flameBlade: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:fieryFury'], admits: ['fieryFury'] },
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:flameBlade:cast'] },
  ],
  guardianWind: [
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:glider:guardianWind'], admits: [] },
    { origin: 'immunities', versions: SCOPE_ALL,
      producers: ['step:immunities:guardianWind:cast'] },
  ],
  flying: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:temporalDrive'] },
  ],
  focusMagic: [
    { origin: 'buffs', versions: SCOPE_COM_PLUS,
      producers: ['step:buffs:focusMagic:cast'] },
  ],
  // F343. AForester, AMountaineer and AWaterwalking: the `UNITS.INI` template flags, and the
  // writers ahead of Favored Terrain's read (`d:favoredTerrain`), which is the one modelled reader.
  forester: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
    // `IF OREINRANGE(C,OreWildgame)>0 THEN { SETSTAT(U,AForester,ABase,1); }`, with no ranged
    // test (`CreateUnit.CAS`, the `GENaturalSelection` block).
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:naturalSelection:wildGame:forester'],
      admits: ['wildGame'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:forester'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`).
      admits: ['channeler', 'marionetteNatureBooks'] },
    // The Land Link block's first two writes, before its Fantastic test ($005A09FB). CoM2 makes
    // the same compiled write and reads the flag nowhere the calculator models, so the row is
    // Warlord's.
    { origin: 'regionC', versions: SCOPE_WARLORD,
      producers: ['step:c:landLinking:terrainAbilities'],
      admits: ['landLinking'] },
  ],
  fortification: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the unit defends inside city walls'] },
  ],
  giantStrength: [
    { origin: 'buffs', versions: SCOPE_MOM,
      producers: ['step:buffs:giantStrength:cast'] },
  ],
  godsPlayDices: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the EncDICE combat-enchantment flags rolled at combat start'] },
  ],
  goodMoon: [
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the Good Moon world state'] },
  ],
  greatUnbinding: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the opponent\'s GEGreatUnbinding global'] },
  ],
  guardian: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the owner holds the Guardian retort'] },
  ],
  guidingBeaconAura: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the strongest friendly Guiding Beacon aura'] },
  ],
  // C10.a.D and C10.a.M. Two rows still, because the step ids are still two: what changed is what
  // each writes. `buffs:haste:cast` is a carrier write on every build now - `BUE_HASTE` 0x0800
  // into `BATTLE_UNIT.Combat_Effects` on the three DOS ones, `CombatEnchantmentFlags[EncHaste]`
  // on the two modern ones - and `training:temporalDrive` below writes the permanent
  // `EnchantmentFlags[EncHaste]` its own script line names. The key's presence is projected back
  // off those carriers (`stats.js`); no build writes the scalar, and `haste` has accordingly left
  // `POSITIONED_GRANT_WRITES`.
  haste: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:haste:cast'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:temporalDrive'],
      admits: ['outlanderWizard', 'temporalEngineering', 'heatPowerEngine', 'mechanical',
        'rebuild'] },
  ],
  healer: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:healer'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`). The key itself is never read.
      admits: ['channeler', 'marionetteLifeBooks'] },
  ],
  healingAura: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:healingAura'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`). The key itself is never read.
      admits: ['channeler', 'marionetteAscension', 'marionetteLifeBooks'] },
  ],
  heatPowerEngine: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  heavenlyLight: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:a Heavenly Light city or a friendly Guardian Spirit node'] },
  ],
  hierophany: [
    { origin: 'debuffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncHierophany on the unit'] },
  ],
  highPrayer: [
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:the CGHighPrayer combat global'] },
  ],
  hillfort: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the unit defends inside the city area of a Hillfort city'] },
  ],
  holyArmor: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:holyArmor:cast'] },
  ],
  // The provided/received pair. These two rows are not one key written twice: the `template` row
  // is the *ability* control — the unit's own record field, `BaseUnits[i].HolyBonus` — and the
  // `nonRecord` row is the *enchantment* control, which states what a stackmate provides and is
  // never on this unit's record at all. So the marked half owes no `buffs` row and F252.5 gave it
  // none: the value reaches its step through `receivedAbilityValues`
  // (`ability_gating.js`) and the maximum is taken at the step's own position (F252.2).
  holyBonus: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:a stackmate provides the bonus'] },
  ],
  holyWeapon: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['cast:Holy Weapon writes its flag on the unit'] },
  ],
  illusion: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:illusion'] },
  ],
  illusionImmunity: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:temporalDrive'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:illusionImmunity'] },
    // C12.M: Rebuild's OLSpell arm, the native path's permanent non-hero write.
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:rebuild:script:illusionImmunity'], admits: ['rebuild'] },
    // C01.M.c adds the modern Undead normalization's write, on the calculated record. The row's
    // scope is the union of its two steps' (`c:undead:immunities` is modern only).
    { origin: 'regionC', versions: SCOPE_ALL,
      producers: ['step:c:trueSight', 'step:c:undead:immunities'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:hierophany:immunities'] },
  ],
  immolation: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'buffs', versions: SCOPE_DOS,
      producers: ['cast:Immolation writes its flag on the unit'] },
    { origin: 'buffs', versions: SCOPE_MODERN,
      producers: ['step:buffs:immolation:combatSource'] },
    { origin: 'regionC', versions: SCOPE_MODERN,
      producers: ['step:c:immolation:enchantment'] },
  ],
  innerPower: [
    // `Units.RecalculateUnits.pas:1867` `Wizards[U.owner].GlobalEnchantments[GEInnerPower]`.
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the owner holds the Inner Power global enchantment'] },
  ],
  insulation: [
    // C11.M gave the cast a positioned step, `buffs:insulation:cast`, but the producer stays in
    // the prose form: `ability_origins` reserves the `step:buffs:<key>:cast` form for a key whose
    // record home is a sequence scalar or a native enchantment field, and Insulation's is neither
    // — the flag is named at the step rather than in `UNIT_ENCHANTMENT_FIELDS`, because that map
    // is seeded on all five engines and this spell is Warlord's alone. `fieryFury` carries the
    // same prose form for the same reason. The row is inert either way: `producer:` cells are
    // generated only for `training`/`regionA..D` origins.
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncInsulation on the unit'] },
  ],
  invisibility: [
    // The two rows are the two halves of one dual-source key (F252.2, shape 1: the cast sets the
    // same field the template's bit occupies). Since F252.3 the `template` row is the **innate**
    // control alone — the seed reads the innate half — and the marked control's write is the
    // positioned `buffs:invisibility:cast` step below, which is what keeps the OR at the grant
    // position rather than at the input boundary.
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:invisibility:cast'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:invisibility'] },
    // C01.M.b. On the modern builds the cast and the Marionette grant write `EncInvisibility`, and
    // this region-c block is what turns the aggregate flag into the ability field.
    { origin: 'regionC', versions: SCOPE_MODERN,
      producers: ['step:c:invisibility:enchantment'] },
  ],
  invulnerability: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:invulnerability:cast'] },
  ],
  iron: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:iron near the training city'] },
  ],
  ironSkin: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:ironSkin:cast'] },
  ],
  landLinking: [
    // C09.c.D / C09.c.M. One row for both spells: Warlord's Nature Link control aliases this
    // calc key and shares its `EncLandLink` flag, so the single cast step is what writes it.
    { origin: 'buffs', versions: SCOPE_COM_PLUS,
      producers: ['step:buffs:landLinking:cast'] },
  ],
  largeShield: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:magitekEngine', 'step:b:marionette:books:largeShield'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:fortification', 'step:d:rust'] },
  ],
  lavaSmelter: [
    // The legacy selector `lavaSmelterGrantSteps` still accepts (`marked.lavaSmelter || 'none'`,
    // `stats_identity.js`) so old presets and share payloads keep loading. No current
    // definition exposes it; it names which mineral pair the training city held.
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:legacy selector naming the training city Lava Smelter mineral pair'] },
  ],
  lavaSmelterElementalArmor: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Lava Smelter mineral pair'] },
  ],
  lavaSmelterFieryBlade: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Lava Smelter mineral pair'] },
  ],
  lavaSmelterMissileImmunity: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Lava Smelter mineral pair'] },
  ],
  lavaSmelterResistElements: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Lava Smelter mineral pair'] },
  ],
  lavaSmelterWeaponImmunity: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Lava Smelter mineral pair'] },
  ],
  leadershipAura: [
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the strongest friendly Leadership aura'] },
  ],
  lifeSteal: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:altarOfTheMoon'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:lifeSteal'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:pneumaField'] },
  ],
  lightningBlade: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held an Altar of Storm'] },
  ],
  lightningResist: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:insulation', 'step:b:marionette:books:lightningResist'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['postChain:applyHierophanyAbilityStrip'] },
  ],
  lionheart: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:lionheart:cast'] },
  ],
  longRange: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
  ],
  lucky: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:sanctaBasilica:crusadersLucky', 'step:training:pillarOfFaith:lucky'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:divineProtection', 'step:b:marionette:books:lucky'] },
  ],
  luckyStar: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:a friendly unit carries Lucky Star'] },
  ],
  ludusAgoge: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held a Ludus Agoge'] },
  ],
  magicImmunity: [
    // Dual-source, and the two halves are two rows (F252.2, shape 1; F252.4). The `template` row
    // is the **innate** control, which the seed reads; the `immunities` row is the enchantment
    // control, whose write is the positioned step below reading the marked half alone. The
    // `training` row is Basilica's positioned Paladin grant to the same record field.
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'immunities', versions: SCOPE_ALL,
      producers: ['step:immunities:magicImmunity:marked'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:sanctaBasilica:paladinsMagicImmunity'] },
    // C01.M.c. On the modern builds the cast writes `EncMagicImmunity`, and this region-c block
    // turns the aggregate flag into the ability field; the Hierophany clear is on the record now.
    { origin: 'regionC', versions: SCOPE_MODERN,
      producers: ['step:c:magicImmunity:enchantment'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:hierophany:immunities'] },
  ],
  magitekEngineering: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  magitekScience: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  malnourished: [
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:malnourished'] },
  ],
  marionetteAscension: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  marionetteBaseSkill: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  marionetteChaosBooks: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  marionetteConjurer: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  marionetteDeathBooks: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  marionetteLifeBooks: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  marionetteNatureBooks: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  marionettePrimary: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  marionetteSorceryBooks: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the Channeler wizard\'s Marionette state'] },
  ],
  mechanical: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:rebuild', 'step:buffs:rebuild:script:mechanical'] },
  ],
  mechanicalExpert: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the friendly side holds a Mechanical Expert source'] },
  ],
  mechanicalMaster: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:transmuteEquipment'],
      // The branch, not the key: `UnitCalcPre.CAS!STRAYEDMARIONETTE!` is entered by a Wanderer
      // hero record whose owner is not a Channeler, so no input key states this write and
      // `channeler` only steers away from it (`deriveMarionettePackage`, `stats_identity.js`).
      admits: [] },
  ],
  merging: [
    { origin: 'template', versions: SCOPE_MODERN,
      producers: ['control'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['postChain:applyHierophanyAbilityStrip'] },
  ],
  metalFires: [
    { origin: 'nonRecord', versions: SCOPE_MOM,
      producers: ['input:the Metal Fires global enchantment'] },
  ],
  militaryDrilling: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  militaryWorkshop: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held a Military Workshop'] },
  ],
  mindStorm: [
    { origin: 'debuffs', versions: SCOPE_ALL,
      producers: ['step:debuffs:mindStorm:cast'] },
  ],
  mislead: [
    { origin: 'debuffs', versions: SCOPE_MODERN,
      producers: ['cast:Mislead / Liability writes its flag on the unit'] },
  ],
  missileImmunity: [
    { origin: 'regionC', versions: SCOPE_ALL,
      producers: ['step:c:guardianWind:enchantment'], admits: ['guardianWind'] },
    // Innate and building Missile Immunity are ability fields. Guardian Wind's native
    // enchantment carriers grant the calculated ability at the consumer positions above.
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:lavaSmelter:missileImmunity'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:missileImmunity'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:guardianWind:permanent', 'step:d:hillfort', 'step:d:fortification', 'postChain:applyHierophanyAbilityStrip'] },
  ],
  motherFungus: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held a Mother Fungus'] },
  ],
  mountaineer: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:mountaineer', 'step:b:innerPower:mountaineer'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`); and the owner's Inner Power global in
      // combat (G08).
      admits: ['channeler', 'marionetteNatureBooks', 'innerPower'] },
    { origin: 'regionC', versions: SCOPE_WARLORD,
      producers: ['step:c:landLinking:terrainAbilities'],
      admits: ['landLinking'] },
  ],
  mysticSurge: [
    { origin: 'buffs', versions: SCOPE_COM1,
      producers: ['step:buffs:mysticSurge:cast'] },
    // C10.d.D migrates only the CoM 1 fixed carrier. The modern current-input interpretation and
    // its scripted random grants remain the separately filed modern half.
    { origin: 'buffs', versions: SCOPE_MODERN,
      producers: ['cast:Mystic Surge modern current-input boundary (C10.d.M)'] },
  ],
  natureConjunction: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the Nature Conjunction world state'] },
  ],
  nausea: [
    { origin: 'debuffs', versions: SCOPE_WARLORD,
      producers: ['step:debuffs:nausea:cast'] },
  ],
  negateFirstStrike: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:zeal', 'postChain:applyHierophanyAbilityStrip'] },
  ],
  nightshade: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:nightshade near the training city'] },
  ],
  nonCorporeal: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
  ],
  outlanderWizard: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner is an Outlander wizard'] },
  ],
  pillarOfFaithLucky: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held the Pillar of Faith'] },
  ],
  pillarOfFaithRes: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:religious buildings counted in the training city'] },
  ],
  plague: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the CGPlague combat global'] },
  ],
  pneumaReactor: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  poison: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:altarOfTheMoon', 'step:training:militaryWorkshop', 'step:training:motherFungus'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:poison'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:venom'] },
  ],
  poisonImmunity: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:altarOfTheMoon'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:poisonImmunity'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:venom', 'postChain:applyHierophanyAbilityStrip'] },
  ],
  poolOfRepentance: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held a Pool of Repentance'] },
  ],
  powerEngine: [
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:powerEngine'],
      admits: ['outlanderWizard', 'heatPowerEngine', 'mechanical', 'rebuild'] },
  ],
  powerMinerals: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:power minerals near the training city'] },
  ],
  prayer: [
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:the CGPrayer combat global'] },
  ],
  prayermasterAura: [
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the strongest friendly Prayermaster aura'] },
  ],
  psychoConverter: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  radio: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  rage: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:altarOfTheMoon'] },
  ],
  raiseDead: [
    // C05.b.M. No engine flag is named Raise Dead. What the modern cast writes is a *different*
    // key, `B^.CombatEnchantmentFlags[EncNoHeal]`
    // (`Spells.InitializeCombatSpellcasting.pas:85`), so the modern row is a positioned cast step
    // that writes that carrier and `c:noHealConversion` reads it.
    { origin: 'buffs', versions: SCOPE_MODERN,
      producers: ['step:buffs:raiseDead:cast'] },
    // The two DOS families are one word apart in the table and two different claims underneath,
    // so they are two rows. CoM 1 is `nonRecord` **because the evidence says so**: the engine
    // allocates no flag for the spell — `CMB_Raise_Dead` clears `bu->enchantments` and writes
    // `bu->race` directly at `combat.c`:5325 (com1:0xAB2B8), which is `training:raiseDead`, a
    // creation-time write F249 placed. Nothing is waiting on a task, and the key is a query input
    // on that build by design.
    { origin: 'nonRecord', versions: SCOPE_COM1,
      producers: ['input:the unit was revived by Raise Dead'] },
    // MoM is `buffs` with a prose producer for the same reason `animated`'s MoM row is: no
    // 131/160 writer or admission is located at all (census `G-RD`), so there is no carrier for a
    // step to write and no evidence that there is none. The trailing task marker is load-bearing
    // — `ability_origins.js` reads it to take the unmigrated-producer branch, and when C05.d.D
    // closes and this row becomes a step row, that branch stops matching and fails loud rather
    // than preserving the claim.
    { origin: 'buffs', versions: SCOPE_MOM,
      producers: ['cast:Raise Dead, whose MoM writer and admission are not located (C05.d.D)'] },
  ],
  rally: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the CGRally combat global'] },
  ],
  realmWard: [
    { origin: 'nonRecord', versions: SCOPE_COM1,
      producers: ['input:the defending city holds the ward'] },
  ],
  rebuild: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:rebuild:cast'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:strayedPackage'],
      // The strayed branch again: no input key states it, only the Wanderer record (see `sage`).
      admits: [] },
  ],
  regeneration: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:regeneration'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`). The key itself is never read.
      admits: ['channeler', 'marionetteAscension', 'marionetteNatureBooks'] },
  ],
  reinforceMagic: [
    // `Units.RecalculateUnits.pas:1902` `Wizards[U.owner].GlobalEnchantments[GEReinforceMagic]`.
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the owner holds the Reinforce Magic global enchantment'] },
  ],
  resistElements: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:resistElements:cast'] },
    { origin: 'regionA', versions: SCOPE_COM_PLUS,
      producers: ['step:a:golem:resistElements'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:lavaSmelter:resistElementsAlias'],
      admits: ['lavaSmelterResistElements', 'lavaSmelter'] },
  ],
  resistMagic: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:resistMagic:cast'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:magitekScience'],
      // The research state over the Armorclad flag training:armorclad wrote one rank
      // earlier, so the inputs are that step's plus the research state.
      admits: ['outlanderWizard', 'magitekScience', 'armorcladReform', 'mechanical',
        'rebuild'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:resistMagic'],
      // The owned branch's grant table gate: a Channeler owner and the realm's book count
      // (`MARIONETTE_OWNED_GRANTS`, `stats_identity.js`). The key itself is never read.
      admits: ['channeler', 'marionetteSorceryBooks'] },
  ],
  // The other half of the provided/received pair; see `holyBonus` above for why the marked
  // control is the `nonRecord` row and owes no `buffs` row (F252.2).
  resistanceToAll: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'nonRecord', versions: SCOPE_ALL,
      producers: ['input:a stackmate provides the bonus'] },
  ],
  revenant: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:[256] Revenant generic combat store writes combat-layer EncRevenant'] },
  ],
  righteousness: [
    // C01.D. The cast is a positioned step now, writing `UE_RIGHTEOUSNESS` 0x40000000 on the
    // record rather than standing as an unpositioned card mark.
    { origin: 'buffs', versions: SCOPE_MOM,
      producers: ['step:buffs:righteousness:cast'] },
  ],
  ritualMaster: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:transmuteEquipment'],
      // The branch, not the key: `UnitCalcPre.CAS!STRAYEDMARIONETTE!` is entered by a Wanderer
      // hero record whose owner is not a Channeler, so no input key states this write and
      // `channeler` only steers away from it (`deriveMarionettePackage`, `stats_identity.js`).
      admits: [] },
  ],
  rocketry: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held a Rocketry works'] },
  ],
  rulerOfUnderworld: [
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the Ruler of Underworld global enchantment'] },
  ],
  rust: [
    { origin: 'debuffs', versions: SCOPE_WARLORD,
      producers: ['cast:Rust writes EncRust on the unit', 'step:debuffs:rust:material'] },
  ],
  sage: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:transmuteEquipment'],
      // The branch, not the key: `UnitCalcPre.CAS!STRAYEDMARIONETTE!` is entered by a Wanderer
      // hero record whose owner is not a Channeler, so no input key states this write and
      // `channeler` only steers away from it (`deriveMarionettePackage`, `stats_identity.js`).
      admits: [] },
  ],
  sageMaster: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the owner holds the Sage Master retort'] },
  ],
  sailing: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
  ],
  sanctaBasilica: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the training city held a Sancta Basilica'] },
  ],
  sanctify: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:sanctify:overlandSource'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:sanctaBasilica:monksSanctify', 'step:training:sanctaBasilica:inquisitorsSanctify'] },
  ],
  sapiens: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
    // Spirit Link's `SETSTAT(TU,SMultiLabel,1,14)`, the cast's permanent write of the Sapiens
    // label under the same `IF BASEFANTASTIC(TU)` as its Fantastic clear (F263). The label is a
    // record field since then, so the `NOTSAPIENS` gate reads it off `ctx.base` rather than off a
    // pre-sequence term.
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:spiritLink:sapiens', 'step:buffs:spiritLink:script:sapiens'] },
  ],
  shadowStrike: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncShadowStrike on the unit'] },
  ],
  shatter: [
    // C02.D and C02.M. One row still, because the step id is one: what changed is what the step
    // writes, and it now writes a native carrier on every build. On the three DOS builds that is
    // `BUE_SHATTER` 0x0010 into `BATTLE_UNIT.Combat_Effects`; on the two modern ones it is
    // `EncShatter` into `BaseUnits[].CombatEnchantmentFlags`. The key's presence is projected back
    // off whichever of the two the build holds (`stats.js`), and no build is left on the scalar.
    { origin: 'debuffs', versions: SCOPE_ALL,
      producers: ['step:debuffs:shatter:cast'] },
  ],
  soulFlay: [
    { origin: 'debuffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncSoulFlay on the unit'] },
  ],
  soulLinkerAura: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the strongest friendly Soul Linker aura'] },
  ],
  spellLock: [
    { origin: 'buffs', versions: SCOPE_COM_PLUS,
      producers: ['step:buffs:spellLock:cast'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:spellLock'],
      // The strayed branch again: no input key states it, only the Wanderer record (see `sage`).
      admits: [] },
  ],
  spellWard: [
    { origin: 'nonRecord', versions: SCOPE_MODERN,
      producers: ['input:the defending city holds the ward'] },
  ],
  spiritLink: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncSpiritLink index 1 on the permanent record'] },
  ],
  stoneSkin: [
    { origin: 'buffs', versions: SCOPE_MOM,
      producers: ['step:buffs:stoneSkin:cast'] },
  ],
  stoningGaze: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
  ],
  stoningImmunity: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:stoningImmunity'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['postChain:applyHierophanyAbilityStrip'] },
  ],
  stoningTouch: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:ascension:stoningTouch'] },
  ],
  supernatural: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'buffs', versions: SCOPE_MODERN,
      producers: ['step:buffs:destiny:supernatural'] },
  ],
  supremeLight: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the CGSupremeLight combat global'] },
  ],
  survivalInstinct: [
    // A player/wizard global in both families: `unitcalc.c:2653`
    // `players[bu->controller_idx].survival_instinct`, and
    // `Units.RecalculateUnits.pas:1849` `Wizards[U.owner].GlobalEnchantments[GESurvivalInstinct]`.
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the owner holds the Survival Instinct global enchantment'] },
  ],
  survivalInstinctToBlock: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:precious-metal veins near the training city'] },
  ],
  tactician: [
    { origin: 'nonRecord', versions: SCOPE_COM_PLUS,
      producers: ['input:the owner holds the Tactician retort'] },
  ],
  teleporting: [
    // The innate row is the same declaration `undead`'s is — a condition flag the record is
    // *declared* to carry, not an ability bit anything derives (`INNATE_CONDITION_FLAG_KEYS`,
    // `ability_gating.js`; F252.3).
    { origin: 'template', versions: SCOPE_MODERN,
      producers: ['control'] },
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:the Planewalking cast writes native permanent Teleporting'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['postChain:applyHierophanyAbilityStrip'] },
  ],
  temporalEngineering: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  temporalTwist: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the side holds the Temporal Twist combat global; the block tests '
        + 'HASCOMBATGLOBAL(W,CGTemporalTwist,2) and reads no per-unit flag'] },
  ],
  // **The key is not write-only and is not a redundant second home** (F256.1). Since F244.3f
  // `b:transmuteEquipment:heroAugment` gates on `u.transmuteEquipment`, so the record field is
  // that step's only input. Seven further engine **grant** paths write the same permanent flag,
  // and each is Warlord's alone — the `CoM2 1.05.11 base` script set names `EncTransmuteEquipment`
  // nowhere and has no such spell. **The cast, site 1, is modelled since F256.2** and is the row's
  // `buffs` origin below; the six sites of the equip rule have no control and, since F256.3, are
  // ruled out of scope for the reason stated after the list.
  // This is the one home for that enumeration; the citations elsewhere point here rather than
  // restating it:
  //
  //   1. the **cast** (`spells.ini` `[264]`, `EnchantmentID=69`), at
  //      `OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!-10..-9 "SETOLENCHANTMENTFLAG(TU,EncTransmuteEquipment,1,0);" "SETENCHANTMENTFLAG(TU,EncTransmuteEquipment,1,1);"`,
  //      whose nonhero arm at
  //      `OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!-8..-5 "IF ((ISHERO(TU))=0) THEN {" "SETENCHANTMENTFLAG(TU,EncOrihalcon,1,1);"`
  //      writes the three material flags too. F256.2 models both arms:
  //      `buffs:transmuteEquipment:cast` and `buffs:transmuteEquipment:materials`
  //      (`permanentCastFlagSteps`, `stats_identity.js`).
  //   2. the Caravanserai retrain, at
  //      `OverlandEndTurn.CAS!NOCARAVANSERAI!-20..-9 "SETENCHANTMENTFLAG(U,EncTransmuteEquipment,ABase,1);" "SETENCHANTMENTFLAG(U,EncTransmuteEquipment,ABase,1);"`
  //   3. the Outlander re-equip of an existing unit, at
  //      `OverlandEndTurn.CAS!NOOUTLANDERWEAPON!-20..-9 "SETENCHANTMENTFLAG(U,EncTransmuteEquipment,1,1);" "SETENCHANTMENTFLAG(U,EncTransmuteEquipment,1,1);"`
  //   4. the same equip block on a newly created unit, at
  //      `OLSpell.CAS!NOOUTLANDERWEAPON!-22..-9 "SETENCHANTMENTFLAG(NEWU,EncTransmuteEquipment,1,1);" "SETENCHANTMENTFLAG(NEWU,EncTransmuteEquipment,1,1);"`
  //   5. the same equip block on a unit created by a **combat** spell, at
  //      `COSpell.CAS!NOOUTLANDERWEAPON!-22..-9 "SETENCHANTMENTFLAG(NEWU,EncTransmuteEquipment,1,1);" "SETENCHANTMENTFLAG(NEWU,EncTransmuteEquipment,1,1);"`
  //   6. the training write, at
  //      `CreateUnit.CAS~": give transmutes equipment flag to any unit with both adamantium and orihalcon to prevent redundent enchantment :"+1..+2 "IF GETENCHANTMENTFLAG(U,EncAdamant,ABase) %AND GETENCHANTMENTFLAG(U,EncOrihalcon,ABase) THEN {" "SETENCHANTMENTFLAG(U,EncTransmuteEquipment,ABase,1);"`
  //   7. the tail of Mystic Surge's random-grant loop, at
  //      `SpellMysticSurge.CAS~"IF GETENCHANTMENTFLAG(TU,EncAdamant,ABase)"+0..+4 "IF GETENCHANTMENTFLAG(TU,EncAdamant,ABase)" "SETENCHANTMENTFLAG(TU,EncTransmuteEquipment,ABase,1);"`
  //
  // 2–7 are one rule with six sites, not six rules: each carries the same
  // `: give transmutes equipment flag … :` idiom and the same `EncAdamant %AND EncOrihalcon`
  // gate, and sets the flag so the two material enchantments are not granted twice — a
  // bookkeeping consequence of the materials rather than a cast.
  //
  // **F256.3 ruled the six out of scope**, on two grounds. They are *not* "these are overland
  // writes": the six are city training, two retrain/re-equip passes, two unit-creation blocks —
  // one under an overland spell and one under a combat spell — and the tail of a **combat-only**
  // spell's random-grant loop (`spells.ini` `[94]` Mystic Surge, `CastingLocation=255`, which that
  // file's own legend gives as combat only).
  //
  // **First: what the six produce is already an input.** Which materials a unit carries into
  // combat is stated on the card by the Weapon Type and Armor Type controls, written onto the
  // record by `training:weaponQuality` and `training:armorQuality`. What the calculator declines
  // to model is the machinery each site uses to *decide* those materials — ore in range of the
  // wizard's cities, the fortress, the Alchemist Guild, the Sorcerer's Stone, the Lava Smelter and
  // Strategic Logistics for five of them, and for Mystic Surge a random draw over 46 outcomes.
  // The first is overland state and *overland play is out of scope* (`CLAUDE.md`); the second is
  // not a user input at all. Stating the outcome is how the calculator already answers both.
  //
  // **Second: the flag is the only residue, and it cannot change a combat number.** The claim is
  // not that a step could not fire — a `training`-rank step keyed on
  // `weaponMaterial === 'adamantium' && armorMaterial === 'orihalcon'` *would* fire on an ordinary
  // non-hero carrying both, which is the shape F256.2's report proposed. It is that firing could
  // not move anything: `b:transmuteEquipment:heroAugment` is the field's one combat reader, that
  // step is hero-gated by its enclosing region, and no path gives a hero
  // `armorMaterial === 'orihalcon'` — the Armor Type control refuses it (`armorTrainingInputAt`'s
  // `!isHero`, `stats.js`) and `buffs:transmuteEquipment:materials` carries `!u.ishero`. So the
  // predicate is unsatisfiable for a hero and unread for everyone else, and the step would be a
  // cited write with no consumer.
  //
  // That second inertness is the calculator's, not the script's, and two of the six sites are
  // where that shows. The Outlander re-equip pair skips base-Fantastic units only
  // (`OverlandEndTurn.CAS!NOMAGITEKSCI!+2 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"`), and Mystic
  // Surge's loop can draw both materials for a hero
  // (`SpellMysticSurge.CAS~"IF (R=41) THEN { SETENCHANTMENTFLAG(TU,EncAdamant,ABase,1); }"` and
  // `SpellMysticSurge.CAS~"IF (R=42) THEN { SETENCHANTMENTFLAG(TU,EncOrihalcon,ABase,1); }"`,
  // neither under the `ISHERO(TU)=0` guard the loop's other grants take), so a Warlord hero really
  // can acquire both materials and stand Body Augmented. The other four cannot reach a hero at
  // all: the Caravanserai retrain excludes one outright
  // (`OverlandEndTurn.CAS!NOLOGISTIC!+17 "IF ISHERO(U) %OR BASEFANTASTIC(U) THEN { GOTO"`),
  // `CreateUnit.CAS` is the city training path, and sites 4–5 write a spell's `NEWU`. The gap the
  // ruling leaves open is therefore exactly one — a hero holding orihalcon — and that is hero
  // equipment, which `CLAUDE.md` defers until the rest of the calculator works. Modelling the rule
  // before that lands would add a step with a provenance citation and nothing downstream of it.
  //
  // One further site **clears** the permanent flag: Rust's cast, at
  // `COSpell.CAS!NOTRUST!-9 "SETENCHANTMENTFLAG(TU,EncTransmuteEquipment,1,0);"`, one of the nine
  // flags that block clears. `rustPermanentClearSteps` owns it, and it is a second reason the key must survive:
  // a clear needs something to clear.
  //
  // Not every site that names the flag is a writer of this field. The recast/dispel guard at
  // `UnitCalcPre.CAS!NOSPIRITLINK!+3 "IF (GetEnchantmentFlag(U,EncTransmuteEquipment,1)=0) THEN { GOTO"`
  // reads the permanent flag and then toggles only the *overland* one, leaving this field alone,
  // and `DisAbil.CAS` reads it to print the hero's "Body Augmented" ability line. The augmentation
  // gate this table's step feeds is a reader too; these are examples, not a closed list.
  transmuteEquipment: [
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:transmuteEquipment:materialGrant'], admits: [] },
    // The cast's own permanent write, site 1 of the enumeration above (F256.2). Its target gate
    // is the `spells.ini` [264] row's `SpellTypeGroup=15`, so the row's key admits it and a
    // permanently Fantastic target refuses it.
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['step:buffs:transmuteEquipment:cast'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:transmuteEquipment'],
      // The branch, not the key: `UnitCalcPre.CAS!STRAYEDMARIONETTE!` is entered by a Wanderer
      // hero record whose owner is not a Channeler, so no input key states this write and
      // `channeler` only steers away from it (`deriveMarionettePackage`, `stats_identity.js`).
      admits: [] },
  ],
  trueSight: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:trueSight:cast'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:eyeOfHeaven'],
      admits: ['eyeOfHeaven'] },
  ],
  undead: [
    // The innate row is a **declaration**, not a derivation: `undead` is a condition flag gating a
    // normalisation and no engine derives an Undead ability bit from it, so ticking the innate
    // control declares that the permanent record already carries `EncUndead` / the `UM_UNDEAD`
    // mutation. `INNATE_CONDITION_FLAG_KEYS` (`ability_gating.js`) is where that is stated in
    // full (F252.3). The marked row below is the positioned write for the native carrier.
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['step:buffs:undead:cast'] },
  ],
  upgradedExplosive: [
    { origin: 'derived', versions: SCOPE_WARLORD,
      producers: ['none'] },
  ],
  uphillBattle: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the unit is AI-controlled against the human player'] },
  ],
  vampirism: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:[257] Vampirism generic overland store; OLSpell moves EncVampirism to the permanent generic layer'] },
  ],
  venom: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncVenom on the unit'] },
  ],
  vertigo: [
    { origin: 'debuffs', versions: SCOPE_ALL,
      producers: ['step:debuffs:vertigo:cast'] },
  ],
  wallCrusher: [
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:bombsGrenades', 'step:b:marionette:ascension:wallCrusher'],
      // Bombs & Grenades' own reform gate (`explosiveEligibleAt`, `stats.js`, whose
      // `outlanderSapiensAt` tail reads the `sapiens` label off the permanent record) and the
      // Chaos ascension arm's. Neither reads the flag it writes.
      admits: ['explosive', 'outlanderWizard', 'sapiens', 'channeler', 'marionetteAscension',
        'marionettePrimary'] },
    // G08. Breakthrough's normal package ends `U.wallcrusher := True` ($005A376D..$005A3DDE),
    // on both modern builds. No modelled reader consumes the flag.
    { origin: 'regionC', versions: SCOPE_MODERN,
      producers: ['step:c:breakthrough:normal'],
      admits: ['breakthrough'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['step:d:blazeOfGlory'],
      admits: ['blazeOfGlory'] },
  ],
  wallOfFireBoost: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:the defended city holds Wall of Fire'] },
  ],
  // C03.D. One row each still, because each step id is still one: what changed is what the step
  // writes on the three DOS builds. There it is a carrier write - `BUE_WARPED_ATTACK` 0x0080,
  // `BUE_WARPED_DEFENSE` 0x0100 and `BUE_WARPED_RESIST` 0x0200 into `BATTLE_UNIT.Combat_Effects` -
  // and each key's presence is projected back off its bit (`stats.js`). C03.M does the same on the
  // two modern builds with `EncWarpAttack` / `EncWarpDefense` / `EncWarpResist` in
  // `BaseUnits[].CombatEnchantmentFlags`, projected off the aggregate.
  warpAttack: [
    { origin: 'debuffs', versions: SCOPE_ALL,
      producers: ['step:debuffs:warpAttack:cast'] },
  ],
  warpDefense: [
    { origin: 'debuffs', versions: SCOPE_ALL,
      producers: ['step:debuffs:warpDefense:cast'] },
  ],
  warpResist: [
    { origin: 'debuffs', versions: SCOPE_ALL,
      producers: ['step:debuffs:warpResist:cast'] },
  ],
  waterWalking: [
    { origin: 'template', versions: SCOPE_WARLORD,
      producers: ['control'] },
  ],
  weakness: [
    { origin: 'debuffs', versions: SCOPE_ALL,
      producers: ['step:debuffs:weakness:cast'] },
  ],
  weaponImmunity: [
    { origin: 'template', versions: SCOPE_ALL,
      producers: ['control'] },
    { origin: 'regionC', versions: SCOPE_DOS,
      producers: ['step:c:invulnerability:weaponImmunity'], admits: ['invulnerability'] },
    { origin: 'training', versions: SCOPE_WARLORD,
      producers: ['step:training:lavaSmelter:weaponImmunity'] },
    { origin: 'regionB', versions: SCOPE_WARLORD,
      producers: ['step:b:marionette:books:weaponImmunity'] },
    { origin: 'regionD', versions: SCOPE_WARLORD,
      producers: ['postChain:applyHierophanyAbilityStrip'] },
  ],
  wildGame: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:wild game near the training city'] },
  ],
  wraithForm: [
    { origin: 'buffs', versions: SCOPE_ALL,
      producers: ['cast:Wraith Form writes its flag on the unit'] },
  ],
  xenopsychology: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  xenoveterinary: [
    { origin: 'nonRecord', versions: SCOPE_WARLORD,
      producers: ['input:Outlander research state (SPELLSTATE)'] },
  ],
  zeal: [
    { origin: 'buffs', versions: SCOPE_WARLORD,
      producers: ['cast:EncZeal on the unit'] },
  ],
});

// Fail loud on a key no row claims: the checks and F244.3b ask this rather than guessing, and a
// silent `undefined` would let a new control seed the record unclassified.
function abilityOriginRows(key) {
  const rows = ABILITY_KEY_ORIGINS[key];
  if (!rows) {
    throw new Error(`abilityOriginRows: '${key}' has no origin row. Every ability and enchantment `
      + 'key, and every derived ability key, needs one in '
      + 'Calculator/stats_origins.js.');
  }
  return rows;
}

// The phases a positioned write of this key would take, in chain order, with the never-positioned
// origins dropped. An empty list means the key belongs on no record at any rank.
function abilityOriginPhases(key) {
  const phases = [];
  for (const row of abilityOriginRows(key)) {
    const phase = ORIGIN_PHASE[row.origin];
    if (phase && !phases.includes(phase)) phases.push(phase);
  }
  return phases.sort((a, b) => STEP_PHASE_RANK[a] - STEP_PHASE_RANK[b]);
}

// True where the unit's own roster record can carry the key — the one origin F244.3b leaves in the
// seed.
function abilityOriginIsTemplate(key, version) {
  return abilityOriginRows(key)
    .some(row => row.origin === 'template' && row.versions.includes(version));
}

// The origins this key has **in this version**, in table order, or an empty list where the table
// gives it none. A key with no row here is on none of this version's records and reaches no step:
// nothing in this build can carry it, so a caller stating it is stating something the version
// cannot hold. `seedNonStatRecordFields` asks it (F253.1) and names the answer in its halt, so the
// "and here is what the table does offer" half of the message comes off the table rather than a
// hand list. Note this is *not* `abilityOriginPhases`, which drops `nonRecord` and `derived`: a key
// with only a `nonRecord` row is read somewhere in this version and is not the erasure case.
function abilityOriginsInVersion(key, version) {
  return abilityOriginRows(key)
    .filter(row => row.versions.includes(version))
    .map(row => row.origin);
}

// The origins that put the key on **no** record and therefore read the input map directly, so a
// caller stating the key is heard whatever the write rows say: a `nonRecord` key is a global, a
// retort, a research state or a query input, and a `derived` key is a calculator-internal name.
const NON_RECORD_ORIGINS = Object.freeze(['nonRecord', 'derived']);

// The input keys this row's gate reads on the way to its write (F253.2). It is a **dependency
// account, not a trigger list**: some of the entries are alternatives (either Lava Smelter
// control, or the legacy selector) and some are conjuncts (Armorclad needs the Outlander owner
// *and* the research state *and* permanent Mechanical), and satisfying them all is still not
// sufficient — the step's own eligibility terms stand behind them. What the seed asks of it is
// only membership: is this key among the inputs its own write reads at all? An omitted `admits`
// answers that permissively with the row's own key, which is the unaudited default the table's
// introduction describes.
function abilityRowAdmittingKeys(key, row) {
  return row.admits ? row.admits : [key];
}

// Is anything at all reached by a caller stating this key in this version? Three ways yes: the
// template seed carries it, some in-version write row is admitted by the key itself, or an
// in-version row puts it on no record and the input map is read directly. A `false` here is the
// erasure F253.2 halts on — the key has rows, but every one of them is admitted by a *different*
// input, so the statement reaches nothing and the seed would drop it in silence.
function abilityKeyAdmitsOwnWrite(key, version) {
  return abilityOriginRows(key)
    .filter(row => row.versions.includes(version))
    .some(row => row.origin === 'template'
      || NON_RECORD_ORIGINS.includes(row.origin)
      || abilityRowAdmittingKeys(key, row).includes(key));
}

// Which inputs each of this key's in-version writes is reached through, for the halt to name. It
// prints the row's dependency account rather than a promise: an entry there is an input the gate
// reads, not an input that on its own makes the write land. A row reached through no input key at
// all says so, since its gate is the unit's own record.
function abilityAdmissionSummary(key, version) {
  return abilityOriginRows(key)
    .filter(row => row.versions.includes(version))
    .map(row => {
      const admits = abilityRowAdmittingKeys(key, row);
      return `${row.origin} (${row.producers.join(', ')}) reached through `
        + (admits.length ? `input ${admits.map(name => `'${name}'`).join(', ')}`
          : 'no input key — the unit record alone');
    });
}

// The origins a **marked** control's write takes: the card marks the enchantment or condition and
// the write lands in one of the three marked phases (`CLAUDE.md`, the phase table).
const MARKED_WRITE_ORIGINS = Object.freeze(['immunities', 'buffs', 'debuffs']);

// True where a marked write of this key is a **positioned step** in this version rather than a
// bare mention. `seedNonStatRecordFields` asks it (F252.3): the seed carries the innate half, so a
// key the marked half also contributes to must have somewhere else to land, or the mark would be
// dropped in silence. A row whose producers are all `step:` is that somewhere; a `cast:` producer
// is a mention of an engine write no step makes, which is exactly the case the seed may not
// swallow.
function abilityMarkedWriteIsPositioned(key, version) {
  return abilityOriginRows(key).some(row => MARKED_WRITE_ORIGINS.includes(row.origin)
    && row.versions.includes(version)
    && row.producers.length > 0
    && row.producers.every(producer => producer.startsWith('step:')));
}
