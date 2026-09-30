// --- Combat Resolution: Cause Fear and touch-attack distributions ---
// Fear distributions, and the convolution machinery that turns repeated touch attacks into
// outcome distributions.

// --- Cause Fear ---
// Marginal fear display distribution when survivor count is uncertain.
// survivorDist[k] = P(k figures alive when fear fires); returns dist[j] = P(j figures feared).
function marginalFearDistFromSurvivors(survivorDist, pFear) {
  const maxFigs = survivorDist.length - 1;
  const result = new Array(maxFigs + 1).fill(0);
  for (let k = 0; k <= maxFigs; k++) {
    const pK = survivorDist[k];
    if (pK < 1e-15) continue;
    if (k === 0 || pFear <= 0) { result[0] += pK; continue; }
    if (pFear >= 1) { result[k] += pK; continue; }
    const bd = binomialPMF(k, pFear);
    for (let j = 0; j < bd.length; j++) result[j] += pK * bd[j];
  }
  return result;
}

// Distribution of unfeared (active) figures under Cause Fear.
// Returns array where dist[k] = P(k figures are unfeared).
// Uses Binomial(numFigs, 1 - pFear).
function calcFearDist(numFigs, pFear) {
  if (numFigs <= 0) return [1];
  if (pFear <= 0) {
    const d = new Array(numFigs + 1).fill(0);
    d[numFigs] = 1;
    return d;
  }
  if (pFear >= 1) {
    const d = new Array(numFigs + 1).fill(0);
    d[0] = 1;
    return d;
  }
  return binomialPMF(numFigs, 1 - pFear);
}

// v1.31 bug: attacker self-fears based on defender's resistance rolls. Defender's figures each
// roll; each fail fears one attacker figure. Returns dist[k] = P(k attacker figures unfeared).
// The bug is the caller's argument order, not the helper's: `Reference docs/MoM binary
// analysis.md`, *Cause Fear direction and resistance modifier*.
function calcFearBugDist(atkFigs, defFigs, pFear) {
  if (atkFigs <= 0) return [1];
  if (pFear <= 0 || defFigs <= 0) {
    const d = new Array(atkFigs + 1).fill(0);
    d[atkFigs] = 1;
    return d;
  }
  // Defender fails ~ Binomial(defFigs, pFear)
  const failsPMF = binomialPMF(defFigs, pFear);
  const d = new Array(atkFigs + 1).fill(0);
  for (let f = 0; f <= defFigs; f++) {
    if (failsPMF[f] < 1e-15) continue;
    d[Math.max(atkFigs - f, 0)] += failsPMF[f];
  }
  return d;
}

// Convolve a unit's active touch attacks into `dist`. Nothing is truncated: `BU_ProcessAttack`
// accumulates three unbounded buckets (`CLAUDE.md`, *Architecture*).
// The target's remaining HP is not an argument: every place this call reads it — the living-figure
// count — is resolved by the caller that builds `dist`.
// Touch attacks (Poison, Stoning, Dispel Evil, Death Touch, Life Steal, Immolation) all scale
// with `atkFigs`. Each touch is active iff its trigger params are set:
//   poisonStr > 0 && poisonFail > 0  → Poison Touch
//   stoningFail > 0                   → Stoning Touch (kills figures, damage = targetHP)
//   deathTouchFail > 0                → Death Touch   (kills figures, damage = targetHP)
//   dispelEvilFail > 0                → Dispel Evil   (kills figures, damage = targetHP)
//   lifeStealMod != null              → Life Steal    (uses lifeStealRes)
//   immDist truthy                    → Immolation    (caller pre-computes the area dist)

// The riders that write HP into one of `BU_ProcessAttack`'s three damage buckets. Each key is one
// histogram in that phase's row (`CLAUDE.md`, *Input/output contract*), plotted in HP on one
// shared axis. `melee` is the ordinary attack roll, and in a gaze phase the gaze's own damage,
// which occupies the same slot.
//
// This is the list's *display* order, not an execution order, and it is not the order
// `convolveTouchAttacks` computes them in either: Immolation, which is dealt before the
// per-figure loop (`combat.c:4353`), and the gaze's stoning kill loop, which runs before that
// loop too; then the riders; then the ordinary roll's slot. Nothing reads the order as a
// computation order: the buckets are additive.
//
// `stoningGaze` is the gaze call's own stoning kill loop, the one part of a DOS gaze that writes
// `local_damage[2]` (`combat.c:4419`; F225.2).
const TOUCH_RIDER_KEYS = Object.freeze([
  'immolation', 'stoningGaze', 'dispelEvil', 'stoningTouch', 'deathTouch',
  'lifeSteal', 'poison', 'melee',
]);

// Source-side rider quantities. Life Steal's healing is not a second view of its drain — the
// engine heals the attacker's record with it (`Battle_Unit_Heal`) — so it is its own histogram on
// a source-HP axis.
const SOURCE_RIDER_KEYS = Object.freeze(['lifeStealHeal']);

function addRiderValue(riders, key, amount) {
  const next = { ...riders };
  next[key] = (next[key] || 0) + amount;
  return next;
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
    // The DOS gaze's stoning kill arrives as a prebuilt distribution rather than as a failure
    // probability, because its rolls are counted over the *defender's* figures and not over
    // `atkFigs` (0x99E07 re-reads `es:[bx+0xd]`). Supplying it is the placement: a gaze that
    // runs the loop but can never fail a roll supplies `[1]` and draws all its mass at 0.
    stoningGaze: isPlaced('stoningGaze', !!p.stoningGazeDist),
    dispelEvil: isPlaced('dispelEvil', p.dispelEvilFail > 0),
    stoningTouch: isPlaced('stoningTouch', p.stoningFail > 0),
    deathTouch: isPlaced('deathTouch', p.deathTouchFail > 0),
    lifeSteal: isPlaced('lifeSteal', p.lifeStealMod != null),
    poison: isPlaced('poison', p.poisonStr > 0 && p.poisonFail > 0),
  };
}

// Returns uncapped damage plus the Life Steal marginals. `outcomes` retain uncapped raw drain,
// the attacker's record each heal leaves, which a repeated call such as Haste reads, and one
// uncapped HP accumulator per placed rider.
function convolveTouchAttacks(dist, atkFigs, p) {
  if (!isMoM131CellState(p.sourceState)) {
    throw new Error('convolveTouchAttacks: the attacking side carries no MoM 1.31 battle record '
      + '(`mom131CellState`, `engine.js`).');
  }
  const present = touchRidersPresent(p);
  const zeroRiders = {};
  for (const key of TOUCH_RIDER_KEYS) if (present[key]) zeroRiders[key] = 0;
  const zeroSourceRiders = {};
  if (present.lifeSteal) zeroSourceRiders.lifeStealHeal = 0;
  let outcomes = [];
  // The attack roll's own damage is normal damage.
  for (let damage = 0; damage < dist.length; damage++) {
    if (dist[damage] < 1e-15) continue;
    outcomes.push({ probability: dist[damage], damage,
      state: p.sourceState,
      rawDrain: 0, healedDamage: 0, bonusHpGain: 0, bonusHpBenefit: 0,
      bloodsuckerHealed: 0,
      irrecoverableDamage: 0,
      undeadDamage: 0,
      normalDamage: damage,
      riders: { ...zeroRiders, melee: damage },
      sourceRiders: zeroSourceRiders });
  }
  const addDamage = (riderDist, category, riderKey) => {
    if (!riderDist) return;
    const next = [];
    for (const outcome of outcomes) {
      for (let damage = 0; damage < riderDist.length; damage++) {
        const probability = outcome.probability * riderDist[damage];
        if (probability < 1e-15) continue;
        next.push({ ...outcome, probability, damage: outcome.damage + damage,
          [category]: outcome[category] + damage,
          riders: addRiderValue(outcome.riders, riderKey, damage) });
      }
    }
    outcomes = next;
  };
  // The DOS gaze's stoning kill loop, ahead of the `atkFigs` gate because it is not bounded by
  // the attacker's figures at all: it runs `0 .. Cur_Figures-1` over the *defender's* count
  // before `BU_ProcessAttack` opens its per-attacker-figure loop. Its `hits` go to
  // `local_damage[2]` (`combat.c:4419`), which is why it is a rider with its own bucket rather
  // than part of the base distribution the death loop and the doom component share (F225.2).
  addDamage(p.stoningGazeDist, 'irrecoverableDamage', 'stoningGaze');
  if (atkFigs <= 0) {
    return collapseTouchOutcomes(outcomes, false, present);
  }
  if (p.poisonStr > 0 && p.poisonFail > 0) {
    addDamage(calcResistDmgDist(atkFigs * p.poisonStr, p.poisonFail),
      'normalDamage', 'poison');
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
    const next = [];
    for (const outcome of outcomes) {
      const healPaths = calcDosLifeStealHealOutcomes(atkFigs, p.lifeStealRes, p.lifeStealMod,
        outcome.state);
      for (const heal of healPaths) {
        const probability = outcome.probability * heal.probability;
        if (probability < 1e-15) continue;
        next.push({ ...outcome, probability, state: heal.state,
          damage: outcome.damage + heal.rawDrain,
          undeadDamage: outcome.undeadDamage + heal.rawDrain,
          rawDrain: outcome.rawDrain + heal.rawDrain,
          healedDamage: outcome.healedDamage + heal.healedDamage,
          bonusHpGain: outcome.bonusHpGain + heal.bonusHpGain,
          bonusHpBenefit: outcome.bonusHpBenefit + heal.bonusHpBenefit,
          riders: addRiderValue(outcome.riders, 'lifeSteal', heal.rawDrain),
          sourceRiders: addRiderValue(outcome.sourceRiders, 'lifeStealHeal',
            heal.healedDamage + heal.bonusHpBenefit) });
      }
    }
    outcomes = next;
  }
  addDamage(p.immDist, 'normalDamage', 'immolation');
  return collapseTouchOutcomes(outcomes, p.lifeStealMod != null, present);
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
    const dist = [0];
    for (const outcome of outcomes) {
      const riders = outcome[field];
      addDistProbability(dist, riders ? (riders[key] || 0) : 0, outcome.probability);
    }
    dists[key] = dist;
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

// The Life Steal benefit is the healed damage plus the Extra Hits benefit the heal recorded.
// The damage axis is sized from the outcomes themselves: overkill is displayed, not clipped.
function collapseTouchOutcomes(outcomes, hasLifeSteal, present) {
  let maxDamage = 0;
  for (const outcome of outcomes) maxDamage = Math.max(maxDamage, outcome.damage || 0);
  const dist = new Array(maxDamage + 1).fill(0);
  for (const outcome of outcomes) dist[outcome.damage] += outcome.probability;
  const lifeStealDist = hasLifeSteal ? outcomeMetricDist(outcomes, 'rawDrain') : null;
  const healedDamageDist = outcomeMetricDist(outcomes, 'healedDamage');
  const bonusHpDist = outcomeMetricDist(outcomes, 'bonusHpGain');
  const bonusHpBenefitDist = outcomeMetricDist(outcomes, 'bonusHpBenefit');
  const bloodsuckerHealDist = outcomeMetricDist(outcomes, 'bloodsuckerHealed');
  return {
    dist, outcomes, lifeStealDist,
    ridersPresent: ridersPresentList(present),
    sourceRidersPresent: sourceRidersPresentList(present),
    rawDrainEV: expectedDamage(lifeStealDist),
    healedDamageDist, bonusHpDist, bonusHpBenefitDist, bloodsuckerHealDist,
    lifeStealEV: expectedDamage(healedDamageDist) + expectedDamage(bonusHpBenefitDist),
    bonusHpEV: expectedDamage(bonusHpDist),
    bloodsuckerHealEV: expectedDamage(bloodsuckerHealDist),
  };
}

// A call's Haste repeat: the second call reads the attacker's record as the first call's heal
// left it.
function repeatTouchAttack(first, baseDist, atkFigs, spec) {
  const outcomes = [];
  let ridersPresent = first.ridersPresent || [];
  let sourceRidersPresent = first.sourceRidersPresent || [];
  for (const prior of first.outcomes) {
    const next = convolveTouchAttacks(baseDist, atkFigs,
      { ...spec, sourceState: prior.state });
    ridersPresent = unionRidersPresent(ridersPresent, next.ridersPresent);
    sourceRidersPresent = unionSourceRidersPresent(sourceRidersPresent,
      next.sourceRidersPresent);
    for (const after of next.outcomes) {
      const probability = prior.probability * after.probability;
      if (probability < 1e-15) continue;
      outcomes.push(combineRepeatedTouchOutcome(prior, after, probability));
    }
  }
  const collapsed = collapseTouchOutcomes(outcomes, spec.lifeStealMod != null, null);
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
    bonusHpGain: prior.bonusHpGain + after.bonusHpGain,
    bonusHpBenefit: prior.bonusHpBenefit + after.bonusHpBenefit,
    bloodsuckerHealed: prior.bloodsuckerHealed + after.bloodsuckerHealed,
    riders: mergeRiderMaps(prior.riders, after.riders),
    sourceRiders: mergeRiderMaps(prior.sourceRiders, after.sourceRiders),
  };
}

// Compute melee + touch-attack damage distribution, weighted over possible
// unfeared figure counts (Cause Fear).
// fearDist: array where fearDist[k] = P(k figures attack), or null if no fear active.
// blurChance: Blur pre-defense hit negation (0 = no blur; not applied to doom attacks).
// touchSpec: the call's `convolveTouchAttacks` spec, its `targetHP` the figure's hit points.
// doubleStrike: the Haste repeat. With Life Steal it is stateful: the second strike reads the
// attacker's record as the first strike's heal left it, with the figures the first strike's
// fear sample left it (`Feared_Figures`, 131:0x9996C..0x9999D).
function calcMeleeTouchOutcome(fearDist, maxFigs, isDoom, atk, toHit, def, toBlock,
                               touchSpec, defInvulnBonus, blurChance, doubleStrike) {
  if (maxFigs <= 0) {
    return { damageDist: [1], lifeStealEV: 0 };
  }
  const result = [0];
  let lifeStealEV = 0;
  let ridersPresent = [];
  let sourceRidersPresent = [];
  const outcomes = [];
  const firstOutcomes = [];
  const statefulDoubleStrike = doubleStrike && touchSpec.lifeStealMod !== null;
  const lo = fearDist ? 0 : maxFigs;
  const strikeDist = k => {
    if (k <= 0 || atk <= 0) return [1];
    if (isDoom) return calcDoomDist(k, atk);
    return calcTotalDamageDist(k, atk, toHit, def, toBlock, touchSpec.targetHP, defInvulnBonus,
      blurChance);
  };
  for (let k = lo; k <= maxFigs; k++) {
    const pK = fearDist ? fearDist[k] : 1;
    if (pK < 1e-15) continue;
    let dist = strikeDist(k);
    let tOut = convolveTouchAttacks(dist, k, touchSpec);
    if (doubleStrike && !statefulDoubleStrike && k > 0 && atk > 0) {
      tOut = repeatTouchAttack(tOut, dist, k, touchSpec);
    }
    ridersPresent = unionRidersPresent(ridersPresent, tOut.ridersPresent);
    sourceRidersPresent = unionSourceRidersPresent(sourceRidersPresent,
      tOut.sourceRidersPresent);
    if (statefulDoubleStrike) {
      for (const outcome of tOut.outcomes) {
        firstOutcomes.push({ ...outcome, probability: pK * outcome.probability,
          fearFailures: maxFigs - k });
      }
      continue;
    }
    dist = tOut.dist;
    lifeStealEV += pK * tOut.lifeStealEV;
    for (const outcome of tOut.outcomes) {
      outcomes.push({ ...outcome, probability: pK * outcome.probability });
    }
    for (let d = 0; d < dist.length; d++) addDistProbability(result, d, pK * dist[d]);
  }

  if (statefulDoubleStrike) {
    const repeatedOutcomes = [];
    for (const prior of firstOutcomes) {
      const k = Math.max(0, healingStateAlive(prior.state) - prior.fearFailures);
      const second = convolveTouchAttacks(strikeDist(k), k,
        { ...touchSpec, sourceState: prior.state });
      ridersPresent = unionRidersPresent(ridersPresent, second.ridersPresent);
      sourceRidersPresent = unionSourceRidersPresent(sourceRidersPresent,
        second.sourceRidersPresent);
      for (const after of second.outcomes) {
        const probability = prior.probability * after.probability;
        if (probability < 1e-15) continue;
        repeatedOutcomes.push(combineRepeatedTouchOutcome(prior, after, probability));
      }
    }
    const collapsed = collapseTouchOutcomes(repeatedOutcomes,
      touchSpec.lifeStealMod != null, null);
    return { ...collapsed, damageDist: collapsed.dist,
      ridersPresent, sourceRidersPresent };
  }
  return { damageDist: result, lifeStealEV, outcomes,
    ridersPresent, sourceRidersPresent };
}

// Build feared-count display distributions for the phase breakdown.
// Returns { atkFearedDist, defFearedDist } or null if no fear is active.
// defSurvivorDist: the marginal distribution over how many of B's figures survive to the fear
// check (accounts for prior-phase casualties from gaze/thrown/WoF).
// B's Cause Fear on A never reaches A in 1.31 (bug #1, `resolveCombat`); A's feared figures are
// the self-fear bug's.
function buildFearPhaseDists(aFigs, bFigs, bPFear, aFearBug, bFearedByA, showNoop,
                              defSurvivorDist) {
  if (!aFearBug && !bFearedByA) return showNoop ? { atkFearedDist: [1], defFearedDist: [1] } : null;
  // B's feared dist (from A's fear)
  const defFearedDist = bFearedByA && bFigs > 0
    ? marginalFearDistFromSurvivors(defSurvivorDist, bPFear)
    : [1];
  // A's feared dist (from the v1.31 self-fear bug)
  let atkFearedDist;
  if (aFearBug && aFigs > 0 && bFigs > 0) {
    // v1.31 bug: B's figures roll, each fail fears one of A's figures
    const failsPMF = binomialPMF(bFigs, bPFear);
    atkFearedDist = new Array(aFigs + 1).fill(0);
    for (let f = 0; f <= bFigs; f++) {
      if (failsPMF[f] < 1e-15) continue;
      atkFearedDist[Math.min(f, aFigs)] += failsPMF[f];
    }
  } else {
    atkFearedDist = [1];
  }
  return { atkFearedDist, defFearedDist };
}
