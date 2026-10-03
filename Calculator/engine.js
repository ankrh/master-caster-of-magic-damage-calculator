// --- Probability Engine ---
// Probability kernels and scoped computation budgets, with no DOM dependencies.

class CombatDeadlineExceeded extends Error {
  constructor() { super('Exact combat deadline exceeded'); this.name = 'CombatDeadlineExceeded'; }
}
// Resolution is synchronous in each realm. A scoped budget reaches nested kernels;
// resolveCombat restores it in finally, including cancellation and nested calls.
let combatWorkBudget = null;
function combatCheckpoint(force = false) {
  const budget = combatWorkBudget;
  if (budget && (force || ++budget.steps % 64 === 0) && budget.now() >= budget.deadline) {
    throw new CombatDeadlineExceeded();
  }
}

// Exact PMFs depend only on their numerical arguments. Bound retained kernels; eviction
// discards cached work, never probability mass. Callers treat returned arrays as immutable.
const PROBABILITY_KERNELS = new Map();
const PROBABILITY_KERNEL_LIMIT = 2048;
function probabilityKernel(name, inputs, compute) {
  combatCheckpoint();
  let cache = PROBABILITY_KERNELS.get(name);
  if (!cache) { cache = new Map(); PROBABILITY_KERNELS.set(name, cache); }
  const key = inputs.join('|');
  if (cache.has(key)) return cache.get(key);
  const result = Object.freeze(compute());
  if (cache.size >= PROBABILITY_KERNEL_LIMIT) cache.delete(cache.keys().next().value);
  cache.set(key, result);
  return result;
}

function binomCoeff(n, k) {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  if (k > n - k) k = n - k;
  let result = 1;
  for (let i = 0; i < k; i++) result = result * (n - i) / (i + 1);
  return result;
}

// --- MoM 1.31 dice ---
// Every die of the 1.31 attack is `Random(faces)` (131 file 0xFFA8..0x10037). It shifts nine bits
// out of its 32-bit LFSR at DS:0x7846 into a word (0xFFCF..0x10009) and returns that word mod
// faces, plus 1 (0x10022..0x10029). The word is taken uniform over 0..511, so a face's chance is
// the number of words of its residue over 512, and a die whose face count does not divide 512
// favours its low faces: a d10's 1 and 2 are 52/512 each, its other faces 51/512.
const MOM131_RANDOM_WORDS = 512;

function mom131RandomFaceChance(face, faces) {
  if (!Number.isInteger(faces) || faces < 1 || !Number.isInteger(face) || face < 1 || face > faces) {
    throw new Error(`mom131RandomFaceChance: ${face} is not a face of Random(${faces}).`);
  }
  return (Math.floor((MOM131_RANDOM_WORDS - face) / faces) + 1) / MOM131_RANDOM_WORDS;
}

// The chance one `Random(faces)` draw shows a face `test` accepts.
function mom131RandomChance(faces, test) {
  let chance = 0;
  for (let face = 1; face <= faces; face++) if (test(face)) chance += mom131RandomFaceChance(face, faces);
  return chance;
}

function binomialPMF(n, p) {
  return probabilityKernel('binomial', [n, p], () => {
    const pmf = new Array(n + 1);
    for (let k = 0; k <= n; k++)
      pmf[k] = binomCoeff(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
    return pmf;
  });
}

// The block-count PMF for one defense roll: every die blocks at the same chance.
function defenseBlockPMF(defStr, toBlock) {
  return binomialPMF(defStr, Math.min(1, Math.max(0, Number(toBlock) || 0)));
}

// Compute distribution of surviving hits after Blur filtering.
// h: number of initial hits; blurChance: probability each hit is negated.
// v1.31 bug: on success, skip next roll — at most ceil(h / 2) hits are blocked.
// Returns array where dist[s] = P(exactly s hits survive).
function blurSurvivingDist(h, blurChance) {
  if (!blurChance || h === 0) {
    const d = new Array(h + 1).fill(0); d[h] = 1; return d;
  }
  // v1.31 bug: success skips next roll. DP on number of hits negated.
  // negated(h) = blurChance * addOne(negated(h-2)) + (1-blurChance) * negated(h-1)
  let prev2 = [1]; // negated(0)
  if (h === 1) return [blurChance, 1 - blurChance]; // [0 survive, 1 survive]
  let prev1 = [1 - blurChance, blurChance]; // negated(1)
  for (let i = 2; i <= h; i++) {
    const newF = new Array(i + 1).fill(0);
    for (let n = 0; n < prev2.length; n++) {
      if (prev2[n] <= 0) continue;
      newF[n + 1] += blurChance * prev2[n];
    }
    for (let n = 0; n < prev1.length; n++) {
      if (prev1[n] <= 0) continue;
      newF[n] += (1 - blurChance) * prev1[n];
    }
    prev2 = prev1;
    prev1 = newF;
  }
  // prev1 = negated distribution for h hits; convert to surviving
  const survivingDist = new Array(h + 1).fill(0);
  for (let neg = 0; neg < prev1.length; neg++) {
    if (prev1[neg] <= 0) continue;
    survivingDist[h - neg] += prev1[neg];
  }
  return survivingDist;
}

// Compute damage distribution for a single figure's attack against a multi-figure target.
// Returns an array where dist[d] = probability of dealing exactly d damage.
// Handles overflow: when a hit kills a figure (damage >= hp), excess hits roll
// against the next figure with fresh defense rolls.
// invulnBonus: Invulnerability reduces incoming damage by this amount per defense roll,
// triggering again on every chained figure's fresh defense roll (default 0).
// blurChance: Blur pre-defense hit negation (0 = no blur).
function singleAttackDmgDist(atkStr, toHit, defStr, toBlock, hp, invulnBonus, blurChance) {
  return probabilityKernel('singleAttack',
    [atkStr, toHit, defStr, toBlock, hp, invulnBonus || 0, blurChance || 0], () => {
    const hitsPMF = binomialPMF(atkStr, toHit);
    const blocksPMF = defenseBlockPMF(defStr, toBlock);
    const inv = invulnBonus || 0;

    const chainDmg = new Array(atkStr + 1);
    chainDmg[0] = [1];

    for (let e = 1; e <= atkStr; e++) {
      combatCheckpoint();
      chainDmg[e] = new Array(e + 1).fill(0);
      for (let b = 0; b <= defStr; b++) {
        const net = Math.max(e - b - inv, 0);
        if (net < hp) {
          chainDmg[e][net] += blocksPMF[b];
        } else {
          const excess = net - hp;
          const sub = chainDmg[excess];
          for (let d = 0; d < sub.length; d++) {
            if (sub[d] <= 0) continue;
            chainDmg[e][hp + d] += blocksPMF[b] * sub[d];
          }
        }
      }
    }

    const dist = new Array(atkStr + 1).fill(0);
    if (!blurChance) {
      for (let h = 0; h <= atkStr; h++) {
        if (hitsPMF[h] <= 0) continue;
        const sub = chainDmg[h];
        for (let d = 0; d < sub.length; d++) {
          if (sub[d] <= 0) continue;
          dist[d] += hitsPMF[h] * sub[d];
        }
      }
    } else {
      for (let h = 0; h <= atkStr; h++) {
        if (hitsPMF[h] <= 0) continue;
        const bFilter = blurSurvivingDist(h, blurChance);
        for (let s = 0; s < bFilter.length; s++) {
          if (bFilter[s] <= 0) continue;
          const sub = chainDmg[s];
          for (let d = 0; d < sub.length; d++) {
            if (sub[d] <= 0) continue;
            dist[d] += hitsPMF[h] * bFilter[s] * sub[d];
          }
        }
      }
    }
    return dist;
  });
}

// Convolve two damage distributions. Nothing is truncated inside a combat phase
// (`CLAUDE.md`, *Architecture*), so the result runs to the natural maximum both inputs allow.
function convolveDists(a, b) {
  const result = new Array(a.length + b.length - 1).fill(0);
  const offset = distributionOffset(a) + distributionOffset(b);
  if (offset) result.offset = offset;
  for (let i = 0; i < a.length; i++) {
    combatCheckpoint();
    if (a[i] <= 0) continue;
    for (let j = 0; j < b.length; j++) {
      if (b[j] <= 0) continue;
      result[i + j] += a[i] * b[j];
    }
  }
  return result;
}

// Compute total damage distribution for `atkFigs` figures each attacking with
// `atkStr` strength. Uses exponentiation-by-squaring for efficiency.
// blurChance: Blur pre-defense hit negation passed to singleAttackDmgDist.
function calcTotalDamageDist(atkFigs, atkStr, toHit, defStr, toBlock, hp, invulnBonus, blurChance) {
  return probabilityKernel('totalAttack',
    [atkFigs, atkStr, toHit, defStr, toBlock, hp, invulnBonus || 0, blurChance || 0], () => {
    const single = singleAttackDmgDist(atkStr, toHit, defStr, toBlock, hp, invulnBonus, blurChance);

    let result = [1];
    let base = single;
    let n = atkFigs;
    while (n > 0) {
      if (n & 1) result = convolveDists(result, base);
      n >>= 1;
      if (n > 0) base = convolveDists(base, base);
    }
    return result;
  });
}

// Per-figure damage distribution for area damage (no overflow between figures).
// Each target figure independently takes min(hp, max(0, hits - blocks)) damage.
// Unlike singleAttackDmgDist, excess damage beyond hp is lost (not carried to the next figure).
function areaPerFigureDmgDist(atkStr, toHit, defStr, toBlock, hp, invulnBonus) {
  return probabilityKernel('areaFigure', [atkStr, toHit, defStr, toBlock, hp, invulnBonus || 0], () => {
    const hitsPMF = binomialPMF(atkStr, toHit);
    const blocksPMF = defenseBlockPMF(defStr, toBlock);
    const inv = invulnBonus || 0;
    const maxDmg = Math.min(atkStr, hp);
    const dist = new Array(maxDmg + 1).fill(0);
    for (let h = 0; h <= atkStr; h++) {
      if (hitsPMF[h] <= 0) continue;
      for (let b = 0; b <= defStr; b++) {
        if (blocksPMF[b] <= 0) continue;
        dist[Math.min(hp, Math.max(0, h - b - inv))] += hitsPMF[h] * blocksPMF[b];
      }
    }
    return dist;
  });
}

// Compute area damage distribution: each of `targetFigs` figures independently
// takes damage from an attack of strength `atkStr`. No overflow between figures.
// Used for the Fireball call Immolation and Wall of Fire make (`dosSpellDamageDist`).
// topFigHP: remaining HP of the wounded top figure. When less than `hp`, exactly one figure is
// capped at topFigHP (it cannot take more than its current HP) and the remaining targetFigs-1
// figures are capped at full hp.
function calcAreaDamageDist(targetFigs, atkStr, toHit, defStr, toBlock, hp, invulnBonus, topFigHP) {
  return probabilityKernel('areaAttack',
    [targetFigs, atkStr, toHit, defStr, toBlock, hp, invulnBonus || 0,
      typeof topFigHP === 'number' && topFigHP < hp ? topFigHP : hp], () => {
    if (targetFigs <= 0 || atkStr <= 0) return [1];
    const single = areaPerFigureDmgDist(atkStr, toHit, defStr, toBlock, hp, invulnBonus);
    // Number of full-HP figures: all but the wounded top one when topFigHP applies.
    const useTopCap = typeof topFigHP === 'number' && topFigHP < hp;
    let result = useTopCap
      ? areaPerFigureDmgDist(atkStr, toHit, defStr, toBlock, topFigHP, invulnBonus)
      : [1];
    let base = single;
    let n = useTopCap ? targetFigs - 1 : targetFigs;
    while (n > 0) {
      if (n & 1) result = convolveDists(result, base);
      n >>= 1;
      if (n > 0) base = convolveDists(base, base);
    }
    return result;
  });
}

// Compute resistance-based damage distribution (for Poison Touch, etc.).
// Each roll is an independent Bernoulli trial: fail → 1 damage.
// numRolls: total resistance rolls (attacking figures × strength per figure)
// pFail: probability of failing each roll (0 to 1)
function calcResistDmgDist(numRolls, pFail) {
  if (numRolls <= 0 || pFail <= 0) return [1];
  const pmf = binomialPMF(numRolls, Math.min(pFail, 1));
  const dist = new Array(numRolls + 1).fill(0);
  for (let d = 0; d <= numRolls; d++) dist[d] += pmf[d];
  return dist;
}

// --- MoM 1.31: the battle record a joint cell carries ---
//
// A MoM 1.31 cell carries each side's battle record as the engine port holds it: the fields
// `Battle_Unit_Heal` writes and a later read in the same click can see, which are the damage
// kinds, the front figure's damage, the figure count, Extra_Hits and the rebuilt hits
// (`MOM131_CELL_RECORD_FIELDS`). Beside it the cell carries `pending`, the damage the click has
// dealt the side so far, by kind. `BU_AttackTarget` collects each call's damage in its two arrays
// and writes none of it to a record (`combat.c`:4221-4640), so within a click the record moves
// only through Life Steal's heal (131:0x9A196), which the port runs: `heals` is that side's
// own-source context for native healing (`dosLifeStealTransition`, `dos_run.js`). The figures
// and hit points a call sees are the record with the pending damage taken off: `Cur_Figures - (damage + front) /
// hits`, the arithmetic `BU_AttackTarget` makes for a call's figures (131:0x995CA, 0x9979C) and
// `BU_ApplyDamage` makes when the damage lands (131:0x8747E..0x87500).
const MOM131_CELL_RECORD_FIELDS = Object.freeze(['damage', 'front_figure_damage', 'Cur_Figures',
  'Extra_Hits', 'hits']);

// The attack arrays and arithmetic locals are signed words (`combat.c`: int16_t;
// BU_ApplyDamage 131:0x8739D..0x873A8 and BU_ProcessAttack 131:0x9A3B4..0x9A3C6).
const MOM131_ATTACK_WORD = Object.freeze({ width: 2, sign: 's' });
function mom131AttackWord(value) {
  return portWrapToField(value, MOM131_ATTACK_WORD, 'a MoM 1.31 attack word');
}

// A support gap reached by a positive-probability resolution path. Only this tagged
// error is converted to an unsupported result; arithmetic and programming faults remain loud.
function combatSupportGap(reason) {
  const error = new Error(reason);
  error.combatSupportGap = true;
  throw error;
}

function isMoM131CellState(state) {
  return !!(state && state.engine === 'mom131');
}

// The record's identity for native healing transitions and combat cells.
function mom131RecordKey(record) {
  return [...record.damage, record.front_figure_damage, record.Cur_Figures, record.Extra_Hits,
    record.hits].join(',');
}

function mom131CellState(record, pending, heals) {
  const ints = [...record.damage, record.front_figure_damage, record.Cur_Figures,
    record.Extra_Hits, record.hits, ...pending];
  if (record.damage.length !== 3 || pending.length !== 3 || !ints.every(Number.isInteger)) {
    throw new Error(`mom131CellState: the record ${JSON.stringify(record)} with pending damage `
      + `${JSON.stringify(pending)} does not carry whole-number native record fields.`);
  }
  return { engine: 'mom131', record, pending, heals };
}

function mom131CellStateKey(state) {
  return `mom131,${mom131RecordKey(state.record)},${state.pending.join(',')}`;
}

// The record with the pending damage applied, as `BU_ApplyDamage` applies it: each kind
// saturated at 200, and the figures and front figure from the unsaturated sum (131:0x873F8,
// 0x8747E, 0x874D3, 0x87500).
function mom131CellApplied(state) {
  const { record, pending } = state;
  let total = pending.reduce((sum, kind) => mom131AttackWord(sum + kind), 0);
  // BU_ApplyDamage returns before the category stores for a nonpositive sum or inactive unit.
  if (total <= 0 || record.Cur_Figures <= 0) {
    return { ...record, damage: record.damage.slice() };
  }
  const stored = (name, value) => portRecordFieldValue(value, DOS_LAYOUTS.BATTLE_UNIT, name,
    `a damage cell's ${name}`);
  const damage = record.damage.map((kind, i) => (mom131AttackWord(kind + pending[i]) > 200 ? 200
    : stored('damage', kind + pending[i])));
  let Cur_Figures = record.Cur_Figures;
  let front_figure_damage = record.front_figure_damage;
  total = mom131AttackWord(total + front_figure_damage);
  if (total > 0) {
    if (record.hits === 0) {
      combatSupportGap('BU_ApplyDamage (MoM 1.31 0x8747E) reaches a signed division by zero hits.');
    }
    Cur_Figures = stored('Cur_Figures', Cur_Figures
      - Math.min(Cur_Figures, Math.trunc(total / record.hits)));
    front_figure_damage = stored('front_figure_damage', total % record.hits);
  }
  if (Cur_Figures <= 0) Cur_Figures = 0;
  return { damage, Cur_Figures, front_figure_damage, Extra_Hits: record.Extra_Hits,
    hits: record.hits };
}

// The record `BU_ApplyDamage` leaves when it applies `kinds` to it at once, where the attack
// calls' damage waits in `pending`: `Check_Wall_Of_Fire_Attack` applies its burn so
// (131:0x9EE79). A record left with no figure standing is the one the routine's elimination
// tail sets aside (131:0x8751B..0x876B5): each of that tail's three status arms leaves the unit's
// `status` other than active (131:0x875B9, 0x8763C, 0x87650, 0x876B0), and the tail writes
// nothing else the cell carries but the `Cur_Figures` 0 it already holds (131:0x87528).
function mom131CellApplyDamage(record, kinds) {
  return mom131CellApplied({ record, pending: kinds });
}

// The figures 1.31's First Strike block strikes with, before Cause Fear: `Cur_Figures` less, for
// each damage kind, the pending damage of that kind over `hits`, truncated per kind; the front
// figure's damage is not counted (131:0x996D2..0x996FF, `combat.c`:4509-4513). May be zero or
// less, which `BU_ProcessAttack` returns on without an attack (131:0x99A89).
function mom131FirstStrikeFigures(state) {
  const { record, pending } = state;
  if (record.hits === 0) {
    combatSupportGap('First Strike (MoM 1.31 0x996F6) reaches a signed division by zero hits.');
  }
  let lost = 0;
  for (const kind of pending) lost = mom131AttackWord(lost + Math.trunc(kind / record.hits));
  return mom131AttackWord(record.Cur_Figures - lost);
}

function mom131CellAlive(state) {
  return mom131CellApplied(state).Cur_Figures;
}

function mom131CellRemainingHp(state) {
  const applied = mom131CellApplied(state);
  return Math.max(0, applied.Cur_Figures * applied.hits - applied.front_figure_damage);
}

// One native heal on the evolving record. The cached transition leaves pending damage
// untouched; the reported HP gain is measured against this cell's own pending categories.
function mom131CellLifeStealHeal(state, amount) {
  const source = state.heals;
  if (!source) throw new Error('mom131CellLifeStealHeal: the side has no native healing source.');
  const record = dosLifeStealTransition(source, state.record, amount);
  const healed = mom131CellState(record, state.pending, source);
  const healedDamage = mom131CellRemainingHp(healed) - mom131CellRemainingHp(state);
  return { state: healed, healedDamage };
}

// Life Steal's heal, one `Battle_Unit_Heal` call per attacking figure's roll, over the roll's
// ten faces. The cell heals through the port (`mom131CellLifeStealHeal`) and weighs each face as
// 1.31's `Random` does (`mom131RandomFaceChance`).
const LIFE_STEAL_KERNELS = new WeakMap();
function calcDosLifeStealHealOutcomes(numFigs, defRes, modifier, initial) {
  let cache = initial.heals && LIFE_STEAL_KERNELS.get(initial.heals);
  if (!cache && initial.heals) {
    cache = new Map();
    LIFE_STEAL_KERNELS.set(initial.heals, cache);
  }
  // Pending damage changes the displayed HP gain even though native healing leaves it
  // untouched. Source identity supplies all the fixed fields the native rebuild reads.
  const cacheKey = `${numFigs}|${defRes}|${modifier}|${mom131CellStateKey(initial)}`;
  if (cache && cache.has(cacheKey)) return cache.get(cacheKey);
  let paths = new Map();
  paths.set(`${mom131CellStateKey(initial)}|0|0`, {
    probability: 1, state: initial, rawDrain: 0, healedDamage: 0,
  });
  const effRes = defRes + modifier;
  const drains = new Map();
  for (let roll = 1; roll <= 10; roll++) {
    const raw = Math.max(0, roll - effRes);
    drains.set(raw, (drains.get(raw) || 0) + mom131RandomFaceChance(roll, 10));
  }
  for (let figure = 0; figure < Math.max(0, numFigs); figure++) {
    const next = new Map();
    for (const path of paths.values()) {
      combatCheckpoint();
      for (const [raw, probability] of drains) {
        const healed = mom131CellLifeStealHeal(path.state, raw);
        const value = {
          probability: path.probability * probability,
          state: healed.state,
          rawDrain: path.rawDrain + raw,
          healedDamage: path.healedDamage + healed.healedDamage,
        };
        const key = `${mom131CellStateKey(value.state)}|${value.rawDrain}|${value.healedDamage}`;
        const old = next.get(key);
        if (old) old.probability += value.probability;
        else next.set(key, value);
      }
    }
    paths = next;
  }
  const result = Object.freeze([...paths.values()].map(Object.freeze));
  if (cache) {
    if (cache.size >= PROBABILITY_KERNEL_LIMIT) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, result);
  }
  return result;
}

// An attack kernel separates the native state a continuation reads from its conditional
// damage distribution. Branches may share a distribution and add a correlated shift
// (Life Steal's drain and HP gain); no independent damage draw copies a healed record.
// All three damage categories stay joint until their signed-word stores and any later
// figure/healing reads have run. Figures, when supplied, retain the same fear draw.
const ATTACK_OUTCOME_METRICS = Object.freeze(['damage', 'normalDamage', 'undeadDamage',
  'irrecoverableDamage', 'rawDrain', 'healedDamage']);

function conditionalAttackOutcomes(groups) {
  return { groups,
    *[Symbol.iterator]() {
      for (const group of groups) for (const branch of group.branches) {
        for (const draw of branch.distribution) {
          combatCheckpoint();
          const outcome = { probability: branch.probability * draw.probability,
            state: group.state, figures: group.figures };
          for (const key of ATTACK_OUTCOME_METRICS) {
            outcome[key] = (draw[key] || 0) + (branch.shift[key] || 0);
          }
          outcome.riders = mergeRiderMaps(draw.riders, branch.shift.riders);
          outcome.sourceRiders = mergeRiderMaps(draw.sourceRiders, branch.shift.sourceRiders);
          yield outcome;
        }
      }
    },
  };
}

function addConditionalAttackGroup(groups, state, branches, figures) {
  const key = `${mom131CellStateKey(state)}|${figures === undefined ? '' : figures}`;
  let group = groups.get(key);
  if (group && group.state.heals !== state.heals) {
    throw new Error('addConditionalAttackGroup: one attack mixed native healing sources.');
  }
  if (!group) {
    group = { state, figures, branches: [] };
    groups.set(key, group);
  }
  group.branches.push(...branches);
}

// Convolve independent damage draws once, retaining the joint category and rider
// sums. Native records and correlated healing shifts are carried by their groups.
function convolveAttackDistributions(first, second, meansOnly) {
  const sums = new Map();
  for (const a of first) for (const b of second) {
    combatCheckpoint();
    const sum = addAttackMetrics(a, b);
    sum.probability = a.probability * b.probability;
    addTouchOutcome(sums, sum, meansOnly);
  }
  return [...sums.values()];
}

function addAttackMetrics(first, second) {
  const sum = {};
  for (const key of ATTACK_OUTCOME_METRICS) sum[key] = (first[key] || 0) + (second[key] || 0);
  sum.riders = mergeRiderMaps(first.riders, second.riders);
  sum.sourceRiders = mergeRiderMaps(first.sourceRiders, second.sourceRiders);
  return sum;
}

// The continuation reads only the group's state and retained figure/fear count.
// Damage from the first call is still pending, so it does not affect that read.
function convolveConditionalAttacks(first, continuation, kernels) {
  const groups = new Map();
  const cache = kernels?.convolutions || new WeakMap();
  for (const prior of first.groups) {
    combatCheckpoint();
    const next = continuation(prior);
    for (const after of next.groups) {
      const branches = [];
      for (const a of prior.branches) for (const b of after.branches) {
        let bySecond = cache.get(a.distribution);
        if (!bySecond) { bySecond = new WeakMap(); cache.set(a.distribution, bySecond); }
        let distribution = bySecond.get(b.distribution);
        if (!distribution) {
          distribution = convolveAttackDistributions(a.distribution, b.distribution,
            !!kernels?.meansOnly);
          bySecond.set(b.distribution, distribution);
        }
        branches.push({ probability: a.probability * b.probability,
          shift: addAttackMetrics(a.shift, b.shift), distribution });
      }
      addConditionalAttackGroup(groups, after.state, branches, prior.figures);
    }
  }
  for (const group of groups.values()) {
    const byDistribution = new Map();
    for (const branch of group.branches) {
      let shifts = byDistribution.get(branch.distribution);
      if (!shifts) { shifts = new Map(); byDistribution.set(branch.distribution, shifts); }
      addTouchOutcome(shifts, {...branch.shift, probability: branch.probability},
        !!kernels?.meansOnly);
    }
    group.branches = [];
    for (const [distribution, shifts] of byDistribution) for (const shift of shifts.values()) {
      const {probability, ...metrics} = shift;
      group.branches.push({probability, shift: metrics, distribution});
    }
  }
  return conditionalAttackOutcomes([...groups.values()]);
}

function conditionalOutcomeMetricDist(outcomes, key, field) {
  const dist = [0];
  const marginals = new Map();
  for (const group of outcomes.groups) for (const branch of group.branches) {
    let marginal = marginals.get(branch.distribution);
    if (!marginal) {
      marginal = [0];
      for (const draw of branch.distribution) {
        combatCheckpoint();
        addDistProbability(marginal, (field ? draw[field]?.[key] : draw[key]) || 0,
          draw.probability);
      }
      marginals.set(branch.distribution, marginal);
    }
    const shift = (field ? branch.shift[field]?.[key] : branch.shift[key]) || 0;
    for (let i = 0; i < marginal.length; i++) {
      if (marginal[i] > 0) addDistProbability(dist,
        i + distributionOffset(marginal) + shift, branch.probability * marginal[i]);
    }
  }
  return dist;
}

function eachConditionalAttackState(outcomes, visit) {
  const masses = new Map();
  for (const group of outcomes.groups) {
    let probability = 0;
    for (const branch of group.branches) {
      if (!masses.has(branch.distribution)) masses.set(branch.distribution,
        branch.distribution.reduce((sum, draw) => sum + draw.probability, 0));
      probability += branch.probability * masses.get(branch.distribution);
    }
    visit(group.state, probability, group.figures);
  }
}

function outcomeMetricDist(outcomes, key) {
  return conditionalOutcomeMetricDist(outcomes, key);
}

// Array bin i represents i + offset; an absent offset keeps ordinary damage's zero origin.
function distributionOffset(dist) {
  const offset = dist.offset === undefined ? 0 : dist.offset;
  if (!Number.isInteger(offset)) throw new Error(`distributionOffset: ${String(offset)} is not an integer.`);
  return offset;
}

function distributionProbabilityAt(dist, value) {
  return dist[value - distributionOffset(dist)] || 0;
}

function addDistProbability(dist, value, probability) {
  if (!Number.isInteger(value)) {
    throw new Error(`addDistProbability: ${String(value)} is not a whole-number bin.`);
  }
  let offset = distributionOffset(dist);
  if (value < offset) {
    const shift = offset - value;
    const length = dist.length;
    dist.length += shift;
    for (let i = length - 1; i >= 0; i--) dist[i + shift] = dist[i];
    dist.fill(0, 0, shift);
    dist.offset = offset = value;
  }
  const index = value - offset;
  while (dist.length <= index) dist.push(0);
  dist[index] += probability;
}

// Compute figure-kill damage distribution (for Stoning Touch, etc.).
// Each roll is an independent Bernoulli trial: fail → one figure killed (= defHP damage).
// `Inc(Result.field_00, HpPerFigure(du))` is unbounded, so the distribution runs to
// numRolls * defHP rather than to the target's remaining HP.
// numRolls: number of resistance rolls (one per attacking figure)
// pFail: probability of failing each roll (0 to 1)
// defHP: HP per defending figure (damage per kill)
function calcFigureKillDmgDist(numRolls, pFail, defHP) {
  if (numRolls <= 0 || pFail <= 0) return [1];
  const pmf = binomialPMF(numRolls, Math.min(pFail, 1));
  const dist = [0];
  for (let k = 0; k <= numRolls; k++) addDistProbability(dist, k * defHP, pmf[k]);
  return dist;
}

// The mean of a distribution, in the units the distribution is indexed in — the first moment of
// the arrays every combat phase publishes. The combat layer, page panels and matrix workers
// share this function.
function expectedDamage(dist) {
  if (!dist) return 0;
  let ev = 0;
  const offset = distributionOffset(dist);
  for (let d = 0; d < dist.length; d++) ev += (d + offset) * dist[d];
  return ev;
}

// The spread of a distribution about its own mean, in the units the distribution is indexed in.
// `expectedDamage` above is the first moment of the same array; this is the
// second, and it is what the preset corpus asserts beside the mean (F268.3) so that a change of
// *shape* which leaves the mean where it was still fails. Both preset runners — the page's
// `runTests` through `renderDistPanel`, and `tools/preset_checks.js` through the realm — call this
// function rather than restating it, because a second moment computed two ways is a divergence
// waiting to be discovered by a fixture rather than by a test.
//
// Two passes rather than the one-pass E[X^2] - E[X]^2: the one-pass form subtracts two large and
// nearly equal numbers, and a narrow distribution about a large mean loses most of its significant
// digits to that cancellation. The corpus has such fixtures (a certain 30-damage kill has mean 30
// and variance 0), so the stable form is not a precaution here, it is required.
//
// Its first pass is not a third copy of `expectedDamage` and does not call it: the pass validates
// every cell as it accumulates, and it reads a hole as 0 where `expectedDamage` would read `NaN`.
// Deduplicating it would move the validation off the array the mean is actually taken over.
function distributionStdDev(dist) {
  if (!Array.isArray(dist)) {
    throw new Error('distributionStdDev: the distribution is ' + JSON.stringify(dist)
      + ', which is not the array a combat result publishes.');
  }
  const offset = distributionOffset(dist);
  let mass = 0;
  let mean = 0;
  for (let d = 0; d < dist.length; d++) {
    // The raw element, not `dist[d] || 0`: `NaN` is falsy, so the coerced form would quietly read
    // a `NaN` cell as zero and hand back a plausible number for a broken distribution.
    const raw = dist[d];
    const p = (raw === undefined || raw === null) ? 0 : raw;
    if (typeof p !== 'number' || !Number.isFinite(p)) {
      throw new Error(`distributionStdDev: the probability at index ${d} is `
        + `${String(raw)}, which is not a finite number.`);
    }
    // INV-1's other half, and it is not implied by the mass check: [0.875, 0.375, -0.375, 0.125]
    // has mass 1, mean 0 and variance 0, so a distribution carrying a negative probability is
    // otherwise indistinguishable from a deterministic zero (GPT review of F268.3, finding 2). The
    // slack absorbs cancellation only - the largest mass error measured over 7,336 shipped
    // distributions is 4.1e-12.
    if (p < -1e-9 || p > 1 + 1e-9) {
      throw new Error(`distributionStdDev: the probability at index ${d} is ${p}, and INV-1 `
        + 'requires every cell in [0,1].');
    }
    mass += p;
    mean += (d + offset) * p;
  }
  // INV-1. A distribution whose mass is not 1 has a mean and a spread that mean nothing, and the
  // caller is the one place that still knows which distribution it is.
  if (Math.abs(mass - 1) > 1e-9) {
    throw new Error(`distributionStdDev: the distribution carries mass ${mass}, and INV-1 requires `
      + '1 within 1e-9. A phase that cannot fire folds its mass in at 0 rather than dropping it.');
  }
  let variance = 0;
  for (let d = 0; d < dist.length; d++) {
    const deviation = d + offset - mean;
    variance += (dist[d] || 0) * deviation * deviation;
  }
  // Squares of reals, so a negative sum is rounding and nothing else — but only just below zero.
  if (variance < 0) {
    if (variance < -1e-9) {
      throw new Error(`distributionStdDev: the variance came out ${variance}, which is negative by `
        + 'more than rounding can account for.');
    }
    variance = 0;
  }
  return Math.sqrt(variance);
}
