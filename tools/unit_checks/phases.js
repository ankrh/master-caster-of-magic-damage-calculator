// Combat phase builders in isolation: the distributions each phase returns and the
// invariants they must keep. A unit here is a MoM 1.31 card run through the engine port
// (`portResolve131`), because combat resolution reads the port's attack calls.

'use strict';

const {
  evalInContext, assert, assertEqual, assertClose, assertSameKeyList, assertIs,
  assertStrictArrayEqual, portClick131, portResolve131,
} = require('./assertions');

function runPhaseChecks(ctx) {
  // The zero-strength abort is 1.31's dispatcher gate. A gaze can admit combat for a zero-melee
  // attacker, and 1.31 discards the zero-strength melee call's rider.
  // MoM 1.31 through the port: the Death Gaze call (its kill loop skipped on the target's Death
  // Immunity) lands its 1 and runs its touch group, killing one figure; the zero-strength melee
  // call's strength abort (131:0x99ED2) discards its own touch group.
  assertEqual(portResolve131(ctx,
    { atk: 0, hp: 10, rtbType: 'gaze_death', rtb: 1, toHitMod: 70,
      dosSpecial: { magnitude: 10, flags: { stoningTouch: true } } },
    { figs: 2, hp: 10, abilities: { deathImmunity: true } }).totalDmgToB[11], 1,
  'B7 MoM 1.31 zero-strength melee abort leaves only the gaze-carried common touch');

  const tiny = evalInContext(ctx, 'convolveDists([1 - 1e-20, 1e-20], [1])');
  assert(tiny[1] > 0,
    'distribution convolution retains nonzero support below the old cutoff');
  // Signed synthetic input checks the helper's marginal against its own paths,
  // without assigning a new card damage expectation.
  const signedMarginal = evalInContext(ctx, `(() => {
    const sourceState = mom131CellState({ damage: [0, 0, 0], front_figure_damage: 0,
      Cur_Figures: 1, Extra_Hits: 0, hits: 1 }, [0, 0, 0], []);
    const immDist = [1]; immDist.offset = -3;
    const out = calcMeleeTouchOutcome(null, 1, false, 0, 1, 0, 0,
      { sourceState, targetHP: 1, lifeStealMod: null, immDist,
        conventionalKind: DMG_REGULAR, poisonKind: DMG_REGULAR }, 0, 0, false);
    return [...out.outcomes].every(path =>
      out.damageDist[path.damage - distributionOffset(out.damageDist)] === path.probability);
  })()`);
  assert(signedMarginal, 'melee marginal preserves the signed values of its retained paths');

  const attackModes = evalInContext(ctx, `(() => {
    const record = { damage: [0, 0, 0], front_figure_damage: 0,
      Cur_Figures: 2, Extra_Hits: 0, hits: 4 };
    const sourceState = mom131CellState(record, [0, 0, 0], {});
    const spec = { sourceState, targetHP: 4, lifeStealMod: null,
      conventionalKind: DMG_REGULAR, poisonKind: DMG_UNDEATH,
      poisonStr: 1, poisonFail: 0.5, stoningFail: 0.5, deathTouchFail: 0.5,
      immDist: Object.assign([0.5, 0.5], {offset: -2}) };
    const full = convolveTouchAttacks([0.5, 0.5], 2,
      {...spec, kernels: createCombatKernels(false)});
    const kernels = createCombatKernels(true);
    const compact = convolveTouchAttacks([0.5, 0.5], 2, {...spec, kernels});
    const categories = result => {
      const map = new Map();
      for (const o of result.outcomes) {
        const key = [o.normalDamage, o.undeadDamage, o.irrecoverableDamage].join();
        map.set(key, (map.get(key) || 0) + o.probability);
      }
      return map;
    };
    const expected = categories(full), actual = categories(compact);
    const otherSource = mom131CellState(record, [0, 0, 0], {});
    const sourceResult = convolveTouchAttacks([0.5, 0.5], 2,
      {...spec, kernels, sourceState: otherSource});
    const pending = mom131CellState(record, [1, 0, 0], sourceState.heals);
    const pendingResult = convolveTouchAttacks([0.5, 0.5], 2,
      {...spec, kernels, sourceState: pending});
    const shifted = convolveTouchAttacks(Object.assign([0.5, 0.5], {offset: -3}),
      2, {...spec, kernels});
    return {
      same: expected.size === actual.size && [...expected].every(([k,p]) => actual.get(k) === p),
      smaller: [...compact.outcomes].length < [...full.outcomes].length,
      source: [...sourceResult.outcomes].every(o => o.state.heals === otherSource.heals),
      pending: [...pendingResult.outcomes].every(o => o.state.pending[0] === 1),
      offset: expectedDamage(shifted.dist) - expectedDamage(compact.dist),
      riders: [...full.outcomes].some(o => o.riders.poison > 0 && o.riders.immolation < 0),
    };
  })()`);
  assert(attackModes.same && attackModes.smaller,
    'category aggregation preserves the joint native damage buckets while eliminating rider histories');
  assert(attackModes.source && attackModes.pending,
    'attack reuse distinguishes healing preparations and pending damage');
  assertClose(attackModes.offset, -3, 'attack reuse distinguishes signed PMF offsets', 1e-12);
  assert(attackModes.riders, 'full attacks retain separate signed rider histories');

  const conditional = evalInContext(ctx, `(() => {
    const source = mom131CellState({ damage: [0, 0, 0], front_figure_damage: 0,
      Cur_Figures: 2, Extra_Hits: 0, hits: 4 }, [1, 0, 0], {});
    const restored = mom131CellState({...source.record, hits: 5}, source.pending, source.heals);
    const outcomes = assembleTouchOutcomes([
      {dist: [0.25, 0.75], category: 'normalDamage', rider: 'melee'},
      {dist: [0.5, 0.5], category: 'irrecoverableDamage', rider: 'stoningTouch'},
    ], [
      {state: source, probability: 0.2, rawDrain: 0, healedDamage: 0},
      {state: source, probability: 0.3, rawDrain: 2, healedDamage: 0},
      {state: restored, probability: 0.5, rawDrain: 3, healedDamage: 2},
    ], source, {melee: true, stoningTouch: true, lifeSteal: true}, false);
    const draws = [...outcomes];
    const branches = outcomes.groups.flatMap(group => group.branches);
    const marginal = outcomeMetricDist(outcomes, 'damage');
    const independent = [0];
    for (const draw of draws) addDistProbability(independent, draw.damage, draw.probability);
    return {
      groups: outcomes.groups.length, expanded: draws.length,
      shared: branches.every(branch => branch.distribution === branches[0].distribution),
      noStateCopies: branches[0].distribution.every(draw => !Object.hasOwn(draw, 'state')),
      correlated: draws.every(draw => draw.undeadDamage === draw.rawDrain
        && draw.riders.lifeSteal === draw.rawDrain
        && (draw.state === restored) === (draw.healedDamage === 2)
        && draw.damage === draw.normalDamage + draw.undeadDamage + draw.irrecoverableDamage),
      same: marginal.every((p, i) => Math.abs(p - independent[i]) < 1e-12),
    };
  })()`);
  assertEqual(conditional.groups, 2, 'healing paths group by the continuation native state');
  assertEqual(conditional.expanded, 12, 'conditional branches retain all independent damage draws');
  assert(conditional.shared && conditional.noStateCopies,
    'healing branches share independent damage storage without record copies per damage draw');
  assert(conditional.correlated && conditional.same,
    'conditional marginals preserve category, drain, healing and native-state correlations');

  const repeated = evalInContext(ctx, `(() => {
    const source = mom131CellState({damage: [0, 0, 0], front_figure_damage: 0,
      Cur_Figures: 2, Extra_Hits: 0, hits: 4}, [2, 0, 0], {});
    const healed = mom131CellState({...source.record, Cur_Figures: 3}, source.pending, source.heals);
    const components = [
      {dist: Object.assign([0.25, 0.75], {offset: -1}), category: 'normalDamage', rider: 'melee'},
      {dist: [1 - 1e-20, 1e-20], category: 'irrecoverableDamage', rider: 'stoningTouch'},
    ];
    const first = assembleTouchOutcomes(components, [
      {state: source, probability: 0.2, rawDrain: 0, healedDamage: 0},
      {state: source, probability: 0.3, rawDrain: 2, healedDamage: 0},
      {state: healed, probability: 0.5, rawDrain: 3, healedDamage: 2},
    ], source, {melee: true, stoningTouch: true, lifeSteal: true}, false);
    // The same source record can carry different retained fear counts.
    first.groups[0].figures = 1;
    first.groups[1].figures = 2;
    const next = group => assembleTouchOutcomes([
      {dist: [0.5, 0.5], category: 'normalDamage', rider: 'melee'},
    ], [{state: group.state, probability: 1, rawDrain: group.figures,
      healedDamage: group.state.record.Cur_Figures - 2}], group.state,
      {melee: true, lifeSteal: true}, false);
    let calls = 0;
    const actual = convolveConditionalAttacks(first, group => {calls++; return next(group);},
      createCombatKernels(false));
    const joint = outcomes => {
      const map = new Map();
      for (const o of outcomes) {
        const key = JSON.stringify([mom131CellStateKey(o.state), o.figures,
          ...ATTACK_OUTCOME_METRICS.map(k => o[k] || 0),
          ...TOUCH_RIDER_KEYS.map(k => o.riders[k] || 0),
          ...SOURCE_RIDER_KEYS.map(k => o.sourceRiders[k] || 0)]);
        map.set(key, (map.get(key) || 0) + o.probability);
      }
      return map;
    };
    const expanded = [];
    for (const a of first) for (const b of next(a)) {
      expanded.push({state: b.state, figures: a.figures,
        probability: a.probability * b.probability,
        damage: a.damage + b.damage, normalDamage: a.normalDamage + b.normalDamage,
        undeadDamage: a.undeadDamage + b.undeadDamage,
        irrecoverableDamage: a.irrecoverableDamage + b.irrecoverableDamage,
        rawDrain: a.rawDrain + b.rawDrain, healedDamage: a.healedDamage + b.healedDamage,
        riders: mergeRiderMaps(a.riders, b.riders),
        sourceRiders: mergeRiderMaps(a.sourceRiders, b.sourceRiders)});
    }
    const expected = joint(expanded), observed = joint(actual);
    return {calls, groups: first.groups.length,
      same: expected.size === observed.size && [...expected].every(([key, p]) =>
        Math.abs(observed.get(key) - p) <= Math.abs(p) * 1e-12),
      tiny: [...observed.values()].some(p => p > 0 && p < 1e-20)};
  })()`);
  assertEqual(repeated.calls, repeated.groups, 'repeats resolve once per native state and fear group');
  assert(repeated.same && repeated.tiny,
    'conditional convolution preserves the full state/category/fear/rider joint and tiny signed outcomes');

  const boundaries = evalInContext(ctx, `(() => {
    const record = {damage: [0, 0, 0], front_figure_damage: 0,
      Cur_Figures: 2, Extra_Hits: 0, hits: 4};
    const a = mom131CellState(record, [0, 0, 0], {});
    const b = mom131CellState(record, [0, 0, 0], {});
    const make = means => {
      const frontier = {pools: {a: makeStatePool(a.heals), b: makeStatePool(b.heals)},
        states: new Map(), means, caps: {a: 8, b: 8}};
      const path = {aState: a, bState: b, probability: 1, historyWeight: 1,
        histories: FRONTIER_METRICS.map(() => 0)};
      for (const metric of FRONTIER_METRICS) path[metric] = 0;
      addFrontierState(frontier, path);
      return frontier;
    };
    const compute = (alive, _target, _cap, {sourceState, targetState}) => {
      const outcomes = [];
      for (let category = 0; category < 2; category++) for (let history = 0; history < 2; history++) {
        const state = mom131CellState({...sourceState.record,
          hits: sourceState.record.hits + category}, sourceState.pending, sourceState.heals);
        const normalDamage = category * alive;
        const undeadDamage = targetState.pending[0] > 0 ? category : 0;
        outcomes.push({state, probability: 0.25, normalDamage, undeadDamage,
          irrecoverableDamage: 0, damage: normalDamage + undeadDamage,
          rawDrain: history + category, healedDamage: history - category,
          riders: {melee: normalDamage, lifeSteal: undeadDamage},
          sourceRiders: {lifeSteal: history - category}});
      }
      const groups = new Map();
      for (const outcome of outcomes) {
        const {state, ...draw} = outcome;
        addConditionalAttackGroup(groups, state, [{probability: 1, shift: {}, distribution: [draw]}]);
      }
      return {outcomes: conditionalAttackOutcomes([...groups.values()]),
        ridersPresent: ['melee','lifeSteal'], sourceRidersPresent: ['lifeSteal']};
    };
    const phases = [{source:'a',target:'b',compute},
      {source:'a',target:'a',appliesToRecord:true,compute:()=>({dist:[0.4,0.6]})},
      {source:'b',target:'a',compute}];
    const explicitPhase = (input, phase) => {
      const result = emptyFrontier(input);
      for (const path of input.states.values()) {
        const sourceState = path[phase.source+'State'], targetState = path[phase.target+'State'];
        const out = phase.compute(healingStateAlive(sourceState), healingStateAlive(targetState),
          healingStateRemainingHp(targetState), {sourceState,targetState});
        for (const outcome of outcomePaths(out,sourceState)) {
          let next = applySourceOutcome(path,phase.source,outcome);
          next = applyTargetOutcome(next,phase.target,outcome,phase.appliesToRecord);
          addFrontierState(result,weightFrontierBranch(next,outcome.probability));
        }
      }
      return result;
    };
    const signature = joint => {
      const result = new Map();
      for (const path of joint.states.values()) {
        const key = mom131CellStateKey(path.aState)+'/'+mom131CellStateKey(path.bState);
        result.set(key, path.probability);
        for (const metric of FRONTIER_METRICS) eachFrontierMetric(path,metric,(v,p)=>{
          result.set(key+'/'+metric+'/'+v,p);
        });
      }
      return result;
    };
    let actual=make(false), expected=make(false), means=make(true), exact=true;
    for (const phase of phases) {
      actual=applyDamagePhase(actual,phase).joint;
      expected=explicitPhase(expected,phase);
      means=applyDamagePhase(means,phase).joint;
      const x=signature(actual), y=signature(expected);
      exact &&= x.size===y.size && [...x].every(([key,p])=>Math.abs(p-y.get(key))<1e-12);
    }
    const out=compute(2,2,8,{sourceState:a,targetState:b}).outcomes;
    return {exact, compressed:phaseBoundaryTransitions(out).length < [...out].length,
      means: ['aDamageTaken','bDamageTaken'].every(key=>
        JSON.stringify(jointMetricDist(means,key))===JSON.stringify(jointMetricDist(actual,key)))};
  })()`);
  assert(boundaries.exact, 'every intermediate native-state joint and conditional history matches explicit phase expansion');
  assert(boundaries.compressed, 'phase boundaries eliminate output-only drain and healing histories');
  assert(boundaries.means, 'means preserve the multiphase damage distributions before terminal integration');

  // Output-mode equivalence is a solver property: synthetic kernels isolate history
  // weighting, native signed category stores, caps and terminal variable elimination.
  const terminalModes = evalInContext(ctx, `(() => {
    function groupAttackOutcomes(outcomes) {
      const groups = new Map();
      for (const outcome of outcomes) {
        const { state, figures, ...draw } = outcome;
        const key = \`\${mom131CellStateKey(state)}|\${figures === undefined ? '' : figures}\`;
        if (!groups.has(key)) addConditionalAttackGroup(groups, state,
          [{ probability: 1, shift: {}, distribution: [] }], figures);
        groups.get(key).branches[0].distribution.push(draw);
      }
      return conditionalAttackOutcomes([...groups.values()]);
    }

    const record = { damage: [0, 0, 0], front_figure_damage: 0,
      Cur_Figures: 2, Extra_Hits: 0, hits: 4 };
    const a = mom131CellState(record, [32760, -32760, 0], {});
    const b = mom131CellState(record, [0, 0, 0], {});
    const make = means => {
      const joint = { pools: { a: makeStatePool(a.heals), b: makeStatePool(b.heals) },
        states: new Map(), means, caps: { a: 8, b: 8 } };
      const path = { aState: a, bState: b, probability: 1, historyWeight: 1,
        histories: [new Map([[0, 0.4], [7, 0.6]]), 2, 0, 0, 0, 0] };
      for (const key of FRONTIER_METRICS) path[key] = 0;
      addFrontierState(joint, path);
      return joint;
    };
    const outcome = (state, damage, probability) => ({ state, damage, normalDamage: damage,
      undeadDamage: 0, irrecoverableDamage: 0, rawDrain: damage % 3,
      healedDamage: state.record.hits - 4, probability });
    const healedB = mom131CellState({ ...record, hits: 5 }, b.pending, b.heals);
    const counter = { compute: () => ({ outcomes: groupAttackOutcomes([outcome(b, 1, 0.2), outcome(b, 10, 0.3),
      outcome(healedB, 2, 0.1), outcome(healedB, 20, 0.4)]) }) };
    let calls = 0;
    const strike = { compute: (_a, _b, _cap, context) => {
      calls++;
      const healedA = mom131CellState({ ...record, hits: 6 }, a.pending, a.heals);
      return { outcomes: groupAttackOutcomes([outcome(healedA, 1, 0.25),
        outcome(healedA, context.targetState.record.hits * 3, 0.75)]) };
    } };
    const input = make(false), explicit = emptyFrontier(input);
    for (const path of input.states.values()) {
      for (const c of counter.compute().outcomes) {
        for (const s of strike.compute(0, 0, 0, {targetState: c.state}).outcomes) {
          let next = applySourceOutcome(applySourceOutcome(path, 'b', c), 'a', s);
          next = applyTargetOutcome(applyTargetOutcome(next, 'a', c), 'b', s);
          addFrontierState(explicit, weightFrontierBranch(next, c.probability * s.probability));
        }
      }
    }
    calls = 0;
    const full = applySimultaneousPair(input, counter, strike);
    const fullCalls = calls; calls = 0;
    const means = applySimultaneousPair(make(true), counter, strike);
    const same = ['a', 'b'].every(side => Math.abs(means.means[side] - expectedDamage(
      jointMetricDist(full.joint, side + 'DamageTaken', value => shownDamage(value, 8)))) < 1e-12);
    const closeDist = (a, b) => {
      const keys = new Set([...a.map((_,i) => i + distributionOffset(a)),
        ...b.map((_,i) => i + distributionOffset(b))]);
      return [...keys].every(k => Math.abs(distributionProbabilityAt(a,k)
        - distributionProbabilityAt(b,k)) < 1e-12);
    };
    const exact = FRONTIER_METRICS.every(key => closeDist(
      jointMetricDist(explicit, key), jointMetricDist(full.joint, key)))
      && ['a', 'b'].every(side => {
        const expected = jointCombatHealingCategoryDists(explicit, side);
        const actual = jointCombatHealingCategoryDists(full.joint, side);
        return Object.keys(expected).every(key => closeDist(expected[key], actual[key]));
      });
    // A zero-hit healed source is admissible until positive terminal damage is booked.
    const zeroStrike = { compute: () => ({ outcomes: groupAttackOutcomes([outcome(
      mom131CellState({ ...record, hits: 0 }, a.pending, a.heals), 0, 1)]) }) };
    const support = [];
    for (const mode of [false, true]) {
      try {
        const result = applySimultaneousPair(make(mode), counter, zeroStrike);
        if (!mode) jointCombatHealingStateMeans(result.joint, 'a');
        support.push(null);
      } catch (error) { support.push(error.combatSupportGap ? error.message : 'wrong error'); }
    }
    return { same, exact, fullCalls, meanCalls: calls, terminalStates: means.joint.states.size,
      sameSupport: support[0] !== null && support[0] === support[1] };
  })()`);
  assert(terminalModes.same, 'terminal means preserve weighted history, caps and signed category widths');
  assert(terminalModes.exact, 'terminal elimination preserves exact damage, healing and native category marginals');
  assert(terminalModes.fullCalls === 2 && terminalModes.meanCalls === 2,
    'both output modes integrate counter outcomes by the state read by the next strike');
  assertEqual(terminalModes.terminalStates, 0, 'means never materialize the terminal joint');
  assert(terminalModes.sameSupport, 'terminal integration retains native zero-hit support gaps');

  const rangedClick = portClick131(ctx, {rtbType:'missile', rtb:1}, {hp:4},
    {rangedCheck:true, rangedDist:'2'});
  const rangedModes = evalInContext(ctx, `(a,b) => {
    const original = convolveTouchAttacks;
    try {
      convolveTouchAttacks = (_dist,_figures,spec) => {
        const dist = Object.assign([1],{offset:40000});
        return {dist, healedDamageDist:[1], rawDrainEV:0, ridersPresent:[], sourceRidersPresent:[],
          outcomes: conditionalAttackOutcomes([{state:spec.sourceState, branches:[{
            probability:1, shift:{}, distribution:[{probability:1,damage:40000,
              normalDamage:40000,undeadDamage:0,irrecoverableDamage:0}]}]}])};
      };
      const full=resolveCombat(a,b,{version:'mom_1.31'});
      const means=resolveCombat(a,b,{version:'mom_1.31',outputMode:'means'});
      return expectedDamage(full.totalDmgToB)===means.meanDmgToB
        && expectedDamage(full.totalDmgToB)>0 && full.bPostCombatStateMean.regularDamage===0;
    } finally { convolveTouchAttacks=original; }
  }`)(rangedClick.a,rangedClick.b);
  assert(rangedModes, 'ranged output modes retain volley totals separately from signed native category booking');

}

// F222.2 / F222.3: the per-rider histograms each combat phase emits. One key per rider that
// writes into a `BU_ProcessAttack` damage bucket, uncapped HP, presence separate from value.
function runRiderHistogramChecks(ctx) {
  const mean = dist => dist.reduce((total, p, damage) => total + p * damage, 0);
  const sum = dist => dist.reduce((total, p) => total + p, 0);

  // INV-1 in full: a sum of 1 alone admits a negative bin against an oversized one, and `NaN`
  // slips through any `Math.abs(x - y) > eps` test, so each bin is checked for being a real
  // probability before the sum is.
  const assertRiderPmf = (rider, label) => {
    const bad = rider.dist.findIndex(
      p => !Number.isFinite(p) || p < -1e-12 || p > 1 + 1e-12);
    assert(bad === -1,
      `${label} rider ${rider.key} has a bin outside [0,1] at ${bad}: ${rider.dist[bad]}`);
    assertClose(sum(rider.dist), 1, `${label} rider ${rider.key} is a valid PMF`, 1e-9);
  };
  // The three damage buckets partition every HP the attack produced and the riders carry those
  // uncapped figures, so their sum bounds what the phase publishes; the published total is
  // capped at the HP the target had entering the phase, so the two coincide only when nothing
  // overkills.
  //
  // The bound alone is weak — it survives a rider marginal read at the wrong probability
  // weight, because the other riders' means still clear the published total. So a rider set
  // that cannot overkill asserts the equality instead, which is the case that actually pins
  // the weighting; `assertRidersPartitionTotal` below is that case, and every caller that may
  // overkill gets the bound plus the support test.
  const assertRidersBoundTotal = (rows, total, remHP, label) => {
    if (!rows.length) return;
    const riderSum = rows.reduce((acc, rider) => acc + mean(rider.dist), 0);
    assert(riderSum >= mean(total) - 1e-9, `${label} riders bound the phase total`);
    assert(total.length - 1 <= remHP,
      `${label} the phase total stops at the target's remaining HP `
      + `(${total.length - 1} > ${remHP})`);
    assert(rows.reduce((acc, rider) => acc + (rider.dist.length - 1), 0) >= total.length - 1,
      `${label} the riders' maxima bound the phase total's maximum`);
  };
  // No path in this phase can have overkilled, so the clip was the identity and the riders
  // still partition the total exactly. This is the assertion that fails when a rider marginal
  // is accumulated at the wrong weight.
  const assertRidersPartitionTotal = (rows, total, remHP, label) => {
    assert(rows.length > 0, `${label} placed a rider to partition`);
    assert(total.length - 1 < remHP,
      `${label} is a non-overkill fixture (max ${total.length - 1} < remHP ${remHP})`);
    assertClose(rows.reduce((acc, rider) => acc + mean(rider.dist), 0), mean(total),
      `${label} riders sum to the phase total exactly`, 1e-9);
  };
  // The post-combat composition is read off each joint path's battle record, so every rider
  // that writes a non-normal bucket is placed here and its category asserted present: a wound
  // that is partly permanent must not read as wholly regular.
  const compositionOf = (result, side) => {
    const mean = result[side + 'PostCombatStateMean'];
    return { irrec: mean.irreversibleDamage, undead: mean.undeadDamage,
      regular: mean.regularDamage };
  };
  const compositionTarget = { figs: 4, atk: 1, res: 5, hp: 10 };

  // INV-1 on what a phase publishes, not just on what a rider does. Every distribution the
  // breakdown draws is a PMF.
  const phaseDistSums = (result, label) => {
    for (const phase of result.phases || []) {
      for (const [side, dist] of [['atk', phase.atkDist], ['def', phase.defDist]]) {
        assertClose(sum(dist), 1,
          `${label} ${phase.label} ${side} distribution is a PMF`, 1e-9);
      }
    }
  };

  // MoM 1.31 through the engine port (`portResolve131`): the touch riders are the card's special
  // block, a gaze its shared slot's type, and To Hit a whole step.
  const portSpecial = (magnitude, ...flags) => ({ dosSpecial: { magnitude,
    flags: Object.fromEntries(flags.map(flag => [flag, true])) } });
  // MoM 1.31: `BU_ProcessAttack` books Stoning Touch and the stoning gaze kill into the
  // irreversible bucket and Life Steal's margin into undeath (`combat.c` 131:0x9A091, 0x99DF7,
  // 0x9A185).
  const portAttackerBase = { figs: 2, atk: 2, def: 1, hp: 10, toHitMod: 10 };
  const dosNonNormalRiders = [
    ['createUndead', { abilities: { createUndead: true } }, 'undead'],
    ['stoningTouch', portSpecial(3, 'stoningTouch'), 'irrec'],
    ['lifeSteal', portSpecial(3, 'lifeSteal'), 'undead'],
    ['stoningGaze', { rtbType: 'gaze_stoning', rtb: 1 }, 'irrec'],
  ];
  for (const [name, fields, bucket] of dosNonNormalRiders) {
    const composition = compositionOf(portResolve131(ctx, { ...portAttackerBase, ...fields },
      compositionTarget), 'b');
    assert(composition[bucket] > 0,
      `F222 mom_1.31 ${name} reaches the post-combat composition as ${bucket} damage `
      + `(got irrec ${composition.irrec}, undead ${composition.undead}, `
      + `regular ${composition.regular})`);
  }
  // A DOS gaze call carries the touch group, so a Stoning Touch reaches the irrecoverable bucket
  // with no melee or thrown placement at all, a shape the joint's tracking gate must still see.
  {
    const composition = compositionOf(portResolve131(ctx,
      { hp: 10, def: 1, rtbType: 'gaze_death', rtb: 1, ...portSpecial(10, 'stoningTouch') },
      { figs: 2, atk: 1, hp: 10, abilities: { deathImmunity: true } }), 'b');
    assert(composition.irrec > 0,
      'F222 mom_1.31 a gaze-carried Stoning Touch reaches the composition as irrecoverable '
      + `damage (got irrec ${composition.irrec}, regular ${composition.regular})`);
  }

  // And the converse: a rider that writes the normal bucket must not colour the composition.
  {
    const composition = compositionOf(portResolve131(ctx,
      { ...portAttackerBase, ...portSpecial(3, 'deathTouch') }, compositionTarget), 'b');
    assertEqual(composition.irrec, 0, 'F222 mom_1.31 Death Touch writes no irrecoverable damage');
    assertEqual(composition.undead, 0, 'F222 mom_1.31 Death Touch writes no undead damage');
    assert(composition.regular > 0, 'F222 mom_1.31 Death Touch is regular damage');
  }

  // INV-1 on every distribution a MoM 1.31 breakdown draws.
  phaseDistSums(
    portResolve131(ctx,
      { figs: 2, atk: 3, def: 1, hp: 10, abilities: { firstStrike: true } },
      { figs: 1, atk: 1, res: 5, hp: 30 }),
    'F222 mom_1.31 hp30 First Strike');

  // The non-overkill rider set, on MoM 1.31: the riders partition the published total exactly.
  // The Thrown call is what gives the run a row; Haste is a request the port does not execute yet.
  for (const [label, small] of [
    ['mom_1.31', portResolve131(ctx,
      { figs: 1, atk: 2, def: 1, hp: 10, toHitMod: 70, rtbType: 'thrown',
        rtb: 1, ...portSpecial(2, 'poison') },
      { figs: 4, atk: 1, res: 4, hp: 20 })],
  ]) {
    let partitioned = 0;
    for (const phase of small.phases || []) {
      const rows = (phase.riders || [])
        .filter(rider => rider.side === 'def' && rider.quantity === 'targetHp');
      if (!rows.length) continue;
      assertRidersPartitionTotal(rows, phase.defDist, phase.defHP,
        `F222 ${label} ${phase.label} def`);
      partitioned++;
    }
    assert(partitioned > 0,
      `F222 ${label} the non-overkill fixture drew a rider row to partition`);
  }

  // Every MoM 1.31 rider the attacker carries, against a Chaos-realm Fantastic target so that
  // Dispel Evil is eligible and neither Death Touch nor Life Steal is turned off by a Death
  // immunity. Life Steal is not on this card: a DOS drain is wide, so it gets its own
  // single-figure card below. The riders share the special block's one magnitude.
  const portRiders = { abilities: { dispelEvil: true },
    ...portSpecial(3, 'stoningTouch', 'deathTouch', 'poison') };
  const portTarget = { figs: 2, atk: 1, res: 5, hp: 6,
    identity: { baseRace: 'Chaos', baseFantastic: true } };
  const portAttacker = { atk: 4, def: 1, hp: 10, figs: 2 };
  const portThrown = { rtbType: 'thrown', rtb: 3 };
  const portRiderKeys = ['dispelEvil', 'stoningTouch', 'deathTouch', 'poison', 'melee'];
  {
    // A Thrown attack gives the run a second row, and it is its own `am_ThrownOrBreath` call.
    const dos = portResolve131(ctx, { ...portAttacker, ...portThrown, ...portRiders }, portTarget);
    const portRows = (dos.phases || []).filter(phase => (phase.riders || []).length);
    assert(portRows.length >= 2,
      'F222 mom_1.31 emits rider histograms on both the Thrown and the melee row');
    for (const phase of portRows) {
      for (const rider of phase.riders) {
        assertRiderPmf(rider, `F222 mom_1.31 ${phase.label}`);
        assert(rider.key !== 'destruction' && rider.key !== 'exorcise',
          `F222 mom_1.31 emits no ${rider.key} histogram in ${phase.label}`);
      }
      for (const [side, dist, remHP] of [['def', phase.defDist, phase.defHP],
        ['atk', phase.atkDist, phase.atkHP]]) {
        assertRidersBoundTotal(
          phase.riders.filter(rider => rider.side === side && rider.quantity === 'targetHp'),
          dist, remHP, `F222 mom_1.31 ${phase.label} ${side}`);
      }
    }
    const portKeys = new Set(portRows.flatMap(phase => phase.riders.map(rider => rider.key)));
    for (const key of portRiderKeys) {
      assert(portKeys.has(key), `F222 mom_1.31 emits a ${key} histogram`);
    }
  }
  {
    // The DOS gaze call places the touch riders: `BU_ProcessAttack` merges the ranged flag
    // record into every non-melee call, so unlike a modern gaze the group is not jumped past.
    const portGaze = portResolve131(ctx,
      { ...portAttacker, rtbType: 'gaze_stoning', rtb: 1, ...portRiders }, portTarget);
    const gazeRow = (portGaze.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!!gazeRow, 'F222 mom_1.31 deals an attacker gaze row');
    const gazeKeys = (gazeRow.riders || []).map(rider => rider.key);
    for (const key of portRiderKeys) {
      assert(gazeKeys.includes(key),
        `F222 mom_1.31 a DOS gaze places the ${key} rider on its own row`);
    }
    for (const rider of gazeRow.riders) assertRiderPmf(rider, 'F222 mom_1.31 gaze');
    assertRidersBoundTotal(
      gazeRow.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      gazeRow.defDist, gazeRow.defHP, "F222 mom_1.31 the DOS gaze row's");
  }
  {
    // The ranged volley resolves without a joint and carries the same array at the top level,
    // so it gets the same PMF and sum-to-total checks, against its own `totalDmgToB`.
    const portVolley = portResolve131(ctx,
      { ...portAttacker, rtbType: 'missile', rtb: 3, ...portRiders }, portTarget, { isRanged: true });
    const volleyKeys = (portVolley.riders || []).map(rider => rider.key);
    for (const key of portRiderKeys) {
      assert(volleyKeys.includes(key),
        `F222 mom_1.31 the DOS ranged volley emits a ${key} histogram`);
    }
    for (const rider of portVolley.riders) assertRiderPmf(rider, 'F222 mom_1.31 volley');
    assertRidersBoundTotal(
      portVolley.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      portVolley.totalDmgToB, portVolley.bRemHP, "F222 mom_1.31 the DOS ranged volley's");
  }
  {
    // R5, first half: a placed rider whose roll can never succeed still draws, at 0.
    const portResistant = portResolve131(ctx,
      { ...portAttacker, ...portThrown, ...portSpecial(0, 'stoningTouch') },
      { ...portTarget, res: 10 });
    const portStoningRows = (portResistant.phases || []).flatMap(
      phase => (phase.riders || []).filter(rider => rider.key === 'stoningTouch'));
    assert(portStoningRows.length > 0,
      'F222 mom_1.31 a placed DOS rider that cannot land still emits a histogram');
    for (const rider of portStoningRows) {
      assertRiderPmf(rider, 'F222 mom_1.31 inert-rider');
      assertClose(rider.dist[0], 1,
        'F222 mom_1.31 a DOS rider that cannot land draws all its mass at 0', 1e-9);
    }
  }
  {
    // R5, second half: the DOS Magic-Immunity gate at `0x99F67` jumps past the whole rider
    // group, so none of them emits. Poison sits outside that gate, at `0x9A2D8` behind its own
    // Poison-Immunity test, and still does.
    const portImmune = portResolve131(ctx,
      { ...portAttacker, ...portThrown, abilities: { dispelEvil: true },
        ...portSpecial(3, 'stoningTouch', 'deathTouch', 'poison', 'lifeSteal') },
      { ...portTarget, abilities: { magicImmunity: true } });
    const immuneKeys = new Set((portImmune.phases || [])
      .flatMap(phase => (phase.riders || []).map(rider => rider.key)));
    for (const key of ['dispelEvil', 'stoningTouch', 'deathTouch', 'lifeSteal', 'lifeStealHeal']) {
      assert(!immuneKeys.has(key),
        `F222 mom_1.31 the DOS Magic-Immunity gate leaves ${key} with no histogram`);
    }
    assert(immuneKeys.has('poison'),
      'F222 mom_1.31 Poison is outside the DOS Magic-Immunity gate and still emits');
  }
  {
    // Life Steal is the one DOS rider with a source-side histogram (R2), and it runs the DOS
    // healing record (`calcDosLifeStealHealOutcomes`). One attacking figure keeps the drain's
    // outcome list small; First Strike is what gives the run a row.
    const portDrain = portResolve131(ctx,
      { atk: 4, def: 1, hp: 10, figs: 1, abilities: { firstStrike: true },
        ...portSpecial(3, 'lifeSteal') },
      { figs: 2, atk: 1, res: 5, hp: 6 });
    const drainRow = (portDrain.phases || []).find(
      phase => (phase.riders || []).some(rider => rider.key === 'lifeSteal'));
    assert(!!drainRow, 'F222 mom_1.31 emits a DOS Life Steal drain histogram');
    const drainHeal = drainRow.riders.find(rider => rider.key === 'lifeStealHeal');
    assert(!!drainHeal, 'F222 mom_1.31 emits the DOS Life Steal healing histogram beside it');
    assertEqual(drainHeal.quantity, 'sourceHp',
      'F222 mom_1.31 the DOS Life Steal healing plots source HP, not the shared axis');
    assertEqual(drainHeal.side, 'atk',
      'F222 mom_1.31 the DOS Life Steal healing is drawn under the draining unit');
    for (const rider of drainRow.riders) assertRiderPmf(rider, 'F222 mom_1.31 life-steal');
    assertRidersBoundTotal(
      drainRow.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      drainRow.defDist, drainRow.defHP, "F222 mom_1.31 the DOS Life Steal row's");
  }

  // F222.4: every base-roll slot has a name for the side it rolled on.
  //
  // `melee` is the base-roll slot in every phase, so a gaze row's slot holds the gaze's own
  // damage and a Thrown row's holds the Thrown roll. The UI labels the slot from the row's
  // `attackLabels[side]` and halts when there is none, which would be a page crash. A row can
  // carry two `melee` entries — one per direction of a simultaneous exchange — so the name is
  // per side, and a name stated for the wrong side is as bad as a missing one.
  const portLabelShapes = [
    ['Thrown', /^Thrown/, { def: 'Thrown' }, { atk: 4, hp: 10, rtbType: 'thrown', rtb: 3 }, {}],
    ['Fire Breath', /^Fire Breath/, { def: 'Fire Breath' },
      { atk: 4, hp: 10, rtbType: 'fire', rtb: 3 }, {}],
    ['attacker gaze', /Gaze/, { def: 'Stoning Gaze' }, { atk: 4, hp: 10, rtbType: 'gaze_stoning',
      rtb: 1, dosSpecial: { magnitude: 3 } }, {}],
    ['defender gaze', /Gaze/, { atk: 'Stoning Gaze' }, { atk: 4, hp: 10 },
      { rtbType: 'gaze_stoning', rtb: 1, dosSpecial: { magnitude: 3 } }],
    ['First Strike', /^First Strike/, { def: 'First Strike' },
      { atk: 4, hp: 10, abilities: { firstStrike: true } }, {}],
  ];
  for (const [name, match, sides, aCard, bCard] of portLabelShapes) {
    const result = portResolve131(ctx, { figs: 2, def: 1, res: 1, ...aCard },
      { figs: 2, res: 5, hp: 6, atk: 3, ...bCard });
    const rows = result.phases || [];
    const row = rows.find(phase => match.test(phase.label));
    assert(!!row, `F222 mom_1.31 deals a ${name} row for the attack-label check`);
    for (const [side, expected] of Object.entries(sides)) {
      assertEqual((row.attackLabels || {})[side], expected,
        `F222 mom_1.31 the ${name} row names its ${side}-side attack`);
    }
    for (const phase of rows) {
      for (const rider of phase.riders || []) {
        if (rider.key !== 'melee') continue;
        const named = (phase.attackLabels || {})[rider.side];
        assert(typeof named === 'string' && named.length > 0,
          `F222 mom_1.31 ${phase.label} names its ${rider.side}-side base-roll slot`);
      }
    }
  }
  {
    const volley = portResolve131(ctx,
      { figs: 2, atk: 1, def: 1, hp: 10, rtbType: 'missile', rtb: 3 },
      { figs: 2, atk: 1, res: 5, hp: 6 }, { isRanged: true });
    assert((volley.riders || []).some(rider => rider.key === 'melee'),
      'F222 mom_1.31 the ranged volley emits its base-roll slot');
    for (const rider of volley.riders) {
      if (rider.key !== 'melee') continue;
      assertEqual((volley.attackLabels || {})[rider.side], 'Ranged',
        'F222 mom_1.31 the ranged volley names its base-roll slot');
    }
  }
}

// F222.5: the hover chain each rider histogram carries. The claim under test is not that a
// chain exists but that it is the one the attack call that produced the rider's number built,
// and that its realm is the one the rider's source names (`combat.c:4556`/`:4617`/`:4641`/
// `:4672`/`:4686`/`:4905`).
function runRiderChainChecks(ctx) {
  const allRiders = result => [
    ...(result.phases || []).flatMap(phase => (phase.riders || []).map(
      rider => ({ phase: phase.label, rider }))),
    ...(result.riders || []).map(rider => ({ phase: 'Ranged volley', rider })),
  ];

  // The realm each rider's roll names. `melee` is the base-roll slot and is not on this list:
  // what it carries is the phase's own effective defense, plus — on a gaze row — the kill
  // rolls, which are the gaze call's own rather than riders on it (F223). The stoning gaze is the
  // exception F225.2 made: its loop writes a bucket of its own, so it draws its own row and its
  // Nature roll heads that row instead of the base-roll slot.
  const RIDER_REALMS = {
    stoningGaze: 'nature',
    dispelEvil: 'life',
    stoningTouch: 'nature',
    deathTouch: 'death',
    lifeSteal: 'death',
    lifeStealHeal: 'death',
    poison: null,
  };

  // MoM 1.31 reads its chains back from the ported attack routines (`dos_run.js`,
  // `dosAttackCall`): each resistance chain is the values `Combat_Effective_Resistance` logged in
  // the one call that produced the rider's figure, so it starts from the record's `resist`, runs
  // continuously, names only that routine's sites, and ends on the resistance the rider rolled
  // against. Dispel Evil is MoM's Life-realm rider; no DOS card places Destruction.
  const portChainAttacker = { atk: 4, def: 1, hp: 4, figs: 1, abilities: { dispelEvil: true },
    dosSpecial: { magnitude: 2, flags: { stoningTouch: true, deathTouch: true, poison: true } } };
  const portChainTarget = { figs: 1, atk: 1, def: 5, res: 8, hp: 4,
    identity: { baseRace: 'Chaos', baseFantastic: true } };
  const assertDosChain = (chain, label) => {
    let running = chain.base;
    for (const entry of chain.entries) {
      assertEqual(entry.from, running, `${label} is continuous at ${entry.site}`);
      running = entry.to;
    }
    assertEqual(running, chain.result, `${label} reaches its own result`);
  };
  {
    const click = portClick131(ctx, portChainAttacker, portChainTarget);
    const result = ctx.resolveCombat(click.a, click.b,
      { version: 'mom_1.31', isRanged: false, wallOfFire: false, riderChains: true });
    // The figure each rider rolled against, as the attack call published it.
    const rolled = Object.fromEntries(click.a.dos.calls.melee.riders
      .map(roll => [roll.key, roll.resistance]));
    rolled.poison = click.a.dos.calls.melee.poison.resistance;
    rolled.lifeStealHeal = rolled.lifeSteal;
    let sawResistanceChain = false;
    for (const { phase, rider } of allRiders(result)) {
      const label = `F222.5 mom_1.31 ${phase} rider ${rider.key}`;
      assertEqual(rider.key === 'destruction', false, `${label} is not Destruction in a DOS build`);
      assert(rider.chains && rider.chains.length > 0, `${label} carries a chain`);
      for (const record of rider.chains) {
        const routine = record.quantity === 'resistance'
          ? 'Combat_Effective_Resistance' : 'Battle_Unit_Defense_Special';
        for (const entry of record.chain.entries) {
          assertEqual(entry.stack[entry.stack.length - 1], routine,
            `${label} ${record.quantity} chain names only ${routine}'s writes (${entry.site})`);
        }
        assertDosChain(record.chain, `${label} ${record.quantity} chain`);
        if (record.quantity !== 'resistance') continue;
        sawResistanceChain = true;
        // Against the rider's own realm from the table above, not against the realm the record
        // happens to carry: reading the record back would let a wrong realm agree with itself.
        const expectedRealm = RIDER_REALMS[rider.key];
        assert(expectedRealm !== undefined, `${label} is a rider this check knows the realm of`);
        assertEqual(record.realm, expectedRealm, `${label} chain names its source's realm`);
        assertEqual(record.chain.base, click.b.res,
          `${label} chain starts at the record's Resistance`);
        assertEqual(record.chain.result, rolled[rider.key],
          `${label} chain ends on the figure the DOS roll used`);
      }
    }
    assert(sawResistanceChain, 'F222.5 mom_1.31 emits at least one DOS resistance chain');
  }
  // Magic Immunity's +30 is a write of the resistance routine for any named realm (131:0x990B6),
  // so a Death roll the gate does not skip — Cause Fear's — carries it as a chain entry.
  {
    const click = portClick131(ctx, { atk: 1, hp: 4, abilities: { fear: true } },
      { figs: 1, atk: 1, res: 5, hp: 4, abilities: { magicImmunity: true } });
    const chain = click.a.dos.fear.roll.chain;
    assertEqual(chain.realm, 'death', 'F222.5 mom_1.31 the Cause Fear roll is a Death roll');
    assertEqual(chain.chain.base, 5, 'F222.5 mom_1.31 the fear chain starts at the record 5');
    assertEqual(chain.chain.entries.map(entry => entry.site).join(),
      'Combat_Effective_Resistance@mom131:0x990B6',
      'F222.5 mom_1.31 Magic Immunity is the fear chain\'s one write, at its site');
    assertEqual(chain.chain.result, 35, 'F222.5 mom_1.31 and ends on 5 + 30');
  }

  // F225.2: a DOS combined gaze splits its stoning kill into a rider of its own, so the roll
  // that produced it heads that rider rather than the row's base-roll slot — which keeps the
  // death roll, whose `hits` are still part of the base distribution. Both halves are asserted,
  // because moving the record to the wrong slot passes either one alone.
  const portCombinedGazer = { atk: 1, def: 1, hp: 10, figs: 1, rtbType: 'gaze_multiple', rtb: 1,
    dosSpecial: { magnitude: 3 } };
  const portGazed = { figs: 4, atk: 1, res: 5, hp: 10 };
  {
    const portGaze = portResolve131(ctx, portCombinedGazer, portGazed);
    const row = (portGaze.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!!row, 'F225.2 mom_1.31 deals a DOS combined gaze row');
    const stoningRow = (row.riders || []).find(rider => rider.key === 'stoningGaze');
    assert(!!stoningRow, 'F225.2 mom_1.31 the DOS stoning kill draws its own histogram');
    assertEqual((stoningRow.chains || []).length, 1,
      'F225.2 mom_1.31 that histogram carries one chain');
    assertEqual(stoningRow.chains[0].quantity, 'resistance',
      'F225.2 mom_1.31 and it is the resistance the kill roll had to beat');
    assertEqual(stoningRow.chains[0].realm, 'nature',
      'F225.2 mom_1.31 headed by the Nature realm the stoning loop rolls in');
    const baseRow = (row.riders || []).find(rider => rider.key === 'melee');
    const baseRealms = (baseRow.chains || [])
      .filter(record => record.quantity === 'resistance').map(record => record.realm);
    assertSameKeyList(baseRealms, ['death'],
      'F225.2 mom_1.31 the base-roll slot keeps the death roll and only the death roll');
    // And the placement gate: an immunity that skips the loop outright emits no key at all,
    // rather than a row of zeroes claiming a roll the engine never made (0x99D8F).
    const immune = portResolve131(ctx, portCombinedGazer,
      { ...portGazed, abilities: { stoningImmunity: true } });
    const immuneRow = (immune.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!(immuneRow.riders || []).some(rider => rider.key === 'stoningGaze'),
      'F225.2 mom_1.31 Stoning Immunity skips the loop and draws no histogram');
  }

  // Only a gaze's conventional component is scored against Defense, so a gaze call with one
  // carries the Defense chain on its base-roll slot.
  const conventionalGaze = portResolve131(ctx,
    { atk: 1, def: 1, rtbType: 'gaze_stoning', rtb: 10, toHitMod: 70, hp: 10,
      figs: 1 },
    { figs: 1, atk: 1, def: 4, res: 8, hp: 20 });
  const conventionalRows = (conventionalGaze.phases || [])
    .filter(phase => /Gaze/.test(phase.label));
  assert(conventionalRows.length > 0, 'F222.5 the conventional gazer emits its rows');
  for (const phase of conventionalRows) {
    const base = (phase.riders || []).find(rider => rider.key === 'melee');
    assertEqual((base.chains || []).filter(record => record.quantity === 'defense').length, 1,
      `F222.5 ${phase.label} does carry the Defense its conventional component rolled against`);
  }
  // The MoM 1.31 defense chain: continuous, and carrying each write
  // `Battle_Unit_Defense_Special` makes at its site. Large Shield adds 2 against any attack but
  // melee (131:0x9A64F), so a ranged volley shows it.
  const shielded = portResolve131(ctx,
    { atk: 1, def: 1, hp: 4, figs: 1, rtbType: 'missile', rtb: 6 },
    { figs: 1, atk: 1, def: 5, res: 8, hp: 4, abilities: { largeShield: true } },
    { isRanged: true });
  const shieldedBase = (shielded.riders || []).find(rider => rider.key === 'melee');
  assert(shieldedBase && shieldedBase.chains, 'F222.5 the 1.31 volley carries its Defense chain');
  const shieldedChain = shieldedBase.chains.find(record => record.quantity === 'defense');
  assert(shieldedChain, 'F222.5 that chain is a Defense chain');
  assertEqual(shieldedChain.chain.base, 5, 'F222.5 it starts at the record Defense');
  assertEqual(shieldedChain.chain.result, 7, 'F222.5 and ends on 5 + the Large Shield 2');
  assertEqual(shieldedChain.chain.entries.map(entry => entry.site).join(),
    'Battle_Unit_Defense_Special@mom131:0x9A64F',
    'F222.5 the Large Shield bonus is one entry at its site, not none and not two');
  assertDosChain(shieldedChain.chain, 'F222.5 1.31 Defense chain');
}

// --- life-steal-healing, migrated out of Playwright by F268.5 ---
//
// Tag: regression.  Anchor: F57.  The ported heal, `Battle_Unit_Heal`, on a record stated to hold
// the probe's damage: the corpus's healing fixtures all heal an *undamaged* attacker, so the
// heal's category order and its Extra Hits arm are reached only here.
function runLifeStealHealingChecks(ctx) {
  // MoM 1.31 heals through the port: `Battle_Unit_Heal(0, amount, 1)` on the attacker's battle
  // record of a click, stated to hold the probe's damage, figures and Extra Hits first. The
  // card's Hits are the record's hits the rebuild starts from.
  const portHeal = ({ figures, hits, damage, Cur_Figures, front_figure_damage, Extra_Hits },
    amount) => {
    const { g } = portClick131(ctx, { figs: figures, hp: hits, atk: 1 }, { atk: 1 }).run;
    const bu = g.BATTLE_UNIT[0];
    const state = evalInContext(ctx, 'putStated');
    damage.forEach((kind, i) => state(bu, 'damage', kind, 'the probe', i));
    state(bu, 'Cur_Figures', Cur_Figures, 'the probe');
    state(bu, 'front_figure_damage', front_figure_damage, 'the probe');
    state(bu, 'Extra_Hits', Extra_Hits, 'the probe');
    evalInContext(ctx, 'Battle_Unit_Heal')(g, 0, amount, 1);
    return bu;
  };

  // [LSH-7] F57 — the record heals its regular bucket before its undead bucket, and never its
  // irreversible one.
  const momCategory = portHeal({ figures: 3, hits: 10, damage: [6, 4, 2], Cur_Figures: 2,
    front_figure_damage: 2, Extra_Hits: 0 }, 8);
  assertStrictArrayEqual(momCategory.damage, [0, 2, 2],
    '[LSH-7] F57 mom_1.31 the ported heal empties the regular bucket, then takes from the undead '
    + 'bucket, and never heals the irreversible one');
  assertIs(momCategory.Cur_Figures, 3, '[LSH-7] F57 mom_1.31 the healed figures are restored');
  assertIs(momCategory.front_figure_damage, 4,
    '[LSH-7] F57 mom_1.31 and the front figure keeps the remainder');

  // [LSH-9] F57 — MoM 1.31 restores against the full figure count, and banks the surplus as
  // Extra Hits.
  const momExtra = portHeal({ figures: 4, hits: 10, damage: [0, 0, 20], Cur_Figures: 1,
    front_figure_damage: 0, Extra_Hits: 0 }, 50);
  assertIs(momExtra.Cur_Figures, 4,
    '[LSH-9] F57 MoM 1.31 restores against the full figure count');
  assertIs(momExtra.Extra_Hits, 5, '[LSH-9] F57 and banks the surplus as Extra Hits');
  assertIs(momExtra.hits, 15, '[LSH-9] F57 which the rebuild adds to the hits of the record');

  const damaged = evalInContext(ctx, 'mom131CellApplyDamage')({ damage: [0, 0, 0],
    Cur_Figures: 1, front_figure_damage: 0, Extra_Hits: 201, hits: 300 }, [170, 0, 0]);
  assertIs(damaged.front_figure_damage, 170,
    'damage cells retain front-figure damage above the signed-byte range');
  assertIs(damaged.Cur_Figures, 1, 'the damaged high-HP figure remains alive');
}

module.exports = {
  runPhaseChecks, runRiderHistogramChecks, runRiderChainChecks, runLifeStealHealingChecks,
};
