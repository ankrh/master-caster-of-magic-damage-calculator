// INSTRUMENT: bounded compact exact comparison; read by F626 study maintainers.
'use strict';

// Evaluated after the calculation scripts, in a browser worker or the Node VM.
function compileCompactMeleePlan(a, b, version) {
  if (version !== 'mom_1.31') return {tag: 'notHandled'};
  const isRanged = dosClickIsRanged(a);
  const kernels = createCombatKernels(true);
  const D = dosClickContext(normalizeCombatUnit(a, version, kernels),
    normalizeCombatUnit(b, version, kernels), isRanged, false);
  const caps = [remainingUnitState(D.a).remHP, remainingUnitState(D.b).remHP];
  if (D.refusal) return {tag: 'refused', reason: D.refusal, caps};
  if (isRanged) {
    // A ranged click returns before the melee, gaze and wall checks. The native
    // volley builder retains its per-kind outcomes for the record validation.
    if (D.aTouchShared.lifeStealMod !== null || D.aTouchShared.placed.lifeSteal)
      return {tag: 'notHandled'};
    if (!caps.every(value => Number.isSafeInteger(value) && value >= 0))
      return {tag: 'notHandled'};
    return {tag: 'ranged', caps, D};
  }
  const special = call => !!(call && (call.immolation || call.poison
    || call.riders?.length || call.conventional_kind !== DMG_REGULAR));
  const thrown = D.a.rtb > 0 && D.a.thrownType !== 'none';
  const gaze = D.a.effectiveGazeRanged > 0 || D.a.effectiveDoomGaze > 0
    || D.b.effectiveGazeRanged > 0 || D.b.effectiveDoomGaze > 0
    || D.aGazeKill.stoningActive || D.aGazeKill.deathActive
    || D.bGazeKill.stoningActive || D.bGazeKill.deathActive;
  if (gaze && !thrown && !D.wallOfFire && !D.aBlackSleep && !D.bBlackSleep
    && !D.hasFirstStrike && !D.aHaste && !D.bHaste && !D.aFear && !D.bFear
    && !D.aImm.melee && !D.bImm.melee && !D.aImm.thrown
    && !special(a.dos.calls.melee) && !special(b.dos.calls.melee)
    && !D.aTouchShared.placed.lifeSteal
    && !D.bTouchMelee.placed.lifeSteal
    && !dosTouchParams(D.bGaze,false).placed.lifeSteal) {
    if (!caps.every(value => Number.isSafeInteger(value) && value >= 0))
      return {tag:'notHandled'};
    return {tag:'gaze', caps, D};
  }
  if (thrown && !D.wallOfFire && !gaze && !D.aBlackSleep && !D.bBlackSleep
    && !D.hasFirstStrike && !D.aHaste && !D.bHaste && !D.aFear && !D.bFear
    && !D.aImm.melee && !D.bImm.melee && !D.aImm.gaze && !D.bImm.gaze
    && !special(a.dos.calls.melee) && !special(b.dos.calls.melee)
    && !D.aTouchShared.placed.lifeSteal) {
    if (!caps.every(value => Number.isSafeInteger(value) && value >= 0))
      return {tag:'notHandled'};
    return {tag:'thrown', caps, D};
  }
  const otherSpecial = D.aBlackSleep || D.bBlackSleep || D.aImm.melee || D.bImm.melee
    || D.aImm.thrown || D.aImm.gaze || D.bImm.gaze
    || thrown || gaze
    || special(a.dos.calls.melee) || special(b.dos.calls.melee);
  if (D.wallOfFire && !otherSpecial && !D.hasFirstStrike && !D.aHaste && !D.bHaste
    && !D.aFear && !D.bFear) {
    if (!caps.every(value => Number.isSafeInteger(value) && value >= 0))
      return {tag:'notHandled'};
    return {tag:'wall', caps, D,
      states:[combatHealStateFromUnit(D.a), combatHealStateFromUnit(D.b)]};
  }
  if (D.wallOfFire || otherSpecial) return {tag: 'notHandled'};
  if (D.hasFirstStrike || D.aHaste || D.bHaste || D.aFear || D.bFear) {
    if (!caps.every(value => Number.isSafeInteger(value) && value >= 0)) return {tag:'notHandled'};
    return {tag:'sequence', caps, D,
      states:[combatHealStateFromUnit(D.a), combatHealStateFromUnit(D.b)]};
  }
  const states = [combatHealStateFromUnit(D.a), combatHealStateFromUnit(D.b)];
  const attack = (source, target, targetIndex, automatic, defense, block, invuln, blur) => {
    if (source.atk <= 0 || mom131CellAlive(states[targetIndex]) <= 0) return [1];
    const figures = mom131CellAlive(states[1 - targetIndex]);
    return automatic ? calcDoomDist(figures, source.atk)
      : calcTotalDamageDist(figures, source.atk, source.toHitMelee,
        defense, block, target.hp, invuln, blur);
  };
  const toA = attack(D.b, D.a, 0, D.bMeleeDoomsA, D.aDefVsB,
    D.aToBlockVsBMelee, D.aInvulnBonus, D.aBlurChance);
  const toB = attack(D.a, D.b, 1, D.aMeleeDoomsB, D.bDefVsA,
    D.bToBlockVsAMelee, D.bInvulnBonus, D.bBlurChance);
  for (const [side, pmf] of [[0, toA], [1, toB]]) {
    if (!Array.isArray(pmf) || pmf.length < 1) throw new Error('Invalid ordinary-melee PMF');
    let mass = 0;
    for (let damage = 0; damage < pmf.length; damage++) {
      const p = pmf[damage];
      if (!Number.isFinite(p) || p < 0) throw new Error('Invalid ordinary-melee probability');
      mass += p;
      if (p > 0) mom131CellApplied(applyOutcomeDamageToState(states[side],
        {damage, normalDamage: damage}));
    }
    if (Math.abs(mass - 1) > 1e-9) throw new Error('Ordinary-melee PMF mass is not one');
  }
  const planBytes = 8 * (toA.length + toB.length);
  if (planBytes > 64 * 1024 * 1024) return {tag: 'aborted', reason: 'arenaLimit'};
  if (!caps.every(value => Number.isSafeInteger(value) && value >= 0 && value <= 2147483647))
    return {tag: 'notHandled'};
  return {tag: 'plan', caps, toA: Float64Array.from(toA), toB: Float64Array.from(toB),
    pending: [states[0].pending[0], states[1].pending[0]]};
}

function solveCompactMeleeJs(plan, options = {}) {
  if (plan.tag === 'ranged') return solveCompactRanged(plan, options);
  if (plan.tag === 'wall') return solveCompactWall(plan, options);
  if (plan.tag === 'thrown') return solveCompactThrown(plan, options);
  if (plan.tag === 'gaze') return solveCompactThrown(plan, options);
  if (plan.tag === 'sequence') return solveCompactMeleeSequence(plan, options);
  if (plan.tag !== 'plan') return plan;
  const maxArenaBytes = options.maxArenaBytes ?? 64 * 1024 * 1024;
  const bytes = 8 * (plan.toA.length + plan.toB.length + 2);
  if (bytes > maxArenaBytes) return {tag: 'aborted', reason: 'arenaLimit'};
  if (options.shouldCancel?.()) return {tag: 'aborted', reason: 'cancelled'};
  if (options.deadline !== undefined && performance.now() >= options.deadline)
    return {tag: 'aborted', reason: 'deadline'};
  const means = [0, 0];
  for (const [side, pmf] of [[0, plan.toA], [1, plan.toB]]) {
    const cap = plan.caps[side], pending = plan.pending[side];
    for (let damage = 0; damage < pmf.length; damage++) {
      if ((damage & 255) === 0) {
        if (options.shouldCancel?.()) return {tag: 'aborted', reason: 'cancelled'};
        if (options.deadline !== undefined && performance.now() >= options.deadline)
          return {tag: 'aborted', reason: 'deadline'};
      }
      if (pmf[damage] > 0) {
        const increment = mom131AttackWord(pending + damage) - pending;
        means[side] += pmf[damage] * Math.min(cap, Math.max(0, increment));
      }
    }
  }
  return {tag: 'exact', meanDmgToA: means[0], meanDmgToB: means[1],
    aRemHP: plan.caps[0], bRemHP: plan.caps[1], arenaBytes: bytes};
}

function solveCompactThrown(plan, options = {}) {
  const {D, caps} = plan;
  const checkpoint = () => {
    if (options.shouldCancel?.()) return 'cancelled';
    if (options.deadline !== undefined && performance.now() >= options.deadline) return 'deadline';
    return null;
  };
  let reason = checkpoint();
  if (reason) return {tag:'aborted', reason};
  const previousBudget = combatWorkBudget;
  combatWorkBudget = {now:() => {
    if (options.shouldCancel?.()) throw {compactAbort:'cancelled'};
    return performance.now();
  }, deadline:options.deadline ?? Infinity, steps:0};
  let result;
  try {
    const phases=[];
    if (plan.tag==='thrown') phases.push(buildThrownPhase(true, {a:D.a, b:D.b,
      aDoomsB:D.aSharedDoomsB,
      bDefForThrown:D.bDefVsAShared,
      bToBlockVsAShared:D.bToBlockVsAShared,
      bInvulnBonus:D.bInvulnBonus, bBlurChance:D.bBlurChance,
      aImmSpell:D.aImm.thrown, aTouch:D.aTouchShared, aHaste:false}));
    if (plan.tag==='gaze') {
      const aActive=D.aGazeKill.stoningActive||D.aGazeKill.deathActive
        ||D.a.effectiveGazeRanged>0||D.a.effectiveDoomGaze>0;
      const bActive=D.bGazeKill.stoningActive||D.bGazeKill.deathActive
        ||D.b.effectiveGazeRanged>0||D.b.effectiveDoomGaze>0;
      const aGaze=buildAttackerGazePhase(aActive,{a:D.a,b:D.b,
        aGazeKill:D.aGazeKill,aGazeDoomStrP:Math.max(0,D.a.effectiveDoomGaze||0),
        bDefForGaze:D.bDefVsAShared,bInvulnBonus:D.bInvulnBonus,
        bBlurChance:D.bBlurChance,bBlackSleep:false,
        bToBlockVsAAll:D.bToBlockVsAShared,aImmSpell:D.aImm.gaze,
        aTouch:gazeTouchParams(D.aGaze,aActive,false,false)});
      const bGaze=buildDefenderGazePhase(bActive,{a:D.a,b:D.b,
        bGazeKill:D.bGazeKill,bGazeDoomStrP:Math.max(0,D.b.effectiveDoomGaze||0),
        aDefForGaze:D.aDefVsBShared,aInvulnBonus:D.aInvulnBonus,
        aBlurChance:D.aBlurChance,aBlackSleep:false,
        aToBlockVsBAll:D.aToBlockVsBShared,bImmSpell:D.bImm.gaze,
        bTouch:gazeTouchParams(D.bGaze,bActive,false,false)});
      if (aGaze) phases.push(aGaze);
      if (bGaze) phases.push(bGaze);
    }
    let frontier=makeCombatFrontier({a:D.a,b:D.b},true);
    for (const phase of phases) frontier=applyDamagePhase(frontier,phase).joint;
    const means = [0,0];
    const pending = state => state.pending.reduce((sum,kind) => sum+kind,0);
    const attack = (side, figures) => {
      const source=D[side], target=D[side==='a'?'b':'a'];
      if (figures<=0 || source.atk<=0) return [1];
      const isA=side==='a';
      return (isA?D.aMeleeDoomsB:D.bMeleeDoomsA)
        ? calcDoomDist(figures,source.atk)
        : calcTotalDamageDist(figures,source.atk,source.toHitMelee,
          isA?D.bDefVsA:D.aDefVsB,
          isA?D.bToBlockVsAMelee:D.aToBlockVsBMelee,
          target.hp,isA?D.bInvulnBonus:D.aInvulnBonus,
          isA?D.bBlurChance:D.aBlurChance);
    };
    let mass=0, work=0;
    for (const path of frontier.states.values()) {
      if (++work%64===0 && (reason=checkpoint())) throw {compactAbort:reason};
      const toA=attack('b',mom131CellAlive(path.bState));
      const toB=attack('a',mom131CellAlive(path.aState));
      let massA=0,massB=0;
      for (let damage=0;damage<toA.length;damage++) {
        const p=toA[damage];
        if (!Number.isFinite(p)||p<0) throw new Error('Invalid thrown counter PMF');
        if (p<=0) continue;
        if (++work%64===0 && (reason=checkpoint())) throw {compactAbort:reason};
        const after=applyOutcomeDamageToState(path.aState,
          {damage,normalDamage:damage});
        mom131CellApplied(after);
        const increment=pending(after)-pending(path.aState);
        eachFrontierMetric(path,'aDamageTaken',(prior,weight) => {
          means[0]+=weight*p*Math.min(caps[0],Math.max(0,prior+increment));
        });
        massA+=p;
      }
      for (let damage=0;damage<toB.length;damage++) {
        const p=toB[damage];
        if (!Number.isFinite(p)||p<0) throw new Error('Invalid thrown melee PMF');
        if (p<=0) continue;
        if (++work%64===0 && (reason=checkpoint())) throw {compactAbort:reason};
        const after=applyOutcomeDamageToState(path.bState,
          {damage,normalDamage:damage});
        mom131CellApplied(after);
        const increment=pending(after)-pending(path.bState);
        eachFrontierMetric(path,'bDamageTaken',(prior,weight) => {
          means[1]+=weight*p*Math.min(caps[1],Math.max(0,prior+increment));
        });
        massB+=p;
      }
      if (Math.abs(massA-1)>1e-9||Math.abs(massB-1)>1e-9)
        throw new Error('Compact thrown terminal mass is not one');
      mass+=path.probability;
    }
    if (Math.abs(mass-1)>1e-9) throw new Error('Compact thrown frontier mass is not one');
    result={tag:'exact',meanDmgToA:means[0],meanDmgToB:means[1],
      aRemHP:caps[0],bRemHP:caps[1],transitions:work};
  } catch (error) {
    if (error.compactAbort) return {tag:'aborted',reason:error.compactAbort};
    if (error instanceof CombatDeadlineExceeded) return {tag:'aborted',reason:'deadline'};
    if (error.combatSupportGap) return {tag:'unsupported',reason:error.message};
    throw error;
  } finally { combatWorkBudget=previousBudget; }
  reason=checkpoint();
  return reason?{tag:'aborted',reason}:result;
}

function solveCompactWall(plan, options = {}) {
  const {D, caps} = plan;
  const [a0, b0] = plan.states;
  const checkpoint = () => {
    if (options.shouldCancel?.()) return 'cancelled';
    if (options.deadline !== undefined && performance.now() >= options.deadline) return 'deadline';
    return null;
  };
  let reason = checkpoint();
  if (reason) return {tag:'aborted', reason};
  let work = 0, bytes = 0;
  const attack = (side, figures) => {
    const source = D[side], target = D[side === 'a' ? 'b' : 'a'];
    if (figures <= 0 || source.atk <= 0) return [1];
    const aSide = side === 'a';
    return (aSide ? D.aMeleeDoomsB : D.bMeleeDoomsA)
      ? calcDoomDist(figures, source.atk)
      : calcTotalDamageDist(figures, source.atk, source.toHitMelee,
        aSide ? D.bDefVsA : D.aDefVsB,
        aSide ? D.bToBlockVsAMelee : D.aToBlockVsBMelee,
        target.hp, aSide ? D.bInvulnBonus : D.aInvulnBonus,
        aSide ? D.bBlurChance : D.aBlurChance);
  };
  const apply = (state, damage) => {
    const after = applyOutcomeDamageToState(state,
      {damage, normalDamage:damage});
    mom131CellApplied(after);
    return after;
  };
  const pending = state => state.pending.reduce((sum, kind) => sum + kind, 0);
  const wall = dosSpellDamageDist(D.wallOfFire, a0);
  const result = [0, 0];
  let mass = 0;
  try {
    for (let burn = 0; burn < wall.length; burn++) {
      const pBurn = wall[burn];
      if (!Number.isFinite(pBurn) || pBurn < 0) throw new Error('Invalid Wall of Fire PMF');
      if (pBurn <= 0) continue;
      if ((++work & 63) === 0 && (reason = checkpoint())) throw {compactAbort:reason};
      const aWall = applyOutcomeDamageToRecord(a0,
        {damage:burn, normalDamage:burn});
      mom131CellApplied(aWall);
      const toA = attack('b', mom131CellAlive(b0));
      const toB = attack('a', mom131CellAlive(aWall));
      bytes += 8 * (toA.length + toB.length);
      if (bytes > (options.maxArenaBytes ?? 64 * 1024 * 1024))
        throw {compactAbort:'arenaLimit'};
      let pA = 0, pB = 0;
      for (let damage = 0; damage < toA.length; damage++) {
        const p = toA[damage];
        if (!Number.isFinite(p) || p < 0) throw new Error('Invalid counter PMF');
        if (p <= 0) continue;
        if ((++work & 63) === 0 && (reason = checkpoint())) throw {compactAbort:reason};
        const aAfter = apply(aWall, damage);
        result[0] += pBurn * p * Math.min(caps[0],
          Math.max(0, burn + pending(aAfter) - pending(aWall)));
        pA += p;
      }
      for (let damage = 0; damage < toB.length; damage++) {
        const p = toB[damage];
        if (!Number.isFinite(p) || p < 0) throw new Error('Invalid melee PMF');
        if (p <= 0) continue;
        if ((++work & 63) === 0 && (reason = checkpoint())) throw {compactAbort:reason};
        const bAfter = apply(b0, damage);
        result[1] += pBurn * p * Math.min(caps[1],
          Math.max(0, pending(bAfter) - pending(b0)));
        pB += p;
      }
      if (Math.abs(pA - 1) > 1e-9 || Math.abs(pB - 1) > 1e-9)
        throw new Error('Compact Wall of Fire attack mass is not one');
      mass += pBurn;
    }
  } catch (error) {
    if (error.compactAbort) return {tag:'aborted', reason:error.compactAbort};
    if (error.combatSupportGap) return {tag:'unsupported', reason:error.message};
    throw error;
  }
  if (Math.abs(mass - 1) > 1e-9) throw new Error('Compact Wall of Fire mass is not one');
  reason = checkpoint();
  if (reason) return {tag:'aborted', reason};
  return {tag:'exact', meanDmgToA:result[0], meanDmgToB:result[1],
    aRemHP:caps[0], bRemHP:caps[1], arenaBytes:bytes, transitions:work};
}

function solveCompactRanged(plan, options = {}) {
  const {D, caps} = plan;
  const checkpoint = () => {
    if (options.shouldCancel?.()) return 'cancelled';
    if (options.deadline !== undefined && performance.now() >= options.deadline) return 'deadline';
    return null;
  };
  const firstAbort = checkpoint();
  if (firstAbort) return {tag:'aborted', reason:firstAbort};
  if (D.aBlackSleep) return {tag:'exact', meanDmgToA:0, meanDmgToB:0,
    aRemHP:caps[0], bRemHP:caps[1], arenaBytes:0};
  const aState = combatHealStateFromUnit(D.a);
  const bState = combatHealStateFromUnit(D.b);
  const aAlive = mom131CellAlive(aState);
  const bAlive = mom131CellAlive(bState);
  const previousBudget = combatWorkBudget;
  combatWorkBudget = {now:() => {
    if (options.shouldCancel?.()) throw {compactAbort:'cancelled'};
    return performance.now();
  }, deadline:options.deadline ?? Infinity, steps:0};
  let total;
  try {
    const base = aAlive > 0 && caps[1] > 0 && D.a.rtb > 0
      ? (D.aSharedDoomsB ? calcDoomDist(aAlive, D.a.rtb)
        : calcTotalDamageDist(aAlive, D.a.rtb, D.a.toHitRtb,
          D.bDefVsAShared, D.bToBlockVsAShared, D.b.hp,
          D.bInvulnBonus, D.bBlurChance)) : [1];
    const immDist = !(D.aImm.ranged && aAlive > 0 && bAlive > 0 && caps[1] > 0)
      ? null : dosSpellDamageDist(D.aImm.ranged, bState);
    const spec = {...dosTouchSpec(D.aTouchShared), targetHP:D.b.hp,
      immDist, sourceState:aState, kernels:D.a.kernels};
    let volley = convolveTouchAttacks(base, aAlive, spec);
    if (D.aHasteRangedRepeat && D.a.rtb > 0 && aAlive > 0 && caps[1] > 0)
      volley = repeatTouchAttack(volley, base, aAlive, spec);
    // The terminal pair performs every reached native category store, including
    // a store on a branch whose displayed damage is capped at zero.
    applySimultaneousPair(makeCombatFrontier({a:D.a, b:D.b}, true),
      {compute:() => ({dist:[1]})}, {compute:() => volley});
    total = expectedDamage(clipDistAtRemainingHp(volley.dist, caps[1]));
  } catch (error) {
    if (error.compactAbort) return {tag:'aborted', reason:error.compactAbort};
    if (error instanceof CombatDeadlineExceeded)
      return {tag:'aborted', reason:'deadline'};
    if (error.combatSupportGap) return {tag:'unsupported', reason:error.message};
    throw error;
  } finally {
    combatWorkBudget = previousBudget;
  }
  const lastAbort = checkpoint();
  if (lastAbort) return {tag:'aborted', reason:lastAbort};
  return {tag:'exact', meanDmgToA:0, meanDmgToB:total,
    aRemHP:caps[0], bRemHP:caps[1]};
}

// The three linked melee mechanics retain native cells through the last cross-side
// read. Damage histories are carried separately because the final cap is nonlinear.
function solveCompactMeleeSequence(plan, options = {}) {
  const {D, caps} = plan;
  const maxArenaBytes = options.maxArenaBytes ?? 64 * 1024 * 1024;
  const deadline = options.deadline;
  let work = 0, peak = 4096;
  const checkpoint = () => {
    if (options.shouldCancel?.()) return 'cancelled';
    if (deadline !== undefined && performance.now() >= deadline) return 'deadline';
    return null;
  };
  const initialAbort = checkpoint();
  if (initialAbort) return {tag:'aborted', reason:initialAbort};
  const attackCache = new Map();
  const attack = (side, figures) => {
    if (figures <= 0 || D[side].atk <= 0) return [1];
    const key = side + '/' + figures;
    if (attackCache.has(key)) return attackCache.get(key);
    const source = D[side], target = D[side === 'a' ? 'b' : 'a'];
    const automatic = side === 'a' ? D.aMeleeDoomsB : D.bMeleeDoomsA;
    const defense = side === 'a' ? D.bDefVsA : D.aDefVsB;
    const block = side === 'a' ? D.bToBlockVsAMelee : D.aToBlockVsBMelee;
    const invuln = side === 'a' ? D.bInvulnBonus : D.aInvulnBonus;
    const blur = side === 'a' ? D.bBlurChance : D.aBlurChance;
    const pmf = automatic ? calcDoomDist(figures, source.atk)
      : calcTotalDamageDist(figures, source.atk, source.toHitMelee,
        defense, block, target.hp, invuln, blur);
    let mass = 0;
    for (const p of pmf) {
      if (!Number.isFinite(p) || p < 0) throw new Error('Invalid compact melee probability');
      mass += p;
    }
    if (Math.abs(mass - 1) > 1e-9) throw new Error('Compact melee PMF mass is not one');
    peak += pmf.length * 8;
    if (peak > maxArenaBytes) throw {compactAbort:'arenaLimit'};
    attackCache.set(key, pmf);
    return pmf;
  };
  const native = (state, damage) => {
    const next = damage ? applyOutcomeDamageToState(state,
      {damage, normalDamage:damage}) : state;
    mom131CellApplied(next);
    return next;
  };
  const history = (oldState, nextState, previous) => previous
    + nextState.pending.reduce((sum, value) => sum + value, 0)
    - oldState.pending.reduce((sum, value) => sum + value, 0);
  const fear = (figures, rolled, active) => active
    ? calcUnfearedDist(figures, rolled, D.bPFear)
    : Array.from({length:Math.max(0, figures)+1}, (_, k) => k === figures ? 1 : 0);
  const visit = (pmf, fn) => {
    for (let damage = 0; damage < pmf.length; damage++) {
      const p = pmf[damage];
      if (p <= 0) continue;
      if ((++work & 255) === 0) {
        const reason = checkpoint();
        if (reason) throw {compactAbort:reason};
      }
      fn(damage, p);
    }
  };
  const means = [0, 0];
  let mass = 0;
  const firstStrikeStates = options.traceStages ? new Map() : null;
  const [a0, b0] = plan.states;
  try {
    // First Strike is sequential. Its Fear draw is reused by the Haste repeat.
    if (D.hasFirstStrike) {
      const aFigures = Math.max(0, mom131FirstStrikeFigures(a0));
      const feared = fear(aFigures, b0.record.Cur_Figures, D.aFear && D.bPFear > 0);
      for (let k = 0; k < feared.length; k++) if (feared[k] > 0) {
        visit(attack('a', k), (firstDamage, pFirst) => {
          const bFirst = native(b0, firstDamage);
          if (firstStrikeStates) {
            const key = mom131CellStateKey(bFirst);
            firstStrikeStates.set(key, (firstStrikeStates.get(key) || 0)
              + feared[k] * pFirst);
          }
          const bFigures = mom131CellAlive(bFirst);
          const bFeared = fear(bFigures, bFirst.record.Cur_Figures, D.aFear);
          for (let j = 0; j < bFeared.length; j++) if (bFeared[j] > 0) {
            const counter = D.bHaste ? convolveDists(attack('b', j), attack('b', j))
              : attack('b', j);
            const p = feared[k] * pFirst * bFeared[j];
            let counterMass = 0, counterMean = 0;
            visit(counter, (counterDamage, pCounter) => {
              const aCounter = native(a0, counterDamage);
              counterMean += pCounter * Math.min(caps[0],
                Math.max(0, history(a0, aCounter, 0)));
              counterMass += pCounter;
            });
            let secondMass = 0, secondMean = 0;
            if (D.aHaste) {
              // With touch and healing gated out, the counter changes only A's
              // pending words. The second strike still reads B's post-FS cell.
              visit(attack('a', k), (secondDamage, pSecond) => {
                const bSecond = native(bFirst, secondDamage);
                secondMean += pSecond * Math.min(caps[1],
                  Math.max(0, history(b0, bSecond, 0)));
                secondMass += pSecond;
              });
            } else {
              mom131CellApplied(bFirst);
              secondMean = Math.min(caps[1], Math.max(0, history(b0, bFirst, 0)));
              secondMass = 1;
            }
            means[0] += p * counterMean * secondMass;
            means[1] += p * secondMean * counterMass;
            mass += p * counterMass * secondMass;
          }
        });
      }
    } else {
      // Counter and melee are simultaneous: neither pending result changes the
      // other's source figures. Their independent results can be integrated apart.
      const sideMean = (side, source, target, activeFear, haste, index) => {
        const figures = mom131CellAlive(source);
        const feared = fear(figures, side === 'a' ? target.record.Cur_Figures
          : source.record.Cur_Figures, activeFear);
        let sideMass = 0;
        for (let k = 0; k < feared.length; k++) if (feared[k] > 0) {
          const pmf = haste ? convolveDists(attack(side, k), attack(side, k)) : attack(side, k);
          visit(pmf, (damage, p) => {
            const after = native(target, damage);
            const probability = feared[k] * p;
            means[index] += probability * Math.min(caps[index],
              Math.max(0, history(target, after, 0)));
            sideMass += probability;
          });
        }
        if (Math.abs(sideMass - 1) > 1e-9) throw new Error('Compact side mass is not one');
      };
      sideMean('b', b0, a0, D.aFear, D.bHaste, 0);
      sideMean('a', a0, b0, D.aFear && D.bPFear > 0, D.aHaste, 1);
      mass = 1;
    }
  } catch (error) {
    if (error.compactAbort) return {tag:'aborted', reason:error.compactAbort};
    if (error.combatSupportGap) return {tag:'unsupported', reason:error.message};
    throw error;
  }
  if (Math.abs(mass - 1) > 1e-9) throw new Error('Compact melee terminal mass is not one');
  const lastAbort = checkpoint();
  if (lastAbort) return {tag:'aborted', reason:lastAbort};
  return {tag:'exact', meanDmgToA:means[0], meanDmgToB:means[1],
    aRemHP:caps[0], bRemHP:caps[1], arenaBytes:peak, transitions:work,
    ...(firstStrikeStates ? {firstStrikeStates:[...firstStrikeStates]} : {})};
}
