// --- Distributions ---
// The distribution arrays the card publishes and the page, the matrix and the tools read, the
// MoM 1.31 dice the native module weights, and the support-gap error. No DOM dependencies.

// --- MoM 1.31 dice ---
// Every die of the 1.31 attack is `Random(faces)` (131 file 0xFFA8..0x10037). It shifts nine bits
// out of its 32-bit LFSR at DS:0x7846 into a word (0xFFCF..0x10009) and returns that word mod
// faces, plus 1 (0x10022..0x10029). The word is taken uniform over 0..511, so a face's chance is
// the number of words of its residue over 512, and a die whose face count does not divide 512
// favours its low faces: a d10's 1 and 2 are 52/512 each, its other faces 51/512. The native
// module weights its dice so (native/plan.c).
const MOM131_RANDOM_WORDS = 512;

// A support gap preparation reaches: a native record routine's NATIVE_GAP status
// (`dosRoutineStatus`, `dos_native.js`). Only this tagged error is converted to an unsupported
// result; arithmetic and programming faults remain loud.
function combatSupportGap(reason) {
  const error = new Error(reason);
  error.combatSupportGap = true;
  throw error;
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

// The mean of a distribution, in the units the distribution is indexed in — the first moment of
// the arrays every combat phase publishes. The card, page panels and tools share this function.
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
