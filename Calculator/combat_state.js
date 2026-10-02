// --- Combat Resolution: joint damage state and phase application ---
// The two-sided joint distribution, its per-path battle records, and the routines that apply a
// damage phase, a simultaneous pair, or a first-strike block to it.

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
  for (const path of joint.states.values()) {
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
  for (const path of joint.states.values()) {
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

// The volley's twin of the above, over the outcome list a ranged exchange resolves through instead
// of a joint. The target heals nothing here — an outcome carries the *source*'s healing — so its
// `healedDamage` is a certain zero rather than an omission.
function rangedCombatHealingCategoryDists(outcomes, targetUnit) {
  const sourceWeights = {};
  const targetWeights = {};
  for (const key of COMBAT_CATEGORY_KEYS) {
    sourceWeights[key] = new Map();
    targetWeights[key] = new Map();
  }
  const targetInitial = combatHealStateFromUnit(targetUnit);
  const add = (bucketSet, key, value, probability) => {
    bucketSet[key].set(value, (bucketSet[key].get(value) || 0) + probability);
  };
  eachConditionalAttackState(outcomes, (state, probability) => {
    const sourceMetrics = combatHealingStateMetrics(state);
    add(sourceWeights, 'regularDamage', sourceMetrics.regularDamage, probability);
    add(sourceWeights, 'undeadDamage', sourceMetrics.undeadDamage, probability);
    add(sourceWeights, 'irreversibleDamage', sourceMetrics.irreversibleDamage, probability);
    add(sourceWeights, 'extraHits', sourceMetrics.extraHits, probability);
  });
  const healed = outcomeMetricDist(outcomes, 'healedDamage');
  for (let i = 0; i < healed.length; i++) {
    add(sourceWeights, 'healedDamage', i + distributionOffset(healed), healed[i]);
  }
  for (const outcome of outcomes) {
    const probability = outcome.probability;
    const targetMetrics = combatHealingStateMetrics(
      applyOutcomeDamageToState(targetInitial, outcome));
    add(targetWeights, 'regularDamage', targetMetrics.regularDamage, probability);
    add(targetWeights, 'undeadDamage', targetMetrics.undeadDamage, probability);
    add(targetWeights, 'irreversibleDamage', targetMetrics.irreversibleDamage, probability);
    add(targetWeights, 'extraHits', targetMetrics.extraHits, probability);
    add(targetWeights, 'healedDamage', 0, probability);
  }
  return {
    sourceDists: combatCategoryDistsFromWeights(sourceWeights, 'the ranged volley\'s source'),
    targetDists: combatCategoryDistsFromWeights(targetWeights, 'the ranged volley\'s target'),
  };
}

function rangedCombatHealingStateMeans(outcomes, targetUnit) {
  const sourceMeans = { irreversibleDamage: 0, undeadDamage: 0, regularDamage: 0,
    extraHits: 0 };
  const targetMeans = { irreversibleDamage: 0, undeadDamage: 0, regularDamage: 0,
    extraHits: 0 };
  const targetInitial = combatHealStateFromUnit(targetUnit);
  eachConditionalAttackState(outcomes, (state, probability) => {
    const sourceMetrics = combatHealingStateMetrics(state);
    for (const key of Object.keys(sourceMeans)) {
      sourceMeans[key] += probability * sourceMetrics[key];
    }
  });
  for (const outcome of outcomes) {
    const probability = outcome.probability;
    const targetMetrics = combatHealingStateMetrics(
      applyOutcomeDamageToState(targetInitial, outcome));
    for (const key of Object.keys(sourceMeans)) {
      targetMeans[key] += probability * targetMetrics[key];
    }
  }
  return { sourceMeans, targetMeans };
}

function jointMetricDist(joint, key, transform = value => value) {
  const dist = [0];
  for (const path of joint.states.values()) {
    eachFrontierMetric(path, key, (value, weight) => addDistProbability(dist, transform(value), weight));
  }
  return dist;
}

function jointDestroyedProbability(joint, side) {
  let probability = 0;
  for (const path of joint.states.values()) {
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
// A rider histogram is a marginal read of the joint, never a distribution computed on its own
// and convolved back in (`CLAUDE.md`, *Input/output contract*). Each outcome path already
// carries one uncapped HP accumulator per rider (`convolveTouchAttacks`), so the marginal is
// accumulated in the same traversal, and weighted by the same probability, that the phase's
// total-damage `marginal` uses. Presence is carried separately from value: a rider the matchup
// does not place emits no key, while a placed rider that cannot land emits with all mass at 0.
function newRiderTally() {
  return { targetPresent: [], sourcePresent: [], target: new Map(), source: new Map() };
}

function addRiderMap(map, riders, probability) {
  if (!riders) return;
  for (const key of Object.keys(riders)) {
    let dist = map.get(key);
    if (!dist) { dist = [0]; map.set(key, dist); }
    addDistProbability(dist, riders[key], probability);
  }
}

// Record what one phase output places, before any of its outcomes are walked, so a rider that
// is gated on but landed with probability zero still gets a key.
function tallyRiderPresence(tally, out) {
  if (!tally || !out) return;
  tally.targetPresent = unionRidersPresent(tally.targetPresent, out.ridersPresent);
  tally.sourcePresent = unionSourceRidersPresent(tally.sourcePresent, out.sourceRidersPresent);
}

function tallyRiderOutcome(tally, outcome, probability) {
  if (!tally || !outcome) return;
  addRiderMap(tally.target, outcome.riders, probability);
  addRiderMap(tally.source, outcome.sourceRiders, probability);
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
    const sourceState = path[phase.source + 'State'];
    const targetState = path[phase.target + 'State'];
    const sourceAlive = (phase.sourceFigures || healingStateAlive)(sourceState);
    const targetAlive = healingStateAlive(targetState);
    // Life Steal can restore HP or add Extra Hits; a phase's display cap reads
    // that evolving capacity. The total output is capped only when published.
    const cap = healingStateRemainingHp(targetState);
    const out = phase.compute(sourceAlive, targetAlive, cap, { sourceState, targetState });
    if (!joint.means) tallyRiderPresence(riderTally, out);
    for (const outcome of outcomePaths(out, sourceState)) {
      const probability = path.probability * outcome.probability;
      if (probability <= 0) continue;
      if (!joint.means) tallyRiderOutcome(riderTally, outcome, probability);
      const shown = shownDamage(outcome.damage, cap);
      let nextPath = applySourceOutcome(path, phase.source, outcome);
      nextPath = weightFrontierBranch(applyTargetOutcome(nextPath, phase.target, outcome,
        phase.appliesToRecord), outcome.probability);
      addFrontierState(newJoint, nextPath);
      if (!joint.means) addDistProbability(marginal, shown, probability);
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

function integrateTerminalPhase(joint, phase) {
  const means = { a: 0, b: 0 };
  for (const path of joint.states.values()) {
    const sourceState = path[phase.source + 'State'];
    const targetState = path[phase.target + 'State'];
    const out = phase.compute((phase.sourceFigures || healingStateAlive)(sourceState),
      healingStateAlive(targetState), healingStateRemainingHp(targetState),
      { sourceState, targetState });
    for (const outcome of outcomePaths(out, sourceState)) {
      if (outcome.probability <= 0) continue;
      const next = weightFrontierBranch(applyTargetOutcome(
        applySourceOutcome(path, phase.source, outcome), phase.target, outcome,
        phase.appliesToRecord), outcome.probability);
      for (const side of ['a', 'b']) {
        mom131CellApplied(next[side + 'State']);
        means[side] += frontierDamageMean(next, side, joint.caps[side]);
      }
    }
  }
  return means;
}

// The counter's damage is pending until after the next strike. Healing leaves those
// pending categories unchanged (mom131CellLifeStealHeal), so that strike cannot change
// the counter's final damage booking. Its only dependency on the counter outcome is
// the healed B state. Integrate A within each such group, then B over the next kernel,
// without materializing the terminal Cartesian product or any terminal histograms.
function integrateTerminalPair(joint, path, counterOut, nextStrike) {
  const groups = new Map();
  for (const outcome of outcomePaths(counterOut, path.bState)) {
    if (outcome.probability <= 0) continue;
    const target = internFrontierState(joint.pools.b, outcome.state || path.bState);
    let group = groups.get(target.id);
    if (!group) {
      group = { state: target.value, probability: 0, aMean: 0, outcomes: [] };
      groups.set(target.id, group);
    }
    group.probability += outcome.probability;
    group.outcomes.push(outcome);
    const next = weightFrontierBranch(applyTargetOutcome(path, 'a', outcome), outcome.probability);
    group.aMean += frontierDamageMean(next, 'a', joint.caps.a);
  }
  const means = { a: 0, b: 0 };
  for (const group of groups.values()) {
    const out = nextStrike(group.state);
    let mass = 0;
    for (const outcome of outcomePaths(out, path.aState)) {
      if (outcome.probability <= 0) continue;
      mass += outcome.probability;
      const next = weightFrontierBranch(applyTargetOutcome(
        { ...path, bState: group.state }, 'b', outcome),
        group.probability * outcome.probability);
      mom131CellApplied(next.bState);
      // A's final record comes from this strike's healing. Only zero hits can
      // make BU_ApplyDamage unsupported; retain its native test for each pending
      // counter category combination when that record occurs.
      const source = outcome.state || path.aState;
      if (source.record.hits === 0) {
        for (const counter of group.outcomes) mom131CellApplied(applyOutcomeDamageToState(source, counter));
      }
      means.b += frontierDamageMean(next, 'b', joint.caps.b);
    }
    means.a += group.aMean * mass;
  }
  return means;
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
  const terminalMeans = { a: 0, b: 0 };
  const newJoint = emptyFrontier(joint);
  const marginalA = [0];
  const marginalB = [0];
  const riderTallyA = newRiderTally();
  const riderTallyB = newRiderTally();
  for (const path of joint.states.values()) {
    const aAlive = healingStateAlive(path.aState);
    const bAlive = healingStateAlive(path.bState);
    const capA = healingStateRemainingHp(path.aState);
    const outA = subA.compute(bAlive, aAlive, capA,
      { sourceState: path.bState, targetState: path.aState });
    if (joint.means) {
      const means = integrateTerminalPair(joint, path, outA, target =>
        subB.compute((subB.sourceFigures || healingStateAlive)(path.aState),
          healingStateAlive(target), healingStateRemainingHp(target),
          { sourceState: path.aState, targetState: target }));
      terminalMeans.a += means.a;
      terminalMeans.b += means.b;
      continue;
    }
    tallyRiderPresence(riderTallyA, outA);
    for (const outcomeA of outcomePaths(outA, path.bState)) {
      if (outcomeA.probability <= 0) continue;
      tallyRiderOutcome(riderTallyA, outcomeA, path.probability * outcomeA.probability);
      const meleeTarget = outcomeA.state || path.bState;
      const capBAfterCounter = healingStateRemainingHp(meleeTarget);
      const outB = subB.compute((subB.sourceFigures || healingStateAlive)(path.aState),
        healingStateAlive(meleeTarget), capBAfterCounter,
        { sourceState: path.aState, targetState: meleeTarget });
      tallyRiderPresence(riderTallyB, outB);
      for (const outcomeB of outcomePaths(outB, path.aState)) {
        const probability = path.probability
          * outcomeA.probability * outcomeB.probability;
        if (probability <= 0) continue;
        tallyRiderOutcome(riderTallyB, outcomeB, probability);
        const shownA = shownDamage(outcomeA.damage, capA);
        const shownB = shownDamage(outcomeB.damage, capBAfterCounter);
        let nextPath = applySourceOutcome(path, 'b', outcomeA);
        nextPath = applySourceOutcome(nextPath, 'a', outcomeB);
        nextPath = applyTargetOutcome(nextPath, 'a', outcomeA);
        nextPath = weightFrontierBranch(applyTargetOutcome(nextPath, 'b', outcomeB),
          outcomeA.probability * outcomeB.probability);
        addFrontierState(newJoint, nextPath);
        addDistProbability(marginalA, shownA, probability);
        addDistProbability(marginalB, shownB, probability);
      }
    }
  }
  return { joint: newJoint, means: terminalMeans, marginalA, marginalB,
    ridersA: finishRiderTally(riderTallyA), ridersB: finishRiderTally(riderTallyB) };
}

// Apply a First-Strike-no-Haste block: FS strike → counter, sequentially.
// Returns the post-counter joint plus a "post-FS" snapshot used for A-fear marginalisation.
//   joint:      input joint (post-WoF)
//   computes:   { fsStrike, counter } phase compute closures
// Returns { joint, postFsJoint, fsMarginal, counterMarginal, fsRiders, counterRiders }.
function applyFsBlockNoHaste(joint, computes) {
  const fsPhase = { source: 'a', target: 'b',
    compute: computes.fsStrike, sourceFigures: firstStrikeFigures };
  const counterPhase = { source: 'b', target: 'a', compute: computes.counter };
  const fs = applyDamagePhase(joint, fsPhase);
  if (joint.means) return { means: integrateTerminalPhase(fs.joint, counterPhase) };
  const counter = applyDamagePhase(fs.joint, counterPhase);
  return {
    joint: counter.joint,
    postFsJoint: fs.joint,
    fsMarginal: fs.marginal,
    counterMarginal: counter.marginal,
    fsRiders: { targetRiders: fs.targetRiders, sourceRiders: fs.sourceRiders },
    counterRiders: {
      targetRiders: counter.targetRiders, sourceRiders: counter.sourceRiders },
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
  const terminalMeans = { a: 0, b: 0 };
  const newJoint = emptyFrontier(joint);
  const postFsJoint = emptyFrontier(joint);
  const fsMarginal = [0];
  const secondMarginal = [0];
  const counterMarginal = [0];
  const fsTally = newRiderTally();
  const secondTally = newRiderTally();
  const counterTally = newRiderTally();
  for (const path of joint.states.values()) {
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
      if (!joint.means) tallyRiderPresence(fsTally, fsOut);
      for (const fsOutcome of outcomePaths(fsOut, path.aState)) {
        const pFs = path.probability * pK * fsOutcome.probability;
        if (pFs <= 0) continue;
        if (!joint.means) tallyRiderOutcome(fsTally, fsOutcome, pFs);
        let postFsPath = applySourceOutcome(path, 'a', fsOutcome);
        postFsPath = weightFrontierBranch(applyTargetOutcome(postFsPath, 'b', fsOutcome),
          pK * fsOutcome.probability);
        if (!joint.means) {
          addFrontierState(postFsJoint, postFsPath);
          addDistProbability(fsMarginal, shownDamage(fsOutcome.damage, capB), pFs);
        }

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
        if (joint.means) {
          const means = integrateTerminalPair(joint, postFsPath, counterOut, target =>
            kRepeat > 0 ? computes.aStrikeNoFear(kRepeat, healingStateAlive(target),
              healingStateRemainingHp(target), { sourceState: postFsPath.aState, targetState: target })
              : { dist: [1] });
          terminalMeans.a += means.a;
          terminalMeans.b += means.b;
          continue;
        }
        tallyRiderPresence(counterTally, counterOut);
        for (const counterOutcome of outcomePaths(counterOut, postFsPath.bState)) {
          if (counterOutcome.probability <= 0) continue;
          tallyRiderOutcome(counterTally, counterOutcome,
            pFs * counterOutcome.probability);
          // ENGINE-CLAIM[stateCounterHealBeforeRepeat]
          // PROVENANCE[stateCounterHealBeforeRepeat]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090 | Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891
          // The counter's Life Steal heals B's record (131:0x9A196) before the repeat
          // (131:0x9999D) strikes it, so the repeat's target is B as the counter left it.
          const secondTarget = counterOutcome.state || postFsPath.bState;
          const capBAfterCounter = healingStateRemainingHp(secondTarget);
          const secondOut = kRepeat > 0
            ? computes.aStrikeNoFear(kRepeat, healingStateAlive(secondTarget),
              capBAfterCounter, { sourceState: postFsPath.aState, targetState: secondTarget })
            : { dist: [1] };
          tallyRiderPresence(secondTally, secondOut);
          for (const secondOutcome of outcomePaths(secondOut, postFsPath.aState)) {
            const probability = pFs * counterOutcome.probability
              * secondOutcome.probability;
            if (probability <= 0) continue;
            tallyRiderOutcome(secondTally, secondOutcome, probability);
            let finalPath = applySourceOutcome(postFsPath, 'b', counterOutcome);
            finalPath = applySourceOutcome(finalPath, 'a', secondOutcome);
            finalPath = applyTargetOutcome(finalPath, 'a', counterOutcome);
            finalPath = weightFrontierBranch(applyTargetOutcome(finalPath, 'b', secondOutcome),
              counterOutcome.probability * secondOutcome.probability);
            addFrontierState(newJoint, finalPath);
            addDistProbability(counterMarginal,
              shownDamage(counterOutcome.damage, capAAfterFs), probability);
            addDistProbability(secondMarginal,
              shownDamage(secondOutcome.damage, capBAfterCounter), probability);
          }
        }
      }
    }
  }
  return { joint: newJoint, means: terminalMeans, postFsJoint, fsMarginal, secondMarginal, counterMarginal,
    fsRiders: finishRiderTally(fsTally),
    secondRiders: finishRiderTally(secondTally),
    counterRiders: finishRiderTally(counterTally) };
}
