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
// (sourceAlive, targetAlive, cap, context) -> { dist, lifeStealEV, outcomes? }.
// The engine maintains a 2D joint distribution P(cumDmgA, cumDmgB) and walks the
// phase list, calling each phase's compute for every path of the joint and folding
// the resulting damage into the appropriate dimension. Per-phase 1D damage marginals
// are accumulated for the breakdown UI. Each path carries both sides' battle records
// (`mom131CellState`, `engine.js`), which is what `context` hands the compute.
//
// In First Strike configurations, a first-strike block (`applyFsBlockHaste` or
// `applyFsBlockNoHaste`, below) replaces the melee and counterattack phases.
// MoM 1.31 shares one fear sample across the First Strike and the Haste strike.

// Initialise joint state with all probability at (0, 0).
function healingPathKey(path) {
  return [mom131CellStateKey(path.aState), mom131CellStateKey(path.bState),
    path.aDamageTaken, path.bDamageTaken,
    path.aRawDrain, path.bRawDrain,
    path.aHealedDamage, path.bHealedDamage,
    path.aBonusHpGain, path.bBonusHpGain,
    path.aBonusHpBenefit, path.bBonusHpBenefit,
    path.aBloodsuckerHealed, path.bBloodsuckerHealed].join('|');
}

function addHealingPath(cell, path) {
  const key = healingPathKey(path);
  const previous = cell.get(key);
  if (previous) previous.probability += path.probability;
  else cell.set(key, path);
}

function initialHealingPath(units) {
  return {
    probability: 1,
    aState: combatHealStateFromUnit(units.a),
    bState: combatHealStateFromUnit(units.b),
    aDamageTaken: 0, bDamageTaken: 0,
    aRawDrain: 0, bRawDrain: 0,
    aHealedDamage: 0, bHealedDamage: 0,
    aBonusHpGain: 0, bBonusHpGain: 0,
    aBonusHpBenefit: 0, bBonusHpBenefit: 0,
    aBloodsuckerHealed: 0, bBloodsuckerHealed: 0,
  };
}

function makeJoint2D(aRemHP, bRemHP, units) {
  const j = new Array(aRemHP + 1);
  j.healingPaths = true;
  for (let i = 0; i <= aRemHP; i++) {
    j[i] = Array.from({ length: bRemHP + 1 }, () => new Map());
  }
  addHealingPath(j[0][0], initialHealingPath(units));
  return j;
}

// Build an empty joint of the same shape.
function emptyJointLike(joint) {
  const j = new Array(joint.length);
  j.healingPaths = true;
  for (let i = 0; i < joint.length; i++) {
    j[i] = Array.from({ length: joint[0].length }, () => new Map());
  }
  return j;
}

function outcomePaths(out, sourceState) {
  if (out.outcomes) return out.outcomes;
  return out.dist.map((probability, damage) => ({
    probability,
    damage,
    state: sourceState,
    rawDrain: 0,
    healedDamage: 0,
    bonusHpGain: 0,
    bonusHpBenefit: 0,
    bloodsuckerHealed: 0,
    irrecoverableDamage: 0,
    undeadDamage: 0,
    normalDamage: damage,
  }));
}

function applyOutcomeToHealingPath(path, side, outcome) {
  return {
    ...path,
    [side + 'State']: outcome.state || path[side + 'State'],
    [side + 'RawDrain']: path[side + 'RawDrain'] + (outcome.rawDrain || 0),
    [side + 'HealedDamage']: path[side + 'HealedDamage'] + (outcome.healedDamage || 0),
    [side + 'BonusHpGain']: path[side + 'BonusHpGain'] + (outcome.bonusHpGain || 0),
    [side + 'BonusHpBenefit']: path[side + 'BonusHpBenefit'] + (outcome.bonusHpBenefit || 0),
    [side + 'BloodsuckerHealed']: path[side + 'BloodsuckerHealed']
      + (outcome.bloodsuckerHealed || 0),
  };
}

function applyOutcomeDamageToState(state, outcome) {
  const damage = Math.max(0, outcome.damage || 0);
  if (damage <= 0) return state;
  if (!isMoM131CellState(state)) {
    throw new Error('applyOutcomeDamageToState: only a MoM 1.31 cell carries the record the '
      + 'damage is booked beside.');
  }
  // The click's damage stays pending beside the record (`mom131CellState`, `engine.js`), by
  // the kind each outcome booked it as: normal to regular, undead to undeath, irrecoverable to
  // irreversible (`combat.c` DMG_*).
  const kinds = [outcome.normalDamage || 0, outcome.undeadDamage || 0,
    outcome.irrecoverableDamage || 0];
  if (kinds[0] + kinds[1] + kinds[2] !== damage) {
    throw new Error(`applyOutcomeDamageToState: an outcome of ${damage} damage books `
      + `${kinds.join('/')} by kind, and a MoM 1.31 record takes it by kind.`);
  }
  return mom131CellState(state.record,
    state.pending.map((value, i) => value + kinds[i]), state.heals);
}

// A MoM 1.31 phase whose damage `BU_ApplyDamage` applies to the record at once rather than
// leaving it pending beside it (`mom131CellApplyDamage`, `engine.js`): the Wall of Fire burn.
function applyOutcomeDamageToRecord(state, outcome) {
  if (!isMoM131CellState(state)) {
    throw new Error('applyOutcomeDamageToRecord: only a MoM 1.31 cell carries the record the '
      + 'damage is applied to.');
  }
  const kinds = [outcome.normalDamage || 0, outcome.undeadDamage || 0,
    outcome.irrecoverableDamage || 0];
  if (kinds[0] + kinds[1] + kinds[2] !== Math.max(0, outcome.damage || 0)) {
    throw new Error(`applyOutcomeDamageToRecord: an outcome of ${outcome.damage} damage books `
      + `${kinds.join('/')} by kind.`);
  }
  return mom131CellState(mom131CellApplyDamage(state.record, kinds), state.pending, state.heals);
}

function healingStateAlive(state) {
  return mom131CellAlive(state);
}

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

// F226.2 still owns Create Undead damage routing and joint-state activation. The derived
// flag is present, but conventional damage is not yet reclassified into its undead bucket.
function jointCombatHealingStateMeans(joint, side) {
  const means = { irreversibleDamage: 0, undeadDamage: 0, regularDamage: 0, extraHits: 0 };
  for (const row of joint) {
    for (const cell of row) {
      for (const path of cell.values()) {
        const metrics = combatHealingStateMetrics(path[side + 'State']);
        for (const key of Object.keys(means)) {
          means[key] += path.probability * metrics[key];
        }
      }
    }
  }
  return means;
}

// --- The categories as distributions ----------------------------------------------------------
//
// `jointCombatHealingStateMeans` above publishes the *means* the card's composition panel renders.
// The preset corpus asserts four of those quantities as well (F268.7), and an assertion wants a
// second moment, which a mean cannot supply — so the same per-path record is also read here as a
// distribution. The two readings are separate walks of one joint, and the preset runners pin them
// equal on every fixture (`tools/preset_evaluation.js`) rather than trusting that they agree.
//
// `regularDamage` is one of them: the DOS record **stores** its regular byte rather than deriving
// it from the other two, so it is a quantity of its own.
const COMBAT_CATEGORY_KEYS = ['regularDamage', 'undeadDamage', 'irreversibleDamage',
  'extraHits', 'healedDamage'];

// Healing accumulated along a path or an outcome, validated *before* anything defaults or clamps
// it. `Math.max(0, value || 0)` was the first version and it is not a read, it is a repair: a
// negative healing amount, a `NaN` from an arithmetic slip upstream, or a string all became a
// clean 0, which the corpus then compared against an absent pair and passed (F268.7 GPT review,
// finding 3). Only a genuinely missing value defaults; anything else present and wrong halts.
function healedDamageOf(carrier, key, where) {
  const value = carrier[key];
  if (value === undefined || value === null) return 0;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new Error(`healedDamageOf: ${where} carries ${key} = ${String(value)}, which is not a `
      + 'whole number of hit points at or above zero. Healing is accumulated in whole points, so '
      + 'a fractional, negative or non-numeric one is an upstream arithmetic fault and is not '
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
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`deterministicCombatCategoryDists: ${where} states ${key} = ${String(value)}`
        + ', which is not a whole number at or above zero. A combat-healing record holds whole '
        + 'points, so a fractional one is a mean that has been mistaken for a certainty.');
    }
    const dist = new Array(value + 1).fill(0);
    dist[value] = 1;
    dists[key] = dist;
  }
  return dists;
}

function combatCategoryDistsFromWeights(weights, where) {
  const dists = {};
  for (const key of COMBAT_CATEGORY_KEYS) {
    const buckets = weights[key];
    let max = 0;
    for (const value of buckets.keys()) {
      if (!Number.isInteger(value) || value < 0) {
        throw new Error(`combatCategoryDistsFromWeights: ${where} reached ${key} = `
          + `${String(value)}, which is not a whole number at or above zero.`);
      }
      if (value > max) max = value;
    }
    const dist = new Array(max + 1).fill(0);
    for (const [value, probability] of buckets) dist[value] += probability;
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
  for (const row of joint) {
    for (const cell of row) {
      for (const path of cell.values()) {
        const metrics = combatHealingStateMetrics(path[side + 'State']);
        add('regularDamage', metrics.regularDamage, path.probability);
        add('undeadDamage', metrics.undeadDamage, path.probability);
        add('irreversibleDamage', metrics.irreversibleDamage, path.probability);
        add('extraHits', metrics.extraHits, path.probability);
        add('healedDamage', healedDamageOf(path, side + 'HealedDamage',
          `a joint path for side '${side}'`), path.probability);
      }
    }
  }
  return combatCategoryDistsFromWeights(weights, `the joint for side '${side}'`);
}

// The volley's twin of the above, over the outcome list a ranged exchange resolves through instead
// of a joint. The target heals nothing here — an outcome carries the *source*'s healing — so its
// `healedDamage` is a certain zero rather than an omission.
function rangedCombatHealingCategoryDists(outcomes, sourceUnit, targetUnit) {
  const sourceWeights = {};
  const targetWeights = {};
  for (const key of COMBAT_CATEGORY_KEYS) {
    sourceWeights[key] = new Map();
    targetWeights[key] = new Map();
  }
  const sourceInitial = combatHealStateFromUnit(sourceUnit);
  const targetInitial = combatHealStateFromUnit(targetUnit);
  const add = (bucketSet, key, value, probability) => {
    bucketSet[key].set(value, (bucketSet[key].get(value) || 0) + probability);
  };
  for (const outcome of outcomes || []) {
    const probability = outcome.probability || 0;
    const sourceMetrics = combatHealingStateMetrics(outcome.state || sourceInitial);
    const targetMetrics = combatHealingStateMetrics(
      applyOutcomeDamageToState(targetInitial, outcome));
    add(sourceWeights, 'regularDamage', sourceMetrics.regularDamage, probability);
    add(sourceWeights, 'undeadDamage', sourceMetrics.undeadDamage, probability);
    add(sourceWeights, 'irreversibleDamage', sourceMetrics.irreversibleDamage, probability);
    add(sourceWeights, 'extraHits', sourceMetrics.extraHits, probability);
    add(sourceWeights, 'healedDamage',
      healedDamageOf(outcome, 'healedDamage', "a ranged volley's source outcome"), probability);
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

function rangedCombatHealingStateMeans(outcomes, sourceUnit, targetUnit) {
  const sourceMeans = { irreversibleDamage: 0, undeadDamage: 0, regularDamage: 0,
    extraHits: 0 };
  const targetMeans = { irreversibleDamage: 0, undeadDamage: 0, regularDamage: 0,
    extraHits: 0 };
  const sourceInitial = combatHealStateFromUnit(sourceUnit);
  const targetInitial = combatHealStateFromUnit(targetUnit);
  for (const outcome of outcomes || []) {
    const probability = outcome.probability || 0;
    const sourceMetrics = combatHealingStateMetrics(outcome.state || sourceInitial);
    const targetMetrics = combatHealingStateMetrics(
      applyOutcomeDamageToState(targetInitial, outcome));
    for (const key of Object.keys(sourceMeans)) {
      sourceMeans[key] += probability * sourceMetrics[key];
      targetMeans[key] += probability * targetMetrics[key];
    }
  }
  return { sourceMeans, targetMeans };
}

function jointMetricDist(joint, key) {
  let max = 0;
  for (const row of joint) {
    for (const cell of row) {
      for (const path of cell.values()) max = Math.max(max, path[key] || 0);
    }
  }
  const dist = new Array(max + 1).fill(0);
  for (const row of joint) {
    for (const cell of row) {
      for (const path of cell.values()) dist[path[key] || 0] += path.probability;
    }
  }
  return dist;
}

function jointCombinedMetricDist(joint, keys) {
  let max = 0;
  const valueOf = path => keys.reduce((sum, key) => sum + (path[key] || 0), 0);
  for (const row of joint) {
    for (const cell of row) {
      for (const path of cell.values()) max = Math.max(max, valueOf(path));
    }
  }
  const dist = new Array(max + 1).fill(0);
  for (const row of joint) {
    for (const cell of row) {
      for (const path of cell.values()) dist[valueOf(path)] += path.probability;
    }
  }
  return dist;
}

function jointDestroyedProbability(joint, side) {
  let probability = 0;
  for (const row of joint) {
    for (const cell of row) {
      for (const path of cell.values()) {
        if (healingStateAlive(path[side + 'State']) <= 0) probability += path.probability;
      }
    }
  }
  return probability;
}

// Damage is not truncated *inside* a phase — the rider accumulators, the three category
// accumulators and the healing state all carry the engine's uncapped figures, which is what makes
// per-rider attribution order-independent (`CLAUDE.md`, *Architecture*). What a phase publishes is
// capped: a phase-total histogram, and the cumulative total built from it, must not run past the
// HP the target had entering the phase, because no reader can act on damage the unit cannot take.
// So the clip lands here, on the way out, and nowhere earlier.
function shownDamage(damage, cap) {
  return Math.min(Math.max(0, damage || 0), Math.max(0, cap || 0));
}

// A MoM 1.31 call is made whatever the target's damage: `BU_AttackTarget` tests no target's
// damage before any call it makes — the melee call at 131:0x99939 has no gate at all, and the
// counterattack is gated on the counterattacker's own living figures (131:0x99803) — and
// `BU_ProcessAttack` returns early only on its own figures (131:0x99A89). The call reads the
// target's record, which the click's damage, pending in `BU_AttackTarget`'s arrays, has not
// reached, so its damage and riders are booked uncapped (`BU_ApplyDamage` saturates each kind at
// 200, 131:0x873F8; `mom131CellApplied`, `engine.js`) and a rider such as Life Steal's heal of the
// attacker (131:0x9A196) lands. What the phase publishes stays capped (`shownDamage`). The same
// holds of Wall of Fire's burn, which is applied to the record at once (`buildWallOfFirePhase`,
// `combat_phases.js`).
//
// The target figures a call reads are therefore the target's record's, the click's pending damage
// not taken off: `BU_ProcessAttack`'s gaze kill loops (131:0x99D97, 0x99E35) and its Immolation
// call count `Cur_Figures`, and so does `BU_CauseFear`'s loop over its target
// (131:0x9BBE5..0x9BC33), which is the defender in all three of 1.31's calls: the two self-fear
// calls (131:0x996CA, 0x998D6) and the counterattack's (131:0x997FB).
function callTargetFigures(targetState) {
  if (!isMoM131CellState(targetState)) {
    throw new Error('callTargetFigures: the call reads no MoM 1.31 target record.');
  }
  return targetState.record.Cur_Figures;
}

// Fold every bin past `remHP` into `remHP` itself. Used where a total is published without
// having passed through the joint traversal that would already have clipped it.
function clipDistAtRemainingHp(dist, remHP) {
  if (!dist || dist.length - 1 <= remHP) return dist;
  const clipped = dist.slice(0, remHP + 1);
  for (let d = remHP + 1; d < dist.length; d++) clipped[remHP] += dist[d];
  return clipped;
}

function addDistProbability(dist, value, probability) {
  const index = Math.max(0, Math.trunc(Number(value) || 0));
  while (dist.length <= index) dist.push(0);
  dist[index] += probability;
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
      if (1 - total > 1e-12) dist[0] += 1 - total;
      dists[key] = dist;
    }
    return { present, dists };
  };
  return {
    targetRiders: build(tally.targetPresent, tally.target),
    sourceRiders: build(tally.sourcePresent, tally.source),
  };
}

// One breakdown row's rider records, in engine order. `side` names the panel column the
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

// Apply a damage phase to a 2D joint state.
//   joint: [aRemHP+1][bRemHP+1] cells of healing paths
//   phase: { source, target, compute, sourceFigures?, appliesToRecord? }
//   targetTotalRemHP: target's bRemHP / aRemHP (initial-cap on target's cum damage this combat)
// Returns { joint: newJoint, marginal, targetRiders, sourceRiders }
function applyDamagePhase(joint, phase, targetTotalRemHP) {
  const newJoint = emptyJointLike(joint);
  const marginal = [0];
  const riderTally = newRiderTally();
  for (let cumA = 0; cumA < joint.length; cumA++) {
    for (let cumB = 0; cumB < joint[0].length; cumB++) {
      for (const path of joint[cumA][cumB].values()) {
        const sourceState = path[phase.source + 'State'];
        const targetState = path[phase.target + 'State'];
        const sourceAlive = (phase.sourceFigures || healingStateAlive)(sourceState);
        const targetAlive = healingStateAlive(targetState);
        const targetCum = phase.target === 'a' ? cumA : cumB;
        // The displayed cumulative-damage axis remains capped at the target's
        // initial remaining HP, but an intervening Life Steal can restore real
        // HP or add Extra Hits. Later calls must use that revised capacity, not the
        // already-clipped display coordinate.
        const cap = healingStateRemainingHp(targetState);
        const out = phase.compute(sourceAlive, targetAlive, cap, { sourceState, targetState });
        tallyRiderPresence(riderTally, out);
        for (const outcome of outcomePaths(out, sourceState)) {
          const probability = path.probability * outcome.probability;
          if (probability < 1e-15) continue;
          tallyRiderOutcome(riderTally, outcome, probability);
          const shown = shownDamage(outcome.damage, cap);
          let nextPath = applyOutcomeToHealingPath(path, phase.source, outcome);
          nextPath = { ...nextPath, probability,
            [phase.target + 'DamageTaken']:
              nextPath[phase.target + 'DamageTaken'] + shown,
            [phase.target + 'State']: (phase.appliesToRecord ? applyOutcomeDamageToRecord
              : applyOutcomeDamageToState)(nextPath[phase.target + 'State'], outcome) };
          const newTargetCum = Math.min(targetCum + shown, targetTotalRemHP);
          const newCumA = phase.target === 'a' ? newTargetCum : cumA;
          const newCumB = phase.target === 'b' ? newTargetCum : cumB;
          addHealingPath(newJoint[newCumA][newCumB], nextPath);
          addDistProbability(marginal, shown, probability);
        }
      }
    }
  }
  return { joint: newJoint, marginal, ...finishRiderTally(riderTally) };
}

// Apply a simultaneous pair of damage phases (counter B→A, melee A→B), neither of which sees the
// other's damage. MoM 1.31 makes the counter (subA, B on A) before the melee (subB, A on B):
// `BU_AttackTarget` 131:0x99823, then 0x99939. Neither call sees the other's damage, which stays
// pending in the parent's arrays, but the counter's Life Steal heals B's record (131:0x9A196)
// before the melee reads it, so the melee's target is B as the counter left it. A's melee figures
// are counted after the counter from A's record and the gaze counter's damage alone
// (`Feared_Figures`, 131:0x998F3), neither of which the counter changes. Each call is made
// whatever its target's damage (`callTargetFigures`).
function applySimultaneousPair(joint, subA, subB, aTotalRemHP, bTotalRemHP) {
  const newJoint = emptyJointLike(joint);
  const marginalA = [0];
  const marginalB = [0];
  const riderTallyA = newRiderTally();
  const riderTallyB = newRiderTally();
  for (let cumA = 0; cumA < joint.length; cumA++) {
    for (let cumB = 0; cumB < joint[0].length; cumB++) {
      for (const path of joint[cumA][cumB].values()) {
        const aAlive = healingStateAlive(path.aState);
        const bAlive = healingStateAlive(path.bState);
        const capA = healingStateRemainingHp(path.aState);
        const outA = subA.compute(bAlive, aAlive, capA,
          { sourceState: path.bState, targetState: path.aState });
        tallyRiderPresence(riderTallyA, outA);
        for (const outcomeA of outcomePaths(outA, path.bState)) {
          if (outcomeA.probability < 1e-15) continue;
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
            if (probability < 1e-15) continue;
            tallyRiderOutcome(riderTallyB, outcomeB, probability);
            const shownA = shownDamage(outcomeA.damage, capA);
            const shownB = shownDamage(outcomeB.damage, capBAfterCounter);
            let nextPath = applyOutcomeToHealingPath(path, 'b', outcomeA);
            nextPath = applyOutcomeToHealingPath(nextPath, 'a', outcomeB);
            nextPath = {
              ...nextPath,
              probability,
              aDamageTaken: nextPath.aDamageTaken + shownA,
              bDamageTaken: nextPath.bDamageTaken + shownB,
              aState: applyOutcomeDamageToState(nextPath.aState, outcomeA),
              bState: applyOutcomeDamageToState(nextPath.bState, outcomeB),
            };
            addHealingPath(newJoint[Math.min(cumA + shownA, aTotalRemHP)]
              [Math.min(cumB + shownB, bTotalRemHP)], nextPath);
            addDistProbability(marginalA, shownA, probability);
            addDistProbability(marginalB, shownB, probability);
          }
        }
      }
    }
  }
  return { joint: newJoint, marginalA, marginalB,
    ridersA: finishRiderTally(riderTallyA), ridersB: finishRiderTally(riderTallyB) };
}

// Apply a First-Strike-no-Haste block: FS strike → counter, sequentially.
// Returns the post-counter joint plus a "post-FS" snapshot used for A-fear marginalisation.
//   joint:      input joint (post-WoF)
//   computes:   { fsStrike, counter } phase compute closures
//   ctx:        { aRemHP, bRemHP }
// Returns { joint, postFsJoint, fsMarginal, counterMarginal, fsRiders, counterRiders }.
function applyFsBlockNoHaste(joint, computes, ctx) {
  const fsPhase = { source: 'a', target: 'b',
    compute: computes.fsStrike, sourceFigures: firstStrikeFigures };
  const counterPhase = { source: 'b', target: 'a', compute: computes.counter };
  const fs = applyDamagePhase(joint, fsPhase, ctx.bRemHP);
  const counter = applyDamagePhase(fs.joint, counterPhase, ctx.aRemHP);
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

// Apply a First-Strike-with-Haste block: FS strike → (counter + 2nd strike simultaneous).
//   computes:   { fsStrike, secondStrike, aStrikeNoFear, counter }
//   ctx:        { aRemHP, bRemHP, coupleKa, aFearForCell }
// coupleKa: sample k_a once and use the SAME k_a for both FS strike and 2nd strike: MoM 1.31's
// Haste repeat reuses the First Strike's `Feared_Figures` (131:0x9996C..0x9999D).
// `aFearForCell(aAlive, bAlive)` is the distribution of k_a; the block is coupled only where
// fear reaches A.
// Returns { joint, postFsJoint, fsMarginal, secondMarginal, counterMarginal, and each strike's
// riders }.
function applyFsBlockHasteCoupled(joint, computes, ctx) {
  const newJoint = emptyJointLike(joint);
  const postFsJoint = emptyJointLike(joint);
  const fsMarginal = [0];
  const secondMarginal = [0];
  const counterMarginal = [0];
  const fsTally = newRiderTally();
  const secondTally = newRiderTally();
  const counterTally = newRiderTally();
  for (let cumA = 0; cumA < joint.length; cumA++) {
    for (let cumB = 0; cumB < joint[0].length; cumB++) {
      for (const path of joint[cumA][cumB].values()) {
        const aAlive = firstStrikeFigures(path.aState);
        const bAlive = healingStateAlive(path.bState);
        const capB = healingStateRemainingHp(path.bState);
        const fearKDist = ctx.aFearForCell(aAlive, callTargetFigures(path.bState));
        for (let k = 0; k <= aAlive; k++) {
          const pK = fearKDist[k];
          if (pK < 1e-15) continue;
          const fsOut = computes.aStrikeNoFear(k, bAlive, capB,
            { sourceState: path.aState, targetState: path.bState });
          tallyRiderPresence(fsTally, fsOut);
          for (const fsOutcome of outcomePaths(fsOut, path.aState)) {
            const pFs = path.probability * pK * fsOutcome.probability;
            if (pFs < 1e-15) continue;
            tallyRiderOutcome(fsTally, fsOutcome, pFs);
            let postFsPath = applyOutcomeToHealingPath(path, 'a', fsOutcome);
            postFsPath = { ...postFsPath, probability: pFs,
              bDamageTaken: postFsPath.bDamageTaken + shownDamage(fsOutcome.damage, capB),
              bState: applyOutcomeDamageToState(postFsPath.bState, fsOutcome) };
            const newCumB = Math.min(cumB + shownDamage(fsOutcome.damage, capB), ctx.bRemHP);
            addHealingPath(postFsJoint[cumA][newCumB], postFsPath);
            addDistProbability(fsMarginal, shownDamage(fsOutcome.damage, capB), pFs);

            const bAliveAfterFs = healingStateAlive(postFsPath.bState);
            const capBAfterFs = healingStateRemainingHp(postFsPath.bState);
            // The strike's own heal lands before the counter, so A's capacity here is the
            // revised one, not the one it entered the block with.
            const capAAfterFs = healingStateRemainingHp(postFsPath.aState);
            const aAliveAfterFs = healingStateAlive(postFsPath.aState);
            const counterOut = bAliveAfterFs > 0
              ? computes.counter(bAliveAfterFs, aAliveAfterFs, capAAfterFs,
                { sourceState: postFsPath.bState, targetState: postFsPath.aState })
              : { dist: [1], lifeStealEV: 0 };
            const secondOut = k > 0
              ? computes.aStrikeNoFear(k, bAliveAfterFs, capBAfterFs,
                { sourceState: postFsPath.aState, targetState: postFsPath.bState })
              : { dist: [1], lifeStealEV: 0 };
            tallyRiderPresence(counterTally, counterOut);
            tallyRiderPresence(secondTally, secondOut);
            for (const counterOutcome of outcomePaths(counterOut, postFsPath.bState)) {
              if (counterOutcome.probability < 1e-15) continue;
              tallyRiderOutcome(counterTally, counterOutcome,
                pFs * counterOutcome.probability);
              for (const secondOutcome of outcomePaths(secondOut, postFsPath.aState)) {
                const probability = pFs * counterOutcome.probability
                  * secondOutcome.probability;
                if (probability < 1e-15) continue;
                tallyRiderOutcome(secondTally, secondOutcome, probability);
                let finalPath = applyOutcomeToHealingPath(postFsPath, 'b', counterOutcome);
                finalPath = applyOutcomeToHealingPath(finalPath, 'a', secondOutcome);
                finalPath = {
                  ...finalPath,
                  probability,
                  aDamageTaken: finalPath.aDamageTaken
                    + shownDamage(counterOutcome.damage, capAAfterFs),
                  bDamageTaken: finalPath.bDamageTaken
                    + shownDamage(secondOutcome.damage, capBAfterFs),
                  aState: applyOutcomeDamageToState(finalPath.aState, counterOutcome),
                  bState: applyOutcomeDamageToState(finalPath.bState, secondOutcome),
                };
                const newCumA = Math.min(
                  cumA + shownDamage(counterOutcome.damage, capAAfterFs), ctx.aRemHP);
                const finalCumB = Math.min(
                  newCumB + shownDamage(secondOutcome.damage, capBAfterFs), ctx.bRemHP);
                addHealingPath(newJoint[newCumA][finalCumB], finalPath);
                addDistProbability(counterMarginal,
                  shownDamage(counterOutcome.damage, capAAfterFs), probability);
                addDistProbability(secondMarginal, shownDamage(secondOutcome.damage, capBAfterFs), probability);
              }
            }
          }
        }
      }
    }
  }
  return { joint: newJoint, postFsJoint, fsMarginal, secondMarginal, counterMarginal,
    fsRiders: finishRiderTally(fsTally),
    secondRiders: finishRiderTally(secondTally),
    counterRiders: finishRiderTally(counterTally) };
}

function applyFsBlockHaste(joint, computes, ctx) {
  if (ctx.coupleKa) return applyFsBlockHasteCoupled(joint, computes, ctx);
  const fsPhase = { source: 'a', target: 'b',
    compute: computes.fsStrike, sourceFigures: firstStrikeFigures };
  const counterPhase = { source: 'b', target: 'a', compute: computes.counter };
  const secondPhase = { source: 'a', target: 'b',
    compute: computes.secondStrike, sourceFigures: firstStrikeFigures };
  const fs = applyDamagePhase(joint, fsPhase, ctx.bRemHP);
  const pair = applySimultaneousPair(fs.joint, counterPhase, secondPhase,
    ctx.aRemHP, ctx.bRemHP);
  return {
    joint: pair.joint,
    postFsJoint: fs.joint,
    fsMarginal: fs.marginal,
    secondMarginal: pair.marginalB,
    counterMarginal: pair.marginalA,
    fsRiders: { targetRiders: fs.targetRiders, sourceRiders: fs.sourceRiders },
    secondRiders: pair.ridersB,
    counterRiders: pair.ridersA,
  };
}
