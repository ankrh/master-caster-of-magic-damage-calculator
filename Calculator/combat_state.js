// --- Combat Resolution: joint damage state and phase application ---
// Coupled native states between phases, conditional output histories, and terminal
// side marginals after the final native dependency has been consumed.

// --- Combat Flow Modifiers ---
// Abilities that change *how* combat resolves rather than just stat values — phase ordering,
// defense effectiveness, damage type, the immunities and the special attacks — are read as
// `resolveCombat` builds the phase list below. No catalogue of them is kept here: a second list
// of what each one does is a second home, and drifts from the code that implements it. Phase
// ordering is `resolveCombat`'s; every defense term, immunity and rider is the attack call's the
// engine port makes (`BU_ProcessAttack`, `dos_attack.js`), read in `combat_phases.js`.

// --- Combat Phase Pipeline ---
// A phase is { kind, source, target, active, label, compute } where compute is
// (sourceAlive, targetAlive, cap, context) -> { dist, outcomes? }.
// Combat resolution walks a sparse frontier of coupled native states, calling each
// phase's compute for each state and merging equivalent resulting states. Per-phase 1D damage marginals
// are accumulated for the breakdown UI. Each path carries both sides' battle records
// (`mom131CellState`, `engine.js`), which is what `context` hands the compute.
//
// In First Strike configurations, a first-strike block (`applyFsBlockHaste` or
// `applyFsBlockNoHaste`, below) replaces the melee and counterattack phases.

// Histograms are weighted by the probability of reaching their coupled native state.
// They are output histories, never part of the transition identity. Keeping each metric
// conditional on that identity preserves its correlation with every later native call.
// A number denotes a point mass at that value; only a nondeterministic history needs a Map.
const FRONTIER_METRICS = Object.freeze(['aDamageTaken', 'bDamageTaken',
  'aRawDrain', 'bRawDrain', 'aHealedDamage', 'bHealedDamage']);

function makeStatePool(context) {
  return { context, records: new Map(), states: new Map(),
    recordIdentities: new WeakMap(), identities: new WeakMap() };
}

function internFrontierState(pool, state) {
  if (state.heals !== pool.context) {
    throw new Error('internFrontierState: a native state changed its prepared source context.');
  }
  const known = pool.identities.get(state);
  if (known) return known;
  let record = pool.recordIdentities.get(state.record);
  if (!record) {
    const recordKey = mom131RecordKey(state.record);
    record = pool.records.get(recordKey);
    if (!record) {
      record = { id: pool.records.size, value: state.record };
      pool.records.set(recordKey, record);
    }
    pool.recordIdentities.set(state.record, record);
  }
  const key = `${record.id}|${state.pending.join(',')}`;
  let interned = pool.states.get(key);
  if (!interned) {
    interned = { id: pool.states.size,
      value: mom131CellState(record.value, state.pending, pool.context) };
    pool.states.set(key, interned);
    pool.identities.set(interned.value, interned);
  }
  return interned;
}

function emptyFrontier(frontier) {
  if (frontier.sides) throw new Error('A terminal marginal cannot feed another combat phase.');
  // Phase identity is the frontier itself; only immutable identity pools cross phases.
  return { pools: frontier.pools, states: new Map(), means: frontier.means, caps: frontier.caps };
}

// A branch carries only its increments until insertion, so copying a native state does
// not copy its histograms. Each branch weight multiplies the inherited histogram weights.
function weightFrontierBranch(path, factor) {
  return { ...path, probability: path.probability * factor,
    historyWeight: path.historyWeight * factor };
}

function addFrontierState(frontier, path) {
  combatCheckpoint();
  const a = internFrontierState(frontier.pools.a, path.aState);
  const b = internFrontierState(frontier.pools.b, path.bState);
  const key = `${a.id}|${b.id}`;
  let stored = frontier.states.get(key);
  if (!stored) {
    stored = { probability: 0, aState: a.value, bState: b.value, historyWeight: 1,
      histories: FRONTIER_METRICS.map(() => 0) };
    for (const metric of FRONTIER_METRICS) stored[metric] = 0;
    frontier.states.set(key, stored);
  }
  const previousWeight = stored.probability;
  for (let i = 0; i < (frontier.means ? 2 : FRONTIER_METRICS.length); i++) {
    const increment = path[FRONTIER_METRICS[i]];
    const inherited = path.histories[i];
    let histogram = stored.histories[i];
    if (increment instanceof Map) {
      let accumulated = previousWeight;
      const add = (value, weight) => {
        if (!(weight > 0)) return;
        if (accumulated === 0) histogram = value;
        else {
          if (typeof histogram === 'number') histogram = new Map([[histogram, accumulated]]);
          histogram.set(value, (histogram.get(value) || 0) + weight);
        }
        accumulated += weight;
      };
      for (const [delta, probability] of increment) {
        if (typeof inherited === 'number') add(inherited + delta, path.probability * probability);
        else for (const [value, weight] of inherited) {
          add(value + delta, weight * path.historyWeight * probability);
        }
      }
      stored.histories[i] = histogram;
      continue;
    }
    if (typeof inherited === 'number') {
      const next = inherited + increment;
      if (previousWeight === 0) { stored.histories[i] = next; continue; }
      if (typeof histogram === 'number') {
        if (histogram === next) continue;
        histogram = new Map([[histogram, previousWeight]]);
        stored.histories[i] = histogram;
      }
      histogram.set(next, (histogram.get(next) || 0) + path.probability);
      continue;
    }
    if (typeof histogram === 'number') {
      histogram = new Map(previousWeight > 0 ? [[histogram, previousWeight]] : []);
      stored.histories[i] = histogram;
    }
    for (const [value, weight] of inherited) {
      const next = value + increment;
      histogram.set(next, (histogram.get(next) || 0) + weight * path.historyWeight);
    }
  }
  stored.probability += path.probability;
}

function makeCombatFrontier(units, means = false) {
  const aState = combatHealStateFromUnit(units.a);
  const bState = combatHealStateFromUnit(units.b);
  const frontier = { pools: { a: makeStatePool(aState.heals), b: makeStatePool(bState.heals) },
    states: new Map(), means, caps: { a: healingStateRemainingHp(aState), b: healingStateRemainingHp(bState) } };
  const initial = { probability: 1, aState, bState, historyWeight: 1,
    histories: FRONTIER_METRICS.map(() => 0) };
  for (const metric of FRONTIER_METRICS) initial[metric] = 0;
  addFrontierState(frontier, initial);
  return frontier;
}

function eachFrontierMetric(path, key, visit) {
  const index = FRONTIER_METRICS.indexOf(key);
  if (index < 0) throw new Error(`eachFrontierMetric: unknown output metric '${key}'.`);
  const histogram = path.histories[index];
  if (typeof histogram === 'number') visit(histogram + path[key], path.probability);
  else for (const [value, weight] of histogram) {
    visit(value + path[key], weight * path.historyWeight);
  }
}

// A terminal exchange has no later native read of the two-sided joint. Published
// totals, composition, healing and elimination each read one side, so eliminate the
// other side only here. Earlier phase frontiers retain their coupled native states.
function terminalFrontier(joint) {
  return { ...emptyFrontier(joint), sides: { a: emptyFrontier(joint), b: emptyFrontier(joint) } };
}

function frontierSidePaths(joint, side) {
  return (joint.sides ? joint.sides[side] : joint).states.values();
}

// Rider identities are needed by this phase's output, but never by the next native
// call. Project them away before booking categories or expanding paired states.
// Raw drain and healing stay conditional on the source state and damage categories.
const PHASE_OUTCOME_PROJECTIONS = new WeakMap();
const PHASE_DISTRIBUTION_PROJECTIONS = new WeakMap();
const PHASE_STATE_GROUPS = new WeakMap();
function phaseStateGroups(outcomes) {
  if (PHASE_STATE_GROUPS.has(outcomes)) return PHASE_STATE_GROUPS.get(outcomes);
  const groups = new Map();
  // A kernel's own repeats have already consumed its figure/fear sample. Only a
  // First Strike block's outer retained sample can reach another phase.
  for (const group of outcomes.groups) addConditionalAttackGroup(groups, group.state, group.branches);
  const result = conditionalAttackOutcomes([...groups.values()]);
  PHASE_STATE_GROUPS.set(outcomes, result);
  return result;
}
function projectPhaseOutcomes(outcomes, histories = true) {
  let cached = PHASE_OUTCOME_PROJECTIONS.get(outcomes);
  if (!cached) { cached = []; PHASE_OUTCOME_PROJECTIONS.set(outcomes, cached); }
  const index = histories ? 1 : 0;
  if (cached[index]) return cached[index];
  const project = distribution => {
    let projections = PHASE_DISTRIBUTION_PROJECTIONS.get(distribution);
    if (!projections) { projections = []; PHASE_DISTRIBUTION_PROJECTIONS.set(distribution, projections); }
    if (projections[index]) return projections[index];
    const merged = new Map();
    for (const draw of distribution) {
      const fields = histories ? ATTACK_OUTCOME_METRICS : ATTACK_OUTCOME_METRICS.slice(0, 4);
      const key = fields.map(field => draw[field] || 0).join('|');
      const previous = merged.get(key);
      if (previous) previous.probability += draw.probability;
      else merged.set(key, Object.fromEntries([
        ...fields.map(field => [field, draw[field] || 0]), ['probability', draw.probability]]));
    }
    const result = [...merged.values()];
    projections[index] = result;
    return result;
  };
  const groups = phaseStateGroups(outcomes).groups.map(group => ({ ...group,
    branches: group.branches.map(branch => ({ ...branch, distribution: project(branch.distribution),
      shift: Object.fromEntries(ATTACK_OUTCOME_METRICS.map(key => [key,
        histories || !['rawDrain', 'healedDamage'].includes(key) ? branch.shift[key] || 0 : 0])) })) }));
  cached[index] = conditionalAttackOutcomes(groups);
  return cached[index];
}

const CONDITIONAL_GROUP_SUMMARIES = new WeakMap();
function conditionalGroupSummary(group, histories = true) {
  let summaries = CONDITIONAL_GROUP_SUMMARIES.get(group);
  if (!summaries) { summaries = []; CONDITIONAL_GROUP_SUMMARIES.set(group, summaries); }
  const index = histories ? 1 : 0;
  if (summaries[index]) return summaries[index];
  const outcomes = conditionalAttackOutcomes([group]);
  let probability = 0;
  eachConditionalAttackState(outcomes, (_state, mass) => { probability += mass; });
  const metrics = {};
  for (const key of histories ? ['rawDrain', 'healedDamage'] : []) {
    const dist = outcomeMetricDist(outcomes, key);
    metrics[key] = new Map();
    for (let i = 0; i < dist.length; i++) if (dist[i] > 0) {
      metrics[key].set(i + distributionOffset(dist), dist[i] / probability);
    }
  }
  return summaries[index] = { state: group.state, probability, metrics,
    outcomes: projectPhaseOutcomes(outcomes, false) };
}

const PHASE_BOUNDARY_TRANSITIONS = new WeakMap();
function phaseBoundaryTransitions(outcomes) {
  if (PHASE_BOUNDARY_TRANSITIONS.has(outcomes)) return PHASE_BOUNDARY_TRANSITIONS.get(outcomes);
  const transitions = [];
  for (const group of projectPhaseOutcomes(outcomes).groups) {
    const byCategory = new Map();
    for (const outcome of conditionalAttackOutcomes([group])) {
      if (!(outcome.probability > 0)) continue;
      const key = [outcome.damage, outcome.normalDamage,
        outcome.undeadDamage, outcome.irrecoverableDamage].join('|');
      let transition = byCategory.get(key);
      if (!transition) {
        transition = { ...outcome, probability: 0,
          metrics: { rawDrain: new Map(), healedDamage: new Map() } };
        byCategory.set(key, transition);
      }
      transition.probability += outcome.probability;
      for (const metric of ['rawDrain', 'healedDamage']) {
        const weights = transition.metrics[metric];
        weights.set(outcome[metric], (weights.get(outcome[metric]) || 0) + outcome.probability);
      }
    }
    for (const transition of byCategory.values()) {
      for (const weights of Object.values(transition.metrics)) {
        for (const [value, weight] of weights) weights.set(value, weight / transition.probability);
      }
      transitions.push(transition);
    }
  }
  PHASE_BOUNDARY_TRANSITIONS.set(outcomes, transitions);
  return transitions;
}

function newTerminalPair(joint) {
  return { joint: terminalFrontier(joint), means: { a: 0, b: 0 },
    marginalA: [0], marginalB: [0], tallyA: newRiderTally(), tallyB: newRiderTally() };
}

function finishTerminalPair(result) {
  return { joint: result.joint, means: result.means,
    marginalA: result.marginalA, marginalB: result.marginalB,
    ridersA: finishRiderTally(result.tallyA), ridersB: finishRiderTally(result.tallyB) };
}

function conditionalSourcePath(path, side, group) {
  const increment = key => {
    const weights = group.metrics[key];
    const prior = path[side + (key === 'rawDrain' ? 'RawDrain' : 'HealedDamage')];
    if (weights.size === 1) return weights.keys().next().value + prior;
    return new Map([...weights].map(([value, probability]) => [value + prior, probability]));
  };
  return { ...path, [side + 'State']: group.state,
    [side + 'RawDrain']: increment('rawDrain'),
    [side + 'HealedDamage']: increment('healedDamage') };
}

// The counter's pending damage cannot change the next strike. Its healed source
// record can, so condition on that record before integrating either direction.
// Full output retains each side's joint native categories and conditional histories,
// but never constructs the product of independent opposing damage distributions.
// ENGINE-CLAIM[stateCounterHealBeforeRepeat]
// PROVENANCE[stateCounterHealBeforeRepeat]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090 | Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891
// The counter's Life Steal heals B's record (131:0x9A196) before the repeat
// (131:0x9999D) strikes it, so the repeat's target is B as the counter left it.
function accumulateTerminalPair(result, joint, path, counterOut, nextStrike, capA) {
  const counterOutcomes = outcomePaths(counterOut, path.bState);
  if (!joint.means) tallyConditionalPhase(result.tallyA, result.marginalA,
    counterOut, counterOutcomes, capA, path.probability);
  for (const counterGroup of phaseStateGroups(counterOutcomes).groups) {
    const counter = conditionalGroupSummary(counterGroup, !joint.means);
    if (!(counter.probability > 0)) continue;
    const strikeOut = nextStrike(counter.state);
    const strikeOutcomes = outcomePaths(strikeOut, path.aState);
    if (!joint.means) tallyConditionalPhase(result.tallyB, result.marginalB,
      strikeOut, strikeOutcomes, healingStateRemainingHp(counter.state),
      path.probability * counter.probability);
    if (joint.means) {
      let strikeMass = 0;
      eachConditionalAttackState(strikeOutcomes, (state, probability) => {
        strikeMass += probability;
        if (state.record.hits === 0) for (const incoming of counter.outcomes) {
          combatCheckpoint();
          mom131CellApplied(applyOutcomeDamageToState(state, incoming));
        }
      });
      for (const incoming of counter.outcomes) {
        combatCheckpoint();
        const next = weightFrontierBranch(applyTargetOutcome(path, 'a', incoming), incoming.probability);
        result.means.a += frontierDamageMean(next, 'a', joint.caps.a) * strikeMass;
      }
      for (const incoming of projectPhaseOutcomes(strikeOutcomes, false)) {
        combatCheckpoint();
        const next = weightFrontierBranch(applyTargetOutcome(
          { ...path, bState: counter.state }, 'b', incoming), counter.probability * incoming.probability);
        mom131CellApplied(next.bState);
        result.means.b += frontierDamageMean(next, 'b', joint.caps.b);
      }
      continue;
    }
    for (const strikeGroup of phaseStateGroups(strikeOutcomes).groups) {
      const strike = conditionalGroupSummary(strikeGroup);
      if (!(strike.probability > 0)) continue;
      const source = conditionalSourcePath(path, 'a', strike);
      for (const incoming of counter.outcomes) {
        combatCheckpoint();
        const next = weightFrontierBranch(applyTargetOutcome(source, 'a', incoming),
          incoming.probability * strike.probability);
        addFrontierState(result.joint.sides.a, next);
      }
    }
    const source = conditionalSourcePath(path, 'b', counter);
    for (const incoming of projectPhaseOutcomes(strikeOutcomes, false)) {
      combatCheckpoint();
      const next = weightFrontierBranch(applyTargetOutcome(source, 'b', incoming),
        counter.probability * incoming.probability);
      addFrontierState(result.joint.sides.b, next);
    }
  }
}

function outcomePaths(out, sourceState) {
  if (out.outcomes) return out.outcomes;
  const offset = distributionOffset(out.dist);
  const distribution = out.dist.map((probability, index) => ({
    probability,
    damage: index + offset,
    rawDrain: 0,
    healedDamage: 0,
    irrecoverableDamage: 0,
    undeadDamage: 0,
    normalDamage: index + offset,
  }));
  return conditionalAttackOutcomes([{ state: sourceState,
    branches: [{ probability: 1, shift: {}, distribution }] }]);
}

function applySourceOutcome(path, side, outcome) {
  return {
    ...path,
    [side + 'State']: outcome.state || path[side + 'State'],
    [side + 'RawDrain']: path[side + 'RawDrain'] + (outcome.rawDrain || 0),
    [side + 'HealedDamage']: path[side + 'HealedDamage'] + (outcome.healedDamage || 0),
  };
}

function applyOutcomeDamageToState(state, outcome) {
  const damage = outcome.damage || 0;
  if (!isMoM131CellState(state)) {
    throw new Error('applyOutcomeDamageToState: only a MoM 1.31 cell carries the record the '
      + 'damage is booked beside.');
  }
  // ENGINE-CLAIM[statePendingDamage]
  // PROVENANCE[statePendingDamage]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:25:b473ea9cda4d3593ef596d62 | Reference docs/DOS reconstructed/combat.c@span:15:5021254a3bebe7928d556502
  // The click's damage stays pending beside the record (`mom131CellState`, `engine.js`), by
  // the kind each outcome booked it as: normal to regular, undead to undeath, irrecoverable to
  // irreversible (`combat.c` DMG_*).
  const kinds = [outcome.normalDamage || 0, outcome.undeadDamage || 0,
    outcome.irrecoverableDamage || 0];
  if (kinds[0] + kinds[1] + kinds[2] !== damage) {
    throw new Error(`applyOutcomeDamageToState: an outcome of ${damage} damage books `
      + `${kinds.join('/')} by kind, and a MoM 1.31 record takes it by kind.`);
  }
  if (kinds.every(value => value === 0)) return state;
  return mom131CellState(state.record,
    state.pending.map((value, i) => mom131AttackWord(value + kinds[i])), state.heals);
}

// The final click output reads its three signed per-kind words. A caller's += narrows each
// kind separately (131:0x99455..0x99469, 0x994D4..0x994E8, 0x9954A..0x9955E); publication
// sums those words without another native store. Wall of Fire is applied immediately and is
// added separately, as the attack instrument reads it (`outcome_keys`).
function applyTargetOutcome(path, side, outcome, immediate = false) {
  const before = path[side + 'State'];
  const after = (immediate ? applyOutcomeDamageToRecord : applyOutcomeDamageToState)(before, outcome);
  const pendingTotal = state => state.pending.reduce((sum, kind) => sum + kind, 0);
  return { ...path,
    [side + 'State']: after,
    [side + 'DamageTaken']: path[side + 'DamageTaken'] + (immediate ? outcome.damage
      : pendingTotal(after) - pendingTotal(before)),
  };
}

// ENGINE-CLAIM[stateImmediateWallDamage]
// PROVENANCE[stateImmediateWallDamage]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:38:456d5d75c0596308f2cd9a9f
// A MoM 1.31 phase whose damage `BU_ApplyDamage` applies to the record at once rather than
// leaving it pending beside it (`mom131CellApplyDamage`, `engine.js`): the Wall of Fire burn.
function applyOutcomeDamageToRecord(state, outcome) {
  if (!isMoM131CellState(state)) {
    throw new Error('applyOutcomeDamageToRecord: only a MoM 1.31 cell carries the record the '
      + 'damage is applied to.');
  }
  const kinds = [outcome.normalDamage || 0, outcome.undeadDamage || 0,
    outcome.irrecoverableDamage || 0];
  if (kinds[0] + kinds[1] + kinds[2] !== (outcome.damage || 0)) {
    throw new Error(`applyOutcomeDamageToRecord: an outcome of ${outcome.damage} damage books `
      + `${kinds.join('/')} by kind.`);
  }
  return mom131CellState(mom131CellApplyDamage(state.record, kinds), state.pending, state.heals);
}

function healingStateAlive(state) {
  return mom131CellAlive(state);
}

// ENGINE-CLAIM[stateFirstStrikeFigures]
// PROVENANCE[stateFirstStrikeFigures]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:26:42ce4cfbf613ff3af9e2513b | Reference docs/DOS reconstructed/combat.c@span:11:57c2a2e83e8fa2b6f4457b8b
// The attacker's figures a First Strike block's strikes are made with: in MoM 1.31 the block's
// own count (`mom131FirstStrikeFigures`, `engine.js`), where a count of zero or less makes no
// attack (131:0x99A89).
function firstStrikeFigures(state) {
  return Math.max(0, mom131FirstStrikeFigures(state));
}

function healingStateRemainingHp(state) {
  return mom131CellRemainingHp(state);
}

// The post-combat means the card's composition panel renders, off the record as
// `BU_ApplyDamage` leaves it once the click's damage is applied.
function combatHealingStateMetrics(state) {
  const applied = mom131CellApplied(state);
  return {
    irreversibleDamage: applied.damage[2],
    undeadDamage: applied.damage[1],
    regularDamage: applied.damage[0],
    extraHits: applied.Extra_Hits,
  };
}

function initialCombatHealingStateMeans(unit) {
  return combatHealingStateMetrics(combatHealStateFromUnit(unit));
}

// Read each side's final damage categories and Extra Hits over the joint paths.
function jointCombatHealingStateMeans(joint, side) {
  const means = { irreversibleDamage: 0, undeadDamage: 0, regularDamage: 0, extraHits: 0 };
  for (const path of frontierSidePaths(joint, side)) {
    const metrics = combatHealingStateMetrics(path[side + 'State']);
    for (const key of Object.keys(means)) {
      means[key] += path.probability * metrics[key];
    }
  }
  return means;
}

// --- The categories as distributions ----------------------------------------------------------
//
// The category distributions and `jointCombatHealingStateMeans` read the same per-path record.
// `tools/preset_evaluation.js` compares each distribution's mean with the published mean.
const COMBAT_CATEGORY_KEYS = ['regularDamage', 'undeadDamage', 'irreversibleDamage',
  'extraHits', 'healedDamage'];

// Read accumulated healing as signed whole hit points (CLAUDE.md, Input/output contract).
// Only a missing value defaults to zero; a fractional or non-numeric value halts.
function healedDamageOf(carrier, key, where) {
  const value = carrier[key];
  if (value === undefined || value === null) return 0;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new Error(`healedDamageOf: ${where} carries ${key} = ${String(value)}, which is not a `
      + 'whole number of hit points. Healing is accumulated in signed whole points, so '
      + 'a fractional or non-numeric one is an upstream arithmetic fault and is not '
      + 'quietly read as "healed nothing".');
  }
  return value;
}

// A quantity that is certain: the record stands where the unit entered, with probability 1. The
// values come off a normalized combat-healing record, so they are whole points; a fractional one
// means a *mean* has been handed to a function whose whole job is to say "this value is certain",
// and the run stops rather than publish a distribution over a number nobody computed.
function deterministicCombatCategoryDists(values, where) {
  const dists = {};
  for (const key of COMBAT_CATEGORY_KEYS) {
    const value = values[key] === undefined ? 0 : values[key];
    if (!Number.isInteger(value) || (value < 0 && key !== 'healedDamage' && key !== 'extraHits')) {
      throw new Error(`deterministicCombatCategoryDists: ${where} states ${key} = ${String(value)}`
        + ', which is not an admissible whole number. Stored damage is nonnegative; healing and '
        + 'Extra Hits may be signed. A combat-healing record holds whole '
        + 'points, so a fractional one is a mean that has been mistaken for a certainty.');
    }
    const dist = [0];
    addDistProbability(dist, value, 1);
    dists[key] = dist;
  }
  return dists;
}

function combatCategoryDistsFromWeights(weights, where) {
  const dists = {};
  for (const key of COMBAT_CATEGORY_KEYS) {
    const buckets = weights[key];
    for (const value of buckets.keys()) {
      if (!Number.isInteger(value) || (value < 0 && key !== 'healedDamage' && key !== 'extraHits')) {
        throw new Error(`combatCategoryDistsFromWeights: ${where} reached ${key} = `
          + `${String(value)}, which is not an admissible whole number; stored damage is `
          + 'nonnegative, while healing and Extra Hits may be signed.');
      }
    }
    const dist = [0];
    for (const [value, probability] of buckets) addDistProbability(dist, value, probability);
    dists[key] = dist;
  }
  return dists;
}

// The four quantities over the joint, for one side. Mirrors `jointCombatHealingStateMeans`'
// traversal exactly.
function jointCombatHealingCategoryDists(joint, side) {
  const weights = {};
  for (const key of COMBAT_CATEGORY_KEYS) weights[key] = new Map();
  const add = (key, value, probability) => {
    weights[key].set(value, (weights[key].get(value) || 0) + probability);
  };
  for (const path of frontierSidePaths(joint, side)) {
    const metrics = combatHealingStateMetrics(path[side + 'State']);
    add('regularDamage', metrics.regularDamage, path.probability);
    add('undeadDamage', metrics.undeadDamage, path.probability);
    add('irreversibleDamage', metrics.irreversibleDamage, path.probability);
    add('extraHits', metrics.extraHits, path.probability);
    eachFrontierMetric(path, side + 'HealedDamage',
      (value, weight) => add('healedDamage', value, weight));
  }
  return combatCategoryDistsFromWeights(weights, `the joint for side '${side}'`);
}

function jointMetricDist(joint, key, transform = value => value) {
  const dist = [0];
  for (const path of frontierSidePaths(joint, key[0])) {
    eachFrontierMetric(path, key, (value, weight) => addDistProbability(dist, transform(value), weight));
  }
  return dist;
}

function jointDestroyedProbability(joint, side) {
  let probability = 0;
  for (const path of frontierSidePaths(joint, side)) {
    if (healingStateAlive(path[side + 'State']) <= 0) probability += path.probability;
  }
  return probability;
}

// Cap a phase's published damage at the target's HP entering that phase. The outcome's rider,
// category and healing accumulators stay uncapped. The DamageTaken histogram keeps
// the native click damage for the final start-HP cap
// (CLAUDE.md, Architecture).
function shownDamage(damage, cap) {
  return Math.min(Math.max(0, damage || 0), Math.max(0, cap || 0));
}

// ENGINE-CLAIM[stateTargetRecordFigures]
// PROVENANCE[stateTargetRecordFigures]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:22:ee199a1903786b19af4ced14 | Reference docs/DOS reconstructed/combat.c@span:21:50ae295c7c9e8a31e5298add | Reference docs/DOS reconstructed/combat.c@span:21:3565f83213f8f4ea716892e9 | Reference docs/DOS reconstructed/combat.c@span:25:b473ea9cda4d3593ef596d62
// MoM 1.31's gaze kill loops and Cause Fear count the target's record `Cur_Figures`.
// `BU_AttackTarget` keeps the attack calls' damage pending in its arrays, so that pending
// damage has not reduced the target record when these loops read it. The call's own figure
// gate and damage booking are read by the phase builders; `shownDamage` caps only publication.
function callTargetFigures(targetState) {
  if (!isMoM131CellState(targetState)) {
    throw new Error('callTargetFigures: the call reads no MoM 1.31 target record.');
  }
  return targetState.record.Cur_Figures;
}

// Fold every bin past `remHP` into `remHP` itself. Used where a total is published without
// having passed through the joint traversal that would already have clipped it.
function clipDistAtRemainingHp(dist, remHP) {
  if (!dist) return dist;
  const offset = distributionOffset(dist);
  if (offset === 0 && dist.length - 1 <= remHP) return dist;
  const clipped = [0];
  for (let index = 0; index < dist.length; index++) {
    addDistProbability(clipped, shownDamage(index + offset, remHP), dist[index] || 0);
  }
  return clipped;
}

// --- Per-rider phase marginals ---
// A rider histogram is a marginal of the conditional attack kernel, never an
// independently computed distribution convolved back into combat. Read each uncapped
// rider accumulator before projecting it out of the native transition, weighted by
// the same incoming joint probability as the phase total. Presence is carried
// separately from value: a rider the matchup
// does not place emits no key, while a placed rider that cannot land emits with all mass at 0.
function newRiderTally() {
  return { targetPresent: [], sourcePresent: [], target: new Map(), source: new Map() };
}

// Record what one phase output places, before any of its outcomes are walked, so a rider that
// is gated on but landed with probability zero still gets a key.
function tallyRiderPresence(tally, out) {
  if (!tally || !out) return;
  tally.targetPresent = unionRidersPresent(tally.targetPresent, out.ridersPresent);
  tally.sourcePresent = unionSourceRidersPresent(tally.sourcePresent, out.sourceRidersPresent);
}

function tallyConditionalPhase(tally, marginal, out, outcomes, cap, weight) {
  tallyRiderPresence(tally, out);
  const accumulate = (target, dist, transform) => {
    for (let i = 0; i < dist.length; i++) if (dist[i] > 0) {
      addDistProbability(target, transform(i + distributionOffset(dist)), weight * dist[i]);
    }
  };
  accumulate(marginal, outcomeMetricDist(outcomes, 'damage'), value => shownDamage(value, cap));
  for (const [field, present, map] of [
    ['riders', out.ridersPresent || [], tally.target],
    ['sourceRiders', out.sourceRidersPresent || [], tally.source],
  ]) for (const key of present) {
    if (!map.has(key)) map.set(key, [0]);
    accumulate(map.get(key), conditionalOutcomeMetricDist(outcomes, key, field), value => value);
  }
}

// INV-1: a path that skipped the phase entirely carries no rider accumulator, so its mass is
// folded in at 0 rather than dropped.
function finishRiderTally(tally) {
  const build = (present, map) => {
    const dists = {};
    for (const key of present) {
      const dist = map.get(key) || [0];
      let total = 0;
      for (const value of dist) total += value;
      if (1 - total > 1e-12) addDistProbability(dist, 0, 1 - total);
      dists[key] = dist;
    }
    return { present, dists };
  };
  return {
    targetRiders: build(tally.targetPresent, tally.target),
    sourceRiders: build(tally.sourcePresent, tally.source),
  };
}

// One breakdown row's rider records, in `TOUCH_RIDER_KEYS` display order. `side` names the panel column the
// histogram belongs under and `quantity` its axis: `targetHp` is the shared HP axis every
// damage rider plots on, `sourceHp` is the separate axis Life Steal's healing needs
// (`CLAUDE.md`, *Input/output contract*). Figures killed is derived from `targetHp`, not
// emitted. A row is emitted per placed rider and for no other, so an absent panel means the
// matchup does not place that rider rather than that it rolled zero.
//
// `chains` is this direction's rider id -> chain records map, built by the queries that
// computed the figures the rolls used (`dosClickContext`, `combat_phases.js`). It is attached rather than looked up later so the histogram and its
// explanation come out of one traversal; a direction whose caller asked for no chains leaves
// the field absent on every row.
function phaseRiderRows(riders, targetSide, sourceSide, chains = null) {
  if (!riders) return [];
  const rows = [];
  // Every chain on this row is about the same unit: the one the rolls are made against and
  // the one whose Defense the attack is scored against, which is this direction's target. That
  // is `side` for most riders but not for Life Steal's healing, whose histogram is plotted on
  // the source, so the subject is stated rather than inferred from the panel column.
  const withChain = row => {
    const record = chains && chains[row.key];
    return record && record.length
      ? { ...row, chains: record, chainSubject: targetSide } : row;
  };
  for (const key of riders.targetRiders.present) {
    rows.push(withChain({ key, side: targetSide, quantity: 'targetHp',
      dist: riders.targetRiders.dists[key] }));
  }
  for (const key of riders.sourceRiders.present) {
    rows.push(withChain({ key, side: sourceSide, quantity: 'sourceHp',
      dist: riders.sourceRiders.dists[key] }));
  }
  return rows;
}

// Apply a damage phase to the sparse frontier.
//   phase: { source, target, compute, sourceFigures?, appliesToRecord? }
// Returns { joint: newJoint, marginal, targetRiders, sourceRiders }
function applyDamagePhase(joint, phase) {
  const newJoint = emptyFrontier(joint);
  const marginal = [0];
  const riderTally = newRiderTally();
  for (const path of joint.states.values()) {
    combatCheckpoint();
    const sourceState = path[phase.source + 'State'];
    const targetState = path[phase.target + 'State'];
    const sourceAlive = (phase.sourceFigures || healingStateAlive)(sourceState);
    const targetAlive = healingStateAlive(targetState);
    // Life Steal can restore HP or add Extra Hits; a phase's display cap reads
    // that evolving capacity. The total output is capped only when published.
    const cap = healingStateRemainingHp(targetState);
    const out = phase.compute(sourceAlive, targetAlive, cap, { sourceState, targetState });
    const outcomes = outcomePaths(out, sourceState);
    if (!joint.means) tallyConditionalPhase(riderTally, marginal, out, outcomes, cap, path.probability);
    for (const outcome of joint.means ? projectPhaseOutcomes(outcomes, false)
      : phaseBoundaryTransitions(outcomes)) {
      const probability = path.probability * outcome.probability;
      if (probability <= 0) continue;
      let nextPath = joint.means ? applySourceOutcome(path, phase.source, outcome)
        : conditionalSourcePath(path, phase.source, outcome);
      nextPath = weightFrontierBranch(applyTargetOutcome(nextPath, phase.target, outcome,
        phase.appliesToRecord), outcome.probability);
      addFrontierState(newJoint, nextPath);
    }
  }
  return { joint: newJoint, marginal, ...finishRiderTally(riderTally) };
}

// Integrate only after native category booking and the final output cap. Histories
// remain conditional on the native state; deferred branch increments and weights are
// read by eachFrontierMetric just as they are when inserting a frontier entry.
function frontierDamageMean(path, side, cap) {
  let mean = 0;
  eachFrontierMetric(path, side + 'DamageTaken', (value, weight) => {
    mean += shownDamage(value, cap) * weight;
  });
  return mean;
}

// ENGINE-CLAIM[stateCounterBeforeMelee]
// PROVENANCE[stateCounterBeforeMelee]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:27:4e9d30b247207a03ac463531 | Reference docs/DOS reconstructed/combat.c@span:27:d4a7e975b6bfd718bb6073e3 | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
// Apply a simultaneous pair of damage phases (counter B→A, melee A→B), neither of which sees the
// other's damage. MoM 1.31 makes the counter (subA, B on A) before the melee (subB, A on B):
// `BU_AttackTarget` 131:0x99823, then 0x99939. Neither call sees the other's damage, which stays
// pending in the parent's arrays, but the counter's Life Steal heals B's record (131:0x9A196)
// before the melee reads it, so the melee's target is B as the counter left it. A's melee figures
// are counted after the counter from A's record and the gaze counter's damage alone
// (`Feared_Figures`, 131:0x998F3), neither of which the counter changes. Each call is made
// whatever its target's damage (`callTargetFigures`).
function applySimultaneousPair(joint, subA, subB) {
  const result = newTerminalPair(joint);
  for (const path of joint.states.values()) {
    combatCheckpoint();
    const capA = healingStateRemainingHp(path.aState);
    const counterOut = subA.compute(healingStateAlive(path.bState), healingStateAlive(path.aState),
      capA, { sourceState: path.bState, targetState: path.aState });
    accumulateTerminalPair(result, joint, path, counterOut, target =>
      subB.compute((subB.sourceFigures || healingStateAlive)(path.aState),
        healingStateAlive(target), healingStateRemainingHp(target),
        { sourceState: path.aState, targetState: target }), capA);
  }
  return finishTerminalPair(result);
}

// Apply a First-Strike-no-Haste block: FS strike → counter, sequentially.
// Returns terminal side marginals plus a post-FS joint used for A-fear marginalisation.
//   joint:      input joint (post-WoF)
//   computes:   { fsStrike, counter } phase compute closures
// Returns { joint, postFsJoint, fsMarginal, counterMarginal, fsRiders, counterRiders }.
function applyFsBlockNoHaste(joint, computes) {
  const fsPhase = { source: 'a', target: 'b',
    compute: computes.fsStrike, sourceFigures: firstStrikeFigures };
  const counterPhase = { source: 'b', target: 'a', compute: computes.counter };
  const fs = applyDamagePhase(joint, fsPhase);
  const counter = applySimultaneousPair(fs.joint, counterPhase,
    { compute: () => ({ dist: [1] }) });
  return {
    joint: counter.joint, means: counter.means,
    postFsJoint: fs.joint,
    fsMarginal: fs.marginal,
    counterMarginal: counter.marginalA,
    fsRiders: { targetRiders: fs.targetRiders, sourceRiders: fs.sourceRiders },
    counterRiders: counter.ridersA,
  };
}

// ENGINE-CLAIM[stateFirstStrikeFearReuse]
// PROVENANCE[stateFirstStrikeFearReuse]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:37:19bf70dd7cd83d8741f7c2d4 | Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891 | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
// Apply a First-Strike-with-Haste block: FS strike → (counter + 2nd strike simultaneous).
//   computes:   { aStrikeNoFear, counter }
//   ctx:        { aFearForCell }
// Sample k_a once for both FS strike and 2nd strike: MoM 1.31's Haste repeat reads
// `Cur_Figures` again and takes off the First Strike's `Feared_Figures` (131:0x9996C..0x9999D),
// so it strikes with k_a plus the figures the FS strike's heals restored to A's record.
// `aFearForCell(aAlive, bAlive)` is the distribution of k_a; when fear does not reach A,
// all mass is at its pre-First-Strike figure count. That count stays with each path until the
// Haste repeat, including where the First Strike healed the record.
// Returns { joint, postFsJoint, fsMarginal, secondMarginal, counterMarginal, and each strike's
// riders }.
function applyFsBlockHaste(joint, computes, ctx) {
  const terminal = newTerminalPair(joint);
  const postFsJoint = emptyFrontier(joint);
  const fsMarginal = [0];

  const fsTally = newRiderTally();

  for (const path of joint.states.values()) {
    combatCheckpoint();
    const aAlive = firstStrikeFigures(path.aState);
    const bAlive = healingStateAlive(path.bState);
    const capB = healingStateRemainingHp(path.bState);
    const fearKDist = ctx.aFearForCell(aAlive, callTargetFigures(path.bState))
      || Array.from({ length: aAlive + 1 }, (_, k) => k === aAlive ? 1 : 0);
    for (let k = 0; k <= aAlive; k++) {
      const pK = fearKDist[k];
      if (pK <= 0) continue;
      const fsOut = computes.aStrikeNoFear(k, bAlive, capB,
        { sourceState: path.aState, targetState: path.bState });
      const fsOutcomes = outcomePaths(fsOut, path.aState);
      if (!joint.means) tallyConditionalPhase(fsTally, fsMarginal, fsOut, fsOutcomes,
        capB, path.probability * pK);
      const fearJoint = emptyFrontier(joint);
      for (const fsOutcome of joint.means ? projectPhaseOutcomes(fsOutcomes, false)
        : phaseBoundaryTransitions(fsOutcomes)) {
        const pFs = path.probability * pK * fsOutcome.probability;
        if (pFs <= 0) continue;
        let postFsPath = joint.means ? applySourceOutcome(path, 'a', fsOutcome)
          : conditionalSourcePath(path, 'a', fsOutcome);
        postFsPath = weightFrontierBranch(applyTargetOutcome(postFsPath, 'b', fsOutcome),
          pK * fsOutcome.probability);
        addFrontierState(fearJoint, postFsPath);
        if (!joint.means) {
          addFrontierState(postFsJoint, postFsPath);
        }
      }
      for (const postFsPath of fearJoint.states.values()) {
        const bAliveAfterFs = healingStateAlive(postFsPath.bState);
        // Use the source record carried by the first-strike outcome for the counter's target.
        const capAAfterFs = healingStateRemainingHp(postFsPath.aState);
        const aAliveAfterFs = healingStateAlive(postFsPath.aState);
        const counterOut = bAliveAfterFs > 0
          ? computes.counter(bAliveAfterFs, aAliveAfterFs, capAAfterFs,
            { sourceState: postFsPath.bState, targetState: postFsPath.aState })
          : { dist: [1] };
        const kRepeat = Math.max(0, k + postFsPath.aState.record.Cur_Figures
          - path.aState.record.Cur_Figures);
        accumulateTerminalPair(terminal, joint, postFsPath, counterOut, target =>
          kRepeat > 0 ? computes.aStrikeNoFear(kRepeat, healingStateAlive(target),
            healingStateRemainingHp(target), { sourceState: postFsPath.aState, targetState: target })
            : { dist: [1] }, capAAfterFs);
      }
    }
  }
  const pair = finishTerminalPair(terminal);
  return { joint: pair.joint, means: pair.means, postFsJoint, fsMarginal,
    secondMarginal: pair.marginalB, counterMarginal: pair.marginalA,
    fsRiders: finishRiderTally(fsTally),
    secondRiders: pair.ridersB, counterRiders: pair.ridersA };
}
