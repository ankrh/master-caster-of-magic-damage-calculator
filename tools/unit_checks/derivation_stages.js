// The To-Block context and the derivation stages deriveUnitStats exposes: the chance ledger
// and the staged records they are composed from.

'use strict';

const { assert, assertEqual, assertClose, baseUnitInput, evalInContext } = require('./assertions');

// Eldritch Weapon and Mystic Surge are one engine write reached under two names: MoM guards bit
// 0x00200000 as Eldritch Weapon, CoM 1 as Mystic Surge (`COMBAT_VERSION_SCOPES`, `steps.js`). No
// version admits both, so the pair is checked once per engine rather than on one fixture carrying
// both — which is what this check used to do, with no version passed at all.
//
// `com_6.08` is the CoM arm rather than `com2_1.05.11` because a `com2_` version wraps every
// return in the capped-chance profile object, which would put `.chance` in front of every value
// here and test the wrapper rather than the reduction.
function runToBlockChecks(ctx) {
  const unit = (toBlock, thrownType, rangedType) => ({
    toBlock,
    abilities: { eldritchWeapon: true, mysticSurge: true },
    thrownType,
    rangedType,
  });
  const a = unit(0.4, 'thrown', 'missile');
  const b = unit(0.5, 'none', 'none');

  // MoM: Eldritch Weapon live, Mystic Surge inert.
  const mom = ctx.buildToBlockContext(a, b, 0.05, 0.07, 'mom_1.31');
  assertClose(mom.bToBlockConventional, 0.43, 'MoM defender conventional block applies Vertigo');
  assertClose(mom.aToBlockConventional, 0.35, 'MoM attacker conventional block applies Vertigo');
  assertClose(mom.bToBlockVsAAll, 0.43, 'MoM has no Mystic Surge, so the all-attack block is unreduced');
  assertClose(mom.aToBlockVsBAll, 0.35, 'MoM opponent Mystic Surge is inert');
  assertClose(mom.bToBlockVsAMelee, 0.33, 'MoM Eldritch Weapon lowers defender melee block');
  assertClose(mom.bToBlockVsAThrEW, 0.33, 'MoM Eldritch Weapon lowers defender thrown block');
  assertClose(mom.bToBlockVsARangedEW, 0.33, 'MoM Eldritch Weapon lowers defender missile block');
  assertClose(mom.aToBlockVsBMelee, 0.25, 'MoM opponent Eldritch Weapon lowers attacker melee block');

  // CoM 1: Mystic Surge live, Eldritch Weapon inert. The melee value still falls, because Mystic
  // Surge reduces the all-attack block the melee value is taken from.
  const com = ctx.buildToBlockContext(a, b, 0.05, 0.07, 'com_6.08');
  assertClose(com.bToBlockConventional, 0.43, 'CoM 1 defender conventional block applies Vertigo');
  assertClose(com.aToBlockConventional, 0.35, 'CoM 1 attacker conventional block applies Vertigo');
  assertClose(com.bToBlockVsAAll, 0.33, 'CoM 1 Mystic Surge lowers defender block against all conventional attacks');
  assertClose(com.aToBlockVsBAll, 0.25, 'CoM 1 opponent Mystic Surge lowers attacker block');
  assertClose(com.bToBlockVsAMelee, 0.33, 'CoM 1 has no Eldritch Weapon, so melee takes no second reduction');
  assertClose(com.bToBlockVsAThrEW, 0.33, 'CoM 1 thrown takes no Eldritch Weapon reduction');
  assertClose(com.bToBlockVsARangedEW, 0.33, 'CoM 1 missile takes no Eldritch Weapon reduction');
  assertClose(com.aToBlockVsBMelee, 0.25, 'CoM 1 attacker melee takes no Eldritch Weapon reduction');
}

function runDerivationStageChecks(ctx) {
  runCreateUndeadRecordChecks(ctx);
  runCastExecutionChecks(ctx);
  runRustPresenceChecks(ctx);
  runDosScheduleChecks(ctx);
  runSummonAndAuraChecks(ctx);
  const version = 'com2_warlord_1.5.12.9';

  // Phase attribution is a step's declared position, so these assert on the emitted step
  // rather than on a bucket total. `null` means the effect emitted no step at all.
  // `deriveUnitStats` hands the builder its identity predicates separately from the ability map,
  // and the hero flag is one of them (F187) — a probe stating a hero through `abilities.unitType`
  // would build a state the page cannot produce. `predicates` is that third argument.
  const stepFor = (abilities, id, ver, predicates) => {
    const steps = ctx.getAbilityStatSteps(abilities, ver || version, predicates || {});
    const matches = steps.filter(step => step.id === id);
    assert(matches.length <= 1, `getAbilityStatSteps emits at most one '${id}' step`);
    return matches[0] || null;
  };
  const phaseOf = (abilities, id, ver, predicates) => {
    const step = stepFor(abilities, id, ver, predicates);
    return step ? step.phase : null;
  };

  assertEqual(phaseOf({ lucky: true }, 'lucky'), 'c',
    'Intrinsic Lucky is applied in region c, where +0x044C7 puts it');

  // The four magnitudes are proved by damage instead — `artificerMechanical*Warlord`, whose
  // resistance case is written against the script's +2.
  assertEqual(phaseOf({ artificer: true, mechanical: true }, 'artificer'), 'training',
    'Artificer ABase writes are training-time');

  assertEqual(phaseOf({ guardian: true }, 'guardian'), 'c',
    'The Guardian retort is region c, where +0x0B092 puts it');
  assertEqual(phaseOf({ rebuild: true }, 'rebuild', version, { isHero: false }), 'buffs',
    'Non-hero Rebuild ABase write is cast-time');
  assertEqual(phaseOf({ rebuild: true }, 'rebuild', version, { isHero: true }), 'b',
    'Hero Rebuild is reapplied in UnitCalcPre phase b');

  // D23: CoM2/Warlord apply Holy Bonus and Resistance to All as region-`e` stack auras, after
  // `d` and after the Warps. The DOS engines have no aura pass and keep them in `a`.
  // Which field each engine's Holy Bonus reaches is proved by damage: `holyBonusSkipsThrownCoM2`
  // against `holyBonusReachesMissileCoM2` for the modern narrow field, and
  // `holyBonusReachesThrownCoM1` for CoM 1's shared slot.
  assertEqual(phaseOf({ holyBonus: 3 }, 'holyBonus'), 'e',
    "CoM2/Warlord run Holy Bonus in region e's aura pass");
  assertEqual(phaseOf({ holyBonus: 3 }, 'holyBonus', 'mom_1.31'), 'a',
    'MoM has no aura pass and keeps Holy Bonus in phase a');
  assertEqual(phaseOf({ resistanceToAll: 2 }, 'resistanceToAll'), 'e',
    'Resistance to All feeds the region-e Prayermaster aura');
  for (const modernVersion of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const misfortune = stepFor({ mislead: true }, 'mislead', modernVersion);
    assertEqual(misfortune.phase, 'e',
      `${modernVersion}: Misfortune is aura type 10 in the region-e aura pass`);
    assertEqual(JSON.stringify(misfortune.writes), JSON.stringify(['atk', 'def', 'res', 'rtb']),
      `${modernVersion}: Misfortune emits one atomic four-stat aura step`);

    const afterClamp = ctx.deriveUnitStats(baseUnitInput({
      version: modernVersion, atk: 0, def: 0, res: 0,
      rtb: 1, rtbType: 'missile', modernAttacks: { ranged: { strength: 1, type: 'missile' } },
      markedAbilities: { mindStorm: true, mislead: true },
    }));
    assertEqual(afterClamp.atk, -1,
      `${modernVersion}: Misfortune subtracts melee after the terminal zero clamp`);
    assertEqual(afterClamp.def, -1,
      `${modernVersion}: Misfortune subtracts Defense after the terminal zero clamp`);
    assertEqual(afterClamp.res, -1,
      `${modernVersion}: Misfortune subtracts Resistance after the calculator's terminal floor`);
    assertEqual(afterClamp.rtb, -1,
      `${modernVersion}: base Ranged remains eligible when an earlier write and clamp reduce it to zero`);
    // C03.M made Mind Storm a native request too, so both marks write only in post-cast passes;
    // the order claim is read off the final pass, as the Supreme Light case below explains.
    const clampTraceIds = afterClamp.statTrace.map(entry => entry.id);
    const clampFinalPass = clampTraceIds.slice(clampTraceIds.lastIndexOf('baseCopy'));
    const clampIndex = clampFinalPass.indexOf('clamp');
    const misfortuneIndex = clampFinalPass.indexOf('mislead');
    assert(clampIndex >= 0 && clampIndex < misfortuneIndex,
      `${modernVersion}: the trace keeps the terminal clamp before Misfortune aura type 10`);

    const beforeSupremeLight = ctx.deriveUnitStats(baseUnitInput({
      version: modernVersion, atk: 1, def: 1, res: 3,
      rtb: 1, rtbType: 'magic', modernAttacks: { ranged: { strength: 1, type: 'magic' } },
      markedAbilities: { mislead: true, supremeLight: true },
    }));
    // One recalculation is what the order claim is about. Native execution runs the modern
    // recalculation twice, and the two keys sit differently in it: Misfortune is an admitted cast
    // whose mark is cleared, so it writes only in the post-cast pass, while Supreme Light is an
    // uncleared combat global that writes in both. A whole-trace `findIndex` therefore compares
    // the first pass's Supreme Light against the second pass's Misfortune. Reading the final pass
    // asks the same question of the recalculation that produces the published number.
    // G01.M made this reachable: Supreme Light used to force the whole run flat.
    const supremeTraceIds = beforeSupremeLight.statTrace.map(entry => entry.id);
    const supremeFinalPass = supremeTraceIds.slice(supremeTraceIds.lastIndexOf('baseCopy'));
    const supremeIndex = supremeFinalPass.indexOf('supremeLight');
    const preSupremeMisfortuneIndex = supremeFinalPass.indexOf('mislead');
    assert(preSupremeMisfortuneIndex >= 0 && preSupremeMisfortuneIndex < supremeIndex,
      `${modernVersion}: Misfortune remains before Supreme Light in the region-e trace`);
    assertEqual(beforeSupremeLight.def, 0,
      `${modernVersion}: Supreme Light reads Resistance after Misfortune's atomic decrement`);

    const createdRanged = ctx.deriveUnitStats(baseUnitInput({
      version: modernVersion, rtb: 0, rtbType: 'none',
      markedAbilities: { focusMagic: true, mislead: true }, modernAttacks: {},
    }));
    assertEqual(createdRanged.modernAttacks.ranged.strength, 3,
      `${modernVersion}: Misfortune does not subtract from Ranged created after the persistent base record`);
    assert(!createdRanged.modernAttacks.ranged.modifierTrace.entries
      .some(entry => entry.id === 'mislead'),
    `${modernVersion}: a created Ranged channel emits no Misfortune ranged trace write`);

    // Holy Bonus and Misfortune both test `B.ranged > 0` (Units.RecalculateUnits.pas:2535,
    // :2599), so a Ranged channel created after the permanent record takes neither; Guiding
    // Beacon tests the calculated `U.ranged > 0` (:2543) and takes it. That is what separates
    // the two gates in one aura pass — the record each reads, not the slot each writes.
    for (const auraSource of ['innateAbilities', 'markedAbilities']) {
      const createdRangedWithAuras = ctx.deriveUnitStats(baseUnitInput({
        version: modernVersion, rtb: 0, rtbType: 'none',
        innateAbilities: auraSource === 'innateAbilities' ? { holyBonus: 2 } : {},
        markedAbilities: { focusMagic: true, mislead: true, guidingBeaconAura: 2,
          ...(auraSource === 'markedAbilities' ? { holyBonus: 2 } : {}) },
        modernAttacks: {},
      }));
      assertEqual(createdRangedWithAuras.modernAttacks.ranged.strength, 5,
        `[${auraSource}] ` + (`${modernVersion}: a created Ranged channel takes Guiding Beacon but neither permanent-record aura`));
      const createdAuraIds = createdRangedWithAuras.modernAttacks.ranged.modifierTrace.entries
        .map(entry => entry.id);
      assert(createdAuraIds.includes('guidingBeaconAura')
        && !createdAuraIds.includes('holyBonus') && !createdAuraIds.includes('mislead'),
      `[${auraSource}] ` + (`${modernVersion}: calculated and permanent Ranged gates remain isolated in one aura pass`));
  }
    const hero = ctx.deriveUnitStats(baseUnitInput({
      version: modernVersion, unitType: 'hero', atk: 2, def: 2, res: 2,
      rtb: 2, rtbType: 'missile', modernAttacks: { ranged: { strength: 2, type: 'missile' } },
      markedAbilities: { mislead: true },
    }));
    assertEqual(hero.atk, 1,
      `${modernVersion}: an eligible live non-Fantastic hero receives Misfortune`);
    assert(hero.statTrace.some(entry => entry.id === 'mislead'),
      `${modernVersion}: an eligible hero emits the atomic Misfortune trace event`);

    const thrown = ctx.deriveUnitStats(baseUnitInput({
      version: modernVersion, rtb: 2, rtbType: 'thrown',
      modernAttacks: { thrown: { strength: 2, type: 'thrown' } }, markedAbilities: { mislead: true },
    }));
    assertEqual(thrown.rtb, 2,
      `${modernVersion}: Misfortune does not subtract from the independent Thrown channel`);

    const fantastic = ctx.deriveUnitStats(baseUnitInput({
      version: modernVersion, unitType: 'normal', atk: 2, def: 2, res: 2,
      rtb: 2, rtbType: 'missile', modernAttacks: { ranged: { strength: 2, type: 'missile' } },
      markedAbilities: { combatSummoned: true, mislead: true },
    }));
    assertEqual(fantastic.abilities.liveFantastic, true,
      `${modernVersion}: the test subject becomes Fantastic before the aura gate`);
    assertEqual(fantastic.atk, 2,
      `${modernVersion}: Misfortune remains inert on a live Fantastic unit`);
    assert(!fantastic.statTrace.some(entry => entry.id === 'mislead'),
      `${modernVersion}: an ineligible Fantastic unit emits no Misfortune trace event`);
  }
  const linkedMisfortune = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_warlord_1.5.12.9', unitType: 'fantastic_nature', atk: 2, def: 2, res: 2,
    rtb: 2, rtbType: 'missile', modernAttacks: { ranged: { strength: 2, type: 'missile' } },
    markedAbilities: { spiritLink: true, mislead: true },
  }));
  assertEqual(linkedMisfortune.abilities.liveFantastic, false,
    'Warlord Spirit Link clears Fantastic before the Misfortune aura gate');
  assertEqual(linkedMisfortune.atk, 1,
    'A base-Fantastic unit qualifies for Misfortune after Spirit Link makes it live non-Fantastic');
  assertEqual(phaseOf({ spiritLink: true }, 'spiritLink'), 'buffs',
    'Spirit Link writes +2 Resistance permanently to ABase when cast');

  // F245: the cast's three permanent writes. `buffs:spiritLink:fantastic` clears the Fantastic
  // flag ahead of `a:baseCopy`, so it is off the record every later gate reads;
  // `buffs:spiritLink:level` puts the base level back to Recruit behind it. Asserted through
  // derived outputs at three production call sites rather than by reading the record: the level
  // ladder (`training:veterancy` overwritten at `buffs:spiritLink:level`, with
  // `c:level:fantastic` no longer firing), Bad Moon's `!runCtx.base.fantastic` arm (F244.3h
  // retired the pre-sequence `permanentFantastic` spelling there), and the reform's `NOTSAPIENS`
  // gate. Mutation-tested: reverting any one of those consumers to the template flag
  // (`!isFantasticBase`) fails exactly one assertion below. The *relative rank* of
  // `buffs:spiritLink:fantastic` and `buffs:destiny` is not asserted anywhere in this suite and
  // deliberately is not: the manifest is the ordering authority, so a check restating it would
  // assert a constant against itself. It is defended by measurement instead — the preset
  // `spiritLinkApotheosisKeepsPermanentFantasticWarlord` is the one fixture in the corpus that
  // marks both, and swapping the two chain entries moves the damage it pins from 2.0 to 8.0
  // (F262). Restoring the retired `spiritLinkLevelWidening` term
  // does **not** fail, and that is the retirement being complete rather than a gap here: its
  // training occurrence was already vacuous (Warlord satisfies `isCoM2`) and its
  // `c:level:fantastic` occurrence is now a no-op, `ctx.base.fantastic` being false wherever it
  // would have fired.
  //
  // The loadout gate is no longer one of those call sites, and that is F262 rather than a gap:
  // `training:weaponQuality` reads the permanent Fantastic flag as it stands at its own
  // `training` rank, four phases ahead of the cast, so a base-Fantastic card is unequipped
  // whether or not Spirit Link is marked. The material is a stored flag the training city writes
  // once and no later cast re-runs.
  const linkedCard = over => baseUnitInput({
    version: 'com2_warlord_1.5.12.9', unitType: 'fantastic_nature', atk: 4, def: 4, res: 6,
    rtb: 0, rtbType: 'none', modernAttacks: {}, level: 'elite', ...over });
  const linkedEquipped = ctx.deriveUnitStats(linkedCard({
    weapon: 'adamantium', markedAbilities: { spiritLink: true } }));
  const unlinkedEquipped = ctx.deriveUnitStats(linkedCard({
    weapon: 'adamantium', innateAbilities: {}, markedAbilities: {} }));
  assertEqual(unlinkedEquipped.weapon, 'normal',
    'a base-Fantastic Warlord unit is unequipped: the loadout gate discards the stated material');
  assertEqual(linkedEquipped.weapon, 'normal',
    'and Spirit Link does not equip it retroactively: the cast clears the permanent Fantastic '
    + 'flag at buffs, four phases behind the training write that reads it (F262)');
  const normalEquipped = ctx.deriveUnitStats(linkedCard({
    unitType: 'normal', weapon: 'adamantium', innateAbilities: {}, markedAbilities: {} }));
  const destinyEquipped = ctx.deriveUnitStats(linkedCard({
    unitType: 'normal', weapon: 'adamantium', markedAbilities: { destiny: true } }));
  assertEqual(normalEquipped.weapon, 'adamantium',
    'a normal Warlord unit keeps the material its city gave it');
  assertEqual(destinyEquipped.weapon, 'adamantium',
    "and Destiny's later B.Fantastic := True does not take it away: no material block in either "
    + 'engine family carries a Fantastic gate, and the flag it reads is never cleared (F262)');
  assertEqual(unlinkedEquipped.lvl.atk, 0,
    'and c:level:fantastic zeroes the stated level for the unlinked one');
  assertEqual(linkedEquipped.lvl.atk, 0,
    'while the Spirit-Linked one is put back to Recruit by the cast itself, at buffs rather than c');
  // F245's claim is that Spirit Link's **own cast** leaves the unit at Recruit, not the Fantastic
  // rule — and the trace that carries it is execution-mode specific, because the two modes make
  // the write in different places. Flat runs the whole chain once, so the write is the
  // `buffs:spiritLink:level` step and `statTrace` shows it. Cast applies the cast to the permanent
  // record through `spiritLink:script:level` (destination `BaseUnits[0]`), which `publish`
  // deliberately filters out of `statTrace`, so the claim is asserted against the execution trace
  // there. Since T07.M admitted the stated level and material, this card runs cast.
  const spiritLinkLevelWrite = linkedEquipped.statTrace.some(e => e.id === 'spiritLink:level')
    || linkedEquipped.castExecution.trace.some(e => e.id === 'spiritLink:script:level'
      && e.changes && e.changes.level && e.changes.level.to === 'normal');
  assert(spiritLinkLevelWrite, "and Spirit Link's own cast is the step that did it");
  // The companion half is an ordering claim, not an absence claim. `c:level:fantastic` reads the
  // permanent flag, so once the cast has cleared it the rule cannot fire again. Flat has no
  // pre-cast recalculation at all, so it never fires; cast recalculates before the cast is
  // applied, where the flag legitimately still stands, and every firing is on that side of the
  // clear. Asserting plain absence would measure the execution mode rather than the rule.
  const castTrace = linkedEquipped.castExecution.trace;
  const permanentClear = castTrace.findIndex(e => e.id === 'spiritLink:script:fantastic');
  const fantasticRuleFirings = castTrace
    .map((e, index) => (e.id === 'level:fantastic' ? index : -1)).filter(index => index >= 0);
  assert(permanentClear >= 0 && fantasticRuleFirings.every(index => index < permanentClear),
    'while c:level:fantastic never fires after the cast cleared the base record it reads');
  const linkedBadMoon = ctx.deriveUnitStats(linkedCard({
    level: 'normal', markedAbilities: { spiritLink: true, badMoon: true } }));
  const unlinkedBadMoon = ctx.deriveUnitStats(linkedCard({
    level: 'normal', markedAbilities: { badMoon: true } }));
  assertEqual(unlinkedBadMoon.res, 6,
    "Bad Moon's permanent-record arm refuses a base-Fantastic unit");
  assertEqual(linkedBadMoon.res, 5,
    'and admits the same unit once Spirit Link has cleared that flag');
  // F244.3h: Breakthrough's `not B.Fantastic` admission ($005A376D..$005A3DDE) moved from a
  // decision not to *create* `c:breakthrough:normal` to the step's own `when` over `ctx.base`.
  // The damage both directions produce is pinned by two presets; what is asserted here is the
  // structural half those cannot express — that the step is composed either way and reports
  // itself skipped rather than being absent, which is what makes the exclusion visible in the
  // chain dump and to `STEP_VERSION_SCOPES`' complement check (the F244.1 census's defect 4).
  const breakthroughCard = over => baseUnitInput({
    version: 'com2_1.05.11', unitType: 'normal', atk: 1, def: 0, res: 3, hp: 10,
    rtb: 0, rtbType: 'none', modernAttacks: {}, ...over });
  const breakthroughEvent = card => ctx.deriveUnitStats(card).statExecutionTrace
    .find(event => event.id === 'breakthrough:normal');
  const plainBreakthrough = breakthroughEvent(breakthroughCard({
    markedAbilities: { breakthrough: 'melee' } }));
  const destinyBreakthrough = breakthroughEvent(breakthroughCard({
    markedAbilities: { breakthrough: 'melee', destiny: true } }));
  assert(plainBreakthrough && plainBreakthrough.status === 'applied',
    'c:breakthrough:normal is composed and fires on a permanently non-Fantastic unit');
  assert(destinyBreakthrough && destinyBreakthrough.status === 'skipped',
    'and is still composed, reporting itself skipped, once Destiny writes the permanent flag '
    + '- a step present and unfired rather than a step never built (F244.3h)');
  assert(!breakthroughEvent(breakthroughCard({ innateAbilities: {}, markedAbilities: {} })),
    'while a card with no Breakthrough composes no step at all, which is the enchantment gate '
    + 'rather than the block term');

  // Destiny's `B.Fantastic := True` is a write the recalculation re-makes on every pass and it is
  // ranked after the clear, so it wins on the flag. Read through the reform's `NOTSAPIENS` gate,
  // which is a `ctx.base` reader: the loadout gate used to show it too and does not any more, its
  // `training` rank standing ahead of both writes (F262).
  // `SMultiLabel := 14` is not re-asserted away with the flag, so the reform's `NOTSAPIENS` gate
  // still admits the unit. Since F263 the label is a record field too — `buffs:spiritLink:sapiens`
  // writes it and `outlanderSapiensAt` reads it off `ctx.base` beside the flag — so this is a
  // **value** witness of a gate whose two terms are both record reads. `runSapiensLabelChecks`
  // (`ability_origins.js`) is its structural counterpart, over the label's two writers and the
  // block's own `IF BASEFANTASTIC(TU)`; this one is kept because it is the only assertion that
  // takes the answer as a stat rather than as a step status, and it reaches the Sapiens tail
  // through Radio/Ballistics/Xenopsychology rather than through Bombs & Grenades.
  const reformCard = over => baseUnitInput({
    version: 'com2_warlord_1.5.12.9', unitType: 'fantastic_nature', atk: 4, def: 4, res: 6,
    rtb: 6, rtbType: 'missile',
    modernAttacks: { ranged: { strength: 6, type: 'missile' } }, ...over });
  const REFORM = { ballisticsTraining: true, xenopsychology: true,
    radio: true };
  const reformDestinyLinked = ctx.deriveUnitStats(reformCard({
    innateAbilities: { outlanderWizard: true }, markedAbilities: { ...REFORM, spiritLink: true, destiny: true } }));
  const reformDestinyPlain = ctx.deriveUnitStats(reformCard({
    innateAbilities: { outlanderWizard: true }, markedAbilities: { ...REFORM, destiny: true } }));
  assertEqual(reformDestinyPlain.toHitRtb, 0.3,
    'a permanently Fantastic Outlander unit is outside the Sapiens tail');
  assertEqual(reformDestinyLinked.toHitRtb, 0.5,
    "but Spirit Link's SMultiLabel 14 label survives Destiny's Fantastic write and admits it");

  // Which fields modern Animated and Black Prayer reach is proved by the four channel strengths
  // and the untouched Doom Gaze in `runDeriveUnitStatsChecks`.

  // D24/D25: both engines write Supreme Light and Tactician after their Warp block, and each
  // is emitted as a version-exclusive step rather than as a version predicate.
  assertEqual(phaseOf({ supremeLight: true }, 'supremeLight'), null,
    'Supreme Light is one step in stats.js, not an ability step, outside CoM 1');
  assertEqual(phaseOf({ supremeLight: true }, 'supremeLight', 'com_6.08'), null,
    "CoM 1's Supreme Light is likewise one step in stats.js");
  const tacticianCoM2 = stepFor({ tactician: true }, 'tactician');
  assertEqual(tacticianCoM2.phase, 'c', 'Tactician is region c (+0x0C890), not a');
  assertEqual(tacticianCoM2.afterWarp, true, 'and it runs after the Warp block');
  const tacticianCoM1 = stepFor({ tactician: true }, 'tactician', 'com_6.08');
  assertEqual(tacticianCoM1.phase, 'c', "CoM 1's Tactician retort is also region c (0x90AB4)");
  assertEqual(tacticianCoM1.afterWarp, true, 'and also after Warp Creature');
  // The modern hero grant's narrow conventional-Ranged target is proved by the four channel
  // strengths in `runDeriveUnitStatsChecks`, and its live-strength gate by the same suite's
  // `tacticianReadsLiveRanged`.

  const mixedAbilities = {
    artificer: true,
    mechanical: true,
    holyBonus: 2,
    prayer: true,
    rust: true,
    favoredTerrain: true,
  };
  const mixed = ctx.getAbilityStatSteps(mixedAbilities, version);
  const phases = ['template', 'training', 'immunities', 'buffs', 'debuffs',
    'a', 'b', 'c', 'd', 'e'];
  const byPhase = {};
  for (const step of mixed) (byPhase[step.phase] = byPhase[step.phase] || []).push(step);
  assert(Object.keys(byPhase).every(phase => phases.includes(phase)),
    'Every emitted step carries a known phase');
  // Emission is in source order, which is *not* phase order — Artificer is `training` and comes
  // near the end. Partitioning by phase is therefore the caller's job, not something to be
  // assumed. `lucky` and `rebuild` appear without being asked for because each reads a grantable
  // flag off the record at its own position, and the five Outlander reform writes appear because
  // their `when` reads the reform record this harness does not supply — so emission is a superset
  // and the `when` is the gate (F202, F244.3d, F244.3e).
  //
  // C09.a.D adds `ironSkin` and `stoneSkin` to the unasked-for set, for exactly the reason `lucky`
  // and `rebuild` are already in it: each now reads its native carrier off the record at its own
  // position rather than reading the card's ability map, so it has to be emitted whether or not
  // this harness marks it. A step emitted only where the card marks the key could never fire from
  // a carrier an admitted cast wrote, which is the whole point of the migration. The claim this
  // assertion makes — source order, emission as a superset, the `when` as the gate — is unchanged.
  //
  // C05.a.D / C05.a.M add `animated` on the same ground, and it is the strictest case of it so
  // far: its `when` reads the carrier and *nothing else*, because both engine blocks do
  // (`if (ench & UE_ANIMATED)` at com1:0x8F4D0, `if U.EnchantmentFlags[EncAnimated]` at
  // $0059F7D8). So it is emitted here — this harness marks no key — and refused by its `when`.
  assertEqual(mixed.map(step => step.id).join(','),
    'holyBonus,animated,lucky,prayer,ironSkin,stoneSkin,rust,favoredTerrain,armorclad,'
    + 'militaryDrilling,powerEngine,temporalDrive,magitekScience,artificer,rebuild',
    'Steps are emitted in source order, which the caller partitions by phase');
  assertEqual(mixed.map(step => step.phase).join(','),
    'e,c,c,c,c,c,d,d,training,training,training,training,training,training,buffs',
    'Emission order is not phase order');
}

module.exports = { runToBlockChecks, runDerivationStageChecks };

function runDosScheduleChecks(ctx) {
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const input = baseUnitInput({ version, identity: ctx.createUnitIdentity({version, templateId:50,
      baseRace:'High Men', baseFantastic:false}), markedAbilities:{} });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    program.initialize(state);
    state.persistent.enchantments = 0x1000;
    state.calculated.item_enchantments = 0x100000;
    state.calculated.enchantments = 0x801000;
    state.calculated.fantastic = true;
    const start = state.execution.invocations.length;
    ctx.runDosConstructor(state, program.routines);
    if (version !== 'mom_1.31') assertEqual(state.calculated.fantastic, false,
      `${version}: constructor recopies the template Fantastic bit`);
    ctx.runDosBattlefield(state, program.routines);
    const calls = state.execution.invocations.slice(start);
    const specials = calls.filter(call => call.routine === 'dos.specials');
    assertEqual(specials[0].arguments.enchantments, 0x101000, `${version}: constructor source P|I`);
    assertEqual(specials[1].arguments.enchantments, 0x800000, `${version}: field source B & ~P`);
    assertEqual(calls.find(call => call.routine === 'dos.constructor.hp').arguments.enchantments, 0x1000,
      `${version}: constructor HP receives persistent mask independently`);
    assertEqual(calls.find(call => call.routine === 'dos.battlefield.hp').arguments.enchantments, 0x901000,
      `${version}: field HP receives P|B|I independently`);
    if (version === 'mom_1.31') {
      const maskInterval = calls.find(call => call.routine === 'dos.battlefield.toMask');
      assert(state.executionTrace.materialize().some(event => event.id === 'trueLight'
        && event.invocation?.id === maskInterval.id),
      '1.31 field globals execute after the persistent mutation snapshot');
    }
  }
  const input = baseUnitInput({ version:'com_6.08', identity:ctx.createUnitIdentity({version:'com_6.08',
    templateId:50,baseRace:'High Men',baseFantastic:false}),markedAbilities:{} });
  const program = ctx.buildUnitCastProgram(input.version);
  const state = ctx.createCastState(input.version,program.prepare(input));
  program.initialize(state);
  state.calculated.enchantments = 4;
  ctx.runDosBattlefield(state,program.routines);
  const call = state.execution.invocations.filter(call=>call.routine==='dos.specials').at(-1);
  const local = state.executionTrace.materialize().filter(event=>event.invocation?.id===call.id);
  assertEqual(call.arguments.mutations,0,'Blood Lust starts with the immutable field-call zero argument');
  assert(local.find(event=>event.id==='undead')?.status==='applied',
    'Blood Lust local mutation reaches the later Undead block within the same invocation');
  assert(state.trace.some(event=>event.id==='bloodLust:persistentMutation' && event.destination==='persistent'),
    'Blood Lust mutation has its own persistent write in the actual source invocation');
  const presetContext = require('../calculator_sources').loadPresetContext();
  const rows = require('vm').runInContext(`['f277SummonBeforeSurvival', 'f277SummonThenHolyWeapon'].map(key => {
    const card = presetToCardState(key, PRESETS[key]);
    const result = deriveUnitStats(cardStateToDerivationInput(card.a, card.globals));
    return { key, execution: result.castExecution, traces: result.modifierTraces };
  })`, presetContext);
  for (const row of rows) {
    const cast = row.key.endsWith('HolyWeapon');
    assertEqual(row.execution.mode, 'cast', `${row.key}: public fixture reaches the DOS executor`);
    const calls = row.execution.invocations;
    const names = calls.map(call => call.routine);
    assertEqual(names.filter(name => name === 'dos.initial.externalContext').length, 1,
      `${row.key}: caller conversion occurs once, never at the post-cast constructor`);
    const firstHp = names.indexOf('dos.constructor.hp');
    const caller = names.indexOf('dos.initial.externalContext');
    const field = names.indexOf('dos.battlefield.toMutationRead');
    assert(firstHp < caller && caller < field, `${row.key}: complete constructor precedes caller and battlefield`);
    const specials = calls.filter(call => call.routine === 'dos.specials');
    assertEqual(specials.map(call => call.arguments.mutations).join(','), cast ? '0,0,1,0' : '0,0',
      `${row.key}: Catapult persistent overwrite does not rewrite the first saved mutations argument`);
    // F315: the cast mask now arrives at the post-cast *constructor* Specials, not the
    // battlefield one, because the overland cast writes the permanent carrier. The position
    // within the post-cast pair is the claim; that it is the third of four, not the first two,
    // is still what separates the cast from the initial calculation.
    assertEqual(specials.map(call => call.arguments.enchantments).join(','), cast ? '0,0,8388608,0' : '0,0',
      `${row.key}: only the post-cast constructor Specials receives the cast mask`);
    const helpers = calls.filter(call => ['dos.constructor.hp', 'dos.battlefield.hp'].includes(call.routine));
    assertEqual(helpers.map(call => call.routine).join(','), cast
      ? 'dos.constructor.hp,dos.battlefield.hp,dos.constructor.hp,dos.battlefield.hp'
      : 'dos.constructor.hp,dos.battlefield.hp', `${row.key}: distinct HP helpers occupy both calls`);
    const trace = row.execution.trace;
    assert(trace.some(event => event.id === 'dos.constructor.catapultMutation' && event.destination === 'persistent'),
      `${row.key}: constructor mutation is traced on its permanent destination`);
    if (cast) {
      const reset = trace.find(event => event.id === 'dos.constructor.abilitiesCopy' && event.changes.fantastic);
      assert(reset && reset.changes.fantastic.from === true && reset.changes.fantastic.to === false,
        'Holy Weapon constructor recopies Fantastic after the caller grant');
      const second = calls.filter(call => call.routine === 'dos.constructor.toMask')[1];
      assertEqual(second.recordReads.calculated.race, 'Nature', 'recast constructor sees the retained caller race');
      assert(row.traces.toHitMelee.entries.some(event => event.occurrence?.invocationId),
        'hover projection retains executed invocation identity');
    }
  }
}

// Structural executor probes use synthetic writes, not sourced game-number claims.
function runCastExecutionChecks(ctx) {
  const routine = (name, recordName, fields, apply) => ({
    destination: recordName, record: state => state[recordName],
    steps: (state, args) => [{ id: name, phase: 'c', writes: fields,
      apply: record => apply(record, state, args) }],
  });
  const state = ctx.createCastState('mom_1.31', {
    template: {}, persistent: { flags: { first: false, locked: false }, stores: 0 },
    calculated: { temporary: 0 }, external: { recalculations: 0 },
  });
  const routines = {
    store: routine('store', 'persistent', ['flags', 'stores'], record => {
      record.flags.first = true; record.stores++;
    }),
    same: routine('same', 'persistent', ['flags'], record => { record.flags.first = true; }),
    recalc: routine('recalc', 'persistent', ['flags'], record => { record.flags.locked = true; }),
  };
  const continuation = (s, request) => {
    ctx.invokeCastRoutine(s, routines, 'recalc', {}, request);
    s.calculated.temporary = 0;
    s.external.recalculations++;
  };
  const program = { routines, initialize: s => { s.calculated.temporary = 9; }, handlers: {
    first: { admit: () => ({ admitted: true, reason: 'probe first' }), writeRoutine: 'store', continue: continuation },
    later: { admit: (s, req, read) => ({ admitted: !read('persistent', 'flags').locked,
      reason: 'probe current persistent lock' }), writeRoutine: 'store', continue: continuation },
    unchanged: { admit: () => ({ admitted: true, reason: 'probe unchanged store' }), writeRoutine: 'same', continue: continuation },
  } };
  ctx.executeCastRequests(state, program, ['first', 'later', 'unchanged'].map(key => ({ id: key, key })));
  assertEqual(state.persistent.stores, 1, 'earlier cast store is not replayed by recalculation or refusal');
  assertEqual(state.external.recalculations, 2, 'unchanged admitted store continues; refused cast does not');
  assertEqual(state.calculated.temporary, 0, 'calculated-only write follows the supplied reset');
  assert(state.persistent.flags.first && state.persistent.flags.locked, 'cast and recalculation mutations both survive');
  const admissions = state.events.filter(event => event.kind === 'admission');
  assertEqual(admissions.map(event => event.admitted).join(','), 'true,false,true', 'later admission sees earlier recalculation');
  assertEqual(state.events.filter(event => event.kind === 'application').map(event => event.changed).join(','),
    'true,false', 'nested changed store and admitted unchanged store are distinct');
  const firstWrite = state.trace.find(event => event.id === 'store');
  assertEqual(firstWrite.changes.flags.from.first, false, 'nested trace records pre-write flag');
  assertEqual(firstWrite.changes.flags.to.locked, false, 'later recalculation cannot rewrite cast trace');
  state.persistent.flags.locked = false;
  assertEqual(admissions[1].reads[0].value.locked, true, 'admission snapshot is not a live alias');
  assertEqual(firstWrite.destination, 'persistent', 'write trace identifies destination');
  const indices = [...state.events.map(event => event.executionIndex),
    ...state.executionTrace.materialize().map(event => event.executionIndex)];
  assertEqual(new Set(indices).size, indices.length, 'admission/application/write indices share one unique sequence');
  assert(state.executionTrace.materialize().some(event => event.id === 'same' && event.status === 'applied'),
    'complete ledger retains unchanged store');

  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const s = ctx.createCastState(version, { template: { battlePrefix: { Melee: 3 } },
      persistent: { unit_idx: 4, owner_idx: 2, Damage: 7, mutations: 5, enchantments: 1 },
      calculated: { retained: 23, item_enchantments: 0, enchantments: 0 }, external: {} });
    const calls = [];
    const names = ['dos.load.beforeConstructor', 'dos.load.afterDamage', 'dos.initial.externalContext',
      'dos.constructor.toMask', 'dos.constructor.maskToSpecials', 'dos.specials',
      'dos.constructor.afterSpecials', 'dos.battlefield.toMutationRead', 'dos.battlefield.toMask',
      'dos.battlefield.afterSpecials'];
    const rs = Object.fromEntries(names.map(name => [name, routine(name, 'calculated', ['probe', 'item_enchantments', 'enchantments'], (r, live, args) => {
      calls.push({ name, args: { ...args }, damage: r.damage[0] });
      if (name === 'dos.constructor.toMask') r.item_enchantments = 0x82;
      if (name === 'dos.constructor.maskToSpecials') r.item_enchantments = 0;
      if (name === 'dos.specials') {
        r.enchantments = 7;
      }
      r.probe = name;
    })]));
    const specialsSteps = rs['dos.specials'].steps;
    rs['dos.specials'].steps = (live, args) => [...specialsSteps(live, args), {
      id: 'probe.persistentMutation', phase: 'c', destination: 'persistent', writes: ['mutations'],
      apply: record => { record.mutations = 9; },
    }];
    ctx.initializeDosCastState(s, rs);
    const specials = calls.filter(call => call.name === 'dos.specials');
    assertEqual(specials.length, 2, `${version}: one constructor and one battlefield Specials call`);
    assertEqual(specials[0].args.enchantments, version === 'com_6.08' ? 3 : 0x83,
      `${version}: constructor uses saved mask and versioned item Land Link clear`);
    assertEqual(specials[0].args.mutations, 5, `${version}: constructor captures mutations before its prefix`);
    assertEqual(specials[1].args.enchantments, 6, `${version}: battlefield mask excludes permanent flags`);
    assertEqual(specials[1].args.mutations, version === 'mom_1.31' ? 9 : 0,
      `${version}: second call uses its own versioned mutation argument`);
    assertEqual(specials[0].damage, 0, `${version}: constructor precedes damage import`);
    assertEqual(specials[1].damage, 7, `${version}: battlefield sees regular damage`);
    assertEqual(s.calculated.retained, 23, `${version}: load projection retains unowned fields`);
    assertEqual(s.persistent.mutations, 9, `${version}: permanent routine mutation survives subsequent calls`);
    const mutationWrite = s.trace.find(event => event.id === 'probe.persistentMutation');
    assertEqual(mutationWrite.destination, 'persistent', `${version}: routine persistent write has its own destination`);
    assertEqual(mutationWrite.changes.mutations.from, 5, `${version}: persistent write trace starts at earlier state`);
    assertEqual(mutationWrite.changes.mutations.to, 9, `${version}: persistent write trace records carried state`);
    const invocations = s.execution.invocations.filter(call => call.routine === 'dos.specials');
    assert(invocations[0].id !== invocations[1].id, `${version}: shared routine has separate invocation identities`);
  }

  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const base = (extra = {}) => ({ dead: false, incombat: true, plane: 0, overlandx: 2, overlandy: 3,
      EnchantmentFlags: { EncMagic: true, aggregate: true }, ItemEnchantmentFlags: { item: true },
      CombatEnchantmentFlags: { combat: true }, OverlandEnchantmentFlags: { overland: true }, ...extra });
    const s = ctx.createCastState(version, { template: {}, persistent: { units: [base(), base({ dead: true }), base({ incombat: false })] },
      calculated: { units: [{ combatmaxmoves: 11, old: true }, { old: true }, { old: true }] }, external: {} });
    const order = [];
    const rs = Object.fromEntries(['entry', 'firstLoop', 'auraBoundary', 'secondLoop'].map(suffix => {
      const name = `modern.recalculate.${suffix}`;
      return [name, routine(name, 'external', ['probe'], (record, live, args) => {
        order.push(suffix);
        if (suffix === 'firstLoop') {
          assert(live.calculated.units[0].EnchantmentFlags.combat, `${version}: sources merged before first loop`);
        }
        if (suffix === 'secondLoop') {
          assertEqual(args.previousMovement[0].value, 11, `${version}: later movement reader receives value saved before copy`);
          assertEqual(args.previousMovement[1], undefined, `${version}: skipped slot has no invented movement value`);
        }
        record.probe = suffix;
      })];
    }));
    ctx.runModernRecalculation(s, rs, { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(order.join(','), 'entry,firstLoop,auraBoundary,secondLoop', `${version}: eligible first loop before aura and later loop`);
    assert(!('old' in s.calculated.units[0]), `${version}: full copy drops calculated-only fields`);
    assert(s.calculated.units[1].old && s.calculated.units[2].old, `${version}: filtered units retained`);
    const flags = s.calculated.units[0].EnchantmentFlags;
    assert(!flags.EncMagic && flags.aggregate && flags.item && flags.combat && flags.overland,
      `${version}: reset clears magic then merges all distinct carriers`);
    flags.aggregate = false;
    assert(s.persistent.units[0].EnchantmentFlags.aggregate, `${version}: calculated nested layers do not alias permanent layers`);
    assert(!ctx.modernUnitInRecalculation(base(), { com: false, tap: 0, tax: 9, tay: 3 }),
      `${version}: local tile filtering is not all-unit recalculation`);
  }

  // F320 retired the empty base race, so racelessness is no longer a way to leave a DOS
  // dependency unresolved: every identity now states a race, and `dosRaceByte` always answers.
  // This drives the same two claims through the domain's other standing DOS exclusion instead,
  // the hero one (`cast_execution.js`: `identity.ishero` -> 'hero constructor and equipment').
  // That refusal is the durable vehicle: hero equipment is scheduled after everything else
  // (CLAUDE.md, *Damage calculator purpose and non-goals*), so it outlives the migration.
  const input = baseUnitInput({ identity: { isHero: true } });
  input.version = 'mom_1.31';
  input.markedAbilities = { holyWeapon: true };
  const selected = ctx.selectUnitCastExecution(input);
  assertEqual(selected.mode, 'flat', 'unmigrated pilot stays on one whole flat run');
  const qualification = selected.qualification();
  assert(qualification.cells.some(cell => cell.status === 'unresolved'
    && cell.reason.includes('hero')), 'ledger names the hero dependency the domain excludes');
  assert(qualification.cells.some(cell => cell.key.startsWith('producer:') && cell.status === 'unresolved'),
    'qualification includes unselected recalculation producers');
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08',
    'com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { holyWeapon: true } });
    const result = ctx.deriveUnitStats(supplied);
    const ledger = result.castExecution;
    assertEqual(ledger.mode, 'cast', `${version}: complete basic domain executes the pilot`);
    const admissions = ledger.admissions.filter(event => event.kind === 'admission');
    assertEqual(admissions.length, 1, `${version}: one selected cast is attempted once`);
    assert(admissions[0].admitted, `${version}: named ordinary target admitted`);
    assert(admissions[0].reads.some(read => read.record === 'calculated'),
      `${version}: admission records its current calculated reads`);
    const calls = result.statInvocations;
    if (version.startsWith('com2')) {
      assertEqual(calls.filter(call => call.routine === 'modern.recalculate.firstLoop').length, 2,
        `${version}: initial and post-cast recalculation are distinct calls`);
    } else {
      const specials = calls.filter(call => call.routine === 'dos.specials');
      assertEqual(specials.length, 4, `${version}: two Specials calls per calculation`);
      // F315 inverted which of the two post-cast invocations sees the bit. The marked DOS Holy
      // Weapon is an overland cast on the permanent carrier, so the constructor's
      // `persistent.enchantments | calculated.item_enchantments` mask carries it and the
      // battlefield's `calculated.enchantments & ~persistent.enchantments` mask is empty. The
      // pair is what makes the layer observable at all: a write to `calculated` swaps them back.
      assertEqual(specials[2].arguments.enchantments, 0x00800000, `${version}: constructor reads the permanent/item mask the overland cast wrote`);
      assertEqual(specials[3].arguments.enchantments, 0, `${version}: battlefield's battle-only mask holds no permanent bit`);
    }
    const repeatProgram = ctx.buildUnitCastProgram(version);
    const repeatState = ctx.createCastState(version, repeatProgram.prepare(supplied));
    const first = ctx.unitCastRequests(supplied)[0];
    ctx.executeCastRequests(repeatState, repeatProgram,
      [first, { ...first, id: `${first.id}:second` }]);
    const repeated = repeatState.events.filter(event => event.kind === 'admission');
    assert(repeated[0].admitted && !repeated[1].admitted,
      `${version}: a later attempt reads presence left by the earlier admitted cast`);
    assertEqual(repeatState.events.filter(event => event.kind === 'application').length, 1,
      `${version}: the already-present second cast never writes its source again`);
    assertEqual(repeatState.execution.invocations.filter(call => call.requestId === `${first.id}:second`).length, 0,
      `${version}: the refused second attempt adds no recalculation`);
    const refused = { ...supplied, identity: { templateId: version === 'com_6.08' ? 151 : 50,
      baseRace: version.startsWith('com2') || version === 'com_6.08' ? 'High Men' : 'Nature',
      baseFantastic: version.startsWith('com2') } };
    const denied = ctx.deriveUnitStats(refused).castExecution;
    assertEqual(denied.mode, 'cast', `${version}: refusal belongs to the migrated domain`);
    assert(!denied.admissions.find(event => event.kind === 'admission').admitted,
      `${version}: the source-specific kind gate refuses`);
    assert(!denied.admissions.some(event => event.kind === 'application'),
      `${version}: refused cast has no source-layer application`);
  }
  // C02.M. The modern Shatter cast, whose structure no preset can reach. Three of its four claims
  // are numeric and are carried by fixtures (`shatterCastAdmittedCoM2`,
  // `shatterCastRefusedFantasticCoM2`, `shatterCastAdmittedFantasticWarlord`); the fourth is not.
  // The handler's immunity refusal and the source step's own `when` apply the same predicate at the
  // same rank, so with either one alone the *number* is unchanged - the corpus cannot tell an
  // admitted request that writes nothing from a refused one. That distinction is the migration's
  // whole point, so it is asserted here, in the suite that already owns admission structure, rather
  // than as a suite of its own.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { shatter: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'shatter');
    assert(request, `${version}: a marked Shatter states a cast request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const events = state.events.filter(event => event.kind === 'admission');
    assert(events[0].admitted, `${version}: an ordinary enemy target with an empty source is admitted`);
    assert(!events[1].admitted,
      `${version}: the repeat reads the cast source the first attempt occupied`);
    assert(state.persistent.units[0].CombatEnchantmentFlags.EncShatter,
      `${version}: the cast writes the combat layer its CastingLocation=255 record forces`);
    assert(state.calculated.units[0].EnchantmentFlags.EncShatter,
      `${version}: recalculation merges the cast source into the aggregate c:shatter reads`);
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      `${version}: the occupied second cast never writes its source again`);
    // The immunity refusal, which has to be an innate Magic Immunity: a marked one leaves the whole
    // run flat, because C01.M owns that cell and has not built it.
    const immune = { ...supplied, innateAbilities: { magicImmunity: true } };
    const denied = ctx.deriveUnitStats(immune).castExecution;
    assertEqual(denied.mode, 'cast', `${version}: an innate Magic Immunity stays in the migrated domain`);
    const deniedAdmission = denied.admissions.find(event => event.kind === 'admission'
      && event.requestId.endsWith('shatter:0'));
    assert(deniedAdmission && !deniedAdmission.admitted,
      `${version}: Magic Immunity refuses the Shatter request at admission, not only at the write`);
    // F308.4. The group-16 target class now lives at the cast, and the admission reads it on the
    // *calculated* record while `debuffs:shatter:cast` reads its own permanent write destination.
    // The two records are different objects, so "an admitted request writes nothing" is a state
    // the pair could reach; no fixture can see it, because a request that writes nothing publishes
    // the same number as a refused one. This is the check that fails if it ever happens, and it is
    // here rather than as a suite of its own because this block already owns Shatter's admission
    // structure. A permanently Fantastic card is the discriminating input: base CoM2 must refuse
    // it at the admission, Warlord's group-13 record must admit it *and write*.
    const fantasticInput = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men', baseFantastic: true },
      markedAbilities: { shatter: true } });
    const fantasticProgram = ctx.buildUnitCastProgram(version);
    const fantasticState = ctx.createCastState(version, fantasticProgram.prepare(fantasticInput));
    const fantasticRequest = ctx.unitCastRequests(fantasticInput).find(item => item.key === 'shatter');
    ctx.executeCastRequests(fantasticState, fantasticProgram, [fantasticRequest]);
    const fantasticAdmission = fantasticState.events.find(event => event.kind === 'admission');
    if (ctx.modernShatterNormalUnitGated(version)) {
      assert(!fantasticAdmission.admitted,
        `${version}: the group-16 record refuses a Fantastic target at the cast`);
    } else {
      assert(fantasticAdmission.admitted,
        `${version}: a group-13 record has no normal-unit arm and admits a Fantastic target`);
    }
    assertEqual(!!fantasticState.persistent.units[0].CombatEnchantmentFlags.EncShatter,
      fantasticAdmission.admitted,
      `${version}: an admitted Shatter writes its source and a refused one does not — the `
      + 'admission and the cast step read the same predicate on two different records');
  }
  // C02.M.b: the per-build Weakness records write the same combat flag, even though Warlord
  // groups [162] as 14 and base CoM2 groups it as 13.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { weakness: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'weakness');
    assert(request, `${version}: a marked Weakness states a cast request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: the first Weakness cast occupies the source and refuses a repeat`);
    assert(state.persistent.units[0].CombatEnchantmentFlags.EncWeakness,
      `${version}: Weakness writes the combat layer`);
    assert(state.calculated.units[0].EnchantmentFlags.EncWeakness,
      `${version}: recalculation merges Weakness into the consumer's aggregate`);
  }
  // C02.D.b. The DOS sibling shares one native bit across the three builds, but not one
  // Death-Immunity answer. Keep these structural claims in the existing cast-execution suite:
  // the numeric fixtures measure all three consumers and both sides of the version split.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { weakness: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'weakness');
    assert(request, `${version}: a marked DOS Weakness states a cast request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: Weakness occupies Combat_Effects and refuses a repeat`);
    assertEqual(state.calculated.Combat_Effects & 0x0020, 0x0020,
      `${version}: Weakness writes literal BUE_WEAKNESS 0x0020`);
    assertEqual(state.calculated.atk, version === 'com_6.08' ? 2 : 3,
      `${version}: continuation reaches the versioned Weakness consumer`);
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      `${version}: the refused repeat never applies its source write`);

    const immune = { ...supplied, innateAbilities: { magicImmunity: true } };
    const magicDenied = ctx.deriveUnitStats(immune).castExecution;
    const magicAdmission = magicDenied.admissions.find(event => event.kind === 'admission'
      && event.requestId.endsWith('weakness:0'));
    assert(magicAdmission && !magicAdmission.admitted,
      `${version}: innate Magic Immunity refuses Weakness at admission`);

    const deathImmune = { ...supplied, innateAbilities: { deathImmunity: true } };
    const deathResult = ctx.deriveUnitStats(deathImmune).castExecution;
    const deathAdmission = deathResult.admissions.find(event => event.kind === 'admission'
      && event.requestId.endsWith('weakness:0'));
    assertEqual(deathAdmission.admitted, version === 'com_6.08',
      `${version}: Death Immunity follows record 162's build-specific bypass`);
  }
  // C02.D.c. DOS Black Sleep has its own named class-13 binding and continuation. The first
  // attempt writes literal BUE_BLACK_SLEEP; repeat occupancy and Death Immunity refuse before
  // that store on every build. F323 then splits the immediate tail: 1.31/1.60 run constructor
  // and battlefield passes, while CoM 1 performs no local rebuild. The numeric fixtures exercise
  // the published combat readers; these assertions pin the carrier and schedule they cannot see.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { blackSleep: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'blackSleep');
    assert(request, `${version}: a marked DOS Black Sleep states a cast request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: Black Sleep occupies Combat_Effects and refuses a repeat`);
    assertEqual(state.calculated.Combat_Effects & 0x0040, 0x0040,
      `${version}: Black Sleep writes literal BUE_BLACK_SLEEP 0x0040`);
    assert(ctx.deriveUnitStats(supplied).abilities.blackSleep,
      `${version}: the DOS battle carrier publishes to every out-of-chain reader`);
    const requestRoutines = state.execution.invocations
      .filter(invocation => invocation.requestId === request.id)
      .map(invocation => invocation.routine);
    assertEqual(requestRoutines.includes('dos.constructor.toMask'), version !== 'com_6.08',
      `${version}: Black Sleep follows F323's build-specific local constructor continuation`);
    assertEqual(requestRoutines.includes('dos.battlefield.toMask'), version !== 'com_6.08',
      `${version}: Black Sleep follows F323's build-specific local battlefield continuation`);

    const deathImmune = { ...supplied, innateAbilities: { deathImmunity: true } };
    const deathResult = ctx.deriveUnitStats(deathImmune).castExecution;
    const deathAdmission = deathResult.admissions.find(event => event.kind === 'admission'
      && event.requestId.endsWith('blackSleep:0'));
    assert(deathAdmission && !deathAdmission.admitted,
      `${version}: Death Immunity refuses Black Sleep before the native store`);
  }
  // F330. Vertigo's player-screen admission and later resistance result are separate ledger
  // events. Existing-effect and Illusions Immunity refusals stop at the screen; Magic Immunity
  // admits selection and then guarantees resistance failure. Only a successful store reaches the
  // F324 continuation, whose local constructor/battlefield pair is absent in CoM 1.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { vertigo: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'vertigo');
    assert(request, `${version}: a marked DOS Vertigo states a cast request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    const resolutions = state.events.filter(event => event.kind === 'resolution');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: the target screen admits the first Vertigo and refuses its occupied repeat`);
    assertEqual(admissions[0].reads.map(read => read.field).join(','), 'Combat_Effects,Attribs_1',
      `${version}: target-screen admission reads the native repeat and Illusions fields only`);
    assertEqual(resolutions.length, 1, `${version}: only the screen-admitted Vertigo reaches resistance`);
    assert(resolutions[0].stage === 'resistance' && resolutions[0].succeeded,
      `${version}: ordinary Vertigo records assumed resistance success separately from admission`);
    assertEqual(state.calculated.Combat_Effects & 0x0001, 0x0001,
      `${version}: successful resistance writes literal BUE_VERTIGO 0x0001`);
    const requestRoutines = state.execution.invocations
      .filter(invocation => invocation.requestId === request.id)
      .map(invocation => invocation.routine);
    assertEqual(requestRoutines.includes('dos.constructor.toMask'), version !== 'com_6.08',
      `${version}: Vertigo follows F324's build-specific local constructor continuation`);
    assertEqual(requestRoutines.includes('dos.battlefield.toMask'), version !== 'com_6.08',
      `${version}: Vertigo follows F324's build-specific local battlefield continuation`);
    assert(!requestRoutines.includes('dos.cast.aggregation'),
      `${version}: the three common opaque calls do not become a modelled aggregation pass`);

    const magicInput = { ...supplied, innateAbilities: { magicImmunity: true } };
    const magicProgram = ctx.buildUnitCastProgram(version);
    const magicState = ctx.createCastState(version, magicProgram.prepare(magicInput));
    const magicRequest = ctx.unitCastRequests(magicInput).find(item => item.key === 'vertigo');
    ctx.executeCastRequests(magicState, magicProgram, [magicRequest]);
    const magicAdmission = magicState.events.find(event => event.kind === 'admission');
    const magicResolution = magicState.events.find(event => event.kind === 'resolution');
    assert(magicAdmission.admitted,
      `${version}: Magic Immunity does not refuse Vertigo at the target screen`);
    assert(magicResolution && magicResolution.stage === 'resistance' && !magicResolution.succeeded,
      `${version}: Magic Immunity fails Vertigo at the later resistance stage`);
    assertEqual(magicResolution.reads.map(read => read.field).join(','), 'Attribs_1',
      `${version}: resistance records its own native Magic-Immunity read`);
    assertEqual(magicState.calculated.Combat_Effects & 0x0001, 0,
      `${version}: failed resistance reaches neither the Vertigo store nor its continuation`);
    assertEqual(magicState.events.filter(event => event.kind === 'application').length, 0,
      `${version}: resistance failure is not misreported as a source-layer application`);

    const illusionInput = { ...supplied, innateAbilities: { illusionImmunity: true } };
    const illusionProgram = ctx.buildUnitCastProgram(version);
    const illusionState = ctx.createCastState(version, illusionProgram.prepare(illusionInput));
    const illusionRequest = ctx.unitCastRequests(illusionInput).find(item => item.key === 'vertigo');
    ctx.executeCastRequests(illusionState, illusionProgram, [illusionRequest]);
    const illusionAdmission = illusionState.events.find(event => event.kind === 'admission');
    assert(illusionAdmission && !illusionAdmission.admitted,
      `${version}: Illusions Immunity refuses Vertigo at the target screen`);
    assertEqual(illusionState.events.filter(event => event.kind === 'resolution').length, 0,
      `${version}: a target-screen refusal never reaches resistance`);
  }
  // F331. Mind Storm uses the same optional event-stage abstraction F330 introduced, but its
  // second event is the class-14 resolver rather than a resistance roll. The target screen reads
  // repeat occupancy and Illusions Immunity; a screen-admitted request is then checked in order
  // against resolver-local Magic and Illusions Immunity before the store. F325's successful tail
  // has the old-build local pair and CoM 1's aggregation/all-slot projection.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const supplied = baseUnitInput({ version, atk: 8,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { mindStorm: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'mindStorm');
    assert(request, `${version}: a marked DOS Mind Storm states a cast request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    const resolutions = state.events.filter(event => event.kind === 'resolution');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: the target screen admits fresh Mind Storm and refuses its occupied repeat`);
    assertEqual(admissions[0].reads.map(read => read.field).join(','), 'Combat_Effects,Attribs_1',
      `${version}: Mind Storm target admission reads repeat and Illusions fields, not Magic Immunity`);
    assertEqual(resolutions.length, 1,
      `${version}: only screen-admitted Mind Storm reaches the resolver`);
    assert(resolutions[0].stage === 'resolver' && resolutions[0].succeeded,
      `${version}: ordinary Mind Storm records resolver success separately from target admission`);
    assertEqual(resolutions[0].reads.map(read => read.field).join(','), 'Attribs_1',
      `${version}: the resolver records its own ordered immunity-field read`);
    assertEqual(state.calculated.Combat_Effects & 0x0008, 0x0008,
      `${version}: resolver success writes literal BUE_MIND_STORM 0x0008`);
    const requestRoutines = state.execution.invocations
      .filter(invocation => invocation.requestId === request.id)
      .map(invocation => invocation.routine);
    assertEqual(requestRoutines.includes('dos.cast.aggregation'), version === 'com_6.08',
      `${version}: Mind Storm follows F325's CoM-only aggregation continuation`);
    assert(requestRoutines.includes('dos.constructor.toMask'),
      `${version}: Mind Storm reaches the version-specific constructor continuation`);
    assert(requestRoutines.includes('dos.battlefield.toMask'),
      `${version}: Mind Storm reaches the version-specific battlefield continuation`);

    const magicInput = { ...supplied, innateAbilities: { magicImmunity: true } };
    const magicProgram = ctx.buildUnitCastProgram(version);
    const magicState = ctx.createCastState(version, magicProgram.prepare(magicInput));
    const magicRequest = ctx.unitCastRequests(magicInput).find(item => item.key === 'mindStorm');
    ctx.executeCastRequests(magicState, magicProgram, [magicRequest]);
    const magicAdmission = magicState.events.find(event => event.kind === 'admission');
    const magicResolution = magicState.events.find(event => event.kind === 'resolution');
    assert(magicAdmission && magicAdmission.admitted,
      `${version}: Magic Immunity does not refuse Mind Storm at the target screen`);
    assert(magicResolution && magicResolution.stage === 'resolver' && !magicResolution.succeeded,
      `${version}: Magic Immunity refuses Mind Storm in the later resolver`);
    assertEqual(magicState.calculated.Combat_Effects & 0x0008, 0,
      `${version}: resolver refusal reaches neither the Mind Storm store nor continuation`);
    assertEqual(magicState.events.filter(event => event.kind === 'application').length, 0,
      `${version}: resolver refusal is not misreported as an application`);

    const illusionInput = { ...supplied, innateAbilities: { illusionImmunity: true } };
    const illusionProgram = ctx.buildUnitCastProgram(version);
    const illusionState = ctx.createCastState(version, illusionProgram.prepare(illusionInput));
    const illusionRequest = ctx.unitCastRequests(illusionInput).find(item => item.key === 'mindStorm');
    ctx.executeCastRequests(illusionState, illusionProgram, [illusionRequest]);
    const illusionAdmission = illusionState.events.find(event => event.kind === 'admission');
    assert(illusionAdmission && !illusionAdmission.admitted,
      `${version}: Illusions Immunity refuses Mind Storm at the target screen`);
    assertEqual(illusionState.events.filter(event => event.kind === 'resolution').length, 0,
      `${version}: target-screen Illusions refusal never reaches the resolver`);

    // The binary repeats the Illusions guard in the resolver. Make that independently live by
    // changing only the battle record between the two modeled stages; this is a structural probe
    // of the resolver guard, not a claim that the calculator schedules such a producer here.
    const lateProgram = ctx.buildUnitCastProgram(version);
    const originalAdmit = lateProgram.handlers.mindStorm.admit;
    lateProgram.handlers.mindStorm.admit = (lateState, lateRequest, read) => {
      const result = originalAdmit(lateState, lateRequest, read);
      lateState.calculated.Attribs_1 |= 0x0008;
      return result;
    };
    const lateState = ctx.createCastState(version, lateProgram.prepare(supplied));
    ctx.executeCastRequests(lateState, lateProgram, [request]);
    const lateAdmission = lateState.events.find(event => event.kind === 'admission');
    const lateResolution = lateState.events.find(event => event.kind === 'resolution');
    assert(lateAdmission && lateAdmission.admitted,
      `${version}: the first-stage snapshot remains admitted before a later record change`);
    assert(lateResolution && !lateResolution.succeeded
      && lateResolution.reason.includes('Illusions Immunity'),
      `${version}: the resolver carries its own live Illusions-Immunity refusal`);
    assertEqual(lateState.calculated.Combat_Effects & 0x0008, 0,
      `${version}: resolver-local Illusions refusal suppresses the native store`);
    const orderedResolution = lateProgram.handlers.mindStorm.resolve(lateState, request,
      () => 0x0028);
    assert(!orderedResolution.succeeded && orderedResolution.reason.includes('Magic Immunity'),
      `${version}: the resolver tests Magic before Illusions Immunity when both bits stand`);
  }
  // Black Sleep's combat, spell-damage and immobility readers ask the calculated
  // aggregate. The combat cast continuation must produce it after the source write.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { blackSleep: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'blackSleep');
    assert(request, `${version}: Black Sleep states a cast request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: the first Black Sleep cast occupies its source`);
    assert(state.persistent.units[0].CombatEnchantmentFlags.EncBlackSleep,
      `${version}: Black Sleep writes the combat layer`);
    assert(state.calculated.units[0].EnchantmentFlags.EncBlackSleep,
      `${version}: continuation recalculates the aggregate for out-of-chain readers`);
  }
  // C10.a.D. The DOS Haste cast, whose two structural claims no preset can reach. The numeric
  // half has fixtures (`hasteCastAdmittedMoM131`, `hasteCastAdmittedRangedMoM160`), and they catch
  // a handler that stops admitting - but not these two, which is why they are here rather than as
  // more fixtures or a suite of their own:
  //
  //  * **The store.** The migrated cast writes `BATTLE_UNIT.Combat_Effects` bit `BUE_HASTE`
  //    `0x0800`, not the scalar `haste` field the modern builds keep. A fixture cannot see which
  //    word holds the flag, because `stats.js` projects either one back to the same published
  //    ability and the doubling is identical.
  //  * **The occupancy refusal.** The handler refuses a second Haste on a unit whose bit already
  //    stands. No card can reach that arm - nothing sets the bit before this rank, the only other
  //    reconstructed producer being a hero item's power inside the recompute, which is out of
  //    scope - so the request is driven twice here instead.
  //
  // `0x0800` is written out here rather than read from `DOS_COMBAT_EFFECT_FIELDS`, and that is
  // deliberate: a check that reads the constant it is checking asserts nothing about the
  // constant. This second statement of the bit is what makes changing the map's value fail -
  // measured, and it is the only check in the tree that does.
  //
  // All three DOS builds are exercised here. CoM 1 used to be covered here and by no fixture,
  // because the whole-run closure refused every CoM 1 card for want of a permanent type byte;
  // F309.2 narrowed that refusal and `hasteCustomCastCoM1` is now the corpus's CoM 1 witness.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { haste: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'haste');
    assert(request, `${version}: a marked Haste states a cast request`);
    // The prepared record is clear of the bit, which is what makes the occupancy term below mean
    // "the first attempt set it" rather than "something else did". This does **not** pin the
    // `castMarks` clear, and the reviewer's suggestion that it would was measured and is wrong:
    // removing `haste: false` from that clear leaves this assertion and the whole suite green,
    // because the mark is a card statement rather than a record value and `prepare` seeds
    // `Combat_Effects: 0` either way. The clear remains genuinely unfalsifiable - its only effect
    // is to stop `buffs:haste:cast` re-ORing a bit the handler already set, which is idempotent -
    // and that is stated at the clear itself rather than pretended away with a check.
    assertEqual(state.calculated.Combat_Effects & 0x0800, 0,
      `${version}: the prepared battle-unit effect word carries no Haste bit before any request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const events = state.events.filter(event => event.kind === 'admission');
    assert(events[0].admitted, `${version}: a friendly target with a clear effect word is admitted`);
    assert(!events[1].admitted,
      `${version}: the repeat reads the bit the first attempt set`);
    assertEqual(state.calculated.Combat_Effects & 0x0800, 0x0800,
      `${version}: the cast writes BUE_HASTE into the battle-unit effect word`);
    // C10.a.M replaced what this line used to say. Before that row the scalar was still seeded,
    // because the modern builds wrote it; now no build does, `haste` has left
    // `POSITIONED_GRANT_WRITES`, and the record carries no such field at all. Asserting its
    // absence is what fails if the key is put back on that list without a writer to justify it.
    assert(!('haste' in state.calculated),
      `${version}: and the record carries no scalar haste field at all - after C10.a.M no build `
        + 'writes one, so the key is off POSITIONED_GRANT_WRITES and out of the seed');
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      `${version}: the occupied second cast never writes its source again`);
  }
  // C10.b.D. F326 closes CoM 1 Focus Magic's complete bounded player path. Unlike Haste above,
  // the spell uses the enchantment-word three-carrier gate and writes the battle layer, and
  // unlike the two MoM builds the 0x0800 slot means Focus Magic here rather than Stone Skin.
  {
    const version = 'com_6.08';
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { focusMagic: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'CoM 1 Focus Magic alone selects the implemented cast program');
    const ordered = ctx.unitCastRequests({ ...supplied,
      markedAbilities: { haste: true, focusMagic: true, bless: true } }).map(item => item.key);
    assert(ordered.indexOf('haste') < ordered.indexOf('focusMagic')
      && ordered.indexOf('focusMagic') < ordered.indexOf('bless'),
      'CoM 1 Focus Magic retains the manifest ruling between Haste and Bless');

    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'focusMagic');
    assert(request, 'CoM 1 marked Focus Magic states a cast request');
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      'CoM 1 Focus Magic admits a clear friendly target and refuses its occupied repeat');
    assertEqual(state.calculated.enchantments & 0x0800, 0x0800,
      'CoM 1 Focus Magic writes literal UE_FOCUS_MAGIC 0x0800 to the battle enchantment layer');
    assertEqual(state.persistent.enchantments & 0x0800, 0,
      'CoM 1 Focus Magic does not use the separate persistent generic-writer layer');
    assert(program.publish(state).abilities.focusMagic,
      'CoM 1 Focus Magic publishes from the landed carrier rather than the cleared request mark');
    const names = state.execution.invocations
      .filter(invocation => invocation.requestId === request.id).map(invocation => invocation.routine);
    const aggregation = names.indexOf('dos.cast.aggregation');
    const constructor = names.indexOf('dos.constructor.toMask');
    const battlefield = names.indexOf('dos.battlefield.toMask');
    assert(aggregation >= 0 && aggregation < constructor && constructor < battlefield,
      'CoM 1 Focus Magic models the named aggregation/constructor/battlefield order');
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      'the refused Focus Magic repeat cannot replay the battle-layer writer or continuation');

    for (const collision of ['persistent', 'item', 'battle', 'controller']) {
      const refusedProgram = ctx.buildUnitCastProgram(version);
      const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
      refusedProgram.initialize(refused);
      if (collision === 'persistent') refused.persistent.enchantments |= 0x0800;
      if (collision === 'item') refused.calculated.item_enchantments |= 0x0800;
      if (collision === 'battle') refused.calculated.enchantments |= 0x0800;
      if (collision === 'controller') refused.calculated.controller_idx = 1;
      const admission = refusedProgram.handlers.focusMagic.admit(refused, request,
        (record, field) => refused[record][field]);
      assert(admission && !admission.admitted,
        `CoM 1 Focus Magic refuses the sourced ${collision} target condition`);
      assertEqual(refused.trace.filter(event => event.id === 'focusMagic:cast').length, 0,
        `testing the CoM 1 Focus Magic ${collision} refusal invokes no writer`);
    }
  }
  // C10.c.D. F327 proves the same class-1 player shape for Spell Lock with its own record and
  // bit: controller zero, collision across all three enchantment carriers, then a battle-layer
  // 0x4000 write. The existing Exorcise helper consumes the published ability, so this block
  // carries both the native record transition and that modeled late reader without a new suite.
  {
    const version = 'com_6.08';
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { baseRace: 'Nature', baseFantastic: true },
      markedAbilities: { spellLock: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'CoM 1 Spell Lock alone selects the implemented cast program');
    const ordered = ctx.unitCastRequests({ ...supplied,
      markedAbilities: { haste: true, focusMagic: true, spellLock: true, bless: true } })
      .map(item => item.key);
    assert(ordered.indexOf('haste') < ordered.indexOf('focusMagic')
      && ordered.indexOf('focusMagic') < ordered.indexOf('spellLock')
      && ordered.indexOf('spellLock') < ordered.indexOf('bless'),
      'CoM 1 Spell Lock retains the manifest ruling between Focus Magic and Bless');

    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'spellLock');
    assert(request, 'CoM 1 marked Spell Lock states a cast request');
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      'CoM 1 Spell Lock admits a clear controller-zero target and refuses its occupied repeat');
    assertEqual(state.calculated.enchantments & 0x4000, 0x4000,
      'CoM 1 Spell Lock writes literal UE_SPELL_LOCK 0x4000 to the battle enchantment layer');
    assertEqual(state.persistent.enchantments & 0x4000, 0,
      'CoM 1 Spell Lock does not use the separate persistent generic-writer layer');
    const published = program.publish(state);
    assert(!published.abilities.spellLock,
      'CoM 1 battle-cast Spell Lock is not published as the persistent-only Exorcise guard');
    assert(ctx.exorciseReachesRoll(published.abilities, 'fantastic_nature', version),
      'CoM 1 Exorcise does not read the newly landed battle-only Spell Lock carrier');
    const names = state.execution.invocations
      .filter(invocation => invocation.requestId === request.id).map(invocation => invocation.routine);
    const aggregation = names.indexOf('dos.cast.aggregation');
    const constructor = names.indexOf('dos.constructor.toMask');
    const battlefield = names.indexOf('dos.battlefield.toMask');
    assert(aggregation >= 0 && aggregation < constructor && constructor < battlefield,
      'CoM 1 Spell Lock models the named aggregation/constructor/battlefield order');
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      'the refused Spell Lock repeat cannot replay the battle-layer writer or continuation');

    for (const collision of ['persistent', 'item', 'battle', 'controller']) {
      const refusedProgram = ctx.buildUnitCastProgram(version);
      const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
      refusedProgram.initialize(refused);
      if (collision === 'persistent') refused.persistent.enchantments |= 0x4000;
      if (collision === 'item') refused.calculated.item_enchantments |= 0x4000;
      if (collision === 'battle') refused.calculated.enchantments |= 0x4000;
      if (collision === 'controller') refused.calculated.controller_idx = 1;
      const admission = refusedProgram.handlers.spellLock.admit(refused, request,
        (record, field) => refused[record][field]);
      assert(admission && !admission.admitted,
        `CoM 1 Spell Lock refuses the sourced ${collision} target condition`);
      assertEqual(refused.trace.filter(event => event.id === 'spellLock:cast').length, 0,
        `testing the CoM 1 Spell Lock ${collision} refusal invokes no writer`);
      if (collision === 'persistent') {
        const persistentPublished = refusedProgram.publish(refused);
        assert(persistentPublished.abilities.spellLock,
          'CoM 1 publishes a persistent Spell Lock source for its literal Exorcise reader');
        assert(!ctx.exorciseReachesRoll(persistentPublished.abilities, 'fantastic_nature', version),
          'CoM 1 persistent Spell Lock blocks Exorcise even though a duplicate cast is refused');
      }
    }
  }
  // C10.d.D. Mystic Surge shares the class-1 admission shape but has a spell-local pre-store
  // helper. F328 proves that the helper makes opaque random grants before the fixed 0x00200000
  // battle-layer OR; it does not prove a distribution. The executor therefore exposes the helper
  // invocation and leaves its local trace empty, while separately stated card inputs remain
  // deterministic current state.
  {
    const version = 'com_6.08';
    const supplied = baseUnitInput({ version, atk: 5, def: 1, res: 5,
      identity: { baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { mysticSurge: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'CoM 1 Mystic Surge alone selects the implemented cast program');
    const ordered = ctx.unitCastRequests({ ...supplied,
      markedAbilities: { haste: true, focusMagic: true, spellLock: true,
        mysticSurge: true, bless: true } }).map(item => item.key);
    assert(ordered.indexOf('spellLock') < ordered.indexOf('mysticSurge')
      && ordered.indexOf('mysticSurge') < ordered.indexOf('bless'),
      'CoM 1 Mystic Surge retains the manifest ruling between Spell Lock and Bless');

    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'mysticSurge');
    assert(request, 'CoM 1 marked Mystic Surge states a cast request');
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      'CoM 1 Mystic Surge admits a clear controller-zero target and refuses its occupied repeat');
    assertEqual(state.calculated.enchantments & 0x00200000, 0x00200000,
      'CoM 1 Mystic Surge writes the fixed high-word bit to the battle enchantment layer');
    assertEqual(state.persistent.enchantments & 0x00200000, 0,
      'CoM 1 Mystic Surge does not use the separate persistent generic-writer layer');
    const published = program.publish(state);
    assert(published.abilities.mysticSurge,
      'CoM 1 Mystic Surge publishes from the landed carrier rather than the cleared request mark');
    assertEqual(published.def, 3,
      'the post-cast continuation reaches Mystic Surge fixed +2 Defense consumer');
    assertEqual(published.res, 3,
      'the post-cast continuation reaches Mystic Surge fixed -2 Resistance consumer');
    assertEqual(published.abilities.liveRace, 'No Heal',
      'the post-cast continuation reaches Mystic Surge unaligned-Fantastic conversion');

    const calls = state.execution.invocations.filter(invocation => invocation.requestId === request.id);
    const names = calls.map(invocation => invocation.routine);
    const random = names.indexOf('mysticSurge.randomGrants');
    const write = names.indexOf('mysticSurge.write');
    const aggregation = names.indexOf('dos.cast.aggregation');
    const constructor = names.indexOf('dos.constructor.toMask');
    const battlefield = names.indexOf('dos.battlefield.toMask');
    assert(random >= 0 && random < write && write < aggregation
      && aggregation < constructor && constructor < battlefield,
      'CoM 1 Mystic Surge preserves opaque-helper/fixed-write/aggregation/constructor/battlefield order');
    const randomCall = calls[random];
    assertEqual(state.executionTrace.materialize()
      .filter(event => event.invocation?.id === randomCall.id).length, 0,
    'the opaque random helper creates no invented deterministic grant step');
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      'the refused Mystic Surge repeat cannot replay the helper, fixed writer or continuation');

    for (const collision of ['persistent', 'item', 'battle', 'controller']) {
      const refusedProgram = ctx.buildUnitCastProgram(version);
      const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
      refusedProgram.initialize(refused);
      if (collision === 'persistent') refused.persistent.enchantments |= 0x00200000;
      if (collision === 'item') refused.calculated.item_enchantments |= 0x00200000;
      if (collision === 'battle') refused.calculated.enchantments |= 0x00200000;
      if (collision === 'controller') refused.calculated.controller_idx = 1;
      const admission = refusedProgram.handlers.mysticSurge.admit(refused, request,
        (record, field) => refused[record][field]);
      assert(admission && !admission.admitted,
        `CoM 1 Mystic Surge refuses the sourced ${collision} target condition`);
      assertEqual(refused.execution.invocations
        .filter(invocation => invocation.routine === 'mysticSurge.randomGrants').length, 0,
      `testing the CoM 1 Mystic Surge ${collision} refusal invokes no opaque helper`);
    }
  }
  // C06.D. F329 binds the literal CoM 1 Blood Lust request to the same class-1 admission
  // shape, its own 0x0004 battle carrier and the local-to-persistent Undead mutation package.
  // The repeat below is discriminating: recalculation must retain the mutation but must not
  // replay the cast request or admit a second write.
  {
    const version = 'com_6.08';
    const supplied = baseUnitInput({ version, atk: 5, hp: 10,
      identity: { baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { bloodLust: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'CoM 1 Blood Lust alone selects the implemented cast program');
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'bloodLust');
    assert(request, 'CoM 1 marked Blood Lust states a literal cast request');
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      'CoM 1 Blood Lust admits a clear controller-zero target and refuses its occupied repeat');
    assertEqual(state.calculated.enchantments & 0x0004, 0x0004,
      'CoM 1 Blood Lust writes literal UE_BLOOD_LUST 0x0004 to the battle layer');
    assertEqual(state.persistent.enchantments & 0x0004, 0,
      'CoM 1 Blood Lust does not use a persistent enchantment carrier');
    assertEqual(state.persistent.mutations & 0x20, 0x20,
      'CoM 1 Blood Lust persistently writes UM_UNDEAD');
    const published = program.publish(state);
    assert(published.abilities.bloodLust,
      'the landed carrier publishes Blood Lust rather than the cleared request mark');
    assert(published.abilities.liveFantastic && published.abilities.liveRace === 'Death',
      'the immediate Undead package publishes Fantastic Death identity');
    const normalized = ctx.normalizeCombatUnit(published, version);
    assert(normalized.abilities.undead,
      'the late combat reader consumes published Blood Lust as Undead');
    for (const immunity of ['deathImmunity', 'coldImmunity', 'illusionImmunity']) {
      assert(normalized.abilities[immunity], `the late Undead package grants ${immunity}`);
    }
    const names = state.execution.invocations
      .filter(invocation => invocation.requestId === request.id).map(invocation => invocation.routine);
    const write = names.indexOf('bloodLust.write');
    const aggregation = names.indexOf('dos.cast.aggregation');
    const constructor = names.indexOf('dos.constructor.toMask');
    const battlefield = names.indexOf('dos.battlefield.toMask');
    assert(write >= 0 && write < aggregation && aggregation < constructor && constructor < battlefield,
      'CoM 1 Blood Lust preserves write/aggregation/constructor/battlefield order');
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      'the refused Blood Lust repeat cannot replay its writer or mutation package');
    const applications = state.events.filter(event => event.kind === 'application').length;
    ctx.runDosConstructor(state, program.routines);
    ctx.runDosBattlefield(state, program.routines);
    assertEqual(state.persistent.mutations & 0x20, 0x20,
      'later recalculation retains the permanent Undead mutation');
    assertEqual(state.events.filter(event => event.kind === 'application').length, applications,
      'later recalculation retains state without replaying a cast');

    for (const collision of ['persistent', 'item', 'battle', 'controller']) {
      const refusedProgram = ctx.buildUnitCastProgram(version);
      const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
      refusedProgram.initialize(refused);
      if (collision === 'persistent') refused.persistent.enchantments |= 0x0004;
      if (collision === 'item') refused.calculated.item_enchantments |= 0x0004;
      if (collision === 'battle') refused.calculated.enchantments |= 0x0004;
      if (collision === 'controller') refused.calculated.controller_idx = 1;
      const admission = refusedProgram.handlers.bloodLust.admit(refused, request,
        (record, field) => refused[record][field]);
      assert(admission && !admission.admitted,
        `CoM 1 Blood Lust refuses the sourced ${collision} target condition`);
      assertEqual(refused.trace.filter(event => event.id === 'bloodLust:cast').length, 0,
        `testing the CoM 1 Blood Lust ${collision} refusal invokes no writer`);
    }
  }
  // C10.a.M. The modern Haste cast, whose structural claims no preset can reach either, and they
  // are not the same two as the DOS sibling's above:
  //
  //  * **The layer.** The cast writes `BaseUnits[].CombatEnchantmentFlags[EncHaste]`, and
  //    recalculation folds that into the calculated `EnchantmentFlags[EncHaste]` the engine's own
  //    repeat gates read (`Combat.PerformAttacks.pas`:95, :152). A fixture sees only the doubling,
  //    which is identical whichever of the three layers holds the flag - and identical again if
  //    the write were the retired scalar.
  //  * **The occupancy refusal**, unreachable for the same reason the DOS one is: nothing sets
  //    either permanent cast layer before this rank. The request is driven twice here instead.
  //
  // `EncHaste` is written out rather than read from `UNIT_ENCHANTMENT_FIELDS`, for the reason the
  // DOS block states about `0x0800`: a check that reads the constant it is checking asserts
  // nothing about it.
  //
  // Both builds are exercised, and unlike the DOS trio both are reachable by fixtures too
  // (`hasteCastAdmittedCoM2`, `hasteCastAdmittedRangedWarlord`). Looping both here is what makes
  // taking a build out of `C10A_MODERN_SPELLS` fail; the **per-build `CastingLocation` (255 base,
  // 6 Warlord) is asserted nowhere**, and saying so is the point. The handler re-reads the row and
  // compares it back, but the runtime spells table is built by spreading the same frozen constant,
  // so the comparison cannot fail - swapping the two locations was measured green across the whole
  // tree. It becomes a real guard the moment that table comes from a parsed `spells.ini`.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { haste: true } });
    // The selection term, which nothing else reaches: the blocks below drive the program
    // directly, and no published number can see which path ran because the flat placement writes
    // the same carrier. Without this line, dropping `modernC10aDomain` is green everywhere.
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      `${version}: a marked Haste alone selects the implemented cast program`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'haste');
    assert(request, `${version}: a marked Haste states a cast request`);
    assert(!state.persistent.units[0].CombatEnchantmentFlags.EncHaste
      && !state.persistent.units[0].OverlandEnchantmentFlags.EncHaste,
      `${version}: neither permanent cast layer carries Haste before any request`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const events = state.events.filter(event => event.kind === 'admission');
    assert(events[0].admitted,
      `${version}: a friendly group-1 target with empty cast sources is admitted`);
    assert(!events[1].admitted,
      `${version}: the repeat reads the combat layer the first attempt wrote`);
    assert(state.persistent.units[0].CombatEnchantmentFlags.EncHaste,
      `${version}: the cast writes the combat layer, the arm [77] admits on both builds`);
    assert(state.calculated.units[0].EnchantmentFlags.EncHaste,
      `${version}: recalculation merges the cast source into the aggregate the repeat gates read`);
    assert(!('haste' in state.calculated.units[0]),
      `${version}: and no scalar haste field survives beside it`);
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      `${version}: the occupied second cast never writes its source again`);
  }
  // C10.d.M. Modern Mystic Surge. The fixtures see the fixed package's numbers, which the flat
  // placement reaches through the same carrier; what they cannot see is the selection, the
  // store's layer, the script split into the draw loop's empty position and each build's tail,
  // the order against the common combat tail, and the refusals. `EncMysticSurge` is written out
  // for the reason the Haste block gives.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const base = version === 'com2_1.05.11';
    const supplied = baseUnitInput({ version, atk: 5, def: 1, res: 5,
      identity: { templateId: 50, baseRace: 'High Men' },
      markedAbilities: { mysticSurge: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      `${version}: a marked Mystic Surge alone selects the implemented cast program`);
    const ordered = ctx.unitCastRequests({ ...supplied, markedAbilities: { focusMagic: true,
      mysticSurge: true, bless: true, shatter: true } }).map(item => item.key);
    assert(ordered.indexOf('focusMagic') < ordered.indexOf('mysticSurge')
      && ordered.indexOf('mysticSurge') < ordered.indexOf('bless')
      && ordered.indexOf('mysticSurge') < ordered.indexOf('shatter'),
    `${version}: Mystic Surge keeps the manifest ruling after Focus Magic, before Bless and every curse`);

    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'mysticSurge');
    assert(request, `${version}: a marked Mystic Surge states a cast request`);
    assertEqual(request.context, 'combat', `${version}: [94] CastingLocation=255 takes the combat arm`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: an empty group-1 source admits once and the occupied source refuses the repeat`);
    const permanent = state.persistent.units[0];
    const current = state.calculated.units[0];
    assert(permanent.CombatEnchantmentFlags.EncMysticSurge
      && !permanent.OverlandEnchantmentFlags.EncMysticSurge,
    `${version}: the $5C9FD3 store writes the combat layer and only that layer`);
    assert(current.EnchantmentFlags.EncMysticSurge && current.EnchantmentFlags.EncMagic
      && current.CombatEnchantmentFlags.EncNoHeal && current.fantastic,
    `${version}: recalculation's block sets EncMagic and combat No Heal, and the conversion follows`);
    assertEqual(!!permanent.CombatEnchantmentFlags.EncNoHeal, base,
      `${version}: only base CoM2's script tail stores No Heal on the permanent record`);
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      `${version}: the refused repeat replays neither the store, the script nor the recalculation`);
    const calls = state.execution.invocations.filter(invocation => invocation.requestId === request.id);
    const names = calls.map(invocation => invocation.routine);
    const at = name => names.indexOf(name);
    assert(at('mysticSurge.write') >= 0 && at('mysticSurge.write') < at('mysticSurge.randomGrants')
      && at('mysticSurge.randomGrants') < at('mysticSurge.scriptTail')
      && at('mysticSurge.scriptTail') < at('modern.cast.script')
      && at('modern.cast.script') < at('modern.recalculate.entry'),
    `${version}: store, draw loop, script tail, then the common combat tail's script and recalculation`);
    const randomCall = calls[at('mysticSurge.randomGrants')];
    assertEqual(state.executionTrace.materialize()
      .filter(event => event.invocation?.id === randomCall.id).length, 0,
    `${version}: the draw loop's position writes nothing (CLAUDE.md, Deliberate deviations)`);

    // The occupied refusal read off the permanent combat layer, with nothing else changed.
    const occupiedProgram = ctx.buildUnitCastProgram(version);
    const occupied = ctx.createCastState(version, occupiedProgram.prepare(supplied));
    occupiedProgram.initialize(occupied);
    occupied.persistent.units[0].CombatEnchantmentFlags.EncMysticSurge = true;
    const refusal = occupiedProgram.handlers.mysticSurge.admit(occupied, request,
      (record, field) => occupied[record][field]);
    assert(refusal && !refusal.admitted, `${version}: a combat-layer Mystic Surge refuses the cast`);

    if (!base) {
      // The Transmute tail, driven on a record the calculator's training grant never leaves:
      // adamantium and orihalcon standing without the flag. The script sets it.
      const tailProgram = ctx.buildUnitCastProgram(version);
      const tail = ctx.createCastState(version, tailProgram.prepare(supplied));
      Object.assign(tail.persistent.units[0], { weaponMaterial: 'adamantium', armorMaterial: 'orihalcon' });
      tail.persistent.units[0].EnchantmentFlags.EncTransmuteEquipment = false;
      ctx.executeCastRequests(tail, tailProgram, [request]);
      assert(tail.persistent.units[0].EnchantmentFlags.EncTransmuteEquipment,
        `${version}: the script's Transmute tail sets the generic flag over both materials`);
      // F371. The Doom Mastery tail is false under CLAUDE.md's ruling, so a generic EncCC flag
      // standing at the tail completes nothing, and a Chaos Channels outcome beside Mystic Surge
      // runs the cast program.
      const doomProgram = ctx.buildUnitCastProgram(version);
      const doom = ctx.createCastState(version, doomProgram.prepare(supplied));
      doom.persistent.units[0].EnchantmentFlags.EncCCArmor = true;
      ctx.executeCastRequests(doom, doomProgram, [request]);
      const doomFlags = doom.persistent.units[0].EnchantmentFlags;
      assert(doomFlags.EncCCArmor && !doomFlags.EncCCFlight && !doomFlags.EncCCBreath,
        `${version}: a generic EncCC flag at the script tail is not completed with Doom Mastery absent`);
      const withChannels = ctx.selectUnitCastExecution({ ...supplied,
        markedAbilities: { mysticSurge: true, ccDefense: true } }).qualification();
      assertEqual(withChannels.mode, 'cast',
        `${version}: a Chaos Channels outcome beside Mystic Surge runs the cast program`);
    }
  }
  // C01.M.b: modern Invisibility, the one dual-source key of the C01 family built so far. The
  // fixtures (`invisibilityCastCoM2`, `invisibilityCastBlurWarlord`) see the finished field; what
  // they cannot see is the admission, so this drives the program directly: the marked
  // half reaches the record only through the admitted [62] request's combat-layer write and the
  // region-c derivation, and the innate half never touches the flag. `EncInvisibility` is written out
  // rather than read from `UNIT_ENCHANTMENT_FIELDS`, for the reason the Haste block states.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, markedAbilities: { invisibility: true } });
    // The admission is qualified with the [62] arm F368 reconstructed (C23, $0053E4CC..$0053E501),
    // and its coverage evidence names that reconstruction.
    const qualification = ctx.selectUnitCastExecution(supplied).qualification();
    assertEqual(qualification.mode, 'cast', `${version}: a marked Invisibility runs on the cast path`);
    const cell = qualification.cells.find(item => item.key === 'markedAbilities:invisibility');
    assert(cell && cell.status === 'qualified' && /F368\.evidence\.md/.test(cell.evidence),
      `${version}: the Invisibility cell is qualified on evidence naming F368`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'invisibility');
    assert(request, `${version}: a marked Invisibility states a cast request`);
    assertEqual(request.context, 'combat', `${version}: [62] CastingLocation=0 takes the combat arm`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: an empty group-1 source admits once and the occupied source refuses the repeat`);
    assert(state.persistent.units[0].CombatEnchantmentFlags.EncInvisibility
      && !state.persistent.units[0].OverlandEnchantmentFlags.EncInvisibility,
      `${version}: the cast writes the combat layer and only that layer`);
    assert(state.calculated.units[0].EnchantmentFlags.EncInvisibility,
      `${version}: recalculation folds the cast source into the aggregate`);
    assert(state.calculated.units[0].invisibility && state.calculated.units[0].invisible,
      `${version}: and region c derives the ability field from that aggregate`);
    const innate = baseUnitInput({ version, innateAbilities: { invisibility: true } });
    assertEqual(ctx.unitCastRequests(innate).filter(item => item.key === 'invisibility').length, 0,
      `${version}: the innate half is not a cast request`);
    const innateState = ctx.createCastState(version, program.prepare(innate));
    ctx.executeCastRequests(innateState, program, []);
    assert(!innateState.persistent.units[0].CombatEnchantmentFlags.EncInvisibility
      && !innateState.calculated.units[0].EnchantmentFlags.EncInvisibility,
      `${version}: the innate half never writes the enchantment flag`);
    assert(innateState.calculated.units[0].invisibility,
      `${version}: yet the template field carries it through the recalculation`);
    // F368 C23: an innate Invisibility (permanent `BU.invisible`, +$D5) refuses the [62] cast
    // with -7, after the group-1 tests admitted it; the template field still carries the ability.
    const both = baseUnitInput({ version, innateAbilities: { invisibility: true },
      markedAbilities: { invisibility: true } });
    assertEqual(ctx.selectUnitCastExecution(both).qualification().mode, 'cast',
      `${version}: innate and marked Invisibility together run on the cast path`);
    const bothState = ctx.createCastState(version, program.prepare(both));
    assert(bothState.persistent.units[0].invisible, `${version}: the template seeds BU.invisible`);
    ctx.executeCastRequests(bothState, program,
      ctx.unitCastRequests(both).filter(item => item.key === 'invisibility'));
    const bothAdmission = bothState.events.find(event => event.kind === 'admission');
    assert(bothAdmission && !bothAdmission.admitted
      && /spell 62 refuses permanent invisible \(SPTAlreadyHasAbility, \$0053E4F0\)/.test(bothAdmission.reason),
      `${version}: permanent BU.invisible refuses the [62] cast with its own arm's reason`);
    assert(!bothState.persistent.units[0].CombatEnchantmentFlags.EncInvisibility
      && !bothState.calculated.units[0].EnchantmentFlags.EncInvisibility,
      `${version}: the refused cast writes no enchantment flag`);
    assert(bothState.calculated.units[0].invisibility && bothState.calculated.units[0].invisible,
      `${version}: and the unit is still invisible through its template field`);
    // The arm reads the permanent record, not the calculated one: a calculated `invisible` standing
    // at admission (as Warlord's Marionette grant leaves it) does not refuse the cast.
    const calculatedOnly = ctx.createCastState(version, program.prepare(supplied));
    ctx.executeCastRequests(calculatedOnly, { ...program, beforeRequest: (castState, castRequest) => {
      if (program.beforeRequest) program.beforeRequest(castState, castRequest);
      castState.calculated.units[0].invisible = true;
    } }, [request]);
    assert(calculatedOnly.events.find(event => event.kind === 'admission').admitted
      && !calculatedOnly.persistent.units[0].invisible,
      `${version}: a calculated-only invisible does not refuse the [62] cast`);
  }
  // C01.M.c: modern Magic Immunity, the same shape as Invisibility above, plus the calculated-record
  // reads modern curse admission makes. The fixtures see the finished field; the admission, its
  // [69] arm, the Undead immunity writes and the Hierophany clear on the native record are what no
  // fixture can see.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, markedAbilities: { magicImmunity: true } });
    // The admission is qualified with the [69] arm F368 reconstructed (C18, $0053E2A4..$0053E2D9),
    // and its coverage evidence names that reconstruction.
    const qualification = ctx.selectUnitCastExecution(supplied).qualification();
    assertEqual(qualification.mode, 'cast', `${version}: a marked Magic Immunity runs on the cast path`);
    const miCell = qualification.cells.find(item => item.key === 'markedAbilities:magicImmunity');
    assert(miCell && miCell.status === 'qualified' && /F368\.evidence\.md/.test(miCell.evidence),
      `${version}: the Magic Immunity cell is qualified on evidence naming F368`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'magicImmunity');
    assert(request, `${version}: a marked Magic Immunity states a cast request`);
    assertEqual(request.context, 'combat', `${version}: [69] takes the combat arm`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: an empty group-1 source admits once and the occupied source refuses the repeat`);
    assert(state.persistent.units[0].CombatEnchantmentFlags.EncMagicImmunity
      && !state.persistent.units[0].OverlandEnchantmentFlags.EncMagicImmunity,
      `${version}: the cast writes the combat layer and only that layer`);
    assert(state.calculated.units[0].EnchantmentFlags.EncMagicImmunity
      && state.calculated.units[0].magicImmunity,
      `${version}: recalculation folds the source into the aggregate and region c derives the field`);
    const innate = baseUnitInput({ version, innateAbilities: { magicImmunity: true } });
    assertEqual(ctx.unitCastRequests(innate).filter(item => item.key === 'magicImmunity').length, 0,
      `${version}: the innate half is not a cast request`);
    const innateState = ctx.createCastState(version, program.prepare(innate));
    ctx.executeCastRequests(innateState, program, []);
    assert(!innateState.calculated.units[0].EnchantmentFlags.EncMagicImmunity
      && innateState.calculated.units[0].magicImmunity,
      `${version}: the innate half never writes the flag, yet the template field carries it`);
    // F368 C18: an innate Magic Immunity (permanent `BU.magicimmunity`, +$C6) refuses the [69]
    // cast with -7, after the group-1 tests admitted it; the template field still carries it.
    const both = baseUnitInput({ version, innateAbilities: { magicImmunity: true },
      markedAbilities: { magicImmunity: true } });
    assertEqual(ctx.selectUnitCastExecution(both).qualification().mode, 'cast',
      `${version}: innate and marked Magic Immunity together run on the cast path`);
    const bothState = ctx.createCastState(version, program.prepare(both));
    assert(bothState.persistent.units[0].magicimmunity, `${version}: the template seeds BU.magicimmunity`);
    ctx.executeCastRequests(bothState, program,
      ctx.unitCastRequests(both).filter(item => item.key === 'magicImmunity'));
    const bothAdmission = bothState.events.find(event => event.kind === 'admission');
    assert(bothAdmission && !bothAdmission.admitted
      && /spell 69 refuses permanent magicimmunity \(SPTAlreadyHasAbility, \$0053E2C8\)/.test(bothAdmission.reason),
      `${version}: permanent BU.magicimmunity refuses the [69] cast with its own arm's reason`);
    assert(!bothState.persistent.units[0].CombatEnchantmentFlags.EncMagicImmunity
      && !bothState.calculated.units[0].EnchantmentFlags.EncMagicImmunity,
      `${version}: the refused cast writes no enchantment flag`);
    assert(bothState.calculated.units[0].magicImmunity,
      `${version}: and the unit is still Magic-Immune through its template field`);
    // The arm reads the permanent record, not the calculated one: a calculated `magicImmunity`
    // standing at admission does not refuse the cast.
    const calculatedOnly = ctx.createCastState(version, program.prepare(supplied));
    ctx.executeCastRequests(calculatedOnly, { ...program, beforeRequest: (castState, castRequest) => {
      if (program.beforeRequest) program.beforeRequest(castState, castRequest);
      castState.calculated.units[0].magicimmunity = true;
      castState.calculated.units[0].magicImmunity = true;
    } }, [request]);
    assert(calculatedOnly.events.find(event => event.kind === 'admission').admitted
      && !calculatedOnly.persistent.units[0].magicimmunity,
      `${version}: a calculated-only Magic Immunity does not refuse the [69] cast`);
    // The Undead normalization's immunity writes land on the calculated record ($0059FBD0).
    const undead = baseUnitInput({ version, innateAbilities: { undead: true } });
    const undeadProgram = ctx.buildUnitCastProgram(version);
    const undeadState = ctx.createCastState(version, undeadProgram.prepare(undead));
    ctx.executeCastRequests(undeadState, undeadProgram, ctx.unitCastRequests(undead));
    const undeadUnit = undeadState.calculated.units[0];
    assert(undeadUnit.illusionImmunity && undeadUnit.deathImmunity && undeadUnit.coldImmunity,
      `${version}: an innate Undead leaves Illusion, Death and Cold Immunity on the calculated record`);
    // The reader: `CombatSpellEffect`'s two guards over that record, with `spells.ini` rows.
    const vertigo = { slot: 53, group: 13, illusion: true, nonmagic: false, stoning: false, death: false };
    const mindStorm = { slot: 67, group: 14, illusion: true, nonmagic: false, stoning: false, death: false };
    assert(ctx.modernCombatSpellEffectImmunityRefusal(undeadUnit, vertigo).refused,
      `${version}: calculated Illusion Immunity refuses a group-13 Illusion spell ($5C9C43)`);
    assert(!ctx.modernCombatSpellEffectImmunityRefusal({ magicImmunity: true }, mindStorm).refused,
      `${version}: group 14 skips the Magic Immunity guard`);
    assert(!ctx.modernCombatSpellEffectImmunityRefusal({ magicImmunity: true },
      { slot: 53, group: 13, illusion: false, nonmagic: true, stoning: false, death: false }).refused,
      `${version}: NonMagic skips the Magic Immunity guard`);
    assert(!ctx.modernCombatSpellEffectImmunityRefusal({ magicImmunity: true, illusionImmunity: true },
      { slot: 69, group: 1, illusion: true, nonmagic: false, stoning: false, death: false }).refused,
      `${version}: a group-1 spell outside slots 5/68/89 never reaches the guards`);
    let halted = false;
    try { ctx.modernCombatSpellEffectImmunityRefusal({}, { slot: 53, group: 13, illusion: true }); }
    catch (error) { halted = /nonmagic/.test(error.message); }
    assert(halted, `${version}: a spell row that omits NonMagic halts rather than taking a default`);
  }
  // Warlord Hierophany clears calculated Magic and Illusion Immunity at its UnitCalc.CAS block, so
  // the record a later curse admission reads carries the clear.
  {
    const version = 'com2_warlord_1.5.12.9';
    const cursed = baseUnitInput({ version,
      innateAbilities: { magicImmunity: true, illusionImmunity: true },
      markedAbilities: { hierophany: true } });
    assertEqual(ctx.selectUnitCastExecution(cursed).qualification().mode, 'cast',
      `${version}: innate immunities under a marked Hierophany run native`);
    const program = ctx.buildUnitCastProgram(version);
    const uncursed = ctx.createCastState(version, program.prepare(cursed));
    ctx.executeCastRequests(uncursed, program, []);
    assert(uncursed.calculated.units[0].magicImmunity && uncursed.calculated.units[0].illusionImmunity,
      `${version}: without the Hierophany request the calculated record carries both innate bits`);
    const state = ctx.createCastState(version, program.prepare(cursed));
    ctx.executeCastRequests(state, program, ctx.unitCastRequests(cursed));
    const unit = state.calculated.units[0];
    assert(!unit.magicImmunity && !unit.illusionImmunity,
      `${version}: after it, d:hierophany:immunities has cleared both calculated bytes`);
    assert(!ctx.modernCombatSpellEffectImmunityRefusal(unit,
      { slot: 165, group: 13, illusion: false, nonmagic: false, stoning: false, death: true }).refused,
      `${version}: so a Black Sleep admission reading that record is not refused`);
  }
  // F348: the modern C02 handler reads the calculated record, and Warlord's group-14 Weakness on a
  // Magic-Immune target is refused by the target tail's T9 (Immunitycheck ruled true). The numeric
  // halves are `magicImmunityRefusesWeaknessCastWarlord` and the `hierophanyAdmits*` fixtures; the
  // selection, the refusal's source and the tail helper's ladder are not numbers, so they are here.
  {
    const version = 'com2_warlord_1.5.12.9';
    const program = ctx.buildUnitCastProgram(version);
    for (const [label, abilities] of [['innate', { innateAbilities: { magicImmunity: true } }],
      ['marked', { markedAbilities: { magicImmunity: true } }]]) {
      const weak = baseUnitInput({ version, ...abilities,
        markedAbilities: { ...(abilities.markedAbilities || {}), weakness: true } });
      assertEqual(ctx.selectUnitCastExecution(weak).qualification().mode, 'cast',
        `${version}: group-14 Weakness on a ${label} Magic-Immune card runs native`);
      const state = ctx.createCastState(version, program.prepare(weak));
      const requests = ctx.unitCastRequests(weak);
      ctx.executeCastRequests(state, program, requests);
      const weaknessId = requests.find(item => item.key === 'weakness').id;
      const admission = state.events.find(event => event.kind === 'admission'
        && event.requestId === weaknessId);
      assert(admission && !admission.admitted && /tail T9/.test(admission.reason),
        `${version}: and on the ${label} card the refusal is the tail's T9`);
      assert(!state.persistent.units[0].CombatEnchantmentFlags.EncWeakness,
        `${version}: and the refused Weakness writes no combat flag`);
    }
    const tail = ctx.modernUnitTargetTailImmunityRefusal;
    const weakness = { slot: 162, group: 14, illusion: false, nonmagic: false, stoning: false, death: false };
    assert(tail({ magicImmunity: true }, weakness).refused
      && !ctx.modernCombatSpellEffectImmunityRefusal({ magicImmunity: true }, weakness).refused,
      `${version}: T9 refuses group 14 where $5C9D2D does not`);
    assert(!tail({ magicImmunity: true }, { ...weakness, nonmagic: true, stoning: false, death: false }).refused,
      `${version}: NonMagic skips T9`);
    assert(!tail({ magicImmunity: true, illusionImmunity: true },
      { slot: 1, group: 12, illusion: true, nonmagic: false, stoning: false, death: false }).refused,
      `${version}: group 12 is in CombatSpellEffect's gate but not the tail ladder`);
    assert(tail({ magicImmunity: true }, { slot: 68, group: 5, illusion: false, nonmagic: false, stoning: false, death: false }).refused,
      `${version}: slot 68 is selected by the ladder whatever its group`);
    assert(!tail({ illusionImmunity: true }, { slot: 1, group: 4, illusion: true, nonmagic: false, stoning: false, death: false }).refused
      && tail({ illusionImmunity: true }, { slot: 1, group: 13, illusion: true, nonmagic: false, stoning: false, death: false }).refused,
      `${version}: T8 skips group 4 and refuses group 13 on calculated Illusion Immunity`);
    let halted = false;
    try { tail({}, { ...weakness, cold: true }); }
    catch (error) { halted = /T1-T4, T7/.test(error.message); }
    assert(halted, `${version}: a row stating an unmodelled tail flag halts`);
    const sleep = baseUnitInput({ version, innateAbilities: { magicImmunity: true },
      markedAbilities: { blackSleep: true } });
    assertEqual(ctx.selectUnitCastExecution(sleep).qualification().mode, 'cast',
      `${version}: group-13 Black Sleep on the same card runs native`);
    const sleepState = ctx.createCastState(version, program.prepare(sleep));
    ctx.executeCastRequests(sleepState, program, ctx.unitCastRequests(sleep));
    const admission = sleepState.events.find(event => event.kind === 'admission');
    assert(admission && !admission.admitted && /tail T9/.test(admission.reason)
      && ctx.modernCombatSpellEffectImmunityRefusal(sleepState.calculated.units[0],
        { slot: 165, group: 13, illusion: false, nonmagic: false, stoning: false, death: true }).refused,
      `${version}: and it is refused by T9 first, with $5C9D2D refusing the same record`);
  }
  // F370: Black Sleep [165] is `Death=True` in both builds, so the tail's T6 and
  // `CombatSpellEffect`'s $5C9CA5 refuse it on calculated Death Immunity. The numeric halves are
  // `blackSleepRefusedDeathImmuneCoM2` and `blackSleepRefusedByCalculatedUndeadWarlord`; the
  // selection, the refusal's source, the guard order and the Stoning arms are not numbers.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const program = ctx.buildUnitCastProgram(version);
    for (const [label, innateAbilities] of [['Death-Immune', { deathImmunity: true }],
      ['Undead', { undead: true }]]) {
      const sleep = baseUnitInput({ version, innateAbilities, markedAbilities: { blackSleep: true } });
      assertEqual(ctx.selectUnitCastExecution(sleep).qualification().mode, 'cast',
        `${version}: Black Sleep on an innate ${label} card runs native`);
      const state = ctx.createCastState(version, program.prepare(sleep));
      const requests = ctx.unitCastRequests(sleep);
      ctx.executeCastRequests(state, program, requests);
      const sleepId = requests.find(item => item.key === 'blackSleep').id;
      const admission = state.events.find(event => event.kind === 'admission'
        && event.requestId === sleepId);
      assert(admission && !admission.admitted && /tail T6/.test(admission.reason),
        `${version}: on the ${label} card the refusal is the tail's T6`);
      assert(/\$5C9CA5/.test(ctx.modernCombatSpellEffectImmunityRefusal(state.calculated.units[0],
        { slot: 165, group: 13, illusion: false, nonmagic: false, stoning: false, death: true }).reason),
        `${version}: and $5C9CA5 refuses the same calculated record`);
      assert(!state.persistent.units[0].CombatEnchantmentFlags.EncBlackSleep,
        `${version}: and the refused Black Sleep writes no combat flag`);
    }
    const tail = ctx.modernUnitTargetTailImmunityRefusal;
    const cse = ctx.modernCombatSpellEffectImmunityRefusal;
    const row = { slot: 1, group: 13, illusion: false, nonmagic: false, stoning: false, death: false };
    assert(/T5/.test(tail({ stoningImmunity: true }, { ...row, stoning: true }).reason)
      && /\$5C9BBB/.test(cse({ stoningImmunity: true }, { ...row, stoning: true }).reason),
      `${version}: a Stoning row is refused on calculated Stoning Immunity by T5 and $5C9BBB`);
    assert(!tail({ stoningImmunity: true, deathImmunity: true }, row).refused
      && !cse({ stoningImmunity: true, deathImmunity: true }, row).refused,
      `${version}: neither immunity refuses a row without its flag`);
    assert(cse({ deathImmunity: true }, { ...row, group: 14, death: true }).refused
      && tail({ deathImmunity: true }, { ...row, group: 4, death: true }).refused,
      `${version}: the Death tests carry no group exemption (unlike $5C9D2D and T8)`);
    assert(!cse({ deathImmunity: true }, { ...row, group: 1, death: true }).refused
      && !tail({ deathImmunity: true }, { ...row, group: 12, death: true }).refused
      && cse({ deathImmunity: true }, { ...row, group: 12, death: true }).refused,
      `${version}: each Death test sits behind its own group/slot gate`);
    assert(/\$5C9BBB/.test(cse({ stoningImmunity: true, illusionImmunity: true },
      { ...row, stoning: true, illusion: true }).reason),
      `${version}: $5C9BBB is asked before $5C9C43`);
    let halted = false;
    try { cse({}, { ...row, fire: true }); }
    catch (error) { halted = /\$5C9D8F/.test(error.message); }
    assert(halted, `${version}: a row stating an unmodelled CombatSpellEffect flag halts`);
    halted = false;
    try { tail({}, { slot: 165, group: 13, illusion: false, nonmagic: false, stoning: false }); }
    catch (error) { halted = /death/.test(error.message); }
    assert(halted, `${version}: a row that omits Death halts rather than taking a default`);
  }
  // F377: Mislead/Liability [230] is group 16 with `Death` and `Illusion` in both builds, so its
  // native admission asks the tail's T6/T8/T9 before `CombatSpellEffect`'s guards. The numeric
  // halves are the `misleadRefused*CoM2` and `liability*Warlord` fixtures; which test answers,
  // the unwritten flag and the record re-assertion are not numbers.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const program = ctx.buildUnitCastProgram(version);
    const runMislead = innateAbilities => {
      const input = baseUnitInput({ version, innateAbilities, markedAbilities: { mislead: true } });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `${version}: Mislead on ${JSON.stringify(innateAbilities)} runs native`);
      const state = ctx.createCastState(version, program.prepare(input));
      const requests = ctx.unitCastRequests(input);
      ctx.executeCastRequests(state, program, requests);
      const id = requests.find(item => item.key === 'mislead').id;
      return { state, admission: state.events.find(event => event.kind === 'admission'
        && event.requestId === id) };
    };
    const admitted = runMislead({});
    assert(admitted.admission?.admitted
      && admitted.state.persistent.units[0].CombatEnchantmentFlags.EncMisfortune,
      `${version}: Mislead on a card with no immunity is admitted and writes EncMisfortune`);
    for (const [field, test] of [['deathImmunity', 'T6'], ['illusionImmunity', 'T8'],
      ['magicImmunity', 'T9']]) {
      const { state, admission } = runMislead({ [field]: true });
      assert(admission && !admission.admitted && new RegExp(`tail ${test}`).test(admission.reason),
        `${version}: on a ${field} card the refusal is the tail's ${test}`);
      assert(!state.persistent.units[0].CombatEnchantmentFlags.EncMisfortune
        && !state.calculated.units[0].EnchantmentFlags.EncMisfortune,
        `${version}: and the refused Mislead writes no EncMisfortune`);
      assert(ctx.modernCombatSpellEffectImmunityRefusal(state.calculated.units[0],
        ctx.modernSpellTable(version).mislead).refused,
        `${version}: and CombatSpellEffect's guard refuses the same calculated record`);
    }
  }
  // C03.M: modern Vertigo, Mind Storm and Warp Creature. The numeric admitted/refused/order cases
  // are fixtures (`vertigoRefusedByCalculatedUndeadCoM2`, `warpDefenseCastAdmittedCoM2`,
  // `hierophanyAdmits{WarpAttack,MindStorm}*Warlord`); the store layer, the repeat refusals, the
  // standing-outcome halt and the flat selection are not numbers.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const keys = ['vertigo', 'mindStorm', 'warpAttack', 'warpDefense', 'warpResist'];
    const supplied = baseUnitInput({ version, atk: 5,
      markedAbilities: Object.fromEntries(keys.map(key => [key, true])) });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      `${version}: the five C03 marks qualify together on a card with no immunity`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const requests = ctx.unitCastRequests(supplied);
    assertEqual(JSON.stringify(requests.map(item => item.key).filter(key => keys.includes(key))),
      JSON.stringify(keys), `${version}: each mark states one request, in the manifest's order`);
    const byKey = Object.fromEntries(requests.map(item => [item.key, item]));
    ctx.executeCastRequests(state, program, [...requests,
      { ...byKey.vertigo, id: byKey.vertigo.id + ':repeat' },
      { ...byKey.mindStorm, id: byKey.mindStorm.id + ':repeat' },
      { ...byKey.warpAttack, id: byKey.warpAttack.id + ':fourth' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    const tail = admissions.slice(-3);
    assert(admissions.length >= 8 && admissions.slice(-8, -3).every(event => event.admitted),
      `${version}: the five first requests are admitted`);
    assert(!tail[0].admitted && /occupies/.test(tail[0].reason)
      && !tail[1].admitted && /occupies/.test(tail[1].reason),
      `${version}: a repeated Vertigo or Mind Storm is refused by the A6 occupancy arm`);
    assert(!tail[2].admitted && /A8/.test(tail[2].reason),
      `${version}: a fourth Warp with all three flags standing is refused by arm A8`);
    for (const flag of ['EncVertigo', 'EncMindStorm', 'EncWarpAttack', 'EncWarpDefense',
      'EncWarpResist']) {
      assert(state.persistent.units[0].CombatEnchantmentFlags[flag]
        && !state.persistent.units[0].OverlandEnchantmentFlags[flag],
        `${version}: ${flag} is written to the combat layer alone`);
      assert(state.calculated.units[0].EnchantmentFlags[flag],
        `${version}: recalculation merges ${flag} into the consumers' aggregate`);
    }
    // A request stating a Warp outcome that already stands names a draw `WarpCreatureEffect`
    // cannot make; it halts rather than being read as another outcome.
    const warp = baseUnitInput({ version, markedAbilities: { warpAttack: true } });
    const warpState = ctx.createCastState(version, program.prepare(warp));
    const warpRequest = ctx.unitCastRequests(warp).find(item => item.key === 'warpAttack');
    let halted = false;
    try {
      ctx.executeCastRequests(warpState, program,
        [warpRequest, { ...warpRequest, id: warpRequest.id + ':repeat' }]);
    } catch (error) { halted = /no draw/.test(error.message); }
    assert(halted, `${version}: a second Warp Attack request halts on the standing outcome`);
    // Mind Storm is group 14: `$5C9D2D` skips it, and on a Magic-Immune card the target tail's T9
    // (Immunitycheck ruled true) is its refusal. Vertigo and Warp are refused by T9 too, and
    // `$5C9D2D` would refuse them on the same byte.
    for (const key of ['mindStorm', 'vertigo', 'warpResist']) {
      for (const [label, abilities] of [['innate', { innateAbilities: { magicImmunity: true } }],
        ['marked', { markedAbilities: { magicImmunity: true } }]]) {
        const warded = baseUnitInput({ version, ...abilities,
          markedAbilities: { ...(abilities.markedAbilities || {}), [key]: true } });
        const qualification = ctx.selectUnitCastExecution(warded).qualification();
        assertEqual(qualification.mode, 'cast',
          `${version}: ${key} on a ${label} Magic-Immune card runs native`);
        const wardedState = ctx.createCastState(version, program.prepare(warded));
        const wardedRequests = ctx.unitCastRequests(warded);
        ctx.executeCastRequests(wardedState, program, wardedRequests);
        const requestId = wardedRequests.find(item => item.key === key).id;
        const refused = wardedState.events.find(event => event.kind === 'admission'
          && event.requestId === requestId);
        assert(refused && !refused.admitted && /tail T9/.test(refused.reason),
          `${version}: and ${key} on the ${label} card is refused by the target tail's T9`);
        const flag = { mindStorm: 'EncMindStorm', vertigo: 'EncVertigo',
          warpResist: 'EncWarpResist' }[key];
        assert(!wardedState.persistent.units[0].CombatEnchantmentFlags[flag]
          && !wardedState.calculated.units[0].EnchantmentFlags[flag],
          `${version}: the refused ${key} writes no ${flag}`);
      }
    }
  }
  // C10.b.M: [47] is overland-only in base CoM2 and combat-capable in Warlord.
  // Numeric fixtures cannot distinguish the two source layers after the merge.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, markedAbilities: { focusMagic: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      `${version}: Focus Magic alone selects cast execution`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'focusMagic');
    assert(request, `${version}: Focus Magic is a request`);
    assertEqual(request.context, version === 'com2_1.05.11' ? 'overland' : 'combat',
      `${version}: [47] selects the source arm`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: empty group-1 source admits once and occupied source refuses the repeat`);
    const layer = version === 'com2_1.05.11'
      ? 'OverlandEnchantmentFlags' : 'CombatEnchantmentFlags';
    assert(state.persistent.units[0][layer].EncFocusMagic,
      `${version}: cast writes the source layer selected by [47]`);
    assert(state.calculated.units[0].EnchantmentFlags.EncFocusMagic,
      `${version}: recalculation merges Focus Magic for its native reader`);
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      `${version}: refused repeat cannot replay the cast`);
  }
  // C10.c.M: both [54] records use the overland group-1 arm. The overland
  // layer matters to Warlord's strayed Marionette guard; Exorcise reads its merge.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const supplied = baseUnitInput({ version, markedAbilities: { spellLock: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      `${version}: Spell Lock alone selects cast execution`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'spellLock');
    assert(request && request.context === 'overland', `${version}: [54] uses the overland arm`);
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${version}: empty source admits once, occupied source refuses the repeat`);
    assert(state.persistent.units[0].OverlandEnchantmentFlags.EncSpellLock,
      `${version}: cast stores the overland flag`);
    assert(state.calculated.units[0].EnchantmentFlags.EncSpellLock,
      `${version}: recalculation publishes the Exorcise guard's aggregate flag`);
    assert(program.publish(state).abilities.spellLock,
      `${version}: combat publication reads the merged Spell Lock flag`);
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      `${version}: refused repeat makes no second write`);
    const occupied = ctx.createCastState(version, program.prepare(supplied));
    occupied.persistent.units[0].CombatEnchantmentFlags.EncSpellLock = true;
    ctx.executeCastRequests(occupied, program, [request]);
    assert(!occupied.events.find(event => event.kind === 'admission').admitted,
      `${version}: an existing combat source also refuses an overland duplicate`);
    assert(!occupied.persistent.units[0].OverlandEnchantmentFlags.EncSpellLock,
      `${version}: the refused request leaves its overland source empty`);
  }
  // C06.M.a: base CoM2 [179] stores the literal overland Blood Lust flag. Its
  // compiled recalculation mutates both records before the later Undead reader.
  {
    const version = 'com2_1.05.11';
    const supplied = baseUnitInput({ version, atk: 5,
      identity: { templateId: 50, baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { bloodLust: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'base CoM2 Blood Lust alone selects native execution');
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'bloodLust');
    assertEqual(request.context, 'overland', 'base CoM2 [179] requests the overland arm');
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      'Blood Lust occupies its group-1 source and refuses a repeated cast');
    assert(state.persistent.units[0].OverlandEnchantmentFlags.EncBloodLust,
      'Blood Lust is stored on the overland record');
    assert(state.persistent.units[0].EnchantmentFlags.EncUndead,
      'compiled Blood Lust mutates the permanent Undead flag');
    assert(state.calculated.units[0].EnchantmentFlags.EncUndead,
      'compiled Blood Lust mutates the calculated Undead flag');
    assertEqual(state.calculated.units[0].race, 'Death',
      'the later Undead reader observes the Blood Lust mutation');
    assertEqual(state.events.filter(event => event.kind === 'application').length, 1,
      'the refused repeated cast does not replay Blood Lust');
    const published = ctx.deriveUnitStats(supplied);
    assert(published.abilities.bloodLust && published.abilities.undead && published.noHealing,
      'the carrier reaches Blood Lust, Undead and No Healing publication');
  }
  // C06.M.b. Warlord [237] is Frenzy/EncFrenzy even though the UI displays Blood Lust. The
  // UnitCalc script derives literal EncBloodLust later than the compiled conversion and writes
  // EncNoHeal only when the source is the combat layer. A second recalculation consumes that
  // retained No Heal carrier without replaying the cast.
  {
    const version = 'com2_warlord_1.5.12.9';
    const supplied = baseUnitInput({ version, atk: 3, hitChance: 70,
      identity: { templateId: 50, baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { bloodLust: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'Warlord Blood Lust selects the implemented Frenzy cast program');
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'bloodLust');
    assertEqual(request.context, 'combat', 'Warlord [237] requests the combat arm');
    assertEqual(state.template.spells.bloodLust.slot, 237,
      'the Warlord runtime record is [237], not disabled [179]');
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      'Frenzy admits an empty friendly source and refuses its occupied repeat');
    assert(state.persistent.units[0].CombatEnchantmentFlags.EncFrenzy,
      'the cast writes the native combat EncFrenzy carrier');
    assert(state.calculated.units[0].EnchantmentFlags.EncBloodLust,
      'the later UnitCalc block writes literal calculated EncBloodLust');
    assert(!state.calculated.units[0].EnchantmentFlags.EncUndead,
      'Frenzy stays distinct from base CoM2 Blood Lust and grants no Undead flag');
    assert(state.persistent.units[0].CombatEnchantmentFlags.EncNoHeal,
      'combat-origin Frenzy retains its separate EncNoHeal write');
    let published = program.publish(state);
    assert(published.abilities.bloodLust && !published.abilities.undead && published.noHealing,
      'the Frenzy alias publishes Blood Lust and combat No Healing without Undead');
    assertEqual(published.raceNoHeal, false,
      'the later script write does not retroactively run the earlier No Heal conversion');
    const applications = state.events.filter(event => event.kind === 'application').length;
    ctx.runModernRecalculation(state, program.routines,
      { com: true, tap: -1, tax: -1, tay: -1 });
    published = program.publish(state);
    assertEqual(published.raceNoHeal, true,
      'the next recalculation consumes retained EncNoHeal at its native earlier position');
    assertEqual(state.events.filter(event => event.kind === 'application').length, applications,
      'recalculation retains the Frenzy result without replaying its cast');

    for (const collision of ['overland', 'combat', 'controller']) {
      const refusedProgram = ctx.buildUnitCastProgram(version);
      const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
      refusedProgram.initialize(refused);
      if (collision === 'overland') {
        refused.persistent.units[0].OverlandEnchantmentFlags.EncFrenzy = true;
      }
      if (collision === 'combat') {
        refused.persistent.units[0].CombatEnchantmentFlags.EncFrenzy = true;
      }
      if (collision === 'controller') refused.calculated.units[0].owner = 1;
      const admission = refusedProgram.handlers.bloodLust.admit(refused, request,
        (record, field) => refused[record][field]);
      assert(admission && !admission.admitted,
        `Warlord Frenzy refuses the sourced ${collision} target condition`);
      assertEqual(refused.trace.filter(event => event.id === 'bloodLust:frenzyCombatSource').length, 0,
        `testing the Warlord Frenzy ${collision} refusal invokes no writer`);
    }
  }
  // C06.M.c. Warlord [256] Revenant: the generic combat store writes EncRevenant, COSpell's
  // SRevenant arm stores permanent generic EncUndead before the common-tail recalculation, and
  // `b:revenant:deathTouch` re-makes the channel package from the retained flag on every pass.
  // An intrinsic general Death Touch is cleared rather than kept beside the melee 0.
  {
    const version = 'com2_warlord_1.5.12.9';
    const supplied = baseUnitInput({ version, atk: 3, hitChance: 70,
      identity: { templateId: 50, baseRace: 'High Men', baseFantastic: false },
      innateAbilities: { deathTouch: -3 }, markedAbilities: { revenant: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'Warlord Revenant selects the implemented cast program');
    assert(!ctx.selectUnitCastExecution({ ...supplied, version: 'com2_1.05.11',
      identity: { ...supplied.identity, version: 'com2_1.05.11' } }).qualification().cells
      .some(cell => cell.key === 'markedAbilities:revenant' && cell.status === 'qualified'),
    'base CoM2 ships no [256] and does not qualify a Revenant cell');
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'revenant');
    assertEqual(request.context, 'combat', 'Warlord [256] requests the combat arm');
    assertEqual(state.template.spells.revenant.slot, 256, 'the runtime record is [256]');
    ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      'Revenant admits an empty friendly source and refuses its occupied repeat');
    const base = state.persistent.units[0];
    const current = state.calculated.units[0];
    assert(base.CombatEnchantmentFlags.EncRevenant && !base.EnchantmentFlags.EncRevenant,
      'the generic store writes the combat EncRevenant layer only');
    assert(base.EnchantmentFlags.EncUndead && !base.CombatEnchantmentFlags.EncUndead,
      'COSpell stores permanent EncUndead in the generic base layer (selector 1)');
    // `state.trace` holds the writes that landed, in execution order.
    const ids = state.trace.map(event => event.id);
    const source = ids.indexOf('revenant:combatSource');
    const script = ids.indexOf('revenant:undeadCast');
    const packageWrite = ids.indexOf('revenant:deathTouch');
    const undeadWrite = ids.lastIndexOf('undead');
    assert(source >= 0 && script > source && packageWrite > script && undeadWrite > packageWrite,
      'combat store, COSpell EncUndead, then the region-b package of the next pass and c:undead');
    assertEqual(ids.filter(id => id === 'revenant:deathTouch').length, 1,
      'the package lands once, in the pass after the store');
    const ledger = ctx.deriveUnitStats(supplied).statExecutionTrace
      .filter(event => event.id === 'revenant:deathTouch').map(event => event.status);
    assertEqual(ledger.join(','), 'skipped,applied',
      'the pre-cast pass skips the package; the post-cast pass applies it');
    assert(!current.attackflags.deathtouch && !current.rangedflags.deathtouch
      && current.meleeflags.deathtouch && current.meleeflags.deathtouchvalue === 0,
    'general and ranged Death Touch are cleared over the intrinsic -3 and melee is 0');
    let published = program.publish(state);
    assert(published.abilities.revenant && published.abilities.undead
      && !('deathTouch' in published.abilities),
    'publication carries Revenant and Undead, and no stale general Death Touch');
    assert(published.modernRiderRecords.melee.deathtouch
      && !published.modernRiderRecords.global.deathtouch,
    'the published channel records carry the melee-only package');
    const applications = state.events.filter(event => event.kind === 'application').length;
    const scripts = state.trace.filter(event => event.id === 'revenant:undeadCast').length;
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    published = program.publish(state);
    assertEqual(state.events.filter(event => event.kind === 'application').length, applications,
      'recalculation retains Revenant without replaying its cast');
    assertEqual(state.trace.filter(event => event.id === 'revenant:undeadCast').length, scripts,
      'recalculation does not replay COSpell\'s EncUndead store');
    assertEqual(state.trace.filter(event => event.id === 'revenant:deathTouch').length, 2,
    'the next pass re-makes the package from the retained combat flag');
    assert(published.abilities.undead && state.calculated.units[0].meleeflags.deathtouch
      && !state.calculated.units[0].attackflags.deathtouch,
    'the repeated pass keeps Undead and the melee-only Death Touch');

    for (const collision of ['overland', 'combat', 'controller']) {
      const refusedProgram = ctx.buildUnitCastProgram(version);
      const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
      refusedProgram.initialize(refused);
      if (collision === 'overland') refused.persistent.units[0].OverlandEnchantmentFlags.EncRevenant = true;
      if (collision === 'combat') refused.persistent.units[0].CombatEnchantmentFlags.EncRevenant = true;
      if (collision === 'controller') refused.calculated.units[0].owner = 1;
      const admission = refusedProgram.handlers.revenant.admit(refused, request,
        (record, field) => refused[record][field]);
      assert(admission && !admission.admitted, `Warlord Revenant refuses the ${collision} target condition`);
      assertEqual(refused.trace.filter(event => ['revenant:combatSource', 'revenant:undeadCast']
        .includes(event.id)).length, 0, `the Revenant ${collision} refusal invokes no writer`);
    }

    // Group 1 has no Undead refusal, so an innately Undead card still admits Revenant (F337: the
    // card has no marked Undead request to order against it).
    const both = baseUnitInput({ version, identity: supplied.identity,
      innateAbilities: { undead: true }, markedAbilities: { revenant: true } });
    const bothResult = ctx.deriveUnitStats(both);
    assertEqual(bothResult.castExecution.mode, 'cast', 'innate Undead with Revenant qualifies');
    const order = bothResult.castExecution.admissions.filter(event => event.kind === 'admission')
      .map(event => `${event.requestId.split(':')[1]}:${event.admitted}`);
    assertEqual(order.join(','), 'revenant:true', 'Revenant is the one request and it admits');
  }
  // C06.M.d. Warlord [257] Vampirism: an overland group-15 request. The generic overland store
  // writes the overland EncVampirism; the local pass before OLSpell already sees it through the
  // merge, so late UnitCalc's block runs there and stores permanent EncUndead ahead of OLSpell's
  // own store; OLSpell then moves EncVampirism to the permanent generic layer. Each later pass
  // re-makes the region-d package from the retained flag without replaying the cast.
  {
    const version = 'com2_warlord_1.5.12.9';
    const supplied = baseUnitInput({ version, atk: 3, hitChance: 70,
      identity: { templateId: 50, baseRace: 'High Men', baseFantastic: false },
      modernAttacks: { thrown: { strength: 5, type: 'thrown' } },
      markedAbilities: { vampirism: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'Warlord Vampirism selects the implemented cast program');
    assert(!ctx.selectUnitCastExecution({ ...supplied, version: 'com2_1.05.11',
      identity: { ...supplied.identity, version: 'com2_1.05.11' } }).qualification().cells
      .some(cell => cell.key === 'markedAbilities:vampirism' && cell.status === 'qualified'),
    'base CoM2 ships no [257] and does not qualify a Vampirism cell');
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'vampirism');
    assertEqual(request.context, 'overland', 'Warlord [257] requests the overland arm');
    const runtime = state.template.spells.vampirism;
    assert(runtime.slot === 257 && runtime.group === 15 && runtime.enchantment === 80
      && runtime.location === 1, 'the runtime record is [257], group 15, index 80, overland');
    ctx.executeCastRequests(state, program, [request]);
    assert(state.events.find(event => event.kind === 'admission').admitted,
      'Vampirism admits a friendly non-Fantastic target with an empty source');
    const base = state.persistent.units[0];
    const current = state.calculated.units[0];
    assert(base.EnchantmentFlags.EncVampirism && !base.OverlandEnchantmentFlags.EncVampirism
      && !base.CombatEnchantmentFlags.EncVampirism,
    'OLSpell clears the overland source and sets the permanent generic EncVampirism');
    assert(base.EnchantmentFlags.EncUndead && current.EnchantmentFlags.EncUndead,
      'permanent generic EncUndead is stored and merged into the calculated aggregate');
    // The executed ledger, not `state.trace`: OLSpell's EncUndead store changes nothing when the
    // late write has already set it, and `state.trace` keeps only writes that changed a value.
    const ledger = ctx.deriveUnitStats(supplied).statExecutionTrace;
    const ids = ledger.filter(event => event.status === 'applied').map(event => event.id);
    const store = ids.indexOf('vampirism:overlandSource');
    const lateUndead = ids.indexOf('vampirism:undead');
    const script = ids.indexOf('vampirism:undeadCast');
    const clear = ids.indexOf('vampirism:script:clearOverlandSource');
    const persist = ids.indexOf('vampirism:script:persistentSource');
    assert(store >= 0 && lateUndead > store && script > lateUndead && clear > script && persist > clear,
      "overland store, the local pass's late EncUndead, then OLSpell's three writes in line order");
    // `state.trace` keeps the writes that changed a value. The late UnitCalc write of the local
    // pass is the one that first sets permanent EncUndead, so OLSpell's own store changes nothing.
    const landed = state.trace.map(event => event.id);
    assert(landed.includes('vampirism:undead') && !landed.includes('vampirism:undeadCast')
      && landed.indexOf('vampirism:undead') < landed.indexOf('vampirism:script:persistentSource'),
    'the local pass sets permanent EncUndead before OLSpell repeats the same store');
    const region = ['vampirism:transfer', 'vampirism:undead', 'vampirism:createUndead',
      'vampirism:bloodSucker', 'vampirism:sourceReset'];
    const firstPass = ids.slice(store, script).filter(id => region.includes(id));
    assertEqual(firstPass.join(','), region.join(','),
      'the region-d block runs attack, late EncUndead, grants, then source reset');
    // F235's timing: the pass that makes the late write has already run its region-c Undead
    // reader, which therefore sees the flag only from the next pass onwards.
    const statuses = id => ledger.filter(event => event.id === id).map(event => event.status).join(',');
    assertEqual(statuses('undead'), 'skipped,skipped,applied,applied',
      "c:undead skips the initial and local passes and applies after OLSpell's store");
    assertEqual(statuses('vampirism:undead'), 'skipped,applied,applied,applied',
      'the late permanent EncUndead repeats on every pass that carries Vampirism');
    let published = program.publish(state);
    assert(published.abilities.vampirism && published.abilities.undead
      && published.abilities.bloodSucker && published.abilities.createUndead,
    'publication carries Vampirism, Undead, Blood Sucker and Create Undead from the record');
    assertEqual(published.atk, 5, 'melee takes trunc(5 / 2) from the Thrown source');
    assertEqual(published.modernAttacks.thrown.strength, 1, 'the positive Thrown source resets to 1');
    const applications = state.events.filter(event => event.kind === 'application').length;
    const ran = id => state.executionTrace.materialize()
      .filter(event => event.id === id && event.status === 'applied').length;
    const scripts = ran('vampirism:script:persistentSource');
    const late = ran('vampirism:undead');
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    published = program.publish(state);
    assertEqual(state.events.filter(event => event.kind === 'application').length, applications,
      'recalculation retains Vampirism without replaying its cast');
    assertEqual(ran('vampirism:script:persistentSource'), scripts,
      'recalculation does not replay OLSpell');
    assertEqual(ran('vampirism:undead'), late + 1,
      'the next pass repeats the late permanent EncUndead');
    assert(published.abilities.bloodSucker && published.abilities.undead && published.atk === 5
      && published.modernAttacks.thrown.strength === 1,
    'the repeated pass re-makes the package from the permanent source, not from the prior result');

    for (const collision of ['overland', 'combat', 'controller', 'fantastic', 'generic']) {
      const refusedProgram = ctx.buildUnitCastProgram(version);
      const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
      refusedProgram.initialize(refused);
      const permanent = refused.persistent.units[0];
      if (collision === 'overland') permanent.OverlandEnchantmentFlags.EncVampirism = true;
      if (collision === 'combat') permanent.CombatEnchantmentFlags.EncVampirism = true;
      if (collision === 'controller') refused.calculated.units[0].owner = 1;
      if (collision === 'fantastic') permanent.fantastic = true;
      // F264.1's duplicate test reads the overland and combat layers only, so the permanent
      // generic EncVampirism OLSpell leaves is not itself a refusal.
      if (collision === 'generic') permanent.EnchantmentFlags.EncVampirism = true;
      const admission = refusedProgram.handlers.vampirism.admit(refused, request,
        (record, field) => refused[record][field]);
      assertEqual(admission.admitted, collision === 'generic',
        `Warlord Vampirism admission for the ${collision} target condition`);
      assertEqual(refused.trace.filter(event => event.id.startsWith('vampirism:')).length, 0,
        `testing the Vampirism ${collision} condition invokes no writer`);
    }

  }
  // C12.M. Destiny/Apotheosis [229] on both modern builds and Warlord's Rebuild [338], each an
  // overland request with an admitted native store and a retained permanent package.
  {
    const identity = { templateId: 50, baseRace: 'High Men', baseFantastic: false };
    for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
      const label = version === 'com2_1.05.11' ? 'Destiny' : 'Apotheosis';
      const supplied = baseUnitInput({ version, atk: 3, def: 2, identity,
        markedAbilities: { destiny: true } });
      assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
        `${version}: ${label} selects the implemented cast program`);
      const program = ctx.buildUnitCastProgram(version);
      const state = ctx.createCastState(version, program.prepare({ ...supplied, level: 'elite' }));
      state.persistent.units[0].experience = 20;
      const request = ctx.unitCastRequests(supplied).find(item => item.key === 'destiny');
      assertEqual(request.context, 'overland', `${version}: [229] requests the overland arm`);
      const runtime = state.template.spells.destiny;
      assert(runtime.slot === 229 && runtime.group === 15 && runtime.enchantment === 57
        && runtime.location === 1, `${version}: the runtime record is [229], group 15, index 57, overland`);
      ctx.executeCastRequests(state, program, [request]);
      assert(state.events.find(event => event.kind === 'admission').admitted,
        `${version}: ${label} admits a friendly non-Fantastic target with an empty source`);
      const base = state.persistent.units[0];
      assert(base.fantastic && base.race === 'Life' && base.supernatural
        && base.experience === 0 && base.level === 'normal',
      `${version}: the region-c block leaves B.race Life, B.Fantastic, supernatural, experience 0 and level 1`);
      const removeCalls = new Set(state.execution.invocations.filter(call =>
        call.routine === 'apotheosis.removeNormalUnitEffects').map(call => call.id));
      assertEqual(removeCalls.size, 1, `${version}: slot 229 calls RemoveNormalUniteffects once`);
      const removeWrites = state.executionTrace.materialize().filter(event =>
        event.id.startsWith('apotheosis:') && event.status === 'applied');
      assertEqual(removeWrites.length, 14, `${version}: twelve flag stores, experience zero and level one`);
      const removeSteps = program.routines['apotheosis.removeNormalUnitEffects'].steps(state, {}, request);
      assert(removeSteps.length === 14 && removeSteps.every(step => step.sourceLabel === label),
        `${version}: the slot-229 writes carry the build's own spell name`);
      assertEqual(state.execution.invocations.filter(call => call.requestId === request.id
        && call.routine === 'modern.recalculate.firstLoop').length, 3,
      `${version}: the extra $5C4F00, shared $5C5032 and cleanup recalculations stay distinct`);
      let published = program.publish(state);
      assert(published.abilities.destiny && published.abilities.supernatural,
        `${version}: publication carries ${label} and Supernatural from the record`);
      assertEqual(published.atk, 6, `${version}: melee doubles once from the permanent 3`);
      const applications = state.events.filter(event => event.kind === 'application').length;
      ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
      published = program.publish(state);
      assertEqual(state.events.filter(event => event.kind === 'application').length, applications,
        `${version}: recalculation retains ${label} without replaying its cast`);
      assertEqual(published.atk, 6,
        `${version}: the next pass doubles the permanent melee again, not the prior result`);
      for (const collision of ['overland', 'combat', 'controller', 'fantastic', 'generic']) {
        const refusedProgram = ctx.buildUnitCastProgram(version);
        const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
        refusedProgram.initialize(refused);
        const permanent = refused.persistent.units[0];
        if (collision === 'overland') permanent.OverlandEnchantmentFlags.EncDestiny = true;
        if (collision === 'combat') permanent.CombatEnchantmentFlags.EncDestiny = true;
        if (collision === 'controller') refused.calculated.units[0].owner = 1;
        if (collision === 'fantastic') permanent.fantastic = true;
        if (collision === 'generic') permanent.EnchantmentFlags.EncDestiny = true;
        const admission = refusedProgram.handlers.destiny.admit(refused, request,
          (record, field) => refused[record][field]);
        assertEqual(admission.admitted, collision === 'generic',
          `${version}: ${label} admission for the ${collision} target condition`);
      }
    }
    // Rebuild: Warlord's record only.
    const version = 'com2_warlord_1.5.12.9';
    const supplied = baseUnitInput({ version, atk: 1, def: 1, identity,
      innateAbilities: { clergy: true }, markedAbilities: { rebuild: true } });
    assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
      'Warlord Rebuild selects the implemented cast program');
    assert(!ctx.selectUnitCastExecution({ ...supplied, version: 'com2_1.05.11',
      innateAbilities: {}, identity: { ...identity, version: 'com2_1.05.11' } }).qualification().cells
      .some(cell => cell.key === 'markedAbilities:rebuild' && cell.status === 'qualified'),
    'base CoM2 ships no [338] and does not qualify a Rebuild cell');
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const request = ctx.unitCastRequests(supplied).find(item => item.key === 'rebuild');
    assertEqual(request.context, 'overland', 'Warlord [338] requests the overland arm');
    const runtime = state.template.spells.rebuild;
    assert(runtime.slot === 338 && runtime.group === 1 && runtime.enchantment === 70
      && runtime.location === 1, 'the runtime record is [338], group 1, index 70, overland');
    ctx.executeCastRequests(state, program, [request]);
    assert(state.events.find(event => event.kind === 'admission').admitted,
      'Rebuild admits a friendly target with an empty source');
    const base = state.persistent.units[0];
    assert(base.EnchantmentFlags.EncRebuild && !base.OverlandEnchantmentFlags.EncRebuild
      && !base.CombatEnchantmentFlags.EncRebuild,
    'OLSpell clears the overland source and sets the permanent generic EncRebuild');
    assert(base.mechanical && !base.clergy && base.atk === 3 && base.def === 3 && base.armorPiercing
      && base.illusionImmunity && base.deathImmunity,
    'the non-hero package is on the permanent record, and Custom19 = 1 ends Clergy');
    const scriptIds = ['clearOverlandSource', 'persistentSource', 'mechanical', 'attack', 'defense',
      'armorPiercing', 'illusionImmunity', 'deathImmunity'].map(id => `rebuild:script:${id}`);
    const ledger = state.executionTrace.materialize().filter(event => event.status === 'applied')
      .map(event => event.id);
    const store = ledger.indexOf('rebuild:overlandSource');
    const script = scriptIds.map(id => ledger.indexOf(id));
    assert(store >= 0 && script.every((at, i) => at > (i ? script[i - 1] : store)),
      'the overland store precedes OLSpell, whose eight writes run in line order');
    assertEqual(state.execution.invocations.filter(call => call.requestId === request.id
      && call.routine === 'modern.recalculate.firstLoop').length, 2,
    'slot 338 takes the single local $5C5032 pass and the cleanup pass, as Spirit Link does');
    let published = program.publish(state);
    assert(published.abilities.rebuild && published.abilities.mechanical && !published.abilities.clergy
      && published.abilities.deathImmunity && published.abilities.illusionImmunity
      && published.abilities.armorPiercing && published.baseDeathImmunity,
    'publication carries Rebuild, its package and the permanent Death Immunity Cause Fear reads');
    const scripts = state.executionTrace.materialize().filter(event =>
      event.id === 'rebuild:script:attack' && event.status === 'applied').length;
    const applications = state.events.filter(event => event.kind === 'application').length;
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    published = program.publish(state);
    assertEqual(state.events.filter(event => event.kind === 'application').length, applications,
      'recalculation retains Rebuild without replaying its cast');
    assertEqual(state.executionTrace.materialize().filter(event =>
      event.id === 'rebuild:script:attack' && event.status === 'applied').length, scripts,
    'recalculation does not replay OLSpell');
    assert(published.atk === 3 && published.def === 3, 'the permanent +2 melee and Defense are not re-added');
    // The six package writes sit inside `IF (ISHERO(TU)=0)`; the two flag writes do not.
    const heroProgram = ctx.buildUnitCastProgram(version);
    const hero = ctx.createCastState(version, heroProgram.prepare(supplied));
    heroProgram.initialize(hero);
    hero.persistent.units[0].ishero = true;
    ctx.executeCastRequests(hero, heroProgram, [request]);
    const heroApplied = hero.executionTrace.materialize().filter(event =>
      event.id.startsWith('rebuild:script:') && event.status === 'applied').map(event => event.id);
    assertEqual(heroApplied.join(','), scriptIds.slice(0, 2).join(','),
      'a hero target takes only the clear-then-set pair of the OLSpell arm');
    for (const collision of ['overland', 'combat', 'controller', 'fantastic', 'generic']) {
      const refusedProgram = ctx.buildUnitCastProgram(version);
      const refused = ctx.createCastState(version, refusedProgram.prepare(supplied));
      refusedProgram.initialize(refused);
      const permanent = refused.persistent.units[0];
      if (collision === 'overland') permanent.OverlandEnchantmentFlags.EncRebuild = true;
      if (collision === 'combat') permanent.CombatEnchantmentFlags.EncRebuild = true;
      if (collision === 'controller') refused.calculated.units[0].owner = 1;
      if (collision === 'fantastic') permanent.fantastic = true;
      if (collision === 'generic') permanent.EnchantmentFlags.EncRebuild = true;
      const admission = refusedProgram.handlers.rebuild.admit(refused, request,
        (record, field) => refused[record][field]);
      // Group 1 has no Fantastic refusal; the duplicate test reads the overland and combat layers.
      assertEqual(admission.admitted, ['fantastic', 'generic'].includes(collision),
        `Warlord Rebuild admission for the ${collision} target condition`);
      assertEqual(refused.trace.filter(event => event.id.startsWith('rebuild:')).length, 0,
        `testing the Rebuild ${collision} condition invokes no writer`);
    }
    // Both requests together: Apotheosis leads the Warlord overland group, and the doubling reads
    // the permanent melee Rebuild raised.
    const both = ctx.deriveUnitStats(baseUnitInput({ version, atk: 1, identity,
      markedAbilities: { destiny: true, rebuild: true } }));
    assertEqual(both.castExecution.mode, 'cast', 'Apotheosis with Rebuild qualifies');
    assertEqual(both.castExecution.admissions.filter(event => event.kind === 'admission')
      .map(event => `${event.requestId.split(':')[1]}:${event.admitted}`).join(','),
    'destiny:true,rebuild:true', 'Apotheosis is attempted before Rebuild and both admit');
    assertEqual(both.atk, 6, '(1 + 2) doubled by the region-c block');
  }
  // T01. Warlord's Lava Smelter grants and Hillfort. Neither is a cast, so what a preset cannot
  // see is where each write lands and that recalculation neither replays nor accumulates it:
  // the five `CreateUnit.CAS` grants are one-time `ABase` writes to the permanent record, and
  // Hillfort is `UnitCalc.CAS`'s selector-0 write, repeated on the calculated record every pass.
  {
    const version = 'com2_warlord_1.5.12.9';
    const identity = { templateId: 50, baseRace: 'High Men', baseFantastic: false };
    const lava = { lavaSmelterWeaponImmunity: true, lavaSmelterMissileImmunity: true,
      lavaSmelterFieryBlade: true };
    const lavaIds = ['weaponImmunity', 'missileImmunity', 'flameBlade']
      .map(id => `lavaSmelter:${id}`);
    for (const key of [...Object.keys(lava), 'lavaSmelterResistElements',
      'lavaSmelterElementalArmor', 'hillfort']) {
      const alone = baseUnitInput({ version, identity, markedAbilities: { [key]: true } });
      assertEqual(ctx.selectUnitCastExecution(alone).qualification().mode, 'cast',
        `T01: ${key} alone selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(alone).length, 0, `T01: ${key} constructs no cast request`);
    }
    const supplied = baseUnitInput({ version, atk: 1, identity,
      markedAbilities: { ...lava, hillfort: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const base = state.persistent.units[0];
    const current = state.calculated.units[0];
    assert(base.weaponImmunity && base.missileImmunity && base.EnchantmentFlags.EncFlameBlade,
      'T01: the three Lava Smelter grants are on BaseUnits');
    const events = () => state.executionTrace.materialize();
    const applied = id => events().filter(event => event.id === id && event.status === 'applied');
    for (const id of lavaIds) {
      assertEqual(applied(id).length, 1, `T01: ${id} is written once`);
      assertEqual(applied(id)[0].destination, 'BaseUnits[0]', `T01: ${id} writes the permanent record`);
    }
    assertEqual(applied('hillfort').length, 1, 'T01: the initial pass runs d:hillfort once');
    assertEqual(applied('hillfort')[0].destination, 'Units[0]',
      'T01: Hillfort writes the calculated record (selector 0)');
    const chain = ctx.statChain(version).map(entry => entry.key);
    assert(chain.indexOf('d:favoredTerrain') < chain.indexOf('d:hillfort')
      && chain.indexOf('d:hillfort') + 1 === chain.indexOf('d:fortification'),
    'T01: d:hillfort follows Favored Terrain and immediately precedes Fortification, in file order');
    assert(!ctx.statChain(version).some(entry => entry.key === 'immunities:missileImmunity:marked'),
      'T01: no immunities-rank Missile Immunity write stands for Hillfort');
    assert(current.missileImmunity && current.weaponImmunity && current.EnchantmentFlags.EncFlameBlade,
      'T01: the calculated record carries all four grants');
    // Hillfort alone: the permanent record never receives Missile Immunity.
    const hillOnly = baseUnitInput({ version, identity, markedAbilities: { hillfort: true } });
    const hillProgram = ctx.buildUnitCastProgram(version);
    const hill = ctx.createCastState(version, hillProgram.prepare(hillOnly));
    hillProgram.initialize(hill);
    assert(!hill.persistent.units[0].missileImmunity && hill.calculated.units[0].missileImmunity,
      'T01: Hillfort is calculated only; BaseUnits keeps no Missile Immunity');
    hill.calculated.units[0].missileImmunity = false;
    ctx.runModernRecalculation(hill, hillProgram.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    assert(!hill.persistent.units[0].missileImmunity && hill.calculated.units[0].missileImmunity,
      'T01: the next pass re-derives Hillfort from the copy, not from a retained write');
    assertEqual(hill.executionTrace.materialize().filter(event => event.id === 'hillfort'
      && event.status === 'applied').length, 2, 'T01: each recalculation pass runs d:hillfort once');
    // Recalculation keeps the permanent grants without replaying CreateUnit.
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const id of lavaIds) {
      assertEqual(applied(id).length, 1, `T01: recalculation does not replay ${id}`);
    }
    const published = program.publish(state, supplied);
    assert(published.abilities.weaponImmunity && published.abilities.missileImmunity
      && published.abilities.fieryBlade, 'T01: publication carries the retained grants');
    assertEqual(published.atk, 4, 'T01: the Fiery Blade +3 is not re-added on the next pass');
    // Refused: the block's permanent-Fantastic gate.
    const fantastic = baseUnitInput({ version, unitType: 'fantastic_chaos',
      identity: { ...identity, baseFantastic: true }, markedAbilities: lava });
    const refusedProgram = ctx.buildUnitCastProgram(version);
    const refused = ctx.createCastState(version, refusedProgram.prepare(fantastic));
    refusedProgram.initialize(refused);
    for (const id of lavaIds) {
      assertEqual(refused.executionTrace.materialize().filter(event => event.id === id
        && event.status === 'applied').length, 0, `T01: a permanently Fantastic unit refuses ${id}`);
    }
    // Rust's SRust arm clears the permanent EncFlameBlade the Fiery Blade grant wrote.
    const rusted = ctx.deriveUnitStats(baseUnitInput({ version, atk: 4, identity,
      markedAbilities: { lavaSmelterFieryBlade: true, rust: true } }));
    assertEqual(rusted.castExecution.mode, 'cast', 'T01: Lava Fiery Blade with Rust qualifies');
    assert(!rusted.abilities.fieryBlade, 'T01: Rust removes the permanent Fiery Blade grant');
  }
  // F341's digest: the truthy entries of a record, nested, less the card's marked keys and the
  // traces, which name the execution path rather than the value.
  const presentKeys = (record, marked) => Object.entries(record || {})
    .filter(([key, value]) => value && !(key in marked) && !key.endsWith('Trace')).map(([key, value]) =>
      (typeof value === 'object' ? (presentKeys(value, {}) && `${key}:[${presentKeys(value, {})}]`)
        : `${key}=${value}`))
    .filter(Boolean).sort().join(',');
  // T02. Military Workshop, the six unique buildings and Pillar of Faith are `CreateUnit.CAS`
  // creation writes, not casts. What a preset cannot see: which cards qualify at all (the refusals
  // are the calculator's stand-ins for the city that the script reads), that every write lands once
  // on the permanent record, and that recalculation neither replays nor re-adds it.
  {
    const version = 'com2_warlord_1.5.12.9';
    const races = { poolOfRepentance: 'Rakhshasa', dragonMound: 'Draconian', ludusAgoge: 'Orc',
      altarOfTheMoon: 'Gnoll', sanctaBasilica: 'High Men', motherFungus: 'Goblin' };
    const thrown = { thrown: { strength: 2, type: 'thrown' } };
    const alone = { ...Object.fromEntries(Object.entries(races).map(([key, race]) =>
      [key, { race, markedAbilities: { [key]: true } }])),
    militaryWorkshop: { race: 'Barbarian', modernAttacks: thrown, markedAbilities: { militaryWorkshop: true } },
    pillarOfFaithRes: { race: 'Barbarian', markedAbilities: { pillarOfFaithRes: 11 } },
    pillarOfFaithLucky: { race: 'Barbarian', markedAbilities: { pillarOfFaithLucky: true } } };
    for (const [key, card] of Object.entries(alone)) {
      const input = baseUnitInput({ version, ...card });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `T02: ${key} alone selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).length, 0, `T02: ${key} constructs no cast request`);
    }
    const refused = (label, card, reason) => {
      const q = ctx.selectUnitCastExecution(baseUnitInput({ version, ...card })).qualification();
      assertEqual(q.mode, 'flat', `T02: ${label} stays flat`);
      assert(q.cells.some(cell => String(cell.reason || '').includes(reason)),
        `T02: ${label} names its refusal (${reason})`);
    };
    // F341, the user's ruling: Fantastic units cannot be built in a city. Each control on a
    // permanently Fantastic card whose race the building would otherwise admit, and on a Fantastic
    // generic card, runs native and writes nothing: the record is the unmarked card's, which runs
    // flat, so the two are compared on the stats and on the set of abilities and riders present.
    const derivedDigest = card => {
      const d = ctx.deriveUnitStats(baseUnitInput({ version, def: 2, ...card }));
      const marked = card.markedAbilities || {};
      return { mode: d.castExecution.mode, digest: JSON.stringify([d.atk, d.def, d.res, d.hp,
        d.figs, d.toBlk, presentKeys(d.abilities, marked), presentKeys(d.modernRiderRecords, {}),
        presentKeys(d.modernAttacks, {})]) };
    };
    for (const [key, card] of [...Object.entries(alone), ['militaryWorkshop (generic)',
      { race: 'Special', modernAttacks: thrown, markedAbilities: { militaryWorkshop: true, pillarOfFaithRes: 2 } }]]) {
      const fantastic = { ...card, unitType: 'fantastic_nature' };
      const marked = derivedDigest(fantastic);
      assertEqual(marked.mode, 'cast', `F341: ${key} on a permanently Fantastic unit runs native`);
      assertEqual(marked.digest, derivedDigest({ ...fantastic, markedAbilities: {} }).digest,
        `F341: ${key} on a permanently Fantastic unit writes nothing`);
    }
    refused('a generic unit with Military Workshop', { race: 'Special', modernAttacks: thrown,
      markedAbilities: { militaryWorkshop: true } }, 'generic unit converted');
    refused('a generic unit with Pillar of Faith', { race: 'Special',
      markedAbilities: { poolOfRepentance: true, pillarOfFaithRes: 2 } }, 'generic unit converted');
    refused('a generic unit with two unique buildings', { race: 'Special',
      markedAbilities: { poolOfRepentance: true, motherFungus: true } }, 'applies only the first');
    // F340, the user's rulings. Each card runs native; what it receives is the ruling's answer.
    const derivedT02 = card => ctx.deriveUnitStats(baseUnitInput({ version, def: 2, ...card }));
    const offRace = derivedT02({ race: 'Barbarian', markedAbilities: { poolOfRepentance: true } });
    assertEqual(offRace.castExecution.mode, 'cast', 'F340: an off-race building runs native');
    assertEqual(`${offRace.def}/${offRace.res}`, "2/1", 'F340: an off-race building writes nothing');
    const genericPool = derivedT02({ race: 'Special', markedAbilities: { poolOfRepentance: true } });
    assertEqual(genericPool.castExecution.mode, 'cast', 'F340: a generic unit with a racial building runs native');
    assertEqual(`${genericPool.def}/${genericPool.res}`, "3/2", 'F340: a generic unit receives the Pool');
    const altarPoison = card => {
      const derived = derivedT02({ markedAbilities: { altarOfTheMoon: true }, ...card });
      assertEqual(derived.castExecution.mode, 'cast', 'F340: an Altar of the Moon card runs native');
      return derived.modernRiderRecords.global.poisonvalue || 0;
    };
    assertEqual(altarPoison({ identity: { templateId: 210, baseRace: 'Gnoll' } }), 2,
      'F340: STypeID 210 takes the Hunters arm');
    assertEqual(altarPoison({ race: 'Gnoll', name: 'Gnoll Hunters' }), 0,
      'F340: a custom card named Hunters has no type id and no Hunters arm');
    const agogeAtk = card => {
      const derived = derivedT02({ markedAbilities: { ludusAgoge: true }, ...card });
      assertEqual(derived.castExecution.mode, 'cast', 'F340: a Ludus Agoge card runs native');
      return derived.atk;
    };
    assertEqual(agogeAtk({ identity: { templateId: 139, baseRace: 'Orc' } }), 1,
      'F340: STypeID 139 takes the Legionary branch, which writes no stat');
    assertEqual(agogeAtk({ race: 'Orc', name: 'Orc Legionary' }), 2,
      'F340: a custom card named Legionary takes the ELSE branch');
    refused('a unique building with a Lava Smelter grant', { race: 'Orc',
      markedAbilities: { ludusAgoge: true, lavaSmelterWeaponImmunity: true } }, 'Lava Smelter grant');
    refused('a faith count above the eleven FAITH terms', { race: 'Barbarian',
      markedAbilities: { pillarOfFaithRes: 12 } }, "outside the Pillar block's 0..11 FAITH");
    refused('Pillar Lucky over a Basilica with no faith', { race: 'High Men',
      markedAbilities: { sanctaBasilica: true, pillarOfFaithLucky: true } }, 'no faith counted');
    // Producer rows: live when a control opening their block is marked, inapplicable otherwise.
    const cellStatus = (card, key) => ctx.selectUnitCastExecution(baseUnitInput({ version, ...card }))
      .qualification().cells.find(cell => cell.key === key).status;
    const poisonRow = `producer:poison:${evalInContext(ctx, "ABILITY_KEY_ORIGINS").poison
      .findIndex(row => row.producers.includes('step:training:motherFungus'))}`;
    assertEqual(cellStatus(alone.motherFungus, poisonRow), 'qualified',
      'T02: the training poison row is live under Mother Fungus');
    assertEqual(cellStatus(alone.dragonMound, poisonRow), 'inapplicable',
      'T02: the training poison row is inert when no block writing it is open');
    // One creation, many passes. Mother Fungus's +2 melee, +10 To Defend and poison increment and
    // the faith Resistance land on BaseUnits once; the Global attack flag record carries the poison.
    const supplied = baseUnitInput({ version, race: 'Goblin', atk: 1, res: 2, modernAttacks: thrown,
      markedAbilities: { motherFungus: true, militaryWorkshop: true, pillarOfFaithRes: 3 } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const base = state.persistent.units[0];
    const ids = ['militaryWorkshop', 'motherFungus', 'pillarOfFaith'];
    const applied = id => state.executionTrace.materialize()
      .filter(event => event.id === id && event.status === 'applied');
    for (const id of ids) {
      assertEqual(applied(id).length, 1, `T02: ${id} is written once`);
      assertEqual(applied(id)[0].destination, 'BaseUnits[0]', `T02: ${id} writes the permanent record`);
    }
    assert(base.attackflags.poison && base.attackflags.poisonvalue === 2,
      'T02: the two <>100 increments stack on the permanent Global attack flag record');
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const id of ids) assertEqual(applied(id).length, 1, `T02: recalculation does not replay ${id}`);
    const published = program.publish(state, supplied);
    assertEqual(published.atk, 3, 'T02: the Mother Fungus +2 is not re-added on the next pass');
    assertEqual(published.res, 5, 'T02: the faith Resistance is not re-added on the next pass');
    assertEqual(published.modernRiderRecords.global.poisonvalue, 2,
      'T02: the recalculated record keeps the creation poison');
  }
  // T03. Natural Selection's five resources and Malnourished are `CreateUnit.CAS` creation writes;
  // Uphill Battle (`UnitCalcPre.CAS`) and Favored Terrain (`UnitCalc.CAS`) are selector-0 writes
  // every recalculation repeats. What a preset cannot see: which cards qualify, which record each
  // write lands on, and that recalculation neither replays the creation writes nor keeps the others.
  {
    const version = 'com2_warlord_1.5.12.9';
    const ranged = { ranged: { strength: 3, type: 'missile' } };
    const alone = { coal: true, iron: true, wildGame: true, nightshade: 2, powerMinerals: 2,
      malnourished: true, uphillBattle: true, favoredTerrain: true };
    for (const [key, value] of Object.entries(alone)) {
      const input = baseUnitInput({ version, race: 'Barbarian', modernAttacks: ranged,
        markedAbilities: { [key]: value } });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `T03: ${key} alone selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).length, 0, `T03: ${key} constructs no cast request`);
    }
    const qualification = card => ctx.selectUnitCastExecution(baseUnitInput({ version, ...card }))
      .qualification();
    const refused = (label, card, reason) => {
      const q = qualification(card);
      assertEqual(q.mode, 'flat', `T03: ${label} stays flat`);
      assert(q.cells.some(cell => String(cell.reason || '').includes(reason)),
        `T03: ${label} names its refusal (${reason})`);
    };
    refused('Wild game on a generic unit', { race: 'Special', modernAttacks: ranged,
      markedAbilities: { wildGame: true } }, 'Wild game RNG>0 read after the generic unit');
    refused('a fractional Nightshade count', { race: 'Barbarian',
      markedAbilities: { nightshade: 2.5 } }, 'nightshade 2.5 is not a non-negative integer count');
    refused('a negative Power minerals value', { race: 'Barbarian',
      markedAbilities: { powerMinerals: -1 } }, 'powerMinerals -1 is not a non-negative integer count');
    // Uphill Battle and Favored Terrain are battle writes with no Fantastic or race gate.
    for (const key of ['uphillBattle', 'favoredTerrain']) {
      assertEqual(qualification({ unitType: 'fantastic_nature', markedAbilities: { [key]: true } }).mode,
        'cast', `T03: ${key} on a permanently Fantastic unit qualifies`);
    }
    // F341: the five resources and Malnourished are creation writes, and Fantastic units cannot be
    // built in a city. On a Fantastic card, generic or not, each runs native and writes nothing.
    const t03Digest = card => {
      const d = ctx.deriveUnitStats(baseUnitInput({ version, atk: 2, def: 3, modernAttacks: ranged, ...card }));
      const marked = card.markedAbilities || {};
      return { mode: d.castExecution.mode, digest: JSON.stringify([d.atk, d.def, d.res, d.hp,
        d.toBlk, presentKeys(d.abilities, marked), presentKeys(d.modernAttacks, {})]) };
    };
    for (const [key, value] of Object.entries(alone)) {
      if (key === 'uphillBattle' || key === 'favoredTerrain') continue;
      for (const race of [undefined, 'Special']) {
        const card = { unitType: 'fantastic_nature', ...(race ? { race } : {}) };
        const marked = t03Digest({ ...card, markedAbilities: { [key]: value } });
        const label = `${key} on a permanently Fantastic${race ? ' generic' : ''} unit`;
        assertEqual(marked.mode, 'cast', `F341: ${label} runs native`);
        assertEqual(marked.digest, t03Digest(card).digest, `F341: ${label} writes nothing`);
      }
    }
    assertEqual(qualification({ race: 'Special', markedAbilities: { coal: true } }).mode, 'cast',
      'T03: Coal on a generic unit qualifies (its write reads no field the conversion sets)');
    // Malnourished's producer row: live when marked, inapplicable otherwise.
    const malRow = `producer:malnourished:${evalInContext(ctx, 'ABILITY_KEY_ORIGINS').malnourished
      .findIndex(row => row.producers.includes('step:training:malnourished'))}`;
    const rowStatus = card => qualification(card).cells.find(cell => cell.key === malRow).status;
    assertEqual(rowStatus({ race: 'Barbarian', markedAbilities: { malnourished: true } }), 'qualified',
      'T03: the Malnourished training row is live when marked');
    assertEqual(rowStatus({ race: 'Barbarian', markedAbilities: { coal: true } }), 'inapplicable',
      'T03: the Malnourished training row is inert when unmarked');
    // One creation, many passes.
    const supplied = baseUnitInput({ version, race: 'Barbarian', atk: 3, def: 3, res: 3,
      modernAttacks: ranged, markedAbilities: { ...alone, nightshade: 1 } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const applied = id => state.executionTrace.materialize()
      .filter(event => event.id === id && event.status === 'applied');
    const creation = ['naturalSelection:powerMinerals', 'naturalSelection:nightshade',
      'naturalSelection:wildGame', 'naturalSelection:coal', 'naturalSelection:iron', 'malnourished'];
    for (const id of creation) {
      assertEqual(applied(id).length, 1, `T03: ${id} is written once`);
      assertEqual(applied(id)[0].destination, 'BaseUnits[0]', `T03: ${id} writes the permanent record`);
    }
    for (const id of ['uphillBattle', 'favoredTerrain']) {
      assertEqual(applied(id).length, 1, `T03: the initial pass runs ${id} once`);
      assertEqual(applied(id)[0].destination, 'Units[0]', `T03: ${id} writes the calculated record`);
    }
    const base = state.persistent.units[0];
    // Nightshade's write replaces Power minerals' (both read the one RESIST snapshot): 3 + 1.
    assertEqual(base.res, 4, 'T03: BaseUnits Resistance is the Nightshade write, not both');
    assertEqual(base.atk, 3, 'T03: BaseUnits melee is 3 + 1 (Coal) - 1 (Malnourished)');
    assertEqual(base.def, 2, 'T03: BaseUnits armor is 3 + 1 (Iron) - 2 (Malnourished)');
    const current = state.calculated.units[0];
    assertEqual(current.toHit - base.toHit, 15,
      'T03: only the calculated record carries Uphill +10 and Favored +5 To Hit');
    assertEqual(current.toBlk - base.toBlk, 10, 'T03: only the calculated record carries Uphill +10 To Defend');
    assertEqual(current.res - base.res, 1, 'T03: only the calculated record carries Uphill +1 Resistance');
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const id of creation) assertEqual(applied(id).length, 1, `T03: recalculation does not replay ${id}`);
    for (const id of ['uphillBattle', 'favoredTerrain']) {
      assertEqual(applied(id).length, 2, `T03: each recalculation pass runs ${id} once`);
    }
    const published = program.publish(state, supplied);
    const flat = ctx.prepareUnitStatCalculation(supplied).runFlat();
    for (const field of ['atk', 'def', 'res', 'rtb', 'toHitMelee', 'toHitRtb', 'toBlock']) {
      assertEqual(published[field], flat[field],
        `T03: after a second pass ${field} still equals the single flat derivation`);
    }
  }
  // T04. Artificer, the Outlander owner and five research states. The retort and the Armorclad,
  // Heat Power Engine and Magitek Science arms are `CreateUnit.CAS` creation writes; Battle Armor,
  // Magitek Engineering and Pneuma Reactor are selector-0 writes every recalculation repeats. What a
  // preset cannot see: which cards qualify, which record each write lands on, and that
  // recalculation neither replays the creation writes nor accumulates the others.
  {
    const version = 'com2_warlord_1.5.12.9';
    const mech = { mechanical: true };
    const ow = { outlanderWizard: true };
    const alone = { outlanderWizard: ow, artificer: { artificer: true },
      armorcladReform: { ...ow, armorcladReform: true }, heatPowerEngine: { ...ow, heatPowerEngine: true },
      magitekEngineering: { ...ow, heatPowerEngine: true, magitekEngineering: true },
      magitekScience: { ...ow, armorcladReform: true, magitekScience: true },
      pneumaReactor: { ...ow, pneumaReactor: true } };
    const qualification = card => ctx.selectUnitCastExecution(baseUnitInput({ version, ...card }))
      .qualification();
    for (const [key, marked] of Object.entries(alone)) {
      const input = baseUnitInput({ version, race: 'Barbarian', innateAbilities: mech, markedAbilities: marked });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `T04: ${key} selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).length, 0, `T04: ${key} constructs no cast request`);
    }
    const refused = (label, card, reason) => {
      const q = qualification(card);
      assertEqual(q.mode, 'flat', `T04: ${label} stays flat`);
      assert(q.cells.some(cell => String(cell.reason || '').includes(reason)),
        `T04: ${label} names its refusal (${reason})`);
    };
    refused('Armorclad on a permanently Fantastic Mechanical unit', { unitType: 'fantastic_nature',
      innateAbilities: mech, markedAbilities: alone.armorcladReform },
    'armorcladReform on a permanently Fantastic Mechanical unit');
    refused('Heat Power Engine on a unit Rebuild made Mechanical', { race: 'Barbarian',
      markedAbilities: { ...alone.heatPowerEngine, rebuild: true } },
    'heatPowerEngine on a unit Rebuild made Mechanical');
    refused('Pneuma Reactor on an Undead unit', { race: 'Barbarian', innateAbilities: { undead: true },
      markedAbilities: alone.pneumaReactor }, 'pneumaReactor on an Undead unit');
    refused('Artificer on a generic Mechanical unit', { race: 'Special', innateAbilities: mech,
      markedAbilities: alone.artificer }, 'Artificer on a generic unit converted');
    // The creation route alone is closed on these, so they qualify: a unit Mechanical from its
    // template and Rebuilt later, the retort over Rebuild (F208), and research without an owner.
    for (const [label, card] of [
      ['Armorclad on a Mechanical unit also Rebuilt', { race: 'Barbarian', innateAbilities: mech,
        markedAbilities: { ...alone.armorcladReform, rebuild: true } }],
      ['Artificer over Rebuild', { race: 'Barbarian', markedAbilities: { artificer: true, rebuild: true } }],
      ['research without an Outlander owner', { race: 'Barbarian', innateAbilities: mech,
        markedAbilities: { armorcladReform: true, pneumaReactor: true } }],
      ['Artificer on a Fantastic generic unit', { race: 'Special', unitType: 'fantastic_nature',
        innateAbilities: mech, markedAbilities: alone.artificer }],
    ]) assertEqual(qualification(card).mode, 'cast', `T04: ${label} qualifies`);
    // F341: the retort is a creation grant, and Fantastic units cannot be built in a city. On a
    // Fantastic Mechanical card it runs native and writes nothing.
    const t04Digest = card => {
      const d = ctx.deriveUnitStats(baseUnitInput({ version, atk: 2, def: 3, res: 3,
        modernAttacks: { ranged: { strength: 3, type: 'missile' } }, ...card }));
      const marked = card.markedAbilities || {};
      return { mode: d.castExecution.mode, digest: JSON.stringify([d.atk, d.def, d.res, d.hp,
        d.toBlk, d.weaponMaterial, presentKeys(d.abilities, marked), presentKeys(d.modernAttacks, {})]) };
    };
    const fantasticMech = { unitType: 'fantastic_nature', innateAbilities: mech };
    const artificerFantastic = t04Digest({ ...fantasticMech, markedAbilities: alone.artificer });
    assertEqual(artificerFantastic.mode, 'cast', 'F341: Artificer on a permanently Fantastic unit runs native');
    assertEqual(artificerFantastic.digest, t04Digest(fantasticMech).digest,
      'F341: Artificer on a permanently Fantastic unit writes nothing');
    // Producer rows: live when the research opening the step is stated under an owner.
    const origins = evalInContext(ctx, 'ABILITY_KEY_ORIGINS');
    const rowOf = (key, producer) => `producer:${key}:${origins[key]
      .findIndex(row => row.producers.includes(producer))}`;
    const rowStatus = (marked, key) => qualification({ race: 'Barbarian', innateAbilities: mech,
      markedAbilities: marked }).cells.find(cell => cell.key === key).status;
    for (const [key, producer, marked] of [
      ['armorclad', 'step:training:armorclad', alone.armorcladReform],
      ['powerEngine', 'step:training:powerEngine', alone.heatPowerEngine],
      ['resistMagic', 'step:training:magitekScience', alone.magitekScience],
      ['largeShield', 'step:b:magitekEngine', alone.magitekEngineering],
      ['lifeSteal', 'step:d:pneumaField', alone.pneumaReactor],
    ]) {
      assertEqual(rowStatus(marked, rowOf(key, producer)), 'qualified',
        `T04: the ${producer} row is live when its research is stated`);
      assertEqual(rowStatus(ow, rowOf(key, producer)), 'inapplicable',
        `T04: the ${producer} row is inert under the owner alone`);
    }
    // One creation, many passes.
    const supplied = baseUnitInput({ version, race: 'Barbarian', atk: 2, def: 3, res: 5,
      innateAbilities: { ...mech, lifeSteal: -1 }, markedAbilities: {
        ...ow, artificer: true, armorcladReform: true, heatPowerEngine: true,
        magitekEngineering: true, magitekScience: true, pneumaReactor: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const applied = id => state.executionTrace.materialize()
      .filter(event => event.id === id && event.status === 'applied');
    const creation = ['artificer', 'powerEngine', 'armorclad', 'magitekScience'];
    for (const id of creation) {
      assertEqual(applied(id).length, 1, `T04: ${id} is written once`);
      assertEqual(applied(id)[0].destination, 'BaseUnits[0]', `T04: ${id} writes the permanent record`);
    }
    for (const id of ['magitekEngine', 'pneumaField']) {
      assertEqual(applied(id).length, 1, `T04: the initial pass runs ${id} once`);
      assertEqual(applied(id)[0].destination, 'Units[0]', `T04: ${id} writes the calculated record`);
    }
    const base = state.persistent.units[0];
    assertEqual(base.def, 10, 'T04: BaseUnits armor is 3 + 1 (Artificer) + 6 (Armorclad)');
    assert(base.armorclad && base.powerEngine && base.EnchantmentFlags.EncResistMagic,
      'T04: BaseUnits carries the Armorclad, Power Engine and Resist Magic grants');
    assertEqual(base.attackflags.lifestealvalue, -1, 'T04: BaseUnits keeps the template Life Steal');
    const current = state.calculated.units[0];
    assertEqual(current.toBlk - base.toBlk, 20,
      'T04: only the calculated record carries Magitek Engineering +20 To Defend');
    assertEqual(current.attackflags.lifestealvalue, -1 - Math.trunc(7 / 2),
      'T04: Pneuma Field reads the calculated Resistance 5 + 2 and writes the global attack flag record');
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const id of creation) assertEqual(applied(id).length, 1, `T04: recalculation does not replay ${id}`);
    for (const id of ['magitekEngine', 'pneumaField']) {
      assertEqual(applied(id).length, 2, `T04: each recalculation pass runs ${id} once`);
    }
    assertEqual(state.calculated.units[0].attackflags.lifestealvalue, -4,
      'T04: the second pass derives Pneuma Field from the copy, not from the first pass write');
    const published = program.publish(state, supplied);
    const flat = ctx.prepareUnitStatCalculation(supplied).runFlat();
    for (const field of ['atk', 'def', 'res', 'rtb', 'toHitMelee', 'toHitRtb', 'toBlock', 'weaponMaterial']) {
      assertEqual(published[field], flat[field],
        `T04: after a second pass ${field} still equals the single flat derivation`);
    }
    assertEqual(published.abilities.lifeSteal, flat.abilities.lifeSteal,
      'T04: the published Life Steal equals the flat derivation');
    // Battle Armor on a non-Mechanical unit: calculated only, and not accumulated.
    const armor = baseUnitInput({ version, race: 'Barbarian', def: 3, markedAbilities: alone.armorcladReform });
    const armorProgram = ctx.buildUnitCastProgram(version);
    const armorState = ctx.createCastState(version, armorProgram.prepare(armor));
    armorProgram.initialize(armorState);
    assertEqual(armorState.calculated.units[0].def - armorState.persistent.units[0].def, 3,
      'T04: Battle Armor +3 is on the calculated record only');
    ctx.runModernRecalculation(armorState, armorProgram.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(armorState.calculated.units[0].def, 6, 'T04: Battle Armor does not accumulate across passes');
  }
  // T05. Military Drilling, Rocketry, the Beam conversion and the Altar of Storm are `CreateUnit.CAS`
  // creation writes; Explosive, Ballistics Training, Energy Weaponry, the Destruction threshold and
  // Mechanical Expert are selector-0 writes every recalculation repeats. What a preset cannot see:
  // which cards qualify, which record each write lands on, and that recalculation neither replays
  // the creation writes nor accumulates the others.
  {
    const version = 'com2_warlord_1.5.12.9';
    const ow = { outlanderWizard: true };
    const thrown = { thrown: { strength: 2, type: 'thrown' } };
    const alone = { militaryDrilling: { ...ow, militaryDrilling: true }, rocketry: { ...ow, rocketry: true },
      explosive: { ...ow, explosive: true }, ballisticsTraining: { ...ow, ballisticsTraining: true },
      energyBeamWeapons: { ...ow, energyBeamWeapons: true }, lightningBlade: { lightningBlade: true },
      mechanicalExpert: { mechanicalExpert: true } };
    const qualification = card => ctx.selectUnitCastExecution(baseUnitInput({ version, ...card }))
      .qualification();
    for (const [key, marked] of Object.entries(alone)) {
      const input = baseUnitInput({ version, race: 'Barbarian', atk: 2, modernAttacks: thrown,
        innateAbilities: { mechanical: true }, markedAbilities: marked });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `T05: ${key} selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).length, 0, `T05: ${key} constructs no cast request`);
    }
    const refused = (label, card, reason) => {
      const q = qualification(card);
      assertEqual(q.mode, 'flat', `T05: ${label} stays flat`);
      assert(q.cells.some(cell => String(cell.reason || '').includes(reason)),
        `T05: ${label} names its refusal (${reason})`);
    };
    refused('Rocketry on a generic unit', { race: 'Special', modernAttacks: thrown,
      markedAbilities: alone.rocketry }, 'Rocketry on a generic unit converted');
    refused('the Beam conversion on a generic Mechanical unit', { race: 'Special',
      innateAbilities: { mechanical: true }, modernAttacks: { ranged: { strength: 4, type: 'missile' } },
      markedAbilities: { ...alone.energyBeamWeapons, heatPowerEngine: true } },
    'Energy Beam Weapons Beam conversion on a generic unit');
    refused('Explosive on a generic unit', { race: 'Special', markedAbilities: alone.explosive },
      'Explosive on a generic unit');
    refused('the Altar of Storm beside a second unique building', { race: 'Special',
      markedAbilities: { lightningBlade: true, poolOfRepentance: true } }, "applies only the Altar of Storm");
    refused('the Altar of Storm with a Lava Smelter grant', { race: 'Barbarian',
      markedAbilities: { lightningBlade: true, lavaSmelterWeaponImmunity: true } }, 'skips the Lava block');
    refused('the Altar of Storm over a Sapiens label', { race: 'Barbarian',
      innateAbilities: { sapiens: true }, markedAbilities: alone.lightningBlade }, 'overwrites SMultiLabel');
    // The block no card reaches needs no refusal: on another race's or a Fantastic unit the Altar
    // writes nothing, and a generic unit takes it (the user's rulings); a Fantastic generic unit is
    // never converted; the owner-less research and the conversion-free writes qualify on a generic card.
    for (const [label, card] of [
      ['the Altar of Storm on an Orc unit beside the Orc Ludus Agoge', { race: 'Orc',
        markedAbilities: { lightningBlade: true, ludusAgoge: true } }],
      ['the Altar of Storm on a generic unit', { race: 'Special', markedAbilities: alone.lightningBlade }],
      ['Rocketry and Explosive on a Fantastic generic unit', { race: 'Special', unitType: 'fantastic_nature',
        markedAbilities: { ...alone.rocketry, explosive: true } }],
      ['research without an Outlander owner on a generic unit', { race: 'Special',
        markedAbilities: { rocketry: true, explosive: true } }],
      ['Military Drilling, Ballistics Training and Mechanical Expert on a generic unit', { race: 'Special',
        innateAbilities: { mechanical: true },
        markedAbilities: { ...alone.militaryDrilling, ballisticsTraining: true, mechanicalExpert: true } }],
    ]) assertEqual(qualification(card).mode, 'cast', `T05: ${label} qualifies`);
    const t05Digest = card => {
      const d = ctx.deriveUnitStats(baseUnitInput({ version, atk: 2, def: 3, res: 3, modernAttacks: thrown, ...card }));
      const marked = card.markedAbilities || {};
      return { mode: d.castExecution.mode, digest: JSON.stringify([d.atk, d.def, d.res, d.hp,
        d.toBlk, presentKeys(d.abilities, marked), presentKeys(d.modernAttacks, {})]) };
    };
    for (const [label, card] of [['an Orc unit', { race: 'Orc' }],
      ['a permanently Fantastic Barbarian unit', { race: 'Barbarian', unitType: 'fantastic_nature' }]]) {
      const marked = t05Digest({ ...card, markedAbilities: alone.lightningBlade });
      assertEqual(marked.mode, 'cast', `T05: the Altar of Storm on ${label} runs native`);
      assertEqual(marked.digest, t05Digest(card).digest, `T05: the Altar of Storm on ${label} writes nothing`);
    }
    assert(t05Digest({ race: 'Special', markedAbilities: alone.lightningBlade }).digest
      !== t05Digest({ race: 'Special' }).digest, 'T05: a generic unit takes the Altar of Storm');
    // Producer rows: live when the marks opening the step are stated under an owner.
    const origins = evalInContext(ctx, 'ABILITY_KEY_ORIGINS');
    const rowOf = (key, producer) => `producer:${key}:${origins[key]
      .findIndex(row => row.producers.includes(producer))}`;
    const rowStatus = (marked, key) => qualification({ race: 'Barbarian', atk: 2, modernAttacks: thrown,
      innateAbilities: { mechanical: true }, markedAbilities: marked }).cells.find(cell => cell.key === key).status;
    for (const [key, producer, marked] of [
      ['discipline', 'step:training:militaryDrilling', alone.militaryDrilling],
      ['blackpowder', 'step:training:militaryWorkshop', alone.rocketry],
      ['energyCannon', 'step:training:energyCannon', { ...alone.energyBeamWeapons, heatPowerEngine: true }],
      ['energyWeaponry', 'step:d:energyWeaponry', alone.energyBeamWeapons],
      ['wallCrusher', 'step:b:bombsGrenades', alone.explosive],
    ]) {
      assertEqual(rowStatus(marked, rowOf(key, producer)), 'qualified',
        `T05: the ${producer} row is live when its marks are stated`);
      assertEqual(rowStatus(ow, rowOf(key, producer)), 'inapplicable',
        `T05: the ${producer} row is inert under the owner alone`);
    }
    // One creation, many passes.
    const supplied = baseUnitInput({ version, race: 'Barbarian', atk: 2, def: 3, res: 5,
      modernAttacks: { ranged: { strength: 4, type: 'missile' }, ...thrown },
      innateAbilities: { mechanical: true }, markedAbilities: { ...ow, militaryDrilling: true,
        rocketry: true, explosive: true, ballisticsTraining: true, heatPowerEngine: true,
        energyBeamWeapons: true, mechanicalExpert: true, lightningBlade: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const applied = id => state.executionTrace.materialize()
      .filter(event => event.id === id && event.status === 'applied');
    const creation = ['militaryDrilling', 'militaryWorkshop', 'lightningBlade:breath', 'energyCannon'];
    const perPass = ['bombsGrenades', 'upgradedExplosive:ranged', 'outlanderBallisticsTraining',
      'energyCannonThreshold', 'mechanicalExpert'];
    for (const id of creation) {
      assertEqual(applied(id).length, 1, `T05: ${id} is written once`);
      assertEqual(applied(id)[0].destination, 'BaseUnits[0]', `T05: ${id} writes the permanent record`);
    }
    for (const id of perPass) {
      assertEqual(applied(id).length, 1, `T05: the initial pass runs ${id} once`);
      assertEqual(applied(id)[0].destination, 'Units[0]', `T05: ${id} writes the calculated record`);
    }
    const base = state.persistent.units[0];
    const current = state.calculated.units[0];
    assertEqual(base.discipline, 'overland', 'T05: BaseUnits carries the Military Drilling Discipline');
    assert(base.blackpowder && base.energyCannon, 'T05: BaseUnits carries the Blackpowder and Beam writes');
    assertEqual(base.rtbLightningBreath, 3, 'T05: the Altar of Storm writes Lightning Breath = Thrown 2 + 1 on BaseUnits');
    assertEqual(base.rtbThrown, 0, 'T05: the Altar of Storm clears Thrown on BaseUnits');
    assert(!base.wallCrusher && current.wallCrusher, 'T05: only the calculated record carries Bombs & Grenades');
    assertEqual(current.toBlk - base.toBlk, 10, 'T05: only the calculated record carries Mechanical Expert +10 To Defend');
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const id of creation) assertEqual(applied(id).length, 1, `T05: recalculation does not replay ${id}`);
    for (const id of perPass) assertEqual(applied(id).length, 2, `T05: each recalculation pass runs ${id} once`);
    assertEqual(state.calculated.units[0].toBlk - base.toBlk, 10, 'T05: Mechanical Expert does not accumulate across passes');
    const published = program.publish(state, supplied);
    const flat = ctx.prepareUnitStatCalculation(supplied).runFlat();
    for (const field of ['atk', 'def', 'res', 'rtb', 'toHitMelee', 'toHitRtb', 'toBlock']) {
      assertEqual(published[field], flat[field],
        `T05: after a second pass ${field} still equals the single flat derivation`);
    }
    const channelDigest = attacks => JSON.stringify(Object.entries(attacks || {}).sort()
      .map(([key, c]) => [key, c.strength, c.type, c.toHit]));
    assertEqual(channelDigest(published.modernAttacks), channelDigest(flat.modernAttacks),
      'T05: after a second pass the attack channels equal the single flat derivation');
    // Energy Weaponry on a non-Mechanical soldier: calculated only, every pass.
    const soldier = baseUnitInput({ version, race: 'Barbarian', atk: 3, markedAbilities: alone.energyBeamWeapons });
    const soldierProgram = ctx.buildUnitCastProgram(version);
    const soldierState = ctx.createCastState(version, soldierProgram.prepare(soldier));
    soldierProgram.initialize(soldierState);
    assert(soldierState.calculated.units[0].energyWeaponry && !soldierState.persistent.units[0].energyWeaponry,
      'T05: Energy Weaponry is on the calculated record only');
    ctx.runModernRecalculation(soldierState, soldierProgram.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(soldierState.executionTrace.materialize().filter(event => event.id === 'energyWeaponry'
      && event.status === 'applied').length, 2, 'T05: each recalculation pass runs energyWeaponry once');
  }
  // T06. Temporal Engineering is a `CreateUnit.CAS` creation write nested in the Heat Power Engine
  // arm; Xenoveterinary, Xenopsychology, Radio, Psycho Converter and Fortification are selector-0
  // writes every recalculation repeats. What a preset cannot see: which cards qualify, which record
  // each write lands on, and that recalculation neither replays the one nor accumulates the others.
  {
    const version = 'com2_warlord_1.5.12.9';
    const ow = { outlanderWizard: true };
    const mech = { mechanical: true };
    const alone = { temporalEngineering: { ...ow, heatPowerEngine: true, temporalEngineering: true },
      xenoveterinary: { ...ow, xenoveterinary: true }, xenopsychology: { ...ow, xenopsychology: true },
      radio: { ...ow, radio: true }, psychoConverter: { ...ow, psychoConverter: true },
      fortification: { fortification: true } };
    const qualification = card => ctx.selectUnitCastExecution(baseUnitInput({ version, ...card }))
      .qualification();
    for (const [key, marked] of Object.entries(alone)) {
      const input = baseUnitInput({ version, race: 'Barbarian', innateAbilities: mech, markedAbilities: marked });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `T06: ${key} selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).length, 0, `T06: ${key} constructs no cast request`);
    }
    const fantastic = { race: 'Barbarian', unitType: 'fantastic_nature' };
    const xenovetArmorclad = { ...alone.xenoveterinary, armorcladReform: true };
    const q = qualification({ ...fantastic, markedAbilities: xenovetArmorclad });
    assertEqual(q.mode, 'flat', 'T06: Xenoveterinary with Armorclad on a permanently Fantastic unit stays flat');
    assert(q.cells.some(cell => String(cell.reason || '').includes(
      'xenoveterinary and armorcladReform on a permanently Fantastic unit')),
    'T06: Xenoveterinary with Armorclad on a permanently Fantastic unit names its refusal');
    // The Obsolescence arm cannot fire without either research, without the owner, or on a unit
    // that is not base-Fantastic; the other five keys have no Fantastic-dependent second entrance.
    for (const [label, card] of [
      ['Xenoveterinary alone on a Fantastic unit', { ...fantastic, markedAbilities: alone.xenoveterinary }],
      ['Xenoveterinary and Armorclad research without an owner on a Fantastic unit', { ...fantastic,
        markedAbilities: { xenoveterinary: true, armorcladReform: true } }],
      ['Xenoveterinary and Armorclad on a non-Fantastic unit', { race: 'Barbarian',
        markedAbilities: xenovetArmorclad }],
      ['Temporal Engineering without Heat Power Engine on a Fantastic Mechanical unit', { ...fantastic,
        innateAbilities: mech, markedAbilities: { ...ow, temporalEngineering: true } }],
      ['Radio, Xenopsychology, Psycho Converter and Fortification on a Fantastic unit', { ...fantastic,
        markedAbilities: { ...ow, radio: true, xenopsychology: true, psychoConverter: true, fortification: true } }],
      ['every T06 key on a generic unit', { race: 'Special', innateAbilities: mech,
        markedAbilities: { ...alone.temporalEngineering, xenoveterinary: true, xenopsychology: true,
          radio: true, psychoConverter: true, fortification: true } }],
    ]) assertEqual(qualification(card).mode, 'cast', `T06: ${label} qualifies`);
    // Producer rows: Temporal Engineering's three training rows are live when Heat Power Engine and
    // Temporal Engineering are stated under an owner, inert under Temporal Engineering alone.
    const origins = evalInContext(ctx, 'ABILITY_KEY_ORIGINS');
    const rowOf = (key, producer) => `producer:${key}:${origins[key]
      .findIndex(row => row.producers.includes(producer))}`;
    const rowStatus = (marked, key) => qualification({ race: 'Barbarian', innateAbilities: mech,
      markedAbilities: marked }).cells.find(cell => cell.key === key).status;
    for (const key of ['haste', 'flying', 'illusionImmunity']) {
      const row = rowOf(key, 'step:training:temporalDrive');
      assertEqual(rowStatus(alone.temporalEngineering, row), 'qualified',
        `T06: the training:temporalDrive ${key} row is live when its marks are stated`);
      assertEqual(rowStatus({ ...ow, temporalEngineering: true }, row), 'inapplicable',
        `T06: the training:temporalDrive ${key} row is inert without Heat Power Engine`);
    }
    // One creation, many passes. A Fantastic unit carries Xenoveterinary; a Sailing Mechanical one
    // the rest.
    const run = input => {
      const program = ctx.buildUnitCastProgram(version);
      const state = ctx.createCastState(version, program.prepare(input));
      program.initialize(state);
      const applied = id => state.executionTrace.materialize()
        .filter(event => event.id === id && event.status === 'applied');
      return { program, state, applied };
    };
    const sailor = baseUnitInput({ version, race: 'Barbarian', level: 'veteran', atk: 2, def: 3, res: 4,
      innateAbilities: { ...mech, sailing: true }, markedAbilities: { ...alone.temporalEngineering,
        armorcladReform: true, xenopsychology: true, radio: true, psychoConverter: true, fortification: true } });
    const s = run(sailor);
    assertEqual(s.applied('temporalDrive').length, 1, 'T06: temporalDrive is written once');
    assertEqual(s.applied('temporalDrive')[0].destination, 'BaseUnits[0]',
      'T06: temporalDrive writes the permanent record');
    const perPass = ['outlanderXenopsychology', 'outlanderRadio', 'psychoForce', 'fortification'];
    for (const id of perPass) {
      assertEqual(s.applied(id).length, 1, `T06: the initial pass runs ${id} once`);
      assertEqual(s.applied(id)[0].destination, 'Units[0]', `T06: ${id} writes the calculated record`);
    }
    const base = s.state.persistent.units[0];
    assert(base.EnchantmentFlags.EncHaste && base.flying && base.illusionImmunity,
      'T06: BaseUnits carries the Temporal Engineering Haste, Flying and Illusion Immunity');
    assert(!base.largeShield && s.state.calculated.units[0].largeShield,
      'T06: only the calculated record carries the Fortification Large Shield');
    const firstPass = { res: s.state.calculated.units[0].res, toHit: s.state.calculated.units[0].toHit,
      toBlk: s.state.calculated.units[0].toBlk };
    ctx.runModernRecalculation(s.state, s.program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(s.applied('temporalDrive').length, 1, 'T06: recalculation does not replay temporalDrive');
    for (const id of perPass) assertEqual(s.applied(id).length, 2, `T06: each recalculation pass runs ${id} once`);
    for (const field of ['res', 'toHit', 'toBlk']) {
      assertEqual(s.state.calculated.units[0][field], firstPass[field],
        `T06: the calculated ${field} does not accumulate across passes`);
    }
    const published = s.program.publish(s.state, sailor);
    const flat = ctx.prepareUnitStatCalculation(sailor).runFlat();
    for (const field of ['atk', 'def', 'res', 'hp', 'toHitMelee', 'toBlock']) {
      assertEqual(published[field], flat[field],
        `T06: after a second pass ${field} still equals the single flat derivation`);
    }
    for (const key of ['haste', 'flying', 'illusionImmunity', 'largeShield']) {
      assertEqual(!!published.abilities[key], !!flat.abilities[key],
        `T06: the published ${key} equals the flat derivation`);
    }
    const beast = baseUnitInput({ version, ...fantastic, hp: 6, markedAbilities: alone.xenoveterinary });
    const b = run(beast);
    assertEqual(b.applied('outlanderXenoveterinary').length, 1, 'T06: the initial pass runs outlanderXenoveterinary once');
    assertEqual(b.applied('outlanderXenoveterinary')[0].destination, 'Units[0]',
      'T06: outlanderXenoveterinary writes the calculated record');
    assertEqual(b.state.calculated.units[0].hp - b.state.persistent.units[0].hp, 1,
      'T06: Xenoveterinary adds %I(6 / 4) = 1 HP on the calculated record only');
    ctx.runModernRecalculation(b.state, b.program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(b.state.calculated.units[0].hp - b.state.persistent.units[0].hp, 1,
      'T06: Xenoveterinary does not accumulate across passes');
  }
  // G07.a. Angelic Guardians, Beat of Swiftness and Rally are side globals whose script blocks are
  // selector-0 writes every recalculation repeats. What a preset cannot see: which cards qualify,
  // that none constructs a request, which record each write lands on, that a second pass does not
  // accumulate them, and that Angelic Guardians is a positioned chain step rather than a post-chain
  // rewrite.
  {
    const version = 'com2_warlord_1.5.12.9';
    const keys = ['angelicGuardians', 'beatOfSwiftness', 'rally'];
    const qualification = card => ctx.selectUnitCastExecution(baseUnitInput({ version, ...card }))
      .qualification();
    for (const key of keys) {
      const input = baseUnitInput({ version, race: 'Barbarian', markedAbilities: { [key]: true } });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `G07.a: ${key} selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).length, 0, `G07.a: ${key} constructs no cast request`);
    }
    for (const [label, card] of [
      ['all three on a Fantastic Chaos unit with Exorcise', { race: 'Chaos', unitType: 'fantastic_chaos',
        innateAbilities: { exorcise: -1 }, markedAbilities: { angelicGuardians: true, beatOfSwiftness: true, rally: true } }],
      ['Angelic Guardians with Sanctify', { race: 'Barbarian', markedAbilities: { angelicGuardians: true, sanctify: true } }],
      ['Angelic Guardians with Spirit Link on a Fantastic unit', { race: 'Chaos', unitType: 'fantastic_chaos',
        markedAbilities: { angelicGuardians: true, spiritLink: true } }],
      ['Angelic Guardians on a generic unit', { race: 'Special', markedAbilities: { angelicGuardians: true } }],
    ]) assertEqual(qualification(card).mode, 'cast', `G07.a: ${label} qualifies`);
    // The Exorcise producer row: live when the global is marked, inert when it is not.
    const origins = evalInContext(ctx, 'ABILITY_KEY_ORIGINS');
    const row = `producer:exorcise:${origins.exorcise
      .findIndex(r => r.producers.includes('step:d:angelicGuardians'))}`;
    const rowStatus = marked => qualification({ race: 'Barbarian', markedAbilities: marked })
      .cells.find(cell => cell.key === row).status;
    assertEqual(rowStatus({ angelicGuardians: true }), 'qualified',
      'G07.a: the d:angelicGuardians Exorcise row is live when the global is marked');
    assertEqual(rowStatus({ rally: true }), 'inapplicable',
      'G07.a: the d:angelicGuardians Exorcise row is inert when it is not');
    // Script order: the Angelic Guardians block stands between combat Flame Blade and the Night
    // Goblin block.
    const chain = ctx.statChain(version).map(entry => entry.key);
    assert(chain.indexOf('d:flameBlade') + 1 === chain.indexOf('d:angelicGuardians')
      && chain.indexOf('d:angelicGuardians') + 1 === chain.indexOf('d:nightGoblinsNightVision'),
    'G07.a: d:angelicGuardians follows combat Flame Blade and precedes the Night Goblin block');
    // Every pass, calculated record only, no accumulation. An existing Exorcise -1 on a Life unit
    // is lowered by 3 on the Global attack flag record each pass, from -1.
    const supplied = baseUnitInput({ version, race: 'Life', unitType: 'fantastic_life', def: 14, res: 4,
      innateAbilities: { exorcise: -1 },
      markedAbilities: { angelicGuardians: true, beatOfSwiftness: true, rally: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const applied = id => state.executionTrace.materialize()
      .filter(event => event.id === id && event.status === 'applied');
    for (const id of keys) {
      assertEqual(applied(id).length, 1, `G07.a: the initial pass runs ${id} once`);
      assertEqual(applied(id)[0].destination, 'Units[0]', `G07.a: ${id} writes the calculated record`);
    }
    const base = state.persistent.units[0];
    const firstPass = () => {
      const u = state.calculated.units[0];
      return { exorcise: u.attackflags.exorcisevalue, flag: u.attackflags.exorcise, scalar: u.exorcise,
        def: u.def, res: u.res };
    };
    const first = firstPass();
    assertEqual(first.flag, true, 'G07.a: the Global attack flag record carries Exorcise');
    assertEqual(first.exorcise, -4, 'G07.a: Angelic Guardians lowers Exorcise -1 by 2 + 1 on a Life unit');
    assertEqual(first.scalar, first.exorcise, 'G07.a: the scalar and the native Global record agree');
    assertEqual(base.attackflags.exorcisevalue, -1, 'G07.a: BaseUnits keeps the unmodified Exorcise');
    assertEqual(base.res + 2, first.res, 'G07.a: Rally adds +2 Resistance on the calculated record only');
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const id of keys) assertEqual(applied(id).length, 2, `G07.a: each recalculation pass runs ${id} once`);
    for (const [field, value] of Object.entries(first)) {
      assertEqual(firstPass()[field], value, `G07.a: the calculated ${field} does not accumulate across passes`);
    }
    const published = program.publish(state, supplied);
    const flat = ctx.prepareUnitStatCalculation(supplied).runFlat();
    for (const field of ['def', 'res', 'toBlock']) {
      assertEqual(published[field], flat[field], `G07.a: after a second pass ${field} still equals the flat derivation`);
    }
    assertEqual(published.abilities.exorcise, flat.abilities.exorcise,
      'G07.a: after a second pass the published Exorcise equals the flat derivation');
    // The hover chain is the ordered step trace on both paths.
    const derived = ctx.deriveUnitStats(supplied);
    assertEqual(derived.castExecution.mode, 'cast', 'G07.a: the traced card runs native');
    for (const run of [derived, flat]) {
      assert(run.statTrace.some(entry => entry.id === 'angelicGuardians'),
        'G07.a: the Angelic Guardians write is an entry of the step trace');
    }
  }
  // G07.b. Great Unbinding and Temporal Twist are opponent globals whose script blocks are
  // selector-0 writes every recalculation repeats. What a preset cannot see: which cards qualify,
  // that neither constructs a request, where the Great Unbinding write sits and which record it
  // lands on, that a second pass does not accumulate it, and that Temporal Twist's strip reaches
  // the record native execution publishes.
  {
    const version = 'com2_warlord_1.5.12.9';
    const keys = ['greatUnbinding', 'temporalTwist'];
    const qualification = card => ctx.selectUnitCastExecution(baseUnitInput({ version, ...card }))
      .qualification();
    for (const key of keys) {
      const input = baseUnitInput({ version, race: 'Barbarian', markedAbilities: { [key]: true } });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `G07.b: ${key} selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).length, 0, `G07.b: ${key} constructs no cast request`);
    }
    for (const [label, card] of [
      ['both on a Fantastic Chaos unit with First Strike', { race: 'Chaos', unitType: 'fantastic_chaos',
        innateAbilities: { firstStrike: true }, markedAbilities: { greatUnbinding: true, temporalTwist: true } }],
      ['Great Unbinding with Spirit Link', { race: 'Barbarian', markedAbilities: { greatUnbinding: true, spiritLink: true } }],
      ['Great Unbinding with Revenant', { race: 'Barbarian', markedAbilities: { greatUnbinding: true, revenant: true } }],
      ['Temporal Twist with Tactician', { race: 'Barbarian', innateAbilities: { nonCorporeal: true },
        markedAbilities: { temporalTwist: true, tactician: true } }],
    ]) assertEqual(qualification(card).mode, 'cast', `G07.b: ${label} qualifies`);
    // Script order: the Great Unbinding block follows Eternal Night's and precedes Prayer's.
    const chain = ctx.statChain(version).map(entry => entry.key);
    assert(chain.indexOf('b:eternalNight:poorVision') + 1 === chain.indexOf('b:greatUnbinding')
      && chain.indexOf('b:greatUnbinding') + 1 === chain.indexOf('b:prayer'),
    'G07.b: b:greatUnbinding follows the Eternal Night block and precedes Prayer');
    // Every pass, calculated record only, no accumulation.
    const supplied = baseUnitInput({ version, race: 'Chaos', unitType: 'fantastic_chaos', res: 6,
      markedAbilities: { greatUnbinding: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const applied = () => state.executionTrace.materialize()
      .filter(event => event.id === 'greatUnbinding' && event.status === 'applied');
    assertEqual(applied().length, 1, 'G07.b: the initial pass runs greatUnbinding once');
    assertEqual(applied()[0].destination, 'Units[0]', 'G07.b: greatUnbinding writes the calculated record');
    const pass = () => {
      const u = state.calculated.units[0];
      return { res: u.res, toHit: u.toHit, toBlk: u.toBlk };
    };
    const first = pass();
    assertEqual(state.persistent.units[0].res - 2, first.res,
      'G07.b: Great Unbinding lowers Resistance by 2 on the calculated record only');
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(applied().length, 2, 'G07.b: each recalculation pass runs greatUnbinding once');
    for (const [field, value] of Object.entries(first)) {
      assertEqual(pass()[field], value, `G07.b: the calculated ${field} does not accumulate across passes`);
    }
    const published = program.publish(state, supplied);
    const flat = ctx.prepareUnitStatCalculation(supplied).runFlat();
    for (const field of ['res', 'toBlock']) {
      assertEqual(published[field], flat[field], `G07.b: after a second pass ${field} still equals the flat derivation`);
    }
    // The Spirit Link exemption reads the calculated EncSpiritLink native execution stores, not
    // the card's mark, which native execution clears: the exempt unit keeps its Resistance.
    const linked = baseUnitInput({ version, race: 'Barbarian', res: 6,
      markedAbilities: { greatUnbinding: true, spiritLink: true } });
    const linkedRun = ctx.deriveUnitStats(linked);
    assertEqual(linkedRun.castExecution.mode, 'cast', 'G07.b: the Spirit-Linked card runs native');
    assert(!linkedRun.statTrace.some(entry => entry.id === 'greatUnbinding'),
      'G07.b: a Spirit-Linked unit takes no Great Unbinding write');
    assertEqual(linkedRun.res, ctx.prepareUnitStatCalculation(linked).runFlat().res,
      'G07.b: the Spirit-Linked native Resistance equals the flat derivation');
    // Temporal Twist: the strip is the chain step `d:temporalTwist` (F350), so the record native
    // execution publishes has already lost both strike flags, as the flat record has.
    const twisted = baseUnitInput({ version, race: 'Barbarian',
      innateAbilities: { firstStrike: true, negateFirstStrike: true }, markedAbilities: { temporalTwist: true } });
    const twistedRun = ctx.deriveUnitStats(twisted);
    assertEqual(twistedRun.castExecution.mode, 'cast', 'G07.b: the Temporal Twist card runs native');
    const twistedFlat = ctx.prepareUnitStatCalculation(twisted).runFlat();
    for (const flag of ['firstStrike', 'negateFirstStrike']) {
      assertEqual(!!twistedRun.abilities[flag], false, `G07.b: native execution publishes the stripped ${flag}`);
      assertEqual(!!twistedFlat.abilities[flag], false, `G07.b: the flat derivation publishes the stripped ${flag}`);
    }
  }
  // G07.c. Plague is a marked own-side global and Hurricane and Pox host are globals-frame inputs;
  // each opens a selector-0 block every recalculation repeats. What a preset cannot see: which
  // cards qualify, which are refused and why, that none constructs a request, where the three
  // writes sit, which record they land on, and that a second pass does not accumulate them.
  {
    const version = 'com2_warlord_1.5.12.9';
    const qualification = card => ctx.selectUnitCastExecution(baseUnitInput({ version, ...card }))
      .qualification();
    for (const [key, card] of [
      ['plague', { markedAbilities: { plague: true } }],
      ['hurricane', { hurricane: true }],
      ['poxHost', { poxHost: true }],
    ]) {
      const input = baseUnitInput({ version, race: 'Barbarian', ...card });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `G07.c: ${key} selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).length, 0, `G07.c: ${key} constructs no cast request`);
    }
    // The matrix-only globals on the other builds stay U02/.5a's.
    for (const other of ['mom_1.31', 'com2_1.05.11']) {
      for (const key of ['hurricane', 'poxHost']) {
        const q = ctx.selectUnitCastExecution(baseUnitInput({ version: other, race: 'Barbarian',
          [key]: true, markedAbilities: { holyWeapon: true } })).qualification();
        assert(q.mode !== 'cast' && q.cells.some(cell => String(cell.reason || '').includes(`input:${key}`)),
          `G07.c: ${other} still rejects a stated ${key}`);
      }
    }
    for (const [label, card] of [
      ['all three on a Goblin with a breath attack', { race: 'Goblin', atk: 3,
        modernAttacks: { fireBreath: { strength: 2, type: 'fire' } },
        hurricane: true, poxHost: true, markedAbilities: { plague: true } }],
      ['Pox host on a Goblin Poxbearers card', { identity: { templateId: 358, baseRace: 'Goblin' },
        poxHost: true }],
      ['Pox host on a Fantastic generic unit', { race: 'Special', unitType: 'fantastic_sorcery',
        poxHost: true }],
      ['Hurricane on a roster Sorcery creature without Custom2', {
        identity: { templateId: 195, baseRace: 'Sorcery', baseFantastic: true }, hurricane: true }],
      ['Plague with Great Unbinding and Rally', { race: 'Barbarian',
        markedAbilities: { plague: true, greatUnbinding: true, rally: true } }],
    ]) assertEqual(qualification(card).mode, 'cast', `G07.c: ${label} qualifies`);
    const refused = (label, card, reason) => {
      const q = qualification(card);
      assertEqual(q.mode, 'flat', `G07.c: ${label} stays flat`);
      assert(q.cells.some(cell => String(cell.reason || '').includes(reason)),
        `G07.c: ${label} names its refusal (${reason})`);
    };
    // F351. Lord of Storm (`UNITS.INI` Custom2) is a template record field, so a card stating it
    // qualifies, and the Hurricane block's skip is `d:hurricane`'s own read of it on either path.
    // The ids that carry it are the roster generator's output, compared against `UNITS.INI` here.
    {
      const ini = require('fs').readFileSync(require('path').join(__dirname, '..', '..',
        'Unit rosters', 'Warlord mod unit data', 'UNITS.INI'), 'utf8');
      const custom2 = ini.split(/^\[/m).slice(1)
        .filter(section => /^Custom2\s*=\s*[1-9]/m.test(section))
        .map(section => parseInt(section, 10));
      const emitted = evalInContext(ctx, "Object.values(WARLORD_UNITS_DATA).filter(u => (u.abilities || [])"
        + ".includes('Lord of Storm')).map(u => u.id)");
      assertEqual(emitted.join(','), custom2.join(','),
        'F351: the Warlord roster emits Lord of Storm on exactly the UNITS.INI Custom2 sections');
      assert(custom2.length > 0, 'F351: UNITS.INI states Custom2 on some section');
      const hurricaneRan = run => run.statTrace.some(entry => entry.id === 'hurricane');
      for (const [label, card] of [
        ['a Custom2 roster template', { identity: { templateId: 193, baseRace: 'Sorcery', baseFantastic: true },
          innateAbilities: { lordOfStorm: true } }],
        ['a custom card', { race: 'Barbarian', innateAbilities: { lordOfStorm: true } }],
      ]) {
        const input = baseUnitInput({ version, ...card, hurricane: true,
          modernAttacks: { ranged: { strength: 4, type: 'missile' } }, hitRanged: 70 });
        const run = ctx.deriveUnitStats(input);
        assertEqual(run.castExecution.mode, 'cast', `F351: Hurricane on ${label} with Lord of Storm runs native`);
        assert(!hurricaneRan(run), `F351: Hurricane skips ${label} with Lord of Storm`);
        assertEqual(Math.round(run.modernAttacks.ranged.toHit * 100), 100,
          `F351: ${label} with Lord of Storm keeps its Ranged To Hit`);
        const flat = ctx.prepareUnitStatCalculation(input).runFlat();
        assertEqual(flat.modernAttacks.ranged.toHit, run.modernAttacks.ranged.toHit,
          `F351: the flat derivation agrees on ${label}`);
        const without = ctx.deriveUnitStats({ ...input, innateAbilities: {} });
        assert(hurricaneRan(without), `F351: Hurricane applies to ${label} without Lord of Storm`);
      }
      assertEqual(qualification({ race: 'Barbarian', innateAbilities: { lordOfStorm: true } }).mode, 'cast',
        'F351: a stated Lord of Storm selects native execution on its own');
    }
    refused('Pox host on a non-Fantastic generic unit', { race: 'Special', poxHost: true },
      'permanent race is the training city race');
    refused('a Goblin Poxbearers card without Pox host', { identity: { templateId: 358,
      baseRace: 'Goblin' }, markedAbilities: { plague: true } }, 'raise the Goblin Pox global');
    // Script order: Plague and Goblin Pox follow True Light in `UnitCalcPre.CAS`; Hurricane follows
    // Rust in `UnitCalc.CAS`.
    const chain = ctx.statChain(version).map(entry => entry.key);
    assert(chain.indexOf('b:trueLight') + 1 === chain.indexOf('b:plague')
      && chain.indexOf('b:plague') + 1 === chain.indexOf('b:goblinPox'),
    'G07.c: b:plague and b:goblinPox follow the True Light block in script order');
    assert(chain.indexOf('d:rust') + 1 === chain.indexOf('d:hurricane'),
      'G07.c: d:hurricane follows Rust');
    // Every pass, calculated record only, no accumulation.
    const supplied = baseUnitInput({ version, race: 'Barbarian', atk: 8, def: 8, res: 9,
      modernAttacks: { ranged: { strength: 8, type: 'missile' } }, hitRanged: 70,
      hurricane: true, poxHost: true, markedAbilities: { plague: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const ids = ['plague', 'goblinPox', 'hurricane'];
    const applied = id => state.executionTrace.materialize()
      .filter(event => event.id === id && event.status === 'applied');
    for (const id of ids) {
      assertEqual(applied(id).length, 1, `G07.c: the initial pass runs ${id} once`);
      assertEqual(applied(id)[0].destination, 'Units[0]', `G07.c: ${id} writes the calculated record`);
    }
    const pass = () => {
      const u = state.calculated.units[0];
      return { atk: u.atk, def: u.def, res: u.res, toHit: u.toHit };
    };
    const first = pass();
    const permanent = state.persistent.units[0];
    assertEqual(permanent.res - 7, first.res,
      'G07.c: Plague -6 and non-Goblin Pox -1 lower Resistance on the calculated record only');
    assertEqual(permanent.def - 6, first.def, 'G07.c: Plague -3 and Pox -3 lower Defense on the calculated record only');
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const id of ids) assertEqual(applied(id).length, 2, `G07.c: each recalculation pass runs ${id} once`);
    for (const [field, value] of Object.entries(first)) {
      assertEqual(pass()[field], value, `G07.c: the calculated ${field} does not accumulate across passes`);
    }
    const published = program.publish(state, supplied);
    const flat = ctx.prepareUnitStatCalculation(supplied).runFlat();
    for (const field of ['atk', 'def', 'res', 'toBlock', 'toHitMelee']) {
      assertEqual(published[field], flat[field], `G07.c: after a second pass ${field} still equals the flat derivation`);
    }
    const derived = ctx.deriveUnitStats(supplied);
    assertEqual(derived.castExecution.mode, 'cast', 'G07.c: the traced card runs native');
    assertEqual(derived.modernAttacks.ranged.toHit, ctx.deriveUnitStats({ ...supplied, poxHost: false })
      .modernAttacks.ranged.toHit, 'G07.c: Goblin Pox leaves the Ranged To Hit alone');
    assertEqual(Math.round(derived.modernAttacks.ranged.toHit * 100), 70,
      'G07.c: Hurricane -20 and Plague -10 take the native Ranged To Hit from 100 to 70');
    for (const id of ids) {
      assert(derived.statTrace.some(entry => entry.id === id), `G07.c: the ${id} write is an entry of the step trace`);
    }
  }
  // C14.a. Shadow Strike, Blaze of Glory and Berserk are group-1 combat casts whose only writes
  // are the generic store's combat flag; each effect is one script block reading that flag back
  // through selector 0 every pass. What a preset cannot see: which cards qualify, that each is a
  // combat request, which record the store lands on, that a reader skips before its store and
  // applies after, that a second request is refused from its own carrier, that a later pass
  // recomputes rather than accumulates, and that the mark is not what the reader reads.
  {
    const version = 'com2_warlord_1.5.12.9';
    const keys = [['shadowStrike', 'EncShadowStrike', 'shadowStrike:thrown'],
      ['blazeOfGlory', 'EncBlazeOfGlory', 'blazeOfGlory'],
      ['berserkWarlord', 'EncBerserk', 'berserkWarlord']];
    for (const [key] of keys) {
      const input = baseUnitInput({ version, race: 'Barbarian', markedAbilities: { [key]: true } });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `C14.a: ${key} selects and qualifies native execution`);
      const requests = ctx.unitCastRequests(input);
      assertEqual(requests.map(request => `${request.key}:${request.context}`).join(','),
        `${key}:combat`, `C14.a: ${key} is one combat request`);
    }
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version, race: 'Chaos',
      unitType: 'fantastic_chaos', markedAbilities: { shadowStrike: true, blazeOfGlory: true,
        berserkWarlord: true } })).qualification().mode, 'cast',
    'C14.a: all three on a Fantastic unit qualify (group 1 has no Fantastic refusal)');
    const hero = ctx.selectUnitCastExecution(baseUnitInput({ version, race: 'Barbarian',
      unitType: 'hero', markedAbilities: { blazeOfGlory: true } })).qualification();
    assertEqual(hero.mode, 'flat', 'C14.a: a hero Blaze of Glory stays outside the domain');
    // Script order of the three readers: Berserk in `UnitCalcPre.CAS`, then Shadow Strike before
    // Blaze of Glory in `UnitCalc.CAS`; and the three carriers stand ahead of region `a`.
    const chain = ctx.statChain(version).map(entry => entry.key);
    assert(chain.indexOf('b:berserkWarlord') < chain.indexOf('d:shadowStrike:thrown')
      && chain.indexOf('d:shadowStrike:thrown') < chain.indexOf('d:blazeOfGlory'),
    'C14.a: b:berserkWarlord, d:shadowStrike:thrown and d:blazeOfGlory stand in script order');
    for (const [key] of keys) {
      assert(chain.indexOf(`buffs:${key}:cast`) >= 0
        && chain.indexOf(`buffs:${key}:cast`) < chain.indexOf('a:modernEnchantmentMerge'),
      `C14.a: buffs:${key}:cast precedes the region-a merge`);
    }
    const supplied = baseUnitInput({ version, race: 'Barbarian', atk: 3, def: 6, hitChance: 55,
      modernAttacks: { ranged: { strength: 5, type: 'missile' } },
      markedAbilities: { shadowStrike: true, blazeOfGlory: true, berserkWarlord: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const requests = ctx.unitCastRequests(supplied);
    ctx.executeCastRequests(state, program, [...requests,
      ...requests.map(request => ({ ...request, id: `${request.id}:second` }))]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assertEqual(admissions.map(event => event.admitted).join(','), 'true,true,true,false,false,false',
      'C14.a: each first request is admitted and each repeat refused from its own combat carrier');
    const trace = () => state.executionTrace.materialize();
    for (const [key, flag, reader] of keys) {
      const writes = trace().filter(event => event.id === `${key}:cast` && event.status === 'applied');
      assertEqual(writes.length, 1, `C14.a: the ${key} store is written once, by the admitted request`);
      assertEqual(writes[0].destination, 'BaseUnits[0]', `C14.a: the ${key} store lands on BaseUnits`);
      assertEqual(state.persistent.units[0].CombatEnchantmentFlags[flag], true,
        `C14.a: ${flag} stands on the permanent combat layer`);
      const events = trace().filter(event => event.id === reader).map(event => event.status);
      assertEqual(events[0], 'skipped', `C14.a: ${reader} skips on the pass before its store`);
      assertEqual(events[events.length - 1], 'applied', `C14.a: ${reader} applies once its flag stands`);
    }
    const pass = () => {
      const u = state.calculated.units[0];
      return { atk: u.atk, def: u.def, toHit: u.toHit, thrown: u.thrown, ranged: u.ranged };
    };
    const first = pass();
    const readerCount = id => trace().filter(event => event.id === id && event.status === 'applied').length;
    const before = Object.fromEntries(keys.map(([, , reader]) => [reader, readerCount(reader)]));
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const [key, , reader] of keys) {
      assertEqual(readerCount(reader), before[reader] + 1, `C14.a: a further pass runs ${reader} once more`);
      assertEqual(trace().filter(event => event.id === `${key}:cast` && event.status === 'applied').length, 1,
        `C14.a: a further pass does not replay the ${key} store`);
    }
    for (const [field, value] of Object.entries(first)) {
      assertEqual(pass()[field], value, `C14.a: the calculated ${field} does not accumulate across passes`);
    }
    const published = program.publish(state, supplied);
    const flat = ctx.prepareUnitStatCalculation(supplied).runFlat();
    for (const field of ['atk', 'def', 'toBlock', 'toHitMelee']) {
      assertEqual(published[field], flat[field], `C14.a: after a second pass ${field} still equals the flat derivation`);
    }
    assertEqual(published.modernAttacks.thrown.strength, flat.modernAttacks.thrown.strength,
      'C14.a: after a second pass the Thrown strength still equals the flat derivation');
    for (const [key] of keys) {
      assertEqual(published.abilities[key], true, `C14.a: ${key} is published from the record`);
    }
    for (const flag of ['armorPiercing', 'wallCrusher', 'firstStrike']) {
      assertEqual(!!published.abilities[flag], !!flat.abilities[flag],
        `C14.a: the published ${flag} equals the flat derivation`);
    }
    // The native run clears the mark: what the readers see is the store, not the card.
    const derived = ctx.deriveUnitStats(supplied);
    assertEqual(derived.castExecution.mode, 'cast', 'C14.a: the traced card runs native');
    for (const [, , reader] of keys) {
      assert(derived.statTrace.some(entry => entry.id === reader), `C14.a: the ${reader} write is an entry of the step trace`);
    }
  }
  // C14.b. Zeal, Venom and Colossal Strength are C14.a's shape: group-1 combat casts whose only
  // write is the generic store's combat flag, each read back through selector 0 by one
  // `UnitCalc.CAS` block every pass. Dishearten Prophesy is a city curse the mark states, with no
  // request. What a preset cannot see: which cards qualify, which marks are requests, the ranks of
  // the four blocks, that a reader skips before its store and applies after, that a repeat is
  // refused from its own carrier, that a later pass recomputes the poison, attack and strike
  // flags rather than accumulating them, and that the flat derivation agrees.
  {
    const version = 'com2_warlord_1.5.12.9';
    const keys = [['zeal', 'EncZeal', 'zeal'], ['venom', 'EncVenom', 'venom'],
      ['colossalStrength', 'EncColossalStrength', 'colossalStrength']];
    for (const [key] of keys) {
      const input = baseUnitInput({ version, race: 'Barbarian', markedAbilities: { [key]: true } });
      assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
        `C14.b: ${key} selects and qualifies native execution`);
      assertEqual(ctx.unitCastRequests(input).map(request => `${request.key}:${request.context}`).join(','),
        `${key}:combat`, `C14.b: ${key} is one combat request`);
    }
    const dishearten = baseUnitInput({ version, race: 'Barbarian', res: 7,
      markedAbilities: { disheartenProphecy: true } });
    assertEqual(ctx.selectUnitCastExecution(dishearten).qualification().mode, 'cast',
      'C14.b: Dishearten Prophesy selects and qualifies native execution');
    assertEqual(ctx.unitCastRequests(dishearten).length, 0,
      'C14.b: Dishearten Prophesy is a city curse, not a unit cast request');
    const disheartened = ctx.deriveUnitStats(dishearten);
    assertEqual(disheartened.res, ctx.prepareUnitStatCalculation(dishearten).runFlat().res,
      'C14.b: native Dishearten Prophesy Resistance equals the flat derivation');
    assert(disheartened.statTrace.some(entry => entry.id === 'disheartenProphecy'),
      'C14.b: the b:disheartenProphecy write is an entry of the native step trace');
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version, race: 'Chaos',
      unitType: 'fantastic_chaos', markedAbilities: { zeal: true, venom: true,
        colossalStrength: true, disheartenProphecy: true } })).qualification().mode, 'cast',
    'C14.b: all four on a Fantastic unit qualify (group 1 has no Fantastic refusal)');
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version, race: 'Barbarian',
      unitType: 'hero', markedAbilities: { zeal: true } })).qualification().mode, 'flat',
    'C14.b: a hero Zeal stays outside the domain');
    // Script ranks: Dishearten Prophesy after Lucky Star in `UnitCalcPre.CAS`; in `UnitCalc.CAS`
    // Venom first, Zeal between Weakness and True Sight, Colossal Strength after Fortification,
    // and Blaze of Glory's First Strike clear after Zeal; the carriers ahead of region `a`.
    const chain = ctx.statChain(version).map(entry => entry.key);
    const at = key => chain.indexOf(key);
    assert(at('b:luckyStar') < at('b:disheartenProphecy') && at('b:disheartenProphecy') < at('d:venom'),
      'C14.b: b:disheartenProphecy follows b:luckyStar and precedes region d');
    assert(at('d:venom') < at('d:weakness') && at('d:weakness') < at('d:zeal')
      && at('d:zeal') < at('d:trueSight'),
    'C14.b: d:venom, d:weakness, d:zeal and d:trueSight stand in script order');
    assert(at('d:fortification') < at('d:colossalStrength') && at('d:zeal') < at('d:blazeOfGlory'),
      'C14.b: d:colossalStrength follows d:fortification and d:zeal precedes d:blazeOfGlory');
    for (const [key] of keys) {
      assert(at(`buffs:${key}:cast`) >= 0 && at(`buffs:${key}:cast`) < at('a:modernEnchantmentMerge'),
        `C14.b: buffs:${key}:cast precedes the region-a merge`);
    }
    const supplied = baseUnitInput({ version, race: 'Barbarian', atk: 6, hitChance: 55,
      modernAttacks: { ranged: { strength: 5, type: 'missile' } },
      innateAbilities: { poison: 2 },
      markedAbilities: { zeal: true, venom: true, colossalStrength: true } });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    program.initialize(state);
    const requests = ctx.unitCastRequests(supplied);
    ctx.executeCastRequests(state, program, [...requests,
      ...requests.map(request => ({ ...request, id: `${request.id}:second` }))]);
    assertEqual(state.events.filter(event => event.kind === 'admission')
      .map(event => event.admitted).join(','), 'true,true,true,false,false,false',
    'C14.b: each first request is admitted and each repeat refused from its own combat carrier');
    const trace = () => state.executionTrace.materialize();
    for (const [key, flag, reader] of keys) {
      const writes = trace().filter(event => event.id === `${key}:cast` && event.status === 'applied');
      assertEqual(writes.length, 1, `C14.b: the ${key} store is written once, by the admitted request`);
      assertEqual(writes[0].destination, 'BaseUnits[0]', `C14.b: the ${key} store lands on BaseUnits`);
      assertEqual(state.persistent.units[0].CombatEnchantmentFlags[flag], true,
        `C14.b: ${flag} stands on the permanent combat layer`);
      const events = trace().filter(event => event.id === reader).map(event => event.status);
      assertEqual(events[0], 'skipped', `C14.b: ${reader} skips on the pass before its store`);
      assertEqual(events[events.length - 1], 'applied', `C14.b: ${reader} applies once its flag stands`);
    }
    const pass = () => {
      const u = state.calculated.units[0];
      return { atk: u.atk, ranged: u.ranged, poison: u.attackflags.poison,
        poisonvalue: u.attackflags.poisonvalue, poisonimmunity: u.poisonimmunity,
        firststrike: u.firststrike, negatefirststrike: u.negatefirststrike };
    };
    const first = pass();
    assertEqual(`${first.poisonvalue}/${first.firststrike}/${first.negatefirststrike}/${first.poisonimmunity}`,
      '3/true/true/true', 'C14.b: the native record carries Poison 3, both strike flags and Poison Immunity');
    const readerCount = id => trace().filter(event => event.id === id && event.status === 'applied').length;
    const before = Object.fromEntries(keys.map(([, , reader]) => [reader, readerCount(reader)]));
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    for (const [key, , reader] of keys) {
      assertEqual(readerCount(reader), before[reader] + 1, `C14.b: a further pass runs ${reader} once more`);
      assertEqual(trace().filter(event => event.id === `${key}:cast` && event.status === 'applied').length, 1,
        `C14.b: a further pass does not replay the ${key} store`);
    }
    for (const [field, value] of Object.entries(first)) {
      assertEqual(pass()[field], value, `C14.b: the calculated ${field} does not accumulate across passes`);
    }
    const published = program.publish(state, supplied);
    const flat = ctx.prepareUnitStatCalculation(supplied).runFlat();
    assertEqual(published.atk, flat.atk, 'C14.b: after a second pass atk still equals the flat derivation');
    assertEqual(published.modernAttacks.ranged.strength, flat.modernAttacks.ranged.strength,
      'C14.b: after a second pass the Ranged strength still equals the flat derivation');
    for (const [key] of keys) {
      assertEqual(published.abilities[key], true, `C14.b: ${key} is published from the record`);
    }
    for (const flag of ['poison', 'poisonImmunity', 'firstStrike', 'negateFirstStrike']) {
      assertEqual(published.abilities[flag], flat.abilities[flag],
        `C14.b: the published ${flag} equals the flat derivation`);
    }
    const derived = ctx.deriveUnitStats(supplied);
    assertEqual(derived.castExecution.mode, 'cast', 'C14.b: the traced card runs native');
    for (const [, , reader] of keys) {
      assert(derived.statTrace.some(entry => entry.id === reader), `C14.b: the ${reader} write is an entry of the step trace`);
    }
  }
  // F350. Temporal Twist, Tactician's strike flags and the rest of Hierophany's strip are chain
  // steps at their `UnitCalc.CAS` ranks, and the two grants they now follow - Fiery Fury's First
  // Strike and Combat Discipline's Negate First Strike - are record writes at theirs. What a preset
  // cannot see: the ranks, that no post-chain function is left, that the writes are hover-chain
  // entries of the step trace on both paths, and that native publication equals the flat one.
  {
    const version = 'com2_warlord_1.5.12.9';
    const chain = ctx.statChain(version).map(entry => entry.key);
    const at = key => chain.indexOf(key);
    const order = ['b:fieryFury:firstStrike', 'b:fieryFury:race', 'c:discipline', 'c:discipline:negateFirstStrike', 'd:zeal',
      'd:hurricane', 'd:temporalTwist', 'd:favoredTerrain', 'd:tactician:strikeFlags',
      'd:blazeOfGlory', 'd:hierophany', 'd:hierophany:immunities', 'd:hierophany:abilityStrip',
      'e:modernClampCommon'];
    for (let i = 1; i < order.length; i++) {
      assert(at(order[i - 1]) >= 0 && at(order[i - 1]) < at(order[i]),
        `F350: ${order[i - 1]} precedes ${order[i]} in the Warlord chain`);
    }
    assert(at('d:hurricane') + 1 === at('d:temporalTwist')
      && at('d:favoredTerrain') + 1 === at('d:tactician:strikeFlags')
      && at('d:hierophany:immunities') + 1 === at('d:hierophany:abilityStrip'),
    'F350: each moved step stands immediately after the block its script line follows');
    const base = ctx.statChain('com2_1.05.11').map(entry => entry.key);
    assert(base.indexOf('c:discipline') + 1 === base.indexOf('c:discipline:negateFirstStrike')
      && base.indexOf('d:temporalTwist') < 0 && base.indexOf('d:hierophany:abilityStrip') < 0,
    'F350: base CoM2 takes the Discipline write and none of the Warlord script steps');
    for (const name of ['applyTemporalTwistEffects', 'applyTacticianWarlordEffects',
      'applyFieryFuryEffects', 'applyHierophanyAbilityStrip']) {
      assertEqual(typeof ctx[name], 'undefined', `F350: the post-chain ${name} is gone`);
    }
    const entry = (run, id) => run.statTrace.find(event => event.id === id);
    // Planewalking + Tactician + Hierophany: Tactician's First Strike, then Hierophany's clear of
    // Teleporting and not of First Strike. Native and flat agree.
    const card = baseUnitInput({ version, race: 'Barbarian',
      markedAbilities: { teleporting: true, tactician: true, hierophany: true } });
    const run = ctx.deriveUnitStats(card);
    const flat = ctx.prepareUnitStatCalculation(card).runFlat();
    assertEqual(run.castExecution.mode, 'cast', 'F350: the Planewalking/Tactician/Hierophany card runs native');
    for (const result of [run, flat]) {
      const label = result === run ? 'native' : 'flat';
      const grant = entry(result, 'tactician:strikeFlags');
      const strip = entry(result, 'hierophany:abilityStrip');
      assert(grant && grant.phase === 'd' && grant.changes.firstStrike,
        `F350 ${label}: d:tactician:strikeFlags is a trace entry writing First Strike`);
      assert(strip && strip.changes.teleporting && !strip.changes.firstStrike
        && grant.traceOrder < strip.traceOrder,
      `F350 ${label}: d:hierophany:abilityStrip follows it and clears Teleporting, not First Strike`);
      assertEqual(`${!!result.abilities.firstStrike}/${!!result.abilities.teleporting}`, 'true/false',
        `F350 ${label}: First Strike is published and Teleporting is not`);
    }
    // Temporal Twist clears Planewalking's Teleporting before Tactician reads it.
    const twisted = baseUnitInput({ version, race: 'Barbarian',
      markedAbilities: { teleporting: true, tactician: true, temporalTwist: true } });
    const twistedRun = ctx.deriveUnitStats(twisted);
    assert(entry(twistedRun, 'temporalTwist') && !entry(twistedRun, 'tactician:strikeFlags')
      && !twistedRun.abilities.firstStrike,
    'F350: after d:temporalTwist Tactician finds no Teleporting and grants no First Strike');
    // Fiery Fury's First Strike is the THEN arm's own write, stripped by a later Temporal Twist.
    const fury = baseUnitInput({ version, race: 'Chaos', unitType: 'fantastic_chaos',
      markedAbilities: { fieryFury: true } });
    const furyRun = ctx.deriveUnitStats(fury);
    assert(entry(furyRun, 'fieryFury:firstStrike') && entry(furyRun, 'fieryFury:firstStrike').changes.firstStrike
      && furyRun.abilities.firstStrike, 'F350: b:fieryFury:firstStrike writes and publishes First Strike');
    // Combat Discipline's Negate First Strike is a region-c record write on both modern builds.
    for (const discVersion of ['com2_1.05.11', version]) {
      const disciplined = baseUnitInput({ version: discVersion, race: 'Barbarian', level: 'elite',
        markedAbilities: { discipline: 'combat' } });
      const discRun = ctx.deriveUnitStats(disciplined);
      const discEntry = entry(discRun, 'discipline:negateFirstStrike');
      assert(discEntry && discEntry.phase === 'c' && discRun.abilities.negateFirstStrike,
        `F350 ${discVersion}: c:discipline:negateFirstStrike writes and publishes Negate First Strike`);
      const veteran = ctx.deriveUnitStats(baseUnitInput({ version: discVersion, race: 'Barbarian',
        level: 'veteran', markedAbilities: { discipline: 'combat' } }));
      assert(!entry(veteran, 'discipline:negateFirstStrike') && !veteran.abilities.negateFirstStrike,
        `F350 ${discVersion}: below Elite the Discipline write does not fire`);
    }
  }
  // C15. Divine Protection is a group-15 combat cast whose only write is the generic store's
  // combat flag, read back through selector 0 by `b:divineProtection` every pass. What a preset
  // cannot see: that the card qualifies and states one combat request, the carrier's rank against
  // the permanent Fantastic writers, the store's record, that the reader skips before the store
  // and applies after, that a repeat is refused from its own carrier and a permanently Fantastic
  // target from the group-15 gate, that a later pass does not replay the store, and publication.
  {
    const version = 'com2_warlord_1.5.12.9';
    const input = baseUnitInput({ version, race: 'Barbarian', res: 5,
      markedAbilities: { divineProtection: true } });
    assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
      'C15: Divine Protection selects and qualifies native execution');
    assertEqual(ctx.unitCastRequests(input).map(request => `${request.key}:${request.context}`).join(','),
      'divineProtection:combat', 'C15: Divine Protection is one combat request');
    const fantastic = baseUnitInput({ version, race: 'Chaos', unitType: 'fantastic_chaos', res: 5,
      markedAbilities: { divineProtection: true } });
    assertEqual(ctx.selectUnitCastExecution(fantastic).qualification().mode, 'cast',
      'C15: a Fantastic Divine Protection card qualifies; the refusal is the admission');
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version, race: 'Barbarian',
      unitType: 'hero', markedAbilities: { divineProtection: true } })).qualification().mode, 'flat',
    'C15: a hero Divine Protection stays outside the domain');
    const chain = ctx.statChain(version).map(entry => entry.key);
    const at = key => chain.indexOf(key);
    assert(at('buffs:spiritLink:fantastic') < at('buffs:divineProtection:cast')
      && at('buffs:destiny') < at('buffs:divineProtection:cast')
      && at('buffs:divineProtection:cast') < at('a:modernEnchantmentMerge'),
    'C15: buffs:divineProtection:cast follows the permanent Fantastic writers and precedes the merge');
    assert(at('b:insulation') < at('b:divineProtection') && at('b:divineProtection') < at('b:natureLink'),
      'C15: b:divineProtection stands between b:insulation and b:natureLink, its UnitCalcPre.CAS rank');
    const run = (supplied, repeat) => {
      const program = ctx.buildUnitCastProgram(version);
      const state = ctx.createCastState(version, program.prepare(supplied));
      program.initialize(state);
      const requests = ctx.unitCastRequests(supplied);
      ctx.executeCastRequests(state, program, repeat ? [...requests,
        ...requests.map(request => ({ ...request, id: `${request.id}:second` }))] : requests);
      return { program, state, trace: () => state.executionTrace.materialize() };
    };
    const admitted = run(input, true);
    assertEqual(admitted.state.events.filter(event => event.kind === 'admission')
      .map(event => event.admitted).join(','), 'true,false',
    'C15: the first request is admitted and the repeat refused from its own combat carrier');
    const writes = admitted.trace().filter(event => event.id === 'divineProtection:cast' && event.status === 'applied');
    assertEqual(writes.length, 1, 'C15: the store is written once, by the admitted request');
    assertEqual(writes[0].destination, 'BaseUnits[0]', 'C15: the store lands on BaseUnits');
    assertEqual(admitted.state.persistent.units[0].CombatEnchantmentFlags.EncDivineProtection, true,
      'C15: EncDivineProtection stands on the permanent combat layer');
    const readerEvents = admitted.trace().filter(event => event.id === 'divineProtection').map(event => event.status);
    assertEqual(readerEvents[0], 'skipped', 'C15: b:divineProtection skips on the pass before its store');
    assertEqual(readerEvents[readerEvents.length - 1], 'applied', 'C15: b:divineProtection applies once its flag stands');
    const pass = () => {
      const u = admitted.state.calculated.units[0];
      return { deathimmunity: u.deathimmunity, lucky: u.lucky, res: u.res };
    };
    const first = pass();
    const readerCount = () => admitted.trace().filter(event => event.id === 'divineProtection'
      && event.status === 'applied').length;
    const before = readerCount();
    ctx.runModernRecalculation(admitted.state, admitted.program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(readerCount(), before + 1, 'C15: a further pass runs b:divineProtection once more');
    assertEqual(admitted.trace().filter(event => event.id === 'divineProtection:cast' && event.status === 'applied').length, 1,
      'C15: a further pass does not replay the store');
    for (const [field, value] of Object.entries(first)) {
      assertEqual(pass()[field], value, `C15: the calculated ${field} does not accumulate across passes`);
    }
    const published = admitted.program.publish(admitted.state, input);
    const flat = ctx.prepareUnitStatCalculation(input).runFlat();
    for (const flag of ['divineProtection', 'deathImmunity', 'lucky']) {
      assertEqual(published.abilities[flag], true, `C15: ${flag} is published from the record`);
      assertEqual(published.abilities[flag], flat.abilities[flag], `C15: the published ${flag} equals the flat derivation`);
    }
    assertEqual(published.res, flat.res, 'C15: after a second pass Resistance still equals the flat derivation');
    const refused = run(fantastic, false);
    const refusal = refused.state.events.filter(event => event.kind === 'admission');
    assertEqual(refusal.map(event => event.admitted).join(','), 'false',
      'C15: a permanently Fantastic target refuses the group-15 cast');
    assertEqual(refused.trace().filter(event => event.id === 'divineProtection:cast' && event.status === 'applied').length, 0,
      'C15: a refused request writes no store');
    const refusedPublished = refused.program.publish(refused.state, fantastic);
    const refusedFlat = ctx.prepareUnitStatCalculation(fantastic).runFlat();
    for (const flag of ['divineProtection', 'deathImmunity', 'lucky']) {
      assert(!refusedPublished.abilities[flag], `C15: a refused request publishes no ${flag}`);
    }
    // The flat path still publishes the mark itself; its stand-in withholds the two grants.
    for (const flag of ['deathImmunity', 'lucky']) {
      assert(!refusedFlat.abilities[flag], `C15: the flat stand-in refuses ${flag} on the same card`);
    }
    const linked = run(baseUnitInput({ version, race: 'Chaos', unitType: 'fantastic_chaos', res: 5,
      markedAbilities: { divineProtection: true, spiritLink: true } }), false);
    assertEqual(linked.state.events.filter(event => event.kind === 'admission' && event.requestId.includes(':divineProtection:'))
      .map(event => event.admitted).join(','), 'true',
    'C15: after the overland Spirit Link clears permanent Fantastic, the group-15 gate admits the cast');
    const derived = ctx.deriveUnitStats(input);
    assertEqual(derived.castExecution.mode, 'cast', 'C15: the traced card runs native');
    assert(derived.statTrace.some(entry => entry.id === 'divineProtection'),
      'C15: the b:divineProtection write is an entry of the step trace');
  }
  // C04.M. The three modern Chaos Channels outcomes are one overland [93] cast, whose helper writes
  // one byte of `BaseUnits.OverlandEnchantmentFlags` and whose consumers read the merged aggregate.
  // What a preset cannot see: the request context and order, the store's layer and record, the
  // refusal reasons and which spell-93 arm made them, that the continuation recalculates before the
  // script, that a later pass does not replay the store, publication, and the two domain refusals.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const tag = `C04.M ${version}`;
    const input = baseUnitInput({ version, race: 'Barbarian', def: 0,
      markedAbilities: { ccDefense: true } });
    assertEqual(ctx.selectUnitCastExecution(input).qualification().mode, 'cast',
      `${tag}: a marked Chaos Channels outcome selects and qualifies native execution`);
    assertEqual(ctx.unitCastRequests(baseUnitInput({ version, race: 'Barbarian',
      markedAbilities: { ccFlight: true, ccFireBreath: true, ccDefense: true } }))
      .map(request => `${request.key}:${request.context}`).join(','),
    'ccDefense:overland,ccFireBreath:overland,ccFlight:overland',
    `${tag}: the three outcomes are overland requests in the manifest's order`);
    const chain = ctx.statChain(version).map(entry => entry.key);
    for (const key of ['ccDefense', 'ccFireBreath', 'ccFlight']) {
      assert(chain.indexOf(`buffs:${key}:cast`) >= 0
        && chain.indexOf(`buffs:${key}:cast`) < chain.indexOf('a:modernEnchantmentMerge'),
      `${tag}: buffs:${key}:cast precedes the merge its consumers read`);
    }
    const requestOrder = ctx.unitCastRequests(baseUnitInput({ version, race: 'Barbarian',
      markedAbilities: { destiny: true, ccFlight: true, endurance: true,
        ...(version === 'com2_warlord_1.5.12.9' ? { spiritLink: true } : {}) } }))
      .map(request => request.key).join(',');
    assertEqual(requestOrder, version === 'com2_warlord_1.5.12.9'
      ? 'spiritLink,ccFlight,destiny,endurance' : 'ccFlight,destiny,endurance',
    `${tag}: Chaos Channels precedes Destiny/Apotheosis${version === 'com2_warlord_1.5.12.9'
      ? ' and follows Spirit Link, whose OLSpell arm clears permanent Fantastic' : ' and leads'}`);
    const run = (supplied, repeat) => {
      const program = ctx.buildUnitCastProgram(version);
      const state = ctx.createCastState(version, program.prepare(supplied));
      program.initialize(state);
      const requests = ctx.unitCastRequests(supplied);
      ctx.executeCastRequests(state, program, repeat ? [...requests,
        ...requests.map(request => ({ ...request, id: `${request.id}:second` }))] : requests);
      return { program, state, trace: () => state.executionTrace.materialize(),
        admissions: () => state.events.filter(event => event.kind === 'admission') };
    };
    const admitted = run(input, true);
    assertEqual(admitted.admissions().map(event => event.admitted).join(','), 'true,false',
      `${tag}: the first request is admitted and the repeat refused`);
    assertEqual(admitted.admissions()[1].reason, 'spell 93 refuses a calculated EncCCArmor',
      `${tag}: the repeat is refused by the calculated-flag arm, not by the helper's no-op exit`);
    const writes = admitted.trace().filter(event => event.id === 'ccDefense:cast' && event.status === 'applied');
    assertEqual(writes.length, 1, `${tag}: the helper store is written once, by the admitted request`);
    assertEqual(writes[0].destination, 'BaseUnits[0]', `${tag}: the store lands on BaseUnits`);
    const persistent = admitted.state.persistent.units[0];
    assertEqual(persistent.OverlandEnchantmentFlags.EncCCArmor, true,
      `${tag}: EncCCArmor stands on the permanent overland layer`);
    assert(!persistent.EnchantmentFlags.EncCCArmor && !persistent.CombatEnchantmentFlags.EncCCArmor,
      `${tag}: the helper writes neither the permanent generic nor the combat layer`);
    assertEqual(persistent.fantastic, false,
      `${tag}: the mutation's Fantastic is the calculated record's, never the permanent one`);
    const armorEvents = admitted.trace().filter(event => event.id === 'chaosChannels:armor').map(event => event.status);
    assertEqual(armorEvents[0], 'skipped', `${tag}: c:chaosChannels:armor skips on the pass before the store`);
    assertEqual(armorEvents[armorEvents.length - 1], 'applied', `${tag}: c:chaosChannels:armor applies once the flag stands`);
    const def = () => admitted.state.calculated.units[0].def;
    const first = def();
    const storeCount = () => admitted.trace().filter(event => event.id === 'ccDefense:cast'
      && event.status === 'applied').length;
    ctx.runModernRecalculation(admitted.state, admitted.program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(storeCount(), 1, `${tag}: a further pass does not replay the store`);
    assertEqual(def(), first, `${tag}: the calculated Defense does not accumulate across passes`);
    const published = admitted.program.publish(admitted.state, input);
    const flat = ctx.prepareUnitStatCalculation(input).runFlat();
    assertEqual(published.abilities.ccDefense, true, `${tag}: ccDefense is published from the record`);
    assertEqual(published.def, flat.def, `${tag}: the published Defense equals the flat derivation`);
    assertEqual(published.unitType, flat.unitType, `${tag}: the published identity equals the flat derivation`);
    // The four refusals, each with its own card and reason.
    const refusal = (markedAbilities, extra, reason) => {
      const supplied = baseUnitInput({ version, race: 'Barbarian', markedAbilities, ...extra });
      assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
        `${tag}: ${reason} is an admission refusal, not a domain refusal`);
      const refused = run(supplied, false);
      assertEqual(refused.admissions().map(event => `${event.admitted}:${event.reason}`).join(','),
        `false:${reason}`, `${tag}: ${reason}`);
      assertEqual(refused.trace().filter(event => /^cc[A-Z]\w*:cast$/.test(event.id)
        && event.status === 'applied').length, 0, `${tag}: a refused request writes no store`);
    };
    refusal({ ccDefense: true }, { race: 'Chaos', unitType: 'fantastic_chaos' },
      'spell 93 refuses permanent Fantastic');
    refusal({ ccFireBreath: true }, { modernAttacks: { fireBreath: { strength: 3, type: 'fire' } } },
      'ChaosChannelsEffect cannot draw Breath: base firebreath > 0');
    refusal({ ccFireBreath: true }, { modernAttacks: { ranged: { strength: 2, type: 'missile' } } },
      'ChaosChannelsEffect cannot draw Breath: base ranged > 0 and CCRangedFBAllowed = 0');
    if (version === 'com2_warlord_1.5.12.9') {
      refusal({ ccFlight: true }, { innateAbilities: { flying: true } },
        'ChaosChannelsEffect cannot draw Flight: base flying');
    }
    // The continuation: the local recalculation runs between the store and the overland script.
    const order = admitted.trace().map(event => event.id);
    const store = order.indexOf('ccDefense:cast');
    assert(store >= 0 && order.slice(store).includes('modern.recalculate.baseCopyAndMerge'),
      `${tag}: a recalculation follows the helper store`);
    // Destiny/Apotheosis beside a mark. Base CoM2 runs the pair native, and in either request
    // order no outcome survives: led by Chaos Channels, [229] admits the unit (F368's arm reads
    // nothing the helper writes) and its RemoveNormalUniteffects clears the overland byte; led by
    // Destiny, spell 93 refuses the permanent Fantastic Destiny wrote. Warlord stays flat on its
    // OLSpell SChaosChannels arm, whose unbalanced condition line the interpreter reads in a way
    // no reconstruction establishes (F371).
    const pair = baseUnitInput({ version, race: 'Barbarian', markedAbilities: { ccDefense: true, destiny: true } });
    const pairQualification = ctx.selectUnitCastExecution(pair).qualification();
    if (version === 'com2_warlord_1.5.12.9') {
      assertEqual(pairQualification.mode, 'flat', `${tag}: Apotheosis beside Chaos Channels stays flat`);
      assert(pairQualification.cells.some(cell => /OLSpell SChaosChannels arm .*@Scripts@Run/.test(cell.reason || '')),
        `${tag}: the Apotheosis refusal names the OLSpell arm and the interpreter question`);
    } else {
      assertEqual(pairQualification.mode, 'cast', `${tag}: Destiny beside Chaos Channels runs native`);
      const pairRequests = ctx.unitCastRequests(pair);
      const orders = { ccFirst: pairRequests, destinyFirst: [...pairRequests].reverse() };
      for (const [label, requests] of Object.entries(orders)) {
        const program = ctx.buildUnitCastProgram(version);
        const state = ctx.createCastState(version, program.prepare(pair));
        ctx.executeCastRequests(state, program, requests);
        const admissions = state.events.filter(event => event.kind === 'admission')
          .map(event => `${event.requestId.includes('destiny') ? 'destiny' : 'cc'}:${event.admitted}`).join(',');
        assertEqual(admissions, label === 'ccFirst' ? 'cc:true,destiny:true' : 'destiny:true,cc:false',
          `${tag} (${label}): the admissions`);
        if (label === 'destinyFirst') {
          assertEqual(state.events.filter(event => event.kind === 'admission')[1].reason,
            'spell 93 refuses permanent Fantastic', `${tag}: after Destiny, spell 93 refuses its permanent Fantastic`);
        }
        const permanent = state.persistent.units[0];
        assert(!permanent.OverlandEnchantmentFlags.EncCCArmor, `${tag} (${label}): no overland CC flag stands`);
        assert(!state.calculated.units[0].EnchantmentFlags.EncCCArmor,
          `${tag} (${label}): no calculated CC flag stands`);
        assertEqual(program.publish(state, pair).abilities.ccDefense, false,
          `${tag} (${label}): no Chaos Channels outcome is published`);
      }
    }
    const derived = ctx.deriveUnitStats(input);
    assertEqual(derived.castExecution.mode, 'cast', `${tag}: the traced card runs native`);
    assert(derived.statTrace.some(entry => entry.id === 'chaosChannels:armor'),
      `${tag}: the c:chaosChannels:armor write is an entry of the step trace`);
  }
  {
    // C04.M: the helper's `BaseUnits.flying` is the Flying control, which a roster card locks to its
    // `UNITS.INI` row. A flying unit's Flight request is refused (the user's 2026-09-23 ruling: as
    // if unchecked); its Armor request is admitted; a unit that does not fly admits Flight.
    const version = 'com2_1.05.11';
    const outcome = (innateAbilities, markedAbilities) => {
      const supplied = baseUnitInput({ version, race: 'Draconian', innateAbilities, markedAbilities });
      assertEqual(ctx.selectUnitCastExecution(supplied).qualification().mode, 'cast',
        `C04.M: a base CoM2 card with ${Object.keys(innateAbilities)} qualifies for ${Object.keys(markedAbilities)}`);
      const program = ctx.buildUnitCastProgram(version);
      const prepared = program.prepare(supplied);
      assertEqual(prepared.persistent.units[0].flying, !!innateAbilities.flying,
        'C04.M: the base CoM2 record carries the Flying control as BaseUnits.flying');
      const state = ctx.createCastState(version, prepared);
      ctx.executeCastRequests(state, program, ctx.unitCastRequests(supplied));
      return state.events.filter(event => event.kind === 'admission')
        .map(event => `${event.admitted}:${event.reason}`).join(',');
    };
    assertEqual(outcome({ flying: true }, { ccFlight: true }),
      'false:ChaosChannelsEffect cannot draw Flight: base flying',
      'C04.M: a flying base CoM2 unit refuses the Flight outcome');
    assert(/^true:/.test(outcome({ flying: true }, { ccDefense: true })),
      'C04.M: the same unit admits the Armor outcome');
    assert(/^true:/.test(outcome({}, { ccFlight: true })),
      'C04.M: a base CoM2 unit that does not fly admits the Flight outcome');
  }
  // G03.D. The DOS battlefield-damage / Blur / surge-and-fire cells, whose claims are structural
  // rather than numeric: none of the four is a unit cast, none has a record carrier, and every
  // writer they have was already positioned. What the row moves is which runs qualify, and a
  // preset cannot see that — a cell that stops qualifying falls back to the flat path, which
  // computes the same number. Two numeric halves do have fixtures and are not restated here
  // (`blurCastAdmittedMoM131`, which catches the mark being deleted on the native path, and
  // `blazingMarchMeleeCoM1`, the CoM 1 melee bonus the corpus carried nowhere).
  const DOS_BUILDS = ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08'];
  const g03Card = (version, overrides) => baseUnitInput({ version, atk: 5,
    identity: { templateId: 50, baseRace: 'High Men' }, ...overrides });
  // A card whose *only* migrated feature is the cell under test selects the program or does not, so
  // a refused cell leaves no program and no coverage to read a reason off — the ledger says only
  // that nothing was covered. Where the refusal itself is the claim, the pilot's Holy Weapon is
  // marked beside it: that selects the program on its own and is exempt from the reasons list, and
  // `qualifyUnitCastInputs` then stamps the joined domain reasons onto every cell. Asserting the
  // joined string by *equality* is what makes the check say what it looks like it says - an
  // `includes` would also pass with an unrelated rejection standing beside the one under test.
  const g03WithPilot = (version, overrides) => g03Card(version, { ...overrides,
    markedAbilities: { holyWeapon: true, ...(overrides.markedAbilities || {}) } });
  const g03Reasons = result => [...new Set(result.castExecution.qualification.cells
    .filter(cell => cell.status === 'unresolved').map(cell => cell.reason))].join(' | ');
  for (const version of DOS_BUILDS) {
    const blur = ctx.deriveUnitStats(g03Card(version, { markedAbilities: { blur: true } }));
    assertEqual(blur.castExecution.mode, 'cast',
      `${version}: a marked side Blur selects native execution on its own`);
    assert(blur.abilities.blur,
      `${version}: the native run publishes Blur, which has no record carrier to write it to`);
    assertEqual(blur.castExecution.admissions.length, 0,
      `${version}: Blur is side state, so the executor attempts no cast for it`);
    const surge = ctx.deriveUnitStats(g03Card(version, { chaosSurge: '2' }));
    assertEqual(surge.castExecution.mode, 'cast',
      `${version}: a stated Chaos Surge count selects native execution on its own`);
    // The count arrives as a string, and `'0'` is what a card with no Chaos Surge states. Selecting
    // on `contextValueIsActive` alone answers true for it and pulls every DOS card in the corpus
    // onto the executor; `contextValueStated` is the distinction and this is its witness.
    const noSurge = ctx.deriveUnitStats(g03Card(version, { chaosSurge: '0' }));
    assertEqual(noSurge.castExecution.mode, 'flat',
      `${version}: a Chaos Surge count of '0' is not a stated cell and selects nothing`);
    // Blazing March is CoM 1's alone among the DOS builds: MoM compiles that combat-enchantment
    // slot as Metal Fires, which is C08.D's cell.
    if (version === 'com_6.08') {
      const march = ctx.deriveUnitStats(g03Card(version, { markedAbilities: { blazingMarch: true } }));
      assertEqual(march.castExecution.mode, 'cast', `${version}: Blazing March qualifies on CoM 1`);
      assert(march.atk > 5, `${version}: the positioned c:blazingMarch block runs on the native path`);
    } else {
      const march = ctx.deriveUnitStats(g03WithPilot(version, { markedAbilities: { blazingMarch: true } }));
      assertEqual(march.castExecution.mode, 'flat',
        `${version}: Blazing March keeps an otherwise qualified run flat`);
      assertEqual(g03Reasons(march), 'Outside shared cast closure: markedAbilities:blazingMarch',
        `${version}: Blazing March is the sole reason the run is refused`);
    }
    // Wall of Fire, every DOS build's since G03.D's remainder closed. The word has three readers
    // and `unitcalc.c` holds none of them: the crossing check the calculator builds as its own
    // phase, the AI movement restriction, and `Calc_Battlefield_Bonuses`' city gate - which F312
    // identified as the strategic-combat siege bonus (Insecticide IW084), out of scope. That third
    // reader was the whole of the CP 1.60 / CoM 1 refusal, so the version narrowing went with it.
    const fire = ctx.deriveUnitStats(g03Card(version, { wallOfFire: true }));
    assertEqual(fire.castExecution.mode, 'cast',
      `${version}: no DOS unit-stat routine reads battlefield->wall_of_fire`);
    // The asymmetry that used to sit here is gone, and its absence is the claim: a card stating
    // Wall of Fire must raise **no** reason on any DOS build, not merely select the program on the
    // strength of something else. `g03Card` states no other migrated feature, so `mode: 'cast'`
    // above is already that - but the reasons list is asserted empty by equality as well, because
    // a future rejection added for an unrelated key would otherwise flip this check silently.
    assertEqual(g03Reasons(fire), '',
      `${version}: a stated Wall of Fire is the whole input and raises no reason`);
    // F312. `card:CityWalls`, the input that stands beside `wallOfFire` here. It qualifies on
    // every build, including the two that refuse `wallOfFire`, and that asymmetry is the claim.
    // `Calc_Battlefield_Bonuses`' city term is the strategic-combat siege bonus (Insecticide
    // IW084), which is out of scope; the block a wall position actually reaches is
    // `BU_ProcessAttack`'s per-attack `+3`/`+1`, which is modelled. The pilot's Holy Weapon also
    // selects the program here; G04.D below checks that a wall position selects it alone.
    // Both positions are asserted: they are the two arms of that block.
    for (const position of ['1', '3']) {
      const walls = ctx.deriveUnitStats(g03WithPilot(version, { cityWalls: position }));
      assertEqual(walls.castExecution.mode, 'cast',
        `${version}: a stated wall position reaches only the modelled per-attack block (walls=${position})`);
    }
  }
  // G04.D. Each external context can select the native executor without a unit cast. The
  // numeric effects are pinned by the existing wall, distance, aura, ward and warp presets.
  for (const version of DOS_BUILDS) {
    const cases = [
      { cityWalls: '3' }, { nodeAura: 'chaos' }, { warpReality: true },
      { rangedCheck: true, rangedDist: 5, rtbType: 'missile', rtb: 2 },
    ];
    for (const stated of cases) {
      const label = Object.keys(stated)[0];
      const result = ctx.deriveUnitStats(g03Card(version, stated));
      assertEqual(result.castExecution.mode, 'cast',
        `${version}: G04 ${label} alone selects native execution`);
      assertEqual(result.castExecution.admissions.length, 0,
        `${version}: G04 ${label} is external context, with no unit cast`);
    }
    const combined = ctx.deriveUnitStats(g03Card(version, {
      cityWalls: '3', nodeAura: 'chaos', warpReality: true,
      rangedCheck: true, rangedDist: 5, rtbType: 'missile', rtb: 2,
    }));
    assertEqual(combined.castExecution.mode, 'cast',
      `${version}: G04 battlefield and attack context qualify together`);
  }
  const ward = ctx.deriveUnitStats(g03Card('com_6.08', {
    unitType: 'fantastic_chaos', markedAbilities: { realmWard: 'chaos' },
  }));
  assertEqual(ward.castExecution.mode, 'cast',
    'CoM 1: Realm Ward alone selects native execution');
  assertEqual(ward.castExecution.admissions.length, 0,
    'CoM 1: a city ward is not a unit cast request');
  // F312, the modern half. `@Combat@ApplyAttack` passes the wall bonus as `EffectiveDefense`'s
  // `extradef` and no modern recompute reads a wall word, so a stated position qualifies there too.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const walls = ctx.deriveUnitStats(baseUnitInput({ version, atk: 5, cityWalls: '3',
      markedAbilities: { holyWeapon: true } }));
    assertEqual(walls.castExecution.mode, 'cast',
      `${version}: the modern wall bonus is extradef, so a stated position still qualifies`);
  }
  // G04.M. Each supplied city/battlefield/attack fact selects a whole native run by itself.
  // Spell Ward is a city ward, not a unit enchantment request. Their numerical effects are
  // already pinned by the existing preset corpus; these checks cover the execution boundary.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const card = over => baseUnitInput({ version, atk: 5, ...over });
    const cases = [
      { cityWalls: '3' }, { nodeAura: 'chaos' }, { warpReality: true },
      { rangedCheck: true, rangedDist: 5,
        modernAttacks: { ranged: { strength: 2, type: 'missile' } } },
      { markedAbilities: { spellWard: 'life' } },
    ];
    for (const stated of cases) {
      const result = ctx.deriveUnitStats(card(stated));
      assertEqual(result.castExecution.mode, 'cast',
        `${version}: G04.M ${Object.keys(stated)[0]} alone selects native execution`);
      assertEqual(result.castExecution.admissions.length, 0,
        `${version}: G04.M external context creates no unit cast request`);
    }
    const combined = ctx.deriveUnitStats(card({ cityWalls: '3', nodeAura: 'chaos',
      warpReality: true, rangedCheck: true, rangedDist: 5,
      modernAttacks: { ranged: { strength: 2, type: 'missile' } },
      markedAbilities: { spellWard: 'life' } }));
    assertEqual(combined.castExecution.mode, 'cast',
      `${version}: G04.M city, node, ward, range and warp qualify together`);
  }
  // G08. The four wizard/combat globals select a native run alone and together, and create no
  // unit cast request. Blazing Eyes (Warlord's Chaos Embrace) is the globals-frame holder count
  // `blazingEyes` since F339, an input rather than a mark.
  // Their numbers are pinned by the preset corpus; these checks cover what no number can see.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const card = over => baseUnitInput({ version, atk: 5, ...over });
    for (const stated of [{ markedAbilities: { breakthrough: 'melee' } },
      { markedAbilities: { innerPower: true } }, { blazingEyes: '2' },
      { markedAbilities: { reinforceMagic: true } }]) {
      const label = Object.keys(stated.markedAbilities || stated)[0];
      const result = ctx.deriveUnitStats(card(stated));
      assertEqual(result.castExecution.mode, 'cast',
        `${version}: G08 ${label} alone selects native execution`);
      assertEqual(result.castExecution.admissions.length, 0,
        `${version}: G08 ${label} is a global and creates no unit cast request`);
    }
    // A zero count states no holder: it must not select the executor on its own (`'0'` is what
    // every card without the global carries).
    assertEqual(ctx.deriveUnitStats(card({ blazingEyes: '0' })).castExecution.mode,
      ctx.deriveUnitStats(card({})).castExecution.mode,
      `${version}: a Blazing Eyes count of 0 selects exactly what an absent input selects`);
    const all = ctx.deriveUnitStats(card({ blazingEyes: '1', markedAbilities: {
      breakthrough: 'melee', innerPower: true, reinforceMagic: true } }));
    assertEqual(all.castExecution.mode, 'cast', `${version}: G08's four globals qualify together`);
    // Breakthrough's normal package ends `U.wallcrusher := True`; a permanently Fantastic unit
    // takes none of the three packages and so no Wall Crusher.
    assert(all.abilities.wallCrusher, `${version}: the normal Breakthrough package writes Wall Crusher`);
    const fantastic = ctx.deriveUnitStats(card({ unitType: 'fantastic_nature',
      markedAbilities: { breakthrough: 'melee' } }));
    assertEqual(fantastic.castExecution.mode, 'cast', `${version}: a Fantastic Breakthrough card runs natively`);
    assert(!fantastic.abilities.wallCrusher,
      `${version}: the refused normal package writes no Wall Crusher on a Fantastic unit`);
    // Inner Power's Mountaineer is Warlord's script arm alone.
    assertEqual(!!all.abilities.mountaineer, version === 'com2_warlord_1.5.12.9',
      `${version}: only Warlord's Inner Power grants Mountaineer`);
  }
  {
    // G08's combat-section guards, seen through a Warlord overland request (Vampirism): the
    // initial, local and drowning passes run with `incombat` false, the combat-entry pass with it
    // true. Breakthrough (`if not B.incombat then goto R5_1b_End`) and Inner Power's Mountaineer
    // (`IF (INCOMBAT(U)=0) THEN {GOTO "NOTCOMBAT";}`) run only on the last; Inner Power's own
    // block stands before the guard and runs on every pass.
    const version = 'com2_warlord_1.5.12.9';
    const result = ctx.deriveUnitStats(baseUnitInput({ version, atk: 3, hitChance: 70,
      identity: { templateId: 50, baseRace: 'High Men', baseFantastic: false },
      innateAbilities: { fireImmunity: true },
      markedAbilities: { vampirism: true, innerPower: true, breakthrough: 'melee' } }));
    assertEqual(result.castExecution.mode, 'cast', 'G08 globals beside an overland request run natively');
    const ledger = result.statExecutionTrace;
    const passes = id => ledger.filter(event => event.id === id)
      .map(event => `${event.status}:${event.invocation.arguments.com}`).join(',');
    assertEqual(passes('breakthrough:normal'),
      'skipped:false,skipped:false,skipped:false,applied:true',
      'Breakthrough is skipped on overland passes and applied on the combat pass');
    assertEqual(passes('innerPower:mountaineer'),
      'skipped:false,skipped:false,skipped:false,applied:true',
      "Inner Power's Mountaineer is skipped on overland passes and applied in combat");
    assertEqual(passes('innerPower'),
      'applied:false,applied:false,applied:false,applied:true',
      "Inner Power's compiled block precedes the combat guard and runs on every pass");
    const combat = ledger.filter(event => event.invocation.arguments.com === true).map(event => event.id);
    const at = id => combat.indexOf(id);
    assert(at('godsPlayDices') >= 0 && at('godsPlayDices') < at('innerPower:mountaineer')
      && at('innerPower:mountaineer') < at('revenant:deathTouch')
      && at('revenant:deathTouch') < at('innerPower'),
    "the Mountaineer arm stands between Gods Play Dices and Revenant in region b, before region c's Inner Power");
    assert(result.abilities.mountaineer && result.abilities.wallCrusher,
      'the combat pass leaves Mountaineer and Wall Crusher on the finished record');
  }
  // G03.M. The modern half of the same group, and the same reason for being structural: what the
  // row moves is which runs qualify, which no published number can see — a cell that stops
  // qualifying falls back to the flat path and computes the same answer. The **numeric** halves are
  // carried by existing fixtures and are deliberately not restated here: the two `EncMagic` record
  // writes this row adds are each uniquely red under mutation on
  // `blazingMarchMissileIgnoresWICoM2`, `blazingMarchThrownIgnoresWIWarlord`,
  // `blazingMarchThrownNotBoostedCoM2` and `wallOfFireWarlordDefenderMagicWeapon`, all of which now
  // reach `mode: 'cast'`.
  const MODERN_BUILDS = ['com2_1.05.11', 'com2_warlord_1.5.12.9'];
  const g03mCard = (version, overrides) => baseUnitInput({ version, atk: 5,
    identity: { templateId: 50 }, ...overrides });
  const g03mWithPilot = (version, overrides) => g03mCard(version, { ...overrides,
    markedAbilities: { holyWeapon: true, ...(overrides.markedAbilities || {}) } });
  for (const version of MODERN_BUILDS) {
    const isWarlord = version === 'com2_warlord_1.5.12.9';
    // Blur is `inferred_CombatGlobals[i][CGBlur]`, read in `Combat.ApplyAttack.pas` and named
    // nowhere in `Units.RecalculateUnits.pas`. It has no record carrier, so the native run has to
    // publish the mark untouched — a `castMarks` clear, or a carrier invented for it, would delete
    // the Blur and leave every hit standing.
    const blur = ctx.deriveUnitStats(g03mCard(version, { markedAbilities: { blur: true } }));
    assertEqual(blur.castExecution.mode, 'cast',
      `${version}: a marked side Blur selects native execution on its own`);
    assert(blur.abilities.blur,
      `${version}: the native run publishes Blur, which has no record carrier to write it to`);
    assertEqual(blur.castExecution.admissions.length, 0,
      `${version}: Blur is side state, so the executor attempts no cast for it`);
    // Blazing March is the combat global at `Units.RecalculateUnits.pas`:2059, whose block ends in
    // `U.EnchantmentFlags[EncMagic] := True` (:2075). `modernEncMagic` (`stats.js`) reads the
    // record in `castMode`, so the flag is what a qualified run needs the step to have written.
    const march = ctx.deriveUnitStats(g03mCard(version, { markedAbilities: { blazingMarch: true } }));
    assertEqual(march.castExecution.mode, 'cast',
      `${version}: a marked Blazing March selects native execution on its own`);
    assertEqual(march.atk, 8, `${version}: the positioned c:blazingMarch block runs natively`);
    assert(march.encMagic,
      `${version}: the native run takes EncMagic from the record c:blazingMarch wrote`);
    // Wall of Fire is `City.Enchantments[CEWallOfFire]` through `@Combat@HasWallOfFire`, whose one
    // modelled caller is the firewall crossing damage. No modern recompute reads a wall word at
    // all, which is why neither build is narrowed out here and both DOS siblings were.
    const fire = ctx.deriveUnitStats(g03mCard(version, { wallOfFire: true }));
    assertEqual(fire.castExecution.mode, 'cast',
      `${version}: no modern unit-stat routine reads the Wall of Fire city enchantment`);
    const surge = ctx.deriveUnitStats(g03mCard(version, { chaosSurge: '2' }));
    assertEqual(surge.castExecution.mode, 'cast',
      `${version}: a stated Chaos Surge count selects native execution on its own`);
    // `contextValueStated`, not `contextValueIsActive` — G03.D's finding, and it holds on the
    // modern builds for the same reason: the count reaches the input as a string.
    const noSurge = ctx.deriveUnitStats(g03mCard(version, { chaosSurge: '0' }));
    assertEqual(noSurge.castExecution.mode, 'flat',
      `${version}: a Chaos Surge count of '0' is not a stated cell and selects nothing`);
    // The garrison package is a Warlord script block; base CoM2 ships no `!NOWALLOFFIRE!` arm.
    if (isWarlord) {
      const garrison = ctx.deriveUnitStats(
        g03mCard(version, { markedAbilities: { wallOfFireBoost: true } }));
      assertEqual(garrison.castExecution.mode, 'cast',
        `${version}: the Wall of Fire garrison package qualifies on Warlord`);
      assertEqual(garrison.atk, 6, `${version}: the positioned b:wallOfFire:garrison block runs natively`);
      assert(garrison.encMagic,
        `${version}: the native run takes EncMagic from the record the garrison block wrote`);
    } else {
      // `ability_gating.js` hides this control outside Warlord, so no *card* reaches this state.
      // The refusal is asserted anyway because the matrix path reads persisted state that a
      // version switch only hides, so the derivation must answer for the key on its own.
      const garrison = ctx.deriveUnitStats(
        g03mWithPilot(version, { markedAbilities: { wallOfFireBoost: true } }));
      assertEqual(garrison.castExecution.mode, 'flat',
        `${version}: the Warlord-only garrison package keeps an otherwise qualified run flat`);
      assertEqual(g03Reasons(garrison), 'Outside shared cast closure: markedAbilities:wallOfFireBoost',
        `${version}: the garrison package is the sole reason the run is refused`);
    }
  }
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    for (const key of ['fear', 'immolation']) {
      const flag = key === 'fear' ? 'EncCloakofFear' : 'EncImmolation';
      const supplied = baseUnitInput({ version, identity: { templateId: 50, baseRace: 'Chaos', baseFantastic: true },
        innateAbilities: { [key]: true }, markedAbilities: { [key]: true } });
      const result = ctx.deriveUnitStats(supplied);
      assertEqual(result.castExecution.mode, 'cast', `${version}/${key}: dual-source domain is qualified`);
      // F369: the slot's own `ValidUnitSpellTarget` arm (F368 C20 [99], C22 [164]) refuses a
      // target whose permanent record already carries the ability, so the innate half refuses
      // the cast. The calculated field still reaches consumers from the innate bit.
      const innateAdmission = result.castExecution.admissions.find(event => event.kind === 'admission');
      assert(!innateAdmission.admitted && innateAdmission.reason.startsWith(`spell ${key === 'fear' ? 164 : 99} refuses permanent ${key}`),
        `${version}/${key}: the innate ability refuses the cast through the slot's own arm`);
      assert(result.abilities[key], `${version}/${key}: calculated field reaches consumers`);
      const program = ctx.buildUnitCastProgram(version);
      const refusedState = ctx.createCastState(version, program.prepare(supplied));
      ctx.executeCastRequests(refusedState, program, ctx.unitCastRequests(supplied));
      assert(!refusedState.persistent.units[0].CombatEnchantmentFlags[flag],
        `${version}/${key}: the refused cast writes no source`);
      // A permanent-Fantastic target with no innate ability is admitted: group 1 has no target
      // class, and the arm reads the ability byte alone.
      const castInput = { ...supplied, innateAbilities: {} };
      const castResult = ctx.deriveUnitStats(castInput);
      assert(castResult.castExecution.admissions.find(event => event.kind === 'admission').admitted,
        `${version}/${key}: Fantastic does not refuse group 1`);
      const state = ctx.createCastState(version, program.prepare(castInput));
      const request = ctx.unitCastRequests(castInput)[0];
      ctx.executeCastRequests(state, program, [request, { ...request, id: request.id + ':repeat' }]);
      assertEqual(state.events.filter(event => event.kind === 'admission' && event.admitted).length, 1,
        `${version}/${key}: repeated cast is refused from its native source carrier`);
      assert(refusedState.persistent.units[0][key], `${version}/${key}: intrinsic field survives on base record`);
      assert(state.persistent.units[0].CombatEnchantmentFlags[flag], `${version}/${key}: cast writes separate base source`);
      assert(state.calculated.units[0].EnchantmentFlags[flag], `${version}/${key}: recalculation merges cast source`);
      const innate = ctx.deriveUnitStats({ ...supplied, markedAbilities: {} });
      // C07.M: the innate arm of `dualSource` (`cast_execution.js`) is what keeps an innate-only
      // modern Fear/Immolation unit on the migrated executor rather than the flat path, and the
      // plan's C07 row asks for exactly that path to be preserved. Deleting
      // `|| input.innateAbilities?.[key]` left both suites green: the two checks below hold
      // identically in flat mode, because a flat run attempts no cast and runs no enchantment
      // step, and every other `mode === 'cast'` assertion here supplies `markedAbilities`, which
      // satisfies the gate through its marked arm alone. This is the one that does not.
      assertEqual(innate.castExecution.mode, 'cast',
        `${version}/${key}: the innate half alone still selects native execution`);
      assertEqual(innate.castExecution.admissions.length, 0, `${version}/${key}: innate alone is not attempted`);
      assert(!innate.statTrace.some(event => event.id === `${key}:enchantment`),
        `${version}/${key}: innate alone does not execute enchantment grant`);
      const castOnly = ctx.createCastState(version, program.prepare({ ...supplied, innateAbilities: {} }));
      ctx.executeCastRequests(castOnly, program, [request]);
      assert(!castOnly.persistent.units[0][key] && castOnly.calculated.units[0][key],
        `${version}/${key}: derived ability does not leak into the intrinsic record`);
      if (key === 'immolation') {
        assert(!castOnly.persistent.units[0].coldImmunity && castOnly.calculated.units[0].coldImmunity,
          `${version}: cast Cold Immunity belongs only to the calculated record`);
        assert(!innate.abilities.coldImmunity && castResult.abilities.coldImmunity,
          `${version}: innate-only Immolation grants no Cold Immunity; the admitted cast does`);
        assert(!result.abilities.coldImmunity,
          `${version}: the cast refused on an innately Immolated unit grants no Cold Immunity (F369)`);
        const grant = castOnly.trace.find(event => event.id === 'immolation:coldImmunity');
        const ability = castOnly.trace.find(event => event.id === 'immolation:enchantment');
        assert(grant && ability && grant.sourceOrder === ability.sourceOrder + 1,
          `${version}: Cold Immunity is a separate immediately following write`);
        assertEqual(ctx.effectiveDefense(castResult, version, { coldSpell: true }), 100,
          `${version}: the published cast grant reaches the cold-spell defense consumer`);
        assertEqual(ctx.effectiveDefense(innate, version, { coldSpell: true }), innate.def,
          `${version}: innate Immolation alone leaves cold-spell defense unchanged`);
        // No shipped one-click descriptor sets coldSpell; these internal claims have no preset path.
        const calls = castOnly.execution.invocations.filter(call => call.routine === 'modern.recalculate.firstLoop');
        assertEqual(calls.length, 2, `${version}: baseline and admitted-cast recalculations both execute`);
        assertEqual(castOnly.trace.filter(event => event.id === 'immolation:coldImmunity').length, 1,
          `${version}: no grant before the admitted source exists`);
        delete castOnly.persistent.units[0].CombatEnchantmentFlags.EncImmolation;
        ctx.runModernRecalculation(castOnly, program.routines,
          { com: true, tap: -1, tax: -1, tay: -1 });
        assert(!castOnly.calculated.units[0].coldImmunity,
          `${version}: a fresh copy removes calculated Cold Immunity when the source disappears`);
        castOnly.persistent.units[0].coldImmunity = true;
        ctx.runModernRecalculation(castOnly, program.routines,
          { com: true, tap: -1, tax: -1, tay: -1 });
        assert(castOnly.calculated.units[0].coldImmunity,
          `${version}: absence of cast Immolation preserves copied intrinsic Cold Immunity`);
      }
      const flat = ctx.deriveUnitStats({ ...supplied, innateAbilities: { lucky: true }, markedAbilities: { [key]: true } });
      assertEqual(flat.castExecution.mode, 'cast', `${version}/${key}: native status closure stays on cast execution`);
      if (key === 'immolation') assert(flat.abilities.coldImmunity,
        `${version}: cast execution executes the shared Cold Immunity grant`);
      assert(flat.abilities[key] && flat.statTrace.some(event => event.id === `${key}:enchantment`),
        `${version}/${key}: cast execution publishes shared source consumer, not requested-map presence`);
    }
  }
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const dos = ctx.deriveUnitStats(baseUnitInput({ version, markedAbilities: { immolation: true } }));
    assert(!dos.abilities.coldImmunity && !dos.statTrace.some(event => event.id === 'immolation:coldImmunity'),
      `${version}: DOS cast Immolation grants no Cold Immunity`);
  }
  // F369. The other three qualified group-1 casts whose slot has its own base-ability arm in
  // `ValidUnitSpellTarget` (F368 C13 [41], C14 [44], C21 [131]). Each arm reads the permanent
  // record, so the innate ability or a training grant into `BaseUnits` refuses the cast and a
  // calculated grant of the same field does not. Most outcomes publish no number that differs
  // (the refused and the admitted cast both leave the field set), so they are asserted here; the
  // two Warlord cells a number can see are `trueSight*` and `resistMagicRefused*` fixtures.
  const f369 = (version, innate, marked, over = {}) => ctx.deriveUnitStats(baseUnitInput({ version,
    atk: 4, def: 2, res: 4, hp: 9, hitChance: 70, ...over,
    identity: { version, templateId: 50, isHero: false, baseRace: over.race || 'High Men', baseFantastic: false },
    innateAbilities: innate, markedAbilities: marked }));
  const f369Admission = (result, key) => {
    assertEqual(result.castExecution.mode, 'cast', `F369 ${key}: the run is qualified`);
    return result.castExecution.admissions.find(event => event.kind === 'admission'
      && event.requestId.includes(`:${key}:`));
  };
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    for (const [key, innateKey, slot, field] of [
      ['resistMagic', 'magicImmunity', 41, 'magicimmunity'],
      ['guardianWind', 'missileImmunity', 44, 'missileImmunity'],
      ['trueSight', 'illusionImmunity', 131, 'illusionimmunity'],
    ]) {
      const refused = f369Admission(f369(version, { [innateKey]: true }, { [key]: true }), key);
      assert(refused && !refused.admitted
        && refused.reason.startsWith(`spell ${slot} refuses permanent ${field}`),
      `${version}/${key}: innate ${innateKey} refuses the cast through slot ${slot}'s own arm`);
      const admitted = f369Admission(f369(version, {}, { [key]: true }), key);
      assert(admitted && admitted.admitted, `${version}/${key}: the arm admits a clear permanent byte`);
    }
    // The layer: Undead's Illusion Immunity is a calculated write (`c:undead:immunities`), which
    // Vertigo's calculated read refuses (`vertigoRefusedByCalculatedUndeadCoM2`) and True Sight's
    // permanent read does not.
    const undead = f369Admission(f369(version, { undead: true }, { trueSight: true }), 'trueSight');
    const calculatedRead = (event, field) => event.reads.find(read => read.record === 'calculated'
      && read.field === 'units').value[0][field];
    assert(undead && undead.admitted && calculatedRead(undead, 'illusionimmunity'),
      `${version}: calculated Undead Illusion Immunity, standing at admission, does not refuse `
      + "True Sight's permanent arm");
  }
  {
    const version = 'com2_warlord_1.5.12.9';
    // Lava Smelter's grant is a `CreateUnit.CAS` `ABase` write into `BaseUnits`, so it refuses;
    // Hillfort's is the calculated `d:hillfort` write, so it does not.
    const lava = f369Admission(f369(version, {}, { guardianWind: true, lavaSmelterMissileImmunity: true },
      { race: 'Dwarf' }), 'guardianWind');
    assert(lava && !lava.admitted && lava.reason.startsWith('spell 44 refuses permanent missileImmunity'),
      `${version}: a Lava Smelter Missile Immunity grant on the permanent record refuses Guardian Wind`);
    const hill = f369Admission(f369(version, {}, { guardianWind: true, hillfort: true }), 'guardianWind');
    assert(hill && hill.admitted && hill.reads.find(read => read.record === 'calculated'
      && read.field === 'units').value[0].missileImmunity,
    `${version}: Hillfort's calculated Missile Immunity, standing at admission, does not refuse `
      + "Guardian Wind's permanent arm");
  }
  // F272.3: source ownership, local admission and invocation structure are not
  // distinguishable from published fixture moments or repeated-cast card inputs.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08',
    'com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const modern = version.startsWith('com2');
    const supplied = baseUnitInput({ version,
      identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true },
      markedAbilities: { resistElements: true, elementalArmor: true } });
    const result = ctx.deriveUnitStats(supplied);
    assertEqual(result.castExecution.mode, 'cast', `${version}: elemental Fantastic domain is qualified`);
    assert(result.abilities.resistElements && result.abilities.elementalArmor,
      `${version}: both independently admitted sources reach consumers`);
    assert(result.castExecution.admissions.filter(e => e.kind === 'admission').every(e => e.admitted),
      `${version}: elemental group/class 1 does not inherit Holy Weapon's kind refusal`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const requests = ctx.unitCastRequests(supplied);
    const source = modern ? state.persistent.units[0].CombatEnchantmentFlags : state.persistent;
    assert(modern ? !source.EncResistElements && !source.EncElementalArmor : !source.enchantments,
      `${version}: selected requests are absent before baseline`);
    ctx.executeCastRequests(state, program, [...requests, { ...requests[0], id: 'elemental:repeat' }]);
    assertEqual(state.events.filter(e => e.kind === 'admission').map(e => e.admitted).join(','),
      'true,true,false', `${version}: repeated own source refused, opposite protection accepted`);
    assertEqual(state.execution.invocations.filter(call => call.routine ===
      (modern ? 'modern.recalculate.firstLoop' : 'dos.constructor.toMask')).length, 3,
    `${version}: baseline and each admitted cast use the actual shared continuation`);
    const current = modern ? state.calculated.units[0] : state.calculated;
    if (modern) {
      assert(state.persistent.units[0].CombatEnchantmentFlags.EncResistElements
        && !state.persistent.units[0].EnchantmentFlags.EncResistElements
        && current.EnchantmentFlags.EncResistElements,
      `${version}: combat source persists, aggregate belongs to calculated copy`);
      const continuations = state.execution.invocations.filter(call =>
        call.routine === 'modern.recalculate.firstLoop').slice(1);
      assert(continuations.every(call => call.arguments.com === true && call.arguments.tax === -1
        && call.arguments.tap === -1 && call.arguments.tay === -1),
      `${version}: combat recalc arguments retain the sourced full-pass call`);
    } else {
      assert(!state.persistent.enchantments && (current.enchantments & 0x0600) === 0x0600,
        `${version}: elemental cast writes battle carrier without changing permanent source`);
    }
    for (const key of ['resistElements', 'elementalArmor']) {
      const mask = key === 'resistElements' ? 0x0200 : 0x0400;
      const field = key === 'resistElements' ? 'EncResistElements' : 'EncElementalArmor';
      const fresh = ctx.createCastState(version, program.prepare(supplied));
      program.initialize(fresh);
      const read = (record, name) => ctx.requiredCastField(fresh[record], name, record);
      const request = requests.find(request => request.key === key);
      const handler = program.handlers[key];
      if (modern) {
        const permanent = fresh.persistent.units[0];
        permanent.EnchantmentFlags[field] = true;
        fresh.calculated.units[0].ItemEnchantmentFlags[field] = true;
        assert(handler.admit(fresh, request, read).admitted,
          `${version}/${key}: aggregate and item presence do not occupy a cast carrier`);
        for (const carrier of ['OverlandEnchantmentFlags', 'CombatEnchantmentFlags']) {
          permanent[carrier][field] = true;
          assert(!handler.admit(fresh, request, read).admitted,
            `${version}/${key}: ${carrier} refuses the same cast`);
          permanent[carrier][field] = false;
        }
        fresh.external.target = 81;
        assertEqual(handler.admit(fresh, request, read).admitted, key !== 'resistElements',
          `${version}/${key}: slot-81 refusal is spell-specific, not a Golem template test`);
        fresh.external.target = 1;
        fresh.calculated.units[0].owner = 1;
      } else {
        for (const [record, carrier] of [[fresh.persistent, 'enchantments'],
          [fresh.calculated, 'item_enchantments'], [fresh.calculated, 'enchantments']]) {
          record[carrier] |= mask;
          assert(!handler.admit(fresh, request, read).admitted,
            `${version}/${key}: ${carrier} participates in the current union`);
          record[carrier] &= ~mask;
        }
        fresh.persistent.enchantments |= mask;
        const published = program.publish(fresh, supplied);
        assert(published.abilities[key], `${version}/${key}: permanent source alone reaches final reader`);
        fresh.persistent.enchantments &= ~mask;
        fresh.calculated.controller_idx = 1;
      }
      assert(!handler.admit(fresh, request, read).admitted,
        `${version}/${key}: current ownership refuses an enemy target`);
    }
  }
  for (const fantastic of [false, true]) {
    const supplied = baseUnitInput({ version: 'com2_warlord_1.5.12.9',
      identity: { templateId: 50, baseRace: 'Nature', baseFantastic: fantastic },
      markedAbilities: { resistElements: true, elementalArmor: true,
        lavaSmelterResistElements: true, lavaSmelterElementalArmor: true } });
    const program = ctx.buildUnitCastProgram(supplied.version);
    const result = ctx.deriveUnitStats(supplied);
    assertEqual(result.castExecution.mode, 'cast', 'both elemental training producers join the complete closure');
    const state = ctx.createCastState(supplied.version, program.prepare(supplied));
    ctx.executeCastRequests(state, program, ctx.unitCastRequests(supplied));
    const base = state.persistent.units[0];
    assertEqual(!!base.EnchantmentFlags.EncResistElements, !fantastic,
      'Lava Smelter retains its permanent Fantastic predicate');
    assert(base.CombatEnchantmentFlags.EncResistElements && base.CombatEnchantmentFlags.EncElementalArmor,
      'permanent Lava Smelter aggregate does not refuse either modern combat-source request');
    base.CombatEnchantmentFlags = {};
    ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
    const published = program.publish(state, supplied);
    assertEqual(!!published.abilities.resistElements, !fantastic,
      'fresh copy removes removed cast protection and preserves eligible training aggregate');
  }
  // F251.3: intrinsic producer timing, source record choice and refused-request
  // structure cannot be distinguished by equal public damage moments.
  for (const version of ['com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const modern = version.startsWith('com2');
    const warlord = version === 'com2_warlord_1.5.12.9';
    const innate = { deathImmunity: true, poisonImmunity: true, fireImmunity: true,
      coldImmunity: true, stoningImmunity: true,
      ...(warlord ? { mechanical: true } : {}) };
    const supplied = baseUnitInput({ version,
      identity: { templateId: 81, baseRace: modern ? 'Dwarf' : 'Dwarven', baseFantastic: false },
      innateAbilities: innate, ...(warlord ? { hitChance: 10, toBlkMod: 10 } : {}),
      markedAbilities: { resistElements: true, elementalArmor: true } });
    const initial = ctx.deriveUnitStats({ ...supplied, markedAbilities: {} });
    assertEqual(initial.castExecution.mode, 'cast', `${version}: Golem without a cast uses native initialization`);
    assert(initial.abilities.resistElements && !initial.abilities.elementalArmor,
      `${version}: initialization publishes the intrinsic item source without inventing a cast`);
    assertEqual(initial.castExecution.admissions.length, 0, `${version}: intrinsic grant is not an attempted effect`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(supplied));
    const requests = ctx.unitCastRequests(supplied);
    const observations = [];
    const routine = program.routines[modern ? 'modern.recalculate.firstLoop' : 'dos.constructor.toMask'];
    const steps = routine.steps;
    routine.steps = (...args) => steps(...args).map(step => step.id !== 'golem:resistElements' ? step : {
      ...step, apply: (u, runCtx) => {
        observations.push({ aggregateBefore: modern && !!u.EnchantmentFlags.EncResistElements });
        step.apply(u, runCtx);
        observations[observations.length - 1].aggregateAfter = modern && !!u.EnchantmentFlags.EncResistElements;
      },
    });
    ctx.executeCastRequests(state, program, [...requests, { ...requests[0], id: 'golem:repeat' }]);
    assertEqual(state.events.filter(e => e.kind === 'admission').map(e => e.admitted).join(','),
      modern ? 'true,true,false' : 'false,true,false',
      `${version}: native item occupancy and independent Armor admission retain the version's own rule`);
    const count = modern ? 3 : 2;
    assertEqual(observations.length, count, `${version}: each actual recalculation reuses the intrinsic source step`);
    assertEqual(state.execution.invocations.filter(call => call.routine ===
      (modern ? 'modern.recalculate.firstLoop' : 'dos.constructor.toMask')).length, count,
    `${version}: refused requests do not invoke an admitted continuation`);
    const current = modern ? state.calculated.units[0] : state.calculated;
    const permanent = modern ? state.persistent.units[0] : state.persistent;
    for (const key of Object.keys(innate)) assert(current[key] && permanent[key],
      `${version}: static innate ${key} survives initialization and every admitted continuation`);
    if (modern) {
      assert(!observations[0].aggregateBefore && !observations[0].aggregateAfter,
        `${version}: first Golem item write does not remerge the aggregate before UnitCalcPre`);
      assert(current.ItemEnchantmentFlags.EncResistElements && current.EnchantmentFlags.EncResistElements,
        `${version}: late merge exposes intrinsic protection to combat readers`);
      assert(!permanent.ItemEnchantmentFlags.EncResistElements && !permanent.EnchantmentFlags.EncResistElements,
        `${version}: calculated intrinsic grant never becomes a permanent item/aggregate flag`);
      permanent.CombatEnchantmentFlags = {};
      ctx.runModernRecalculation(state, program.routines, { com: true, tap: -1, tax: -1, tay: -1 });
      const published = program.publish(state, supplied);
      assert(published.abilities.resistElements && !published.abilities.elementalArmor,
        `${version}: removing cast carriers leaves intrinsic protection after a fresh copy`);
    } else {
      assert((current.item_enchantments & 0x0200) && !(current.enchantments & 0x0200)
        && (current.enchantments & 0x0400) && !permanent.enchantments,
      `${version}: refused Resist stays item-only while admitted Armor stays battle-only`);
      const call = state.execution.invocations.find(call => call.routine === 'dos.constructor.toMask');
      const trace = state.executionTrace.materialize().filter(e => e.invocation?.id === call.id);
      const grantIndex = trace.findIndex(e => e.id === 'golem:resistElements');
      const baseIndex = trace.findIndex(e => e.id === 'constructorBase');
      assert(grantIndex >= 0 && baseIndex >= 0 && grantIndex < baseIndex,
      'CoM1: item grant precedes constructor base reads');
      current.item_enchantments |= 0x80;
      ctx.runDosConstructor(state, program.routines);
      assert((current.item_enchantments & 0x0200) && !(current.item_enchantments & 0x80),
        'CoM1: constructor Land Link clear retains intrinsic protection');
      for (const [type, alias, expected] of [[81, 50, true], [50, 81, false]]) {
        const fresh = ctx.createCastState(version, program.prepare(supplied));
        fresh.persistent.type = type; fresh.persistent.unittype = alias;
        program.initialize(fresh);
        assertEqual(!!(fresh.calculated.item_enchantments & 0x0200), expected,
          'CoM1: intrinsic constructor reads permanent.type, not unittype projection');
      }
    }
    if (warlord) {
      const contradictory = ctx.deriveUnitStats({ ...supplied,
        innateAbilities: { ...innate, clergy: true } });
      assertEqual(contradictory.castExecution.mode, 'flat',
        'Warlord: conflicting Mechanical/Clergy values cannot qualify one native Custom19 scalar');
      assert(contradictory.castExecution.qualification.cells.some(cell =>
        cell.status === 'unresolved' && cell.reason.includes('Custom19')),
      'Warlord: the execution ledger names the conflicting native field');
    }
    // The key here only has to be one this executor has not migrated, so that the run falls back.
    // It was `ironSkin` until C09.a.D migrated it, `lionheart` until C09.b did, and `animated`
    // until C05.a did — each pick outliving its predecessor by one batch, because each was itself
    // the next queued row's subject. `wraithForm` is the replacement, and it is chosen to break
    // that pattern rather than continue it.
    //
    // It qualifies on the three mechanical counts: no `<phase>:wraithForm:cast` row in
    // `STEP_VERSION_SCOPES` — the table that scopes cast steps, and the one this row's own
    // `'buffs:animated:cast': SCOPE_COM_PLUS` went into. `COMBAT_VERSION_SCOPES` holds only
    // `resolution:*` ids (`steps.js`), so a cast row there would be vacuously absent and would
    // discriminate nothing. Then no `UNIT_ENCHANTMENT_FIELDS` entry, and an `ABILITY_KEY_ORIGINS`
    // `buffs` row on all five builds whose producers are still prose (`cast:Wraith Form writes
    // its flag on the unit`). It is offered on CoM 1 and both modern builds, which is what this
    // loop needs.
    //
    // **The reason it is the pick rather than one of the other seven** is that it is the furthest
    // from migration of them: the eight keys that pass those counts today are `bloodLust`
    // (C06, priority 80/81), the three Chaos Channels flags (C04, 69/100), `focusMagic` (C10.b,
    // 75/76), `mysticSurge` (C10.d, 79/103), `holyWeapon` (the pilot, already named throughout
    // `cast_execution.js`, so it does not fall back at all) and `wraithForm` — F299, priority
    // **246**. Queue distance is the *whole* of the reason. F299 gives no second one, and read
    // carefully it argues the other way: the absences it lists — no `c:wraithForm`, no
    // `DOS_SPECIALS_FLAGS` entry, no scope row, no manifest position, no PROVENANCE anchor — are
    // the calculator's current state, which is the defect F299 exists to fix, and the row then
    // supplies the evidence *for* a carrier (`EncWraithForm` = 47, `spells.ini` [168] group 1 with
    // `CastingLocation=0` in both modern builds). Both of its "two things make this its own row"
    // clauses begin from Wraith Form having one. So it has better carrier evidence than most
    // unmigrated keys and will likely acquire `buffs:wraithForm:cast`; whoever closes F299 must
    // **move** this line, not merely re-check it.
    const fallback = ctx.deriveUnitStats({ ...supplied, markedAbilities: { ...supplied.markedAbilities, wraithForm: true } });
    assertEqual(fallback.castExecution.mode, 'flat', `${version}: unmigrated extra effect keeps the whole run flat`);
    assert(fallback.castExecution.qualification.cells.some(cell => cell.status === 'unresolved'),
      `${version}: fallback retains an explicit outstanding-coverage ledger`);
  }
  const sanctifyInput = baseUnitInput({ version: 'com2_warlord_1.5.12.9',
    identity: { templateId: 50, baseRace: 'High Men', baseFantastic: false },
    innateAbilities: { clergy: true }, markedAbilities: { sanctify: true, holyWeapon: true } });
  const sanctifyProgram = ctx.buildUnitCastProgram(sanctifyInput.version);
  const sanctifyState = ctx.createCastState(sanctifyInput.version, sanctifyProgram.prepare(sanctifyInput));
  const sanctifyRequests = ctx.unitCastRequests(sanctifyInput);
  assertEqual(sanctifyRequests.map(request => request.context).join(','), 'overland,combat',
    'fresh combat composition orders overland Sanctify before combat Holy Weapon');
  assert(!sanctifyState.persistent.units[0].EnchantmentFlags.EncSanctify
    && !sanctifyState.persistent.units[0].OverlandEnchantmentFlags.EncSanctify,
    'selected Sanctify is absent from both fresh record carriers');
  ctx.executeCastRequests(sanctifyState, sanctifyProgram, [sanctifyRequests[0],
    { ...sanctifyRequests[0], id: 'sanctify:duplicate' }, sanctifyRequests[1]]);
  const sanctifyAdmissions = sanctifyState.events.filter(event => event.kind === 'admission');
  assertEqual(sanctifyAdmissions.map(event => event.admitted).join(','), 'true,false,true',
    'duplicate cast sees the overland carrier; Holy Weapon sees permanent non-Fantastic');
  assert(sanctifyAdmissions[0].reads.some(read => read.record === 'template' && read.field === 'spells'),
    'Sanctify admission records its runtime spell definition read');
  const sanctifyBase = sanctifyState.persistent.units[0];
  assert(sanctifyBase.OverlandEnchantmentFlags.EncSanctify
    && !sanctifyBase.CombatEnchantmentFlags.EncSanctify
    && !sanctifyBase.EnchantmentFlags.EncSanctify,
    'admitted Sanctify writes only its permanent overland source layer');
  assert(!sanctifyBase.fantastic && sanctifyState.calculated.units[0].fantastic,
    'clergy Fantastic remains calculated; permanent admission identity is retained');
  assert(sanctifyState.trace.filter(event => event.id === 'baseCopy')
    .every(event => event.boundary), 'native reset/copy calls carry the hover boundary marker');
  for (const castCarrier of [false, true]) {
    const presenceProgram = ctx.buildUnitCastProgram(sanctifyInput.version);
    const presenceState = ctx.createCastState(sanctifyInput.version, presenceProgram.prepare(sanctifyInput));
    presenceState.persistent.units[0].EnchantmentFlags.EncSanctify = true;
    if (castCarrier) {
      presenceState.persistent.units[0].CombatEnchantmentFlags.EncSanctify = true;
      presenceState.persistent.units[0].owner = 1;
    }
    ctx.executeCastRequests(presenceState, presenceProgram, [sanctifyRequests[0]]);
    const admission = presenceState.events.find(event => event.kind === 'admission');
    assertEqual(admission.admitted, !castCarrier,
      'aggregate training presence does not refuse Sanctify; a combat carrier does');
    if (castCarrier) assert(admission.reason.includes('already occupies'),
      'duplicate-carrier result replaces the earlier foreign-owner error');
  }
  const sanctifyCalls = sanctifyState.execution.invocations;
  assert(!sanctifyCalls.some(call => call.requestId === 'sanctify:duplicate'),
    'refused Sanctify enters neither initializer, common prefix, store nor continuation');
  const passCalls = sanctifyCalls.filter(call => call.routine === 'modern.recalculate.firstLoop');
  assertEqual(passCalls.map(call => call.arguments.com).join(','), 'false,false,false,true,true',
    'initial overland, admitted local, post-OLSpell drowning, combat entry and combat cast passes');
  assertEqual(JSON.stringify([passCalls[1].arguments.tap, passCalls[1].arguments.tax,
    passCalls[1].arguments.tay]), '[1,1,1]', 'overland continuation passes the sourced template coordinates');
  const scriptCall = sanctifyCalls.find(call => call.routine === 'modern.overland.script');
  assert(sanctifyCalls.indexOf(scriptCall) > sanctifyCalls.indexOf(passCalls[1])
    && sanctifyCalls.indexOf(scriptCall) < sanctifyCalls.indexOf(passCalls[2]),
    'OLSpell follows the local recalc and precedes the Checkfordrowning recalc');
  assertEqual(JSON.stringify([passCalls[2].arguments.com, passCalls[2].arguments.tap,
    passCalls[2].arguments.tax, passCalls[2].arguments.tay]), '[false,-1,-1,-1]',
    'Checkfordrowning invokes an overland pass without a location filter');
  assertEqual(passCalls[2].requestId, sanctifyRequests[0].id,
    'the post-script pass belongs to the admitted Sanctify continuation');
  assertEqual(passCalls[2].recordReads.external.isCombat, false,
    'the post-script pass does not establish the later combat context');
  const cleanupNames = ['modern.overland.checkForDrowning.entry',
    'modern.overland.checkForDrowning.survivalBoundary', 'modern.overland.refreshUnitsOnMapStatus',
    'modern.overland.recalculateVisibility', 'modern.overland.resetAllCityData'];
  const cleanupCalls = sanctifyCalls.filter(call => cleanupNames.includes(call.routine));
  assertEqual(cleanupCalls.map(call => call.routine).join(','), cleanupNames.join(','),
    'post-script cleanup intervals retain their source order once per admitted request');
  assert(sanctifyCalls.indexOf(cleanupCalls[0]) < sanctifyCalls.indexOf(passCalls[2])
    && sanctifyCalls.indexOf(cleanupCalls[1]) > sanctifyCalls.indexOf(passCalls[2])
    && sanctifyCalls.indexOf(cleanupCalls[4]) < sanctifyCalls.indexOf(passCalls[3]),
    'the real drowning recalc is inside its cleanup interval before combat context preparation');
  assertEqual(cleanupCalls[2].arguments.ownerset, true, 'map refresh preserves the native ownerset argument');
  const externalScope = ctx.selectUnitCastExecution(sanctifyInput).qualification()
    .cells.find(cell => cell.key === 'externalScope');
  assert(externalScope.scope.includes('unchanged survival environment')
    && externalScope.evidence.endsWith('#cleanup-and-world-validity-boundary'),
    'qualified ledger states its conditional world boundary instead of inventing map inputs');
  const overlandIds = new Set(passCalls.filter(call => !call.arguments.com).map(call => call.id));
  const overlandWrites = sanctifyState.trace.filter(event => overlandIds.has(event.occurrence?.invocationId));
  assert(overlandWrites.some(event => event.id === 'sanctify:lateRace'),
    'late Life correction executes on the overland pass');
  assert(!overlandWrites.some(event => event.id === 'sanctify' || event.id === 'sanctify:fantastic'),
    'overland context skips both combat-only early writes');
  assert(sanctifyState.external.isCombat && sanctifyBase.incombat,
    'global and unit combat context are represented separately at publication');
  // Uncovered combinations still run the flat chain once, with positioned source layers.
  const flatSanctify = ctx.deriveUnitStats({ ...sanctifyInput,
    markedAbilities: { sanctify: true, animated: true } });
  // C04.M migrated Chaos Channels, the uncovered key this check used to state; modern Animate
  // Dead has no handler (C05.c.M is blocked on its unlocated writer), so it stands in.
  assertEqual(flatSanctify.castExecution.mode, 'flat', 'modern Animate Dead remains an uncovered complete domain');
  const flatStore = flatSanctify.statTrace.find(event => event.id === 'sanctify:overlandSource');
  const flatConsumer = flatSanctify.statTrace.find(event => event.id === 'sanctify');
  assert(flatStore && flatConsumer && flatStore.traceOrder < flatConsumer.traceOrder,
    'fallback executes the shared native source store before its record-only consumer');
  const trainingSanctify = ctx.deriveUnitStats({ ...sanctifyInput,
    identity: { templateId:108, baseRace:'High Men', baseFantastic:false },
    markedAbilities: { sanctaBasilica: true } });
  // T02 qualifies the Basilica domain: a nonhero High Men card whose type arm is read off the
  // permanent type id runs native, and the training write still invents no cast.
  assertEqual(trainingSanctify.castExecution.mode, 'cast', 'T02: the Basilica creation domain qualifies');
  // A qualified run's writes are its execution trace; `statTrace` is the flat path's.
  const appliedWrites = derived => (derived.castExecution.mode === 'cast'
    ? derived.statExecutionTrace.filter(event => event.status === 'applied') : derived.statTrace);
  assert(appliedWrites(trainingSanctify).some(event => event.id === 'sanctaBasilica:monksSanctify'
      && event.destination === 'BaseUnits[0]')
    && !appliedWrites(trainingSanctify).some(event => event.id === 'sanctify:overlandSource'),
    'training source writes the base aggregate carrier without inventing a cast');
  // The native training writes are separate from cast source layers and precede baseCopy.
  for (const [type, suffixes] of [[108, ['monksSanctify', 'monksExorcise']],
    [231, ['inquisitorsSanctify', 'inquisitorsExorcise']], [111, ['crusadersLucky']],
    [113, ['paladinsMagicImmunity']]]) {
    const supplied = { ...sanctifyInput, name: 'Unrelated display name',
      identity: { templateId: type, baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { sanctaBasilica: true } };
    const derived = ctx.deriveUnitStats(supplied);
    assertEqual(derived.castExecution.mode, 'cast', `T02: Basilica ${type} qualifies`);
    const writes = appliedWrites(derived).filter(e => e.phase === 'training'
      && e.id.startsWith('sanctaBasilica'));
    assertEqual(writes.map(e => e.id).join(','),
      ['sanctaBasilica', ...suffixes.map(key => `sanctaBasilica:${key}`)].join(','),
      `Basilica ${type}: source order is resistance then its exact atomic branch`);
    assertEqual(writes.some(e => /Sanctify$/.test(e.id)), type === 108 || type === 231,
      `Basilica ${type}: only Monks/Inquisitors own a training Sanctify source`);
    assertEqual(derived.unitType, type === 108 || type === 231 ? 'fantastic_life' : 'normal',
      `Basilica ${type}: clergy conversion is not granted to Crusaders/Paladins`);
    assert(!appliedWrites(derived).some(e => e.id === 'sanctify:overlandSource'),
      `Basilica ${type}: training cannot invent a cast`);
  }
  const bothSources = ctx.deriveUnitStats({ ...sanctifyInput,
    identity: { templateId:108, baseRace:'High Men', baseFantastic:false },
    markedAbilities: { sanctaBasilica:true, sanctify:true } });
  // T02 x C12.M: the creation write lands on the permanent aggregate, the cast on its overland
  // source layer, whose emptiness is what the group-1 admission reads; the pair runs native.
  assertEqual(bothSources.castExecution.mode, 'cast', 'T02: Basilica with selected Sanctify qualifies');
  const trainingSource = appliedWrites(bothSources).find(e => e.id === 'sanctaBasilica:monksSanctify');
  const castSource = appliedWrites(bothSources).find(e => e.id === 'sanctify:overlandSource');
  assert(trainingSource && castSource && trainingSource.traceOrder < castSource.traceOrder,
    'training and selected Sanctify retain independent, ordered carrier writes');
  // Pillar's selected landed outcome is a training write after faith resistance.
  for (const [innate, basilica] of [[false,false],[true,false],[false,true]]) {
    const pillar = ctx.deriveUnitStats({ ...sanctifyInput,
      identity: {templateId:111,baseRace:'High Men',baseFantastic:false},
      innateAbilities: innate ? {lucky:true} : {},
      markedAbilities: {pillarOfFaithLucky:true,pillarOfFaithRes:2,...(basilica?{sanctaBasilica:true}:{})} });
    const lucky = appliedWrites(pillar).find(e=>e.id==='pillarOfFaith:lucky');
    const faith = appliedWrites(pillar).find(e=>e.id==='pillarOfFaith');
    assertEqual(!!lucky,!innate && !basilica,
      'Pillar writes Lucky only when prior permanent state does not already carry it');
    if (lucky) assert(faith && faith.traceOrder < lucky.traceOrder,
      'Pillar faith resistance precedes its Lucky grant in the emitted execution trace');
    // T02 closes the Pillar creation block's dependencies for a nonhero, non-Fantastic card.
    assertEqual(pillar.castExecution.mode,'cast', 'T02: the Pillar creation domain qualifies');
  }
  const damagedSanctify = ctx.deriveUnitStats({ ...sanctifyInput, hp: 5, dmg: 1 });
  assertEqual(damagedSanctify.castExecution.mode, 'cast', 'living supplied regular damage joins the qualified domain');
  assert(damagedSanctify.statInvocations.filter(call => call.routine === 'modern.recalculate.secondLoop')
    .every(call => call.recordReads.persistent.units[0].Totaldamage === 1
      && call.recordReads.persistent.units[0].Overdamage === 0),
    'supplied regular damage and sourced zero deferred damage are retained at each second-loop boundary');
  const rustSequenceInput = baseUnitInput({ version: 'com2_warlord_1.5.12.9',
    identity: { templateId: null, baseRace: 'High Men', baseFantastic: false },
    markedAbilities: { spiritLink: true, destiny: true, rust: true } });
  const rustSequence = ctx.deriveUnitStats(rustSequenceInput);
  assertEqual(rustSequence.castExecution.mode, 'cast',
    'Spirit Link, Apotheosis and Rust execute through the qualified structural path');
  const rustAdmissions = rustSequence.castExecution.admissions.filter(event => event.kind === 'admission');
  assertEqual(rustAdmissions.map(event => `${event.requestId.split(':')[1]}:${event.admitted}`).join(','),
    'spiritLink:true,destiny:true,rust:true', 'Warlord requests retain their assumed cast order');
  const rustAdmission = rustAdmissions[2];
  assertEqual(rustAdmission.reads.length, 3,
    'Rust makes one calculated target read plus runtime-definition and enemy-caster reads');
  assertEqual(rustAdmission.reads[0].record, 'calculated', 'Rust targets the calculated record');
  assertEqual(rustAdmission.reads[0].value[0].fantastic, false,
    'Spirit Link late clear leaves the calculated record non-Fantastic after Apotheosis reasserts permanent Fantastic');
  assert(rustSequence.statTrace.some(event => event.id === 'rust'),
    'one admitted Rust carrier drives the native region-d arithmetic');
  const rustApplication = rustSequence.castExecution.admissions.find(event =>
    event.kind === 'application' && event.requestId === rustAdmission.requestId);
  assert(rustApplication && rustApplication.changed,
    'admitted Rust writes its native combat-source carrier before recalculation');
  assertEqual(rustSequence.abilities.rust, true,
    'final publication reads admitted EncRust from the recalculated native aggregate');
  const clearInput = baseUnitInput({ version: 'com2_warlord_1.5.12.9',
    identity: { templateId: null, baseRace: 'High Men', baseFantastic: false },
    markedAbilities: { rust: true } });
  const clearProgram = ctx.buildUnitCastProgram(clearInput.version);
  const clearState = ctx.createCastState(clearInput.version, clearProgram.prepare(clearInput));
  const permanent = clearState.persistent.units[0];
  const flags = ['EncMagic', 'EncMithril', 'EncAdamant', 'EncOrihalcon',
    'EncTransmuteEquipment', 'EncResistElements', 'EncElementalArmor',
    'EncFlameBlade', 'EncGuardianWind'];
  for (const flag of flags) permanent.EnchantmentFlags[flag] = true;
  permanent.weaponMaterial = 'adamantium';
  permanent.armorMaterial = 'orihalcon';
  permanent.CombatEnchantmentFlags.EncFlameBlade = true;
  permanent.CombatEnchantmentFlags.EncGuardianWind = true;
  permanent.ItemEnchantmentFlags.EncResistElements = true;
  permanent.ItemEnchantmentFlags.EncElementalArmor = true;
  permanent.missileImmunity = true;
  ctx.executeCastRequests(clearState, clearProgram, ctx.unitCastRequests(clearInput));
  const rustScriptCall = clearState.execution.invocations.find(call =>
    call.routine === 'modern.cast.script' && call.requestId.endsWith(':rust:0'));
  assert(rustScriptCall, 'admitted Rust enters the COSpell script projection before recalculation');
  const clears = clearState.trace.filter(event => event.occurrence?.invocationId === rustScriptCall.id);
  assertEqual(clears.map(event => event.id.replace('rust:clear:', '')).join(','), flags.join(','),
    'Rust exposes the nine permanent flag clears in source order under one script invocation');
  assert(clears.every(event => event.destination === 'BaseUnits[0]'),
    'every Rust clear owns the permanent aggregate record');
  assert(flags.every(flag => !permanent.EnchantmentFlags[flag]),
    'all nine permanent aggregate flags are absent after the Rust script');
  assertEqual(`${permanent.weaponMaterial},${permanent.armorMaterial}`, 'normal,normal',
    'material scalar projections clear beside their matching native flags');
  assert(!clears[0].changes.weaponMaterial && !clears[1].changes.weaponMaterial
    && clears[2].changes.weaponMaterial.from === 'adamantium'
    && clears[2].changes.weaponMaterial.to === 'normal',
    'Adamant clears the adamantium scalar at its own native occurrence, not an earlier material store');
  assert(clears[3].changes.armorMaterial.from === 'orihalcon'
    && clears[3].changes.armorMaterial.to === 'normal',
    'Orihalcon clears the armor scalar at its matching native occurrence');
  assert(permanent.missileImmunity,
    'the Rust script leaves the permanent innate Missile Immunity field untouched');
  const afterRust = clearState.calculated.units[0];
  assert(afterRust.EnchantmentFlags.EncFlameBlade && afterRust.EnchantmentFlags.EncGuardianWind,
    'combat Flame Blade and Guardian Wind carriers survive the permanent clears and re-merge');
  assert(afterRust.EnchantmentFlags.EncResistElements && afterRust.EnchantmentFlags.EncElementalArmor,
    'item elemental carriers survive the permanent clears and re-merge');
  assert(!afterRust.EnchantmentFlags.EncTransmuteEquipment,
    'a cleared permanent flag with no surviving carrier stays absent after recalculation');
  const apotheosisCalls = rustSequence.statInvocations.filter(call =>
    call.requestId === rustAdmissions[1].requestId && call.routine === 'modern.recalculate.firstLoop');
  assertEqual(apotheosisCalls.length, 3,
    'Apotheosis keeps slot 229 extra local, shared local and cleanup recalculations distinct');
  const removalInput = { ...rustSequenceInput, level: 'elite' };
  const rustProgram = ctx.buildUnitCastProgram(rustSequenceInput.version);
  const rustState = ctx.createCastState(rustSequenceInput.version, rustProgram.prepare(removalInput));
  rustState.persistent.units[0].experience = 20;
  const rustRequests = ctx.unitCastRequests(rustSequenceInput);
  ctx.executeCastRequests(rustState, rustProgram, rustRequests.slice(0, 2));
  const removeCallIds = new Set(rustState.execution.invocations.filter(call =>
    call.routine === 'apotheosis.removeNormalUnitEffects').map(call => call.id));
  const removeWrites = rustState.trace.filter(event => removeCallIds.has(event.occurrence?.invocationId));
  assertEqual(removeWrites.length, 14, 'RemoveNormalUnitEffects exposes twelve flag stores, experience zero and level one');
  const clergyRust = ctx.deriveUnitStats(baseUnitInput({ version: 'com2_warlord_1.5.12.9',
    identity: { templateId: 50, baseRace: 'High Men', baseFantastic: false },
    innateAbilities: { clergy: true }, markedAbilities: { sanctify: true, rust: true } }));
  const clergyRustAdmission = clergyRust.castExecution.admissions.filter(event => event.kind === 'admission')[1];
  assert(!clergyRustAdmission.admitted && clergyRustAdmission.reads[0].value[0].fantastic,
    'Sanctify clergy Fantastic is visible to Rust on the calculated record and refuses the curse');
  assertEqual(clergyRust.abilities.rust, false,
    'a refused Rust request publishes no Rust ability from the final calculated record');
  assert(!clergyRust.statTrace.some(event => event.id === 'rust'),
    'the native melee reader ignores the bare requested key after refusal');
  const unsupportedRust = ctx.deriveUnitStats({ ...rustSequenceInput,
    // Chaos Channels Flight stood here until C04.M migrated it; modern Animate Dead, whose writer
    // is unlocated (C05.c.M), is the identity-producing key still without a handler.
    markedAbilities: { rust: true, animated: true } });
  assertEqual(unsupportedRust.castExecution.mode, 'flat',
    'unmigrated identity-producing combinations retain explicit whole-run fallback');
  assertEqual(unsupportedRust.abilities.rust, true,
    'whole-run flat fallback retains its explicit marked-Rust publication approximation');
  // Exercise the public preset-to-card projection, but leave all numeric expectations to
  // the preset runner. A green numeric fixture must not conceal whole-run fallback.
  const presetContext = require('../calculator_sources').loadPresetContext();
  const rustFixtureModes = require('vm').runInContext(`[
    'rustCalculatedAdmissionAfterSpiritLinkApotheosisWarlord',
    'rustRefusedBySanctifiedClergyCalculatedFantasticWarlord'
  ].map(key => {
    const card = presetToCardState(key, PRESETS[key]);
    return deriveUnitStats(cardStateToDerivationInput(card.a, card.globals)).castExecution.mode;
  })`, presetContext);
  assertEqual(rustFixtureModes.join(','), 'cast,cast',
    'both calculated-record numeric witnesses reach the qualified executor from card state');
  const projected = require('vm').runInContext(`Object.entries(PRESETS)
    .filter(([key]) => key.startsWith('holyWeaponPilot'))
    .map(([key, preset]) => {
      const card = presetToCardState(key, preset);
      const input = cardStateToDerivationInput(card.a, card.globals);
      const execution = deriveUnitStats(input).castExecution;
      return { key, mode: execution.mode,
        admitted: execution.admissions.find(event => event.kind === 'admission').admitted };
    })`, presetContext);
  assertEqual(projected.length, 10, 'all five versions carry admitted/refused pilot fixtures');
  for (const fixture of projected) {
    assertEqual(fixture.mode, 'cast', `${fixture.key}: actual card input executes the pilot`);
    assertEqual(fixture.admitted, fixture.key.endsWith('Admitted'),
      `${fixture.key}: actual card input reaches the expected source gate`);
  }
  const sanctifyFixtures = require('vm').runInContext(`Object.entries(PRESETS)
    .filter(([key]) => key.startsWith('sanctifyOverland'))
    .map(([key, preset]) => {
      const card = presetToCardState(key, preset);
      const result = deriveUnitStats(cardStateToDerivationInput(card.a, card.globals));
      return { key, mode: result.castExecution.mode, present: result.abilities.sanctify,
        admitted: result.castExecution.admissions.find(event => event.kind === 'admission')?.admitted,
        trace: result.statTrace.filter(event => event.id.startsWith('sanctify'))
          .every(event => !!event.occurrence?.invocationId) };
    })`, presetContext);
  assertEqual(sanctifyFixtures.length, 2, 'both overland numeric fixtures exercise the actual card input path');
  for (const fixture of sanctifyFixtures) {
    assertEqual(fixture.mode, 'cast', `${fixture.key}: numeric success cannot conceal whole-run fallback`);
    assert(fixture.admitted && fixture.present, `${fixture.key}: published presence follows admitted record state`);
    assert(fixture.trace, `${fixture.key}: published modifier events identify their actual invocation`);
  }
  const pilot = { ...program, requiredRoutines: ['store', 'recalc'],
    prepare: () => ({ template: {}, persistent: { flags: { first: false, locked: false }, stores: 0 },
      calculated: { temporary: 0 }, external: { recalculations: 0 } }),
    handlers: { holyWeapon: program.handlers.first }, publish: live => ({ stores: live.persistent.stores }),
    coverage: Object.fromEntries(ctx.castInputCells(input).map(cell => [cell.key,
      { implemented: true, evidence: 'synthetic structural probe, not a production qualification' }])),
  };
  const qualified = ctx.qualifyCastProgram(input, pilot);
  assertEqual(qualified.mode, 'cast', 'complete synthetic program can enter the executor');
  const result = ctx.executeQualifiedUnitCasts(input, { program: pilot, qualification: () => qualified });
  assertEqual(result.stores, 1, 'qualified program publishes one admitted application');
  assertEqual(result.statInvocations.length, result.castExecution.invocations.length,
    'cast result preserves the public invocation interface');
  assertEqual(result.statExecutionTrace.length, result.castExecution.executionTrace.length,
    'cast result preserves the public complete trace interface');
  const request = ctx.unitCastRequests(input)[0];
  assertEqual(request.key, 'holyWeapon', 'pilot requests come from marked source');
  input.markedAbilities = {};
  input.innateAbilities = { holyWeapon: true };
  assertEqual(ctx.unitCastRequests(input).length, 0, 'innate Holy Weapon is not a cast request');
}

// Persistent clear targets and calculated ability fields must stay independently mutable.
function runRustPresenceChecks(ctx) {
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const modern = version.startsWith('com2');
    const record = modern ? { EnchantmentFlags: {}, CombatEnchantmentFlags: {}, missileImmunity: false }
      : { enchantments: 0, item_enchantments: 0, missileImmunity: false };
    for (const step of ctx.remainingRustTargetCastSteps(version, { guardianWind: true, flameBlade: true })) step.apply(record);
    assertEqual(record.missileImmunity, false, `${version}: a presence store does not write the innate ability`);
    if (modern) {
      assert(!record.EnchantmentFlags.EncGuardianWind && !record.EnchantmentFlags.EncFlameBlade,
        `${version}: combat presence leaves both permanent clear targets empty`);
      const current = { ...record, EnchantmentFlags: {} };
      ctx.mergeModernEnchantmentSources({ ...current, ItemEnchantmentFlags: {}, OverlandEnchantmentFlags: {} });
      assert(current.EnchantmentFlags.EncGuardianWind && current.EnchantmentFlags.EncFlameBlade,
        `${version}: recalculation merges both admitted combat carriers`);
    }
  }
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const input = baseUnitInput({ version, atk: 1, rtb: 2, rtbType: 'missile', hp: 10 });
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    state.persistent.enchantments = 0x100002;
    program.initialize(state);
    assertEqual(state.calculated.enchantments, 0, `${version}: constructor preserves distinct battle presence`);
    assertEqual(state.calculated.atk, version === 'com_6.08' ? 4 : 3,
      `${version}: the constructor's saved permanent Blade argument reaches melee`);
    assertEqual(state.calculated.rtb, 4, `${version}: the saved Blade argument reaches its ranged consumer`);
    assert(state.calculated.missileImmunity, `${version}: saved Guardian Wind argument reaches its ability consumer`);
    const published = program.publish(state, input);
    assertEqual(published.weapon, 'magic', `${version}: final weapon projection includes the permanent Blade carrier`);
  }
  const version = 'com2_warlord_1.5.12.9';
  // C11.M closed this combination. The adamantium+orihalcon pair fires
  // `training:transmuteEquipment:materialGrant`, and until this row its cell was unresolved, so
  // the whole run fell back to flat execution; the grant is now covered by its own `CreateUnit.CAS`
  // evidence and the pair qualifies, marked cast beside it.
  const materials = baseUnitInput({ version, weapon: 'adamantium', armor: 'orihalcon', markedAbilities: { holyWeapon: true } });
  const qualification = ctx.selectUnitCastExecution(materials).qualification();
  assertEqual(qualification.mode, 'cast', 'the Transmute Equipment material pair qualifies since C11.M');
  const materialCell = qualification.cells.find(cell => cell.producers?.includes('step:training:transmuteEquipment:materialGrant'));
  // `qualified` is the status `qualifyCastProgram` gives an implemented cell; the exclusion branch
  // keyed on this same producer would give `inapplicable`, so this discriminates the two.
  assert(materialCell && materialCell.status === 'qualified',
    'the material grant the pair fires is implemented rather than unresolved or called inactive');
  // The guard demonstrated here is the hero-constructor one, which is a *different* guard from
  // the inactive-producer predicate the row above used to rest on — that one is gone. The marked
  // cast rides along so the marked-cast-beside-materials path keeps a check of its own.
  const heroMaterials = ctx.selectUnitCastExecution(baseUnitInput({ version,
    identity: { version, templateId: 0, isHero: true, baseRace: 'High Men', baseFantastic: false },
    weapon: 'adamantium', armor: 'orihalcon',
    markedAbilities: { holyWeapon: true } })).qualification();
  assertEqual(heroMaterials.mode, 'flat',
    'a hero stays outside the domain on the hero-constructor guard, materials and mark alike');
  const glider = ctx.deriveUnitStats(baseUnitInput({ version,
    identity: { version, templateId: 360, isHero: false, baseRace: 'Goblin', baseFantastic: false } }));
  const writes = glider.statExecutionTrace.filter(event => event.id === 'guardianWind:enchantment'
    || event.id === 'guardianWind:permanent');
  assertEqual(writes.length, 2, 'permanent Guardian Wind retains both native consumer occurrences');
  assert(writes.every(event => event.status === 'applied' || event.status === 'unchanged'),
    'both the compiled consumer and Warlord permanent reassertion run');
  const state = ctx.createCastState(version, { template: {}, external: {},
    persistent: { units: [{ EnchantmentFlags: { EncTransmuteEquipment: false } }] },
    calculated: { units: [{ EnchantmentFlags: { EncTransmuteEquipment: false } }] } });
  const routines = { grant: { destination: 'Units[0]', record: live => live.calculated.units[0],
    steps: () => [{ id: 'presenceOwnership', phase: 'b', destination: 'BaseUnits[0]',
      writes: ['EnchantmentFlags'], recordValues: true,
      apply: u => { u.EnchantmentFlags.EncTransmuteEquipment = true; } }] } };
  ctx.invokeCastRoutine(state, routines, 'grant');
  assert(state.persistent.units[0].EnchantmentFlags.EncTransmuteEquipment,
    'a native BaseUnits destination writes the persistent record');
  assert(!state.calculated.units[0].EnchantmentFlags.EncTransmuteEquipment,
    'a persistent grant cannot silently write the calculated aggregate');
  const before = state.trace[0].changes.EnchantmentFlags.from;
  ctx.invokeCastRoutine(state, routines, 'grant');
  assertEqual(before.EncTransmuteEquipment, false, 'a repeated native write cannot mutate its earlier trace snapshot');
  assertEqual(state.execution.invocations.length, 2, 'an unchanged persistent write retains its second invocation');
  assertEqual(state.trace[0].destination, 'BaseUnits[0]', 'native ownership is published in the trace');
}


// F226.1 flags and call ownership are structural: category routing is F226.2.
function runCreateUndeadRecordChecks(ctx) {
  const versions = ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9'];
  for (const version of versions) {
    const input = baseUnitInput({ version, innateAbilities: { createUndead: true },
      markedAbilities: { holyWeapon: true },
      identity: { version, templateId: 2, isHero: false, baseRace: 'High Men', baseFantastic: false } });
    const alone = ctx.deriveUnitStats({ ...input, markedAbilities: {} });
    assertEqual(alone.castExecution.mode, 'cast', `${version}: innate flag alone selects native initialization`);
    assert(alone.abilities.createUndead, `${version}: native initial record publishes the flag`);
    assert(ctx.parseAbilitiesFromUnit({ abilities: ['Create Undead'] }).createUndead, `${version}: roster ability import recognizes the flag`);
    const result = ctx.deriveUnitStats(input);
    assert(result.abilities.createUndead, `${version}: native copy and repeated cast continuation preserve Create Undead`);
    assertEqual(result.castExecution.mode, 'cast', `${version}: innate flag qualifies without a synthetic cast request`);
    assert(!result.castExecution.admissions.some(event => event.key === 'createUndead'), `${version}: innate is not attempted as a cast`);
    assert(ctx.createUndeadReachesDamage({}, version), `${version}: no immunity permits category conversion`);
    assert(!ctx.createUndeadReachesDamage({ magicImmunity: true }, version), `${version}: Magic Immunity blocks conversion`);
    assertEqual(ctx.createUndeadReachesDamage({ deathImmunity: true }, version), version === 'mom_1.31', `${version}: Death Immunity split`);
    assert(ctx.createUndeadReachesDamage({ righteousness: true }, version), `${version}: Righteousness alone does not block conversion`);
    const vamp = ctx.deriveUnitStats(baseUnitInput({ version, markedAbilities: { vampirism: true } }));
    assertEqual(!!vamp.abilities.createUndead, version === 'com2_warlord_1.5.12.9', `${version}: Vampirism grants the calculated flag only in Warlord`);
    if (version === 'com2_warlord_1.5.12.9') {
      assertEqual(vamp.castExecution.mode, 'cast', 'C06.M.d qualifies the Vampirism closure');
      assert(vamp.statExecutionTrace.some(event => event.id === 'vampirism:createUndead' && event.status === 'applied'), 'zero attack strength still reaches the Vampirism flag write');
      const vampStore = vamp.statExecutionTrace.find(event => event.id === 'vampirism:undeadCast');
      assert(vampStore && vampStore.status === 'applied', 'Vampirism stores permanent Undead');
      const revenant = ctx.deriveUnitStats(baseUnitInput({ version, markedAbilities: { revenant: true } }));
      const revenantStore = revenant.statExecutionTrace.find(event => event.id === 'revenant:undeadCast');
      assert(revenantStore && revenantStore.status === 'applied', 'Revenant stores permanent Undead');
    }
  }
}

// G06.D/G06.M/G02.D: summon and DOS aura inputs enter the native schedule at their actual
// boundaries.  The DOS summon flag is external combat context; modern summon identity is a
// recalculation input; DOS side-max auras are marked external sources rather than record fields.
function runSummonAndAuraChecks(ctx) {
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    assert(!ctx.dosCombatSummonPredicateMatches(version, 50),
      `${version}: R6.2f summon predicate rejects arbitrary source type 50`);
  }
  for (const version of ['mom_1.31', 'mom_cp_1.60.00']) {
    const unsupportedInput = baseUnitInput({ version,
      identity: { version, templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { combatSummoned: true } });
    const unsupported = ctx.selectUnitCastExecution(unsupportedInput).qualification();
    assert(unsupported.mode === 'flat'
      && unsupported.cells.some(cell => cell.reason.includes('not recognized by Battle_Unit_Is_Summoned_Creature')),
    `${version}: arbitrary combat summon source remains outside the DOS summon predicate`);

    const recognized = ctx.deriveUnitStats(baseUnitInput({ version,
      identity: { version, templateId: 158, isHero: false, baseRace: 'Chaos', baseFantastic: false },
      markedAbilities: { combatSummoned: true } }));
    assertEqual(recognized.castExecution.mode, 'cast',
      `${version}: recognized combat summon source uses DOS native execution`);
    const summonCall = recognized.castExecution.invocations
      .find(call => call.routine === 'dos.initial.externalContext');
    assert(summonCall && !Object.prototype.hasOwnProperty.call(summonCall.recordReads.external || {},
      'combatSummoned'), `${version}: DOS load boundary does not consume post-elimination context`);
    const resolved = ctx.resolveCombat(recognized, ctx.deriveUnitStats(baseUnitInput({ version })),
      { version, isRanged: false });
    assertEqual(resolved.aPostElimination.transition.writes.wp, 9,
      `${version}: recognized summon publishes the post-elimination wp=9 transition`);
  }

  // G06.R.1: CoM 1's spell 90 unit_type word is 153 (Fire Elemental); its template 158 is Water
  // Elemental, which the predicate rejects.
  const com1PostElimination = templateId => ctx.resolveCombat(ctx.deriveUnitStats(baseUnitInput({
    version: 'com_6.08', identity: { version: 'com_6.08', templateId, isHero: false,
      baseRace: 'Chaos', baseFantastic: false } })),
  ctx.deriveUnitStats(baseUnitInput({ version: 'com_6.08' })),
  { version: 'com_6.08', isRanged: false }).aPostElimination;
  assertEqual(com1PostElimination(153).transition.writes.wp, 9,
    'CoM 1 Fire Elemental (type 153) publishes the post-elimination wp=9 transition');
  assertEqual(com1PostElimination(158), null,
    'CoM 1 Water Elemental (type 158) is outside the summon predicate');

  const unsupportedCoM1 = ctx.selectUnitCastExecution(baseUnitInput({ version: 'com_6.08',
    identity: { version: 'com_6.08', templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
    markedAbilities: { combatSummoned: true } })).qualification();
  assert(unsupportedCoM1.mode === 'flat'
    && unsupportedCoM1.cells.some(cell => cell.reason.includes('three converted unit types')),
  'CoM 1 keeps arbitrary combat summons flat instead of inventing a source template id');
  // F309.2: the same claim on the card the narrowing made reachable. Before it, a custom CoM 1
  // summon was refused twice over and the type-byte clause alone would have done it; now the
  // `three converted unit types` clause is the only thing standing between a custom
  // `combatSummoned` card and cast mode, and `Battle_Unit_Is_Summoned_Creature` (`combat.c`:3649)
  // is the one type read that does not reduce to a fact the card states.
  const customSummonCoM1 = ctx.selectUnitCastExecution(baseUnitInput({ version: 'com_6.08',
    identity: { version: 'com_6.08', templateId: null, isHero: false, baseRace: 'Barbarian',
      baseFantastic: false },
    markedAbilities: { combatSummoned: true } })).qualification();
  assertEqual(customSummonCoM1.mode, 'flat',
    'CoM 1 keeps a custom combat summon flat on the summon-source clause alone');
  assert(customSummonCoM1.cells.some(cell => cell.reason.includes('three converted unit types')),
    'the custom CoM 1 summon refusal names the summon source, which no card fact derives');
  assert(customSummonCoM1.cells.every(cell => !cell.reason.includes('permanent unit type byte')),
    'F309.2 narrowed the type-byte refusal, so it no longer carries the custom summon case');

  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const result = ctx.deriveUnitStats(baseUnitInput({ version,
      markedAbilities: { combatSummoned: true } }));
    assertEqual(result.castExecution.mode, 'cast', `${version}: combat-summoned identity uses modern native execution`);
    assertEqual(result.abilities.liveFantastic, true,
      `${version}: native combat summoning publishes live Fantastic`);
    assert(result.castExecution.executionTrace.some(event => event.id === 'combatSummoned'),
      `${version}: the native summon input reaches its positioned identity step`);
    assert(result.castExecution.invocations.some(call =>
      call.routine === 'modern.combatSummon.identity'),
    `${version}: a summon with no spell source still gets the permanent Fantastic write`);
  }
  const warlordCatapult = ctx.selectUnitCastExecution(baseUnitInput({
    version: 'com2_warlord_1.5.12.9',
    identity: { version: 'com2_warlord_1.5.12.9', templateId: 37, isHero: false,
      baseRace: 'High Men', baseFantastic: false },
    markedAbilities: { combatSummoned: true } })).qualification();
  assertEqual(warlordCatapult.mode, 'flat',
    'Warlord type 37 combat summon has no enabled spell source and stays flat');
  const baseCoM2Catapult = ctx.deriveUnitStats(baseUnitInput({ version: 'com2_1.05.11',
    identity: { version: 'com2_1.05.11', templateId: 37, isHero: false,
      baseRace: 'High Men', baseFantastic: false }, markedAbilities: { combatSummoned: true } }));
  assertEqual(baseCoM2Catapult.abilities.liveRace, 'Nature',
    'CoM 2 Construct Catapult takes its Realm=1 race');
  assert(baseCoM2Catapult.castExecution.invocations.some(call =>
    call.routine === 'modern.combatSummon.identity'),
  'CoM 2 Construct Catapult writes persistent identity before recalculation');
  for (const [templateId, expectedRace] of [[158, 'Nature'], [211, 'Life']]) {
    const warlordSummon = ctx.deriveUnitStats(baseUnitInput({
      version: 'com2_warlord_1.5.12.9',
      identity: { version: 'com2_warlord_1.5.12.9', templateId, isHero: false,
        baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { combatSummoned: true },
    }));
    assertEqual(warlordSummon.abilities.liveRace, expectedRace,
      `Warlord combat summon ${templateId} uses its spell realm`);
    assert(warlordSummon.castExecution.invocations.some(call =>
      call.routine === 'modern.combatSummon.identity'),
    `Warlord combat summon ${templateId} writes persistent identity before recalculation`);
  }
  const baseCoM2CallToArms = ctx.deriveUnitStats(baseUnitInput({ version: 'com2_1.05.11',
    identity: { version: 'com2_1.05.11', templateId: 113, isHero: false,
      baseRace: 'High Men', baseFantastic: false }, markedAbilities: { combatSummoned: true } }));
  assertEqual(baseCoM2CallToArms.castExecution.mode, 'cast',
    'CoM 2 Call to Arms source type remains admitted by the summon route');
  assertEqual(baseCoM2CallToArms.abilities.liveRace, 'Life',
    'CoM 2 Call to Arms retains the native spell realm conversion');
  assert(baseCoM2CallToArms.castExecution.invocations.some(call =>
    call.routine === 'modern.combatSummon.identity'),
  'CoM 2 Call to Arms writes persistent identity before recalculation');

  const dosAura = ctx.deriveUnitStats(baseUnitInput({ version: 'com_6.08',
    identity: { version: 'com_6.08', templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
    rtb: 3, rtbType: 'missile', def: 1,
    markedAbilities: { guidingBeaconAura: 5, divineBarrierAura: 5, soulLinkerAura: 5 } }));
  assertEqual(dosAura.castExecution.mode, 'cast', 'CoM 1 DOS aura contexts use native execution');
  assertEqual(dosAura.rtb, 8, 'CoM 1 native Guiding Beacon reaches the shared ranged field');
  assertEqual(dosAura.def, 6, 'CoM 1 native Divine Barrier reaches Defense');
  assert(!dosAura.statTrace.some(event => event.id === 'soulLinkerAura'),
    'CoM 1 native Soul Linker still refuses a non-Fantastic target at its live gate');
  // Received Holy Bonus / Resistance to All are per-controller side maxima in every DOS build;
  // the recompute adds the larger of the unit's own and the received value once.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const received = ctx.deriveUnitStats(baseUnitInput({ version,
      identity: { version, templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
      atk: 3, def: 1, res: 4, innateAbilities: { resistanceToAll: 1 },
      markedAbilities: { holyBonus: 2, resistanceToAll: 3 } }));
    assertEqual(received.castExecution.mode, 'cast', `${version}: received side maxima use native execution`);
    assertEqual(received.atk, 5, `${version}: native received Holy Bonus reaches melee`);
    assertEqual(received.def, 3, `${version}: native received Holy Bonus reaches Defense`);
    assertEqual(received.res, 9, `${version}: Holy Bonus plus max(own 1, received 3) Resistance to All`);
  }
  // G02.M: the modern received auras, the two player retorts and Warlord's wizard-context rolls
  // are marked side facts, so the whole group runs through native execution in both modern builds.
  // The probe states one conventional ranged channel: several of these write the Ranged field and
  // its presence gate is what separates them from the melee-only writers.
  const modernAura = (version, markedAbilities, over = {}) => ctx.deriveUnitStats(baseUnitInput({
    version, atk: 4, def: 2, res: 5, hp: 10, figs: 2, hitRanged: 30,
    modernAttacks: { ranged: { strength: 3, type: 'missile' } },
    markedAbilities, ...over }));
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const received = modernAura(version, { holyBonus: 2 });
    assertEqual(received.castExecution.mode, 'cast', `${version}: received auras use native execution`);
    assertEqual(received.atk, 6, `${version}: native received Holy Bonus reaches melee`);
    assertEqual(received.def, 4, `${version}: native received Holy Bonus reaches Defense`);
    assertEqual(received.res, 7, `${version}: native received Holy Bonus reaches Resistance`);
    assertEqual(received.modernAttacks.ranged.strength, 5,
      `${version}: the aura-pass Holy Bonus reaches the conventional ranged field`);
    // Aura type 3 keeps one winner rather than summing its candidates.
    assertEqual(modernAura(version, { resistanceToAll: 3 }).res, 8,
      `${version}: native received Resistance to All reaches Resistance`);
    assertEqual(modernAura(version, { resistanceToAll: 2, prayermasterAura: 5 }).res, 10,
      `${version}: Prayermaster and Resistance to All compete by maximum in one aura`);

    const guardian = modernAura(version, { guardian: true });
    assertEqual(guardian.castExecution.mode, 'cast', `${version}: Guardian retort uses native execution`);
    assertEqual(guardian.res, 6, `${version}: native Guardian adds one Resistance`);
    assertClose(guardian.toHitMelee, 0.4, `${version}: native Guardian adds one To Hit step`);
    assertClose(guardian.toHitRtb, 0.7, `${version}: native Guardian reaches ranged To Hit`);
    assertEqual(modernAura(version, { tactician: true }).def, 3,
      `${version}: native nonhero Tactician adds one Defense`);

    assertEqual(modernAura(version, { guidingBeaconAura: 4 }).modernAttacks.ranged.strength, 7,
      `${version}: native Guiding Beacon reaches the ranged field`);
    assertEqual(modernAura(version, { divineBarrierAura: 3 }).def, 5,
      `${version}: native Divine Barrier reaches Defense`);
    // Soul Linker and Leadership carry opposite Fantastic gates, read where each block stands.
    assertClose(modernAura(version, { soulLinkerAura: 5 }).toHitMelee, 0.3,
      `${version}: native Soul Linker refuses a non-Fantastic target`);
    assertClose(modernAura(version, { soulLinkerAura: 5 }, { unitType: 'fantastic_life' }).toHitMelee,
      0.35, `${version}: native Soul Linker reaches a Fantastic target's To Hit`);
    const leadership = modernAura(version, { leadershipAura: 6 });
    assertEqual(leadership.atk, 10, `${version}: native Leadership reaches a normal unit's melee`);
    assertEqual(leadership.modernAttacks.ranged.strength, 6,
      `${version}: native Leadership gives conventional ranged half its value`);
    assertEqual(modernAura(version, { leadershipAura: 6 }, { unitType: 'fantastic_life' }).atk, 4,
      `${version}: native Leadership refuses a Fantastic target`);

    // The scope is marked-only: an aura stated as an innate flag is a wizard fact the executor
    // may not read off a unit record, so it stays outside the qualified domain.
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version,
      innateAbilities: { guidingBeaconAura: 4 } })).qualification().mode, 'flat',
    `${version}: an innate-stated aura is not a unit flag and stays outside the marked scope`);
    // The unit's own native Holy Bonus still competes by maximum with the received value at the
    // aura pass, rather than the two being summed or the native half being dropped.
    assertEqual(modernAura(version, { holyBonus: 3 }, { innateAbilities: { holyBonus: 1 } }).res, 8,
      `${version}: the aura pass adds max(own 1, received 3) Holy Bonus once`);

    const heroRetort = ctx.selectUnitCastExecution(baseUnitInput({ version, unitType: 'hero',
      markedAbilities: { tactician: true } })).qualification();
    assertEqual(heroRetort.mode, 'flat',
      `${version}: a hero Tactician stays with the hero closure`);
  }
  // Gods Play Dices and Lucky Star are Warlord-only controls: the base CoM 2 build has no script
  // source for either, so they stay outside the modern aura scope rather than being qualified there.
  const warlordDice = modernAura('com2_warlord_1.5.12.9', { godsPlayDices: -2 });
  assertEqual(warlordDice.castExecution.mode, 'cast', 'Warlord Gods Play Dices uses native execution');
  assertEqual(warlordDice.res, 3, 'Warlord native Gods Play Dices applies its signed Resistance roll');
  const warlordLuckyStar = modernAura('com2_warlord_1.5.12.9', { luckyStar: true });
  assertEqual(warlordLuckyStar.castExecution.mode, 'cast', 'Warlord Lucky Star uses native execution');
  assertEqual(warlordLuckyStar.atk, 5, 'Warlord native Lucky Star adds one melee');
  assertEqual(warlordLuckyStar.def, 3, 'Warlord native Lucky Star adds one Armor');
  assertEqual(warlordLuckyStar.res, 6, 'Warlord native Lucky Star adds one Resistance');
  assertEqual(warlordLuckyStar.modernAttacks.ranged.strength, 4,
    'Warlord native Lucky Star adds one to the ranged field');
  for (const key of ['godsPlayDices', 'luckyStar']) {
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'com2_1.05.11',
      markedAbilities: { [key]: key === 'luckyStar' ? true : 2 } })).qualification().mode, 'flat',
    `CoM 2 ${key} has no script source and stays outside the modern aura scope`);
  }
  const retorts = ctx.deriveUnitStats(baseUnitInput({ version: 'com_6.08',
    identity: { version: 'com_6.08', templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
    atk: 2, def: 1, res: 4, markedAbilities: { guardian: true, tactician: true, guidingBeaconAura: 2 } }));
  assertEqual(retorts.castExecution.mode, 'cast', 'CoM 1 Guardian/Tactician retorts use native execution');
  assertEqual(retorts.res, 5, 'CoM 1 native Guardian adds one Resistance');
  assertClose(retorts.toHitMelee, 0.4, 'CoM 1 native Guardian adds one To Hit step');
  assertEqual(retorts.def, 2, 'CoM 1 native nonhero Tactician adds one Defense');
  const retortIds = retorts.castExecution.executionTrace.map(event => event.id);
  assert(retortIds.indexOf('guardian') >= 0 && retortIds.indexOf('guardian') < retortIds.indexOf('guidingBeaconAura')
      && retortIds.indexOf('guidingBeaconAura') < retortIds.indexOf('tactician'),
  'CoM 1 native Guardian precedes the relocated aura tail, and Tactician follows it');
  const heroTactician = ctx.selectUnitCastExecution(baseUnitInput({ version: 'com_6.08',
    identity: { version: 'com_6.08', templateId: 0, isHero: true, baseRace: 'High Men', baseFantastic: false },
    markedAbilities: { tactician: true } })).qualification();
  assertEqual(heroTactician.mode, 'flat', 'CoM 1 hero Tactician reads Hero_Slot and stays with the hero closure');
  const nodeAura = ctx.deriveUnitStats(baseUnitInput({ version: 'mom_1.31',
    identity: { version: 'mom_1.31', templateId: 50, isHero: false, baseRace: 'Chaos', baseFantastic: false },
    atk: 1, def: 1, res: 1, rtb: 2, rtbType: 'missile', nodeAura: 'chaos' }));
  assertEqual(nodeAura.castExecution.mode, 'cast', 'MoM Node Aura context uses native execution');
  assertEqual(nodeAura.atk, 3, 'MoM Node Aura reaches native melee attack');
  assert(nodeAura.statTrace.some(event => event.id === 'nodeAura'),
    'MoM native battlefield schedule records Node Aura');

  // G01.D: the DOS light/darkness/prayer battlefield effects and the side context they read.
  // Each is a marked battlefield fact or a stated global, and each writer is a step the DOS
  // schedule already positions, so what these check is that the schedule reaches them natively
  // and that the version splits hold — True Light is MoM's alone and Supreme Light CoM 1's.
  const g01 = (version, markedAbilities, over = {}) => ctx.deriveUnitStats(baseUnitInput({
    version, identity: { version, templateId: 50, isHero: false,
      baseRace: over.baseRace || 'High Men', baseFantastic: !!over.baseFantastic },
    atk: 4, def: 3, res: 5, hp: 8, figs: 2, toHitMod: 30, toHitRtbMod: 30,
    markedAbilities, ...over.input }));
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const prayer = g01(version, { prayer: true });
    assertEqual(prayer.castExecution.mode, 'cast', `${version}: Prayer uses native execution`);
    assertEqual(prayer.res, 6, `${version}: native Prayer adds one Resistance`);
    assertClose(prayer.toHitMelee, 0.7, `${version}: native Prayer adds one To Hit step`);
    const high = g01(version, { highPrayer: true });
    assertEqual(high.atk, 6, `${version}: native High Prayer adds two melee`);
    assertEqual(high.def, 5, `${version}: native High Prayer adds two Defense`);
    assertEqual(high.res, 8, `${version}: native High Prayer adds three Resistance`);
    // `applyPairToHitModifiers` reads High Prayer through the same per-attack path as Prayer, so
    // its published mark has to survive native execution too.
    assertEqual(high.abilities.highPrayer, true,
      `${version}: native High Prayer still publishes the mark its per-attack malus reads`);
    // High Prayer's `jmp` past the Prayer block: every DOS build takes one, never the sum.
    const both = g01(version, { prayer: true, highPrayer: true });
    assertEqual(both.res, 8, `${version}: High Prayer supersedes Prayer rather than stacking`);
    assertEqual(both.atk, 6, `${version}: the superseded Prayer adds no second melee`);
    // The shared DOS ranged byte takes Black Prayer's unconditional `bu->ranged--`.
    const black = g01(version, { blackPrayer: true },
      { input: { rtb: 4, rtbType: 'missile' } });
    assertEqual(black.castExecution.mode, 'cast', `${version}: Black Prayer uses native execution`);
    assertEqual(black.atk, 3, `${version}: native Black Prayer subtracts one melee`);
    assertEqual(black.res, 3, `${version}: native Black Prayer subtracts two Resistance`);
    assertEqual(black.rtb, 3, `${version}: native Black Prayer reaches the shared ranged byte`);
    // Darkness reads the realm at its own block: the Death arm gains, the Life arm loses.
    const darkDeath = g01(version, {},
      { baseRace: 'Death', baseFantastic: true, input: { unitType: 'fantastic_death', darkness: true } });
    assertEqual(darkDeath.castExecution.mode, 'cast', `${version}: the Darkness global uses native execution`);
    assertEqual(darkDeath.atk, 5, `${version}: native Darkness raises a Death unit's melee`);
    assertEqual(darkDeath.res, 6, `${version}: native Darkness raises a Death unit's Resistance`);
    const darkLife = g01(version, {},
      { baseRace: 'Life', baseFantastic: true, input: { unitType: 'fantastic_life', darkness: true } });
    assertEqual(darkLife.atk, 3, `${version}: native Darkness lowers a Life unit's melee`);
    assertEqual(darkLife.res, 4, `${version}: native Darkness lowers a Life unit's Resistance`);
    // A side's own Eternal Night is Darkness at normal strength, with no enemy penalty of its own.
    const ownNight = g01(version, { eternalNight: true },
      { baseRace: 'Death', baseFantastic: true, input: { unitType: 'fantastic_death' } });
    assertEqual(ownNight.castExecution.mode, 'cast', `${version}: Eternal Night uses native execution`);
    assertEqual(ownNight.atk, 5, `${version}: a side's own Eternal Night darkens the battlefield`);
    assertEqual(ownNight.res, 6, `${version}: the owning side takes no Eternal Night Resistance penalty`);
  }
  // The cross-side projection: Darkness in every DOS build, and in CoM 1 the extra -1 Resistance
  // on a non-Death unit that the MoM builds' block does not have.
  for (const [version, expectedRes] of [['mom_1.31', 4], ['mom_cp_1.60.00', 4], ['com_6.08', 3]]) {
    const enemyNight = g01(version, {},
      { baseRace: 'Life', baseFantastic: true,
        input: { unitType: 'fantastic_life', enemyEternalNight: true } });
    assertEqual(enemyNight.castExecution.mode, 'cast',
      `${version}: the enemy Eternal Night projection uses native execution`);
    assertEqual(enemyNight.res, expectedRes,
      `${version}: enemy Eternal Night reaches Resistance through its own version's blocks`);
  }
  // True Light is compiled into the two MoM builds; CoM 1 repurposed its combat-enchantment slot
  // for Supreme Light, so the global is inert there and the control is hidden.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00']) {
    const light = g01(version, {},
      { baseRace: 'Life', baseFantastic: true, input: { unitType: 'fantastic_life', trueLight: true } });
    assertEqual(light.castExecution.mode, 'cast', `${version}: the True Light global uses native execution`);
    assertEqual(light.atk, 5, `${version}: native True Light raises a Life unit's melee`);
    assertEqual(light.res, 6, `${version}: native True Light raises a Life unit's Resistance`);
  }
  assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'com_6.08',
    identity: { version: 'com_6.08', templateId: 50, isHero: false, baseRace: 'Life', baseFantastic: true },
    unitType: 'fantastic_life', trueLight: true })).qualification().mode, 'flat',
  'CoM 1 has no True Light block, so the global does not select native execution there');
  // Supreme Light is the mirror split: CoM 1's alone among the DOS builds.
  const supreme = g01('com_6.08', { supremeLight: true },
    { baseRace: 'Life', baseFantastic: true,
      input: { unitType: 'fantastic_life', rtb: 4, rtbType: 'magic' } });
  assertEqual(supreme.castExecution.mode, 'cast', 'CoM 1 Supreme Light uses native execution');
  assertEqual(supreme.atk, 6, 'CoM 1 native Supreme Light adds two melee');
  assertEqual(supreme.rtb, 6, 'CoM 1 native Supreme Light adds two to the shared magical ranged byte');
  assertEqual(supreme.def, 4, 'CoM 1 native Supreme Light adds the live trunc(Resistance / 3)');
  for (const version of ['mom_1.31', 'mom_cp_1.60.00']) {
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version,
      identity: { version, templateId: 50, isHero: false, baseRace: 'Life', baseFantastic: true },
      unitType: 'fantastic_life', markedAbilities: { supremeLight: true } })).qualification().mode, 'flat',
    `${version}: Supreme Light has no MoM block and stays outside the DOS G01 scope`);
  }
  // Marked source only, as for the received auras: a battlefield global stated as an innate flag
  // is a side fact the executor may not read off a unit record.
  assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'mom_1.31',
    identity: { version: 'mom_1.31', templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
    innateAbilities: { prayer: true } })).qualification().mode, 'flat',
  'an innate-stated Prayer is not a unit flag and stays outside the DOS G01 scope');
  // MoM 1.31's Prayer malus is applied per attack, in `applyPairToHitModifiers`, and reaches no
  // published stat: what moves is the *defender's* melee To Hit, so only a resolved combat sees
  // it. Native execution must leave the published ability that pair function reads standing, or
  // the malus would be lost with every number on the card still matching.
  const prayerDamageToAttacker = (version) => {
    const attacker = g01(version, { prayer: true });
    assertEqual(attacker.castExecution.mode, 'cast',
      `${version}: the Prayer combat probe resolves under native execution`);
    assertEqual(attacker.abilities.prayer, true,
      `${version}: native Prayer still publishes the ability its per-attack malus reads`);
    const defender = ctx.deriveUnitStats(baseUnitInput({ version,
      identity: { version, templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
      atk: 3, def: 2, res: 4, hp: 8, figs: 2, toHitMod: 30, toHitRtbMod: 30 }));
    return ctx.resolveCombat(attacker, defender, { version, isRanged: false })
      .totalDmgToA.reduce((sum, probability, damage) => sum + probability * damage, 0);
  };
  // The two later builds keep Prayer's own Resistance and To-Block effects and drop the malus, so
  // the gap is 1.31's alone rather than Prayer doing nothing in the others.
  const prayerMalus131 = prayerDamageToAttacker('mom_1.31');
  for (const version of ['mom_cp_1.60.00', 'com_6.08']) {
    assert(prayerMalus131 < prayerDamageToAttacker(version) - 0.3,
      `MoM 1.31 native Prayer costs the defender melee To Hit that ${version} does not`);
  }

  // G01.M: the same group on the modern engines. Every key is a combat global or a wizard global
  // read off the side, not a bit on the unit, so — as on the DOS half — the marks stay uncleared
  // and every writer already exists. What these check is that the modern chain reaches them
  // natively and that the three version splits hold: Warlord's Prayer stacking, its Poor Vision
  // ranged malus, and its True Light, none of which base CoM2 has.
  const g01m = (version, markedAbilities, over = {}) => ctx.deriveUnitStats(baseUnitInput({
    version, identity: { version, templateId: 50, isHero: false,
      baseRace: over.baseRace || 'High Men', baseFantastic: !!over.baseFantastic },
    unitType: over.unitType || 'normal',
    atk: 4, def: 3, res: 5, hp: 8, figs: 2, hitChance: 70, modernAttacks: {},
    markedAbilities, ...over.input }));
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const prayer = g01m(version, { prayer: true });
    assertEqual(prayer.castExecution.mode, 'cast', `${version}: Prayer uses native execution`);
    assertEqual(prayer.res, 6, `${version}: native Prayer adds one Resistance`);
    assertClose(prayer.toBlock, 0.4, `${version}: native Prayer adds one To Block step`);
    // `e:supremeLight` and the Warlord script arms read the published marks, which native
    // execution must leave standing: these keys have no record carrier to read instead.
    assertEqual(prayer.abilities.prayer, true,
      `${version}: native Prayer still publishes the mark its own gate reads`);
    const high = g01m(version, { highPrayer: true });
    assertEqual(high.castExecution.mode, 'cast', `${version}: High Prayer uses native execution`);
    assertEqual(high.atk, 6, `${version}: native High Prayer adds two melee`);
    assertEqual(high.def, 5, `${version}: native High Prayer adds two Defense`);
    assertEqual(high.res, 8, `${version}: native High Prayer adds three Resistance`);
    assertEqual(high.abilities.highPrayer, true,
      `${version}: native High Prayer still publishes its mark`);
    // The engine split: the compiled block is an `else if`, so High Prayer supersedes Prayer, and
    // Warlord's `!NOPRAYER!` script arm adds +1/+1/+1 back on top when BOTH globals are up.
    const both = g01m(version, { prayer: true, highPrayer: true });
    const warlord = version === 'com2_warlord_1.5.12.9';
    assertEqual(both.castExecution.mode, 'cast',
      `${version}: the Prayer-plus-High-Prayer pair uses native execution`);
    // These three stats only. The `!NOPRAYER!` arm also writes `SRanged`/`SRangedBuff`
    // (UnitCalcPre.CAS!NORAGE!+9 "SETSTAT(U,SRanged,0,(GetStat(U,SRanged,0)+1));")
    // and the step body omits that fourth write, so a Warlord card
    // with both globals and a ranged channel is one point light on it. That is a pre-existing
    // source-fidelity defect on BOTH execution paths, found by this row's review and reported for
    // filing rather than repaired here — this row is a scope migration and moves no number. No
    // ranged channel is stated here deliberately: asserting the current ranged value would
    // certify the omission.
    assertEqual(both.atk, warlord ? 7 : 6,
      `${version}: the Prayer-plus-High-Prayer melee follows this build's own supersede/stack rule`);
    assertEqual(both.def, warlord ? 6 : 5,
      `${version}: the Prayer-plus-High-Prayer Defense follows this build's own supersede/stack rule`);
    assertEqual(both.res, warlord ? 9 : 8,
      `${version}: the Prayer-plus-High-Prayer Resistance follows this build's own supersede/stack rule`);
    // The script arm writes no To-Hit/To-Block, so the pair never doubles the compiled +10.
    assertClose(both.toBlock, 0.4,
      `${version}: the superseded Prayer adds no second To Block step`);
    const black = g01m(version, { blackPrayer: true },
      { input: { rtb: 4, rtbType: 'missile', modernAttacks: { ranged: { strength: 4, type: 'missile' } } } });
    assertEqual(black.castExecution.mode, 'cast', `${version}: Black Prayer uses native execution`);
    assertEqual(black.atk, 3, `${version}: native Black Prayer subtracts one melee`);
    assertEqual(black.def, 2, `${version}: native Black Prayer subtracts one Defense`);
    assertEqual(black.res, 3, `${version}: native Black Prayer subtracts two Resistance`);
    assertEqual(black.rtb, 3, `${version}: native Black Prayer reaches the ranged channel`);
    // Darkness reads the realm at its own block: the Death arm gains, the Life arm loses.
    const darkDeath = g01m(version, {}, { baseRace: 'Death', baseFantastic: true,
      unitType: 'fantastic_death', input: { darkness: true } });
    assertEqual(darkDeath.castExecution.mode, 'cast',
      `${version}: the Darkness global uses native execution`);
    assertEqual(darkDeath.atk, 5, `${version}: native Darkness raises a Death unit's melee`);
    assertEqual(darkDeath.res, 6, `${version}: native Darkness raises a Death unit's Resistance`);
    const darkLife = g01m(version, {}, { baseRace: 'Life', baseFantastic: true,
      unitType: 'fantastic_life', input: { darkness: true } });
    assertEqual(darkLife.atk, 3, `${version}: native Darkness lowers a Life unit's melee`);
    assertEqual(darkLife.res, 4, `${version}: native Darkness lowers a Life unit's Resistance`);
    // A side's own Eternal Night darkens the battlefield and sets the modern Death package's
    // loop count to two; Resistance sits outside that loop and moves once.
    const ownNight = g01m(version, { eternalNight: true }, { baseRace: 'Death',
      baseFantastic: true, unitType: 'fantastic_death' });
    assertEqual(ownNight.castExecution.mode, 'cast',
      `${version}: Eternal Night uses native execution`);
    assertEqual(ownNight.atk, 6, `${version}: native Eternal Night applies the Death package twice`);
    assertEqual(ownNight.def, 5, `${version}: native Eternal Night doubles the Defense half too`);
    assertEqual(ownNight.res, 6, `${version}: Resistance stays outside the doubled loop`);
    // The cross-side projection: Darkness plus the non-Death Resistance penalty.
    const enemyNight = g01m(version, {}, { baseRace: 'Life', baseFantastic: true,
      unitType: 'fantastic_life', input: { enemyEternalNight: true } });
    assertEqual(enemyNight.castExecution.mode, 'cast',
      `${version}: the enemy Eternal Night projection uses native execution`);
    assertEqual(enemyNight.atk, 3, `${version}: enemy Eternal Night darkens a Life unit's melee`);
    assertEqual(enemyNight.res, 3,
      `${version}: enemy Eternal Night reaches Resistance through Darkness and its own penalty`);
    // Warlord's Poor Vision arm is its own: -2 Ranged on a non-Death unit, which base CoM2's
    // compiled path does not have. Asserted in both directions at one size.
    const enemyNightRanged = g01m(version, {}, { baseRace: 'Life', baseFantastic: true,
      unitType: 'fantastic_life',
      input: { enemyEternalNight: true, rtb: 5, rtbType: 'missile',
        modernAttacks: { ranged: { strength: 5, type: 'missile' } } } });
    assertEqual(enemyNightRanged.castExecution.mode, 'cast',
      `${version}: the Eternal Night ranged case uses native execution`);
    // Enemy-only Eternal Night. The script's Poor Vision arm also requires the unit's OWN wizard
    // not to hold Eternal Night
    // (UnitCalcPre.CAS!NOBLOODANDIRON!+5 "IF (HASGLOBAL(W,GEEternalNight)=0)"),
    // and `warlordEternalNightActive` (`stats.js`) carries no own-side term, so a card stating
    // both globals takes a -2 Ranged the engine skips. Pre-existing on both paths, found by this
    // row's review, reported for filing rather than repaired here; the both-globals size is left
    // unasserted rather than pinned to the current wrong value.
    assertEqual(enemyNightRanged.rtb, warlord ? 2 : 4,
      `${version}: the enemy-only Eternal Night ranged result is this build's own`);
    // Supreme Light is both modern builds', unlike the DOS half where it is CoM 1's alone.
    const supreme = g01m(version, { supremeLight: true }, { baseRace: 'Life', baseFantastic: true,
      unitType: 'fantastic_life',
      input: { rtb: 5, rtbType: 'magic', modernAttacks: { ranged: { strength: 5, type: 'magic' } } } });
    assertEqual(supreme.castExecution.mode, 'cast',
      `${version}: Supreme Light uses native execution`);
    assertEqual(supreme.atk, 6, `${version}: native Supreme Light adds two melee`);
    assertEqual(supreme.rtb, 7, `${version}: native Supreme Light adds two to the live ranged channel`);
    assertEqual(supreme.def, 4, `${version}: native Supreme Light adds trunc(Resistance / 3)`);
    assertEqual(supreme.abilities.supremeLight, true,
      `${version}: native Supreme Light still publishes the mark its own eligibility gate reads`);
    // Marked source only, as for the modern auras: a side fact stated as an innate unit flag is
    // not a unit flag this executor may read off a record.
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version,
      identity: { version, templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
      modernAttacks: {}, innateAbilities: { prayer: true } })).qualification().mode, 'flat',
    `${version}: an innate-stated Prayer stays outside the modern G01 scope`);
  }
  // True Light is Warlord's alone among the modern builds: base CoM2 inherits CoM 1's removal,
  // and the migration plan leaves its matrix-only control to U02/.5a. Both directions.
  const warlordLight = g01m('com2_warlord_1.5.12.9', {}, { baseRace: 'Life', baseFantastic: true,
    unitType: 'fantastic_life', input: { trueLight: true } });
  assertEqual(warlordLight.castExecution.mode, 'cast',
    'Warlord: the True Light global uses native execution');
  assertEqual(warlordLight.atk, 5, 'Warlord native True Light raises a Life unit\'s melee');
  assertEqual(warlordLight.res, 6, 'Warlord native True Light raises a Life unit\'s Resistance');
  const warlordLightDeath = g01m('com2_warlord_1.5.12.9', {}, { baseRace: 'Death',
    baseFantastic: true, unitType: 'fantastic_death', input: { trueLight: true } });
  assertEqual(warlordLightDeath.atk, 3, 'Warlord native True Light lowers a Death unit\'s melee');
  assertEqual(warlordLightDeath.res, 4,
    'Warlord native True Light lowers a Death unit\'s Resistance');
  assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'com2_1.05.11',
    identity: { version: 'com2_1.05.11', templateId: 50, isHero: false,
      baseRace: 'Life', baseFantastic: true },
    unitType: 'fantastic_life', modernAttacks: {}, trueLight: true })).qualification().mode, 'flat',
  'base CoM2 has no True Light block, so the global does not select native execution there');

  // T07.D: the three stated loadout inputs are persistent DOS record fields, so a unit stating
  // one runs natively. `pilot.prepare` already ran their training steps; what this subtask adds
  // is the native carriers those values are read back through.
  const dosLoadoutIdentity = (version, fantastic = false) => ({ version, templateId: 50,
    isHero: false, baseRace: fantastic ? 'Chaos' : 'High Men', baseFantastic: fantastic });
  const dosLoadout = (version, over) => ctx.deriveUnitStats(baseUnitInput({ version,
    identity: dosLoadoutIdentity(version), atk: 3, def: 1, res: 1, hp: 5, ...over }));
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    // `melee += quality - 1` and `Weapon_Plus1 = quality + 1` read one carrier, the 0..3 quality
    // in `_UNITS[].mutations`. Before T07.D the material moved the stats while that carrier
    // stayed 0, so the magic-weapon flag the Weapon Immunity check reads was never set.
    for (const [material, atk, def, weaponPlus] of [['magic', 3, 1, 2], ['mithril', 4, 2, 3],
      ['adamantium', 5, 3, 4]]) {
      const armed = dosLoadout(version, { weapon: material });
      assertEqual(armed.castExecution.mode, 'cast',
        `${version}: a stated ${material} weapon uses native execution`);
      assertEqual(armed.atk, atk, `${version}: native ${material} weapon reaches melee`);
      assertEqual(armed.def, def, `${version}: native ${material} weapon reaches Defense`);
      assertClose(armed.toHitMelee, 0.4, `${version}: a weapon quality adds one To Hit step`);
      const written = armed.castExecution.trace
        .filter(event => event.changes && event.changes.Weapon_Plus1)
        .map(event => event.changes.Weapon_Plus1.to);
      assertEqual(written[written.length - 1], weaponPlus,
        `${version}: native ${material} quality publishes Weapon_Plus1 = quality + 1`);
    }
    const levelled = dosLoadout(version, { level: 'veteran' });
    assertEqual(levelled.castExecution.mode, 'cast',
      `${version}: a stated experience level uses native execution`);
    // The quality occupies two bits of a byte that already carries UM_UNDEAD, so the loadout
    // write replaces that field rather than the byte. Assigning the byte, as the reconstruction
    // does at unit creation where it is still zero, would take Undead off any DOS unit that also
    // stated a weapon material — and `c:undead` reads the same byte.
    const undeadArmed = dosLoadout(version, { weapon: 'mithril',
      innateAbilities: { undead: true } });
    assertEqual(undeadArmed.abilities.undead, true,
      `${version}: a stated weapon quality leaves UM_UNDEAD standing in the mutation byte`);
    assertEqual(undeadArmed.atk, 4,
      `${version}: the weapon quality still reaches melee beside the Undead mutation`);
  }
  const champion = dosLoadout('mom_1.31', { level: 'champion' });
  assertEqual(champion.atk, 6, 'MoM native Champion reaches melee');
  assertEqual(champion.res, 6, 'MoM native Champion reaches Resistance');
  assertEqual(champion.hp, 7, 'MoM native Champion reaches hit points');
  assertEqual(dosLoadout('com_6.08', { level: 'veteran' }).atk, 5,
    'CoM 1 native Veteran reaches melee on its own ladder');
  // CoM 1's armour material is the UE_ORIHALCON enchantment bit, consumed by BU_Apply_Specials:
  // one Resistance, and two strength on a magical ranged slot alone (com1:0x8F853).
  assertEqual(dosLoadout('com_6.08', { armor: 'orihalcon' }).res, 2,
    'CoM 1 native Orihalcon adds one Resistance');
  assertEqual(dosLoadout('com_6.08', { armor: 'orihalcon', rtbType: 'magic', rtb: 3 }).rtb, 5,
    'CoM 1 native Orihalcon adds two to a magical ranged slot');
  assertEqual(dosLoadout('com_6.08', { armor: 'orihalcon', rtbType: 'missile', rtb: 3 }).rtb, 3,
    'CoM 1 native Orihalcon leaves a conventional ranged slot alone');
  // No MoM build has the armour block at all: UE_ORIHALCON is CoM 1's alias for the slot MoM
  // spends on Giant Strength, so a stated armour there is outside the scope rather than in it.
  assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'mom_1.31',
    identity: dosLoadoutIdentity('mom_1.31'), armor: 'orihalcon' })).qualification().mode, 'flat',
  'MoM states no armour material, so it stays outside the DOS loadout scope');
  // The training steps keep their own eligibility: a Fantastic base earns no veterancy and is
  // never equipped, so both stated values are refused where they stand.
  const fantasticLoadout = dosLoadout('com_6.08', { level: 'champion', weapon: 'adamantium',
    identity: dosLoadoutIdentity('com_6.08', true), unitType: 'fantastic_chaos' });
  assertEqual(fantasticLoadout.atk, 3,
    'CoM 1 native Fantastic base takes neither the stated level nor the stated weapon');
  assertEqual(fantasticLoadout.res, 1,
    'CoM 1 native Fantastic base keeps its Resistance against a stated loadout');
  assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'com_6.08',
    identity: { version: 'com_6.08', templateId: 0, isHero: true, baseRace: 'High Men',
      baseFantastic: false }, level: 'veteran' })).qualification().mode, 'flat',
  'a stated hero level stays with the T07.Dh hero closure');
  // T07.M: the modern half of the same three inputs. Unlike the DOS builds, the modern record
  // needs no carrier projection — `Units[i].level` is the field `c:level` indexes the ladder with,
  // and `weaponMaterial`/`armorMaterial` are the calculator's single representation of the
  // permanent `EncMagic`/`EncMithril`/`EncAdamant` triple at $00598D91 and of `EncOrihalcon` at
  // $005A0E4B. `pilot.prepare` runs all three positioned training steps into the permanent record
  // before recalculation copies it, so this row is scope only.
  const modernLoadout = (version, over) => ctx.deriveUnitStats(baseUnitInput({ version,
    identity: { version, templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
    atk: 3, def: 2, res: 2, hp: 5, figs: 2, modernAttacks: {}, ...over }));
  // The two modern builds do not share a ladder, so each rung is asserted per version rather than
  // once: `Levelbonus.INI` differs from Champion down to Ultra Elite's To-Hit step.
  const LADDERS = new Map([
    ['com2_1.05.11', [['regular', 4, 2, 3, 5, 0.3], ['veteran', 5, 3, 3, 5, 0.3],
      ['elite', 5, 4, 4, 6, 0.3], ['ultra_elite', 6, 5, 4, 6, 0.3], ['champion', 6, 5, 4, 7, 0.4]]],
    ['com2_warlord_1.5.12.9', [['regular', 4, 2, 3, 5, 0.3], ['veteran', 5, 3, 3, 5, 0.3],
      ['elite', 5, 4, 4, 6, 0.3], ['ultra_elite', 6, 5, 4, 6, 0.35], ['champion', 7, 7, 5, 6, 0.4]]],
  ]);
  for (const [version, ladder] of LADDERS) {
    for (const [level, atk, def, res, hp, toHit] of ladder) {
      const levelled = modernLoadout(version, { level });
      assertEqual(levelled.castExecution.mode, 'cast',
        `${version}: a stated ${level} level uses native execution`);
      assertEqual(levelled.atk, atk, `${version}: native ${level} reaches melee`);
      assertEqual(levelled.def, def, `${version}: native ${level} reaches Defense`);
      assertEqual(levelled.res, res, `${version}: native ${level} reaches Resistance`);
      assertEqual(levelled.hp, hp, `${version}: native ${level} reaches hit points`);
      assertClose(levelled.toHitMelee, toHit, `${version}: native ${level} reaches To Hit`);
    }
    // `weaponBonus`: magic is To-Hit alone, mithril adds one melee and one Defense, adamantium two.
    for (const [material, atk, def] of [['magic', 3, 2], ['mithril', 4, 3], ['adamantium', 5, 4]]) {
      const armed = modernLoadout(version, { weapon: material });
      assertEqual(armed.castExecution.mode, 'cast',
        `${version}: a stated ${material} weapon uses native execution`);
      assertEqual(armed.atk, atk, `${version}: native ${material} weapon reaches melee`);
      assertEqual(armed.def, def, `${version}: native ${material} weapon reaches Defense`);
      assertClose(armed.toHitMelee, 0.4, `${version}: a weapon quality adds one To Hit step`);
      assertEqual(armed.weapon, material,
        `${version}: the native record publishes the stated ${material} material`);
    }
    // `c:orihalcon`: one Resistance, and two strength on a magical ranged slot alone.
    const armoured = modernLoadout(version, { armor: 'orihalcon' });
    assertEqual(armoured.castExecution.mode, 'cast',
      `${version}: a stated armour material uses native execution`);
    assertEqual(armoured.res, 3, `${version}: native Orihalcon adds one Resistance`);
    assertEqual(modernLoadout(version, { armor: 'orihalcon', rtbType: 'magic', rtb: 3,
      modernAttacks: { ranged: { strength: 3, type: 'magic' } } }).rtb, 5,
    `${version}: native Orihalcon adds two to a magical ranged slot`);
    assertEqual(modernLoadout(version, { armor: 'orihalcon', rtbType: 'missile', rtb: 3,
      modernAttacks: { ranged: { strength: 3, type: 'missile' } } }).rtb, 3,
    `${version}: native Orihalcon leaves a conventional ranged slot alone`);
    // The loadout composes: a Veteran carrying mithril takes both, 3 + 1 + 1 melee.
    assertEqual(modernLoadout(version, { level: 'veteran', weapon: 'mithril' }).atk, 6,
      `${version}: a stated level and weapon material both reach melee natively`);
    // The training steps keep their own eligibility. A modern Fantastic base is refused all three,
    // but not all by the same gate: `weaponEligibleAt` and `armorTrainingInputAt` withhold the two
    // materials at `training` rank, while `trainingLevelEligible` admits the level for the modern
    // builds and `c:level:fantastic` ($0059A118, `if B.Fantastic then U.level := 1`) takes it back
    // inside region c. That split is the reason the DOS and modern halves are separate rows.
    const fantastic = ctx.deriveUnitStats(baseUnitInput({ version,
      identity: { version, templateId: 50, isHero: false, baseRace: 'Chaos', baseFantastic: true },
      unitType: 'fantastic_chaos', atk: 3, def: 2, res: 2, hp: 5, figs: 2, modernAttacks: {},
      level: 'champion', weapon: 'adamantium' }));
    assertEqual(fantastic.castExecution.mode, 'cast',
      `${version}: a Fantastic base with a stated loadout still runs natively`);
    assertEqual(fantastic.atk, 3,
      `${version}: native Fantastic base takes neither the stated level nor the stated weapon`);
    assertEqual(modernLoadout(version, { armor: 'orihalcon',
      identity: { version, templateId: 50, isHero: false, baseRace: 'Chaos', baseFantastic: true },
      unitType: 'fantastic_chaos' }).res, 2,
    `${version}: native Fantastic base takes no armour material either`);
    // A hero stays outside the domain for the hero-constructor reason, which is T07.Mh's row.
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version, modernAttacks: {},
      identity: { version, templateId: 0, isHero: true, baseRace: 'High Men', baseFantastic: false },
      level: 'veteran' })).qualification().mode, 'flat',
    `${version}: a stated modern hero level stays with the T07.Mh hero closure`);
  }
  // MoM has no armour material at all, so the scope rule is `versionHasArmorQuality`, not "modern".
  assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'mom_cp_1.60.00',
    identity: dosLoadoutIdentity('mom_cp_1.60.00'), armor: 'orihalcon' })).qualification().mode,
  'flat', 'CP 1.60 states no armour material, so it stays outside the loadout scope');
  // Warlord's adamantium+orihalcon pair was the one modern combination T07.M left held flat, and
  // by a producer that row did not own: `training:transmuteEquipment:materialGrant` fires exactly
  // on that pair (`stats_identity.js`). C11.M covered it, so the pair qualifies now; either
  // material alone always did, which is what made the remainder the pair and not the loadout.
  const warlordPair = ctx.selectUnitCastExecution(baseUnitInput({
    version: 'com2_warlord_1.5.12.9', modernAttacks: {},
    identity: { version: 'com2_warlord_1.5.12.9', templateId: 50, isHero: false,
      baseRace: 'High Men', baseFantastic: false },
    weapon: 'adamantium', armor: 'orihalcon' })).qualification();
  assertEqual(warlordPair.mode, 'cast',
    'Warlord adamantium+orihalcon qualifies now that C11.M covers the material grant');
  // The cell is looked up by name, and asserted *implemented* rather than merely not-unresolved:
  // the exclusion branch sits immediately below the new coverage branch and is keyed on the same
  // producer, so `status !== 'unresolved'` would accept the producer being called inactive.
  const pairMaterialCell = warlordPair.cells
    .find(cell => cell.key === 'producer:transmuteEquipment:0');
  assert(pairMaterialCell && pairMaterialCell.status === 'qualified',
    'the Warlord pair names the Transmute Equipment producer C11.M owns, and it is implemented');
  assert(warlordPair.cells.every(cell => cell.status !== 'unresolved'),
    'the Warlord pair has no unresolved cell left, the material grant included');
  assertEqual(ctx.selectUnitCastExecution(baseUnitInput({
    version: 'com2_warlord_1.5.12.9', modernAttacks: {},
    identity: { version: 'com2_warlord_1.5.12.9', templateId: 50, isHero: false,
      baseRace: 'High Men', baseFantastic: false },
    weapon: 'mithril', armor: 'orihalcon' })).qualification().mode, 'cast',
  'a Warlord armour material beside a non-adamantium weapon qualifies');

  // C08.D: the DOS blade/wind casts and the MoM Metal Fires global. The three controls take three
  // different routes, which is the point of the subtask: SPELLDAT gives Guardian Wind class 1,
  // Flame Blade class 15 and Metal Fires class 10, and only the first two are unit casts at all.
  const c08Identity = (version, race, fantastic = false) => ({ version, templateId: 50,
    isHero: false, baseRace: race, baseFantastic: fantastic });
  const c08 = (version, marked, over = {}) => ctx.deriveUnitStats(baseUnitInput({ version,
    identity: c08Identity(version, over.race || 'High Men', !!over.fantastic),
    atk: 3, rtb: over.rtbType ? 3 : 0, rtbType: over.rtbType || 'none', def: 2, res: 3, hp: 8,
    unitType: over.fantastic ? 'fantastic_chaos' : 'normal',
    markedAbilities: marked }));
  const c08Admission = result => (result.castExecution.admissions || [])
    .filter(event => event.kind === 'admission');
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    // Guardian Wind is SPELLDAT record 44, class 1 — the friendly type-0x14 entry, which reaches
    // DI=1 without the race predicate. Its battle bit grants calculated Missile Immunity at the
    // region-c consumer, which is the write the cast has to make visible.
    const wind = c08(version, { guardianWind: true }, { rtbType: 'missile' });
    assertEqual(wind.castExecution.mode, 'cast',
      `${version}: a marked Guardian Wind uses native execution`);
    assert(c08Admission(wind).every(event => event.admitted),
      `${version}: class 1 admits an ordinary friendly target with no carrier collision`);
    assertEqual(wind.abilities.missileImmunity, true,
      `${version}: the admitted Guardian Wind bit reaches its Missile Immunity consumer`);
    // A second attempt reads the presence the first one left, rather than writing twice.
    const windProgram = ctx.buildUnitCastProgram(version);
    const windInput = baseUnitInput({ version, identity: c08Identity(version, 'High Men'),
      atk: 3, hp: 8, markedAbilities: { guardianWind: true } });
    const windState = ctx.createCastState(version, windProgram.prepare(windInput));
    const windRequest = ctx.unitCastRequests(windInput)[0];
    ctx.executeCastRequests(windState, windProgram,
      [windRequest, { ...windRequest, id: `${windRequest.id}:second` }]);
    const windAdmissions = windState.events.filter(event => event.kind === 'admission');
    assert(windAdmissions[0].admitted && !windAdmissions[1].admitted,
      `${version}: a repeated Guardian Wind is refused from its own battle carrier`);

    // Flame Blade is class 15, so it takes Holy Weapon's entry and its target-kind predicate:
    // the type-0x15 gate at `combat.c` L862F9 tests the battle race in MoM and the permanent type
    // byte in CoM 1. An ordinary race passes it in every build.
    const blade = c08(version, { flameBlade: true }, { rtbType: 'missile' });
    assertEqual(blade.castExecution.mode, 'cast',
      `${version}: a marked Flame Blade uses native execution`);
    assert(c08Admission(blade).every(event => event.admitted),
      `${version}: class 15 admits an ordinary-race target`);
    // The two MoM builds add +2 melee; CoM 1's block adds +3. The missile write is +2 in all
    // three, and CoM 1's nopped Thrown test is asserted by the existing blade fixtures.
    assertEqual(blade.atk, version === 'com_6.08' ? 6 : 5,
      `${version}: the admitted Flame Blade reaches melee`);
    assertEqual(blade.rtb, 5, `${version}: the admitted Flame Blade reaches a missile slot`);
    assertEqual(blade.weapon, 'magic',
      `${version}: the admitted Flame Blade upgrades a normal weapon to magic`);
  }
  // The version split the class-15 predicate makes, and the reason it is not one rule: MoM reads
  // the battle race byte, so every fantastic realm (>= RACE_FIRST_FANTASTIC, `combat.c`) is
  // refused, while CoM 1 reads the permanent type byte instead and admits the same card. The flat
  // path applied Flame Blade to both, so this is the calculator moving to the binary.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00']) {
    const refused = c08(version, { flameBlade: true }, { race: 'Chaos', rtbType: 'missile' });
    assertEqual(refused.castExecution.mode, 'cast',
      `${version}: the refusal belongs to the migrated domain`);
    assert(c08Admission(refused).some(event => !event.admitted
      && event.reason.includes('0x0F')),
    `${version}: MoM refuses Flame Blade on a fantastic-realm target at the battle-race gate`);
    assertEqual(refused.atk, 3, `${version}: a refused Flame Blade writes no melee bonus`);
    assertEqual(refused.rtb, 3, `${version}: a refused Flame Blade writes no ranged bonus`);
  }
  const com1Blade = c08('com_6.08', { flameBlade: true }, { race: 'Chaos', rtbType: 'missile' });
  assert(c08Admission(com1Blade).every(event => event.admitted),
    'CoM 1 reads the permanent type byte, so a fantastic-realm card is still admitted');
  assertEqual(com1Blade.atk, 6, 'CoM 1 Flame Blade reaches melee on a fantastic-realm card');
  // F309.2: the refusal wording, on the arm the corpus reaches but cannot read. The fixtures state
  // the numbers on both sides of the derived cut; what no fixture can see is which of the two
  // strings `com1NormalCeilingRefusal` picked, and the branch is chosen by the same `type === null`
  // the admit path tests — so a swapped pairing would be silent. One line here, no new suite.
  const com1DerivedRefusal = ctx.deriveUnitStats(baseUnitInput({ version: 'com_6.08',
    identity: { version: 'com_6.08', templateId: null, isHero: false, baseRace: 'Chaos',
      baseFantastic: true },
    atk: 3, def: 2, res: 3, hp: 8, markedAbilities: { flameBlade: true } }));
  assertEqual(com1DerivedRefusal.castExecution.mode, 'cast',
    'CoM 1: a custom Fantastic card reaches the migrated executor');
  assert(c08Admission(com1DerivedRefusal).some(event => !event.admitted
    && event.reason.includes('derived form of the 0x97 ceiling')),
  'CoM 1: a card stating no type byte is refused in the words of the derived ceiling, not of a byte it never stated');

  // Metal Fires is class 10 with no unit target: it is a battlefield global, so it joins the
  // scope without becoming a request. Its block is compiled into the two MoM builds alone.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00']) {
    const fires = c08(version, { metalFires: true }, { rtbType: 'missile' });
    assertEqual(fires.castExecution.mode, 'cast',
      `${version}: a marked Metal Fires uses native execution`);
    assertEqual(ctx.unitCastRequests(baseUnitInput({ version,
      identity: c08Identity(version, 'High Men'), markedAbilities: { metalFires: true } })).length, 0,
    `${version}: the Metal Fires global is no unit cast request`);
    assertEqual(fires.atk, 4, `${version}: native Metal Fires adds its melee point`);
    assertEqual(fires.rtb, 4, `${version}: native Metal Fires adds its missile point`);
    // The block's third write. It used to live only in the flat publisher's reconstruction, so
    // native execution published a normal weapon and the Weapon Immunity bypass was lost.
    assertEqual(fires.weapon, 'magic',
      `${version}: native Metal Fires performs its own magic-weapon write`);
    // Flame Blade supersedes the whole block, the engine's `!(ench & UE_FLAME_BLADE)` term, read
    // against the carrier the admitted blade cast has just written.
    const both = c08(version, { flameBlade: true, metalFires: true }, { rtbType: 'missile' });
    assertEqual(both.atk, 5,
      `${version}: an admitted Flame Blade withholds the Metal Fires melee point`);
    assertEqual(both.rtb, 5,
      `${version}: an admitted Flame Blade withholds the Metal Fires ranged point`);
  }
  // CoM 1 compiles no Metal Fires block, so the control is outside the scope rather than in it.
  assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'com_6.08',
    identity: c08Identity('com_6.08', 'High Men'),
    markedAbilities: { metalFires: true } })).qualification().mode, 'flat',
  'CoM 1 builds no Metal Fires block, so the stated global stays outside the DOS C08 scope');
  // The scope is marked-only, and the modern builds keep rejecting all three until C08.M.
  for (const key of ['guardianWind', 'flameBlade']) {
    assertEqual(ctx.selectUnitCastExecution(baseUnitInput({ version: 'mom_1.31',
      identity: c08Identity('mom_1.31', 'High Men'),
      innateAbilities: { [key]: true } })).qualification().mode, 'flat',
    `an innate-stated ${key} is not a cast this executor may invent`);
  }
  // C08.M closes the modern half, and the three controls take two routes rather than three.
  // Each build's `spells.ini` names the record: Guardian Wind is [44] `SpellTypeGroup=1` in both
  // builds; Flame Blade is [86] group 15 in base CoM2 and the custom [281] group 15 in Warlord;
  // and Warlord's [86] is Fiery Fury, group 1 with its own `EnchantmentID=84`. Group 1 is the
  // ordinary friendly unit buff, while group 15 reads the permanent `BaseUnits[].Fantastic` flag
  // ($0053DC9A/$0053DCC5, `F264.1.evidence.md`) — the predicate the migrated Holy Weapon handler
  // already applies, which Flame Blade inherits because it belongs to the group, not the record.
  // Metal Fires has no modern half at all: its block is compiled into the two MoM builds alone.
  const c08m = (version, marked, over = {}) => ctx.deriveUnitStats(baseUnitInput({ version,
    atk: 4, def: 2, res: 4, hp: 9, figs: 2, hitChance: 70,
    unitType: over.fantastic ? 'fantastic_chaos' : 'normal',
    identity: { version, templateId: 50, isHero: false,
      baseRace: over.fantastic ? 'Chaos' : 'High Men', baseFantastic: !!over.fantastic },
    modernAttacks: { ranged: { strength: 3, type: over.rangedType || 'missile' } },
    markedAbilities: marked }));
  const c08mAdmissions = result => (result.castExecution.admissions || [])
    .filter(event => event.kind === 'admission');
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const wind = c08m(version, { guardianWind: true });
    assertEqual(wind.castExecution.mode, 'cast',
      `${version}: a marked Guardian Wind uses native execution`);
    assert(c08mAdmissions(wind).every(event => event.admitted),
      `${version}: group 1 admits an ordinary friendly target with no carrier collision`);
    assertEqual(wind.abilities.missileImmunity, true,
      `${version}: the admitted Guardian Wind bit reaches its Missile Immunity consumer`);
    // The carrier is the permanent record's combat layer, so a second attempt finds it occupied.
    const windProgram = ctx.buildUnitCastProgram(version);
    const windInput = baseUnitInput({ version, atk: 4, hp: 9, modernAttacks: {},
      identity: { version, templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
      markedAbilities: { guardianWind: true } });
    const windState = ctx.createCastState(version, windProgram.prepare(windInput));
    const windRequest = ctx.unitCastRequests(windInput)[0];
    ctx.executeCastRequests(windState, windProgram,
      [windRequest, { ...windRequest, id: `${windRequest.id}:second` }]);
    const windAdmissions = windState.events.filter(event => event.kind === 'admission');
    assert(windAdmissions[0].admitted && !windAdmissions[1].admitted,
      `${version}: a repeated Guardian Wind is refused from its own combat carrier`);

    const blade = c08m(version, { flameBlade: true });
    assertEqual(blade.castExecution.mode, 'cast',
      `${version}: a marked Flame Blade uses native execution`);
    assert(c08mAdmissions(blade).every(event => event.admitted),
      `${version}: group 15 admits a permanent non-Fantastic target`);
    assertEqual(blade.atk, 7, `${version}: the admitted Flame Blade adds the modern melee 3`);
    assertEqual(blade.weapon, 'magic',
      `${version}: the admitted Flame Blade upgrades a normal weapon to magic`);
    // The group-15 refusal. The flat path applied the blade to every unit, so this moves numbers:
    // a permanent-Fantastic card keeps its base melee and its normal weapon.
    const refused = c08m(version, { flameBlade: true }, { fantastic: true });
    assertEqual(refused.castExecution.mode, 'cast',
      `${version}: the refusal belongs to the migrated domain`);
    assert(c08mAdmissions(refused).some(event => !event.admitted
      && event.reason.includes('group 15')),
    `${version}: group 15 refuses a permanent-Fantastic Flame Blade target`);
    assertEqual(refused.atk, 4, `${version}: a refused Flame Blade writes no melee bonus`);
    assertEqual(refused.weapon, 'normal',
      `${version}: a refused Flame Blade makes no magic-weapon write`);
  }
  // F282 admits Fiery Fury, and the claim inverts into a version difference rather than a flat
  // expectation. C08.M held the key out because admitting it reached the combat-summon
  // `BASEFANTASTIC` record disagreement; F281 settled that — `CombatSummonUnit` writes the
  // permanent flag at $005CBFF2 before its `RecalculateUnits` call and the recalculation
  // re-asserts it at $00599FA8, so both records agree. What still keeps the key out of base
  // CoM2 is the record itself: `spells.ini` [86] is Flame Blade in that build, while Warlord
  // moved Flame Blade to [281] and made [86] Fiery Fury. So base CoM2 ships no Fiery Fury record
  // at all, and `modernC08KeyInScope` gates the key to Warlord.
  const furyScope = version => ctx.selectUnitCastExecution(baseUnitInput({ version,
    modernAttacks: {}, markedAbilities: { fieryFury: true } })).qualification().mode;
  assertEqual(furyScope('com2_warlord_1.5.12.9'), 'cast',
    'Warlord: a stated Fiery Fury is an admitted cast in the modern C08 scope');
  assertEqual(furyScope('com2_1.05.11'), 'flat',
    'CoM 2: a stated Fiery Fury stays outside the scope, the build having no such record');
  // What C08.M settled for it is the carrier. Every consumer used to read the card's ability map;
  // they read the record now. Since F282 the two paths write it differently: the flat path still
  // fires `buffs:fieryFury:cast` from the mark, while the cast path clears the mark and makes the
  // admitted request's own `fieryFury.write` the single route. The published answer is unchanged
  // either way, and the flag still has one home. The script's non-Fantastic arm
  // grants the blade rather than its own melee bonus — `SETENCHANTMENTFLAG(U,EncFlameBlade,0,1)`
  // — so the compiled blade consumer supplies the +3.
  const fury = c08m('com2_warlord_1.5.12.9', { fieryFury: true });
  assertEqual(fury.atk, 7,
    'Warlord: Fiery Fury reaches melee through the blade flag it grants on the record');
  assertEqual(fury.weapon, 'magic', 'Warlord: Fiery Fury bypasses Weapon Immunity');
  // The carrier claim survives F282, but its witness moves and gets stronger. Before, the mark
  // was left uncleared and `buffs:fieryFury:cast` fired from it; now the mark is cleared like
  // every other admitted cast's and the handler's own `fieryFury.write` routine is the single
  // route into the record. So the check asks for the admitted request and its native write
  // rather than for the flat path's step id — a positioned write either way, never an
  // ability-map read, which is what the claim has always been about.
  assert(fury.castExecution.invocations.some(call => call.routine === 'fieryFury.write'),
    'Warlord: the Fiery Fury carrier write is the admitted cast\'s native write');
  assert(fury.castExecution.admissions.some(event => event.kind === 'admission'
    && event.requestId.endsWith(':fieryFury:0') && event.admitted),
  'Warlord: the Fiery Fury request is admitted as a group-1 buff with no target predicate');
  // The single-write claim that justifies clearing the mark. `fieryFury.write` runs the same step
  // object the flat path uses, so its id is still `fieryFury:cast`; what must not happen is the
  // step firing twice — once from an uncleared mark and once from the admitted request. Exactly
  // one native invocation, exactly one execution-trace firing, and none in `statTrace`, which
  // `publish` filters because the write lands on `BaseUnits[0]`.
  assertEqual(fury.castExecution.invocations
    .filter(call => call.routine === 'fieryFury.write').length, 1,
  'Warlord: the admitted Fiery Fury cast writes its carrier exactly once');
  assertEqual(fury.castExecution.executionTrace
    .filter(event => event.id === 'fieryFury:cast').length, 1,
  'Warlord: the cleared mark leaves the admitted request as the only firing of the carrier step');
  // The two do not stack: one blade flag, one melee bonus.
  const both = c08m('com2_warlord_1.5.12.9', { fieryFury: true, flameBlade: true });
  assertEqual(both.atk, 7, 'Warlord: Fiery Fury and Flame Blade share one melee bonus');

  // C09.a.D / C09.a.M: the physical armor/strength casts — Iron Skin, Stone Skin, Giant Strength.
  //
  // **What is asserted here is structural, and the numbers are fixtures.** The migration moved no
  // number: an A/B probe over all five builds and every subset of the three keys left
  // `PROBE.before.txt` and `PROBE.after.txt` byte-identical once the `mode` field is normalised,
  // so no value moved on any of the 66 rows. (51 of those rows move `flat` -> `cast`; the other 15
  // are the `none` subset, which marks no key and so has no cast to admit.) The arithmetic the
  // corpus already pinned it keeps pinning — `ironSkinDef`, `stoneSkinDef`,
  // `ironSkinStoneSkinNoStack` and the three `giantStrength*`, all of them MoM — and the three
  // cases it did *not* cover entered as fixtures rather than as assertions here:
  // `ironSkinDefCoM2`, `ironSkinReachesPermanentFantasticCoM2` (the discriminating one: group 1
  // admits for def 7 where a group-15 gate would refuse for 2) and `giantStrengthZeroMelee`.
  // What belongs here is the part no published number reaches — which admission runs, what
  // refuses a repeat, and which builds have the carrier at all — this being the suite whose row
  // names cast admission and record ownership.
  //
  // The DOS admission is the non-class form, and that is forced rather than chosen: no SPELLDAT
  // class or SI is recorded for any of the three, so C08.D's class-1/class-15 split above cannot
  // be mirrored without inventing a gate. Hence no kind/race predicate is asserted here — the
  // absence is the claim.
  {
    const c09Card = (version, marked, over = {}) => ctx.deriveUnitStats(baseUnitInput({ version,
      identity: c08Identity(version, 'High Men'),
      atk: 3, def: 2, res: 3, hp: 8, markedAbilities: marked, ...over }));
    for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
      // CoM 1 reused 0x0800 for Focus Magic and 0x08000000 for Orihalcon, so Iron Skin is the only
      // one of the three it carries.
      const keys = version === 'com_6.08' ? ['ironSkin'] : ['ironSkin', 'stoneSkin', 'giantStrength'];
      for (const key of keys) {
        const run = c09Card(version, { [key]: true });
        assertEqual(run.castExecution.mode, 'cast',
          `${version}: a marked ${key} uses native execution`);
        assert(c08Admission(run).every(event => event.admitted),
          `${version}: the non-class DOS admission admits an ordinary friendly target for ${key}`);
        // The mark is cleared, so the admitted handler's routine is the single route in.
        assertEqual(run.castExecution.invocations
          .filter(call => call.routine === `${key}.write`).length, 1,
        `${version}: the admitted ${key} writes its carrier exactly once`);
        // The three-carrier presence test, read against the mask the first attempt wrote.
        const program = ctx.buildUnitCastProgram(version);
        const input = baseUnitInput({ version, identity: c08Identity(version, 'High Men'),
          atk: 3, def: 2, res: 3, hp: 8, markedAbilities: { [key]: true } });
        const state = ctx.createCastState(version, program.prepare(input));
        const request = ctx.unitCastRequests(input)[0];
        ctx.executeCastRequests(state, program,
          [request, { ...request, id: `${request.id}:second` }]);
        const admissions = state.events.filter(event => event.kind === 'admission');
        assert(admissions[0].admitted && !admissions[1].admitted,
          `${version}: a repeated ${key} is refused from its own battle carrier`);
      }
    }
    // MoM's else-arm (+5 and never +6), the two defence writes and Giant Strength's melee point
    // are numbers, so they are fixtures and not assertions: `ironSkinDef`, `stoneSkinDef`,
    // `ironSkinStoneSkinNoStack`, `giantStrengthMelee` and `giantStrengthZeroMelee`, the last of
    // which pins `bu->melee > 0` (131:0x8F607) against a base-0 melee card whose thrown +1 still
    // lands. Restating them here would give each fact a second home.
    //
    // CoM 1 and both modern builds compile neither block, so the executor may not invent a cast.
    for (const version of ['com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9']) {
      const modernShape = version.startsWith('com2') ? { modernAttacks: {} } : {};
      for (const key of ['stoneSkin', 'giantStrength']) {
        assertEqual(ctx.unitCastRequests(baseUnitInput({ version, ...modernShape,
          identity: c08Identity(version, 'High Men'),
          markedAbilities: { [key]: true } })).length, 0,
        `${version}: has no ${key} record, so a stated one is no cast request`);
      }
    }
    // C09.a.M. `spells.ini` [24] is `SpellTypeGroup=1` in both modern builds — the ordinary
    // friendly unit buff with no target predicate — so Iron Skin takes Guardian Wind's admission
    // and not Flame Blade's group-15 shape. The Fantastic card is what separates the two.
    for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
      const iron = c08m(version, { ironSkin: true });
      assertEqual(iron.castExecution.mode, 'cast',
        `${version}: a marked Iron Skin uses native execution`);
      assert(c08mAdmissions(iron).every(event => event.admitted),
        `${version}: group 1 admits an ordinary friendly target`);
      assertEqual(iron.castExecution.invocations
        .filter(call => call.routine === 'ironSkin.write').length, 1,
      `${version}: the cleared mark leaves the admitted request as the only carrier write`);
      // The +5 the admission reaches on each card is `ironSkinDefCoM2` and
      // `ironSkinReachesPermanentFantasticCoM2`; what is asserted here is the admission itself.
      const fantastic = c08m(version, { ironSkin: true }, { fantastic: true });
      assert(c08mAdmissions(fantastic).every(event => event.admitted),
        `${version}: group 1 carries no target predicate, so permanent Fantastic does not refuse it`);
    }
  }

  // C09.b.D / C09.b.M: the figure-dependent life buffs — Endurance and Lionheart.
  //
  // **Structural only; every number this row touches is a fixture.** The migration moved no
  // value. An A/B probe over five builds, six card shapes and every subset of the two keys left
  // all 96 surviving rows byte-identical once `mode` is normalised: 36 move `flat` -> `cast` and
  // 60 stay flat, marking neither key and so having no cast to admit. The arithmetic stays in the
  // corpus — `enduranceDefenseCoM`, `enduranceHpBonusCoM2`, `enduranceHpMinimumCoM2` and the
  // `lionheart*` family — together with the one case the corpus could not see and which entered
  // as a fixture rather than as an assertion here: `lionheartHpUnflooredCoM2`, where 9 figures
  // take `floor(8/9) = 0` against Endurance's `max(1, floor(4/9))` of 1 on the same card. That
  // fixture is the sole home of the floor asymmetry; restating it here would give it a second.
  //
  // The other 24 probe rows halt, and that is the pre-existing rule rather than this row's doing.
  // Stating Endurance on either MoM build now stops in `seedNonStatRecordFields`, because the key
  // became a record field and MoM's origin table gives it no row (F253.1). `stoneSkin` and
  // `giantStrength` already produced exactly that halt off MoM before this row, which was checked
  // against the pre-migration tree rather than assumed. INV-2 covers the UI half: the Endurance
  // control is hidden outside CoM 1 and the two modern builds.
  //
  // The DOS admission is the non-class form, and it is forced rather than chosen: no SPELLDAT
  // class or SI is recorded for either spell on any DOS build, and MoM ships no transcribed spell
  // table at all, so C08.D's class-keyed split cannot be mirrored without inventing a gate. No
  // kind/race predicate is asserted below — the absence is the claim.
  {
    const c09bCard = (version, marked, over = {}) => ctx.deriveUnitStats(baseUnitInput({ version,
      identity: c08Identity(version, 'High Men'),
      atk: 3, def: 2, res: 3, hp: 8, figs: 2, markedAbilities: marked, ...over }));
    for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
      // MoM carries the Endurance bit 0x00002000 but compiles no Endurance stat block — only the
      // movement consumer at 131:0x9860E, which is out of scope — so Lionheart is the only one of
      // the two whose stats those builds move.
      const keys = version === 'com_6.08' ? ['lionheart', 'endurance'] : ['lionheart'];
      for (const key of keys) {
        const run = c09bCard(version, { [key]: true });
        assertEqual(run.castExecution.mode, 'cast',
          `${version}: a marked ${key} uses native execution`);
        assert(c08Admission(run).every(event => event.admitted),
          `${version}: the non-class DOS admission admits an ordinary friendly target for ${key}`);
        // The mark is cleared, so the admitted handler's routine is the single route in.
        assertEqual(run.castExecution.invocations
          .filter(call => call.routine === `${key}.write`).length, 1,
        `${version}: the admitted ${key} writes its carrier exactly once`);
        // The three-carrier presence test, read against the mask the first attempt wrote.
        const program = ctx.buildUnitCastProgram(version);
        const input = baseUnitInput({ version, identity: c08Identity(version, 'High Men'),
          atk: 3, def: 2, res: 3, hp: 8, markedAbilities: { [key]: true } });
        const state = ctx.createCastState(version, program.prepare(input));
        const request = ctx.unitCastRequests(input)[0];
        ctx.executeCastRequests(state, program,
          [request, { ...request, id: `${request.id}:second` }]);
        const admissions = state.events.filter(event => event.kind === 'admission');
        assert(admissions[0].admitted && !admissions[1].admitted,
          `${version}: a repeated ${key} is refused from its own battle carrier`);
      }
      if (version !== 'com_6.08') {
        // MoM has no Endurance record, so the executor may not invent a request for one. The
        // derivation itself halts on the stated key; this asks the chain, which does not.
        assertEqual(ctx.unitCastRequests(baseUnitInput({ version,
          identity: c08Identity(version, 'High Men'),
          markedAbilities: { endurance: true } })).length, 0,
        `${version}: has no Endurance record, so a stated one is no cast request`);
      }
    }
    // C09.b.M. Both builds ship [123] group 1 `CastingLocation=1` and [141] group 1
    // `CastingLocation=0`, so the two keys take different arms of the same engine. That split is
    // this row's distinguishing structural claim and no published number reaches it.
    for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
      for (const key of ['lionheart', 'endurance']) {
        const run = c09bCard(version, { [key]: true }, { modernAttacks: {} });
        assertEqual(run.castExecution.mode, 'cast',
          `${version}: a marked ${key} uses native execution`);
        assert(c08mAdmissions(run).every(event => event.admitted),
          `${version}: group 1 admits an ordinary friendly target for ${key}`);
        assertEqual(run.castExecution.invocations
          .filter(call => call.routine === `${key}.write`).length, 1,
        `${version}: the cleared mark leaves the admitted ${key} request as the only carrier write`);
        // Group 1 carries no target predicate, so a permanently Fantastic target is admitted.
        // This is what separates the choice made here from Flame Blade's group-15 shape.
        const fantastic = c09bCard(version, { [key]: true }, { modernAttacks: {}, fantastic: true,
          unitType: 'fantastic_chaos',
          identity: { version, templateId: 50, isHero: false, baseRace: 'Chaos', baseFantastic: true } });
        assert(c08mAdmissions(fantastic).every(event => event.admitted),
          `${version}: group 1 carries no target predicate for ${key}, so permanent Fantastic does not refuse it`);
      }
      // The `CastingLocation` split itself: Endurance is overland-only and therefore leads the
      // chain, ahead of the combat transition, while Lionheart takes an ordinary combat position.
      const requests = ctx.unitCastRequests(baseUnitInput({ version,
        atk: 3, def: 2, res: 3, hp: 8, figs: 2, modernAttacks: {},
        identity: { version, templateId: 50, isHero: false, baseRace: 'High Men', baseFantastic: false },
        markedAbilities: { endurance: true, lionheart: true } }));
      assertEqual(requests.map(request => `${request.key}:${request.context}`).join(','),
        'endurance:overland,lionheart:combat',
        `${version}: spells.ini CastingLocation puts Endurance overland ahead of combat Lionheart`);
    }
  }

  // C09.c.D / C09.c.M: the terrain-link cast — Land Linking, and Warlord's Nature Link rename.
  //
  // **Structural only; every number this row touches is a fixture.** The migration moved no value:
  // an A/B probe over five builds, six card shapes and both subsets of the one calc key left every
  // surviving row byte-identical once `mode` is normalised. The arithmetic stays in the corpus —
  // the `landLinking*` and `natureLink*` families, which already carry the group-1 admission
  // case: `landLinkingFantasticDefenseCoM2` is a permanently Fantastic base-CoM2 card — its
  // `unitType: 'fantastic_nature'` becomes `baseFantastic: true` in `presetIdentity`
  // (`card_state.js`) — and pins 3.000 where a group-15 refusal would leave def 0 and 5.000.
  // What belongs here is the part no published number reaches: which admission runs, which arm
  // each build casts on, and which builds hold the carrier at all.
  //
  // **The two spells are one calc key**, so `natureLink` is not probed separately — the derivation
  // sees `landLinking` from either control.
  //
  // The DOS admission is the non-class form, forced rather than chosen: no SPELLDAT class or SI is
  // recorded for Land Linking on any DOS build. No kind/race predicate is asserted — the absence
  // is the claim.
  {
    const c09cIdentity = (version, fantastic = false) => ({ version, templateId: 50,
      isHero: false, baseRace: fantastic ? 'Nature' : 'High Men', baseFantastic: fantastic });
    const c09cCard = (version, marked, over = {}) => ctx.deriveUnitStats(baseUnitInput({ version,
      identity: c09cIdentity(version, !!over.fantastic), atk: 3, def: 2, res: 3, hp: 8, figs: 2,
      unitType: over.fantastic ? 'fantastic_nature' : 'normal',
      ...(version.startsWith('com2') ? { modernAttacks: {} } : {}),
      markedAbilities: marked }));

    // CoM 1 is the one DOS build with this cast. MoM renamed nothing — CoM 1 did: `UE_LAND_LINK`
    // is an alias of `UE_PATH_FINDING`, so MoM holds a different effect in 0x80, and it compiles
    // no Land Link block for this one: `unitcalc.c`'s MoM/CP preprocessor branch (`:736-968`)
    // names `UE_PATH_FINDING`/`UE_LAND_LINK`/`0x00000080` nowhere at all.
    {
      const run = c09cCard('com_6.08', { landLinking: true });
      assertEqual(run.castExecution.mode, 'cast',
        'com_6.08: a marked Land Linking uses native execution');
      assert(c08Admission(run).every(event => event.admitted),
        'com_6.08: the non-class DOS admission admits an ordinary friendly target for Land Linking');
      // The mark is cleared, so the admitted handler's routine is the single route in.
      assertEqual(run.castExecution.invocations
        .filter(call => call.routine === 'landLinking.write').length, 1,
      'com_6.08: the admitted Land Linking writes its carrier exactly once');
      // The three-carrier presence test, read against the mask the first attempt wrote.
      const program = ctx.buildUnitCastProgram('com_6.08');
      const input = baseUnitInput({ version: 'com_6.08', identity: c09cIdentity('com_6.08'),
        atk: 3, def: 2, res: 3, hp: 8, markedAbilities: { landLinking: true } });
      const state = ctx.createCastState('com_6.08', program.prepare(input));
      const request = ctx.unitCastRequests(input)[0];
      ctx.executeCastRequests(state, program, [request, { ...request, id: `${request.id}:second` }]);
      const admissions = state.events.filter(event => event.kind === 'admission');
      assert(admissions[0].admitted && !admissions[1].admitted,
        'com_6.08: a repeated Land Linking is refused from its own battle carrier');
    }
    // MoM holds no Land Link carrier, so the executor may not invent a request for one. The
    // derivation itself halts on the stated key (F253.1, the origin table giving it no MoM row);
    // this asks the chain, which does not.
    for (const version of ['mom_1.31', 'mom_cp_1.60.00']) {
      assertEqual(ctx.unitCastRequests(baseUnitInput({ version, identity: c09cIdentity(version),
        markedAbilities: { landLinking: true } })).length, 0,
      `${version}: holds Path Finding in 0x80, so a stated Land Linking is no cast request`);
    }

    // C09.c.M. Both builds ship `spells.ini` [16] as group 1, so neither takes group 15's
    // permanent-Fantastic refusal — and **the two builds cast it on different arms**, which is
    // this row's distinguishing structural claim and the first time in C09 that one calc key
    // needed per-build placement.
    for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
      const run = c09cCard(version, { landLinking: true });
      assertEqual(run.castExecution.mode, 'cast',
        `${version}: a marked Land Linking / Nature Link uses native execution`);
      assert(c08mAdmissions(run).every(event => event.admitted),
        `${version}: group 1 admits an ordinary friendly target`);
      assertEqual(run.castExecution.invocations
        .filter(call => call.routine === 'landLinking.write').length, 1,
      `${version}: the cleared mark leaves the admitted request as the only carrier write`);
      // The cleared mark plus a published carrier is what keeps **both** consumers reachable:
      // one mark drives `c:landLinking` and, on Warlord, `b:natureLink` in an earlier region.
      assertEqual(run.abilities.landLinking, true,
        `${version}: the admitted cast publishes the carrier the effect steps read`);
      const fantastic = c09cCard(version, { landLinking: true }, { fantastic: true });
      assert(c08mAdmissions(fantastic).every(event => event.admitted),
        `${version}: group 1 carries no target predicate, so permanent Fantastic does not refuse it`);
      // The arm itself. Base CoM2's [16] is `CastingLocation=1` — overland only — so its request
      // leads the chain and enters through the overland store; Warlord's is `2`, the file
      // legend's "same as 0", so it is an ordinary combat cast and never touches that store.
      const overland = version === 'com2_1.05.11';
      assertEqual(ctx.unitCastRequests(baseUnitInput({ version, modernAttacks: {},
        identity: c09cIdentity(version), atk: 3, def: 2, res: 3, hp: 8, figs: 2,
        markedAbilities: { landLinking: true } }))[0].context,
      overland ? 'overland' : 'combat',
      `${version}: spells.ini CastingLocation decides the arm this build casts Land Linking on`);
      assertEqual(run.castExecution.invocations.some(call => call.routine === 'modern.overland.entry'),
        overland,
        `${version}: the overland store is entered exactly where the record is overland-only`);
    }
  }

  // C11.D closes the DOS half of the elemental casts. F272.3 already migrated the two requests
  // themselves, and the checks above it assert their admission, carrier and continuation
  // structure. What C11.D adds is the part that only became reachable once T07.D admitted the
  // stated loadout and C08.D admitted the blade/wind casts: an elemental cast now has to keep
  // qualifying when those inputs are active *beside* it, and its bonus has to survive the
  // combination. Neither is visible to the F272.3 block, which states no second active input.
  const c11Identity = version => ({ version, templateId: 50, isHero: false,
    baseRace: 'High Men', baseFantastic: false });
  const c11Input = (version, marked, over = {}) => baseUnitInput({ version,
    identity: c11Identity(version), atk: 3, rtb: 3, rtbType: 'missile', def: 2, res: 3, hp: 8,
    markedAbilities: { resistElements: true, elementalArmor: true, ...marked }, ...over });
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    for (const [label, marked, over] of [
      ['a stated level and weapon material', {}, { level: 'veteran', weapon: 'mithril' }],
      ['an admitted Guardian Wind', { guardianWind: true }, {}],
      ['an admitted Flame Blade', { flameBlade: true }, {}],
      ['a loadout and a blade together', { flameBlade: true },
        { level: 'elite', weapon: 'adamantium' }],
    ]) {
      assertEqual(ctx.selectUnitCastExecution(c11Input(version, marked, over)).qualification().mode,
        'cast', `${version}: the elemental casts keep qualifying beside ${label}`);
    }
  }

  // The bonus itself is a per-attack `effectiveDefense` write. It moves no numeric card stat —
  // only the published `abilities` boolean the F272.3 block above already asserts — so an ablation
  // on `atk`/`def` would be vacuous and this has to be read through resolved combat. The boolean
  // comes from the three-carrier union under native execution rather than from the marked input,
  // so these are also what would fail if an admitted cast stopped reaching its carrier. Asserted
  // as the engine's own branch structure: MoM's Armor arm skips the Resist write
  // (`elementalExclusive`) and gates on the chaos/nature realms, while CoM 1's defense arm
  // replaced that realm test with a `ranged_type >= RAT_MAGIC_FIRST` range and dropped the
  // exclusivity, so its two writes add. (The separate NOP at com1:0x990DC belongs to the
  // *resistance* side, which stays nature-only and is not what these checks exercise.)
  //
  // Guardian Wind rides along on every card, including the no-protection baseline. It is the
  // mode-preserving control: it admits in all three builds, writes Missile Immunity alone and so
  // touches no term this magical-ranged attack reads, but it keeps the baseline in cast mode, so
  // each comparison below is within one execution mode instead of across two.
  const c11Damage = (version, marked, rtbType) => {
    const attacker = ctx.deriveUnitStats(baseUnitInput({ version, identity: c11Identity(version),
      atk: 1, rtb: 12, rtbType, def: 1, res: 5, hp: 10, figs: 1, markedAbilities: {} }));
    const defender = ctx.deriveUnitStats(baseUnitInput({ version, identity: c11Identity(version),
      atk: 1, rtb: 0, rtbType: 'none', def: 1, res: 5, hp: 40, figs: 1,
      markedAbilities: { guardianWind: true, ...marked } }));
    assertEqual(defender.castExecution.mode, 'cast',
      `${version}: the elemental damage probe compares within native execution`);
    return ctx.expectedDamage(ctx.resolveCombat(attacker, defender,
      { version, isRanged: true }).totalDmgToB);
  };
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const none = c11Damage(version, {}, 'magic_n');
    const resist = c11Damage(version, { resistElements: true }, 'magic_n');
    const armor = c11Damage(version, { elementalArmor: true }, 'magic_n');
    const both = c11Damage(version, { resistElements: true, elementalArmor: true }, 'magic_n');
    assert(resist < none, `${version}: an admitted Resist Elements reaches the defense arm`);
    assert(armor < resist, `${version}: the Armor arm is worth more than the Resist arm`);
    if (version === 'com_6.08') {
      assert(both < armor,
        'CoM 1 removed the Armor arm\'s skip, so an admitted pair adds both defense writes');
    } else {
      assertEqual(both, armor,
        `${version}: MoM's Armor arm supersedes Resist Elements rather than adding to it`);
    }
    // The realm gate, at a realm the MoM defense arm does not name but CoM 1's range test admits.
    const sorceryNone = c11Damage(version, {}, 'magic_s');
    const sorceryBoth = c11Damage(version, { resistElements: true, elementalArmor: true }, 'magic_s');
    if (version === 'com_6.08') {
      assert(sorceryBoth < sorceryNone,
        'CoM 1 applies elemental protection to a Sorcery magical ranged attack');
    } else {
      assertEqual(sorceryBoth, sorceryNone,
        `${version}: MoM's elemental arms name chaos and nature, so Sorcery is unprotected`);
    }
  }

  // C11.M closes the modern half. Three of C11's five keys were already migrated — the elemental
  // pair by F272.3 in all five builds, Rust by its own group-16 handler and nine permanent clears
  // — so what this row admits is Warlord's Insulation and Transmute Equipment, and the two take
  // different routes because their `spells.ini` rows differ in one byte:
  //
  // | Key | Record | SpellTypeGroup | CastingLocation | EnchantmentID |
  // |---|---|---|---|---|
  // | Insulation | [252] | 1 | 0 (overland and combat) | 76 |
  // | Transmute Equipment | [264] | 15 | 1 (overland only) | 69 |
  //
  // Group 1 has no target predicate; group 15 is `SGUnitBuffNormalUnit`, whose gate reads the
  // permanent `BaseUnits[].Fantastic` ($0053DC9A/$0053DCC5, `F264.1.evidence.md`, whose
  // enumerated callers are the combat targeting paths — the overland routine is assumed to share
  // the predicate, as Apotheosis already assumes). The overland location is why Transmute
  // Equipment takes the generic overland store at `$005C4D79` — whose fragment admits exactly
  // groups 1 and 15 — and an overland request ahead of combat entry. Insulation's location 0 is
  // "overland and combat": the combat arm is the one modelled, not the one the record forces.
  const WARLORD = 'com2_warlord_1.5.12.9';
  const c11mIdentity = (fantastic = false) => ({ version: WARLORD, templateId: 50, isHero: false,
    baseRace: fantastic ? 'Chaos' : 'High Men', baseFantastic: fantastic });
  const c11m = (marked, over = {}) => ctx.deriveUnitStats(baseUnitInput({ version: WARLORD,
    atk: 4, def: 2, res: 4, hp: 9, figs: 2, hitChance: 70,
    unitType: over.fantastic ? 'fantastic_chaos' : 'normal',
    identity: c11mIdentity(over.fantastic), modernAttacks: {}, markedAbilities: marked }));
  const c11mAdmissions = result => (result.castExecution.admissions || [])
    .filter(event => event.kind === 'admission');

  const insulated = c11m({ insulation: true });
  assertEqual(insulated.castExecution.mode, 'cast',
    'Warlord: a marked Insulation uses native execution');
  // `[].every()` is true, so the list is asserted non-empty before it is asserted admitted:
  // otherwise a renamed property or `kind` tag would report success while observing nothing.
  assert(c11mAdmissions(insulated).length > 0
    && c11mAdmissions(insulated).every(event => event.admitted),
  'Warlord: group 1 admits an ordinary friendly Insulation target');
  // The carrier, and the three grants that read it. `b:insulation` asks the calculated aggregate
  // (`GetEnchantmentFlag(U,EncInsulation,0)`), which is why the cast write has to be a positioned
  // step rather than an ability-map read: native execution clears the mark.
  // The write lands on the permanent record, which `publish` filters out of `statTrace`, so the
  // execution trace is where it is visible. That trace also shows the gate doing its work: the
  // recalculation before the cast is admitted **skips** `b:insulation`, and the one after it
  // applies — which a card-mark gate could not express, since the mark is cleared either way.
  const insulationEvents0 = insulated.statExecutionTrace
    .filter(event => String(event.id) === 'insulation' || String(event.id) === 'insulation:cast');
  assert(insulationEvents0.some(event => event.id === 'insulation:cast' && event.status === 'applied'),
    'Warlord: the Insulation carrier write is a positioned step');
  assertEqual(insulationEvents0.map(event => `${event.id}:${event.status}`).join(','),
    'insulation:skipped,insulation:cast:applied,insulation:applied',
    'Warlord: b:insulation skips before its carrier is written and applies after');
  for (const flag of ['fireImmunity', 'lightningResist', 'coldImmunity']) {
    assertEqual(insulated.abilities[flag], true,
      `Warlord: the admitted Insulation reaches its ${flag} grant`);
  }
  // Publication reads the finished record, not the cleared mark (the C08.M carrier lesson).
  assertEqual(insulated.abilities.insulation, true,
    'Warlord: an admitted Insulation publishes its own ability boolean from the record');
  // A second attempt finds the combat carrier occupied.
  const insulationProgram = ctx.buildUnitCastProgram(WARLORD);
  const insulationInput = baseUnitInput({ version: WARLORD, atk: 4, hp: 9, modernAttacks: {},
    identity: c11mIdentity(), markedAbilities: { insulation: true } });
  const insulationState = ctx.createCastState(WARLORD, insulationProgram.prepare(insulationInput));
  const insulationRequest = ctx.unitCastRequests(insulationInput)[0];
  ctx.executeCastRequests(insulationState, insulationProgram,
    [insulationRequest, { ...insulationRequest, id: `${insulationRequest.id}:second` }]);
  const insulationEvents = insulationState.events.filter(event => event.kind === 'admission');
  assert(insulationEvents[0].admitted && !insulationEvents[1].admitted,
    'Warlord: a repeated Insulation is refused from its own combat carrier');

  // Insulation writes no numeric card stat: its three grants are immunities, consumed per attack.
  // A published-stat comparison is therefore vacuous on it — C11.D's trap from the other side —
  // so the effect is read through the resolver. Guardian Wind rides on both cards to hold the
  // execution mode fixed without touching any term a Fire Breath reads (the C08.D ablation
  // lesson): it admits in Warlord and writes Missile Immunity alone.
  const breather = ctx.deriveUnitStats(baseUnitInput({ version: WARLORD,
    identity: c11mIdentity(), atk: 1, hp: 10, figs: 1, hitChance: 70,
    modernAttacks: { fireBreath: { strength: 6, type: 'fire' } }, markedAbilities: {} }));
  const c11mBreathDamage = marked => {
    const defender = c11m({ guardianWind: true, ...marked });
    assertEqual(defender.castExecution.mode, 'cast',
      'Warlord: the Insulation damage probe compares within native execution');
    return ctx.expectedDamage(ctx.resolveCombat(breather, defender, { version: WARLORD }).totalDmgToB);
  };
  assert(c11mBreathDamage({ insulation: true }) < c11mBreathDamage({}),
    'Warlord: an admitted Insulation reaches the Fire Breath its Fire Immunity blocks');

  // Transmute Equipment. Its two arms are disjoint by construction — the permanent flag for every
  // admitted target, then a non-hero re-equip — and a hero is outside this domain entirely, so
  // what a card can reach here is the non-hero materials arm.
  const transmuted = c11m({ transmuteEquipment: true });
  assertEqual(transmuted.castExecution.mode, 'cast',
    'Warlord: a marked Transmute Equipment uses native execution');
  assert(c11mAdmissions(transmuted).length > 0
    && c11mAdmissions(transmuted).every(event => event.admitted),
  'Warlord: group 15 admits a permanent non-Fantastic Transmute Equipment target');
  assertEqual(transmuted.abilities.transmuteEquipment, true,
    'Warlord: the admitted cast publishes the permanent flag its later readers ask for');
  // `EncOrihalcon` is the armour material outright, worth a Resistance point.
  assertEqual(transmuted.res, 5, 'Warlord: the non-hero arm re-equips Orihalcon armour');
  // `EncAdamant` overrides `EncMithril` and `EncMagic` in the quality ladder
  // ($00598ED9..$00598F43), so the arm's three weapon flags publish as adamantium, not magic.
  assertEqual(transmuted.weapon, 'adamantium',
    'Warlord: the non-hero arm\'s three weapon flags resolve to an adamantium weapon');
  // The group-15 refusal, read off the permanent record.
  const transmuteRefused = c11m({ transmuteEquipment: true }, { fantastic: true });
  assertEqual(transmuteRefused.castExecution.mode, 'cast',
    'Warlord: the Transmute Equipment refusal belongs to the migrated domain');
  assert(c11mAdmissions(transmuteRefused).some(event => !event.admitted
    && event.reason.includes('group 15')),
  'Warlord: group 15 refuses a permanently Fantastic Transmute Equipment target');
  assertEqual(transmuteRefused.res, 4,
    'Warlord: a refused Transmute Equipment re-equips nothing');
  assertEqual(transmuteRefused.abilities.transmuteEquipment, false,
    'Warlord: a refused Transmute Equipment writes no permanent flag');

  // The two C11 halves meet at Rust, whose `SRust` arm clears `EncTransmuteEquipment` and the
  // material flags it stands for. Rust is a combat request and Transmute Equipment an overland
  // one, so this also exercises the ordering the request chain fixes.
  const rusted = c11m({ transmuteEquipment: true, rust: true });
  assertEqual(rusted.castExecution.mode, 'cast',
    'Warlord: Transmute Equipment and Rust qualify together');
  assertEqual(rusted.weapon, 'normal',
    'Warlord: Rust strips the weapon the Transmute Equipment arm had just granted');
  // `rust:clear:EncOrihalcon` takes the armour with it, so the Resistance point goes too, and the
  // ungated melee write of `d:rust` takes 4 to 1. Both are why the clears name nine flags rather
  // than the material scalars alone.
  assertEqual(rusted.res, 4, 'Warlord: Rust clears the Orihalcon armour and its Resistance point');
  assertEqual(rusted.atk, 1, 'Warlord: the Rust melee penalty applies beside the cleared materials');

  // The closure of `producer:transmuteEquipment:0` rests on one claim the assertions above do not
  // make: that `training:transmuteEquipment:materialGrant` writes on the *native* path. The cast
  // arm cannot show it — that flag comes from OLSpell — so the probe states the materials and no
  // mark at all, and reads the flag the training grant alone can have written.
  const equipped = marked => ctx.deriveUnitStats(baseUnitInput({ version: WARLORD,
    atk: 4, def: 2, res: 4, hp: 9, figs: 2, hitChance: 70, modernAttacks: {},
    identity: c11mIdentity(), weapon: 'adamantium', armor: 'orihalcon', markedAbilities: marked }));
  const granted = equipped({});
  assertEqual(granted.castExecution.mode, 'cast',
    'Warlord: the equipped pair runs natively, which is what C11.M closed');
  assertEqual(granted.abilities.transmuteEquipment, true,
    'Warlord: the training grant writes its permanent flag on the native path');
  // And it is the pair that does it: downgrade either material and the grant no longer fires.
  const halfEquipped = ctx.deriveUnitStats(baseUnitInput({ version: WARLORD,
    atk: 4, def: 2, res: 4, hp: 9, figs: 2, hitChance: 70, modernAttacks: {},
    identity: c11mIdentity(), weapon: 'mithril', armor: 'orihalcon', markedAbilities: {} }));
  assertEqual(halfEquipped.abilities.transmuteEquipment, false,
    'Warlord: a non-adamantium weapon leaves the training grant unfired');
  // Pinned rather than claimed correct: `CreateUnit.CAS` grants that base flag to prevent a
  // redundant enchantment, but the duplicate test reads the overland and combat layers only, so
  // an already-equipped unit is admitted. `PROVENANCE[transmuteEquipment:overlandSource]` carries
  // the gap; this assertion makes the behaviour visible if the gate is ever resolved the other way.
  const equippedCast = equipped({ transmuteEquipment: true });
  assert(c11mAdmissions(equippedCast).some(event => event.admitted),
    'Warlord: an already-equipped unit is admitted, the base-layer grant notwithstanding');
}
