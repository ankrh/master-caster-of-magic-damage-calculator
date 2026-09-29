// --- Probability Engine ---
// Pure math functions with no DOM dependencies.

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
  const pmf = new Array(n + 1);
  for (let k = 0; k <= n; k++)
    pmf[k] = binomCoeff(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
  return pmf;
}

// Build the exact block-count PMF for one defense roll. Most engines roll every
// defense die at the same chance. Caster.exe profiles instead carry the shipped
// post-cap rule: dice after capDice use cappedChance.
function defenseBlockPMF(defStr, toBlock) {
  const probability = chance => Math.min(1, Math.max(0, Number(chance) || 0));
  if (!toBlock || typeof toBlock !== 'object') return binomialPMF(defStr, probability(toBlock));
  // DefenseRoll compares Random(100) directly with To Defend. Values above 100
  // therefore block with certainty; values at or below zero never block.
  const chance = probability(toBlock.chance);
  const capDice = Math.max(0, Math.min(defStr, toBlock.capDice));
  const cappedDice = defStr - capDice;
  const ordinary = binomialPMF(capDice, chance);
  if (cappedDice <= 0) return ordinary;
  const capped = binomialPMF(cappedDice,
    Math.min(chance, probability(toBlock.cappedChance)));
  const combined = new Array(defStr + 1).fill(0);
  for (let i = 0; i < ordinary.length; i++) {
    for (let j = 0; j < capped.length; j++) {
      combined[i + j] += ordinary[i] * capped[j];
    }
  }
  return combined;
}

// Compute distribution of surviving hits after Blur filtering.
// h: number of initial hits; blurChance: probability each hit is negated (0.1 or 0.2).
// buggy (v1.31): on success, skip next roll — at most ceil(h / 2) hits are blocked.
// Returns array where dist[s] = P(exactly s hits survive).
function blurSurvivingDist(h, blurChance, buggy) {
  if (!blurChance || h === 0) {
    const d = new Array(h + 1).fill(0); d[h] = 1; return d;
  }
  if (!buggy) {
    return binomialPMF(h, 1 - blurChance);
  }
  // v1.31 bug: success skips next roll. DP on number of hits negated.
  // negated(h) = blurChance * addOne(negated(h-2)) + (1-blurChance) * negated(h-1)
  let prev2 = [1]; // negated(0)
  if (h === 1) return [blurChance, 1 - blurChance]; // [0 survive, 1 survive]
  let prev1 = [1 - blurChance, blurChance]; // negated(1)
  for (let i = 2; i <= h; i++) {
    const newF = new Array(i + 1).fill(0);
    for (let n = 0; n < prev2.length; n++) {
      if (prev2[n] < 1e-15) continue;
      newF[n + 1] += blurChance * prev2[n];
    }
    for (let n = 0; n < prev1.length; n++) {
      if (prev1[n] < 1e-15) continue;
      newF[n] += (1 - blurChance) * prev1[n];
    }
    prev2 = prev1;
    prev1 = newF;
  }
  // prev1 = negated distribution for h hits; convert to surviving
  const survivingDist = new Array(h + 1).fill(0);
  for (let neg = 0; neg < prev1.length; neg++) {
    if (prev1[neg] < 1e-15) continue;
    survivingDist[h - neg] += prev1[neg];
  }
  return survivingDist;
}

function remapDistByMinDamage(dist, minDamage) {
  if (!minDamage) return dist;
  const remapped = new Array(dist.length).fill(0);
  for (let d = 0; d < dist.length; d++) {
    if (dist[d] < 1e-15) continue;
    remapped[Math.min(Math.max(d, minDamage), dist.length - 1)] += dist[d];
  }
  return remapped;
}

// Compute damage distribution for a single figure's attack against a multi-figure target.
// Returns an array where dist[d] = probability of dealing exactly d damage.
// Handles overflow: when a hit kills a figure (damage >= hp), excess hits roll
// against the next figure with fresh defense rolls.
// invulnBonus: Invulnerability reduces incoming damage by this amount per defense roll,
// triggering again on every chained figure's fresh defense roll (default 0).
// blurChance/blurBuggy: Blur pre-defense hit negation (0 = no blur).
// topFigHP: CoM2 only — remaining HP of the wounded top figure. When set and < hp,
// the rollover triggers at topFigHP instead of hp for the first figure only;
// subsequent overflow figures still use full hp.
// minDamageFromHits: optional callback that maps the pre-defense hit count to a minimum
// total damage floor for this single attack (used by Supernatural).
function singleAttackDmgDist(atkStr, toHit, defStr, toBlock, hp, invulnBonus, blurChance, blurBuggy, topFigHP, minDamageFromHits) {
  const hitsPMF = binomialPMF(atkStr, toHit);
  const blocksPMF = defenseBlockPMF(defStr, toBlock);
  const inv = invulnBonus || 0;

  const chainDmg = new Array(atkStr + 1);
  chainDmg[0] = [1];

  for (let e = 1; e <= atkStr; e++) {
    chainDmg[e] = new Array(e + 1).fill(0);
    for (let b = 0; b <= defStr; b++) {
      const net = Math.max(e - b - inv, 0);
      if (net < hp) {
        chainDmg[e][net] += blocksPMF[b];
      } else {
        const excess = net - hp;
        const sub = chainDmg[excess];
        for (let d = 0; d < sub.length; d++) {
          if (sub[d] < 1e-15) continue;
          chainDmg[e][hp + d] += blocksPMF[b] * sub[d];
        }
      }
    }
  }

  // CoM2: if the top figure is wounded (topFigHP < hp), build a first-figure array
  // that uses topFigHP as the rollover threshold; overflow chains into full-HP figures.
  let topDmg = chainDmg;
  if (topFigHP != null && topFigHP < hp) {
    topDmg = new Array(atkStr + 1);
    topDmg[0] = [1];
    for (let e = 1; e <= atkStr; e++) {
      topDmg[e] = new Array(e + 1).fill(0);
      for (let b = 0; b <= defStr; b++) {
        const net = Math.max(e - b - inv, 0);
        if (net < topFigHP) {
          topDmg[e][net] += blocksPMF[b];
        } else {
          const excess = net - topFigHP;
          const sub = chainDmg[excess];
          for (let d = 0; d < sub.length; d++) {
            if (sub[d] < 1e-15) continue;
            topDmg[e][topFigHP + d] += blocksPMF[b] * sub[d];
          }
        }
      }
    }
  }

  const dist = new Array(atkStr + 1).fill(0);
  if (!blurChance) {
    for (let h = 0; h <= atkStr; h++) {
      if (hitsPMF[h] < 1e-15) continue;
      const sub = remapDistByMinDamage(topDmg[h], minDamageFromHits ? minDamageFromHits(h) : 0);
      for (let d = 0; d < sub.length; d++) {
        if (sub[d] < 1e-15) continue;
        dist[d] += hitsPMF[h] * sub[d];
      }
    }
  } else {
    for (let h = 0; h <= atkStr; h++) {
      if (hitsPMF[h] < 1e-15) continue;
      const bFilter = blurSurvivingDist(h, blurChance, blurBuggy);
      const minDamage = minDamageFromHits ? minDamageFromHits(h) : 0;
      for (let s = 0; s < bFilter.length; s++) {
        if (bFilter[s] < 1e-15) continue;
        const sub = remapDistByMinDamage(topDmg[s], minDamage);
        for (let d = 0; d < sub.length; d++) {
          if (sub[d] < 1e-15) continue;
          dist[d] += hitsPMF[h] * bFilter[s] * sub[d];
        }
      }
    }
  }
  return dist;
}

// Convolve two damage distributions. Nothing is truncated inside a combat phase
// (`CLAUDE.md`, *Architecture*), so the result runs to the natural maximum both inputs allow.
function convolveDists(a, b) {
  const result = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    if (a[i] < 1e-15) continue;
    for (let j = 0; j < b.length; j++) {
      if (b[j] < 1e-15) continue;
      result[i + j] += a[i] * b[j];
    }
  }
  return result;
}

// Compute total damage distribution for `atkFigs` figures each attacking with
// `atkStr` strength. Uses exponentiation-by-squaring for efficiency.
// blurChance/blurBuggy: Blur pre-defense hit negation passed to singleAttackDmgDist.
// topFigHP: CoM2 wounded-top-figure rollover threshold (see singleAttackDmgDist).
// minDamageFromHits: optional callback passed through to singleAttackDmgDist.
function calcTotalDamageDist(atkFigs, atkStr, toHit, defStr, toBlock, hp, invulnBonus, blurChance, blurBuggy, topFigHP, minDamageFromHits) {
  const single = singleAttackDmgDist(atkStr, toHit, defStr, toBlock, hp, invulnBonus, blurChance, blurBuggy, topFigHP, minDamageFromHits);

  let result = [1];
  let base = single;
  let n = atkFigs;
  while (n > 0) {
    if (n & 1) result = convolveDists(result, base);
    n >>= 1;
    if (n > 0) base = convolveDists(base, base);
  }
  return result;
}

// Per-figure damage distribution for area damage (no overflow between figures).
// Each target figure independently takes min(hp, max(0, hits - blocks)) damage.
// Unlike singleAttackDmgDist, excess damage beyond hp is lost (not carried to the next figure).
// minDamageFromHits: optional callback that maps the pre-defense hit count to a minimum
// per-target damage floor (still capped by hp).
function areaPerFigureDmgDist(atkStr, toHit, defStr, toBlock, hp, invulnBonus, minDamageFromHits) {
  const hitsPMF = binomialPMF(atkStr, toHit);
  const blocksPMF = defenseBlockPMF(defStr, toBlock);
  const inv = invulnBonus || 0;
  const maxDmg = Math.min(atkStr, hp);
  const dist = new Array(maxDmg + 1).fill(0);
  for (let h = 0; h <= atkStr; h++) {
    if (hitsPMF[h] < 1e-15) continue;
    const minDamage = minDamageFromHits ? minDamageFromHits(h) : 0;
    for (let b = 0; b <= defStr; b++) {
      if (blocksPMF[b] < 1e-15) continue;
      dist[Math.min(hp, Math.max(Math.max(0, h - b - inv), minDamage))] += hitsPMF[h] * blocksPMF[b];
    }
  }
  return dist;
}

// Compute area damage distribution: each of `targetFigs` figures independently
// takes damage from an attack of strength `atkStr`. No overflow between figures.
// Used for Immolation, Fireball, and other area-damage effects.
// topFigHP (optional): remaining HP of the wounded top figure. When supplied and
// less than `hp`, exactly one figure is capped at topFigHP (it cannot take more
// than its current HP) and the remaining targetFigs-1 figures are capped at full hp.
function calcAreaDamageDist(targetFigs, atkStr, toHit, defStr, toBlock, hp, invulnBonus, minDamageFromHits, topFigHP) {
  if (targetFigs <= 0 || atkStr <= 0) return [1];
  const single = areaPerFigureDmgDist(atkStr, toHit, defStr, toBlock, hp, invulnBonus, minDamageFromHits);
  // Number of full-HP figures: all but the wounded top one when topFigHP applies.
  const useTopCap = typeof topFigHP === 'number' && topFigHP < hp;
  let result = useTopCap
    ? areaPerFigureDmgDist(atkStr, toHit, defStr, toBlock, topFigHP, invulnBonus, minDamageFromHits)
    : [1];
  let base = single;
  let n = useTopCap ? targetFigs - 1 : targetFigs;
  while (n > 0) {
    if (n & 1) result = convolveDists(result, base);
    n >>= 1;
    if (n > 0) base = convolveDists(base, base);
  }
  return result;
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

// The closed-form Life Steal drain distribution: N independent d10 rolls, convolved.
// Each attacking figure forces a single d10 roll on the target.
// effective_res = defRes + modifier (modifier is typically negative).
// If roll > effective_res: damage = roll - effective_res.
// If roll ≤ effective_res: no damage.
// Blocked by Death Immunity, Magic Immunity, effective_res ≥ 10 (checked by caller).
// Returns damage distribution array where dist[d] = P(exactly d total damage).
//
// Nothing calls this: every version runs the correlated outcome enumeration in
// `combat_fear_and_touch.js` and derives its displayed marginal from execution.
function calcLifeStealDmgDist(numFigs, defRes, modifier) {
  if (numFigs <= 0) return [1];
  const effRes = defRes + modifier;
  if (effRes >= 10) return [1];

  // Single figure distribution:
  // - for effRes >= 0: P(0) = effRes/10, P(d) = 1/10 for d=1..(10-effRes)
  // - for effRes < 0: every d10 roll deals damage in the range (1-effRes)..(10-effRes)
  const minSingleDmg = Math.max(1 - effRes, 1);
  const maxSingleDmg = 10 - effRes;  // could be >10 if effRes < 0
  const single = new Array(maxSingleDmg + 1).fill(0);
  single[0] = Math.max(0, effRes) / 10;
  for (let d = minSingleDmg; d <= maxSingleDmg; d++) {
    single[d] = 1 / 10;
  }

  // Convolve across all attacking figures
  let result = [1];
  let base = single;
  let n = numFigs;
  while (n > 0) {
    if (n & 1) result = convolveDists(result, base);
    n >>= 1;
    if (n > 0) base = convolveDists(base, base);
  }
  return result;
}

// Persistent Combatheal state used by the modern Life Steal/Bloodsucker model.
// `hp` excludes base bonus HP; HpPerFigure is hp + bonusHp.
function normalizeCombatHealState(state) {
  const totalDamage = Math.max(0, Math.trunc(Number(state.totalDamage) || 0));
  const irrecoverableDamage = Math.min(totalDamage,
    Math.max(0, Math.trunc(Number(state.irrecoverableDamage) || 0)));
  const undeadDamage = Math.min(totalDamage - irrecoverableDamage,
    Math.max(0, Math.trunc(Number(state.undeadDamage) || 0)));
  return {
    figures: Math.max(1, Math.trunc(Number(state.figures) || 1)),
    hp: Math.max(1, Math.trunc(Number(state.hp) || 1)),
    totalDamage,
    irrecoverableDamage,
    undeadDamage,
    bonusHp: Math.min(90, Math.max(0, Math.trunc(Number(state.bonusHp) || 0))),
    noHealing: !!state.noHealing,
    raceNoHeal: !!state.raceNoHeal,
  };
}

function combatHealLivingFigures(state) {
  const hpPerFigure = state.hp + state.bonusHp;
  return state.figures - Math.trunc(state.totalDamage / hpPerFigure);
}

// Exact source-shaped projection of Combatheal(u, amount, overheal, isregen).
// Returns the revised persistent state plus the two user-visible benefits:
// recoverable damage removed and base bonus HP gained per living figure.
function combatHealTransition(inputState, requestedAmount, overheal, isregen) {
  const state = normalizeCombatHealState(inputState);
  let amount = Math.max(0, Math.trunc(Number(requestedAmount) || 0));
  const healable = state.totalDamage - state.irrecoverableDamage;
  if (!overheal && healable < amount) amount = healable;

  let healedDamage = 0;
  const canHealNaturally = !state.noHealing && !state.raceNoHeal;
  if (canHealNaturally || isregen || overheal) {
    const normalDamage = healable - state.undeadDamage;
    const normalHeal = Math.min(normalDamage, amount);
    state.totalDamage -= normalHeal;
    amount -= normalHeal;
    healedDamage += normalHeal;

    const undeadHeal = Math.min(state.undeadDamage, amount);
    state.totalDamage -= undeadHeal;
    state.undeadDamage -= undeadHeal;
    amount -= undeadHeal;
    healedDamage += undeadHeal;
  }

  let bonusHpGain = 0;
  let bonusHpBenefit = 0;
  if (overheal) {
    const livingFigures = combatHealLivingFigures(state);
    // ApplyAttack can call Life Steal only for a living attacker. Keep the helper
    // total for defensive direct callers without inventing a division-by-zero result.
    if (livingFigures > 0) {
      const deadFigures = state.figures - livingFigures;
      bonusHpGain = Math.trunc(amount / livingFigures);
      if (state.bonusHp + bonusHpGain > 90) bonusHpGain = 90 - state.bonusHp;
      state.bonusHp += bonusHpGain;
      bonusHpBenefit = bonusHpGain * livingFigures;
      const deadAdjustment = bonusHpGain * deadFigures;
      if (!canHealNaturally) state.irrecoverableDamage += deadAdjustment;
      state.totalDamage += deadAdjustment;
    }
  }

  return { state, healedDamage, bonusHpGain, bonusHpBenefit };
}

// Which of the two combat-heal records a state is. `normalizeDosCombatHealState` stamps
// `engine: 'dos'` and nothing else writes the tag, so this file owns the question; every
// reader that has to pick between the DOS and Caster record asks it here.
function isDosCombatHealState(state) {
  return !!(state && state.engine === 'dos');
}

function combatHealStateKey(state) {
  if (isMoM131CellState(state)) return mom131CellStateKey(state);
  if (isDosCombatHealState(state)) {
    return ['dos', state.version, state.figures, state.baseHp, state.extraHits,
      state.currentFigures, state.frontFigureDamage, state.regularDamage,
      state.undeadDamage, state.irreversibleDamage].join(',');
  }
  return [state.figures, state.hp, state.totalDamage, state.irrecoverableDamage,
    state.undeadDamage, state.bonusHp, state.noHealing ? 1 : 0,
    state.raceNoHeal ? 1 : 0].join(',');
}

function dosUint8(value) {
  return Math.trunc(Number(value) || 0) & 0xff;
}

function dosInt8(value) {
  const byte = dosUint8(value);
  return byte >= 0x80 ? byte - 0x100 : byte;
}

function dosInt16(value) {
  const word = Math.trunc(Number(value) || 0) & 0xffff;
  return word >= 0x8000 ? word - 0x10000 : word;
}

function dosCombatHits(state) {
  return dosUint8(state.baseHp + state.extraHits);
}

function normalizeDosCombatHealState(input) {
  // The version selects the Extra Hits ceiling (CoM 1's 90 against CP 1.60's 255), so it is a
  // stat input, not a label. Every caller reaches here through `usesDosCombatHealing(version)`
  // or re-normalizes a record that already carries one. A MoM 1.31 cell carries its battle
  // record instead (`mom131CellState`).
  const version = input.version;
  if (!ENGINE_VERSIONS.includes(version)) {
    throw new Error(
      `normalizeDosCombatHealState: version '${version}' is not one of `
      + `${ENGINE_VERSIONS.join(', ')}; the Extra Hits ceiling cannot be chosen without it.`);
  }
  if (isMoM131Version(version)) {
    throw new Error('normalizeDosCombatHealState: a MoM 1.31 cell carries its battle record '
      + '(`mom131CellState`), not this healing record.');
  }
  const figures = Math.min(255, Math.max(1, Math.trunc(Number(input.figures) || 1)));
  const baseHp = Math.max(1, Math.trunc(Number(input.baseHp ?? input.hp) || 1));
  const extraCap = isCoM1Version(version) ? 90 : 255;
  const extraHits = Math.min(extraCap,
    Math.max(0, Math.trunc(Number(input.extraHits ?? input.bonusHp) || 0)));
  const hits = dosCombatHits({ baseHp, extraHits });
  const suppliedCategoryTotal = input.regularDamage == null ? null
    : Math.min(255, Math.max(0, Math.trunc(Number(input.regularDamage) || 0)))
      + Math.min(255, Math.max(0, Math.trunc(Number(input.undeadDamage) || 0)))
      + Math.min(255, Math.max(0, Math.trunc(Number(input.irreversibleDamage) || 0)));
  const totalDamage = suppliedCategoryTotal == null
    ? Math.max(0, Math.trunc(Number(input.totalDamage) || 0))
    : suppliedCategoryTotal;
  const irreversibleDamage = Math.min(255, totalDamage,
    Math.max(0, Math.trunc(Number(input.irreversibleDamage
      ?? input.irrecoverableDamage) || 0)));
  const undeadDamage = Math.min(255, totalDamage - irreversibleDamage,
    Math.max(0, Math.trunc(Number(input.undeadDamage) || 0)));
  const regularDamage = input.regularDamage == null
    ? Math.min(255, totalDamage - irreversibleDamage - undeadDamage)
    : Math.min(255, Math.max(0, Math.trunc(Number(input.regularDamage) || 0)));
  const currentFigures = input.currentFigures == null
    ? Math.max(0, figures - (hits > 0 ? Math.floor(totalDamage / hits) : figures))
    : Math.min(255, Math.max(0, Math.trunc(Number(input.currentFigures) || 0)));
  const frontFigureDamage = input.frontFigureDamage == null
    ? (currentFigures > 0 && hits > 0 ? dosUint8(totalDamage % hits) : 0)
    : dosUint8(input.frontFigureDamage);
  return { engine: 'dos', version, figures, baseHp, extraHits,
    currentFigures, frontFigureDamage, regularDamage, undeadDamage,
    irreversibleDamage };
}

function dosCombatHealLivingFigures(state) {
  return normalizeDosCombatHealState(state).currentFigures;
}

function dosCombatHealRemainingHp(state) {
  const s = normalizeDosCombatHealState(state);
  return Math.max(0, s.currentFigures * dosCombatHits(s)
    - s.frontFigureDamage);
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
// table of the port's heals (`dosLifeStealHealTable`, `dos_run.js`). The figures and hit points a
// call sees are the record with the pending damage taken off: `Cur_Figures - (damage + front) /
// hits`, the arithmetic `BU_AttackTarget` makes for a call's figures (131:0x995CA, 0x9979C) and
// `BU_ApplyDamage` makes when the damage lands (131:0x8747E..0x87500).
const MOM131_CELL_RECORD_FIELDS = Object.freeze(['damage', 'front_figure_damage', 'Cur_Figures',
  'Extra_Hits', 'hits']);

function isMoM131CellState(state) {
  return !!(state && state.engine === 'mom131');
}

// The record's identity: the table of heals is keyed by it.
function mom131RecordKey(record) {
  return [...record.damage, record.front_figure_damage, record.Cur_Figures, record.Extra_Hits,
    record.hits].join(',');
}

function mom131CellState(record, pending, heals) {
  const ints = [...record.damage, record.front_figure_damage, record.Cur_Figures,
    record.Extra_Hits, record.hits, ...pending];
  if (record.damage.length !== 3 || pending.length !== 3 || !ints.every(Number.isInteger)
      || pending.some(value => value < 0) || !(record.hits > 0)) {
    throw new Error(`mom131CellState: the record ${JSON.stringify(record)} with pending damage `
      + `${JSON.stringify(pending)} is not a battle record the combat readers can divide by.`);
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
  // A record left with no figure standing was set aside by an earlier application's elimination
  // tail (`mom131CellApplyDamage`), and `BU_ApplyDamage` returns for a unit whose `status` is not
  // active (131:0x873CE): the pending damage never reaches it.
  if (record.Cur_Figures <= 0) return { ...record, damage: record.damage.slice() };
  const damage = record.damage.map((kind, i) => (kind + pending[i] > 200 ? 200
    : kind + pending[i]));
  let Cur_Figures = record.Cur_Figures;
  let front_figure_damage = record.front_figure_damage;
  let total = pending[0] + pending[1] + pending[2];
  if (total > 0) {
    total += front_figure_damage;
    Cur_Figures -= Math.min(Cur_Figures, Math.trunc(total / record.hits));
    front_figure_damage = total % record.hits;
  }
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

function mom131CellAlive(state) {
  return mom131CellApplied(state).Cur_Figures;
}

function mom131CellRemainingHp(state) {
  const applied = mom131CellApplied(state);
  return Math.max(0, applied.Cur_Figures * applied.hits - applied.front_figure_damage);
}

// One `Battle_Unit_Heal(attacker, amount, 1)` on the cell's record, read from the side's table
// of the port's heals. The healed damage is the hit points the cell gains, and the Extra Hits
// gain is the record's; the pending damage is untouched.
function mom131CellLifeStealHeal(state, amount) {
  const table = state.heals;
  if (!table) {
    throw new Error('mom131CellLifeStealHeal: the side heals, and its view carries no table of '
      + 'the port\'s heals (`dosLifeStealHealTable`).');
  }
  const successors = table.next[mom131RecordKey(state.record)];
  const key = successors && successors[amount];
  if (key === undefined) {
    throw new Error(`mom131CellLifeStealHeal: the table of heals holds no heal of ${amount} `
      + `from the record ${mom131RecordKey(state.record)}; it covers ${table.amounts + 1} `
      + `amounts over ${table.depth} heals.`);
  }
  const healed = mom131CellState(table.records[key], state.pending, table);
  const healedDamage = mom131CellRemainingHp(healed) - mom131CellRemainingHp(state);
  const bonusHpGain = healed.record.Extra_Hits - state.record.Extra_Hits;
  if (healedDamage < 0 || bonusHpGain < 0) {
    throw new Error(`mom131CellLifeStealHeal: a heal of ${amount} takes the record from `
      + `${mom131RecordKey(state.record)} to ${key}, which loses hit points or Extra Hits.`);
  }
  return { state: healed, healedDamage, bonusHpGain, bonusHpBenefit: 0 };
}

function dosLifeStealHealTransition(inputState, requestedAmount) {
  const state = normalizeDosCombatHealState(inputState);
  const oldRemaining = dosCombatHealRemainingHp(state);
  const oldExtraHits = state.extraHits;
  const healing = Math.max(0, Math.trunc(Number(requestedAmount) || 0));

  let remainder = healing;
  const regular = Math.min(state.regularDamage, remainder);
  state.regularDamage -= regular;
  remainder -= regular;
  const undeath = Math.min(state.undeadDamage, remainder);
  state.undeadDamage -= undeath;

  // Battle_Unit_Heal subtracts the low byte and tests the stored byte as signed.
  let storedFront = ((state.frontFigureDamage - (healing & 0xff)) & 0xff);
  if (storedFront >= 0x80) storedFront -= 0x100;
  state.frontFigureDamage = storedFront < 0 ? 0 : storedFront;
  // The local is initialized to zero and is populated only by the signed-negative
  // front-damage arm. A nonnegative byte stays in the record but cannot create
  // Extra Hits merely because its value exceeds Max Figures.
  let top = storedFront < 0 ? storedFront : 0;
  const hits = dosCombatHits(state);
  const signedHits = dosInt8(hits);
  const irreversibleFigures = isMoMCPVersion(state.version)
    ? (hits > 0 ? Math.floor(dosUint8(state.irreversibleDamage) / hits) : 0) : 0;
  const effectiveMax = dosUint8(state.figures - irreversibleFigures);
  while (top < 0) {
    const canRestore = isMoMCPVersion(state.version)
      ? dosInt8(effectiveMax) > dosInt8(state.currentFigures)
      : dosInt8(state.figures) > dosInt8(state.currentFigures);
    if (!canRestore) break;
    state.currentFigures = dosUint8(state.currentFigures + 1);
    top += signedHits;
  }
  if (top > 0) {
    state.frontFigureDamage = top & 0xff;
    top &= 0xff00;
  }
  top = Math.abs(top);

  let extraHitsGain = 0;
  if (isMoMCPVersion(state.version)) {
    const signedEffectiveMax = dosInt8(effectiveMax);
    const signedTopLow = dosInt8(top);
    if (signedEffectiveMax <= signedTopLow && effectiveMax !== 0) {
      extraHitsGain = Math.floor(top / effectiveMax) & 0xff;
      state.extraHits = (state.extraHits + extraHitsGain) & 0xff;
      let irreversible = (extraHitsGain * irreversibleFigures
        + dosUint8(state.irreversibleDamage)) & 0xffff;
      if (dosInt16(irreversible) > 200) irreversible = (irreversible & 0xff00) | 200;
      state.irreversibleDamage = irreversible & 0xff;
    }
  } else if (dosInt8(state.figures) <= top && dosInt8(state.figures) !== 0) {
    // CoM 1, the one other build this record serves.
    extraHitsGain = Math.trunc(top / dosInt8(state.figures));
    state.extraHits = Math.min(90, state.extraHits + extraHitsGain);
    extraHitsGain = state.extraHits - oldExtraHits;
  }

  const normalized = normalizeDosCombatHealState(state);
  return {
    state: normalized,
    healedDamage: Math.max(0, dosCombatHealRemainingHp(normalized) - oldRemaining),
    bonusHpGain: Math.max(0, extraHitsGain),
    bonusHpBenefit: 0,
  };
}

// Life Steal's heal, one `Battle_Unit_Heal` call per attacking figure's roll, over the roll's
// ten faces. A MoM 1.31 cell heals through the port (`mom131CellLifeStealHeal`) and weighs each
// face as 1.31's `Random` does (`mom131RandomFaceChance`); CP 1.60 and CoM 1 heal through the
// transcription above, their faces uniform.
function calcDosLifeStealHealOutcomes(numFigs, defRes, modifier, inputState) {
  let paths = new Map();
  const mom131 = isMoM131CellState(inputState);
  const initial = mom131 ? inputState : normalizeDosCombatHealState(inputState);
  const heal = mom131 ? mom131CellLifeStealHeal : dosLifeStealHealTransition;
  paths.set(`${combatHealStateKey(initial)}|0|0|0`, {
    probability: 1, state: initial, rawDrain: 0, healedDamage: 0,
    bonusHpGain: 0, bonusHpBenefit: 0,
  });
  const effRes = defRes + modifier;
  for (let figure = 0; figure < Math.max(0, numFigs); figure++) {
    const next = new Map();
    for (const path of paths.values()) {
      for (let roll = 1; roll <= 10; roll++) {
        const raw = Math.max(0, roll - effRes);
        const healed = heal(path.state, raw);
        const value = {
          probability: path.probability * (mom131 ? mom131RandomFaceChance(roll, 10) : 1 / 10),
          state: healed.state,
          rawDrain: path.rawDrain + raw,
          healedDamage: path.healedDamage + healed.healedDamage,
          bonusHpGain: path.bonusHpGain + healed.bonusHpGain,
          bonusHpBenefit: 0,
        };
        const key = `${combatHealStateKey(value.state)}|${value.rawDrain}|${value.healedDamage}|${value.bonusHpGain}`;
        const old = next.get(key);
        if (old) old.probability += value.probability;
        else next.set(key, value);
      }
    }
    paths = next;
  }
  return [...paths.values()];
}

// One Combatheal call is made immediately for every eligible modern Life Steal
// resistance roll. Preserve the roll order so integer overheal conversion and the
// 90-point base-bonus cap are exact rather than applying Combatheal once to an EV/sum.
function calcLifeStealCombatHealOutcomes(numFigs, defRes, modifier, inputState) {
  let paths = new Map();
  const initial = normalizeCombatHealState(inputState);
  paths.set(`${combatHealStateKey(initial)}|0|0|0`, {
    probability: 1, state: initial, rawDrain: 0, healedDamage: 0,
    bonusHpGain: 0, bonusHpBenefit: 0,
  });
  const effRes = defRes + modifier;
  for (let figure = 0; figure < Math.max(0, numFigs); figure++) {
    const next = new Map();
    for (const path of paths.values()) {
      for (let roll = 1; roll <= 10; roll++) {
        const raw = Math.max(0, roll - effRes);
        const healed = combatHealTransition(path.state, raw, true, false);
        const value = {
          probability: path.probability / 10,
          state: healed.state,
          rawDrain: path.rawDrain + raw,
          healedDamage: path.healedDamage + healed.healedDamage,
          bonusHpGain: path.bonusHpGain + healed.bonusHpGain,
          bonusHpBenefit: path.bonusHpBenefit + healed.bonusHpBenefit,
        };
        const key = `${combatHealStateKey(value.state)}|${value.rawDrain}|${value.healedDamage}|${value.bonusHpGain}|${value.bonusHpBenefit}`;
        const old = next.get(key);
        if (old) old.probability += value.probability;
        else next.set(key, value);
      }
    }
    paths = next;
  }
  return [...paths.values()];
}

function outcomeMetricDist(outcomes, key) {
  let max = 0;
  for (const outcome of outcomes) max = Math.max(max, outcome[key] || 0);
  const dist = new Array(max + 1).fill(0);
  for (const outcome of outcomes) dist[outcome[key] || 0] += outcome.probability;
  return dist;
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
  const dist = new Array(numRolls * defHP + 1).fill(0);
  for (let k = 0; k <= numRolls; k++) dist[k * defHP] += pmf[k];
  return dist;
}

// A Destruction success writes a flat 150 into the irrecoverable bucket, and it writes it by
// **assignment**: `Result.field_00 := 150` at `Combat.ApplyAttack.pas:523`, not `Inc`. Every
// irrecoverable HP the Exorcise/Dispel Evil and Stoning Touch blocks accumulated earlier in the
// same ApplyAttack is therefore discarded, and only the rolls made by figures *after* the last
// successful Destruction survive alongside the 150.
const DESTRUCTION_PAYLOAD = 150;

// Cross product of one Binomial(n, p) per entry of `probs`, as paths carrying a count vector.
function crossBinomialPaths(n, probs) {
  let paths = [{ probability: 1, counts: [] }];
  for (const p of probs) {
    const pmf = binomialPMF(Math.max(0, n), Math.min(Math.max(p, 0), 1));
    const next = [];
    for (const path of paths) {
      for (let k = 0; k < pmf.length; k++) {
        if (pmf[k] < 1e-15) continue;
        next.push({ probability: path.probability * pmf[k], counts: [...path.counts, k] });
      }
    }
    paths = next;
  }
  return paths;
}

// The joint distribution of the irrecoverable-bucket riders for one ApplyAttack, when
// Destruction is among them. The per-figure loop runs Exorcise/Dispel Evil, then Stoning Touch,
// then Destruction, so the last successful Destruction at figure k discards everything figures
// 1..k contributed and the figures after k accumulate on top of the 150.
// `keys`/`probs` are the surviving irrecoverable riders in engine order; the returned `values`
// map is keyed by rider id and denominated in HP.
function calcIrrecoverableRiderOutcomes(atkFigs, keys, probs, destructionFail, targetHP) {
  const figures = Math.max(0, atkFigs);
  const pDestruction = Math.min(Math.max(destructionFail, 0), 1);
  const out = [];
  const emit = (weight, survivingFigures, destroyed) => {
    if (weight < 1e-15) return;
    for (const path of crossBinomialPaths(survivingFigures, probs)) {
      const probability = weight * path.probability;
      if (probability < 1e-15) continue;
      const values = { destruction: destroyed ? DESTRUCTION_PAYLOAD : 0 };
      keys.forEach((key, index) => { values[key] = path.counts[index] * targetHP; });
      out.push({ probability, values });
    }
  };
  emit(Math.pow(1 - pDestruction, figures), figures, false);
  for (let after = 0; after < figures; after++) {
    emit(pDestruction * Math.pow(1 - pDestruction, after), after, true);
  }
  return out;
}

// The mean of a distribution, in the units the distribution is indexed in — the first moment of
// the arrays every combat phase publishes. This is the one home for it in the page's scope
// (F269.3): the combat layer, the page's panels and the matrix's main thread all call this rather
// than restating the loop. The one restatement that remains is inside `MATRIX_WORKER_HANDLER`
// (`ui_matrix.js`). The worker does import this file, so that copy is not technically forced; it
// stands because F269.3 drew its boundary at page scope and left the blob's own text alone.
function expectedDamage(dist) {
  if (!dist) return 0;
  let ev = 0;
  for (let d = 0; d < dist.length; d++) ev += d * dist[d];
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
    mean += d * p;
  }
  // INV-1. A distribution whose mass is not 1 has a mean and a spread that mean nothing, and the
  // caller is the one place that still knows which distribution it is.
  if (Math.abs(mass - 1) > 1e-9) {
    throw new Error(`distributionStdDev: the distribution carries mass ${mass}, and INV-1 requires `
      + '1 within 1e-9. A phase that cannot fire folds its mass in at 0 rather than dropping it.');
  }
  let variance = 0;
  for (let d = 0; d < dist.length; d++) {
    const deviation = d - mean;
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
