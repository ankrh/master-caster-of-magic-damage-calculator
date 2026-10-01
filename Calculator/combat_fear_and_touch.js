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

// Returns uncapped damage plus the Life Steal marginals. `outcomes` retain uncapped raw drain,
// the attacker's record each heal leaves, which a repeated call such as Haste reads, and one
// uncapped HP accumulator per placed rider.
function convolveTouchAttacks(dist, atkFigs, p) {
  if (!isMoM131CellState(p.sourceState)) {
    throw new Error('convolveTouchAttacks: the attacking side carries no MoM 1.31 battle record '
      + '(`mom131CellState`, `engine.js`).');
  }
  const present = touchRidersPresent(p);
  const retained = probability => probability > 0;
  const categoryFor = kind => {
    if (kind === DMG_REGULAR) return 'normalDamage';
    if (kind === DMG_UNDEATH) return 'undeadDamage';
    throw new Error(`convolveTouchAttacks: the native call supplied damage kind ${kind}.`);
  };
  const conventionalCategory = categoryFor(p.conventionalKind);
  const poisonCategory = categoryFor(p.poisonKind);
  const zeroRiders = {};
  for (const key of TOUCH_RIDER_KEYS) if (present[key]) zeroRiders[key] = 0;
  const zeroSourceRiders = {};
  if (present.lifeSteal) zeroSourceRiders.lifeStealHeal = 0;
  let outcomes = [];
  // The attack call supplies the conventional damage's bucket.
  for (let index = 0; index < dist.length; index++) {
    if (!retained(dist[index])) continue;
    const damage = index + distributionOffset(dist);
    outcomes.push({ probability: dist[index], damage,
      state: p.sourceState,
      rawDrain: 0, healedDamage: 0,
      irrecoverableDamage: 0,
      undeadDamage: 0,
      normalDamage: 0,
      [conventionalCategory]: damage,
      riders: { ...zeroRiders, melee: damage },
      sourceRiders: zeroSourceRiders });
  }
  const addDamage = (riderDist, category, riderKey) => {
    if (!riderDist) return;
    const next = [];
    for (const outcome of outcomes) {
      for (let index = 0; index < riderDist.length; index++) {
        const damage = index + distributionOffset(riderDist);
        const probability = outcome.probability * riderDist[index];
        if (!retained(probability)) continue;
        next.push({ ...outcome, probability, damage: outcome.damage + damage,
          [category]: outcome[category] + damage,
          riders: addRiderValue(outcome.riders, riderKey, damage) });
      }
    }
    outcomes = next;
  };
  // ENGINE-CLAIM[touchStoningGazeBucket]
  // PROVENANCE[touchStoningGazeBucket]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:22:6237b53fd93264a40839cdea
  // A call reaching the Stoning Gaze loop rolls over the defender's record figures and adds
  // its hits to `local_damage[2]`, before the per-attacker-figure loop. `p.stoningGazeDist`
  // already carries those rolls; `atkFigs` does not count them.
  addDamage(p.stoningGazeDist, 'irrecoverableDamage', 'stoningGaze');
  addDamage(p.deathGazeDist, 'normalDamage', 'melee');
  if (atkFigs <= 0) {
    return collapseTouchOutcomes(outcomes, false, present);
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
    const next = [];
    for (const outcome of outcomes) {
      const healPaths = calcDosLifeStealHealOutcomes(atkFigs, p.lifeStealRes, p.lifeStealMod,
        outcome.state);
      for (const heal of healPaths) {
        const probability = outcome.probability * heal.probability;
        if (!retained(probability)) continue;
        next.push({ ...outcome, probability, state: heal.state,
          damage: outcome.damage + heal.rawDrain,
          undeadDamage: outcome.undeadDamage + heal.rawDrain,
          rawDrain: outcome.rawDrain + heal.rawDrain,
          healedDamage: outcome.healedDamage + heal.healedDamage,
          riders: addRiderValue(outcome.riders, 'lifeSteal', heal.rawDrain),
          sourceRiders: addRiderValue(outcome.sourceRiders, 'lifeStealHeal',
            heal.healedDamage) });
      }
    }
    outcomes = next;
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
  return collapseTouchOutcomes(outcomes, p.lifeStealMod != null, present);
}

// The nonpositive-hit continuation still executes the native signed-word coverage
// test and subtraction (combat.c, 131:0x9A3B4..0x9A4EA). Keep the conventional
// bucket in the graph: its word can wrap before the loop exits.
function dosFigureCoverageStep(a, t, hits, blocks, invulnerability, automatic) {
  const word = mom131AttackWord;
  if (hits > word(a + t)) return { damage: a, front: word(t + a) };
  const after = word(a - hits);
  if (after < 0) return { edges: [{ a: 0, t: word(t + after),
    damage: word(hits + after), probability: 1 }] };
  const edges = [];
  if (automatic) edges.push({ a: after, t, damage: hits, probability: 1 });
  else for (let block = 0; block < blocks.length; block++) {
    if (!(blocks[block] > 0)) continue;
    edges.push({ a: Math.max(0, word(word(after - block) - invulnerability)),
      t, damage: hits, probability: blocks[block] });
  }
  return { edges };
}

// Damage-word rewards do not affect the coverage test. Classify the smaller
// (remainder, target-front) control graph before calling a cycle nonterminating.
// A reachable state with no path to an exit reaches a closed recurrent class.
// If every reachable state can reach an exit, a finite chain absorbs with
// probability one, even when its graph has back edges or reward-bearing loops.
function dosCoverageAbsorbs(attack, target, hits, blocks, invulnerability, automatic) {
  const nodes = new Map();
  const queue = [];
  const get = (a, t) => {
    const key = `${a}|${t}`;
    if (!nodes.has(key)) {
      const node = { a, t, predecessors: [], exits: false };
      nodes.set(key, node);
      queue.push(node);
    }
    return nodes.get(key);
  };
  get(attack, target);
  const exits = [];
  for (let index = 0; index < queue.length; index++) {
    const node = queue[index];
    const step = dosFigureCoverageStep(node.a, node.t, hits, blocks, invulnerability, automatic);
    if (!step.edges) {
      node.exits = true;
      exits.push(node);
    } else for (const edge of step.edges) get(edge.a, edge.t).predecessors.push(node);
  }
  for (let index = 0; index < exits.length; index++) {
    for (const predecessor of exits[index].predecessors) {
      if (!predecessor.exits) {
        predecessor.exits = true;
        exits.push(predecessor);
      }
    }
  }
  return queue.every(node => node.exits);
}

function dosCyclicCoverageGap(attack, target, hits, blocks, invulnerability, automatic) {
  if (!dosCoverageAbsorbs(attack, target, hits, blocks, invulnerability, automatic)) {
    combatSupportGap('BU_ProcessAttack (MoM 1.31 0x9A3B4..0x9A4EA) reaches a closed signed-word figure-coverage class with positive probability; this native click does not always terminate.');
  }
  combatSupportGap('BU_ProcessAttack (MoM 1.31 0x9A3B4..0x9A4EA) reaches absorbing signed-word figure-coverage cycles; its exact damage-word absorption solver is not implemented.');
}

function dosSignedFigureCoverage(attack, target, hits, blocks, invulnerability, automatic) {
  const word = mom131AttackWord;
  if (hits > word(attack + target)) {
    return [{ damage: attack, front: word(attack + target), probability: 1 }];
  }
  if (hits === 0) return dosZeroHitFigureCoverage(attack, target, blocks, invulnerability, automatic);
  const largestBlock = blocks.reduce((last, probability, index) => probability > 0 ? index : last, 0);
  const smallestBlock = blocks.findIndex(probability => probability > 0);
  if (hits < 0 && !automatic && smallestBlock + invulnerability >= -hits
      && hits <= target && target + attack < 32768 && attack - hits < 32768) {
    // Every defense continuation keeps or reduces the nonnegative remainder,
    // and every such remainder still passes the signed coverage test.
    combatSupportGap('BU_ProcessAttack (MoM 1.31 0x9A3B4..0x9A4EA) enters a closed negative-hit figure-coverage loop; this native click does not terminate.');
  }
  if (hits < 0 && !automatic && smallestBlock + invulnerability === -hits
      && target < hits && attack - hits < 32768 && target + attack < 32768) {
    return dosDecreasingWordCoverage(attack, target, hits, blocks, smallestBlock);
  }
  if (hits < 0 && hits <= word(attack + target) && !automatic
      && largestBlock + invulnerability >= -hits
      && smallestBlock + invulnerability <= -hits
      && blocks.filter(probability => probability > 0).length > 1) {
    dosCyclicCoverageGap(attack, target, hits, blocks, invulnerability, automatic);
  }
  const nodes = new Map();
  const keyOf = (a, t, damage) => `${a}|${t}|${damage}`;
  const initialKey = keyOf(attack, target, 0);
  const queue = [{ a: attack, t: target, damage: 0, key: initialKey }];
  nodes.set(initialKey, queue[0]);
  const expand = node => {
    const { a, t, damage } = node;
    const step = dosFigureCoverageStep(a, t, hits, blocks, invulnerability, automatic);
    if (!step.edges) {
      node.result = [{ probability: 1, damage: word(damage + step.damage), front: step.front }];
      return;
    }
    node.edges = step.edges.map(edge => {
      const next = { ...edge, damage: word(damage + edge.damage) };
      const key = keyOf(next.a, next.t, next.damage);
      if (!nodes.has(key)) {
        const added = { ...next, key };
        nodes.set(key, added);
        queue.push(added);
      }
      return { key, probability: next.probability };
    });
  };
  const stack = [{ node: queue[0], edge: 0 }];
  while (stack.length) {
    const frame = stack[stack.length - 1];
    const node = frame.node;
    if (!node.visiting) {
      node.visiting = true;
      expand(node);
    }
    if (!node.edges || frame.edge === node.edges.length) {
      node.visiting = false;
      node.visited = true;
      stack.pop();
      continue;
    }
    const child = nodes.get(node.edges[frame.edge++].key);
    if (child.visiting) {
      dosCyclicCoverageGap(attack, target, hits, blocks, invulnerability, automatic);
    }
    if (!child.visited) stack.push({ node: child, edge: 0 });
  }
  // Propagate mass once in topological order, instead of retaining a complete
  // output distribution at every transient state.
  const ready = [];
  for (const node of queue) {
    node.incoming = 0;
    node.probability = 0;
  }
  for (const node of queue) {
    for (const edge of node.edges || []) ++nodes.get(edge.key).incoming;
  }
  for (const node of queue) if (!node.incoming) ready.push(node);
  nodes.get(initialKey).probability = 1;
  const outcomes = new Map();
  for (let index = 0; index < ready.length; index++) {
    const node = ready[index];
    if (node.result) {
      const result = node.result[0];
      const key = `${result.damage}|${result.front}`;
      const old = outcomes.get(key);
      if (old) old.probability += node.probability;
      else outcomes.set(key, { ...result, probability: node.probability });
    } else {
      for (const edge of node.edges || []) {
        const child = nodes.get(edge.key);
        child.probability += node.probability * edge.probability;
        if (--child.incoming === 0) ready.push(child);
      }
    }
  }
  return Array.from(outcomes.values());
}

// The remainder only stays or decreases here. A same-remainder iteration still
// adds hits to the native damage word, so remove it over that word's full period.
// For each final remainder, Q[k] = forcing[k] + stay * Q[k-1], with k cyclic.
// One pass from zero supplies the numerator of Q[-1]; division by
// 1 - stay^period closes the cycle, and a second pass publishes every residue.
function dosDecreasingWordCoverage(attack, target, hits, blocks, smallestBlock) {
  let divisor = -hits;
  let modulus = 65536;
  while (divisor) {
    const next = modulus % divisor;
    modulus = divisor;
    divisor = next;
  }
  const period = 65536 / modulus;
  const stay = blocks[smallestBlock];
  const rows = [];
  for (let remainder = 0; remainder <= attack; remainder++) {
    if (remainder + target < hits) {
      const probabilities = new Float64Array(period);
      probabilities[0] = 1;
      rows[remainder] = new Map([[remainder, { probabilities, support: [0] }]]);
      continue;
    }
    if (stay === 1) {
      combatSupportGap('BU_ProcessAttack (MoM 1.31 0x9A3B4..0x9A4EA) enters a closed negative-hit figure-coverage loop; this native click does not terminate.');
    }
    const forcing = new Map();
    for (let block = smallestBlock + 1; block < blocks.length; block++) {
      if (!(blocks[block] > 0)) continue;
      const next = Math.max(0, remainder - (block - smallestBlock));
      for (const [final, row] of rows[next]) {
        if (!forcing.has(final)) forcing.set(final, new Float64Array(period));
        const values = forcing.get(final);
        for (const residue of row.support) {
          values[(residue + 1) % period] += blocks[block] * row.probabilities[residue];
        }
      }
    }
    const row = new Map();
    const cycleDenominator = 1 - Math.pow(stay, period);
    for (const [final, values] of forcing) {
      let carry = 0;
      for (let residue = 0; residue < period; residue++) carry = values[residue] + stay * carry;
      carry /= cycleDenominator;
      const probabilities = new Float64Array(period);
      const support = [];
      for (let residue = 0; residue < period; residue++) {
        carry = values[residue] + stay * carry;
        probabilities[residue] = carry;
        if (carry > 0) support.push(residue);
      }
      row.set(final, { probabilities, support });
    }
    rows[remainder] = row;
  }
  const outcomes = [];
  for (const [final, row] of rows[attack]) {
    for (const residue of row.support) {
      outcomes.push({ damage: mom131AttackWord(hits * residue + final),
        front: mom131AttackWord(target + final), probability: row.probabilities[residue] });
    }
  }
  return outcomes;
}

// For zero hits the native subtraction leaves the remainder unchanged, and each
// fresh defense roll can only reduce it (131:0x9A3B4..0x9A4C9). Remove each
// same-state edge by its geometric closed form; a closed state never returns.
function dosZeroHitFigureCoverage(attack, target, blocks, invulnerability, automatic) {
  if (mom131AttackWord(attack + target) < 0) {
    return [{ damage: attack, front: mom131AttackWord(attack + target), probability: 1 }];
  }
  const results = [];
  for (let remainder = 0; remainder <= attack; remainder++) {
    if (mom131AttackWord(remainder + target) < 0) {
      results[remainder] = [{ damage: remainder,
        front: mom131AttackWord(remainder + target), probability: 1 }];
      continue;
    }
    const outcomes = new Map();
    let exits = 0;
    if (!automatic) {
      for (let block = 0; block < blocks.length; block++) {
        if (!(blocks[block] > 0)) continue;
        const next = Math.max(0, remainder - block - invulnerability);
        if (next === remainder) continue;
        exits += blocks[block];
        for (const result of results[next]) {
          const key = `${result.damage}|${result.front}`;
          const probability = blocks[block] * result.probability;
          const old = outcomes.get(key);
          if (old) old.probability += probability;
          else outcomes.set(key, { ...result, probability });
        }
      }
    }
    if (!(exits > 0)) {
      combatSupportGap('BU_ProcessAttack (MoM 1.31 0x9A3B4..0x9A4EA) enters a closed zero-hit figure-coverage loop; this native click does not terminate.');
    }
    results[remainder] = Array.from(outcomes.values(), result => ({ ...result,
      probability: result.probability / exits }));
  }
  return results[attack];
}

// BU_ProcessAttack clears local_damage after every attacking figure, while its
// running defender_front_damage survives (131:0x9A52A..0x9A57E). Gaze and
// Immolation arrive before the first iteration and are flushed only by that one.
function dosNonpositiveTouchAttack(atkFigs, p, strike) {
  const present = touchRidersPresent(p);
  const blocks = defenseBlockPMF(strike.def, strike.toBlock);
  const net = strike.automatic ? calcDoomDist(1, strike.atk) : (() => {
    const result = [0];
    const hits = binomialPMF(strike.atk, strike.toHit);
    for (let hit = 0; hit < hits.length; hit++) {
      if (!(hits[hit] > 0)) continue;
      const blurred = strike.blur ? blurSurvivingDist(hit, strike.blur) : calcDoomDist(1, hit);
      for (let surviving = 0; surviving < blurred.length; surviving++) {
        if (!(blurred[surviving] > 0)) continue;
        for (let block = 0; block < blocks.length; block++) {
          if (!(blocks[block] > 0)) continue;
          addDistProbability(result, Math.max(0, surviving - block - strike.inv),
            hits[hit] * blurred[surviving] * blocks[block]);
        }
      }
    }
    return result;
  })();
  let paths = [{ probability: 1, state: p.sourceState, front: p.targetFront,
    damage: 0, normalDamage: 0, undeadDamage: 0, irrecoverableDamage: 0,
    rawDrain: 0, healedDamage: 0, riders: {}, sourceRiders: {} }];
  for (let figure = 0; figure < atkFigs; figure++) {
    const next = new Map();
    for (const prior of paths) {
      const local = convolveTouchAttacks([1], 1, { ...p, sourceState: prior.state,
        immDist: figure === 0 ? p.immDist : null,
        stoningGazeDist: figure === 0 ? p.stoningGazeDist : null,
        deathGazeDist: figure === 0 ? p.deathGazeDist : null });
      for (const rider of local.outcomes) {
        const target = mom131AttackWord(prior.front + mom131AttackWord(rider.damage));
        for (let hit = 0; hit < net.length; hit++) {
          if (!(net[hit] > 0)) continue;
          const covered = dosSignedFigureCoverage(hit, target, p.targetHP, blocks,
            strike.inv, strike.automatic);
          for (const cover of covered) {
            const conventional = p.conventionalKind === DMG_UNDEATH
              ? 'undeadDamage' : 'normalDamage';
            const after = { ...rider, damage: rider.damage + cover.damage,
              [conventional]: rider[conventional] + cover.damage,
              riders: addRiderValue(rider.riders, 'melee', cover.damage) };
            const combined = combineRepeatedTouchOutcome(prior, after,
              prior.probability * rider.probability * net[hit] * cover.probability);
            combined.front = cover.front;
            for (const category of ['normalDamage', 'undeadDamage', 'irrecoverableDamage']) {
              combined[category] = mom131AttackWord(combined[category]);
            }
            combined.damage = combined.normalDamage + combined.undeadDamage
              + combined.irrecoverableDamage;
            const key = JSON.stringify([mom131CellStateKey(combined.state), combined.front,
              combined.normalDamage, combined.undeadDamage, combined.irrecoverableDamage,
              combined.rawDrain, combined.healedDamage, combined.riders, combined.sourceRiders]);
            const old = next.get(key);
            if (old) old.probability += combined.probability;
            else next.set(key, combined);
          }
        }
      }
    }
    paths = Array.from(next.values());
  }
  return collapseTouchOutcomes(paths, p.lifeStealMod != null, present);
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
      if (probability <= 0) continue;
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
  const outcomes = [];
  const firstOutcomes = [];
  const statefulDoubleStrike = doubleStrike !== false && touchSpec.lifeStealMod !== null;
  const lo = fearDist ? 0 : maxFigs;
  const resolveStrike = (k, spec) => spec.targetHP <= 0 && k > 0 && spec.iterates
    ? dosNonpositiveTouchAttack(k, spec,
      { atk, toHit, def, toBlock, inv: defInvulnBonus || 0, blur: blurChance,
        automatic: isDoom })
    : convolveTouchAttacks(strikeDist(k), k, spec);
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
      const repeated = [];
      for (const prior of tOut.outcomes) {
        const next = resolveStrike(k, { ...touchSpec, sourceState: prior.state });
        for (const after of next.outcomes) {
          repeated.push(combineRepeatedTouchOutcome(prior, after,
            prior.probability * after.probability));
        }
      }
      tOut = { ...collapseTouchOutcomes(repeated, false, null),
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
    for (const outcome of tOut.outcomes) {
      outcomes.push({ ...outcome, probability: pK * outcome.probability });
    }
    for (let d = 0; d < dist.length; d++) addDistProbability(result, d + distributionOffset(dist), pK * dist[d]);
  }

  if (statefulDoubleStrike) {
    const repeatedOutcomes = [];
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
        repeatedOutcomes.push(combineRepeatedTouchOutcome(prior, after, probability));
      }
    }
    const collapsed = collapseTouchOutcomes(repeatedOutcomes,
      touchSpec.lifeStealMod != null, null);
    return { ...collapsed, damageDist: collapsed.dist,
      ridersPresent, sourceRidersPresent };
  }
  return { damageDist: result, outcomes,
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
