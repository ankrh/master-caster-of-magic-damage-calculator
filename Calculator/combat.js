// --- Combat Resolution: resolveCombat ---
// The phase pipeline itself. Loaded last of the combat sources; every helper it calls lives
// in the combat_*.js files listed before it in index.html.

// Resolve a full combat exchange between attacker and defender.
// All inputs are plain objects — no DOM access.
//
// Parameters:
//   a, b: each side as the engine port publishes it: its figures and the attack calls it makes
//     (`dosCombatUnitViews`, `dos_run.js`), read through `dosClickContext` (`combat_phases.js`).
//     Only a version the engine port executes reaches here; a click it does not execute is
//     unsupported before combat resolution (`portResolveCards`, `dos_run.js`).
//   opts: { version, riderChains }. The click's exchange is the engine's, not the card's
//     (`dosClickIsRanged`, `combat_phases.js`).
//
// Returns:
//   { phases, totalDmgToA, totalDmgToB,
//     aRemHP, aHP, aAlive, bRemHP, bHP, bAlive }
//   phases: array of { label, atkDist, defDist, atkHP, defHP, atkHPper, defHPper, atkFigs, defFigs } or null

// R6.2f E6 compares the battle unit's stored type against the five spell-defined DOS summon
// types and the Demon type. These are source ids, not a general Fantastic or Summoned Unit label:
// arbitrary custom units must not enter this predicate merely because the caller supplied the
// combat-summoned context. Five ids are each build's SPELLDAT.LBX unit_type words; 169 is a
// literal. Only spell 90 (Fire Elemental) differs: 158 in MoM, 153 in CoM 1. These are template
// ids, not roster row ids.
// PROVENANCE[dosCombatSummonPredicate]: UNVERIFIED versions=mom_1.31; gap=no anchor manifest entry yet; pointer=Reference docs/DOS reconstructed/G06.R.1.evidence.md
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
  const ver = opts.version;
  if (!isMoM131Version(ver)) {
    throw new Error(`resolveCombat: ${JSON.stringify(ver)} has no engine port; its click is `
      + 'unsupported before combat resolution (`portResolveCards`, `dos_run.js`).');
  }
  const isRanged = dosClickIsRanged(a);
  // The rider histograms' hover chains are collected by the queries that compute the figures,
  // so they cost a trace array per query and are asked for only by the caller that renders
  // them. The matrix draws no histogram and does not ask (`Calculator/ui_matrix.js`).
  const wantChains = !!opts.riderChains;

  a = normalizeCombatUnit(a, ver);
  b = normalizeCombatUnit(b, ver);
  // The click is read from the attack calls the engine port publishes for it (`dosClickContext`,
  // `combat_phases.js`).
  const D = dosClickContext(a, b, isRanged, wantChains);
  a = D.a;
  b = D.b;

  // Blur: pre-defense hit negation, the target's (`dosClickContext`). The automatic-damage arm
  // jumps past blur, the defense roll and Invulnerability together (`Reference docs/MoM binary
  // analysis.md`, *Blur*).
  const bBlurChance = D.bBlurChance;
  const aBlurChance = D.aBlurChance;

  // First Strike applies when A is voluntarily attacking in melee and B cannot negate it
  // (`BU_AttackTarget` `0x9969C`-`0x996BC`; `Reference docs/MoM binary analysis.md`, *First
  // Strike's 24-HP cutoff and Haste repeats*).
  const hasFirstStrike = D.hasFirstStrike;

  // Haste repeats melee, thrown/breath, and (most) ranged attacks, and 1.31 repeats the
  // counterattack too: `Reference docs/MoM binary analysis.md`, *First Strike's 24-HP cutoff and
  // Haste repeats*.
  const aHaste = D.aHaste;
  const bHaste = D.bHaste;
  const bCounterHaste = bHaste;

  // Compute alive figures and remaining HP
  const aState = remainingUnitState(a);
  const bState = remainingUnitState(b);
  const aTotalHP = aState.totalHP;
  const aAlive = aState.alive;
  const aRemHP = aState.remHP;
  const bTotalHP = bState.totalHP;
  const bAlive = bState.alive;
  const bRemHP = bState.remHP;

  // R6.2f's summon test is consumed after BU_ApplyDamage has eliminated a unit. Keep the
  // transition beside combat resolution rather than admitting the caller flag to DOS loading.
  const dosPostEliminationState = unit => {
    if (!dosCombatSummonPredicateMatches(ver, unit.unittype)) return null;
    return {
      predicate: 'Battle_Unit_Is_Summoned_Creature',
      transition: { when: 'Cur_Figures === 0', writes: { wp: 9 } },
    };
  };

  // Black Sleep: sleeping unit cannot attack; all incoming conventional damage becomes Doom.
  const aBlackSleep = D.aBlackSleep;
  const bBlackSleep = D.bBlackSleep;
  // A Black-Sleeping attacker lands no outgoing attack: the DOS counterattack is gated on the
  // acting unit's Black Sleep at `131:0x9975E` (`Reference docs/DOS reconstructed/combat.c`).
  // Suppressing the *incoming* Wall of Fire and counterattack as well is the calculator's own
  // boundary, not a gate the engine has: a sleeping unit is never selected to attack, so the
  // engine has no such exchange to resolve, and returning an empty one keeps the projection
  // unambiguous.
  if (aBlackSleep) {
    return {
      phases: null,
      totalDmgToA: [1],
      totalDmgToB: [1],
      aLifeStealDist: null,
      bLifeStealDist: null,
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
  // Doom Damage: a call carries its automatic damage itself: `BU_ProcessAttack` sets it from the
  // Doom flag, Multiple Gaze and the target's Black Sleep (131:0x99B16, 0x99B1D, 0x99EC5).
  const aDoomsB = D.aSharedDoomsB;
  const aMeleeDoomsB = D.aMeleeDoomsB;
  const bMeleeDoomsA = D.bMeleeDoomsA;

  // Invulnerability: reduces incoming damage by 2 per defense roll, hard-coded in the DOS builds
  // (`Reference docs/MoM binary analysis.md`, the subtraction after each defense roll and the
  // automatic-damage skip). Does NOT apply to resist-based effects or Doom.
  const aInvulnBonus = D.aInvulnBonus;
  const bInvulnBonus = D.bInvulnBonus;

  // Cause Fear: reduces opponent's effective melee + touch-attack figures, before the melee
  // exchange. The click reads `BU_CauseFear`'s test and roll in each direction
  // (`dosClickContext`). v1.31 bugs: (1) defending Fear doesn't work; (2) attacker's Fear also
  // self-fears attacker. Both are the caller's argument order: `Reference docs/MoM binary
  // analysis.md`, *Cause Fear direction and resistance modifier*.
  const aFear = D.aFear;
  const bFear = D.bFear;
  const bPFear = D.bPFear; // A's fear on B
  const bFearedByA = aFear; // A can fear B (an immune B shows the phase with 0 feared)
  const aFearBug = aFear && bPFear > 0; // v1.31 self-fear bug #2: bypasses immunity
  // B has Cause Fear but v1.31 bug #1 silences it — still show the phase.
  const showFearNoop = bFear;
  // Label for simultaneous (non-FS) fear phases: mutual = "Cause Fear", else directional.
  const hasDefenderFear = aFearBug || showFearNoop;
  const simultaneousFearLabel = hasDefenderFear && bFearedByA ? 'Cause Fear'
    : bFearedByA ? 'Attacker Cause Fear' : 'Defender Cause Fear';

  // Whether the attacker has a thrown/breath attack (melee only): the call's effective strength
  // must be > 0. Melee strength does NOT gate the rider: `BU_AttackTarget` admits it on attack
  // type alone (`ranged_type >= RAT_THROWN`, `DOS reconstructed/combat.c:2605`), its melee entry
  // carries no strength gate (`MoM binary analysis.md`, *phase gates in the caller*), and the
  // routine's sole call site is unconditional (`DOS reconstructed/R6.2a.evidence.md`, *Call-site
  // admission*). So a zero-melee attacker still throws.
  const dosThrown = !isRanged && a.thrownType !== 'none' && a.rtb > 0 && !aBlackSleep;

  const bToBlockVsAMelee = D.bToBlockVsAMelee;
  const bToBlockVsAShared = D.bToBlockVsAShared;
  const aToBlockVsBMelee = D.aToBlockVsBMelee;
  const aToBlockVsBShared = D.aToBlockVsBShared;

  // --- Wall of Fire ---
  // `Check_Wall_Of_Fire_Attack` (`dos_attack.js`) decides it and makes the Fireball call,
  // ported up to its rolls.
  const wallOfFireActive = !!D.wallOfFire;

  // --- Melee phase pipeline ---
  // All non-ranged combat runs through a single joint-state engine, and each opening phase is
  // dealt before the next reads living figures (CLAUDE.md, *Architecture*). The order is
  // `BU_AttackTarget`'s (`Reference docs/DOS reconstructed/combat.c`).
  const aGazeDoomStrP = (a.effectiveDoomGaze || 0) > 0 ? a.effectiveDoomGaze : 0;
  const bGazeDoomStrP = (b.effectiveDoomGaze || 0) > 0 ? b.effectiveDoomGaze : 0;
  // A DOS gaze call runs its kill loops before its strength abort (131:0x99D73..0x99ED2), so a
  // loop is active whenever the call's type runs it.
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
    const what = 'the refused click';
    return {
      refusal: D.refusal,
      phases: null,
      totalDmgToA: [1], totalDmgToB: [1],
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

  // Immolation is the spell call each attack call makes, ported up to its rolls
  // (`BU_ProcessAttack`, `dos_attack.js`), by the phase the call is dealt in (`dosClickContext`);
  // its dice are `dosSpellDamageDist`'s. An automatic call rolls no defense, so its chain is
  // withheld there.
  const bImmChain = D.bImmChain;
  const aImmChain = D.aImmChain;

  if (!isRanged) {
    // There is deliberately no melee-initiation guard here: no build admits or refuses the
    // exchange on the initiating card's attack strength, so a zero-melee attacker still engages
    // and still gets counterattacked. `BU_AttackTarget`'s melee entry has "no strength gate in
    // any build" (`Reference docs/MoM binary analysis.md`, *The zero-attack-strength abort, and
    // what it takes down with it*, the `BU_AttackTarget` gate table). Its sole call site is
    // unconditional, and the melee strength it reads at `0x9AE4B` only picks the
    // ranged-versus-melee mode (`DOS reconstructed/R6.2a.evidence.md`, *Call-site admission*). In
    // the body, the ordinary melee dispatch (`131:0x99939`) is reached with no strength test and
    // the counterattack (`131:0x99823`) is gated only on defender Black Sleep (`131:0x9975E`) and
    // `Figs > 0` (`131:0x99803`) — `DOS reconstructed/combat.c`, `BU_AttackTarget`.
    // The only real melee-strength test is `BU_ProcessAttack`'s abort at `0x99ED2`, which
    // discards a single attack call whose strength is 0; it is per call, never per exchange, so
    // it cannot withhold the defender's counterattack, and the ported call carries it
    // (`BU_ProcessAttack`, `dos_attack.js`).

    // Touch attack params: the melee calls' rider groups.
    const aTouchM = D.aTouchMelee;
    const bTouchM = D.bTouchMelee;

    // A DOS gaze carries the touch group: `BU_ProcessAttack` merges its ranged flag record into
    // every non-melee call, read off the gaze call (`gazeTouchParams`, `combat_phases.js`).
    const aTouchG = gazeTouchParams(D.aGaze, aGazeActiveP, aBlackSleep, wantChains);
    const bTouchG = gazeTouchParams(D.bGaze, bGazeActiveP, bBlackSleep, wantChains);

    // Gaze kill-roll probabilities (needed by buildGazeDist).
    const aGazeKill = D.aGazeKill;
    const bGazeKill = D.bGazeKill;

    // Immolation activation per phase: a call makes its Immolation call whenever it is made at
    // all (`BU_AttackTarget` gates the defender's melee counterattack on its Black Sleep,
    // 131:0x9975E).
    const aImmWithThrown = !!D.aImm.thrown;
    const aImmWithGaze   = !!D.aImm.gaze;
    const bImmWithGaze   = !!D.bImm.gaze;
    const aImmWithMelee  = !!D.aImm.melee;
    const bImmWithMelee  = !!D.bImm.melee && !bBlackSleep;

    // Phase compute closures.
    // Per-cell fear PMFs over the attacking side's unfeared count, or null where no fear reaches
    // it. Each rolls over B's record figures (`calcUnfearedDist`): A's by the self-fear bug, and
    // B's counterattack figures by A's fear on B (131:0x997FB).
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
    const counterPhase = buildCounterPhase({
      a,
      b,
      bImmSpell: bImmWithMelee ? D.bImm.melee : null,
      aInvulnBonus,
      bFearForCell,
      bDoomsA: bMeleeDoomsA,
      bBlackSleep,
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

    // Thrown / breath: A→B, fires before melee, in the one shared slot.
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

    // A MoM 1.31 joint always carries each cell's battle record: the post-click record is the
    // one `BU_ApplyDamage` leaves when it applies the click's damage per kind, uncapped up to its
    // 200 saturation (131:0x9B1E1 for the defender, 0x9B1ED for the attacker; `mom131CellApplied`,
    // `engine.js`). Its Immolation and Wall of Fire calls read and move that record as well
    // (`dosSpellDamageDist`, `buildWallOfFirePhase`).
    let joint = makeJoint2D(aRemHP, bRemHP, { a, b });
    const breakdown = [];   // accumulate phase rows

    const applyThrownPhase = () => {
      if (!thrownPhase) return;
      const r = applyDamagePhase(joint, thrownPhase, bRemHP);
      joint = r.joint;
      const thrownLabel = thrownPhaseLabel({
        thrownType: a.thrownType,
        hasted: aHaste && a.rtb > 0,
        poisonTouch: thrownTouch.poisonFail > 0,
        stoningTouch: thrownTouch.stoningFail > 0,
        deathTouch: thrownTouch.deathTouchFail > 0,
        dispelEvil: thrownTouch.dispelEvilFail > 0,
        lifeSteal: thrownTouch.lifeStealMod !== null,
        immolation: aImmWithThrown,
      });
      breakdown.push({ label: thrownLabel,
        atkDist: [1], atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
        defDist: r.marginal, defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
        atkDestroyPct: 0,
        attackLabels: { def: thrownAttackName(a.thrownType, aHaste && a.rtb > 0) },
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

    // Only a gaze's conventional component is scored against Defense, and the target's Black
    // Sleep turns that component into Doom damage for the whole row, whose builder passes the
    // flag down once (`combat_phases.js`, the gaze phase builders). `gazeConsultsDefense`
    // (`combat_special_attacks.js`) is the rule itself.
    const gazeDefenseChainForRow = (gazer, targetSleep, chain) =>
      (gazeConsultsDefense(gazer, targetSleep) ? chain : null);

    const applyAttackerGazePhase = (phase, labelParams) => {
      if (!phase) return;
      const r = applyDamagePhase(joint, phase, bRemHP);
      joint = r.joint;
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
      const r = applyDamagePhase(joint, phase, aRemHP);
      joint = r.joint;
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
      const r = applyDamagePhase(joint, wofPhase, aRemHP);
      joint = r.joint;
      breakdown.push({ label: 'Wall of Fire',
        atkDist: r.marginal, atkHP: aRemHP, atkHPper: a.hp, atkFigs: aAlive,
        defDist: [1], defHP: bRemHP, defHPper: b.hp, defFigs: bAlive,
        // Wall of Fire is not an attack call, so it places no riders and `phaseRiderRows`
        // returns an empty array; the name is stated anyway so the row cannot be the one that
        // has a `melee` slot and nothing to call it.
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
      immolation: bImmWithGaze,
    };

    applyThrownPhase();
    applyAttackerGazePhase(aGazePhase, attackerGazeLabels);
    applyDefenderGazePhase(bGazePhase, defenderGazeLabels);
    applyWallOfFirePhase();

    // B's counts at the counterattack's fear call, per cell: its living figures, which the
    // failures come off, and its record's figures, which `BU_CauseFear` rolls over
    // (`bFearForCell`). Merged over equal pairs.
    const bFearCounts = (j) => {
      const counts = new Map();
      for (let cumA = 0; cumA < j.length; cumA++) {
        const bRow = j[cumA];
        for (let cumB = 0; cumB < bRow.length; cumB++) {
          for (const path of bRow[cumB].values()) {
            if (path.probability < 1e-15) continue;
            const figs = healingStateAlive(path.bState);
            const rolledFigs = callTargetFigures(path.bState);
            const key = `${figs}/${rolledFigs}`;
            const count = counts.get(key) || { figs, rolledFigs, probability: 0 };
            count.probability += path.probability;
            counts.set(key, count);
          }
        }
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
    });

    if (hasFirstStrike) {
      // FS path. With Haste: FS strike → (counter + 2nd strike simultaneous).
      // Without Haste: FS strike → counter sequentially.

      // Step 5: the Cause Fear row before the First Strike: MoM 1.31's self-fear bug, which the
      // First Strike block rolls before its strike (131:0x996CA).
      const beforeFear = buildFearPhaseDists(aAlive, bAlive, bPFear, aFearBug, false, showFearNoop, null);
      if (beforeFear) {
        breakdown.push({ label: 'Defender Cause Fear', mode: 'feared',
          atkDist: beforeFear.atkFearedDist, defDist: beforeFear.defFearedDist });
      }

      const { fsStrikeCompute, secondStrikeCompute, aStrikeNoFear } =
        buildFirstStrikeComputes(meleeStrike);

      let fsResult;
      if (aHaste) {
        // The DOS engine couples the First Strike and the Haste strike to one fear sample;
        // otherwise no fear roll happens on FS, so coupling is moot — fall through to the
        // independent path.
        const coupleKa = aFearBug && aHaste;
        fsResult = applyFsBlockHaste(joint,
          { fsStrike: fsStrikeCompute, secondStrike: secondStrikeCompute,
            aStrikeNoFear, counter: counterPhase.compute },
          { aRemHP, bRemHP, coupleKa, aFearForCell });
      } else {
        fsResult = applyFsBlockNoHaste(joint,
          { fsStrike: fsStrikeCompute, counter: counterPhase.compute },
          { aRemHP, bRemHP });
      }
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
      if (bFearedByA || hasDefenderFear) {
        const fearRow = buildFearPhaseDists(aAlive, bAlive, bPFear, aFearBug, bFearedByA, showFearNoop,
          bFearCounts(joint));
        if (fearRow) {
          breakdown.push({ label: simultaneousFearLabel, mode: 'feared',
            atkDist: fearRow.atkFearedDist, defDist: fearRow.defFearedDist });
        }
      }

      const pair = applySimultaneousPair(joint, counterPhase, meleePhase, aRemHP, bRemHP);
      joint = pair.joint;

      // A Doom slot is not scored against Defense at all (`calcDoomDist`), so its base-roll
      // histogram carries no defense chain rather than one that explained nothing.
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

    const totalDmgToA = jointMetricDist(joint, 'aDamageTaken');
    const totalDmgToB = jointMetricDist(joint, 'bDamageTaken');
    const exactARawDist = jointMetricDist(joint, 'aRawDrain');
    const exactBRawDist = jointMetricDist(joint, 'bRawDrain');
    const exactAHealedDist = jointMetricDist(joint, 'aHealedDamage');
    const exactBHealedDist = jointMetricDist(joint, 'bHealedDamage');
    const exactABonusDist = jointMetricDist(joint, 'aBonusHpGain');
    const exactBBonusDist = jointMetricDist(joint, 'bBonusHpGain');
    const exactABenefitDist = jointCombinedMetricDist(joint,
      ['aHealedDamage', 'aBonusHpBenefit']);
    const exactBBenefitDist = jointCombinedMetricDist(joint,
      ['bHealedDamage', 'bBonusHpBenefit']);
    const aDestroyPct = jointDestroyedProbability(joint, 'a');
    const bDestroyPct = jointDestroyedProbability(joint, 'b');

    return {
      phases: breakdown.length > 0 ? breakdown : null,
      totalDmgToA, totalDmgToB,
      aDestroyPct,
      bDestroyPct,
      aPostElimination: dosPostEliminationState(a),
      bPostElimination: dosPostEliminationState(b),
      aLifeStealDist: exactARawDist,
      aLifeStealRawDist: exactARawDist,
      aLifeStealRawExpected: expectedDamage(exactARawDist),
      aLifeStealExpected: expectedDamage(exactABenefitDist),
      aHealedDamageDist: exactAHealedDist,
      aBonusHpDist: exactABonusDist,
      aAppliedHealingBenefitDist: exactABenefitDist,
      bLifeStealDist: exactBRawDist,
      bLifeStealRawDist: exactBRawDist,
      bLifeStealRawExpected: expectedDamage(exactBRawDist),
      bLifeStealExpected: expectedDamage(exactBBenefitDist),
      bHealedDamageDist: exactBHealedDist,
      bBonusHpDist: exactBBonusDist,
      bAppliedHealingBenefitDist: exactBBenefitDist,
      aPostCombatStateMean: jointCombatHealingStateMeans(joint, 'a'),
      bPostCombatStateMean: jointCombatHealingStateMeans(joint, 'b'),
      // The same record read as four distributions, which is what a second moment needs
      // (F268.7). `regularDamage` is not among them; `combat_state.js` states why.
      aPostCombatCategoryDists: jointCombatHealingCategoryDists(joint, 'a'),
      bPostCombatCategoryDists: jointCombatHealingCategoryDists(joint, 'b'),
      aRemHP, aHP: a.hp, aAlive,
      bRemHP, bHP: b.hp, bAlive,
    };
  }

  // --- Ranged: attacker shoots, no counter-attack ---
  let dmgToB = aAlive > 0 && bRemHP > 0 && a.rtb > 0 && !aBlackSleep
    ? (aDoomsB ? calcDoomDist(aAlive, a.rtb)
               : calcTotalDamageDist(aAlive, a.rtb, a.toHitRtb,
                   bDefVsAShared, bToBlockVsAShared, b.hp, bInvulnBonus, bBlurChance))
    : [1];

  // Touch attacks accompanying the volley are the ranged call's rider group. A volley whose
  // call aborts on its strength (131:0x99ED2) deals no rider.
  const aTouchR = D.aTouchShared;
  // The volley's Immolation call comes before its strength abort (131:0x99D5F, 0x99ED2), and
  // reads the defender's record as the click leaves it.
  const aImmDistR = !(D.aImm.ranged && aAlive > 0 && bAlive > 0 && bRemHP > 0) ? null
    : dosSpellDamageDist(D.aImm.ranged, combatHealStateFromUnit(b));
  const rangedTouchSpec = {
    ...dosTouchSpec(aTouchR),
    targetHP: b.hp,
    immDist: aImmDistR,
    sourceState: combatHealStateFromUnit(a),
  };
  let tR = convolveTouchAttacks(dmgToB, aAlive, rangedTouchSpec);

  // Haste repeats the volley where the engine's repeat gate makes the second call:
  // `BU_AttackTarget`'s mana and ammunition tests on the records (`dosHasteRangedRepeat`,
  // `dos_run.js`). Self-convolving captures both the main ranged damage and all touch +
  // immolation effects folded in above.
  const hasteDoublesRanged = D.aHasteRangedRepeat
    && a.rtb > 0 && aAlive > 0 && bRemHP > 0;
  if (hasteDoublesRanged) {
    tR = repeatTouchAttack(tR, dmgToB, aAlive, rangedTouchSpec);
  }
  // The volley has no joint traversal to clip its published total, so it clips here, at the
  // same boundary and against the same figure: the HP B had entering the volley.
  dmgToB = clipDistAtRemainingHp(tR.dist, bRemHP);
  const aLifeStealDistR = tR.lifeStealDist;
  const aLifeStealExpectedR = tR.lifeStealEV;
  const rangedStateMeans = rangedCombatHealingStateMeans(tR.outcomes, a, b);
  const rangedCategoryDists = rangedCombatHealingCategoryDists(tR.outcomes, a, b);

  return {
    phases: null,
    // The ranged volley resolves without a joint, so its rider marginals are read straight
    // off the same outcome accumulators the joint traversal would have walked. `attackLabels`
    // names the `melee` base-roll slot for the UI, the same way a breakdown row does.
    riders: phaseRiderRows(touchOutcomeRiders(tR), 'def', 'atk',
      rowRiderChains(aTouchR.chains, aDoomsB ? null : defChains.bDefVsARanged, bImmChain)),
    attackLabels: { def: hasteDoublesRanged ? 'Hasted Ranged' : 'Ranged' },
    totalDmgToA: [1],
    totalDmgToB: dmgToB,
    aLifeStealDist: aLifeStealDistR,
    aLifeStealRawDist: aLifeStealDistR,
    aLifeStealExpected: aLifeStealExpectedR,
    aLifeStealRawExpected: tR.rawDrainEV,
    aHealedDamageDist: tR.healedDamageDist,
    aBonusHpDist: tR.bonusHpDist,
    aBonusHpExpected: tR.bonusHpEV,
    aBloodsuckerHealDist: tR.bloodsuckerHealDist,
    bLifeStealDist: null,
    bLifeStealExpected: 0,
    aPostCombatStateMean: rangedStateMeans.sourceMeans,
    bPostCombatStateMean: rangedStateMeans.targetMeans,
    aPostCombatCategoryDists: rangedCategoryDists.sourceDists,
    bPostCombatCategoryDists: rangedCategoryDists.targetDists,
    aPostElimination: dosPostEliminationState(a),
    bPostElimination: dosPostEliminationState(b),
    aRemHP, aHP: a.hp, aAlive,
    bRemHP, bHP: b.hp, bAlive,
  };
}
