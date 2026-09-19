# Version-gating census: ability and enchantment reads in the computation layer

First measured 2026-08-23 at `f19f865`; re-measured 2026-08-23 after the gating mechanism landed,
and again 2026-08-25 by a checked-in tool. Method and findings. F130 is retired
([HISTORY.md](../Calculator/HISTORY.md)); what is still live is
[F159 and F180](../Calculator/BACKLOG.md).

**The instrumentation is `tools/ability_read_census.js` from 2026-08-25 on.** The first two rounds
rebuilt it ad hoc and discarded it, so their site totals could not be re-derived — and they cannot
be: replaying the checked-in site definition (the same four read forms this document names) against
`1d9ff65` and `a5079a0`, the commits the **399** describes, gives **392**. Treat 399 as unreproducible
rather than as a measurement of a wider tree. The mirror-image sweep this document called missing was
`tools/narrow_control_scope_sweep.js`, also from 2026-08-25, **deleted 2026-09-19** — see the
retirement note below.

## Retired 2026-09-19: both INV-2 sweeps

`tools/hidden_control_leak_sweep.js` and `tools/narrow_control_scope_sweep.js` were deleted on the
user's instruction. Each ran over five minutes, and neither was named by `TESTS.md`. What each
carried, and what carries it now, because losing coverage silently is not allowed:

| Retired | The claim it carried | What carries it now |
|---|---|---|
| `hidden_control_leak_sweep.js`, **derive** tier | INV-2 on raw derivation inputs: a version-hidden control cannot move the derived stat record | `tools/unit_checks/hidden_control_gating.js`, a named family in `TESTS.md` entry 2, run by `npm test`. It is the same hidden (source, calcKey, version) pairs over the same shapes at ~8s, **and adds one combat shape the sweep never built** (F168) |
| `hidden_control_leak_sweep.js`, **combat** tier | a combat-side read of the `abilities` echo that writes no stat, over the sweep's dozens of exchanges per pair | **Nothing, fully.** The named family carries one combat exchange per pair rather than dozens. This is a real reduction and is stated rather than glossed |
| `narrow_control_scope_sweep.js` | INV-2's *other* direction: a gate **narrower** than the effect, suppressing a key in a version that has it | **Nothing.** No suite probes this direction. It is the direction this document's Method section already records as undetectable by the census itself, and it is undetected again |

The numbers this document reports from both sweeps stand as measurements taken when they ran; they
are history, not a claim that the instrument is still available to reproduce them.

`SPEC.md`, *Versions*, invariant 4 requires an effect a version lacks to be inert in the result.
`tests/version-gating.spec.js` asserts the UI half. This census measures the computation half.

## Method

Syntax cannot answer the question: most gating here is **transitive** — an early-return guard at the
top of the enclosing function, a caller that only runs on one engine path, or
`filterStepsToVersionScope` dropping the step before it executes. So the census is executed, not read.

Every ability/enchantment read in `combat*.js`, `stats.js`, `stats_identity.js` and
`stats_sequence.js` is rewritten to `__REC(idx, <key>, <expression>)` — 392 sites, covering
`hasAbil`, `abilVal`, `abilDefined`, `X.abilities.key` and bare `abilities.key`, with comments and
strings masked (the first two rounds reported 399 for the same four forms; see above). The `<key>`
argument is what makes a dynamic-key site attributable, and it is why the record is per key rather
than per site. Each of the 485 (calcKey, version) pairs whose every naming control is hidden was then
derived and resolved over the sweep's shapes, recording which sites fire. Each firing site was then
suppressed individually to separate "executes out of scope" from "changes a number".

**Limitation, and it is the load-bearing one.** Shapes are hand-written, so "never fires" means
"not in these 24 derivation shapes and 32 exchanges", and — more consequentially — "does not move
a number" means "moves none of the six numbers these shapes produce". A branch no shape reaches is
invisible. The re-measurement below found **seven** effects the sweep called inert that move a
number under a shape it does not build; the shapes' defender is never Fantastic Death/Chaos, never
carries Weapon Immunity, and the attacker never carries Illusion or a touch attack, so every
effect keyed to one of those was scored inert by construction.

**Second limitation, closed 2026-08-25 (F158): three sites read their key dynamically.** A source
scan attributes them to no key, so the first two rounds counted them in the site total and listed
them in no group — and one of them was leaking the whole time. `tools/ability_read_census.js` now
records the key at call time, so all three are attributed:

| Site | Form | Keys it receives |
|---|---|---|
| `combat_abilities.js` `auraValue` | `abilVal(abilities, key, 0)` | `divineBarrierAura`, `guidingBeaconAura`, `leadershipAura`, `prayermasterAura`, `soulLinkerAura` |
| `combat_effects.js` `applyWarlordTouchFlagPlacement` | `abilDefined(unit.abilities, key)` | the six riders Warlord places: `deathTouch`, `destruction`, `exorcise`, `lifeSteal`, `poison`, `stoningTouch` |
| `combat_phases.js` `placedTouchValue` | `abilDefined(self.abilities, key)` | all seven, `dispelEvil` included — it reaches the MoM builds and no others |

Run of 2026-08-25 against the post-F158 tree: **392 read sites**, 389 with a literal key, **3**
taking their key from a variable, **3 of 3 attributed at runtime, 0 attributed to no key**. 40 sites
no shape reached, and 204 distinct keys read.

## Groups

| Group | Meaning | Sites |
|---|---|---|
| A | version-scoped key, no effective version test — fires in every version where the key does not exist | 38 |
| B | version-scoped key, a test exists but is wider than the control's scope | 4 |
| C | version-scoped key, never fires outside its scope | 143 |
| D | key whose control exists in all five versions | 178 sites / 68 keys |

Of the 42 (A)+(B) sites, **8 moved one of the numbers these shapes produce**:
`combat_special_attacks.js:507` and `stats.js:704` (`rulerOfUnderworld`),
`combat_special_attacks.js:559` (`rage`), `combat_effects.js:311` (`bloodLust`),
`combat_phases.js:442`/`443` (`eldritchWeapon`) and `combat_phases.js:444`/`445` (`mysticSurge`).
The first pass recorded that the other 34 "fire but their value is discarded downstream"; the
re-measurement below shows that is **wrong for at least four of them**, and that the group is 36
sites rather than 34.

All four (B) sites are **wider**, none narrower. This census cannot detect a narrower test — one
suppressing a key in a version that has it — because it probes out-of-scope pairs only.

**The mirror-image sweep existed from F158 until 2026-09-19, when it was deleted** (see the
retirement note near the top: nothing carries its direction now). It asked the
complementary question of every key the UI offers in two or more versions: does setting it move a
number in each version whose control is *visible*? First run, 2026-08-25, over 108 such keys, 435
visible (calcKey, version) pairs and 21696 exchanges:

```
keys live in every visible version:                                62
keys inert in every visible version (shape gap, not a gate):       36
keys live in some visible versions and silent in others:           10
  of those, a scope table already names the key:                    5
unexplained splits:                                                 5
```

The five unexplained are `bless`, `ccFireBreath`, `destruction`, `immolation` and `supernatural`;
their triage is [F180](../Calculator/BACKLOG.md). A split is not by itself a defect — the engines
may really differ — but nothing in the repo says so for these five, which is the same gap F159
records for the all-version keys, seen from the other side. `destruction` is the sharpest: its
control has no version restriction at all, while its effect moves a number only in CoM2 and
Warlord, which is what its own tooltip says.

`combat_effects.js:904` (`spiritLink`) is a **negated** read, `!hasAbil(...)`. A mechanical gate
there inverts the condition instead of making it inert — and it is the one site the re-measurement
found leaking in the way that warning predicted.

## The DOS engines repurpose enchantment bits across versions

`DOS reconstructed/R6.1a.evidence.md` compares the MoM and CoM 1 enchantment dispatch tables. The
same bit carries a different enchantment per engine:

| Bit | MoM | CoM 1 |
|---|---|---|
| `0x00200000` | Eldritch Weapon (`0x8F675`) | Mystic Surge (`0x8F5FF`, `0x8F795`) |
| `0x00000004` | Berserk (`0x8F832`) | Blood Lust (`0x8F491`) |
| `0x00000010` | Black Channels (`0x8F3FA`) | Animated (`0x8F4D0`) |
| `0x00000800` | Stone Skin (`0x8F4FB`) | Focus Magic (`0x8F7E6`) |
| `0x08000000` | Giant Strength (`0x8F5F4`) | Orihalcon (`0x8F853`) |

This explains the shape of group (A): the pairs appearing there — `eldritchWeapon`/`mysticSurge`,
`berserk`/`bloodLust`, `blackChannels`/`animated`, `stoneSkin`/`focusMagic` — are exactly the
repurposed bits. The calculator models one shared bit as two differently-named controls, each
visible in the versions that use that name, and each read reaching the effect under its own name.

It also resolves an apparent contradiction. `R6.2c.evidence.md` lists an "Eldritch Weapon To Block
reduction" at `0x99EEF` in **com1** as well as both MoM builds, which looks like evidence that CoM 1
has Eldritch Weapon. It does not: the label is inherited from the MoM reconstruction of the same
address, and in CoM 1 that code reads the bit that now means Mystic Surge. CoM 1's −10pp To Block is
real and the calculator already produces it through `mysticSurge`; `eldritchWeapon` firing there is
a duplicate path.

**Consequence for gating.** Gating each read to the versions in which *its control* names that bit
reproduces the engine, and the citation for such a gate is the bit map above — not the control's
`subgroup`, which states visibility only (`steps.js:41`).

## Keys whose control exists in all five versions but whose step scope is narrower

Five keys where `STEP_VERSION_SCOPES` is narrower than the control's five-version visibility. All
five were checked against sources; **none is a contradiction**. A step is not the only place an
effect can be implemented, so "no step in version X" does not mean "absent in version X".

| Key | Step scope | Resolution |
|---|---|---|
| `animated` | `c:animated` CoM+ | Correct. The CoM+ stat write is a step; MoM's Animate Dead is the undead conversion and its immunities, applied in resolution (`combat_effects.js:57`, `:79`). The def tooltip states the MoM 1.31 and 1.60 behavior explicitly. |
| `combatSummoned` | `a:combatSummoned` modern | Correct. It is an encounter condition, not an enchantment. CoM 1's summon branch is `stats_identity.js:138`, outside a step. |
| `eternalNight` | Warlord + CoM+ steps | Correct. In MoM and CoM 1 it acts as Darkness, read at `stats.js:397` into the darkness path; the steps cover the Warlord poor-vision and CoM+ resistance writes. |
| `raiseDead` | `training:raiseDead` CoM 1; `buffs:raiseDead:cast` and `c:noHealConversion` modern | Correct. Each family writes at its own rank: CoM 1's resurrection writes the race directly, and the modern builds carry `EncNoHeal` from the cast step to the conversion. MoM is the only unrecorded family, and not because the enchantment is inert there - no 131/160 writer or admission has been located (census `G-RD`, C05.d.D), so there is nothing yet to scope a step to. |
| `trueSight` | `d:trueSight` Warlord | Correct. True Sight grants Illusion Immunity in all five versions (`stats_identity.js:377`, `stats.js:1118`, both ungated); the step is only Warlord's +5% ranged To Hit, already gated at `stats.js:699`. |

Of the remaining 63 all-five keys, 20 have a `STEP_VERSION_SCOPES` entry covering all five versions.
**43 have no entry at all**, so nothing in the repo states that their implementation is identical
across engines. Several demonstrably are not identical in their numbers even though their presence
is cross-version — `weaponImmunity`'s bonus is per engine right at `combat_special_attacks.js:526`
(MoM raises to 10, CoM 1 +8, CoM2 +8, Warlord +10), and `lifeSteal`, `bless`, `blur`, `haste`,
`immolation` and `fear` are in the same position.

## The sweep understated, and was corrected

`tools/hidden_control_leak_sweep.js` set the probed key on the **attacker only**. `rage` scales with
figures already lost, and in these shapes the counter-attacking defender loses figures first, so a
Warlord-only control moved four versions' numbers without being reported. The tool now probes both
sides one at a time. Re-run 2026-08-23:

```
hidden (calcKey, version) pairs: 485
pairs moving a derived stat: 1        (com_6.08 rulerOfUnderworld)
exchanges compared: 17120             (was 8560)
pairs moving a resolveCombat number: 14   (was 10)
```

The four added are `rage` in `mom_1.31`, `mom_cp_1.60.00`, `com_6.08` and `com2_1.05.11`. Nothing
else appeared, so the corrected tool and the instrumentation agree exactly.

## Outcome

All 14 that the sweep can see are closed, and it still reports 0 and 0 after this round's three
further gates. That is not "no leaks remain" — see the limitation above and the seven below.
`COMBAT_VERSION_SCOPES` (`Calculator/steps.js`) now carries resolution-time
scope the way `STEP_VERSION_SCOPES` carries step scope, keyed `resolution:<formula id>` and
asserted against each formula's `PROVENANCE versions=` by `tools/unit_checks/version_scope.js`.
The eight reads are gated through `combatEffectInVersion`. Re-run after the gates:

```
pairs moving a derived stat: 0
pairs moving a resolveCombat number: 0
```

Two anchors were authored for it, because neither effect had one:

| Formula | Versions | Cited span | Claim |
|---|---|---|---|
| `eldritchWeaponEligibility` | `mom_1.31`, `mom_cp_1.60.00` | `DOS reconstructed/unitcalc.c` 838-846 | The MoM `UE_ELDRITCH_WEAPON` block: gate on bit `0x00200000`, melee and conditional ranged attribute writes, `Weapon_Plus1` floor. CoM 1's block for the same bit is Mystic Surge's, at `unitcalc.c:1067`. |
| `rulerOfUnderworldEligibility` | `com2_1.05.11`, `com2_warlord_1.5.12.9` | `Caster binary/Units.RecalculateUnits.pas` 1512-1517 and 621-625 | King of Underworld derives the aggregate Wraith Form flag during combat for a valid owner (`$0059EA93..$0059EB4D`), and a rival's copy suppresses only the calculated-layer `EncMagic` assignment (`$00598EA7..$00598ED9`). |

## Re-measurement, and the enumeration the first pass never wrote down

The instrumentation was rebuilt and re-run against the post-mechanism tree. It reported the same
**399 sites** as the first pass and **178 sites over 68 keys** whose control exists in all five
versions, and was read at the time as confirming the site definition. The checked-in tool gives
**392** for those same commits (see above), so the agreement was between two discarded builds of
one instrument, not a reproduction. It
finds **36** sites firing outside their key's scope where the first pass recorded 34; running it
against `413b7aa`, the commit the 34 describes, also gives 36, so the two extra are a counting
difference in the first pass, not later drift. The first pass listed none of them by file and
line, which is why this section exists.

Three were closed by gates in this round, leaving **32**:

| Site | Key | Versions it fires in out of scope | What happens to the value |
|---|---|---|---|
| `combat_abilities.js:887` | `innerPower` | CoM 1, both MoM | step |
| `combat_abilities.js:902` | `mislead` | CoM 1, both MoM | step |
| `combat_abilities.js:923` | `stoneSkin` | CoM 1, CoM2, Warlord | step |
| `combat_abilities.js:943` | `metalFires` | CoM 1, CoM2, Warlord | step |
| `combat_abilities.js:1035` | `blackChannels` | CoM 1, CoM2, Warlord | step |
| `combat_abilities.js:1095` | `survivalInstinct` | both MoM | step |
| `combat_abilities.js:1107` | `guardian` | both MoM | step |
| `combat_abilities.js:1137` | `tactician` | both MoM | step |
| `combat_abilities.js:1173` | `favoredTerrain` | CoM 1, CoM2, both MoM | step |
| `combat_abilities.js:1189` | `mysticSurge` | both MoM | step |
| `stats.js:315` | `focusMagic` | both MoM | adjacent |
| `stats.js:319` | `vampirism` | CoM 1, CoM2, both MoM | adjacent |
| `stats.js:326` | `shadowStrike` | CoM 1, CoM2, both MoM | adjacent |
| `stats.js:332` | `blazeOfGlory` | CoM 1, CoM2, both MoM | adjacent |
| `stats.js:448` | `endurance` | both MoM | adjacent |
| `stats.js:533`, `:534` | `nightshade` | CoM 1, CoM2, both MoM | adjacent |
| `stats.js:584` | `metalFires` | CoM 1, CoM2, Warlord | adjacent |
| `stats.js:627` | `berserk` | CoM 1, CoM2, Warlord | adjacent |
| `stats.js:628` | `berserkWarlord` | CoM 1, CoM2, both MoM | adjacent |
| `stats.js:1148` | `rust` | CoM 1, CoM2, both MoM | adjacent |
| `stats.js:89` | `mechanical` | CoM 1, CoM2, both MoM | consumer |
| `combat_phases.js:572`, `:668`, `:739`; `combat.js:678` (two), `:1169` | `bloodSucker` | CoM 1, CoM2, both MoM | consumer |
| `combat_effects.js:904` | `spiritLink` | CoM 1, both MoM | leak, **deleted** (F157) |
| `combat_effects.js:911` | `blazingMarch` | both MoM | leak, **gated** (F157) |
| `combat_phases.js:327` | `dispelEvil` | CoM2, Warlord | dead read, **deleted** (F158) |
| `combat_phases.js:592` | `destroyMechanical` | CoM 1, CoM2, both MoM | leak, **effect deleted** (F157) |

Four dispositions, and only one of them is the per-site scope entry the first pass assumed. The
first three are **settled** — [SPEC.md](../Calculator/SPEC.md), *Versions*, invariant 4 now names
`step` and `adjacent` as satisfying it, so a later round must not re-flag them:

- **step** (10 sites, settled). The read guards an `abilityStep(...)`; the step id already carries
  a cited `STEP_VERSION_SCOPES` entry (`c:stoneSkin` `SCOPE_MOM`, `d:favoredTerrain`
  `SCOPE_WARLORD`, and so on) and `filterStepsToVersionScope` drops the step before it executes.
- **adjacent** (11 sites, settled). An exact version test stands in the same expression, to the
  right of the read: `!!(abilities && abilities.focusMagic) && version.startsWith('com')`. The
  read "fires" only because JavaScript evaluates the left operand first; the expression is gated.
- **consumer** (7 sites, settled by measurement). The value is carried to a consumer that makes
  the version test. Probing `bloodSucker` on a wounded attacker and `mechanical` on the defender
  moves no number in any version whose control is hidden.
- **leak** (4 sites, all closed). The value is *not* discarded, and the first pass's blanket "their
  value is discarded downstream" is wrong for these. The `dispelEvil` row was never the leak — it
  was dead where it stood, and F158 deleted it; the real one was the dynamic-key read this table
  could not list at all. The `destroyMechanical` row closed a fourth way again: the modelled effect
  turned out not to exist in any engine, so F157 deleted it rather than scoping it.

## Nine leaks the sweep scored inert

Each was reproduced by setting the single hidden control and reading `resolveCombat`, in a shape
the sweep does not build. Three were fixed in the F130 round, two more in F157 and two in F158;
the eighth, `destroyMechanical`, was **deleted** in the 2026-08-26 F157 round — the effect it
leaked has no engine behind it (`HISTORY.md`, F157) — and the ninth, the **defender** side of
`spiritLink`, was deleted the same way in the F168 round.

**Nine is not the total, and the same blind spot is why.** Each of the last three was found by
hand, by probing the mirror of a known leak: F158's `exorcise` from `dispelEvil`, and F157's ninth
from asking whether Spirit Link's *other* reads were inert. Neither of the ninth's two sites was
ever in the 36-site enumeration above — both sat in the census tool's "no shape reached" bucket,
because no shape in either sweep gives the attacker a resist-or-banish touch rider and the
defender a Fantastic identity. Measured, not inferred: `tools/ability_read_census.js` reports
387 sites and 39 unreached at `4626019`, and 385 and 37 once F168 deleted exactly those two. **Treat both enumerations as lower bounds** until a shape generator
replaces the hand-written list. `tools/unit_checks/hidden_control_gating.js` now builds that one
missing shape as a standing check — attacker carrying Dispel Evil and Exorcise, defender
`fantastic_death`, the hidden key probed on the **defender** — which closes the blind spot for
this shape and for no other.

| Effect | Hidden in | Shape that exposes it | Effect on damage | State |
|---|---|---|---|---|
| `blackChannels` | CoM 1, CoM2, Warlord | attacker with Illusion, or with Death Touch | 24 to 12, 14.39 to 12 | fixed |
| `bloodLust` | both MoM | attacker with Death Touch | 14.39 to 12 | fixed |
| `eyeOfHeaven` | CoM 1, CoM2, both MoM | attacker with Illusion; defender under Vertigo | 24 to 12; Vertigo stripped | fixed |
| `blazingMarch` | both MoM | defender with Weapon Immunity | 0 to 6 melee, 0 to 6 missile | fixed |
| `dispelEvil` | CoM 1, CoM2, Warlord | defender Fantastic Death | 0 to 9.6 | fixed |
| `exorcise` | both MoM | defender Fantastic Death | 0 to 9.6 | fixed |
| `spiritLink` | both MoM | attacker Fantastic Death, defender Blessed | 0 to 3 | fixed |
| `destroyMechanical` | CoM 1, CoM2, both MoM | defender also carrying hidden `mechanical` | 6 to 12 | deleted |
| `spiritLink` (defender) | CoM 1, CoM2, both MoM | defender Fantastic Death, attacker with Dispel Evil / Exorcise | 12 to 1 | deleted |

`exorcise` is the eighth, found by F158 while reproducing the seventh, and it is the same defect
seen from the other side: the two are one shared rider under two names, so an ungated
`placedTouchValue` fired each in the versions that carry the other. Both were re-measured
2026-08-25 against a 1-figure 12 HP pair at 100% To Hit and To Block, attacker's only ability the
probed key, defender Fantastic Death: **0 to 9.6** damage and 0 to 0.8 destroy chance, `dispelEvil`
in CoM 1, CoM2 and Warlord and `exorcise` in both MoM builds. The physical baseline is 0 there, so
the whole movement is the rider. The earlier 12-to-23.99 for `dispelEvil` is the same effect in a
shape whose melee also lands.

The Blazing March, Spirit Link and Destroy Mechanical figures were re-measured 2026-08-24 (F157)
against a 1-figure 12 HP pair at 100% To Hit and To Block; the earlier 0-to-12, 0-to-12 and
12-to-24 came from a shape twice the size and are the same effects.

Notes on the five:

- `spiritLink` is the negated read the first pass flagged as a watch item, and it behaved exactly
  as feared: `!hasAbil(attacker.abilities, 'spiritLink')` is *not* inert when the key is set — it
  suppressed the defender's Bless bonus. It was also **dead within its own path**:
  `dosDefenseForAttack` is reached only when the version does not start with `com2`
  (`computeDefenseProfile`), and Spirit Link is Warlord's (`PROVENANCE[spiritLink]
  versions=com2_warlord_1.5.12.9`, `stats_identity.js`). Warlord's real behavior comes from the
  `d:spiritLink` step clearing `fantastic`, which `spiritLinkWeaponImmunityBypassWarlord` and
  `spiritLinkExorciseImmuneWarlord` cover. `spiritLinkBlessNoBonusWarlord` does **not** cover it:
  modern Bless's defence half needs `spellId > 0` and every unit-attack descriptor passes 0, so no
  Spirit Link state can reach it (F211, F214). **F157 deleted the term.**
- `dispelEvil` is a MoM-only control, and `combat_phases.js:327` read it inside the
  `startsWith('com2')` branch — likewise dead where it stood, and **F158 deleted it**. The leak
  entered elsewhere, through the dynamic-key read `placedTouchValue`, which applied every touch
  rider in every version with no per-key scope. **F158 gave the riders one:**
  `TOUCH_KEY_SCOPE_IDS` (`combat_effects.js`) routes each key either to a `COMBAT_VERSION_SCOPES`
  id or to a stated `null`, and `touchKeyInVersion` throws on a key it does not name. Two new
  anchors carry the versions — `PROVENANCE[dispelEvilTouchRider]` `SCOPE_MOM` and
  `PROVENANCE[exorciseTouchRider]` `SCOPE_COM_PLUS` (`combat_special_attacks.js`) — on the same
  repurposed-storage evidence as the enchantment bits above: `ATT_DISPEL_EVIL` is attack flag
  `0x0800` in all three DOS builds (`combat.c:88`) and each build compiles its own block behind
  it, while `Caster.exe`'s `AttackFlagsT` declares an `exorcise` member and no Dispel Evil one.
- `blazingMarch` needed a real gate, because `dosDefenseForAttack` serves both MoM builds as well
  as CoM 1. **F157 gated it, and the scope is CoM 1 alone, not the control's three versions.**
  Slot `0x0A` is one spell under two names (`unitcalc.c:237`) and each engine compiles its own
  block: CoM 1's sets `Weapon_Plus1` at `com1:0x9048B` while MoM's block for the same slot is
  Metal Fires (`131:0x9065F..0x9072B`), whose grant the calculator already carries as
  `metalFiresActive` (`stats.js`). CoM2 and Warlord grant it through the calculated `EncMagic`
  flag and never enter this DOS path. New anchor `PROVENANCE[blazingMarchMagicWeapon]`
  (`combat_special_attacks.js`) and scope `resolution:blazingMarchMagicWeapon` = `SCOPE_COM1`.
  Note this sits beside the pre-existing `PROVENANCE[blazingMarch]` (`stats_sequence.js`,
  `versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9`) for the attack bonus: two engine
  writes of one named effect, with different scopes, so two anchors.
- `destroyMechanical` needed two hidden keys at once, so the sweep's one-key-at-a-time rule could
  not see it by design. It never got a scope entry: Q29 found that the modelled melee rider does
  not exist in any engine — the real Warlord mechanic is the **Sabotage** combat spell
  (`COSpell.CAS!NOTFORDISRUPT!+6..+12 "IF (SP<>SDisruption) THEN { GOTO"`), which is a targeted cast, not an attack rider, and which
  `spells.ini[340]` ships `Disabled=True`. **F157 deleted the effect**, closing the leak in all
  four versions by removal (`HISTORY.md`, F157).
- `spiritLink` on the **defender** is the ninth, and the second reading of a key already in this
  table: `dispelEvilFailProb` and `exorciseFailProb` (`combat_special_attacks.js`) each opened with
  `if (hasAbil(defAbilities, 'spiritLink')) return 0;` and no version test, so the hidden key
  turned the rider off outright. Re-measured 2026-08-26 against a 1-figure 12 HP pair at 100% To
  Hit and To Block, defender `fantastic_death` at Resistance 3 and the attacker's melee 1: damage
  **12 to 1** and destroy **1 to 0**, in `mom_1.31`, `mom_cp_1.60.00`, `com_6.08` and
  `com2_1.05.11`. (F157's 12-to-6 is the same effect in a shape whose melee lands harder.) It
  needed no gate: Warlord's `d:spiritLink` clears the calculated `Fantastic` flag and is the last
  write of that field in the chain, so a spirit-linked target reaches both functions projected as
  `normal_*` and falls out on each one's own unit-type test. The term was a second copy of that
  write, and **F168 deleted both**, measured to leave Warlord's numbers unmoved.

## What this round changed

Three effects gained a cited gate:

| Home | Scope | Citation |
|---|---|---|
| `COMBAT_VERSION_SCOPES['resolution:blackChannelsEffectDerivation']` | `SCOPE_MOM` | `PROVENANCE[blackChannelsEffectDerivation]`, `unitcalc.c` — bit `0x00000010` is Black Channels in MoM and Animated in CoM 1 |
| `COMBAT_VERSION_SCOPES['resolution:bloodLustAbilityDerivation']` | `SCOPE_COM_PLUS` | `PROVENANCE[bloodLustAbilityDerivation]`, `unitcalc.c` / `Units.RecalculateUnits.pas` / `UnitCalc.CAS` — bit `0x00000004` is Berserk in MoM |
| `eyeOfHeaven` reads in `stats.js` and `stats_identity.js` | Warlord | `UnitCalcPre.CAS!ENDOFCOMBAT!+2..+5 ", all friendly units gain True Sight while enemy lose all gaze ability :" "}"` sets `EncTrueSight` under `CGEyeOfHeaven` (the old `1839-1841` was Warlord 1.5.12.7 numbering under a 1.5.12.9 path; the shipped block is 1850-1853, which is why this is an anchor); no `EyeOfHeaven` identifier exists anywhere in the CoM2 1.05.11 base script set |

Eye of Heaven is a derivation-time read, not a resolution-time one, so it takes the inline
Warlord test its sibling at `stats.js:700` already carries rather than a `resolution:` key.

**That round missed one Eye of Heaven read, and the miss is a shape this census does not enumerate.**
`stats.js`’s `gazeDisabled` read the top-level `enemyEyeOfHeaven` input rather than the
`eyeOfHeaven` ability key, and carried no version test, so it zeroed gaze in all five versions.
No tool in the repository sets `enemyEyeOfHeaven` at all — `enemyEternalNight` is the only
top-level enemy input any sweep or check varies — which is why neither
`hidden_control_leak_sweep.js` nor `tools/unit_checks/hidden_control_gating.js` saw it. That
blind spot is F259; the read itself was gated by F258.2, which put `isWarlord &&` on it.

**It was not a derivation-layer-only leak: the matrix reached it.** The two-card UI is safe, and
the clearing owner is `applyDisabled` inside `updateTypeVisibility` (`ui_abilities.js`), not
`updateAbilityVisibility`, which only controls presentation. Matrix rows persist separately and a
Warlord-only row is merely hidden on a switch to a DOS version, never cleared, and the two matrix
readers disagreed about whether to check the version. Both go through one version-filtered reader
now, `matrixEnchantmentValue` (`ui_matrix_properties.js`), with the regression in
`tests/version-gating.spec.js`. `enemyEternalNight` (`ui_matrix.js`) has the same shape and rides
the same reader.

The engine evidence is in `Caster binary/F258.1 Eye of Heaven gaze zeroing.md`; F258.2 moved the
gaze zeroing to its own region-`d` step and closed the item.

**Whether the table should grow a namespace for derivation-time non-step reads was settled by
F157: no.** The discriminator is not derivation versus resolution but whether an exact version
test can stand in the same expression as the read — the **adjacent** shape, `SPEC.md`, *Versions*,
invariant 4. A derivation-time read is lexically inside `deriveUnitStats`, where `version` is a
local binding, so that form is always available and is checkable without leaving the line
(`metalFiresActive`, Eye of Heaven). A read inside a helper shared by several engines has no
version literal in reach: `dosDefenseForAttack` serves all three DOS builds, and its melee arm
needs two *different* scopes in one expression (`blazingMarchMagicWeapon` CoM 1,
`eldritchWeaponEligibility` MoM). That is what `COMBAT_VERSION_SCOPES` is for, and a
`derivation:` sibling would only add indirection to gates a reader can already check in place.
