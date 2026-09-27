<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

<!-- F390, 2026-09-24. Design: Reference docs/Engine port design.md. Entries marked "at cutover"
     describe the calculator after the old derivation is deleted. -->

Document: TESTS.md
Section: 3. citations — appended to the "Only it can fail" bullet
Change: addition
Text:
  Every engine-write site names a routine and an address that the named reconstruction annotates
  for that build.

Document: TESTS.md
Section: 9. modifier-traces (at cutover)
Change: deletion
Text:
- Only it can fail: the hover-chain contract. Source-ordered traces for every calculated stat,
  including the `a:baseCopy` boundary marker over the stat record and its To-Hit/To-Block
  projection; and their presentation in the tooltip and on the per-rider effective-resistance and
  effective-defense chains, each header naming the realm its roll asked.

Document: TESTS.md
Section: 9. modifier-traces — in place of the deleted bullet above
Change: addition
Text:
- Only it can fail: the hover-chain contract. The write log for every calculated stat, in
  execution order, and its presentation in the tooltip and on the per-rider effective-resistance
  and effective-defense chains, each header naming the realm its roll asked.
