// --- Combat Resolution: resolveCombat ---
// The phase pipeline itself. Loaded last of the combat sources; every helper it calls lives
// in the combat_*.js files listed before it in index.html, and its row labels in card_labels.js.

// Resolve a full combat exchange between attacker and defender.
// All inputs are plain objects — no DOM access.
//
// Parameters:
//   a, b: each side as the engine port publishes it: its figures and the attack calls it makes
//     (`dosCombatUnitViews`, `dos_run.js`), read through `dosClickContext` (`combat_phases.js`).
//     Only a version the engine port executes reaches here; a click it does not execute is
//     unsupported by translation (`portResolvePrepared`, `dos_run.js`) or by a reached
//     continuation of resolution whose exact distribution is not implemented.
//   opts: { version, riderChains, outputMode? }. The click's exchange is the engine's, not the card's
//     (`dosClickIsRanged`, `combat_phases.js`).
//
// Returns:
//   { unsupported } for a reached resolution support gap, otherwise
//   outputMode "means": { meanDmgToA, meanDmgToB, aRemHP, bRemHP, refusal? }
//   otherwise { phases, totalDmgToA, totalDmgToB,
//     aRemHP, aHP, aAlive, bRemHP, bHP, bAlive }
//   phases: array of { label, atkDist, defDist, atkHP, defHP, atkHPper, defHPper, atkFigs, defFigs } or null

// MoM 1.31's summon predicate compares the persistent unit type against five
// SPELLDAT unit_type words and Demon's literal 169 (131:0x9F0B2..0x9F12C).
// The words are 158, 187, 191, 192 and 194; their raw records and extraction are
// in Reference docs/DOS reconstructed/G06.R.1.evidence.md, *Spell-table words*.
// A supplied combat-summoned label does not substitute for this type test.
// PROVENANCE[dosCombatSummonPredicate]: UNVERIFIED versions=mom_1.31; gap=the predicate's spell-table words have an evidence home but no implementation-span anchor; pointer=Reference docs/DOS reconstructed/G06.R.1.evidence.md#spell-table-words
const DOS_COMBAT_SUMMON_PREDICATE_TYPES = Object.freeze({
  'mom_1.31': Object.freeze([158, 169, 187, 191, 192, 194]),
  'mom_cp_1.60.00': Object.freeze([158, 169, 187, 191, 192, 194]),
  'com_6.08': Object.freeze([153, 169, 187, 191, 192, 194]),
});

// STAT-FORMULA[dosCombatSummonPredicate]
function dosCombatSummonPredicateMatches(version, unittype) {
  return !!DOS_COMBAT_SUMMON_PREDICATE_TYPES[version]
    && DOS_COMBAT_SUMMON_PREDICATE_TYPES[version].includes(unittype);
}

function resolveCombat(a, b, opts) {
  const previousBudget = combatWorkBudget;
  if (opts.exactTimeoutMs !== undefined) {
    if (!Number.isFinite(opts.exactTimeoutMs) || opts.exactTimeoutMs < 0) throw new Error('Invalid exact timeout');
    const now = opts.clock || (() => performance.now());
    combatWorkBudget = {now, deadline:now() + opts.exactTimeoutMs, steps:0};
  }
  try {
    combatCheckpoint(true);
    const result = resolveSupportedCombat(a, b, opts);
    combatCheckpoint(true);
    return result;
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { unsupported: [error.message] };
  } finally {
    combatWorkBudget = previousBudget;
  }
}

function resolveSupportedCombat(a, b, opts) {
  const ver = opts.version;
  const meansOnly = opts.outputMode === 'means';
  if (opts.outputMode !== undefined && !meansOnly) {
    throw new Error(`resolveCombat: unknown output mode '${opts.outputMode}'.`);
  }
  if (!isMoM131Version(ver)) {
    throw new Error(`resolveCombat: ${JSON.stringify(ver)} has no engine port; its click is `
      + 'unsupported before combat resolution (`portResolvePrepared`, `dos_run.js`).');
  }
  const isRanged = dosClickIsRanged(a);
  // The rider histograms' hover chains are collected by the queries that compute the figures,
  // so they cost a trace array per query and are asked for only by the caller that renders
  // them. The matrix draws no histogram and does not ask (`Calculator/ui_matrix.js`).
  const wantChains = !meansOnly && !!opts.riderChains;

  const kernels = createCombatKernels(meansOnly);
  a = normalizeCombatUnit(a, ver, kernels);
  b = normalizeCombatUnit(b, ver, kernels);
  // The click is read from the attack calls the engine port publishes for it (`dosClickContext`,
  // `combat_phases.js`).
  const D = dosClickContext(a, b, isRanged, wantChains);
  a = D.a;
  b = D.b;

  // Blur filters hits before the defense roll. Automatic damage jumps to the poison
  // gate at 131:0x9A2D8, bypassing Blur, defense and Invulnerability. The port
  // queries the target's Blur gate; the shrinking hit loop is in the reconstruction.
  // PROVENANCE[resolveBlur]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:12:094b897d2d91784cc0d1c49b
  // ENGINE-CLAIM[resolveBlur]
  const bBlurChance = D.bBlurChance;
  const aBlurChance = D.aBlurChance;

  // MoM 1.31 First Strike requires the attacker's flag and no Negate First Strike
  // on the defender (131:0x9969A and 0x996B3).
  // PROVENANCE[resolveFirstStrike]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:33:417d660211acc935e88cba0f
  // ENGINE-CLAIM[resolveFirstStrike]
  const hasFirstStrike = D.hasFirstStrike;

  // MoM 1.31 Haste can repeat the ranged volley after its resource gate, repeats
  // thrown/breath below the gaze types, and repeats both melee and counterattack.
  // PROVENANCE[resolveHaste]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:29:0141d4ddac75745296b8cd29 | Reference docs/DOS reconstructed/combat.c@span:15:a4b4bd5d8020c411ecdd2061 | Reference docs/DOS reconstructed/combat.c@span:14:096d6fd9d6459b1e8f5e50b4 | Reference docs/DOS reconstructed/combat.c@span:14:2c609f3c6e8913b5edf87c34
  // ENGINE-CLAIM[resolveHaste]
  const aHaste = D.aHaste;
  const bHaste = D.bHaste;
  // The defender's Haste repeat is inside the counterattack block (131:0x99857).
  const bCounterHaste = bHaste && D.bCounterattacks;

  // Compute alive figures and remaining HP
  const aState = remainingUnitState(a);
  const bState = remainingUnitState(b);
  const aTotalHP = aState.totalHP;
  const aAlive = aState.alive;
  const aRemHP = aState.remHP;
  const bTotalHP = bState.totalHP;
  const bAlive = bState.alive;
  const bRemHP = bState.remHP;
  const meansResult = means => ({ meanDmgToA: means.a, meanDmgToB: means.b, aRemHP, bRemHP });

  // After zeroing Cur_Figures, BU_ApplyDamage tests the summon predicate and writes
  // the persistent unit's wp = 9 (131:0x87536..0x8755B). Publish that conditional
  // transition beside the combat result.
  // PROVENANCE[resolveSummonElimination]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:0d4b88daee0dd6fbaec9dab8
  // ENGINE-CLAIM[resolveSummonElimination]
  const dosPostEliminationState = unit => {
    if (!dosCombatSummonPredicateMatches(ver, unit.unittype)) return null;
    return {
      predicate: 'Battle_Unit_Is_Summoned_Creature',
      transition: { when: 'Cur_Figures === 0', writes: { wp: 9 } },
    };
  };

  // The target's Black Sleep adds Doom to an attack call. A Black-Sleeping defender's
  // counterattack block is not run (131:0x9975E), so the port publishes no counterattack call
  // (`D.bCounterattacks`).
  // PROVENANCE[resolveBlackSleep]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:33:70537511081d651941a315d0
  // ENGINE-CLAIM[resolveBlackSleep]
  const aBlackSleep = D.aBlackSleep;
  const bBlackSleep = D.bBlackSleep;
  // This projection branch returns an empty exchange for a sleeping attacker,
  // including empty incoming Wall of Fire and counterattack distributions.
  if (aBlackSleep) {
    if (meansOnly) return meansResult({ a: 0, b: 0 });
    return {
      phases: null,
      totalDmgToA: [1],
      totalDmgToB: [1],
      aLifeStealExpected: 0, aLifeStealRawExpected: 0,
      bLifeStealExpected: 0, bLifeStealRawExpected: 0,
      aPostCombatStateMean: initialCombatHealingStateMeans(a),
      bPostCombatStateMean: initialCombatHealingStateMeans(b),
      aPostCombatCategoryDists: deterministicCombatCategoryDists(
        { ...initialCombatHealingStateMeans(a), healedDamage: 0 },
        'the exchange a Black-Sleeping attacker resolves to, for the attacker,'),
      bPostCombatCategoryDists: deterministicCombatCategoryDists(
        { ...initialCombatHealingStateMeans(b), healedDamage: 0 },
        'the exchange a Black-Sleeping attacker resolves to, for the defender,'),
      aPostElimination: dosPostEliminationState(a),
      bPostElimination: dosPostEliminationState(b),
      aRemHP, aHP: a.hp, aAlive,
      bRemHP, bHP: b.hp, bAlive,
    };
  }
  // The call's automatic-damage flag includes the attacker's stored Doom flag,
  // Multiple Gaze's Doom addition (131:0x99B55..0x99B61), and the target's Black Sleep
  // (131:0x99EBD..0x99ECB). Automatic damage bypasses the conventional rolls.
  // PROVENANCE[resolveDoom]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:24:46869aaa74c5681bd5b16068 | Reference docs/DOS reconstructed/combat.c@span:8:36444bb08a835ae8f530a9dd | Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f
  // ENGINE-CLAIM[resolveDoom]
  const aDoomsB = D.aSharedDoomsB;
  const aMeleeDoomsB = D.aMeleeDoomsB;
  const bMeleeDoomsA = D.bMeleeDoomsA;

  // MoM 1.31 Invulnerability subtracts 2 after each conventional defense roll
  // (131:0x9A2C9). The automatic-damage branch bypasses that subtraction; gaze
  // kill rolls write their damage before it.
  // PROVENANCE[resolveInvulnerability]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:10:3044c1148946b222eed83c0b | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:24:6d5d31acad9fd8f1011fcc59
  // ENGINE-CLAIM[resolveInvulnerability]
  const aInvulnBonus = D.aInvulnBonus;
  const bInvulnBonus = D.bInvulnBonus;

  // MoM 1.31 calls BU_CauseFear(attacker, defender) for the First Strike, ordinary
  // melee and counterattack. The failed defender figures reduce the attacker's
  // melee count too, so attacker Death Immunity cannot prevent that self-fear.
  // The defender is never the fear source on these calls.
  // PROVENANCE[resolveFearDirections]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:38:1f59c58e8a9ba05dd711c071 | Reference docs/DOS reconstructed/combat.c@span:10:d37165276cfdf544efc6c269 | Reference docs/DOS reconstructed/combat.c@span:30:238807295293870e8dd465a8
  // ENGINE-CLAIM[resolveFearDirections]
  const aFear = D.aFear;
  const bFear = D.bFear;
  const bPFear = D.bPFear; // A's fear on B
  // A can fear B (an immune B shows the phase with 0 feared) only at the counterattack
  // block's call (131:0x997FB).
  const bFearedByA = aFear && D.bCounterattacks;
  const aFearBug = aFear && bPFear > 0; // v1.31 self-fear bug #2: bypasses immunity
  // B has Cause Fear but v1.31 bug #1 silences it — still show the phase.
  const showFearNoop = bFear;
  // Label for simultaneous (non-FS) fear phases: mutual = "Cause Fear", else directional.
  const hasDefenderFear = aFearBug || showFearNoop;
  const simultaneousFearLabel = hasDefenderFear && bFearedByA ? 'Cause Fear'
    : bFearedByA ? 'Attacker Cause Fear' : 'Defender Cause Fear';

  // The melee branch dispatches the shared thrown/breath/gaze slot on ranged_type
  // >= RAT_THROWN (131:0x99499), independently of melee strength. This distribution
  // is built only for a positive-strength call; BU_ProcessAttack aborts the call
  // at 131:0x99ED4 after its preliminary spell and gaze work.
  // PROVENANCE[resolveThrownAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:12:71d45ff45a406d63d3b373eb | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveThrownAdmission]
  const dosThrown = !isRanged && a.thrownType !== 'none' && a.rtb > 0 && !aBlackSleep;

  const bToBlockVsAMelee = D.bToBlockVsAMelee;
  const bToBlockVsAShared = D.bToBlockVsAShared;
  const aToBlockVsBMelee = D.aToBlockVsBMelee;
  const aToBlockVsBShared = D.aToBlockVsBShared;

  // Wall of Fire is the Fireball call Check_Wall_Of_Fire_Attack makes after its
  // square and movement gates (131:0x9EE6C), followed by BU_ApplyDamage. Read the
  // ported call from dosClickContext.
  // PROVENANCE[resolveWallOfFire]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:37:ff5177e395c761172603e836
  // ENGINE-CLAIM[resolveWallOfFire]
  const wallOfFireActive = !!D.wallOfFire;

  // The joint tracks living figures between opening phases (CLAUDE.md,
  // *Architecture*). BU_AttackTarget orders the shared attacker slot, defender gaze,
  // Wall of Fire, First Strike, counterattack, ordinary melee and Haste repeat.
  // PROVENANCE[resolveOpeningOrder]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:28:376e9a0289423769f1fb8c8b | Reference docs/DOS reconstructed/combat.c@span:37:add4fb7fb38667e01ca404aa | Reference docs/DOS reconstructed/combat.c@span:37:3a494cd686fbb20398f2e96e | Reference docs/DOS reconstructed/combat.c@span:25:b473ea9cda4d3593ef596d62 | Reference docs/DOS reconstructed/combat.c@span:30:238807295293870e8dd465a8 | Reference docs/DOS reconstructed/combat.c@span:14:2c609f3c6e8913b5edf87c34
  // ENGINE-CLAIM[resolveOpeningOrder]
  const aGazeDoomStrP = (a.effectiveDoomGaze || 0) > 0 ? a.effectiveDoomGaze : 0;
  const bGazeDoomStrP = (b.effectiveDoomGaze || 0) > 0 ? b.effectiveDoomGaze : 0;
  // The stoning and death gaze loops run before the attack-strength abort
  // (131:0x99D73..0x99ED4), with their own type and immunity gates.
  // PROVENANCE[resolveGazeBeforeStrength]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:24:6d5d31acad9fd8f1011fcc59 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveGazeBeforeStrength]
  const aStoningGazeActiveP = D.aGazeKill.stoningActive;
  const bStoningGazeActiveP = D.bGazeKill.stoningActive;
  const aDeathGazeActiveP = D.aGazeKill.deathActive;
  const bDeathGazeActiveP = D.bGazeKill.deathActive;
  const aGazeRangedActiveP = (a.effectiveGazeRanged || 0) > 0;
  const bGazeRangedActiveP = (b.effectiveGazeRanged || 0) > 0;
  const aGazeActiveP = !aBlackSleep && (aStoningGazeActiveP || aDeathGazeActiveP || aGazeDoomStrP > 0 || aGazeRangedActiveP);
  const bGazeActiveP = !bBlackSleep && (bStoningGazeActiveP || bDeathGazeActiveP || bGazeDoomStrP > 0 || bGazeRangedActiveP);

  // The defense each call was scored against, and its hover chain (`dosClickContext`).
  const bDefVsA = D.bDefVsA;
  const bDefVsAShared = D.bDefVsAShared;
  const aDefVsB = D.aDefVsB;
  const aDefVsBShared = D.aDefVsBShared;
  const defChains = D.defChains;

  // A refused click deals no damage to either side (CLAUDE.md, *Rulings*): the result of one.
  // The refusal is the one the engine port publishes: the click routines' and
  // `BU_AttackTarget`'s tests, and the city positions no two squares allow (`dosCombatUnitViews`,
  // `dos_run.js`).
  if (D.refusal) {
    if (meansOnly) return { ...meansResult({ a: 0, b: 0 }), refusal: D.refusal };
    const what = 'the refused click';
    return {
      refusal: D.refusal,
      phases: null,
      totalDmgToA: [1], totalDmgToB: [1],
      aLifeStealExpected: 0, aLifeStealRawExpected: 0,
      bLifeStealExpected: 0, bLifeStealRawExpected: 0,
      aPostCombatStateMean: initialCombatHealingStateMeans(a),
      bPostCombatStateMean: initialCombatHealingStateMeans(b),
      aPostCombatCategoryDists: deterministicCombatCategoryDists(
        { ...initialCombatHealingStateMeans(a), healedDamage: 0 }, `${what}, for the attacker,`),
      bPostCombatCategoryDists: deterministicCombatCategoryDists(
        { ...initialCombatHealingStateMeans(b), healedDamage: 0 }, `${what}, for the defender,`),
      aPostElimination: dosPostEliminationState(a),
      bPostElimination: dosPostEliminationState(b),
      aRemHP, aHP: aTotalHP, aAlive,
      bRemHP, bHP: bTotalHP, bAlive,
    };
  }

  // BU_ProcessAttack can make an Immolation Fireball call before its strength
  // abort, gated by source Immolation and target Magic Immunity. dosClickContext
  // partitions those calls by phase; an automatic spell has no defense-roll chain.
  // PROVENANCE[resolveImmolation]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:3f6b0100e33b1503e1504157 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveImmolation]
  const bImmChain = D.bImmChain;
  const aImmChain = D.aImmChain;

  if (!isRanged) {
    // The MoM 1.31 caller dispatches ordinary melee without a melee-strength gate;
    // it independently gates the defender's counterattack block on Black Sleep, which the
    // published calls carry (`D.bCounterattacks`), and its call on Figs > 0.
    // BU_ProcessAttack's strength abort ends only that individual call.
    // PROVENANCE[resolveMeleeAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:33:70537511081d651941a315d0 | Reference docs/DOS reconstructed/combat.c@span:30:238807295293870e8dd465a8 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
    // ENGINE-CLAIM[resolveMeleeAdmission]

    // Touch attack params: the melee calls' rider groups.
    const aTouchM = D.aTouchMelee;
    const bTouchM = D.bTouchMelee;

    // Read the touch parameters from the gaze call via gazeTouchParams
    // (combat_phases.js), with the same activity flags used by the gaze builder.
    const aTouchG = gazeTouchParams(D.aGaze, aGazeActiveP, aBlackSleep, wantChains);
    const bTouchG = gazeTouchParams(D.bGaze, bGazeActiveP, bBlackSleep, wantChains);

    // Gaze kill-roll probabilities (needed by buildGazeDist).
    const aGazeKill = D.aGazeKill;
    const bGazeKill = D.bGazeKill;

    // Read each phase's Immolation call from dosClickContext.
    const aImmWithThrown = !!D.aImm.thrown;
    const aImmWithGaze   = !!D.aImm.gaze;
    const bImmWithGaze   = !!D.bImm.gaze;
    const aImmWithMelee  = !!D.aImm.melee;
    const bImmWithMelee  = !!D.bImm.melee;

    // Per-cell fear distributions take the living count and B's record figure
    // count separately. The latter bounds BU_CauseFear's rolls; its failed count
    // comes off the attacking count at the caller's subtraction.
    // PROVENANCE[resolveFearFigureBounds]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:4d383df2cd78159fb82d9d6d | Reference docs/DOS reconstructed/combat.c@span:10:d37165276cfdf544efc6c269 | Reference docs/DOS reconstructed/combat.c@span:38:1f59c58e8a9ba05dd711c071
    // ENGINE-CLAIM[resolveFearFigureBounds]
    function aFearForCell(aAliveLocal, bRecordFigs) {
      if (aFearBug) return calcUnfearedDist(aAliveLocal, bRecordFigs, bPFear);
      return null;
    }
    function bFearForCell(bAliveLocal, bRecordFigs) {
      return bFearedByA ? calcUnfearedDist(bAliveLocal, bRecordFigs, bPFear) : null;
    }

    const meleeStrike = {
      a,
      b,
      aImmSpell: aImmWithMelee ? D.aImm.melee : null,
      bInvulnBonus,
      aFearForCell,
      aDoomsB: aMeleeDoomsB,
      bDefVsA,
      bToBlockVsAMelee,
      aTouch: aTouchM,
      bBlurChance,
    };
    const meleePhase = buildMeleePhase({ ...meleeStrike, aHaste });
    // A click without the counterattack block makes no counterattack call.
    const counterPhase = !D.bCounterattacks
      ? { kind: 'damage', source: 'b', target: 'a', compute: () => ({ dist: [1] }) }
      : buildCounterPhase({
        a,
        b,
        bImmSpell: bImmWithMelee ? D.bImm.melee : null,
        aInvulnBonus,
        bFearForCell,
        bDoomsA: bMeleeDoomsA,
        aDefVsB,
        aToBlockVsBMelee,
        bTouch: bTouchM,
        aBlurChance,
        bCounterHaste,
      });
    const wofPhase = wallOfFireActive ? buildWallOfFirePhase(D.wallOfFire) : null;

    const aGazePhase = buildAttackerGazePhase(aGazeActiveP, {
      a,
      b,
      aGazeKill,
      aGazeDoomStrP,
      bDefForGaze: bDefVsAShared,
      bInvulnBonus,
      bBlurChance,
      bBlackSleep,
      bToBlockVsAAll: bToBlockVsAShared,
      aImmSpell: aImmWithGaze ? D.aImm.gaze : null,
      aTouch: aTouchG,
    });
    const bGazePhase = buildDefenderGazePhase(bGazeActiveP, {
      a,
      b,
      bGazeKill,
      bGazeDoomStrP,
      aDefForGaze: aDefVsBShared,
      aInvulnBonus,
      aBlurChance,
      aBlackSleep,
      aToBlockVsBAll: aToBlockVsBShared,
      bImmSpell: bImmWithGaze ? D.bImm.gaze : null,
      bTouch: bTouchG,
    });

    // Build A's shared thrown/breath distribution before applying the melee pair.
    const thrownTouch = dosTouchParams(dosThrown ? D.aShared : null, wantChains);
    const thrownPhase = buildThrownPhase(dosThrown, {
      a,
      b,
      aDoomsB,
      bDefForThrown: bDefVsAShared,
      bToBlockVsAShared,
      bInvulnBonus,
      bBlurChance,
      aImmSpell: aImmWithThrown ? D.aImm.thrown : null,
      aTouch: thrownTouch,
      aHaste,
    });

    // The joint carries each path's battle record. BU_ApplyDamage adds the raw
    // per-kind damage to that record with a ceiling of 200 (131:0x873D5..0x8743F);
    // mom131CellApplied in engine.js applies that record transition.
    // PROVENANCE[resolveDamageRecordCeiling]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:20:37396a12275b9de28f3cfc2f
    // ENGINE-CLAIM[resolveDamageRecordCeiling]
    let joint = makeCombatFrontier({ a, b }, meansOnly);
    const breakdown = [];   // accumulate phase rows

    const applyThrownPhase = () => {
      if (!thrownPhase) return;
      const r = applyDamagePhase(joint, thrownPhase);
      joint = r.joint;
      if (meansOnly) return;
      const thrownLabel = thrownPhaseLabel({
        rangedType: D.aShared.attack_ranged_type,
        hasted: aHaste && a.rtb > 0,
        poisonTouch: thrownTouch.poisonFail > 0,
        stoningTouch: thrownTouch.stoningFail > 0,
        deathTouch: thrownTouch.deathTouchFail > 0,
        dispelEvil: thrownTouch.dispelEvilFail > 0,
        lifeSteal: thrownTouch.lifeStealMod !== null,
        destruction: thrownTouch.destructionFail > 0,
        immolation: aImmWithThrown,
      });
      breakdown.push({ label: thrownLabel,
        atkDist: [1], atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
        defDist: r.marginal, defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
        atkDestroyPct: 0,
        attackLabels: { def: thrownAttackName(D.aShared.attack_ranged_type, aHaste && a.rtb > 0) },
        riders: phaseRiderRows(r, 'def', 'atk',
          rowRiderChains(thrownTouch.chains, aDoomsB ? null : defChains.bDefForThrown,
            bImmChain)),
        defDestroyPct: jointDestroyedProbability(joint, 'b') });
    };

    // A gaze row names both kill rolls when the unit has both. The row's own label flags are
    // the activity gate the phase was built from, so reading them here cannot show a chain for a
    // roll this row's call did not make.
    const gazeKillChainsForRow = (chains, labelParams) => [
      labelParams.stoningGaze ? chains.stoningGaze : null,
      labelParams.deathGaze ? chains.deathGaze : null,
    ];

    // Gaze kill loops write their damage independently of conventional defense.
    // Black Sleep adds Doom to the conventional component, whose automatic-damage
    // branch bypasses defense. gazeConsultsDefense selects the row's hover chain.
    // PROVENANCE[resolveGazeDefense]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:24:6d5d31acad9fd8f1011fcc59 | Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f
    // ENGINE-CLAIM[resolveGazeDefense]
    const gazeDefenseChainForRow = (gazer, targetSleep, chain) =>
      (gazeConsultsDefense(gazer, targetSleep) ? chain : null);

    const applyAttackerGazePhase = (phase, labelParams) => {
      if (!phase) return;
      const r = applyDamagePhase(joint, phase);
      joint = r.joint;
      if (meansOnly) return;
      const aGzLabel = gazePhaseLabel('Attacker', labelParams);
      breakdown.push({ label: aGzLabel,
        atkDist: [1], atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
        defDist: r.marginal, defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
        atkDestroyPct: 0,
        attackLabels: { def: gazeLabel(labelParams.stoningGaze, labelParams.deathGaze, labelParams.doomGaze) },
        riders: phaseRiderRows(r, 'def', 'atk',
          rowRiderChains(aTouchG.chains,
            gazeDefenseChainForRow(a, bBlackSleep, defChains.bDefForGaze),
            bImmChain, gazeKillChainsForRow(aGazeKill.chains, labelParams))),
        defDestroyPct: jointDestroyedProbability(joint, 'b') });
    };

    const applyDefenderGazePhase = (phase, labelParams) => {
      if (!phase) return;
      const r = applyDamagePhase(joint, phase);
      joint = r.joint;
      if (meansOnly) return;
      const bGzLabel = gazePhaseLabel('Defender', labelParams);
      breakdown.push({ label: bGzLabel,
        atkDist: r.marginal, atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
        defDist: [1], defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
        attackLabels: { atk: gazeLabel(labelParams.stoningGaze, labelParams.deathGaze, labelParams.doomGaze) },
        riders: phaseRiderRows(r, 'atk', 'def',
          rowRiderChains(bTouchG.chains,
            gazeDefenseChainForRow(b, aBlackSleep, defChains.aDefForGaze),
            aImmChain, gazeKillChainsForRow(bGazeKill.chains, labelParams))),
        atkDestroyPct: jointDestroyedProbability(joint, 'a'),
        defDestroyPct: jointDestroyedProbability(joint, 'b') });
    };

    const applyWallOfFirePhase = () => {
      if (!wofPhase) return;
      const r = applyDamagePhase(joint, wofPhase);
      joint = r.joint;
      if (meansOnly) return;
      breakdown.push({ label: 'Wall of Fire',
        atkDist: r.marginal, atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
        defDist: [1], defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
        // phaseRiderRows returns no rider slots for this spell-only row. State its
        // attack label explicitly for the renderer.
        attackLabels: { atk: 'Wall of Fire' },
        riders: phaseRiderRows(r, 'atk', 'def'),
        atkDestroyPct: jointDestroyedProbability(joint, 'a'),
        defDestroyPct: 0 });
    };

    const attackerGazeLabels = {
      stoningGaze: aStoningGazeActiveP,
      deathGaze: aDeathGazeActiveP,
      doomGaze: aGazeDoomStrP > 0,
      poisonTouch: aTouchG.poisonWith,
      stoningTouch: aTouchG.stoningWith,
      deathTouch: aTouchG.deathTouchWith,
      dispelEvil: aTouchG.dispelEvilWith,
      lifeSteal: aTouchG.lifeStealWith,
      destruction: aTouchG.destructionWith,
      immolation: aImmWithGaze,
    };
    const defenderGazeLabels = {
      stoningGaze: bStoningGazeActiveP,
      deathGaze: bDeathGazeActiveP,
      doomGaze: bGazeDoomStrP > 0,
      poisonTouch: bTouchG.poisonWith,
      stoningTouch: bTouchG.stoningWith,
      deathTouch: bTouchG.deathTouchWith,
      dispelEvil: bTouchG.dispelEvilWith,
      lifeSteal: bTouchG.lifeStealWith,
      destruction: bTouchG.destructionWith,
      immolation: bImmWithGaze,
    };

    applyThrownPhase();
    applyAttackerGazePhase(aGazePhase, attackerGazeLabels);
    applyDefenderGazePhase(bGazePhase, defenderGazeLabels);
    applyWallOfFirePhase();

    // Merge the living and record figure counts from each joint path. The fear
    // distribution needs both counts (see PROVENANCE[resolveFearFigureBounds]).
    const bFearCounts = (j) => {
      const counts = new Map();
      for (const path of j.states.values()) {
        if (path.probability <= 0) continue;
        const figs = healingStateAlive(path.bState);
        const rolledFigs = callTargetFigures(path.bState);
        const key = `${figs}/${rolledFigs}`;
        const count = counts.get(key) || { figs, rolledFigs, probability: 0 };
        count.probability += path.probability;
        counts.set(key, count);
      }
      return [...counts.values()];
    };

    // The melee labels' touch flags: a rider fires where its roll can fail.
    const meleeTouchLabels = touch => ({
      poisonTouch: touch.poisonFail > 0,
      stoningTouch: touch.stoningFail > 0,
      deathTouch: touch.deathTouchFail > 0,
      dispelEvil: touch.dispelEvilFail > 0,
      lifeSteal: touch.lifeStealMod !== null,
      destruction: touch.destructionFail > 0,
    });

    if (hasFirstStrike) {
      // This branch publishes First Strike separately, followed by a combined
      // counterattack/Haste-strike row or by the counterattack alone.

      // Publish the fear sample from before First Strike (131:0x996CA); MoM 1.31
      // subtracts that defender-based count from the attacker's strike figures.
      // PROVENANCE[resolveFirstStrikeFear]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:38:1f59c58e8a9ba05dd711c071
      // ENGINE-CLAIM[resolveFirstStrikeFear]
      const beforeFear = !meansOnly && buildFearPhaseDists(aAlive, bAlive, bPFear, aFearBug, false, showFearNoop, null);
      if (beforeFear) {
        breakdown.push({ label: 'Defender Cause Fear', mode: 'feared',
          atkDist: beforeFear.atkFearedDist, defDist: beforeFear.defFearedDist });
      }

      const { fsStrikeCompute, aStrikeNoFear } =
        buildFirstStrikeComputes(meleeStrike);

      let fsResult;
      if (aHaste) {
        // The First Strike and Haste strike reuse Feared_Figures: the repeat subtracts
        // the same local without another BU_CauseFear call (131:0x99996). Share that
        // sample across these computes; without self-fear its count is deterministic.
        // PROVENANCE[resolveFirstStrikeFearReuse]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:17:e1390492fcea3ecd3481da5e | Reference docs/DOS reconstructed/combat.c@span:14:2c609f3c6e8913b5edf87c34
        // ENGINE-CLAIM[resolveFirstStrikeFearReuse]
        fsResult = applyFsBlockHaste(joint,
          { aStrikeNoFear, counter: counterPhase.compute },
          { aFearForCell });
      } else {
        fsResult = applyFsBlockNoHaste(joint,
          { fsStrike: fsStrikeCompute, counter: counterPhase.compute });
      }
      if (meansOnly) return meansResult(fsResult.means);
      joint = fsResult.joint;

      // Step 6: First Strike row.
      const fsLabel = firstStrikeBreakdownLabel({
        ...meleeTouchLabels(aTouchM),
        immolation: aImmWithMelee,
      });
      breakdown.push({ label: fsLabel,
        atkDist: [1], atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
        defDist: fsResult.fsMarginal, defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
        attackLabels: { def: FIRST_STRIKE_ATTACK_NAME },
        riders: phaseRiderRows(fsResult.fsRiders, 'def', 'atk',
          rowRiderChains(aTouchM.chains, aMeleeDoomsB ? null : defChains.bDefVsA, bImmChain)),
        atkDestroyPct: jointDestroyedProbability(fsResult.postFsJoint, 'a'),
        defDestroyPct: jointDestroyedProbability(fsResult.postFsJoint, 'b') });

      // Step 7: Attacker Cause Fear row (post-FS: A's fear on B's counterattack).
      const afterFear = buildFearPhaseDists(aAlive, bAlive, bPFear, false, bFearedByA, false,
        bFearCounts(fsResult.postFsJoint));
      if (afterFear) {
        breakdown.push({ label: 'Attacker Cause Fear', mode: 'feared',
          atkDist: afterFear.atkFearedDist, defDist: afterFear.defFearedDist });
      }

      // Step 8: Counter (no-Haste) or 2nd strike + Counter combined (FS+Haste).
      const aTouchLabels = meleeTouchLabels(aTouchM);
      const bTouchLabels = meleeTouchLabels(bTouchM);
      if (aHaste) {
        // Combined "Hasted 2nd Strike + Counter" row.
        const label = secondStrikeCounterBreakdownLabel({
          ...Object.fromEntries(Object.keys(aTouchLabels)
            .map(key => [key, aTouchLabels[key] || bTouchLabels[key]])),
          immolation: aImmWithMelee || bImmWithMelee,
          counterHasted: bCounterHaste,
        });
        breakdown.push({ label,
          atkDist: fsResult.counterMarginal, atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
          defDist: fsResult.secondMarginal, defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
          attackLabels: { def: secondStrikeAttackName(true), atk: counterAttackName(bCounterHaste) },
          riders: [...phaseRiderRows(fsResult.secondRiders, 'def', 'atk',
            rowRiderChains(aTouchM.chains, aMeleeDoomsB ? null : defChains.bDefVsA, bImmChain)),
          ...phaseRiderRows(fsResult.counterRiders, 'atk', 'def',
            rowRiderChains(bTouchM.chains, bMeleeDoomsA ? null : defChains.aDefVsB,
              aImmChain))],
          atkDestroyPct: jointDestroyedProbability(joint, 'a'),
          defDestroyPct: jointDestroyedProbability(joint, 'b') });
      } else {
        const counterLabel = counterBreakdownLabel({
          counterHasted: bCounterHaste,
          ...bTouchLabels,
          immolation: bImmWithMelee,
        });
        breakdown.push({ label: counterLabel,
          atkDist: fsResult.counterMarginal, atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
          defDist: [1], defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
          attackLabels: { atk: counterAttackName(bCounterHaste) },
          riders: phaseRiderRows(fsResult.counterRiders, 'atk', 'def',
            rowRiderChains(bTouchM.chains, bMeleeDoomsA ? null : defChains.aDefVsB, aImmChain)),
          atkDestroyPct: jointDestroyedProbability(joint, 'a'),
          defDestroyPct: jointDestroyedProbability(joint, 'b') });
      }
    } else {
      // Non-FS path: emits a single combined Cause Fear row + simultaneous melee+counter.
      if (!meansOnly && (bFearedByA || hasDefenderFear)) {
        const fearRow = buildFearPhaseDists(aAlive, bAlive, bPFear, aFearBug, bFearedByA, showFearNoop,
          bFearCounts(joint));
        if (fearRow) {
          breakdown.push({ label: simultaneousFearLabel, mode: 'feared',
            atkDist: fearRow.atkFearedDist, defDist: fearRow.defFearedDist });
        }
      }

      const pair = applySimultaneousPair(joint, counterPhase, meleePhase);
      if (meansOnly) return meansResult(pair.means);
      joint = pair.joint;

      // The automatic-damage branch bypasses defense. Omit the defense hover chain
      // for that base-roll histogram.
      // PROVENANCE[resolveMeleeDoomChain]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f
      // ENGINE-CLAIM[resolveMeleeDoomChain]
      const meleeRiderRows = [...phaseRiderRows(pair.ridersB, 'def', 'atk',
        rowRiderChains(aTouchM.chains, aMeleeDoomsB ? null : defChains.bDefVsA, bImmChain)),
      ...phaseRiderRows(pair.ridersA, 'atk', 'def',
        rowRiderChains(bTouchM.chains, bMeleeDoomsA ? null : defChains.aDefVsB, aImmChain))];
      // Melee+counter row appears when there's a preceding row, Haste is in play, or a rider
      // fired inside the exchange. A row carrying nothing but the two base-roll slots repeats
      // the totals the page already shows; a row carrying a rider does not, and that rider's
      // histogram has nowhere else to go (`CLAUDE.md`, *Input/output contract*) — a plain
      // unhasted melee is exactly the exchange that otherwise emits no phase row at all.
      const meleeCarriesRider = meleeRiderRows.some(rider => rider.key !== 'melee');
      if (breakdown.length > 0 || aHaste || bCounterHaste || meleeCarriesRider) {
        const aTouchLabels = meleeTouchLabels(aTouchM);
        const bTouchLabels = meleeTouchLabels(bTouchM);
        const meleeLabel = meleeBreakdownLabel({
          hasted: aHaste,
          counterHasted: bCounterHaste,
          ...Object.fromEntries(Object.keys(aTouchLabels)
            .map(key => [key, aTouchLabels[key] || bTouchLabels[key]])),
          poisonTouch: aTouchM.poisonStr > 0 || bTouchM.poisonStr > 0,
          immolation: aImmWithMelee || bImmWithMelee,
        });
        breakdown.push({ label: meleeLabel,
          atkDist: pair.marginalA, atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
          defDist: pair.marginalB, defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
          attackLabels: { def: meleeAttackName(aHaste), atk: counterAttackName(bCounterHaste) },
          riders: meleeRiderRows,
          atkDestroyPct: jointDestroyedProbability(joint, 'a'),
          defDestroyPct: jointDestroyedProbability(joint, 'b') });
      }
    }

    const totalDmgToA = jointMetricDist(joint, 'aDamageTaken', value => shownDamage(value, aRemHP));
    const totalDmgToB = jointMetricDist(joint, 'bDamageTaken', value => shownDamage(value, bRemHP));
    const exactARawDist = jointMetricDist(joint, 'aRawDrain');
    const exactBRawDist = jointMetricDist(joint, 'bRawDrain');
    const exactAHealedDist = jointMetricDist(joint, 'aHealedDamage');
    const exactBHealedDist = jointMetricDist(joint, 'bHealedDamage');
    const aDestroyPct = jointDestroyedProbability(joint, 'a');
    const bDestroyPct = jointDestroyedProbability(joint, 'b');

    return {
      phases: breakdown.length > 0 ? breakdown : null,
      totalDmgToA, totalDmgToB,
      aDestroyPct,
      bDestroyPct,
      aPostElimination: dosPostEliminationState(a),
      bPostElimination: dosPostEliminationState(b),
      aLifeStealRawExpected: expectedDamage(exactARawDist),
      aLifeStealExpected: expectedDamage(exactAHealedDist),
      bLifeStealRawExpected: expectedDamage(exactBRawDist),
      bLifeStealExpected: expectedDamage(exactBHealedDist),
      aPostCombatStateMean: jointCombatHealingStateMeans(joint, 'a'),
      bPostCombatStateMean: jointCombatHealingStateMeans(joint, 'b'),
      // Read category distributions from the same joint paths for their second
      // moments; combat_state.js defines the published categories.
      aPostCombatCategoryDists: jointCombatHealingCategoryDists(joint, 'a'),
      bPostCombatCategoryDists: jointCombatHealingCategoryDists(joint, 'b'),
      aRemHP, aHP: a.hp, aAlive,
      bRemHP, bHP: b.hp, bAlive,
    };
  }

  // The ranged arm calls BU_ProcessAttack with am_Ranged and returns before
  // the melee/counterattack dispatch (131:0x99329, 0x9944B, 0x9946E).
  // PROVENANCE[resolveRangedDispatch]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:ace0fbea26a904a3f39c8312 | Reference docs/DOS reconstructed/combat.c@span:14:dba9c213a1a9a62685dcf36b
  // ENGINE-CLAIM[resolveRangedDispatch]
  let dmgToB = aAlive > 0 && bRemHP > 0 && a.rtb > 0 && !aBlackSleep
    ? (aDoomsB ? calcDoomDist(aAlive, a.rtb)
               : calcTotalDamageDist(aAlive, a.rtb, a.toHitRtb,
                   bDefVsAShared, bToBlockVsAShared, b.hp, bInvulnBonus, bBlurChance))
    : [1];

  // Read the ranged call's touch parameters. A call that aborts on its strength
  // does not reach the touch rolls after the conventional-damage block.
  // PROVENANCE[resolveRangedTouchAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5 | Reference docs/DOS reconstructed/combat.c@span:23:6cf4a91992e0810411cb9510
  // ENGINE-CLAIM[resolveRangedTouchAdmission]
  const aTouchR = D.aTouchShared;
  // The ranged call reaches the Immolation gate before its strength abort
  // (131:0x99D57..0x99D70, 0x99ED4). Query it against the defender's record.
  // PROVENANCE[resolveRangedImmolation]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:3f6b0100e33b1503e1504157 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveRangedImmolation]
  const aImmDistR = !(D.aImm.ranged && aAlive > 0 && bAlive > 0 && bRemHP > 0) ? null
    : dosSpellDamageDist(D.aImm.ranged, combatHealStateFromUnit(b));
  const rangedTouchSpec = {
    ...dosTouchSpec(aTouchR),
    targetHP: b.hp,
    immDist: aImmDistR,
    sourceState: combatHealStateFromUnit(a),
    kernels,
  };
  let tR = convolveTouchAttacks(dmgToB, aAlive, rangedTouchSpec);

  // BU_AttackTarget's Haste repeat is gated on its mana/ammunition branch and
  // Can_Attack_Again. dosHasteRangedRepeat publishes that gate; repeatTouchAttack
  // combines the second call's damage and riders with the first.
  // PROVENANCE[resolveRangedHaste]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:29:0141d4ddac75745296b8cd29 | Reference docs/DOS reconstructed/combat.c@span:14:dba9c213a1a9a62685dcf36b
  // ENGINE-CLAIM[resolveRangedHaste]
  const hasteDoublesRanged = D.aHasteRangedRepeat
    && a.rtb > 0 && aAlive > 0 && bRemHP > 0;
  if (hasteDoublesRanged) {
    tR = repeatTouchAttack(tR, dmgToB, aAlive, rangedTouchSpec);
  }
  const ranged = applySimultaneousPair(makeCombatFrontier({ a, b }, meansOnly),
    { compute: () => ({ dist: [1] }) }, { compute: () => tR });
  // The ranged total reads the volley accumulator before the native category
  // stores; composition reads the booked categories in the terminal marginals.
  dmgToB = clipDistAtRemainingHp(tR.dist, bRemHP);
  if (meansOnly) return meansResult({ a: 0, b: expectedDamage(dmgToB) });

  return {
    phases: null,
    // Read rider marginals from the volley's conditional outcome accumulators. `attackLabels`
    // names the `melee` base-roll slot for the UI, the same way a breakdown row does.
    riders: phaseRiderRows(touchOutcomeRiders(tR), 'def', 'atk',
      rowRiderChains(aTouchR.chains, aDoomsB ? null : defChains.bDefVsARanged, bImmChain)),
    attackLabels: { def: hasteDoublesRanged ? 'Hasted Ranged' : 'Ranged' },
    totalDmgToA: [1],
    totalDmgToB: dmgToB,
    aLifeStealExpected: expectedDamage(tR.healedDamageDist),
    aLifeStealRawExpected: tR.rawDrainEV,
    bLifeStealExpected: 0, bLifeStealRawExpected: 0,
    aPostCombatStateMean: jointCombatHealingStateMeans(ranged.joint, 'a'),
    bPostCombatStateMean: jointCombatHealingStateMeans(ranged.joint, 'b'),
    aPostCombatCategoryDists: jointCombatHealingCategoryDists(ranged.joint, 'a'),
    bPostCombatCategoryDists: jointCombatHealingCategoryDists(ranged.joint, 'b'),
    aPostElimination: dosPostEliminationState(a),
    bPostElimination: dosPostEliminationState(b),
    aRemHP, aHP: a.hp, aAlive,
    bRemHP, bHP: b.hp, bAlive,
  };
}
