// INSTRUMENT: bounded ordinary-melee JS/WASM exact comparison; read by F624 study maintainers.
'use strict';

// Evaluated after the calculation scripts, in a browser worker or the Node VM.
function compileCompactMeleePlan(a, b, version) {
  if (version !== 'mom_1.31' || dosClickIsRanged(a)) return {tag: 'notHandled'};
  const kernels = createCombatKernels(true);
  const D = dosClickContext(normalizeCombatUnit(a, version, kernels),
    normalizeCombatUnit(b, version, kernels), false, false);
  const caps = [remainingUnitState(D.a).remHP, remainingUnitState(D.b).remHP];
  if (D.refusal) return {tag: 'refused', reason: D.refusal, caps};
  const special = call => !!(call && (call.immolation || call.poison
    || call.riders?.length || call.conventional_kind !== DMG_REGULAR));
  if (D.hasFirstStrike || D.aHaste || D.bHaste || D.aFear || D.bFear
    || D.aBlackSleep || D.bBlackSleep || D.wallOfFire || D.aImm.melee || D.bImm.melee
    || D.aImm.thrown || D.aImm.gaze || D.bImm.gaze
    || D.a.rtb > 0 && D.a.thrownType !== 'none'
    || D.a.effectiveGazeRanged > 0 || D.a.effectiveDoomGaze > 0
    || D.b.effectiveGazeRanged > 0 || D.b.effectiveDoomGaze > 0
    || D.aGazeKill.stoningActive || D.aGazeKill.deathActive
    || D.bGazeKill.stoningActive || D.bGazeKill.deathActive
    || special(a.dos.calls.melee) || special(b.dos.calls.melee)) return {tag: 'notHandled'};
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
