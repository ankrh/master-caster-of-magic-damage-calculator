# MoM 1.31 sampler measurements

Measurements of the native sampler (`native/sampler.c`, `native/plan_sample.c`) and the matrix
deadline that the code does not state.

## Ranges observed

An audit over 527 MoM 1.31 corpus fixtures and 276 generated custom cases (every supported
request, innate, wizard and bonus group on both sides; special magnitudes 0, 1, 127, 128 and 255;
the numeric boundaries) observed HP up to 597, Extra_Hits up to 498 and Poison batches up to 1143
dice.

## Sampler accuracy

JSF32 matched independent word and die references for four seeds of 4096 draws each. Over 21
inspected binomial tables the largest total-variation error was 7.68e-16 for the table
probabilities and 9.16e-15 after the 53-bit grid. The alias cutoff of eight dice is a starting
value: a three-repeat, 10,000-sample sweep at cutoffs 0, 8 and 16 ranked them differently for
ordinary and Life Steal cells and selected no optimum.

## Matrix deadline

On `c4b42e6` (2026-10-07; Chrome 154.0.8037.98 on an i5-9400F, five workers, one pass) the 60 ms
default stopped no solve: the unenchanted and Haste melee matrices took 2.69 and 2.80 s with no
cell sampled. A 1 ms deadline stopped 100 and 188 solves, the longest after 8.9 and 11.7 ms.
