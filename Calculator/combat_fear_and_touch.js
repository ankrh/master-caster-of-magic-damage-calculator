// --- Combat Resolution: Cause Fear and touch-attack distributions ---
// Fear distributions, and the convolution machinery that turns repeated touch attacks into
// outcome distributions.

// ENGINE-CLAIM[touchFearDirection]
// PROVENANCE[touchFearDirection]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:21:3565f83213f8f4ea716892e9 | Reference docs/DOS reconstructed/combat.c@span:37:19bf70dd7cd83d8741f7c2d4 | Reference docs/DOS reconstructed/combat.c@span:13:18a65c391c6e8c8701554dd6 | Reference docs/DOS reconstructed/combat.c@span:34:fcc50c00fd36d0aa28eb44ec
// --- Cause Fear ---
// `BU_CauseFear` rolls once per figure of its target's record (`Cur_Figures`, 131:0x9BBE5..
// 0x9BC33), the click's pending damage not taken off, and its caller subtracts the failures from
// a figure count of its own: the counterattack's living figures (131:0x997FB), or, by 1.31's
// argument order, the attacker's (131:0x996CA, 0x998D6; `Reference docs/MoM binary
// analysis.md`, *Cause Fear direction and resistance modifier*).

// ENGINE-CLAIM[touchFearFigureFloor]
// PROVENANCE[touchFearFigureFloor]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:11:57c2a2e83e8fa2b6f4457b8b | Reference docs/DOS reconstructed/combat.c@span:13:18a65c391c6e8c8701554dd6
// dist[k] = P(k of `figs` attack) after `rolledFigs` fear rolls, each failed with probability
// `pFear`. Failures beyond `figs` leave none: the counterattack's `Figs > 0` (131:0x99803), and
// `BU_ProcessAttack`'s return on its own figures (131:0x99A89).
function calcUnfearedDist(figs, rolledFigs, pFear) {
  if (figs <= 0) return [1];
  const d = new Array(figs + 1).fill(0);
  if (pFear <= 0 || rolledFigs <= 0) {
    d[figs] = 1;
    return d;
  }
  const failsPMF = binomialPMF(rolledFigs, pFear);
  for (let f = 0; f <= rolledFigs; f++) {
    if (failsPMF[f] <= 0) continue;
    d[Math.max(figs - f, 0)] += failsPMF[f];
  }
  return d;
}

// The figures fear removes from the attacking count, marginalised over the cells: `counts` lists
// each cell's { figs, rolledFigs, probability }; dist[j] = P(j figures removed).
function marginalFearRemovedDist(counts, pFear) {
  const maxFigs = counts.reduce((max, count) => Math.max(max, count.figs), 0);
  const result = new Array(maxFigs + 1).fill(0);
  for (const { figs, rolledFigs, probability } of counts) {
    if (probability <= 0) continue;
    const unfeared = calcUnfearedDist(figs, rolledFigs, pFear);
    for (let k = 0; k < unfeared.length; k++) {
      result[Math.max(figs, 0) - k] += probability * unfeared[k];
    }
  }
  return result;
}

// Convolve the supplied rider distributions into `dist`, retaining their uncapped damage.
// Poison, Stoning Touch, Dispel Evil, Death Touch, Life Steal and Destruction use `atkFigs`;
// Immolation and Stoning Gaze arrive as distributions already counted over the target's record figures.
// The caller supplies the ordinary attack distribution and each rider's parameters:
//   poisonStr > 0 && poisonFail > 0  → Poison Touch
//   stoningFail > 0                   → Stoning Touch (kills figures, damage = targetHP)
//   deathTouchFail > 0                → Death Touch   (kills figures, damage = targetHP)
//   dispelEvilFail > 0                → Dispel Evil   (kills figures, damage = targetHP)
//   destructionFail > 0              → Destruction  (damage = targetHP)
//   lifeStealMod != null              → Life Steal    (uses lifeStealRes)
//   immDist truthy                    → Immolation    (caller pre-computes the area dist)

// The riders that write HP into one of `BU_ProcessAttack`'s three damage buckets. Each key is one
// histogram in that phase's row (`CLAUDE.md`, *Input/output contract*), plotted in HP on one
// shared axis. `melee` is the ordinary attack roll, and in a gaze phase the gaze's own damage,
// which occupies the same slot.
//
// This list supplies display order. `convolveTouchAttacks` sums the rider buckets independently
// of that order; the port's attack call supplies their eligibility and roll parameters.
const TOUCH_RIDER_KEYS = Object.freeze([
  'immolation', 'stoningGaze', 'dispelEvil', 'stoningTouch', 'deathTouch',
  'lifeSteal', 'destruction', 'poison', 'melee',
]);

// ENGINE-CLAIM[touchSourceHealing]
// PROVENANCE[touchSourceHealing]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
// Source-side rider quantities. Life Steal's healing is not a second view of its drain — the
// engine heals the attacker's record with it (`Battle_Unit_Heal`) — so it is its own histogram on
// a source-HP axis.
const SOURCE_RIDER_KEYS = Object.freeze(['lifeStealHeal']);

function addRiderValue(riders, key, amount) {
  const next = { ...riders };
  next[key] = (next[key] || 0) + amount;
  return next;
}

// A resolution owns its attack caches and output requirements. Healing sources are
// identified separately from their mutable combat records; equal records from two
// preparations need not have the same native healing continuation.
function createCombatKernels(meansOnly) {
  return { meansOnly, attacks: new Map(), sources: new WeakMap(), nextSource: 0 };
}

function cachedCombatAttack(spec, name, args, compute) {
  const kernels = spec.kernels;
  if (!kernels) return compute();
  const key = JSON.stringify([name, ...args], (field, value) => {
    if (field === 'kernels') return undefined;
    if (isMoM131CellState(value)) {
      if (value.heals && !kernels.sources.has(value.heals)) {
        kernels.sources.set(value.heals, ++kernels.nextSource);
      }
      return ['state', value.heals ? kernels.sources.get(value.heals) : 0, mom131CellStateKey(value)];
    }
    if (Array.isArray(value) && distributionOffset(value) !== 0) {
      return { probabilities: value.slice(), offset: distributionOffset(value) };
    }
    return value === undefined ? ['undefined'] : value;
  });
  if (!kernels.attacks.has(key)) kernels.attacks.set(key, compute());
  return kernels.attacks.get(key);
}

// Both output modes consume the same independent rolls. Only the full result needs
// their separate rider histories; means retain the native categories and healed record.
function assembleTouchOutcomes(components, heals, sourceState, present, meansOnly) {
  const zeroRiders = {};
  if (!meansOnly) for (const key of TOUCH_RIDER_KEYS) if (present[key]) zeroRiders[key] = 0;
  if (meansOnly) {
    const buckets = new Map();
    for (const {dist, category} of components) {
      buckets.set(category, convolveDists(buckets.get(category) || [1], dist));
    }
    components = [...buckets].map(([category, dist]) => ({category, dist}));
  }
  let outcomes = [{probability: 1, damage: 0,
    normalDamage: 0, undeadDamage: 0, irrecoverableDamage: 0,
    rawDrain: 0, healedDamage: 0, riders: zeroRiders,
    sourceRiders: !meansOnly && present.lifeSteal ? {lifeStealHeal: 0} : {}}];
  for (const {dist, category, rider} of components) {
    const next = [];
    const merged = !meansOnly && outcomes.some(outcome => outcome.riders[rider] !== 0)
      ? new Map() : null;
    for (const prior of outcomes) for (let i = 0; i < dist.length; i++) {
      const probability = prior.probability * dist[i];
      if (!(probability > 0)) continue;
      const damage = i + distributionOffset(dist);
      const outcome = {...prior, probability, damage: prior.damage + damage,
        [category]: prior[category] + damage,
        riders: meansOnly ? zeroRiders : addRiderValue(prior.riders, rider, damage)};
      if (merged) addTouchOutcome(merged, outcome);
      else next.push(outcome);
    }
    outcomes = merged ? [...merged.values()] : next;
  }
  const groups = new Map();
  if (!heals) addConditionalAttackGroup(groups, sourceState,
    [{ probability: 1, shift: {}, distribution: outcomes }]);
  else for (const heal of heals) {
    addConditionalAttackGroup(groups, heal.state, [{ probability: heal.probability,
      distribution: outcomes, shift: {
        damage: heal.rawDrain, undeadDamage: heal.rawDrain,
        rawDrain: meansOnly ? 0 : heal.rawDrain,
        healedDamage: meansOnly ? 0 : heal.healedDamage,
        riders: meansOnly ? {} : {lifeSteal: heal.rawDrain},
        sourceRiders: meansOnly ? {} : {lifeStealHeal: heal.healedDamage},
      } }]);
  }
  return conditionalAttackOutcomes([...groups.values()]);
}

// Merge only outcomes that every later native read and displayed rider treats alike.
// Keep raw per-category sums here: their signed-word stores happen at the call boundary.
function addTouchOutcome(outcomes, outcome, meansOnly = false) {
  if (!(outcome.probability > 0)) return;
  const key = [outcome.state ? mom131CellStateKey(outcome.state) : '', outcome.damage,
    outcome.normalDamage, outcome.undeadDamage, outcome.irrecoverableDamage,
    ...(meansOnly ? [] : [outcome.rawDrain, outcome.healedDamage,
      ...TOUCH_RIDER_KEYS.map(name => outcome.riders[name] || 0),
      ...SOURCE_RIDER_KEYS.map(name => outcome.sourceRiders[name] || 0)])].join('|');
  const previous = outcomes.get(key);
  if (previous) previous.probability += outcome.probability;
  else outcomes.set(key, outcome);
}

// Which riders this call places, independent of whether they can land. A rider this phase's
// attack call does not carry emits no key at all; a placed rider whose resistance roll cannot
// succeed still emits, with all its mass at 0 (`CLAUDE.md`, *Input/output contract*).
// `p.placed` is the placement the call lists (`dosTouchParams`, `combat_phases.js`); the value
// test beside it keeps a spec that supplies no map from dropping a rider that is demonstrably
// firing.
function touchRidersPresent(p) {
  const placed = p.placed || null;
  const isPlaced = (key, firing) => (placed ? placed[key] === true : false) || !!firing;
  return {
    melee: true,
    immolation: !!p.immDist,
    // Supplying the Stoning Gaze distribution states its placement. `[1]` places it with
    // all mass at zero when no kill roll can fail.
    stoningGaze: isPlaced('stoningGaze', !!p.stoningGazeDist),
    dispelEvil: isPlaced('dispelEvil', p.dispelEvilFail > 0),
    stoningTouch: isPlaced('stoningTouch', p.stoningFail > 0),
    deathTouch: isPlaced('deathTouch', p.deathTouchFail > 0),
    lifeSteal: isPlaced('lifeSteal', p.lifeStealMod != null),
    destruction: isPlaced('destruction', p.destructionFail > 0),
    poison: isPlaced('poison', p.poisonStr > 0 && p.poisonFail > 0),
  };
}

// Exact native categories and the source record each heal leaves for a repeated call.
// Full output also retains the uncapped rider and healing histories.
function convolveTouchAttacks(dist, atkFigs, p) {
  return cachedCombatAttack(p, 'touch', [dist, atkFigs, p],
    () => buildTouchAttack(dist, atkFigs, p));
}

function buildTouchAttack(dist, atkFigs, p) {
  if (!isMoM131CellState(p.sourceState)) {
    throw new Error('convolveTouchAttacks: the attacking side carries no MoM 1.31 battle record '
      + '(`mom131CellState`, `engine.js`).');
  }
  const present = touchRidersPresent(p);
  const categoryFor = kind => {
    if (kind === DMG_REGULAR) return 'normalDamage';
    if (kind === DMG_UNDEATH) return 'undeadDamage';
    throw new Error(`convolveTouchAttacks: the native call supplied damage kind ${kind}.`);
  };
  const conventionalCategory = categoryFor(p.conventionalKind);
  const poisonCategory = categoryFor(p.poisonKind);
  const components = [{dist, category: conventionalCategory, rider: 'melee'}];
  const addDamage = (dist, category, rider) => {
    if (dist) components.push({dist, category, rider});
  };
  let heals = null;
  const finish = () => collapseTouchOutcomes(assembleTouchOutcomes(components, heals,
    p.sourceState, present, !!p.kernels?.meansOnly), !!heals, present);
  // ENGINE-CLAIM[touchStoningGazeBucket]
  // PROVENANCE[touchStoningGazeBucket]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:22:ee199a1903786b19af4ced14
  // A call reaching the Stoning Gaze loop rolls over the defender's record figures and adds
  // its hits to `local_damage[2]`, before the per-attacker-figure loop. `p.stoningGazeDist`
  // already carries those rolls; `atkFigs` does not count them.
  addDamage(p.stoningGazeDist, 'irrecoverableDamage', 'stoningGaze');
  addDamage(p.deathGazeDist, 'normalDamage', 'melee');
  if (atkFigs <= 0) {
    return finish();
  }
  if (p.poisonStr > 0 && p.poisonFail > 0) {
    addDamage(calcResistDmgDist(atkFigs * p.poisonStr, p.poisonFail),
      poisonCategory, 'poison');
  }
  if (p.stoningFail > 0) {
    addDamage(calcFigureKillDmgDist(atkFigs, p.stoningFail, p.targetHP),
      'irrecoverableDamage', 'stoningTouch');
  }
  if (p.dispelEvilFail > 0) {
    addDamage(calcFigureKillDmgDist(atkFigs, p.dispelEvilFail, p.targetHP),
      'irrecoverableDamage', 'dispelEvil');
  }
  if (p.deathTouchFail > 0) {
    addDamage(calcFigureKillDmgDist(atkFigs, p.deathTouchFail, p.targetHP),
      'normalDamage', 'deathTouch');
  }
  if (p.lifeStealMod != null) {
    heals = calcDosLifeStealHealOutcomes(atkFigs, p.lifeStealRes, p.lifeStealMod, p.sourceState);
  }
  // ENGINE-CLAIM[touchDestructionBucket]
  // PROVENANCE[touchDestructionBucket]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:18:d984b6fe4bcab360dc644748
  // Each attacking figure's failed Chaos save adds the target record's hits to
  // local_damage[2] (131:0x9A19E..0x9A1E3). Admission and resistance come from the port.
  if (p.destructionFail > 0) {
    addDamage(calcFigureKillDmgDist(atkFigs, p.destructionFail, p.targetHP),
      'irrecoverableDamage', 'destruction');
  }
  addDamage(p.immDist, 'normalDamage', 'immolation');
  return finish();
}

// The keys a phase row draws, in display order, from the presence map `convolveTouchAttacks`
// built. Presence is emitted separately from value, so an omitted rider reads as "this matchup
// does not have it" rather than as "it rolled zero".
function ridersPresentList(present) {
  if (!present) return [];
  return TOUCH_RIDER_KEYS.filter(key => present[key]);
}

function sourceRidersPresentList(present) {
  if (!present) return [];
  return present.lifeSteal ? ['lifeStealHeal'] : [];
}

// The rider marginals of a standalone `convolveTouchAttacks` result — the ranged volley, which
// resolves without a joint. Same read as the joint traversal makes, over the same accumulators.
function outcomeRiderDists(outcomes, present, field) {
  const dists = {};
  for (const key of present) {
    dists[key] = conditionalOutcomeMetricDist(outcomes, key, field);
  }
  return { present, dists };
}

function touchOutcomeRiders(result) {
  return {
    targetRiders: outcomeRiderDists(result.outcomes, result.ridersPresent || [], 'riders'),
    sourceRiders: outcomeRiderDists(result.outcomes, result.sourceRidersPresent || [],
      'sourceRiders'),
  };
}

function unionRidersPresent(first, second) {
  const seen = new Set([...(first || []), ...(second || [])]);
  return TOUCH_RIDER_KEYS.filter(key => seen.has(key));
}

function unionSourceRidersPresent(first, second) {
  const seen = new Set([...(first || []), ...(second || [])]);
  return SOURCE_RIDER_KEYS.filter(key => seen.has(key));
}

// Merge two outcomes' rider accumulators. Both sides carry the same key set when they came from
// the same spec; the union is what a sequence of differently-gated calls needs.
function mergeRiderMaps(first, second) {
  if (!first) return second || {};
  if (!second) return first;
  const merged = { ...first };
  for (const key of Object.keys(second)) merged[key] = (merged[key] || 0) + second[key];
  return merged;
}

// The damage axis is sized from the outcomes themselves: overkill is displayed, not clipped.
function collapseTouchOutcomes(outcomes, hasLifeSteal, present) {
  const dist = outcomeMetricDist(outcomes, 'damage');
  const lifeStealDist = hasLifeSteal ? outcomeMetricDist(outcomes, 'rawDrain') : null;
  return {
    dist, outcomes,
    ridersPresent: ridersPresentList(present),
    sourceRidersPresent: sourceRidersPresentList(present),
    rawDrainEV: expectedDamage(lifeStealDist),
    healedDamageDist: outcomeMetricDist(outcomes, 'healedDamage'),
  };
}

// Resolve a repeat from each prior outcome's source record, accumulating both calls' riders.
function repeatTouchAttack(first, baseDist, atkFigs, spec) {
  const outcomes = new Map();
  let ridersPresent = first.ridersPresent || [];
  let sourceRidersPresent = first.sourceRidersPresent || [];
  for (const prior of first.outcomes) {
    const next = convolveTouchAttacks(baseDist, atkFigs, {...spec, sourceState: prior.state});
    ridersPresent = unionRidersPresent(ridersPresent, next.ridersPresent);
    sourceRidersPresent = unionSourceRidersPresent(sourceRidersPresent,
      next.sourceRidersPresent);
    for (const after of next.outcomes) {
      const probability = prior.probability * after.probability;
      if (probability <= 0) continue;
      addTouchOutcome(outcomes, combineRepeatedTouchOutcome(prior, after, probability),
        !!spec.kernels?.meansOnly);
    }
  }
  const collapsed = collapseTouchOutcomes(groupAttackOutcomes([...outcomes.values()]), spec.lifeStealMod != null, null);
  return { ...collapsed, ridersPresent, sourceRidersPresent };
}

function combineRepeatedTouchOutcome(prior, after, probability) {
  return {
    probability,
    state: after.state,
    damage: prior.damage + after.damage,
    irrecoverableDamage: prior.irrecoverableDamage + after.irrecoverableDamage,
    undeadDamage: prior.undeadDamage + after.undeadDamage,
    normalDamage: prior.normalDamage + after.normalDamage,
    rawDrain: prior.rawDrain + after.rawDrain,
    healedDamage: prior.healedDamage + after.healedDamage,
    riders: mergeRiderMaps(prior.riders, after.riders),
    sourceRiders: mergeRiderMaps(prior.sourceRiders, after.sourceRiders),
  };
}

// ENGINE-CLAIM[touchRepeatFigures]
// PROVENANCE[touchRepeatFigures]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891 | Reference docs/DOS reconstructed/combat.c@span:16:639009db4ac0e6e81124ebaf | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
// Compute melee + touch-attack damage distribution, weighted over possible
// unfeared figure counts (Cause Fear).
// fearDist: array where fearDist[k] = P(k figures attack), or null if no fear active.
// blurChance: Blur pre-defense hit negation (0 = no blur; not applied to doom attacks).
// touchSpec: the call's `convolveTouchAttacks` spec, its `targetHP` the figure's hit points.
// doubleStrike: the Haste repeat, false for none. With Life Steal it is stateful: the second
// strike heals the striker's record as the first strike's heals left it. Its figures are the
// call's own:
//   'rereadsFigures': the attacker's repeat reads `Cur_Figures` again and takes off the first
//     strike's `Feared_Figures` (131:0x9996C..0x9999D), which counted the fear failures and the
//     pending damage's figures before the heals. It strikes with the first strike's figures
//     plus those the heals restored to the record.
//   'sameFigures': the counterattacker's repeat passes the first strike's `Figs` again
//     (131:0x99876), so a heal that restores a figure does not add it.
function calcMeleeTouchOutcome(fearDist, maxFigs, isDoom, atk, toHit, def, toBlock,
                               touchSpec, defInvulnBonus, blurChance, doubleStrike) {
  return cachedCombatAttack(touchSpec, 'melee', [fearDist, maxFigs, isDoom, atk, toHit,
    def, toBlock, touchSpec, defInvulnBonus, blurChance, doubleStrike],
    () => buildMeleeTouchOutcome(fearDist, maxFigs, isDoom, atk, toHit, def, toBlock,
      touchSpec, defInvulnBonus, blurChance, doubleStrike));
}

function buildMeleeTouchOutcome(fearDist, maxFigs, isDoom, atk, toHit, def, toBlock,
                               touchSpec, defInvulnBonus, blurChance, doubleStrike) {
  if (doubleStrike !== false && doubleStrike !== 'rereadsFigures'
      && doubleStrike !== 'sameFigures') {
    throw new Error(`calcMeleeTouchOutcome: ${JSON.stringify(doubleStrike)} is not a Haste `
      + 'repeat (false, "rereadsFigures" or "sameFigures").');
  }
  if (maxFigs <= 0) {
    return { damageDist: [1] };
  }
  const result = [0];
  let ridersPresent = [];
  let sourceRidersPresent = [];
  const outcomes = new Map();
  const firstOutcomes = [];
  const statefulDoubleStrike = doubleStrike !== false && touchSpec.lifeStealMod !== null;
  const lo = fearDist ? 0 : maxFigs;
  const resolveStrike = (k, spec) => convolveTouchAttacks(strikeDist(k), k, spec);
  const strikeDist = k => {
    if (k <= 0 || atk <= 0) return [1];
    if (isDoom) return calcDoomDist(k, atk);
    return calcTotalDamageDist(k, atk, toHit, def, toBlock, touchSpec.targetHP, defInvulnBonus,
      blurChance);
  };
  for (let k = lo; k <= maxFigs; k++) {
    const pK = fearDist ? fearDist[k] : 1;
    if (pK <= 0) continue;
    let tOut = resolveStrike(k, touchSpec);
    let dist = tOut.dist;
    if (doubleStrike && !statefulDoubleStrike && k > 0 && (atk > 0 || touchSpec.iterates)) {
      const repeated = new Map();
      for (const prior of tOut.outcomes) {
        const next = resolveStrike(k, { ...touchSpec, sourceState: prior.state });
        for (const after of next.outcomes) {
          addTouchOutcome(repeated, combineRepeatedTouchOutcome(prior, after,
            prior.probability * after.probability), !!touchSpec.kernels?.meansOnly);
        }
      }
      tOut = { ...collapseTouchOutcomes(groupAttackOutcomes([...repeated.values()]), false, null),
        ridersPresent: tOut.ridersPresent, sourceRidersPresent: tOut.sourceRidersPresent };
    }
    ridersPresent = unionRidersPresent(ridersPresent, tOut.ridersPresent);
    sourceRidersPresent = unionSourceRidersPresent(sourceRidersPresent,
      tOut.sourceRidersPresent);
    if (statefulDoubleStrike) {
      for (const outcome of tOut.outcomes) {
        firstOutcomes.push({ ...outcome, probability: pK * outcome.probability,
          figures: k });
      }
      continue;
    }
    dist = tOut.dist;
    for (const group of tOut.outcomes.groups) {
      addConditionalAttackGroup(outcomes, group.state, group.branches.map(branch => ({
        ...branch, probability: pK * branch.probability })), k);
    }
    for (let d = 0; d < dist.length; d++) addDistProbability(result, d + distributionOffset(dist), pK * dist[d]);
  }

  if (statefulDoubleStrike) {
    const repeatedOutcomes = new Map();
    for (const prior of firstOutcomes) {
      const k = doubleStrike === 'sameFigures' ? prior.figures
        : Math.max(0, prior.figures + prior.state.record.Cur_Figures
          - touchSpec.sourceState.record.Cur_Figures);
      const second = resolveStrike(k, { ...touchSpec, sourceState: prior.state });
      ridersPresent = unionRidersPresent(ridersPresent, second.ridersPresent);
      sourceRidersPresent = unionSourceRidersPresent(sourceRidersPresent,
        second.sourceRidersPresent);
      for (const after of second.outcomes) {
        const probability = prior.probability * after.probability;
        if (probability <= 0) continue;
        addTouchOutcome(repeatedOutcomes, combineRepeatedTouchOutcome(prior, after, probability),
          !!touchSpec.kernels?.meansOnly);
      }
    }
    const collapsed = collapseTouchOutcomes(groupAttackOutcomes([...repeatedOutcomes.values()]),
      touchSpec.lifeStealMod != null, null);
    return { ...collapsed, damageDist: collapsed.dist,
      ridersPresent, sourceRidersPresent };
  }
  return { damageDist: result, outcomes: conditionalAttackOutcomes([...outcomes.values()]),
    ridersPresent, sourceRidersPresent };
}

// Build { atkFearedDist, defFearedDist }, or null when no fear is active.
// `defFearCounts` supplies each cell's { figs, rolledFigs, probability } to
// `marginalFearRemovedDist`; the caller supplies each direction's fear query.
function buildFearPhaseDists(aFigs, bFigs, bPFear, aFearBug, bFearedByA, showNoop,
                              defFearCounts) {
  if (!aFearBug && !bFearedByA) return showNoop ? { atkFearedDist: [1], defFearedDist: [1] } : null;
  // B's feared dist (from A's fear)
  const defFearedDist = bFearedByA && bFigs > 0
    ? marginalFearRemovedDist(defFearCounts, bPFear)
    : [1];
  // A's feared dist (from the v1.31 self-fear bug)
  let atkFearedDist;
  if (aFearBug && aFigs > 0 && bFigs > 0) {
    // v1.31 bug: B's figures roll, each fail fears one of A's figures
    const failsPMF = binomialPMF(bFigs, bPFear);
    atkFearedDist = new Array(aFigs + 1).fill(0);
    for (let f = 0; f <= bFigs; f++) {
      if (failsPMF[f] <= 0) continue;
      atkFearedDist[Math.min(f, aFigs)] += failsPMF[f];
    }
  } else {
    atkFearedDist = [1];
  }
  return { atkFearedDist, defFearedDist };
}
