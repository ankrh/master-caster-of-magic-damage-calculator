// --- Stat transform steps (R1) ---
// The single mechanism for stat derivation: a phase-tagged sequence of steps over a
// mutable unit record. See SPEC.md, *Stat derivation contract*; completion history is in
// Calculator/HISTORY.md.
//
// One step is one engine write, made at the position the engine makes it. Additive,
// scaling, replacing and short-circuiting effects are all the same shape, because the
// engine makes them all the same way. A step may read any field's *current* value —
// that is what its position means — and the permanent base record through `ctx.base`.
//
// No DOM dependencies; loaded before the combat_*.js and stats*.js sources.

// Returned by a step's apply() to stop the sequence. `EffectiveDefense` step 2 needs it
// (Illusion against a defender without Illusion Immunity returns immediately, so no
// later bonus or immunity applies); nothing in the derivation phases does.
const HALT = Object.freeze({ halt: true });

// Provenance labels for where a write was found, listed in region order. The five permanent-record
// phases, then the engine's five derivation regions, followed by the separate attack-specific
// axis. A phase orders nothing — the per-version execution chain does (stats_manifests.js,
// statChain) — but a chain is authored in non-decreasing phase order, so the two have to agree:
//   template   the record as the unit template ships it, plus the construction patches
//   training   written once, when the city built the unit  (CreateUnit.CAS)
//   immunities the immunities the card marks, in the permanent record before anything tests
//              them. Its entries are the marked immunities whose calc key more than one control
//              can set; a curse an immunity would have refused is declined at its own `debuffs`
//              write rather than stripped here
//   buffs      each beneficial enchantment or condition the card marks, written where the
//              engine's own eligibility test admits it (OLSpell.CAS and the other grant sites),
//              and the permanent writes a recalculation re-makes on every pass
//   debuffs    the same for curses and detrimental conditions, after every buff, so a marked
//              immunity or an identity-changing buff is in place when the debuff's test runs
//   a          precalc, in the binary, opening with the `Units[i] := BaseUnits[i]` copy that
//              publishes the permanent record the five phases above wrote
//   b          precalc, in UnitCalcPre.CAS      (Warlord only)
//   c          magic calc, in the binary
//   d          magic calc, in UnitCalc.CAS      (Warlord only)
//   e          the binary's post-hook tail: the final clamps, the aura pass, Supreme Light
//
// The order within `buffs` and within `debuffs` is an assumed cast order, not a derivation: the
// calculator has no cast history, so each chain declares it (stats_manifests.js) and it is a
// ruling rather than something a source fixes.
//
// `attackSpecific` is not an eleventh derivation phase. It tags steps in the routines that run on
// a disposable copy after derivation, keyed by an incoming attack: Caster.exe's
// GetEffectiveResistance / EffectiveDefense, and the DOS engines' Combat_Effective_Resistance /
// Battle_Unit_Defense_Special. Every engine models the stage as ordered steps; what differs is
// the routine each list transcribes, and each list carries its own version scope below.
//
// Every other phase is an engine region. The two scaffolding phases the migration ran on —
// `tail` (a post-total pass over finished stats) and `warpLate` (CoM 1's post-Warp tail) —
// were deleted at R1 stage 10, when each of their steps moved to the region the map gives it.
const STEP_PHASES = [
  'template', 'training', 'immunities', 'buffs', 'debuffs',
  'a', 'b', 'c', 'd', 'e', 'attackSpecific',
];
const STEP_PHASE_RANK = STEP_PHASES.reduce((rank, phase, i) => (rank[phase] = i, rank), {});

// A **boundary step** is a step that makes no write of its own and marks a position the engine
// crosses. `a:baseCopy` is the only one: it is the recalculation's `Units[i] := BaseUnits[i]`
// copy, and it publishes `ctx.base`. Because it writes nothing, `writes` is empty — the one
// exception `statStep` allows — and `assertStepWrites` then demands that the record be unchanged
// across it. It still reaches the sparse trace and the projections, as the marker between the
// permanent-record phases and the recalculation.
function isBoundaryStep(step) {
  return !!(step && step.boundary === true);
}

// --- Canonical engine-version scope (M9) ---
//
// Phase says *where* in an engine a write happens; scope says *which engines make it at all*.
// `STEP_VERSION_SCOPES` below is the single home for the second fact, for every phase and for
// the separate attackSpecific lists. It is keyed by `phase:id` — the same key the F20 source
// manifests use — because two step objects may share an id when two engines write the same
// effect from different regions (`b:trueLight` is the Warlord CAS block, `c:trueLight` the DOS
// region-c one).
//
// Scope is an upper bound on applicability, not a firing condition. Inside its scope a step
// still asks `when` whether this particular unit/state fires it; outside its scope the engine
// has no such write, so the step must never contribute. That complement is what the checks
// assert (`tools/node_unit_checks.js`, canonical version scope).
//
// Relationship to the three mechanisms that used to carry this fact:
//   `when` predicates       still gate firing *within* scope; a version test inside a
//                           predicate is now a duplicate of the scope entry, not the home.
//   `subgroup`              is a property of a UI *control* (abilities.js, enchantments.js), not
//                           of a step: several controls map to one calcKey
//                           (`discipline`/`disciplineWarlord`), so it can never be per-step. It
//                           stays the authority for control visibility.
//   PROVENANCE `versions=`  states which builds' sources were reviewed for the formula. Every
//                           entry here is initialised from it and the checks assert the two
//                           agree, except for the recorded gaps where the write is evidenced
//                           for fewer builds than it runs in (see the notes below).
//
// Every derivation sequence is filtered through `filterStepsToVersionScope` before it is
// composed, so this table decides membership rather than merely describing it.
const ENGINE_VERSIONS = Object.freeze([
  'mom_1.31', 'mom_cp_1.60.00', 'com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9',
]);

// Named version sets. Every set names its exact members: family labels alone are not a scope.
const SCOPE_ALL = ENGINE_VERSIONS;
const SCOPE_DOS = Object.freeze(['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']);
const SCOPE_MOM = Object.freeze(['mom_1.31', 'mom_cp_1.60.00']);
const SCOPE_MOM_1_31 = Object.freeze(['mom_1.31']);
const SCOPE_MOM_CP = Object.freeze(['mom_cp_1.60.00']);
const SCOPE_MOM_MODERN = Object.freeze([
  'mom_1.31', 'mom_cp_1.60.00', 'com2_1.05.11', 'com2_warlord_1.5.12.9',
]);
const SCOPE_COM1 = Object.freeze(['com_6.08']);
const SCOPE_COM_PLUS = Object.freeze(['com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9']);
// CoM 1 and base CoM2 only: Warlord replaces the effect rather than omitting it.
const SCOPE_COM1_COM2 = Object.freeze(['com_6.08', 'com2_1.05.11']);
const SCOPE_MODERN = Object.freeze(['com2_1.05.11', 'com2_warlord_1.5.12.9']);
const SCOPE_COM2 = Object.freeze(['com2_1.05.11']);
const SCOPE_WARLORD = Object.freeze(['com2_warlord_1.5.12.9']);

// Family readers share the exact-member vocabulary used by step scopes. Validate first so an
// unknown version cannot turn a family check into a silent false and take the wrong engine arm.
function versionInScope(version, scope) {
  if (!ENGINE_VERSIONS.includes(version)) {
    throw new Error(`unknown engine version ${String(version)}; expected one of ${ENGINE_VERSIONS.join(', ')}`);
  }
  return scope.includes(version);
}

function isDOSVersion(version) { return versionInScope(version, SCOPE_DOS); }
function isMoMVersion(version) { return versionInScope(version, SCOPE_MOM); }
function isMoM131Version(version) { return versionInScope(version, SCOPE_MOM_1_31); }
function isMoMCPVersion(version) { return versionInScope(version, SCOPE_MOM_CP); }
function isMoMModernVersion(version) { return versionInScope(version, SCOPE_MOM_MODERN); }
function isCoM1Version(version) { return versionInScope(version, SCOPE_COM1); }
function isCoMPlusVersion(version) { return versionInScope(version, SCOPE_COM_PLUS); }
function isCoM1CoM2Version(version) { return versionInScope(version, SCOPE_COM1_COM2); }
function isModernVersion(version) { return versionInScope(version, SCOPE_MODERN); }
function isBaseCoM2Version(version) { return versionInScope(version, SCOPE_COM2); }
function isWarlordVersion(version) { return versionInScope(version, SCOPE_WARLORD); }

const CAST_STEP_VERSION_SCOPES = Object.freeze({
  'a:constructorBase': SCOPE_DOS,
  'a:dos.constructor.catapultMutation': SCOPE_COM1,
  'a:dos.constructor.abilitiesCopy': Object.freeze(['mom_cp_1.60.00', 'com_6.08']),
  'a:dos.constructor.materialRead': SCOPE_DOS,
  // T07.D. The loadout carriers are written at training rank in every DOS build; the CoM 1-only
  // half is the enchantment bit, which the step itself gates rather than the scope.
  'training:dos.training.loadoutRecord': SCOPE_DOS,
  'c:dos.constructor.weaponPresence': SCOPE_DOS,
  'c:dos.hp.template': SCOPE_DOS,
  'c:dos.hp.blackChannels': SCOPE_DOS,
  'c:dos.hp.lionheart': SCOPE_DOS,
  'c:dos.hp.level': SCOPE_DOS,
  'c:dos.hp.charmOfLife': SCOPE_DOS,
  'c:dos.hp.extraHits': SCOPE_DOS,
  'c:bloodLust:persistentMutation': SCOPE_COM1,
  'buffs:bloodLust:cast': SCOPE_COM1,
  'c:animated:race': SCOPE_COM1,
  'c:holyWeapon:fantasticMagic': SCOPE_MODERN,
  'c:destiny:permanent:destiny': SCOPE_MODERN,
  'c:destiny:permanent:destiny:supernatural': SCOPE_MODERN,
  'c:destiny:permanent:experience': SCOPE_MODERN,
  'c:destiny:permanent:destiny:level': SCOPE_MODERN,
  'buffs:spiritLink:overlandSource': SCOPE_WARLORD,
  'buffs:destiny:overlandSource': SCOPE_MODERN,
  // C11.M. Transmute Equipment's overland cast takes the same generic store as the two above —
  // `spells.ini` [264] is `CastingLocation=1` — and the record is Warlord's own.
  'buffs:transmuteEquipment:overlandSource': SCOPE_WARLORD,
  'buffs:vampirism:overlandSource': SCOPE_WARLORD,
  'debuffs:rust:combatSource': SCOPE_WARLORD,
  'debuffs:mislead:combatSource': SCOPE_MODERN,
  'debuffs:hierophany:combatSource': SCOPE_WARLORD,
  'debuffs:soulFlay:combatSource': SCOPE_WARLORD,
  'buffs:apotheosis:clear:EncHeroism': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncHolyWeapon': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncHolyArmor': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncFlameBlade': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncCCBreath': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncCCFlight': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncCCArmor': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncOrihalcon': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncAnimated': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncMithril': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncAdamant': SCOPE_MODERN,
  'buffs:apotheosis:clear:EncMagic': SCOPE_MODERN,
  'buffs:apotheosis:experience': SCOPE_MODERN,
  'buffs:apotheosis:level': SCOPE_MODERN,
  'buffs:spiritLink:script:clearOverlandSource': SCOPE_WARLORD,
  'buffs:spiritLink:script:persistentSource': SCOPE_WARLORD,
  'buffs:spiritLink:script:resistance': SCOPE_WARLORD,
  'buffs:spiritLink:script:sapiens': SCOPE_WARLORD,
  'buffs:spiritLink:script:fantastic': SCOPE_WARLORD,
  'buffs:spiritLink:script:level': SCOPE_WARLORD,
  'buffs:vampirism:script:clearOverlandSource': SCOPE_WARLORD,
  'buffs:vampirism:script:persistentSource': SCOPE_WARLORD,
  // C12.M. [229]'s overland arm and region-c block above are the shared binary's, so they are
  // SCOPE_MODERN; Rebuild [338] is Warlord's record alone.
  'buffs:rebuild:overlandSource': SCOPE_WARLORD,
  'buffs:rebuild:script:clearOverlandSource': SCOPE_WARLORD,
  'buffs:rebuild:script:persistentSource': SCOPE_WARLORD,
  'buffs:rebuild:script:mechanical': SCOPE_WARLORD,
  'buffs:rebuild:script:attack': SCOPE_WARLORD,
  'buffs:rebuild:script:defense': SCOPE_WARLORD,
  'buffs:rebuild:script:armorPiercing': SCOPE_WARLORD,
  'buffs:rebuild:script:illusionImmunity': SCOPE_WARLORD,
  'buffs:rebuild:script:deathImmunity': SCOPE_WARLORD,
  'template:dos.load.typeImportAndClears': SCOPE_DOS,
  'template:dos.load.poisonRiderFields': SCOPE_DOS,
  'template:dos.load.regularDamage': SCOPE_DOS,
  'template:dos.load.currentMana': SCOPE_DOS,
  'a:dos.constructor.itemLandLinkClear': SCOPE_COM1,
  'a:modern.recalculate.baseCopyAndMerge': SCOPE_MODERN,
  // T07.M. These twelve cast steps all existed already and all ran already; what they had never
  // done is reach the canonical version-scope sweep, because that sweep states
  // `level: 'elite', weapon: 'magic', armor: 'orihalcon'` on every unit type it visits and the
  // stated loadout forced whole-run fallback until this row admitted it. So they are classified
  // here rather than changed.
  //
  // `CombatSummonUnit`'s permanent Fantastic/realm-race write, made before the recalculation it
  // precedes, and the modern fresh-combat transition boundary either side of it.
  'a:modern.combatSummon.identity': SCOPE_MODERN,
  // The fresh-combat transition runs only where an overland cast was requested, which is the
  // three Warlord overland spells, and the scope matches each routine's own PROVENANCE exactly.
  // C09.b.M widens these two from Warlord to both modern builds. They were Warlord-scoped
  // because Warlord shipped the only overland casts, so only a Warlord run ever made the
  // overland-to-combat transition. Endurance is `spells.ini` [123] `CastingLocation=1` in base
  // CoM2 as well, so a base CoM2 card marking it now opens overland and transitions too. The
  // steps themselves are unchanged; what changed is which builds can reach them.
  'a:modern.enterCombat': SCOPE_MODERN,
  'a:modern.enterCombat.context': SCOPE_MODERN,
  // Rust's nine permanent aggregate clears (`rustPermanentClearSteps`, `cast_execution.js`).
  // Rust is a Warlord cast, so the clears are Warlord's alone.
  'debuffs:rust:clear:EncMagic': SCOPE_WARLORD,
  'debuffs:rust:clear:EncMithril': SCOPE_WARLORD,
  'debuffs:rust:clear:EncAdamant': SCOPE_WARLORD,
  'debuffs:rust:clear:EncOrihalcon': SCOPE_WARLORD,
  'debuffs:rust:clear:EncTransmuteEquipment': SCOPE_WARLORD,
  'debuffs:rust:clear:EncResistElements': SCOPE_WARLORD,
  'debuffs:rust:clear:EncElementalArmor': SCOPE_WARLORD,
  'debuffs:rust:clear:EncFlameBlade': SCOPE_WARLORD,
  'debuffs:rust:clear:EncGuardianWind': SCOPE_WARLORD,
  'a:holyWeapon:constructorReset': SCOPE_DOS,
  'c:holyWeapon:melee': SCOPE_DOS,
  'c:holyArms:battleGrant': SCOPE_DOS,
  'c:holyArms:modernGrant': SCOPE_MODERN,
  'c:holyWeapon:secondary': SCOPE_DOS,
  'c:holyWeapon:weapon': SCOPE_DOS,
  'c:fantastic:weapon': SCOPE_DOS,
  'c:toHitNormalize:secondary': Object.freeze(['mom_cp_1.60.00', 'com_6.08']),
  'c:toHitNormalize:melee': Object.freeze(['mom_cp_1.60.00', 'com_6.08']),
  'c:toHitNormalize:common': Object.freeze(['mom_cp_1.60.00', 'com_6.08']),
  'c:toHitNormalize:absentSecondary': Object.freeze(['mom_cp_1.60.00', 'com_6.08']),
  'buffs:holyWeapon:overlandSource': SCOPE_DOS,
  'buffs:holyWeapon:combatSource': SCOPE_MODERN,
  'buffs:bloodLust:overlandSource': SCOPE_COM2,
  'buffs:bloodLust:frenzyCombatSource': SCOPE_WARLORD,
  'buffs:revenant:combatSource': SCOPE_WARLORD,
  'c:bloodLust:baseUndead': SCOPE_COM2,
  'c:bloodLust:currentUndead': SCOPE_COM2,
  'd:bloodLust:frenzyAlias': SCOPE_WARLORD,
  'd:bloodLust:frenzyNoHeal': SCOPE_WARLORD,
});

const STEP_VERSION_SCOPES = Object.freeze({
  'buffs:teleporting:cast': SCOPE_WARLORD,
  'a:dos.constructor.mutationRead': SCOPE_DOS,
  ...CAST_STEP_VERSION_SCOPES,
  // --- template: the record the unit template ships, plus the construction patches ---
  'template:baseHitChance': SCOPE_MODERN,
  'template:baseThresholds': SCOPE_ALL,
  // Only the persistent half of CoM 1's Construct Catapult construction is a `template` step: the
  // identity conversion moved to `a:constructCatapult` in F267.1, because it writes the battle
  // unit rather than `_UNITS[]`.
  'template:constructCatapult:weapon': SCOPE_COM1,
  'template:stat:base': SCOPE_ALL,
  'template:zombies:toBlock': SCOPE_COM1,
  // --- training: permanent writes made when the city built the unit ---
  // The three persistent loadout/veterancy fields every engine reads back. Only Warlord's writer
  // is reconstructed (`CreateUnit.CAS`); the other four builds' positions are deduced, which is
  // what their `DEDUCED_POSITIONS` rows say (`stats_manifests.js`).
  'training:weaponQuality': SCOPE_ALL,
  'training:armorQuality': SCOPE_COM_PLUS,
  'training:veterancy': SCOPE_ALL,
  'training:altarOfTheMoon': SCOPE_WARLORD,
  'training:altarOfTheSun:figures': SCOPE_WARLORD,
  'training:altarOfTheSun:holyMother': SCOPE_WARLORD,
  'training:alumniOfAcademy:figures': SCOPE_WARLORD,
  'training:armorclad': SCOPE_WARLORD,
  'training:artificer': SCOPE_WARLORD,
  'training:dragonMound': SCOPE_WARLORD,
  'training:energyCannon': SCOPE_WARLORD,
  'training:lavaSmelter:weaponImmunity': SCOPE_WARLORD,
  'training:lavaSmelter:missileImmunity': SCOPE_WARLORD,
  'training:lavaSmelter:resistElementsAlias': SCOPE_WARLORD,
  'training:lavaSmelter:elementalProtection': SCOPE_WARLORD,
  'training:lavaSmelter:flameBlade': SCOPE_WARLORD,
  'training:lightningBlade:breath': SCOPE_WARLORD,
  'training:ludusAgoge': SCOPE_WARLORD,
  'training:magitekScience': SCOPE_WARLORD,
  'training:malnourished': SCOPE_WARLORD,
  'training:militaryDrilling': SCOPE_WARLORD,
  'training:militaryWorkshop': SCOPE_WARLORD,
  'training:motherFungus': SCOPE_WARLORD,
  'training:naturalSelection:coal': SCOPE_WARLORD,
  'training:naturalSelection:iron': SCOPE_WARLORD,
  'training:naturalSelection:nightshade': SCOPE_WARLORD,
  'training:naturalSelection:powerMinerals': SCOPE_WARLORD,
  'training:naturalSelection:wildGame': SCOPE_WARLORD,
  'training:naturalSelection:wildGame:forester': SCOPE_WARLORD,
  'training:pillarOfFaith': SCOPE_WARLORD,
  'training:pillarOfFaith:lucky': SCOPE_WARLORD,
  'training:powerEngine': SCOPE_WARLORD,
  'training:poolOfRepentance': SCOPE_WARLORD,
  'training:sanctaBasilica': SCOPE_WARLORD,
  'training:survivalInstinctToBlock': SCOPE_WARLORD,
  'training:temporalDrive': SCOPE_WARLORD,
  // --- immunities: the immunities the card marks, written before anything tests them. The two
  // keys here are the ones more than one control can set, so the record is the only place their
  // combined value can stand at a rank; every other marked immunity has a single control and rides
  // the template seed. The artificial curse strip that used to be this phase's one entry is gone:
  // a curse is refused at its own `debuffs` write now (F244.3b).
  'immunities:magicImmunity:marked': SCOPE_ALL,
  // --- buffs: beneficial permanent writes made when the spell landed, and the per-pass ones ---
  'buffs:destiny': SCOPE_MODERN,
  'buffs:destiny:supernatural': SCOPE_MODERN,
  'buffs:destiny:level': SCOPE_MODERN,
  'buffs:rebuild': SCOPE_WARLORD,
  // The cast's own write, ahead of the stat package it admits (`permanentCastFlagSteps`,
  // `stats_identity.js`). Seven are `buffs`-origin record keys with no `template` row, so the seed
  // cannot carry them; `discipline` carries a value rather than a flag and is scoped to the two
  // builds whose control offers it. `invisibility` is the eighth and the odd one — it *has* a
  // `template` row, because it is a dual-source calc key, and F252.3 gave the
  // marked half this rank when the seed stopped reading the merged map.
  'buffs:discipline:cast': SCOPE_MODERN,
  'buffs:haste:cast': SCOPE_ALL,
  'buffs:rebuild:cast': SCOPE_WARLORD,
  'buffs:vampirism:undeadCast': SCOPE_WARLORD,
  'buffs:revenant:undeadCast': SCOPE_WARLORD,
  // C01.D. MoM's alone: CoM 1 renamed the 0x40000000 slot to Shadow Attack (`unitcalc.c`:61-62),
  // so that build has no Righteousness to write and its control is hidden.
  'buffs:righteousness:cast': SCOPE_MOM,
  // C04.D. MoM's alone for the complementary reason: CoM 1 holds Animated in the 0x10 slot
  // (`unitcalc.c`:32-33) and the modern engines allocate no Black Channels flag, so that build
  // has no Black Channels to write and the control is hidden outside these two.
  'buffs:blackChannels:cast': SCOPE_MOM,
  'buffs:blackChannels:cast:undead': SCOPE_MOM,
  // The Transmute Equipment cast's two writes (F256.2): the permanent flag, and the non-hero
  // arm's material re-equip. Warlord's alone — base CoM2's script set has no such spell.
  'buffs:transmuteEquipment:cast': SCOPE_WARLORD,
  'buffs:transmuteEquipment:materials': SCOPE_WARLORD,
  // C11.M. Insulation's carrier write. `spells.ini` [252] is Warlord's own record — base CoM2
  // has no such spell and `MASTER.CAS` alone defines `EncInsulation = 76` — so the cast carrier
  // is Warlord-scoped exactly as `b:insulation`, the block that reads it, already is.
  'buffs:insulation:cast': SCOPE_WARLORD,
  // C14.a. The three offensive carriers; `spells.ini` [253], [255] and [280] are Warlord's own
  // records, as the blocks that read them (`b:berserkWarlord`, `d:shadowStrike:thrown`,
  // `d:blazeOfGlory`) already are.
  'buffs:shadowStrike:cast': SCOPE_WARLORD,
  'buffs:blazeOfGlory:cast': SCOPE_WARLORD,
  'buffs:berserkWarlord:cast': SCOPE_WARLORD,
  // C14.b. [240], [244] and [246] are Warlord's own records, as `d:zeal`, `d:venom` and
  // `d:colossalStrength`, the blocks that read them, are.
  'buffs:zeal:cast': SCOPE_WARLORD,
  'buffs:venom:cast': SCOPE_WARLORD,
  'buffs:colossalStrength:cast': SCOPE_WARLORD,
  // C15. [278] is Warlord's own record, as `b:divineProtection`, the block that reads it, is.
  'buffs:divineProtection:cast': SCOPE_WARLORD,
  // C04.M. [93] is both modern builds' record; the DOS mutation byte is C04.D's.
  'buffs:ccDefense:cast': SCOPE_MODERN,
  'buffs:ccFireBreath:cast': SCOPE_MODERN,
  'buffs:ccFlight:cast': SCOPE_MODERN,
  'buffs:spellLock:cast': SCOPE_COM_PLUS,
  'buffs:bless:cast': SCOPE_ALL,
  'buffs:holyArmor:cast': SCOPE_ALL,
  'buffs:invulnerability:cast': SCOPE_ALL,
  // C09.a.D / C09.a.M. The physical armor/strength casts. Iron Skin's carrier is every build's —
  // `UE_IRON_SKIN` on the three DOS engines and `EncIronSkin` on the two modern ones — while
  // Stone Skin and Giant Strength are compiled into the two MoM builds alone, CoM 1 having
  // reused both slots and the modern engine having neither block.
  'buffs:ironSkin:cast': SCOPE_ALL,
  'buffs:stoneSkin:cast': SCOPE_MOM,
  'buffs:giantStrength:cast': SCOPE_MOM,
  // C09.b.D / C09.b.M. The figure-dependent life buffs. Both carriers are every build's —
  // `UE_LION_HEART` and `UE_ENDURANCE` on the three DOS engines, `EncLionheart` and
  // `EncEndurance` on the two modern ones. What differs is the compiled *stat* block: MoM has
  // none for Endurance (`defense += 2` is com1:0x8F439 alone), its only consumer of the bit
  // being movement at 131:0x9860E, which this calculator does not model. That is why this pair
  // of rows is scoped and the carrier map is not.
  'buffs:lionheart:cast': SCOPE_ALL,
  'buffs:endurance:cast': SCOPE_COM_PLUS,
  // C09.c.D / C09.c.M. Land Linking is CoM 1's and the two modern builds', and unlike the pair
  // above the narrowing is about who owns the *slot*: CoM 1 renamed 0x80 from Path Finding, so
  // MoM holds no Land Link carrier at all rather than merely compiling no block for one.
  'buffs:landLinking:cast': SCOPE_COM_PLUS,
  // C05.a.D / C05.a.M. Animate Dead is scoped for Land Linking's reason: bit 0x10 is Black
  // Channels on the two MoM builds, a different effect rather than an uncompiled block, so MoM
  // holds no Animate Dead carrier for a cast to write.
  'buffs:animated:cast': SCOPE_COM_PLUS,
  // C05.b.M. Raise Dead's carrier is narrower than Animate Dead's: `EncNoHeal` exists in the two
  // modern builds only. CoM 1's resurrection writes `bu->race` directly (`training:raiseDead`), and
  // MoM's writer is not located at all (C05.d.D).
  'buffs:raiseDead:cast': SCOPE_MODERN,
  'c:invulnerability:weaponImmunity': SCOPE_DOS,
  'buffs:invisibility:cast': SCOPE_ALL,
  'buffs:resistMagic:cast': SCOPE_ALL,
  'buffs:resistElements:cast': SCOPE_ALL,
  'buffs:elementalArmor:cast': SCOPE_ALL,
  'buffs:trueSight:cast': SCOPE_ALL,
  'buffs:spiritLink': SCOPE_WARLORD,
  'buffs:spiritLink:sapiens': SCOPE_WARLORD,
  'buffs:spiritLink:fantastic': SCOPE_WARLORD,
  'buffs:spiritLink:level': SCOPE_WARLORD,
  // --- debuffs: the same for curses and detrimental conditions ---
  'debuffs:rust:material': SCOPE_WARLORD,
  // The nine curse flags an immunity can refuse, each the cast's own permanent write, gated on the
  // immunities standing on the record at this phase (`curseCastSteps`, `stats_identity.js`).
  // `nausea` is Warlord's alone. Its backing record is Conjuring Pact [343],
  // EnchantmentID 94 (`spells.ini`); UnitCalcPre.CAS reads the base combat flag.
  // This cast step is still a synthetic permanent carrier pending C13 migration.
  'debuffs:blackSleep:cast': SCOPE_ALL,
  'debuffs:mindStorm:cast': SCOPE_ALL,
  'debuffs:nausea:cast': SCOPE_WARLORD,
  'debuffs:shatter:cast': SCOPE_ALL,
  'debuffs:vertigo:cast': SCOPE_ALL,
  'debuffs:warpAttack:cast': SCOPE_ALL,
  'debuffs:warpDefense:cast': SCOPE_ALL,
  'debuffs:warpResist:cast': SCOPE_ALL,
  'debuffs:weakness:cast': SCOPE_ALL,
  // --- a: precalc, in the binary ---
  // The head of the region in every engine: the copy that seeds the calculated record from the
  // permanent one. It is a boundary step, so it writes nothing and publishes `ctx.base`.
  'a:baseCopy': SCOPE_ALL,
  // Chaos Channels Fire Breath is region `a` in `Caster.exe` alone: its block is
  // $00599EE8..$00599FA8, ahead of the UnitCalcPre hook at $0059A002. The DOS builds put the
  // same effect inside `BU_Apply_Specials` (131:0x8F720, com1:0x8F474), one block past the
  // demon wings the chains already carry in region `c`, so both of its halves are
  // `c:chaosChannels:fireBreath*` there (F103).
  'a:chaosChannels:fireBreath': SCOPE_MODERN,
  'a:holyBonus': SCOPE_DOS,
  'a:chosen': SCOPE_MODERN,
  'a:combatSummoned': SCOPE_MODERN,
  'a:combatSummoned:realm': SCOPE_MODERN,
  'a:constructCatapult': SCOPE_COM1,
  'a:summonBranch': SCOPE_COM1,
  'a:chaosChannels:fireBreath:race': SCOPE_MODERN,
  'a:resistanceToAll': SCOPE_DOS,
  // --- b: precalc, in UnitCalcPre.CAS ---
  'b:battleArmor': SCOPE_WARLORD,
  'b:berserkWarlord': SCOPE_WARLORD,
  'b:bombsGrenades': SCOPE_WARLORD,
  'b:nausea': SCOPE_WARLORD,
  'b:disheartenProphecy': SCOPE_WARLORD,
  'b:divineProtection': SCOPE_WARLORD,
  'b:eternalNight:poorVision': SCOPE_WARLORD,
  'b:eyeOfHeaven': SCOPE_WARLORD,
  'b:fieryFury': SCOPE_WARLORD,
  'b:goblinPox': SCOPE_WARLORD,
  'b:godsPlayDices': SCOPE_WARLORD,
  'b:innerPower:mountaineer': SCOPE_WARLORD,
  'b:revenant:deathTouch': SCOPE_WARLORD,
  'b:greatUnbinding': SCOPE_WARLORD,
  'b:insulation': SCOPE_WARLORD,
  'b:fieryFury:firstStrike': SCOPE_WARLORD,
  'b:fieryFury:race': SCOPE_WARLORD,
  'b:marionetteChanneler': SCOPE_WARLORD,
  'b:luckyStar': SCOPE_WARLORD,
  'b:magitekEngine': SCOPE_WARLORD,
  'b:marionette:ascensionRangedType': SCOPE_WARLORD,
  'b:marionette:ascension:armorPiercing': SCOPE_WARLORD,
  'b:marionette:ascension:bless': SCOPE_WARLORD,
  'b:marionette:ascension:bloodSucker': SCOPE_WARLORD,
  'b:marionette:ascension:counterImmunity': SCOPE_WARLORD,
  'b:marionette:ascension:createUndead': SCOPE_WARLORD,
  'b:marionette:ascension:destruction': SCOPE_WARLORD,
  'b:marionette:ascension:exorcise': SCOPE_WARLORD,
  'b:marionette:ascension:healingAura': SCOPE_WARLORD,
  'b:marionette:ascension:illusion': SCOPE_WARLORD,
  'b:marionette:ascension:invisibility': SCOPE_WARLORD,
  'b:marionette:ascension:lifeSteal': SCOPE_WARLORD,
  'b:marionette:ascension:poison': SCOPE_WARLORD,
  'b:marionette:ascension:regeneration': SCOPE_WARLORD,
  'b:marionette:ascension:stoningTouch': SCOPE_WARLORD,
  'b:marionette:ascension:wallCrusher': SCOPE_WARLORD,
  'b:marionette:books:coldImmunity': SCOPE_WARLORD,
  'b:marionette:books:deathImmunity': SCOPE_WARLORD,
  'b:marionette:books:fireImmunity': SCOPE_WARLORD,
  'b:marionette:books:firstStrike': SCOPE_WARLORD,
  'b:marionette:books:forester': SCOPE_WARLORD,
  'b:marionette:books:healer': SCOPE_WARLORD,
  'b:marionette:books:illusionImmunity': SCOPE_WARLORD,
  'b:marionette:books:largeShield': SCOPE_WARLORD,
  'b:marionette:books:lightningResist': SCOPE_WARLORD,
  'b:marionette:books:lucky': SCOPE_WARLORD,
  'b:marionette:books:missileImmunity': SCOPE_WARLORD,
  'b:marionette:books:mountaineer': SCOPE_WARLORD,
  'b:marionette:books:poisonImmunity': SCOPE_WARLORD,
  'b:marionette:books:resistMagic': SCOPE_WARLORD,
  'b:marionette:books:stoningImmunity': SCOPE_WARLORD,
  'b:marionette:books:weaponImmunity': SCOPE_WARLORD,
  'b:marionette:rangedType': SCOPE_WARLORD,
  'b:marionette:stats': SCOPE_WARLORD,
  'b:marionette:spellLock': SCOPE_WARLORD,
  'b:marionette:strayedPackage': SCOPE_WARLORD,
  // `UnitCalcPre.CAS`'s `: Hero augmentation effect of transmute equipment spell :` block. It was
  // `b:marionette:strayedTransmute` until F256.2, when the cast got a control and the block became
  // reachable by a hero carrying no Marionette branch at all; the block's own gate never named the
  // branch, so the Marionette-flavoured id and source label had become wrong on the card.
  'b:transmuteEquipment:heroAugment': SCOPE_WARLORD,
  'b:natureLink': SCOPE_WARLORD,
  'training:sanctaBasilica:monksSanctify': SCOPE_WARLORD,
  'training:sanctaBasilica:monksExorcise': SCOPE_WARLORD,
  'training:sanctaBasilica:inquisitorsSanctify': SCOPE_WARLORD,
  'training:sanctaBasilica:inquisitorsExorcise': SCOPE_WARLORD,
  'training:sanctaBasilica:crusadersLucky': SCOPE_WARLORD,
  'training:sanctaBasilica:paladinsMagicImmunity': SCOPE_WARLORD,
  'buffs:sanctify:overlandSource': SCOPE_WARLORD,
  'a:modernEnchantmentMerge': SCOPE_MODERN,
  'a:golem:resistElements': SCOPE_COM_PLUS,
  'c:modernEquipmentEnchantmentMerge': SCOPE_MODERN,
  'buffs:fear:combatSource': SCOPE_MODERN,
  'buffs:immolation:combatSource': SCOPE_MODERN,
  'c:fear:enchantment': SCOPE_MODERN,
  'c:immolation:enchantment': SCOPE_MODERN,
  // C01.M.b. The modern Invisibility flag onto the ability field; the DOS cast keeps its scalar.
  'c:invisibility:enchantment': SCOPE_MODERN,
  // C01.M.c. The modern Magic Immunity flag onto the ability field; the DOS cast keeps its scalar.
  'c:magicImmunity:enchantment': SCOPE_MODERN,
  'c:immolation:coldImmunity': SCOPE_MODERN,
  'b:sanctify': SCOPE_WARLORD,
  'b:sanctify:fantastic': SCOPE_WARLORD,
  'd:sanctify:lateRace': SCOPE_WARLORD,
  'b:outlanderBallisticsTraining': SCOPE_WARLORD,
  'b:outlanderRadio': SCOPE_WARLORD,
  'b:outlanderXenopsychology': SCOPE_WARLORD,
  'b:outlanderXenoveterinary': SCOPE_WARLORD,
  'b:plague': SCOPE_WARLORD,
  'b:prayer': SCOPE_WARLORD,
  'b:rally': SCOPE_WARLORD,
  'b:rebuild': SCOPE_WARLORD,
  'b:soulFlay': SCOPE_WARLORD,
  'b:spiritLink': SCOPE_WARLORD,
  'b:tactician': SCOPE_WARLORD,
  'b:trueLight': SCOPE_WARLORD,
  'b:upgradedExplosive:fireBreath': SCOPE_WARLORD,
  'b:upgradedExplosive:ranged': SCOPE_WARLORD,
  'b:uphillBattle': SCOPE_WARLORD,
  'b:wallOfFire:garrison': SCOPE_WARLORD,
  // --- c: magic calc, in the binary ---
  'c:animated': SCOPE_COM_PLUS,
  'c:badMoon': SCOPE_MODERN,
  // CoM 1 compiles its own Bad Moon block (com1:0x90374) with a different magnitude and no unit
  // gate at all, at a different rank, so it is a separate step rather than a version predicate
  // inside the modern one.
  'c:badMoon:coM1': SCOPE_COM1,
  'c:berserk': SCOPE_MOM,
  'c:blackChannels': SCOPE_MOM,
  'c:blackPrayer': SCOPE_ALL,
  'c:blazingEyes': SCOPE_MODERN,
  'c:blazingMarch': SCOPE_COM_PLUS,
  'c:blackChannels:race': SCOPE_MOM,
  'c:bloodLust': SCOPE_COM1_COM2,
  'c:breakthrough:combatSummoned': SCOPE_MODERN,
  'c:breakthrough:noncorporeal': SCOPE_MODERN,
  'c:breakthrough:normal': SCOPE_MODERN,
  'c:chaosChannels:armor': SCOPE_ALL,
  'c:chaosChannels:fireBreath': SCOPE_DOS,
  // 1.31 alone passes the mutations byte to the recompute's second `BU_Apply_Specials` call,
  // so it alone re-assigns the shared slot there (F106). The call is 131:0x90A1D; the address
  // and the resulting chain position are carried beside the chain entry in stats_manifests.js.
  'c:chaosChannels:fireBreath:recompute': SCOPE_MOM_1_31,
  'c:chaosChannels:armor:race': SCOPE_ALL,
  'c:chaosChannels:fireBreath:race': SCOPE_DOS,
  'c:chaosChannels:flight': SCOPE_ALL,
  'c:chaosSurge': SCOPE_ALL,
  'c:charmOfLife': SCOPE_ALL,
  'c:darkForce': SCOPE_MODERN,
  'c:darkness': SCOPE_ALL,
  'c:destiny': SCOPE_MODERN,
  'c:discipline': SCOPE_MODERN,
  'c:discipline:negateFirstStrike': SCOPE_MODERN,
  'c:divineBarrierAura': SCOPE_COM1,
  'c:endurance': SCOPE_COM_PLUS,
  'c:eternalNight:enemyResistance': SCOPE_COM_PLUS,
  'training:transmuteEquipment:materialGrant': SCOPE_WARLORD,
  'training:glider:guardianWind': SCOPE_WARLORD,
  'b:marionette:transmuteEquipment': SCOPE_WARLORD,
  'c:flameBlade': SCOPE_ALL,
  'c:guardianWind:enchantment': SCOPE_ALL,
  'd:guardianWind:permanent': SCOPE_WARLORD,
  'buffs:flameBlade:cast': SCOPE_ALL,
  'immunities:guardianWind:cast': SCOPE_ALL,
  // C08.M. Fiery Fury is Warlord's own spell record and has no counterpart in the other four
  // builds, so its cast carrier is Warlord-scoped where the blade/wind pair above is not.
  'buffs:fieryFury:cast': SCOPE_WARLORD,
  'c:focusMagic': SCOPE_COM_PLUS,
  'buffs:focusMagic:cast': SCOPE_COM_PLUS,
  'buffs:mysticSurge:cast': SCOPE_COM_PLUS,
  'buffs:mysticSurge:script:noHeal': SCOPE_COM2,
  'buffs:mysticSurge:script:transmute': SCOPE_WARLORD,
  'c:giantStrength': SCOPE_MOM,
  'c:goodMoon': SCOPE_MODERN,
  'c:guardian': SCOPE_COM_PLUS,
  'c:guidingBeaconAura': SCOPE_COM1,
  'c:heavenlyLight': SCOPE_COM_PLUS,
  'c:highPrayer': SCOPE_ALL,
  'c:holyArmor': SCOPE_ALL,
  'c:holyWeapon': SCOPE_ALL,
  'c:innerPower': SCOPE_MODERN,
  'c:ironSkin': SCOPE_ALL,
  'c:landLinking:terrainAbilities': SCOPE_WARLORD,
  'c:landLinking': SCOPE_COM_PLUS,
  'c:level': SCOPE_ALL,
  'c:level:fantastic': SCOPE_MODERN,
  'c:lionheart': SCOPE_ALL,
  'c:lucky': SCOPE_ALL,
  'c:metalFires': SCOPE_MOM,
  'c:mindStorm': SCOPE_ALL,
  'c:mysticSurge': SCOPE_COM_PLUS,
  'c:natureConjunction': SCOPE_MODERN,
  // CoM 1's own block (com1:0x90306, entered from 0x90397): +2 Resistance and Defense only, a
  // live `bu->race` test rather than the modern permanent `B.Fantastic`, and a Death exclusion
  // the modern block does not have.
  'c:natureConjunction:coM1': SCOPE_COM1,
  // Wider than PROVENANCE[nodeAura] (Caster.exe only): apply() carries an explicit `!isCoM2`
  // DOS branch for the same +2 package and the node-aura control exists in every version.
  'c:nodeAura': SCOPE_ALL,
  'c:orihalcon': SCOPE_COM_PLUS,
  'c:prayer': SCOPE_ALL,
  'c:mysticSurge:race': SCOPE_COM1,
  'c:noHealConversion': SCOPE_MODERN,
  'training:raiseDead': SCOPE_COM1,
  'c:realmWard': SCOPE_COM1,
  'c:reinforceMagic': SCOPE_MODERN,
  'c:shatter': SCOPE_ALL,
  'c:soulLinkerAura': SCOPE_COM1,
  'c:spellWard': SCOPE_MODERN,
  'c:stoneSkin': SCOPE_MOM,
  'c:supremeLight': SCOPE_COM1,
  // Wider than PROVENANCE[survivalInstinct] (Caster.exe only): survivalInstinctActiveForUnit
  // gates the effect to CoM+ and PROVENANCE[survivalInstinctEligibility] covers com_6.08.
  'c:survivalInstinct': SCOPE_COM_PLUS,
  // One id for all three CoM engines: the chains place it after Realm Ward in CoM 1 and last in
  // region `c` in CoM2/Warlord, which is the whole of the difference. It is sourced on
  // PROVENANCE[tactician:heroDynamic] / PROVENANCE[tactician:nonheroDynamic], which cover
  // com_6.08 too.
  'c:tactician': SCOPE_COM_PLUS,
  // The DOS half of True Light. PROVENANCE[trueLight] cites only the Warlord CAS block, which
  // is the separate `b:trueLight` step; the MoM region-c block has no citation yet.
  'c:trueLight': SCOPE_MOM,
  // True Sight's Illusion Immunity write. Every engine makes it in region `c`; Warlord's
  // `d:trueSight` is its separate script write of ranged To Hit, and the two share a citation.
  'c:trueSight': SCOPE_ALL,
  'c:undead': SCOPE_ALL,
  // C01.M.c. The modern Undead block's immunity writes on the calculated record; the DOS
  // builds' Undead immunities stay with `applyUndeadImmunities` (`combat_effects.js`).
  'c:undead:immunities': SCOPE_MODERN,
  'c:warpAttack': SCOPE_ALL,
  'c:warpDefense': SCOPE_ALL,
  'c:warpResist': SCOPE_ALL,
  'c:vertigo': SCOPE_ALL,
  'c:warpReality': SCOPE_ALL,
  'c:weakness': SCOPE_ALL,
  'c:weapon': SCOPE_ALL,
  // --- d: magic calc, in UnitCalc.CAS ---
  'd:beatOfSwiftness': SCOPE_WARLORD,
  'd:angelicGuardians': SCOPE_WARLORD,
  'd:blazeOfGlory': SCOPE_WARLORD,
  'd:energyCannonThreshold': SCOPE_WARLORD,
  'd:eyeOfHeaven:enemyGaze': SCOPE_WARLORD,
  'd:hurricane': SCOPE_WARLORD,
  'd:temporalTwist': SCOPE_WARLORD,
  'd:trueSight': SCOPE_WARLORD,
  'd:colossalStrength': SCOPE_WARLORD,
  'd:favoredTerrain': SCOPE_WARLORD,
  'd:tactician:strikeFlags': SCOPE_WARLORD,
  'd:hillfort': SCOPE_WARLORD,
  'd:fortification': SCOPE_WARLORD,
  'd:flameBlade': SCOPE_WARLORD,
  'd:hierophany': SCOPE_WARLORD,
  'd:hierophany:immunities': SCOPE_WARLORD,
  'd:hierophany:abilityStrip': SCOPE_WARLORD,
  'd:spiritLink': SCOPE_WARLORD,
  'd:mechanicalExpert': SCOPE_WARLORD,
  'd:nightGoblinsNightVision': SCOPE_WARLORD,
  'd:energyWeaponry': SCOPE_WARLORD,
  'd:pneumaField': SCOPE_WARLORD,
  'd:psychoForce': SCOPE_WARLORD,
  'd:rust': SCOPE_WARLORD,
  'd:shadowStrike:thrown': SCOPE_WARLORD,
  'd:vampirism:transfer': SCOPE_WARLORD,
  'd:vampirism:createUndead': SCOPE_WARLORD,
  'd:vampirism:undead': SCOPE_WARLORD,
  'd:vampirism:bloodSucker': SCOPE_WARLORD,
  'd:vampirism:sourceReset': SCOPE_WARLORD,
  'd:venom': SCOPE_WARLORD,
  'd:zeal': SCOPE_WARLORD,
  'd:weakness': SCOPE_WARLORD,
  // --- e: the binary's post-hook tail ---
  'e:clamp': SCOPE_ALL,
  'e:dosClamp': SCOPE_DOS,
  'e:modernClampCommon': SCOPE_MODERN,
  'e:modern:nativeRecordProjection': SCOPE_MODERN,
  'e:divineBarrierAura': SCOPE_MODERN,
  'e:guidingBeaconAura': SCOPE_MODERN,
  'e:holyBonus': SCOPE_MODERN,
  'e:leadershipAura': SCOPE_MODERN,
  'e:mislead': SCOPE_MODERN,
  'e:resistanceToAll': SCOPE_MODERN,
  'e:soulLinkerAura': SCOPE_MODERN,
  'e:supremeLight': SCOPE_MODERN,
  // --- attackSpecific: GetEffectiveResistance / EffectiveDefense, and the resolution-time
  // projections of the To-Hit/To-Block ledger ---
  'attackSpecific:chance:attackRollProbabilityBound': SCOPE_MODERN,
  'attackSpecific:chance:distancePenalty': SCOPE_ALL,
  'attackSpecific:chance:toBlockProbabilityBound': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:armorPiercing': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:base': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:bless': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:elementalArmor': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:illusion': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:immunities': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:largeShield': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:resistElements': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:weaponImmunity': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:base': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:bless': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:charmed': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:magicImmunity': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:resistElements': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:resistMagic': SCOPE_MODERN,
  'attackSpecific:dosEffectiveDefense:armorPiercing': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:base': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:bless': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:defenseSpecial': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:elementalArmor': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:illusion': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:immunityMask': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:largeShield': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:magicImmunity': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:resistElements': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:righteousness': SCOPE_MOM,
  'attackSpecific:dosEffectiveDefense:weaponImmunityBonus': SCOPE_COM1,
  'attackSpecific:dosEffectiveDefense:weaponImmunityFloor': SCOPE_MOM,
  'attackSpecific:dosEffectiveDefense:weaponImmunityMark': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:base': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:bless': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:charmed': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:elementalArmor': SCOPE_MOM,
  'attackSpecific:dosEffectiveResistance:resistElements': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:magicImmunity': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:resistMagic': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:righteousness': SCOPE_MOM,
  // --- attackSpecific: the per-rider resistance queries (F223) ---
  // The scope of a rider-query step is the engine family whose list holds it, not which build
  // names the rider: every engine in the family makes the call, and whether this unit carries
  // the rider is the step's `when`, read off values `touchKeyInVersion` has already scoped.
  'attackSpecific:touchRiderResistance:lifeRider': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:stoningTouch': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:deathTouch': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:lifeSteal': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:destruction': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:poison': SCOPE_MODERN,
  'attackSpecific:fearRiderResistance:fear': SCOPE_MODERN,
  'attackSpecific:gazeKillResistance:deathGaze': SCOPE_MODERN,
  'attackSpecific:gazeKillResistance:stoningGaze': SCOPE_MODERN,
  'attackSpecific:dosTouchRiderResistance:lifeRider': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:stoningTouch': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:deathTouch': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:lifeSteal': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:destruction': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:poison': SCOPE_DOS,
  'attackSpecific:dosFearRiderResistance:fear': SCOPE_DOS,
  'attackSpecific:dosGazeKillResistance:stoningGaze': SCOPE_DOS,
  'attackSpecific:dosGazeKillResistance:deathGaze': SCOPE_DOS,
});

// --- Canonical engine-version scope: resolution-time reads (F130) ---
//
// `STEP_VERSION_SCOPES` covers writes made by ordered steps. An effect implemented purely in
// combat resolution has no step at all, so it had no home for the same fact and each read carried
// its own hand-written version test — or none. This table is that home, keyed `resolution:<id>`
// where `<id>` is the formula id whose `PROVENANCE versions=` backs it, the way the phase tables
// are keyed `phase:id`. `tools/unit_checks/version_scope.js` asserts the two agree.
//
// It stays one namespace. A read the derivation makes can always put an exact version test in its
// own expression, because `version` is a local binding there — the **adjacent** shape in
// `SPEC.md`, *Versions*, invariant 4 — so a `derivation:` sibling would only add indirection to a
// gate a reader can already check on the line. This table is for a read inside a helper shared by
// several engines, which has no version literal in reach.
//
// A control's `subgroup` is NOT the source for these. It states UI visibility only (see the note
// above), and the DOS engines make the difference load-bearing: they **repurpose enchantment
// bits** between builds, so one bit is two named effects. `0x00200000` guards Eldritch Weapon in
// both MoM builds and Mystic Surge in CoM 1; `0x00000004` is Berserk in MoM and Blood Lust in
// CoM 1 (`Reference docs/DOS reconstructed/R6.1a.evidence.md`, guard-mask table). CoM 1's -10pp
// To Block is therefore real and reached through Mystic Surge, while an Eldritch Weapon read
// firing there is a duplicate of it. The calculator's inputs are named effects, not record bits:
// one name means one effect in every version, and the shared storage is the citation for why the
// two are distinct rather than a reason to alias them.
const COMBAT_VERSION_SCOPES = Object.freeze({
  'resolution:blackChannelsEffectDerivation': SCOPE_MOM,
  'resolution:blazingMarchMagicWeapon': SCOPE_COM1,
  'resolution:bloodLustAbilityDerivation': SCOPE_COM_PLUS,
  'resolution:bloodLustMeleeAttack': SCOPE_COM_PLUS,
  'resolution:dispelEvilTouchRider': SCOPE_MOM,
  'resolution:eldritchWeaponEligibility': SCOPE_MOM,
  'resolution:exorciseTouchRider': SCOPE_COM_PLUS,
  'resolution:mysticSurge': SCOPE_COM_PLUS,
  'resolution:rageEffectiveAttack': SCOPE_WARLORD,
  'resolution:rulerOfUnderworldEligibility': SCOPE_MODERN,
});

// Scope is an upper bound, exactly as it is for steps: inside it the read still asks whether this
// unit carries the effect; outside it the engine has no such effect and the read must not fire.
// Throws on an unknown id rather than defaulting to "applies everywhere", which would reintroduce
// the ungated read this table exists to remove (`SPEC.md`, *Out-of-range values stop the run*).
function combatEffectInVersion(id, version) {
  const scope = COMBAT_VERSION_SCOPES[id];
  if (!scope) {
    throw new Error(`combatEffectInVersion: '${id}' has no COMBAT_VERSION_SCOPES entry. `
      + 'Add it with the versions its PROVENANCE names.');
  }
  if (!version) {
    throw new Error(`combatEffectInVersion: '${id}' needs a version; got ${JSON.stringify(version)}.`);
  }
  return scope.includes(version);
}

// `chance:` is the To-Hit/To-Block ledger's namespace and nothing else's (M13): every step in
// that ledger carries it and no step of the stat sequence does, so the two id spaces are
// disjoint and one `phase:id` key names one step. The ledger holds the projection of each stat
// event (`chance:${event.id}`, and `chance:trueLightIllusion` for True Light's Illusion malus)
// plus the three resolution-time writes native to it.
//
// A projection is the same engine write seen through another output, not a second write, so it
// carries the key of the write it projects instead of a separately maintained entry — stated on
// the step as `projectionOf`, never guessed from the id. The marker has to be what does the
// inheriting: an id is presentation, and a ledger step that is *not* a projection
// (`attackSpecific:chance:distancePenalty`) has a scope row of its own. Deriving inheritance
// from the prefix instead would give such a step the scope of whatever it appeared to project —
// a coverage failure that reports itself as coverage.
//
// `entry` is a step or a trace event: both carry `phase`, `id` and, for a projection,
// `projectionOf`.
function stepVersionScopeKey(entry) {
  if (entry && typeof entry.projectionOf === 'string') return entry.projectionOf;
  return `${entry && entry.phase}:${entry && entry.id}`;
}

function resolveStepVersionScope(entry) {
  return STEP_VERSION_SCOPES[stepVersionScopeKey(entry)] || null;
}

// The canonical scope of one step. Throws rather than defaulting: a step with no entry has no
// classification, and silently treating it as "every version" is the absence of a home that M9
// exists to remove.
function stepVersionScope(step) {
  if (!step || typeof step.id !== 'string') throw new Error('stepVersionScope: step has no id');
  const scope = resolveStepVersionScope(step);
  if (!scope) {
    throw new Error(`step ${stepVersionScopeKey(step)} has no canonical version scope`);
  }
  return scope;
}

function stepAppliesToVersion(step, version) {
  return stepVersionScope(step).includes(version);
}

// The filter (M9 stage 2). Every derivation sequence passes through this before composition,
// so a version's sequence contains only the writes that version's engine makes. A step outside
// its scope is not a write the engine declines to make — it is a write the engine does not
// have — so it must not be ordered, must not be visited, and must not appear in a ledger as a
// skipped branch of a binary that has no such branch.
//
// This is also the coverage check: `stepVersionScope` throws on a step with no entry, and it
// runs on every step of every sequence rather than under the debug switch, so an unclassified
// step cannot reach a sequence in any build.
function filterStepsToVersionScope(steps, version) {
  return (steps || []).filter(step => stepAppliesToVersion(step, version));
}

// The membership check. Scope also hides at call sites — the six EFFECTIVE_RESISTANCE_STEPS
// carry no predicate and are CoM2-only solely because the modern arm of `resistanceQueries` is
// the only path that reaches them, and the DOS lists are keyed by version rather than gated —
// so membership has to be checkable where steps enter a sequence, not only inside their
// predicates.
// Returns the steps this version's engine does not contain, in sequence order.
function sequenceVersionScopeViolations(steps, version) {
  const violations = [];
  for (const step of steps || []) {
    if (!stepAppliesToVersion(step, version)) {
      violations.push({ key: stepVersionScopeKey(step), scope: stepVersionScope(step) });
    }
  }
  return violations;
}

function assertSequenceVersionScope(steps, version, label) {
  const violations = sequenceVersionScopeViolations(steps, version);
  if (violations.length > 0) {
    const named = violations.map(violation => violation.key).join(', ');
    throw new Error(`${label || 'sequence'} runs steps outside their version scope in ${version}: ${named}`);
  }
  return steps;
}

// Development switch for the write check below. Off in normal use — it copies the unit
// record once per step — and turned on by the test suites, which is where a step writing a
// field it did not declare has to be caught. `runStatSteps` also takes it per call, via
// ctx.validateWrites.
let statStepDebug = false;
function setStatStepDebug(on) { statStepDebug = !!on; }
function statStepDebugEnabled() { return statStepDebug; }

// A step:
//   id          stable identifier, unique within a sequence; names the trace entry
//   phase       one of STEP_PHASES — evidence, not decoration: it records which region
//               or resolution axis makes this write
//   writes      the fields the step may write. The trace and the write check read it,
//               so it has to be complete. It is also what attributes the write to an attack
//               channel (STAT_CHANNEL_FIELDS below), so name the exact per-channel fields
//               rather than the widest set that happens to pass the write check.
//   sourceId / sourceLabel  optional presentation identity for the write's game source;
//               sourceId defaults to the stable step id, so every applied entry is named
//   when(unit, ctx)   optional predicate; a step that never fires costs one call
//   apply(unit, ctx)  mutates `unit`; return HALT to stop the sequence
//   projectionOf  set only on a projection: the `phase:id` scope key of the engine write this
//               step re-presents through another output. A projection is not an engine write,
//               so it never gets a STEP_VERSION_SCOPES row of its own
//   boundary    set only on a boundary step (`isBoundaryStep` above): it makes no write, so
//               `writes` is empty and the record must be unchanged across it
// The checks run under the debug switch only. A sequence is rebuilt on every
// deriveUnitStats call — once per roster unit per side when the matrix view is built — so
// in normal use this is the identity function, and the test suites are where a malformed
// step gets caught.
function statStep(step) {
  if (!statStepDebug) return step;
  if (!step || typeof step.apply !== 'function') {
    throw new Error(`statStep: ${step && step.id} has no apply()`);
  }
  if (!Object.prototype.hasOwnProperty.call(STEP_PHASE_RANK, step.phase)) {
    throw new Error(`statStep: ${step.id} has unknown phase ${step.phase}`);
  }
  if (!Array.isArray(step.writes) || (step.writes.length === 0 && !isBoundaryStep(step))) {
    throw new Error(`statStep: ${step.id} declares no writes`);
  }
  if (isBoundaryStep(step) && step.writes.length > 0) {
    throw new Error(`statStep: boundary step ${step.id} declares writes`);
  }
  return step;
}

// List order *is* execution order — there is no sort. Sorting on every call would both cost
// (deriveUnitStats runs once per roster unit per side when the matrix is built) and quietly repair
// a sequence composed in the wrong order.
//
// What phase buys is a checkable invariant: a composed sequence is in non-decreasing phase order,
// since a step cannot run in region `b` after one in `c`. Keys must also be unique, because a
// sequence is assembled from two places — the list in `deriveUnitStats` and the ability steps
// spliced into it — and a collision would silently make the trace ambiguous rather than fail.
// The key is `phase:id`, the same one the composer, the chains and STEP_VERSION_SCOPES use: one
// enchantment writing in two regions of one engine (`c:weakness` and Warlord's `d:weakness`) is
// two distinct writes of one effect, and the phase is what separates them. Every trace event
// carries its phase, so a consumer reading the ledger sees the same distinction.
// What makes a step identifiable at all. Both the order assertion and the composer reject a step
// that fails it, with their own diagnostics; the rule itself is stated once so tightening it
// cannot leave one entry point admitting what the other rejects.
function stepHasId(step) {
  return !!(step && typeof step.id === 'string' && step.id);
}

function assertStatStepOrder(steps) {
  const previousByOrigin = new Map();
  let projectedExecutionIndex = -1;
  const seen = new Set();
  for (const step of steps) {
    if (!stepHasId(step)) {
      throw new Error('stat step has no id');
    }
    if (!Object.prototype.hasOwnProperty.call(STEP_PHASE_RANK, step.phase)) {
      throw new Error(`step ${step.id} has unknown phase ${step.phase}`);
    }
    const stepRank = STEP_PHASE_RANK[step.phase];
    const origin = step.projectedOccurrence ? step.projectedOccurrence.invocationId : null;
    const previous = previousByOrigin.get(origin);
    if (previous && stepRank < STEP_PHASE_RANK[previous.phase]) {
      throw new Error(`step ${step.id} (phase ${step.phase}) is declared after ${previous.id} (phase ${previous.phase})`);
    }
    if (step.projectedOccurrence) {
      if (step.projectedOccurrence.executionIndex < projectedExecutionIndex) {
        throw new Error(`projected step ${step.id} is out of execution order`);
      }
      projectedExecutionIndex = step.projectedOccurrence.executionIndex;
    }
    const key = step.projectedOccurrence
      ? JSON.stringify([stepVersionScopeKey(step), step.id, step.projectedOccurrence.id])
      : stepVersionScopeKey(step);
    if (seen.has(key)) throw new Error(`step ${key} is declared twice in one sequence`);
    seen.add(key);
    previousByOrigin.set(origin, step);
  }
  return steps;
}

// The per-version execution chain (stats_manifests.js, statChain) is the source-order authority
// for every represented write, `template` through `e`. The composer is deliberately separate from
// the runner: it walks the chain explicitly, annotates every step with its chain position and
// whether that position is transcribed or inherited, and rejects a step the chain does not name.
// There is no generic sort here — a chain is an authored execution sequence, not a repair for an
// accidentally unordered list, and an unclassified step must fail loudly.
//
// Both derivation sequences go through this composer — the stat sequence and the ordered
// identity conversions — so a represented write cannot reach the trace from a sequence no chain
// covers. Chain entries a run does not emit are simply skipped: a step is version-exclusive or
// predicate-exclusive, and its absence is not an error. The reverse is.
const validatedChains = new WeakSet();

// Checked once per chain, not once per derivation: a chain is a frozen module constant, and
// deriveUnitStats runs once per roster unit per side when the matrix is built.
function assertStatChain(chain) {
  if (!Array.isArray(chain)) throw new Error('the composer received no execution chain');
  if (validatedChains.has(chain)) return chain;
  const seen = new Set();
  let rank = -1;
  for (const entry of chain) {
    if (!entry || typeof entry.key !== 'string' || !entry.key) {
      throw new Error('execution chain has an entry without a key');
    }
    if (!Object.prototype.hasOwnProperty.call(STEP_PHASE_RANK, entry.phase)) {
      throw new Error(`execution chain entry ${entry.key} has unknown phase ${entry.phase}`);
    }
    if (entry.key !== `${entry.phase}:${entry.id}`) {
      throw new Error(`execution chain entry ${entry.key} disagrees with its phase and id`);
    }
    if (typeof entry.provisional !== 'boolean') {
      throw new Error(`execution chain entry ${entry.key} does not say whether its position is provisional`);
    }
    if (seen.has(entry.key)) throw new Error(`execution chain repeats ${entry.key}`);
    seen.add(entry.key);
    // Phase orders nothing, but it still has to agree with the chain: a chain authored out of
    // region order is an entry filed under the wrong region.
    const entryRank = STEP_PHASE_RANK[entry.phase];
    if (entryRank < rank) {
      throw new Error(`execution chain entry ${entry.key} is declared after a later phase`);
    }
    rank = entryRank;
  }
  validatedChains.add(chain);
  return chain;
}

function orderStatStepsBySource(steps, chain) {
  if (!Array.isArray(steps)) throw new Error('the composer received no step list');
  assertStatChain(chain);
  const emitted = new Map();
  for (const step of steps) {
    if (!stepHasId(step)) {
      throw new Error('the composer received a step without an id');
    }
    const key = stepVersionScopeKey(step);
    if (emitted.has(key)) throw new Error(`step ${key} is represented twice`);
    emitted.set(key, step);
  }
  const ordered = [];
  for (let sourceOrder = 0; sourceOrder < chain.length; sourceOrder++) {
    const entry = chain[sourceOrder];
    const step = emitted.get(entry.key);
    if (!step) continue; // A version- or predicate-exclusive step may be absent this run.
    ordered.push({ ...step, sourceOrder, provisional: entry.provisional });
    emitted.delete(entry.key);
  }
  // Every emitted step must have been consumed by exactly one chain entry. This is the omission
  // check: unused chain entries are fine, an unplaced step is not.
  for (const [key] of emitted) {
    throw new Error(`step ${key} is missing from its version's execution chain`);
  }
  assertStatStepOrder(ordered);
  return ordered;
}

// Run a sequence over `unit`, mutating it in place and returning it.
//
// `ctx` carries everything a step may read besides the unit: `version`, the permanent
// base record as `ctx.base`, and — for the resolution sequences — the attack context.
//
// `ctx.base` is published by a step of the sequence rather than maintained here: the
// `a:baseCopy` boundary step takes it, and nothing else assigns it. Every write an engine makes
// to its permanent record happens in one of the five phases ahead of that step, so the record it
// copies is exactly what a later region's `BaseUnits[i].…` gate reads. A sequence with no such
// step leaves `ctx.base` as the caller supplied it: absent for the resolution transforms, the
// To-Hit ledger, none of which reads it. A gate reading an absent one
// throws rather than answering from a record nothing published.
//
// Two optional fields are for development only:
//   ctx.trace             an array; each step that changes a declared field appends an entry
//   ctx.executionTrace    an array; every visited step appends an applied/skipped entry
//   ctx.validateWrites    throw if a step writes a field it did not declare
// An invocation is a calculator call descriptor, not an assertion about a binary routine.
// Arguments and declared entry reads are copied now; record bindings remain live for the call.
function createStatExecutionRun() {
  return { invocations: [], nextExecutionIndex: 0 };
}

function copyStatInvocationValue(value) {
  if (value === null || ['string', 'number', 'boolean', 'undefined'].includes(typeof value)) return value;
  if (Array.isArray(value)) return Object.freeze(value.map(copyStatInvocationValue));
  if (typeof value !== 'object') throw new Error('invocation arguments must be data');
  return Object.freeze(Object.fromEntries(Object.entries(value)
    .map(([key, item]) => [key, copyStatInvocationValue(item)])));
}

function createStatInvocation(run, specification) {
  const { id, routine, parentId = null, requestId = null, label = routine } = specification;
  if (!id || !routine || run.invocations.some(invocation => invocation.id === id)) {
    throw new Error(`stat invocation has missing or repeated identity: ${id}`);
  }
  if (parentId !== null && !run.invocations.some(invocation => invocation.id === parentId)) {
    throw new Error(`stat invocation ${id} has unknown parent ${parentId}`);
  }
  const records = specification.records || {};
  const reads = {};
  for (const [record, fields] of Object.entries(specification.recordReads || {})) {
    if (!records[record] || !Array.isArray(fields)) throw new Error(`invocation ${id} has no record ${record}`);
    reads[record] = {};
    for (const field of fields) {
      if (!(field in records[record])) throw new Error(`invocation ${id} cannot read ${record}.${field}`);
      reads[record][field] = records[record][field];
    }
  }
  const descriptor = Object.freeze({ id, routine, label, parentId, requestId,
    position: run.invocations.length,
    arguments: copyStatInvocationValue(specification.arguments || {}),
    recordReads: copyStatInvocationValue(reads), recordBindings: Object.freeze(Object.keys(records)) });
  run.invocations.push(descriptor);
  return { run, descriptor, records, nextOrdinal: 0 };
}

function invocationTraceFields(invocation, step, ordinal, executionIndex) {
  if (step.projectedOccurrence) {
    return { occurrence: step.projectedOccurrence, invocation: step.projectedInvocation };
  }
  if (!invocation) return {};
  const sourceKey = `${step.phase}:${step.id}`;
  return { invocation: invocation.descriptor,
    occurrence: Object.freeze({ id: JSON.stringify([invocation.descriptor.id, sourceKey, ordinal]),
      invocationId: invocation.descriptor.id, sourceKey, ordinal, executionIndex }) };
}

function executingInvocationFields(invocation, executionIndex) {
  return invocation ? { executionInvocation: invocation.descriptor, executionIndex } : {};
}

function projectedInvocationFields(event) {
  return { ...(event.occurrence ? { occurrence: event.occurrence, invocation: event.invocation } : {}),
    ...(event.destination ? { destination: event.destination } : {}) };
}

function runStatInvocation(run, specification, steps, unit, context = {}) {
  if (run.activeInvocation) throw new Error('stat invocations must run between atomic source-write steps');
  const invocation = createStatInvocation(run, specification);
  const fields = ['invocation', 'callArguments', 'callRecords'];
  const saved = fields.map(key => [key, Object.prototype.hasOwnProperty.call(context, key), context[key]]);
  try {
    context.invocation = invocation;
    return runStatSteps(steps, unit, context);
  } finally {
    for (const [key, present, value] of saved) {
      if (present) context[key] = value;
      else delete context[key];
    }
  }
}

function runStatSteps(steps, unit, ctx) {
  const context = ctx || {};
  const trace = context.trace;
  const executionTrace = context.executionTrace;
  const validate = context.validateWrites || statStepDebug;
  if (validate) assertStatStepOrder(steps);
  const activeRun = context.invocation && context.invocation.run;
  if (activeRun && activeRun.activeInvocation) {
    throw new Error('stat invocations must run between atomic source-write steps');
  }
  if (activeRun) activeRun.activeInvocation = context.invocation;
  try {
    for (let order = 0; order < steps.length; order++) {
      const step = steps[order];
      const invocation = context.invocation;
      const ordinal = invocation ? invocation.nextOrdinal++ : null;
      const executionIndex = invocation ? invocation.run.nextExecutionIndex++ : null;
      const target = step.record ? step.record(unit, context) : unit;
      if (invocation) {
        context.callArguments = invocation.descriptor.arguments;
        context.callRecords = invocation.records;
      }
      if (step.when && !step.when(target, context)) {
        if (executionTrace) recordStepExecution(executionTrace, step, order, 'skipped', invocation, ordinal, executionIndex);
        continue;
      }
      const before = (trace || validate)
        ? (step.recordValues ? copyStatInvocationValue(target) : { ...target }) : null;
      const result = step.apply(target, context);
      if (validate) assertStepWrites(step, before, target);
      if (trace) recordStepTrace(trace, step, before, target, order, invocation, ordinal, executionIndex);
      if (executionTrace) recordStepExecution(executionTrace, step, order, 'applied', invocation, ordinal, executionIndex);
      if (result === HALT) break;
    }
    if (trace && context.assertTraceOrder) assertStatTraceOrder(trace);
    if (executionTrace && (context.assertTraceOrder || context.assertExecutionTraceOrder)) {
      if (typeof executionTrace.assert === 'function') executionTrace.assert(steps, context.invocation);
      else assertStatTraceOrder(executionTrace, { steps, invocation: context.invocation });
    }
    return unit;
  } finally {
    if (activeRun) delete activeRun.activeInvocation;
  }
}

// A step that writes a field it did not declare is a migration bug: the trace under-reports,
// and — once the sequence carries steps that read each other — so does every later read. A
// boundary step declares nothing, so the same loop demands that it leave the record untouched.
function assertStepWrites(step, before, unit) {
  const declared = new Set(step.writes);
  const fields = new Set([...Object.keys(before), ...Object.keys(unit)]);
  for (const field of fields) {
    if (statStepValueEqual(step, before[field], unit[field]) || declared.has(field)) continue;
    throw new Error(`step ${step.id} wrote undeclared field ${field} (${before[field]} -> ${unit[field]})`);
  }
}

// Cast records contain nested flag layers. Compare their values and retain immutable snapshots;
// flat scalar steps keep their existing inexpensive identity comparison.
function statStepValueEqual(step, left, right) {
  if (left === right) return true;
  if (!step.recordValues || !left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key =>
    Object.prototype.hasOwnProperty.call(right, key) && statStepValueEqual(step, left[key], right[key]));
}

// --- Channel attribution (F87) ---
//
// A modern unit record keeps several attack channels side by side, so a write to it is not
// only "which field" but "whose channel". These two tables are the single home for that fact,
// and `writes:` is what resolves it: a step already declares the fields it may write, so the
// channel it targets is read off that declaration rather than restated beside it.
//
// The four channels are the keys `result.modernAttacks` exposes. A To Hit modifier can serve
// more than one of them — the modern record carries `hitchancebreath` once for two separate
// breath strength fields (Units.RecalculateUnits.pas:203-219) — so a field maps to a *list*.
//
// A field absent from `STAT_CHANNEL_FIELDS` is channel-agnostic and reaches every channel:
// either it belongs to no channel at all (`def`, `res`, `toHit`), or it is a shared slot one
// write reaches all channels through — `toHitRtb`, which is the shape the DOS engines store.
const STAT_ATTACK_CHANNELS = Object.freeze(['ranged', 'thrown', 'fireBreath', 'lightningBreath']);

// --- Derivation slots (F80 stage C) ---
//
// The modern record carries the engine's four named strength fields side by side, so one walk
// derives every channel. A **slot** is one such field plus the two type fields the calculator
// still needs beside it: `Caster.exe` stores a single `rangedtype`, but the positioned Blaze of
// Glory transfer and Shadow Strike grant each supply an identity to a field that was empty, so
// each slot answers type predicates for itself.
//
// `shared` is the DOS engines' shared `.ranged` slot — one field carrying ranged, Thrown, Breath
// and both gaze strengths alike. The modern engines keep it too, as the card's shared secondary
// projection (`result.rtb`), which is why it is a slot here rather than a channel.
//
// `extra` names the fields a slot owns beyond its strength and type pair: the DOS-shaped
// `shared` slot also stores its own secondary To Hit threshold, where the modern channels share
// the record's three `hitchance<channel>` modifiers listed in `STAT_CHANNEL_FIELDS` below.
const STAT_DERIVATION_SLOTS = Object.freeze({
  shared: Object.freeze({ channel: null, strength: 'rtb', rangedType: 'rangedType', thrownType: 'thrownType', extra: Object.freeze(['toHitRtb']) }),
  ranged: Object.freeze({ channel: 'ranged', strength: 'rtbRanged', rangedType: 'rangedTypeRanged', thrownType: 'thrownTypeRanged' }),
  thrown: Object.freeze({ channel: 'thrown', strength: 'rtbThrown', rangedType: 'rangedTypeThrown', thrownType: 'thrownTypeThrown' }),
  fireBreath: Object.freeze({ channel: 'fireBreath', strength: 'rtbFireBreath', rangedType: 'rangedTypeFireBreath', thrownType: 'thrownTypeFireBreath' }),
  lightningBreath: Object.freeze({ channel: 'lightningBreath', strength: 'rtbLightningBreath', rangedType: 'rangedTypeLightningBreath', thrownType: 'thrownTypeLightningBreath' }),
});

function statSlotFields(slot) {
  return [slot.strength, slot.rangedType, slot.thrownType, ...(slot.extra || [])];
}

// field -> slot key, derived from the one declaration above so the two views cannot drift.
const STAT_SLOT_OF_FIELD = Object.freeze(Object.fromEntries(
  Object.entries(STAT_DERIVATION_SLOTS).flatMap(([key, slot]) =>
    statSlotFields(slot).map(field => [field, key]))));

const STAT_CHANNEL_FIELDS = Object.freeze({
  toHitRanged: Object.freeze(['ranged']),
  toHitThrown: Object.freeze(['thrown']),
  toHitBreath: Object.freeze(['fireBreath', 'lightningBreath']),
  ...Object.fromEntries(Object.values(STAT_DERIVATION_SLOTS)
    .filter(slot => slot.channel)
    .flatMap(slot => [slot.strength, slot.rangedType, slot.thrownType]
      .map(field => [field, Object.freeze([slot.channel])]))),
});

// Checked once, at load: a field registered against a channel the output does not have would
// otherwise attribute writes to a channel no consumer can ask for.
for (const [field, channels] of Object.entries(STAT_CHANNEL_FIELDS)) {
  if (!Array.isArray(channels) || channels.length === 0) {
    throw new Error(`STAT_CHANNEL_FIELDS entry ${field} names no attack channel`);
  }
  for (const channel of channels) {
    if (!STAT_ATTACK_CHANNELS.includes(channel)) {
      throw new Error(`STAT_CHANNEL_FIELDS maps ${field} to unknown attack channel ${channel}`);
    }
  }
}

function assertKnownAttackChannel(channel) {
  if (!STAT_ATTACK_CHANNELS.includes(channel)) {
    throw new Error(`unknown attack channel ${channel}`);
  }
  return channel;
}

// The channels a set of record fields reaches, in canonical channel order, or `null` when none
// of them is channel-scoped. `null` and `[]` are deliberately different answers: `null` means
// "this write is not about any one channel", which is what makes it visible to all of them.
function channelsForStatFields(fields) {
  let found = null;
  for (const field of fields || []) {
    const owned = STAT_CHANNEL_FIELDS[field];
    if (!owned) continue;
    if (!found) found = new Set();
    for (const channel of owned) found.add(channel);
  }
  return found ? STAT_ATTACK_CHANNELS.filter(channel => found.has(channel)) : null;
}

// What a step *may* target, from its declaration. The execution ledger uses this, because a
// predicate-skipped step made no writes to read attribution off.
function stepChannelTargets(step) {
  return channelsForStatFields(step && step.writes);
}

// What an event *did* target, from the fields it actually changed.
function traceEventChannels(event) {
  return channelsForStatFields(event && event.changes ? Object.keys(event.changes) : null);
}

function sameChannelList(actual, expected) {
  if (actual === null || actual === undefined) return expected === null;
  if (!Array.isArray(actual) || expected === null) return false;
  return actual.length === expected.length
    && actual.every((channel, index) => channel === expected[index]);
}

function describeChannels(channels) {
  return channels ? channels.join('+') : 'no channel';
}

function assertEventChannelAttribution(event, expected) {
  const actual = Object.prototype.hasOwnProperty.call(event, 'channels') ? event.channels : null;
  if (!sameChannelList(actual, expected)) {
    throw new Error(`trace event ${event.id} attributes its write to ${describeChannels(actual)}, expected ${describeChannels(expected)}`);
  }
}

// Reconstruct one channel's view of a walk. An event keeps the changes that reach this channel —
// every channel-agnostic field, plus the fields this channel owns — and an event left with
// nothing is dropped. `traceOrder` is renumbered over the survivors, so the result is a trace in
// its own right and `assertStatTraceOrder` holds on it.
//
// A complete-ledger event carries attribution but no changes, so it is kept or dropped whole on
// the channels its declaration named. That makes this work on either trace shape.
//
// This is what lets one walk answer for four channels: F80 stage C reads each channel's strength
// and To Hit projection out of the same ledger the per-channel recursion produces today.
function projectTraceToChannel(trace, channel) {
  assertKnownAttackChannel(channel);
  return projectTraceByField(trace,
    field => {
      // A slot-owned field belongs to that slot's channel and to no other, so the DOS-shaped
      // `shared` slot's fields reach none of them.
      const owner = STAT_SLOT_OF_FIELD[field];
      if (owner) return STAT_DERIVATION_SLOTS[owner].channel === channel;
      const owned = STAT_CHANNEL_FIELDS[field];
      return !owned || owned.includes(channel);
    },
    event => !Array.isArray(event.channels) || event.channels.includes(channel));
}

// One derivation slot's view of the same walk. A slot is narrower than a channel: the DOS-shaped
// `shared` slot answers for no channel at all. Every other slot's fields drop; everything else
// survives, so a channel's exposed `statTrace` is the events that reached *its* accumulator and
// no other.
function projectTraceToSlot(trace, slot) {
  if (!Object.prototype.hasOwnProperty.call(STAT_DERIVATION_SLOTS, slot)) {
    throw new Error(`unknown derivation slot ${slot}`);
  }
  const channel = STAT_DERIVATION_SLOTS[slot].channel;
  return projectTraceByField(trace,
    field => {
      const owner = STAT_SLOT_OF_FIELD[field];
      if (owner) return owner === slot;
      if (channel === null) return true;
      const owned = STAT_CHANNEL_FIELDS[field];
      return !owned || owned.includes(channel);
    },
    event => channel === null || !Array.isArray(event.channels)
      || event.channels.includes(channel));
}

function projectTraceByField(trace, keepField, keepLedgerEvent) {
  const projected = [];
  for (const event of trace || []) {
    if (!event.changes) {
      if (!keepLedgerEvent(event)) continue;
      projected.push(event.traceOrder === projected.length
        ? event : { ...event, traceOrder: projected.length });
      continue;
    }
    const changes = {};
    let removed = false;
    for (const [field, change] of Object.entries(event.changes || {})) {
      if (!keepField(field)) { removed = true; continue; }
      changes[field] = change;
    }
    if (!removed) {
      projected.push(event.traceOrder === projected.length
        ? event : { ...event, traceOrder: projected.length });
      continue;
    }
    if (Object.keys(changes).length === 0) continue;
    const next = { ...event, changes, traceOrder: projected.length };
    const channels = channelsForStatFields(Object.keys(changes));
    if (channels) next.channels = channels;
    else delete next.channels;
    projected.push(next);
  }
  return projected;
}

// One entry per step that changed something, in execution order. Not needed for the red
// display numbers — those are `final - base` — but it is what an ordered "what modified
// this unit" breakdown would read, and where M4's `flameBlade` attribution belongs.
function traceSourceForStep(step) {
  const id = step.sourceId || step.id;
  return {
    id,
    label: step.sourceLabel || id,
  };
}

function collectStepChanges(step, before, unit) {
  const changes = {};
  if (!before) return changes;
  for (const field of step.writes) {
    if (statStepValueEqual(step, before[field], unit[field])) continue;
    const from = step.recordValues ? copyStatInvocationValue(before[field]) : before[field];
    const to = step.recordValues ? copyStatInvocationValue(unit[field]) : unit[field];
    changes[field] = (typeof from === 'number' && typeof to === 'number')
      ? { from, to, delta: to - from }
      : { from, to };
  }
  return changes;
}

function recordStepTrace(trace, step, before, unit, order, invocation, ordinal, executionIndex) {
  const changes = collectStepChanges(step, before, unit);
  if (isBoundaryStep(step) || Object.keys(changes).length > 0) {
    const event = {
      id: step.id,
      source: traceSourceForStep(step),
      phase: step.phase,
      order,
      traceOrder: trace.length,
      changes,
      ...(step.destination ? { destination: step.destination } : {}),
      ...invocationTraceFields(invocation, step, ordinal, executionIndex),
    };
    if (isBoundaryStep(step)) event.boundary = true;
    if (Number.isInteger(step.sourceOrder)) event.sourceOrder = step.sourceOrder;
    if (typeof step.projectionOf === 'string') event.projectionOf = step.projectionOf;
    // Attribution comes from the fields this write actually changed, not from the declaration:
    // a step that may write three channels but moved one records the one it moved. `changes`
    // only ever holds declared fields, so a step that reaches an undeclared channel field is
    // caught by `assertStepWrites` under the development write check, like any other
    // undeclared write — not here.
    const channels = channelsForStatFields(Object.keys(changes));
    if (channels) event.channels = channels;
    trace.push(event);
    return event;
  }
  return null;
}

// Complete execution ledger used by F20. It intentionally records no-op and predicate-skipped
// steps as well as writes, so a trace cannot appear complete merely because changed events were
// sorted or because an omitted step happened to be a no-op. The public `trace` remains sparse.
function recordStepExecution(trace, step, order, status, invocation, ordinal, executionIndex) {
  if (typeof trace.record === 'function') {
    trace.record(step, order, status, invocation, ordinal, executionIndex);
    return;
  }
  const event = {
    id: step.id,
    phase: step.phase,
    order,
    traceOrder: trace.length,
    executionOrder: trace.length,
    status,
    ...(step.destination ? { destination: step.destination } : {}),
    ...invocationTraceFields(invocation, step, ordinal, executionIndex),
    ...executingInvocationFields(invocation, executionIndex),
  };
  if (Number.isInteger(step.sourceOrder)) event.sourceOrder = step.sourceOrder;
  if (typeof step.projectionOf === 'string') event.projectionOf = step.projectionOf;
  const channels = stepChannelTargets(step);
  if (channels) event.channels = channels;
  trace.push(event);
}

// Keep the complete execution ledger compact during ordinary derivation. The public array is
// materialized only when a caller reads it, which avoids allocating one event object per visited
// step for matrix rows that only consume the calculated combat payload.
function createStatExecutionTraceLedger() {
  const records = [];
  return {
    record(step, order, status, invocation, ordinal, executionIndex) {
      records.push([step, order, status, invocation, ordinal, executionIndex]);
    },
    assert(steps, invocation) {
      const callRecords = invocation ? records.filter(record => record[3] === invocation) : records;
      if (!Array.isArray(steps)) {
        throw new Error('complete stat trace expected steps is not an array');
      }
      assertStatStepOrder(steps);
      if (callRecords.length !== steps.length) {
        throw new Error(`complete stat trace has ${callRecords.length} events, expected ${steps.length}`);
      }
      let previousSource = null;
      for (let index = 0; index < callRecords.length; index++) {
        const [step, order, status] = callRecords[index];
        if (step !== steps[index] || order !== index) {
          throw new Error(`complete trace event ${step && step.id} does not match step ${steps[index] && steps[index].id}`);
        }
        if (!['applied', 'skipped'].includes(status)) {
          throw new Error(`complete trace event ${step.id} has no execution status`);
        }
        const sourceOrder = Number.isInteger(step.sourceOrder) ? step.sourceOrder : null;
        if (step.projectedOccurrence) continue;
        if (['b', 'c', 'd'].includes(step.phase) && sourceOrder === null) {
          throw new Error(`complete trace event ${step.id} has no source order`);
        }
        const phaseRank = STEP_PHASE_RANK[step.phase];
        if (previousSource && (phaseRank < previousSource.phaseRank
            || (phaseRank === previousSource.phaseRank
              && sourceOrder <= previousSource.sourceOrder))) {
          throw new Error(`trace event ${step.id} is out of source order after ${previousSource.id}`);
        }
        if (sourceOrder !== null) {
          previousSource = { id: step.id, phaseRank, sourceOrder };
        }
      }
    },
    materialize() {
      return records.map(([step, order, status, invocation, ordinal, executionIndex], traceOrder) => {
        const channels = stepChannelTargets(step);
        return {
          id: step.id,
          phase: step.phase,
          order,
          traceOrder,
          executionOrder: traceOrder,
          status,
          ...(step.destination ? { destination: step.destination } : {}),
          ...invocationTraceFields(invocation, step, ordinal, executionIndex),
          ...executingInvocationFields(invocation, executionIndex),
          ...(typeof step.projectionOf === 'string' ? { projectionOf: step.projectionOf } : {}),
          ...(Number.isInteger(step.sourceOrder) ? { sourceOrder: step.sourceOrder } : {}),
          ...(channels ? { channels } : {}),
        };
      });
    },
  };
}

// A complete trace is an append-only execution log.  It must never be reconstructed by sorting
// phase/order pairs: identity and permanent preparation events can be emitted by earlier
// sub-sequences, and their local step indexes are intentionally independent.  `traceOrder` is
// therefore the one total order exposed to projections and to the F20 regression.
function assertStatTraceOrder(trace, options = {}) {
  if (!Array.isArray(trace)) throw new Error('stat trace is not an array');
  // A runner validates its own call; the shared ledger retains the global positions.
  if (options.invocation) {
    trace = trace.filter(event => event.executionInvocation === options.invocation.descriptor)
      .map((event, index) => ({ ...event, traceOrder: index, executionOrder: index }));
  }
  const seen = new Set();
  let previousSource = null;
  let previousInvocation = null;
  const expectedSteps = options.steps || null;
  if (expectedSteps && !Array.isArray(expectedSteps)) {
    throw new Error('complete stat trace expected steps is not an array');
  }
  if (expectedSteps) assertStatStepOrder(expectedSteps);
  const sourcePositions = new Set();
  if (expectedSteps && !options.allowPrefix && trace.length !== expectedSteps.length) {
    throw new Error(`complete stat trace has ${trace.length} events, expected ${expectedSteps.length}`);
  }
  if (expectedSteps && options.allowPrefix && trace.length > expectedSteps.length) {
    throw new Error(`complete stat trace has ${trace.length} events, expected at most ${expectedSteps.length}`);
  }
  for (let index = 0; index < trace.length; index++) {
    const event = trace[index];
    if (!event || typeof event.id !== 'string' || !event.id) {
      throw new Error(`trace event ${index} has no id`);
    }
    // Source identity belongs to the evidence; occurrence identity belongs to this execution.
    const eventKey = event.executionInvocation
      ? JSON.stringify([event.executionInvocation.id, event.order])
      : event.occurrence ? event.occurrence.id : `${event.phase}:${event.id}`;
    if (seen.has(eventKey)) throw new Error(`trace event id ${eventKey} is repeated`);
    seen.add(eventKey);
    const projected = event.executionInvocation && event.occurrence
      && event.executionInvocation.id !== event.occurrence.invocationId;
    if (!projected) {
      const sourcePosition = JSON.stringify([event.invocation ? event.invocation.id : null,
        `${event.phase}:${event.id}`]);
      if (sourcePositions.has(sourcePosition)) throw new Error(`trace source ${sourcePosition} is repeated`);
      sourcePositions.add(sourcePosition);
    }
    const invocationId = event.executionInvocation ? event.executionInvocation.id
      : event.occurrence ? event.occurrence.invocationId : null;
    if (invocationId !== previousInvocation) previousSource = null;
    previousInvocation = invocationId;
    if (event.traceOrder !== index) {
      throw new Error(`trace event ${event.id} has trace order ${event.traceOrder}, expected ${index}`);
    }
    if (!Object.prototype.hasOwnProperty.call(STEP_PHASE_RANK, event.phase)) {
      throw new Error(`trace event ${event.id} has unknown phase ${event.phase}`);
    }
    const complete = !!expectedSteps;
    if (!complete && !event.boundary
        && (!event.changes || Object.keys(event.changes).length === 0)) {
      throw new Error(`trace event ${event.id} records no changes`);
    }
    // Channel attribution is part of what makes a trace well formed, and a sparse trace is
    // assembled from several producers — the permanent-write pass, the
    // sequence runner — plus whatever a channel projection rebuilds. Deriving the expectation
    // from the changed fields here, and from the step's declaration in the complete case,
    // keeps every producer answerable to the same registry.
    if (!complete) assertEventChannelAttribution(event, traceEventChannels(event));
    if (complete) {
      const expected = expectedSteps[index];
      if (!expected || event.id !== expected.id || event.phase !== expected.phase
          || event.order !== index || event.executionOrder !== index) {
        throw new Error(`complete trace event ${event.id} does not match step ${expected && expected.id}`);
      }
      const expectedSourceOrder = Number.isInteger(expected.sourceOrder)
        ? expected.sourceOrder : null;
      const actualSourceOrder = Number.isInteger(event.sourceOrder) ? event.sourceOrder : null;
      if (['b', 'c', 'd'].includes(expected.phase) && expectedSourceOrder === null
          && !expected.projectedOccurrence) {
        throw new Error(`complete trace event ${event.id} has no source order`);
      }
      if (expectedSourceOrder !== actualSourceOrder) {
        throw new Error(`complete trace event ${event.id} has the wrong source order`);
      }
      if (!['applied', 'skipped'].includes(event.status)) {
        throw new Error(`complete trace event ${event.id} has no execution status`);
      }
      assertEventChannelAttribution(event, stepChannelTargets(expected));
    }
    const phaseRank = STEP_PHASE_RANK[event.phase];
    if (Number.isInteger(event.sourceOrder) && !projected) {
      if (previousSource && (phaseRank < previousSource.phaseRank
          || (phaseRank === previousSource.phaseRank
            && event.sourceOrder <= previousSource.sourceOrder))) {
        throw new Error(`trace event ${event.id} is out of source order after ${previousSource.id}`);
      }
      previousSource = { id: event.id, phaseRank, sourceOrder: event.sourceOrder };
    }
  }
  return trace;
}

// Project the shared ordered event log onto one calculated output.  R7.3 deliberately
// keeps the event log atomic (one engine write can touch several fields), while this
// projection is what a stat's final-value output consumes.  The projection carries its
// editable base and displayed result separately so R7.4 can render those as the first and
// last lines without inventing either value from deltas.
//
// `stat:base` seeds the mutable record from zero. Permanent construction writes are expected
// to appear as their own preceding source events, making that seed a no-op relative to the
// projected running value and therefore invisible. Normalizing the seed's `from` to the running
// value keeps the chain continuous and makes a missed permanent-write attribution testable.
//
// `options.baseId` names that seeding step for a sequence that seeds under another id — the two
// attack-specific sequences seed from the record's own Resistance or Defense rather than from
// zero (`effectiveResistance:base` and its three siblings, `combat_effects.js`). A seed that
// writes nothing but the supplied base is then a no-op and drops out; a seed that writes more
// than the base — City Walls into EffectiveDefense, the DOS Vertigo subtraction — stays in the
// chain as the transform it is.
//
// A boundary event (`a:baseCopy`) carries no `changes`, so it is projected onto every field as a
// value-free marker at its own position: the reader sees where the permanent record ends and the
// recalculation begins. It moves the running value nowhere, so it is not a modifier — a consumer
// asking "did anything modify this stat" asks `traceHasWrites` below rather than reading the
// entry count, and a chain that holds the marker alone answers no.
function projectStatTrace(trace, field, base, result, options = {}) {
  const entries = [];
  let running = base;
  const baseId = options.baseId || 'stat:base';
  const ignoredIds = new Set(options.ignoreIds || []);

  for (const event of trace || []) {
    if (ignoredIds.has(event.id)) continue;
    if (event.boundary) {
      entries.push({
        id: event.id,
        source: event.source || { id: event.id, label: event.id },
        phase: event.phase,
        order: event.order,
        ...(Number.isInteger(event.traceOrder) ? { traceOrder: event.traceOrder } : {}),
        ...(typeof event.projectionOf === 'string' ? { projectionOf: event.projectionOf } : {}),
        ...projectedInvocationFields(event),
        boundary: true,
        from: running,
        to: running,
      });
      continue;
    }
    if (!event.changes
        || !Object.prototype.hasOwnProperty.call(event.changes, field)) continue;
    const change = event.changes[field];
    const from = event.id === baseId ? running : change.from;
    const to = change.to;
    if (from === to) continue;
    entries.push({
      id: event.id,
      source: event.source || { id: event.id, label: event.id },
      phase: event.phase,
      order: event.order,
      ...(Number.isInteger(event.traceOrder) ? { traceOrder: event.traceOrder } : {}),
      ...(typeof event.projectionOf === 'string' ? { projectionOf: event.projectionOf } : {}),
      ...projectedInvocationFields(event),
      from,
      to,
    });
    running = to;
  }

  return {
    field,
    ...(options.unit ? { unit: options.unit } : {}),
    base,
    entries,
    result,
  };
}

// Whether a projected chain contains anything that moved the value. The entry list is not the
// answer on its own: it also carries the boundary marker, which is a position rather than a
// write, so a stat nothing modified would otherwise present as modified.
function traceHasWrites(projected) {
  return !!(projected && Array.isArray(projected.entries)
    && projected.entries.some(entry => !entry.boundary));
}

// Append a transform which is applied after the main derivation record (for example the
// displayed Vertigo defense penalty).  No-op transforms stay absent, exactly like
// `recordStepTrace` entries.
function appendProjectedTraceEntry(projected, step, from, to) {
  if (!projected || from === to) return projected;
  projected.entries.push({
    id: step.id,
    source: traceSourceForStep(step),
    phase: step.phase,
    order: step.order,
    ...projectedInvocationFields(step),
    from,
    to,
  });
  projected.result = to;
  return projected;
}
