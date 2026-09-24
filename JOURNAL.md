<!-- Tier: JOURNAL. Working notes, findings, provenance, handoffs. Written and pruned freely.
     Never authoritative: treat an entry as a lead to re-verify against the code, not as a reason.
     See global CLAUDE.md. -->

# Journal

## 2026-09-19 - F312: the second city defense bonus is strategic combat, not a stacking one

**Two lessons, and the second only arrived because the user pushed back.**

The first is that the row's own premise was wrong. F312 was filed saying the calculator applies its
city bonus "with an attacker-outside condition the engine does not have, at a value the engine does
not use". The engine has both, in `BU_ProcessAttack` (131:0x99EFA..0x99F52, 160:=, com1:=): attacked
unit inside the wall box, attacking unit outside it, `+3` on an intact segment at the defender's own
cell and `+1` otherwise, into `defense_special`. The row had been reading
`Calc_Battlefield_Bonuses`, a different routine, and concluded the calculator modelled it badly.

The second is that "the binary says so" is not the end of an argument when the *reach* of the
instruction is what is in question. Having separated the two blocks, the first pass then asserted
that `Calc_Battlefield_Bonuses`' `bu->defense += 2/3` was a real second bonus, additive to the
first, unmodelled on every DOS build and unmodellable because its gate asks for a strategic
defender. That went into a code comment, the census, a journal entry, a `PROPOSALS.md` deviation and
an admission refusal. **All of it rested on `DS:0xC520 == 1` meaning "this combat is at a city",
which R6.5d had named from this very branch** - "the callee's mode-1 comparison and city-defense
branch establish the argument's role" - and no writer of that word is located anywhere. The
challenge that broke it was not technical: no wiki or manual has ever mentioned a stacking city
defense bonus, and a game that gave one would have it documented.

**What it actually is.** Insecticide IW084: *"Defending units now get Defense +2 during sieges in
strategic combat if the City has either City Walls or a Wall of Fire."* The value, the side and the
`walled || wall_of_fire` disjunct, all three, and CP 1.60 inherits Insecticide through Unofficial
Patch 1.50 - which is exactly why the CP and CoM arms differ from 1.31's, whose unconditional `+3`
is the same term before the patch. Strategic combat is the auto-resolved battle path, with its own
power ratings (`CoM1manual.HTML`). The calculator models one tactical click. So the term is **out of
scope**, not unmodelled in scope; it does not stack onto the per-attack bonus, and there is no
deviation to propose. The proposal was withdrawn and the admission refusal reverted.

**The first block is now corroborated three ways from outside this codebase**, which is worth more
than the row asked for:

- The Fandom *Defense* order of operations lists it once, at step 13: "Behind City Walls (Damaged):
  Add Defense +3 (+1)". One entry, not two.
- Its City Walls section: the bonus applies "against nearly all attacks originating from outside the
  walled area", and "this protection is not exclusive to the defending side" - the attacker term
  read back from the other direction.
- 1.31's documented bug, that "in nearly every battle that does *not* take place at a Town, units
  standing in the 4x4 area where the town proper would be actually gain the benefit of a destroyed
  City Wall section", fixed by Unofficial Patch 1.50, **is** 1.31's `walled != 0` gate becoming
  `walled == 1` in CP and CoM. And Insecticide IW082, the inner tiles getting `+3` "as though there
  were intact walls there", **is** the CP/CoM island at 160:0x99F7C..0x99F8E sending the 2x2 patch
  (x 6-7, y 11-12, inside the 4x4 box at x 5-8 / y 10-13) to the `+3` arm. The control's tooltip
  states that split and is right.

**What the routine is not.** It is not an AI-only simulator, which was the other hypothesis on the
table. It is the producer of the `combat_enchantments[]` Darkness and True Light imports and of the
Leadership / Holy Bonus / Resist-Prayer side maxima at dseg 0xC896 / 0xC89A / 0xC89E, which
`BU_Apply_Battlefield_Effects` reads in the live recompute (`unitcalc.c`:3361-3403,
com1:0x900C5..0x9019E). The routine is live; it is one branch of it whose reach is settled by IW084
rather than by a located write.

**Closed as an assumption rather than left open.** The user ruled that the branch is taken to be
strategic combat and therefore out of scope, on IW084's strength, without a binary proof. The
dossier is `Engine verification evidence.md` A34 and it names what would overturn it: a located
writer of `DS:0xC520` setting the word to 1 on the tactical path. That word has no located writer at
all, and no caller of `Calc_Battlefield_Bonuses` is located in MoM 1.31 or CP 1.60 either - the only
two are CoM 1's, both added by CoM 1. **This is not a gap to reopen**; it is a ruling, and a later
agent that rediscovers the `bu->defense += 2` should read A34 before filing anything.

**A trap worth keeping, from the first pass.** The check that 1.31 still qualifies was first written
with a card stating *only* a wall position. It went flat - not refused, but with nothing covered at
all, because a wall position is an input and never a migrated feature, so the card selected no
program. Written that way it would have passed for the wrong reason on any build. The pilot's Holy
Weapon now stands beside the position.

## 2026-09-19 - F310/F311: the modern cast domain has two gates, not one

**A row that says "lift the refusal at clause X" may be naming half of it.** Modern cast
qualification refuses on two independent mechanisms: the reason list in
`unitCastQualificationReasons`, and the *coverage* half - `castInputCells` raises a cell per
stated control, and `qualifyCastProgram` marks any cell with no `program.coverage` entry as
unresolved. F310 lifted the clause and measured **no change at all**, because the coverage gap
was refusing the same runs. Check both halves before concluding a refusal is gone; the cheap probe
is `selectUnitCastExecution(input).qualification().cells.filter(c => c.status === 'unresolved')`.

Still uncovered for the same reason, and therefore still off the modern cast path: `doomGaze`.

**`derivation_equivalence.js` is the instrument for a "moved, did not change" claim.** F311 moved
Vertigo's `-1` Defense from resolution time onto the chain. Every fixture mean is identical, which
is what a correct move looks like and also what doing nothing looks like. The digest separates
them: 142 of 64,772 cases differ, all in `def`, all by -1, all on MoM builds. Where a change is
meant to relocate a quantity rather than alter it, the corpus cannot be the evidence.

Both equivalence runs together now exceed the 600 s foreground ceiling on this machine (more cases
reach the heavier cast path than when the ~2 min/side figure was measured). Run them in the
background - and note the job holds a `git stash` while it runs, so do not touch `Calculator/` or
`tools/` until it pops.

## 2026-09-19 - F320: the empty base race is gone, and what the mode flip actually cost

The number worth keeping: retiring the empty race moves **15,224 of 64,772** equivalence cases,
and only **136 of them move a stat or the weapon material**. Everything else is the echoed
`abilities` object and two execution-mode artifacts (`toHit*HasModifiers`, `dosRiderRecord`).
A raw differing-case count over this corpus is therefore close to meaningless on its own -
filter to the numeric fields before drawing any conclusion from it.

Of the 136: 30 are Holy Arms finally granting on a raceless unit (faithful - 1.31's grant has no
race term and the flat path was skipping it), 64 are `fantastic:weapon` on undead units
(faithful), and 30 are a **pre-existing** cast-path defect this merely widens - `effectiveWeapon`
reads `Weapon_Plus1` as a boolean where `dos_stat_schedule.js` sets it to `quality + 1`, so
mithril and adamantium both report as `magic`. Confirmed pre-existing by stashing and re-probing.

Also worth knowing: **racelessness was propping up two checks**. `derivation_stages.js` used it as
its vehicle for "an unqualified card stays flat", and the hidden-control sweep's DOS probes were
raceless, which masked an unscoped `mislead` term in `migratedCurseCast` - a control DOS hides was
choosing the DOS execution mode. Neither was visible until the prop was removed. When a default
value is retired, expect the checks that leaned on it to be the ones that find the real defects.

## 2026-09-19 - F316: reaching the flat execution path on purpose

How to write a fixture that runs on the *flat* calculation rather than the migrated executor,
which is not obvious and took a probe to find. `unitCastDomain` refuses a DOS run for several
reasons; the cheapest one that is an ordinary card control and moves no number of its own is a
non-zero **To Block modifier** (`input:toBlkMod`). A non-decade To Hit modifier also works but
shifts the base threshold, and an unmigrated marked ability works but adds its own effect. So
`toBlkMod` against a defender with no attack is the clean selector: the run falls to flat, and
the attacker never blocks anything, so the published damage isolates whatever is under test.

Worth knowing because the flat path has almost no coverage of its own - every fixture that states
a race qualifies for the executor and never asks the flat writers anything. Until F279.5 deletes
the fork, that is a blind spot, and this is the lever for probing into it.

## 2026-09-19 - F315: which carrier the DOS Holy Weapon cast writes, measured

Three things here that cost time to establish and are not visible from the code.

**The overland writer covers all three DOS builds, unlike Black Channels.** `overland.c`'s
`overland_writer_splice` common head is `131:0xB36D9..0xB3718 160:= com1:=` - it ORs the spell
record's two mask words into `_UNITS[unit].enchantments` on every build. Black Channels reads as a
MoM-only cast because its *per-spell tail* is `com1:-`, not because the head is. So a second
overland unit enchantment migrating to the permanent carrier does not inherit Black Channels'
two-build scope; check the tail, not the head.

**`tools/derivation_equivalence.js` is the right instrument for a carrier move.** Stash the change,
run it, pop, run it again, diff the two JSON maps structurally. 64,772 cases, ~2 min a side. For
F315 it returned 10 differing cases, all `mom_1.31|...|holyWeapon=true`, and the per-shape split
(missile/boulder/thrown gained a secondary threshold; fire/lightning/magical did not) was a free
re-derivation of 1.31's `RAT_THROWN || BOULDER || MISSILE` gate. A preset run cannot say 'nothing
else moved on four other engines'; this can.

**`tools/generate_preset_stdev.js` is still unusable on clean `main`** - it halts on
`marionetteSorceryBooksResistMagicWarlord`'s multi-line `expected` block. That is F317. Until it
lands, a new or re-authored mean's spread has to be hand-written from what `preset_checks.js`
reports; the runner compares it on the same evaluation path, so the value is the generator's, only
transcribed by hand.

## 2026-09-19 - measured suite runtimes, and why a background test run went wrong

Recorded because both halves cost real time to find and neither is visible from the code.

**`node tools/node_unit_checks.js` takes ~185 s on an idle machine** (48043 assertions, five
engines). `preset_checks.js` takes ~12 s at 8 workers; the three citation audits are seconds. So
`npm test` is ~200 s end to end. `npx playwright test` is ~246 s (85 passed, 2 failed - both F318's
known-red specs, `layout.spec.js`:154 and `modifier-traces.spec.js`:248), so `npm run test:all` is
~446 s. Both fit the 600 s foreground ceiling the open proposal depends on, but `test:all` fits with
only ~2.5 minutes to spare and both halves grow, so that proposal's background exception is a
near-term case rather than a theoretical one.

**`setStatStepDebug(true)` costs ~28%, not the bulk.** Measured over 4000 derivations, alternating
to control for warmup: 1.48 ms/derivation off, 1.91 ms on. An earlier claim in this session that the
switch was the main reason the suite is slow was wrong. The switch is also not a simple perf knob -
forcing it off fails the suite in 266 ms at `step_traces.js`:203, because the suite asserts on
`statStep`'s own rejection behaviour.

**The failure that prompted the proposal.** Running the suite in the background and then polling it
produced 15 concurrent `node` processes, because each new run was launched without stopping the
previous one. Contention turned a ~200 s suite into what looked like a hang, which invited more
polling. `AGENT_WORKFLOW.md` already forbade the polling; what it did not forbid was the second
concurrent run, which is the part that made the run look broken in the first place.

## 2026-09-19 - F319: the gaze is a ranged_type, and two cast-path predicates forgot it

The row named the weapon-material block. The material block was innocent: it runs the same
`c:weapon` step on both paths and its ranged gate is correct, which the modifier trace shows
outright - on the reproducing card it writes `toHitMelee` alone. The +10% came from the
normalization block after it.

**The re-derivable part, recorded only as a lead.** Both `bu->ranged_type != RAT_NONE` tests in
that block (160:0x8F23E/0x8F25F, com1:0x8F203/0x8F224) are sentinel tests, and the cast path asked
them as `rangedType === 'none' && thrownType === 'none'`. The calculator stores a gaze in neither
field, so a gaze slot answered as an empty one and the melee threshold got folded into the common
one. `c:holyWeapon:secondary`'s widened CP 1.60/CoM 1 arm had the identical hole. Both now call
`dosSharedSlotTyped`, which was already the single reading of that sentinel.

**The finding worth keeping: this class of defect is invisible to a raceless probe.** Every
`baseUnitInput`-built check states no race, and a raceless card does not reach the cast executor.
So `R9-G1e` asserted the gaze exclusion three ways and all three ran on the flat path. Any claim
about a field both executors publish has to be asked of both until F279.5 deletes one - asking it
once reads as covered and is not.

**Measured, in case a later row wants the baseline.** A 1056-card DOS sweep comparing the two paths
had 384 mismatching rows before and 252 after. The 252: 208 are MoM 1.31 Holy Weapon (F315), and 44
are `rtbType: 'none'`, where the two paths disagree the other way and the *cast* path is the
faithful one - the engine's unguarded `tohit += common` arm really does fire there. Filed as a
question in the closing report rather than changed.

**Blocked on the way:** `tools/generate_preset_stdev.js` halts on
`marionetteSorceryBooksResistMagicWarlord`'s multi-line `expected` block, so no fixture spread can
be generated anywhere on clean `main`. That is F317, reproduced not worked around.

## 2026-09-18 - C10.a.M: modern Haste, and the kill-gaze mapping it had to block

One appendix cell, `enchantment:haste` on `com2_1.05.11` and `com2_warlord_1.5.12.9`. The DOS half
closed the row before (commit `6022775`).

**The modern side is the better evidenced of the two, which is the opposite of what the sibling's
report led me to expect and is worth recording.** C10.a.D found Haste's DOS evidence entirely
consumer-side and inherited its admission as convention. Here `spells.ini` [77] is present in both
shipped files: `SpellTypeGroup=1`, `EnchantmentID=15`, `CastingLocation=255` in base CoM2 and `6`
in Warlord. Group 1 is the ordinary friendly buff with no target predicate, so the admission is
C01.M's and not an inherited form. What is *still* unlocated, on both families, is the cast's own
store: no source shows Haste writing `BaseUnits[].CombatEnchantmentFlags`. Power of Sorcery
(`COSpell.CAS`:584) and Mystic Surge both write `SETCOMBATENCHANTMENTFLAG(TU,EncHaste,...)`, which
corroborates the layer without being this cast.

**Both `CastingLocation` values admit the combat arm** (the `spells.ini` legend: 255 "Combat only",
6 "Overland and combat"), so the per-build difference decides what the handler asserts and not
which arm is modelled. `C10A_MODERN_SPELLS` is per build for that reason alone - unlike C02.M's,
where the spell actually moved slot and group.

**This is the first C10 row that could retire the scalar.** C01.M and C02.M each left a dead
`SEEDED_NON_STAT_KEYS` field behind because a writer on the other family still used it. Here both
halves are migrated *and* the third writer, Warlord's `training:temporalDrive`, was converted in
the same change to `EnchantmentFlags[EncHaste]` - the permanent layer its own
`SETENCHANTMENTFLAG(U,EncHaste,ABase,1)` (`CreateUnit.CAS`:687) names. So `'haste'` left
`POSITIONED_GRANT_WRITES` and no record carries the scalar. The existing fixture
`temporalEngineeringHasteWarlord` already made that conversion falsifiable, so unlike C01.M's
Magitek Science no new fixture was needed for it.

**The finding: a pre-existing modern cast-closure gap this row made reachable.** `prepare` seeds
`stoninggaze: max(0, card value)` while the modern publication republishes it only while `> 0` and
not the disabled sentinel 100. A kill gaze's card value is a to-resist modifier, ordinarily 0 or
negative, so it is clamped to 0 and then published as `null` - deleted. Measured: **0 of 28**
modern sides in the corpus that state a stoning or death gaze reached `mode: 'cast'` before this
row, so nothing witnessed it. A CoM2 card can now state Haste and a Stoning Gaze together; the
first cut of this row deleted the gaze with the whole corpus green, and `phases.js`'s `[HGF-1]` -
the only check in the tree pairing a modern gaze with Haste - is what caught it. The row's answer
is to refuse qualification where the stated value is not `> 0`, leaving such runs flat, because the
mapping is N01.a.M's cell. Positive values still qualify: `identity.js`'s
`runModernCastGazeRecordChecks` asserts the round-trip at 3 and 4, and overruling that was not this
row's to do.

**Three mutations came back GREEN against the corpus and are recorded rather than hidden**:
swapping the per-build `CastingLocation`, dropping the execution-selection term, and taking Warlord
out of `C10A_MODERN_SPELLS`. The flat placement writes the same carrier, so no published number can
distinguish the paths. Two of the three are closed structurally - the `derivation_stages` block
loops both builds (Warlord) and, after the review, asserts the selection directly (the cast path).
The third cannot be closed at all: the handler's record re-assertion is tautological while the
runtime spells table is built by spreading the same frozen constant, so **the per-build
`CastingLocation` difference is asserted nowhere**, and the Warlord fixture's `desc` says so.

**Unreachable admission, so no refusal fixture**, the DOS sibling's situation for a different
reason: `training:temporalDrive` writes the *base* enchantment layer, while the admission reads the
overland and combat ones, so nothing can occupy either before `buffs` rank.

## 2026-09-18 - G03.M: the modern half, and the record write the qualification needed

Six appendix cells restricted to the modern family: `enchantment:blur` (C2,W),
`enchantment:blazingMarch` (C2,W), `enchantment:wallOfFireBoost` (W), `global:wallOfFire` (C2,W),
`global:chaosConjunction` (C2,W) and `global:chaosSurge` (C2,W). G03.D put the last two of those
"out of scope (G03.S)"; there is no G03.S execution row in the plan, and every other paired row
splits D = {131,160,C1} / M = {C2,W}, so both are G03.M's.

Same shape as the DOS sibling: no cell is a unit cast and none has a unit-record carrier. Blur is
`inferred_CombatGlobals[i][CGBlur]` (`Combat.ApplyAttack.pas`:88, :568) read in `ApplyAttack` and
named nowhere in `Units.RecalculateUnits.pas`. Blazing March is
`inferred_CombatGlobals[ownCG][CGBlazingMarch]` (:2059-2076). Chaos Surge is
`Wizards[j].GlobalEnchantments[GEChaosSurge]` counted at :1825. Wall of Fire is
`City.Enchantments[CEWallOfFire]` through `@Combat@HasWallOfFire`. So again: no carrier, no
handler, no cast request, nothing cleared in `castMarks`.

**Where it differs from G03.D is that two cells did have a record write, and it was missing.**
`modernEncMagic` (`stats.js`) reads `statUnit.EnchantmentFlags.EncMagic` in `castMode` and the
`modernEncMagicOtherTermsAt` ability terms on the flat path. `abilities.blazingMarch` and
`wofDefenderBonusActiveAt` are two of those flat-path terms, so before this row the record never
carried the flag, and qualifying the cells would have dropped the Weapon Immunity bypass on every
qualified run with all suites green. The engine makes both writes -
`U.EnchantmentFlags[EncMagic] := True` at `Units.RecalculateUnits.pas`:2075 and
`SETENCHANTMENTFLAG(U,EncMagic,0,1)` as the `!NOWALLOFFIRE!` block's first statement - and both are
now step writes. Four existing fixtures turn red when either is deleted, so no new fixture was
needed for them.

**Wall of Fire qualifies on both modern builds**, unlike CP 1.60 and CoM 1. The modern recompute
contains no wall read of any kind; the only `HasWallOfFire` caller the calculator models is the
firewall crossing damage. Warlord alone reads the same city enchantment inside a stat routine, and
that reader is `b:wallOfFire:garrison` - this row's own other cell - so the combination is covered
rather than deferred.

**Named, not changed:** on Warlord the global toggle and the garrison checkbox are two controls
over one engine fact. A Warlord card stating the global alone leaves the garrison package off even
for a city defender. Predates this row; merging them would merge two offered controls.

**`global:chaosConjunction` needed no admission.** `cardStateToDerivationInput` does not carry the
key at all, and the engine reads it only as `inferred_ChaosConjunction_State`
(`Spells.DamageSpells.pas`:119-124), the spell-damage scaling the calculator applies at the combat
layer. The absence is now asserted in `card_state_projection`, because the key is not in the
covered set: the day the projection starts carrying it, every modern run stating Chaos Conjunction
would silently go flat.

**A factual comment correction**, the modern counterpart of G03.D's U3 fix: `c:blazingMarch`
credited Warlord's extra Thrown +3 to "Warlord's script". Both modern builds run the same compiled
body and read `BlazingMarchThrownBonus` from their own `MODDING.INI` (0 / 3, line 537 in each). The
only `CGBlazingMarch` mention in either shipped script set's unit-calc files is a producer -
`UnitCalcPre.CAS`:774-785, the Chaos Conduit item power, which is hero equipment and out of scope.

45 fixture sides move flat -> cast; no published number moves. Corpus stays at 1300 fixtures;
node-unit-checks 47,914 -> 47,942.

## 2026-09-18 - G03.D: four DOS cells with no unit record between them

G03.D's four assigned DOS cells - `enchantment:blur` (131/160/C1), `enchantment:blazingMarch` (C1),
`global:wallOfFire` (131/160/C1) and `global:chaosSurge` (131/160/C1) - are all `X` / `G-X` rows in
the control census, and that turns out to be the whole shape of the row. Not one of them is a unit
cast, and not one has a record carrier: every one is read from a side- or battlefield-indexed
global. So unlike C02.D and C03.D next door this row builds no carrier, no handler, no cast request
and no writer. It adds admission and evidence, and nothing else.

- Blur: `combat_enchantments[BLUR_ATTKR]` 0x1C / `[BLUR_DFNDR]` 0x1D, read only in
  `BU_ProcessAttack` (131:0x9A223..0x9A284, 160:=, com1:0x9A22E..0x9A254). No recalculation routine
  touches either word, which is why the key has no `c:` step on any build.
- Blazing March: CoM 1's name for Metal Fires, aliasing `CE_METAL_FIRES_ATTACKER/DEFENDER` 0x0A/0x0B
  (`unitcalc.c`:237-238). Block com1:0x903C4..0x90490, already positioned by `dos_stat_schedule.js`.
- Wall of Fire: `battlefield->wall_of_fire`.
- Chaos Surge: already qualified before this row; moved to its own clause so it has one home and
  its own evidence instead of the shared holy-weapon pilot locator.

**The finding is Wall of Fire's version split, and it is a refusal rather than a migration.** On
1.31 the word is read by `Check_Wall_Of_Fire_Attack` (131:0x9EDB1) and by the AI movement
restriction (131:0x8A99D), and by nothing inside the constructor, Specials or battlefield passes.
CP 1.60 and CoM 1 added a second reader: `Calc_Battlefield_Bonuses`' city gate became
`combat_structure == CITY && (battlefield->walled || battlefield->wall_of_fire) && defender` with
`bu->defense += 2`, where 1.31 had an unconditional city-side `+3` (`R6.5d.evidence.md`, finding 2;
0x9A98F..0x9A9CF CP, 0x9A98F..0x9A9CA CoM). That makes a stated Wall of Fire a term of the
city-defense bonus on those two builds - a combination with `card:CityWalls`, which is G04's cell.
Named rather than defaulted: `wallOfFire` qualifies on 1.31 alone, and the row stays open for the
other two.

Both of that combination's open predicates were F312's. F312 found that the second bonus is the
**strategic-combat** siege term (Insecticide IW084) and therefore out of scope - see the F312 entry
above. **That removed this refusal's only basis, and the refusal is now lifted**; G03.D closed with
it. The reader enumeration that settled it is in the bullet's own comment: three readers of
`battlefield->wall_of_fire` in the whole corpus, `unitcalc.c` holding none of them. Note the second
reader, the AI movement restriction, is on 1.31 *and* 1.60 while 1.31 always qualified - so it was
never what separated the builds, which is worth knowing before anyone tries to reconstruct the
refusal's reasoning from the addresses alone.

**A near miss worth recording.** The first cut selected native execution with
`contextValueIsActive(input.chaosSurge)`, the predicate G01.D's boolean globals use. Chaos Surge is
a *count* and reaches the derivation input as a string, so `'0'` - what a card with no Chaos Surge
states - answered true, and 16 fixture sides across the corpus silently moved onto the executor
instead of the 2 that state the cell. Every suite stayed green, because the executor computes the
same numbers. The fix went further than restating the test: `contextValueStated` now sits beside
`contextValueIsActive` and *both* call sites call it, so the two cannot drift again. A check asserts
`'0'` selects nothing.

**U3, folded in as the group scope asks.** `enchantments.js` called DOS Blur a "unit-owned
enchantment" and `getBlurChance`'s comment said older engines "retain the current target unit's
enchantment bit". Both are wrong: DOS Blur is side state like the modern builds'. The per-unit read
in `getBlurChance` is nonetheless faithful here - one card is one side - and the version-specific
Illusion Immunity reader (1.31 the attacked unit's, 1.60/CoM 1 the attacker's) is untouched, as the
group scope requires.

## 2026-09-18 - C03.D part 1: Warp Creature's three DOS bits, and a spell the card states the outcome of

Of C03.D's five assigned DOS cells the three Warp Creature ones are migrated; `vertigo` and
`mindStorm` are not, and the row stays open. The split is by spell rather than by cell count: Warp
is one SPELLDAT record, one writer and three masks, while Vertigo and Mind Storm are two different
spell classes with two different admissions and carry the U1 display item on top.

**The carrier needed nothing new.** C02.D built `DOS_COMBAT_EFFECT_FIELDS` /
`dosCombatEffectFieldFor` / `dosCombatEffectPresent` for Shatter, and F250.3's writer ORs its three
masks into the same `BATTLE_UNIT.Combat_Effects` word. Three entries and three consumer reads was
the whole of the store work.

**What took the thinking was three keys for one spell.** The engine has one Warp Creature whose
helper at `0xAE020` picks *one* of the three masks per cast - 1.31 by mapping an opaque helper's
1/2/3 to Attack/Defense/Resistance and retrying when the chosen bit already stands, CP 1.60 and CoM
1 by a bounded cascade whose every completed path ends in one OR-store. So the calculator's three
independent checkboxes are not one cast sampled three ways; they are up to three stated outcomes,
and the engine reaches any combination of them across repeated casts. That reading is what makes
three separately admissible requests faithful rather than a convenience, and it is why the choice
logic is not a term of admission anywhere: the caller's resistance gate at `0x82D91` has already
admitted the cast before the helper runs.

The one thing the engine does that the calculator cannot represent is 1.31's unbounded retry on an
all-three-set record. The evidence declines to call it infinite, and the calculator has no cast
history in which a third mark could be the cast that hangs, so an all-three card reads as the three
effects standing. Named in `dosWarpCastBody` rather than filled in.

**Class 5 carries no target class**, unlike Shatter's class 16, so there is no counterpart to
`dosShatterTargetClassAdmitted` and the rank question C02.D and C02.M both hit does not arise here.
The admission is the Magic Immunity refusal alone.

**The migration changes no number, and that is the expected outcome.** The gate was already the
immunity refusal and the consumer already tested a flag; what changed is which word holds it. Three
fixtures witness the cast route, which nothing in the corpus did - every other DOS Warp card states
a To Hit or To Block override and so stays flat.

**The review found the omission that mattered, and it was the continuation.** All three handlers
reuse `continueDosCombatCast`, which runs the constructor and battlefield passes after the write.
F250.3 places that tail on 1.31 and 1.60 only - their id-89 caller calls `BU_Construct` at
`0x82DFD` and `BU_Apply_Battlefield_Effects` at `0x82E16` - while CoM 1 jumps from `0x82DAC`
straight to the external `0x82E53` boundary and performs none of it, so nothing places a
recalculation on its cast path. Even for the two MoM builds the evidence says the chain does not
prove a full calculator pass equivalent. Both are now named at the handler and in the three gap
strings rather than left implicit. The arrangement is inert today because CoM 1's runs do not reach
the cast program at all, for an unrelated closure reason.

The review also caught the admission comment claiming positively that class 5 carries no target
class. F250.3 puts the class-5 prefix's opaque `0418:0043` call and the excluded sibling bodies
outside its unit, so what is true is that none appears in the reconstructed extent. Reworded.

**The refusal arm could only be witnessed innately.** A *marked* Magic Immunity keeps the whole DOS
run flat - C01.D's unmigrated cell - so the pairing the reviewer asked for cannot reach this code.
The MoM 1.31 Sky Drake carries Magic Immunity on its template and does reach `mode: 'cast'`:
`warpCastRefusedMagicImmunityMoM131`, 24.000 against the 18.000 an admitted request would leave.
It carries C02.M's caveat for the same reason - the handler admission and the step's `when` apply
one predicate to one record, so only removing both moves the number.

**Two mutation results worth keeping.** Changing a mask inside `DOS_COMBAT_EFFECT_FIELDS` to a
value no other key uses is *invisible* to the corpus, because producer and consumer both read the
map: only a collision with another key's mask is observable (`warpAttack` set to `0x0010` fires the
Shatter consumer and turns three fixtures red). The mask constants are therefore bound by the
evidence document and by nothing executable, on this row and on C02.D alike. Second, removing a key
from `CAST_REQUEST_CHAINS` drops the whole run to flat rather than deleting the curse, so that
omission is fail-safe and equally invisible.

## 2026-09-18 - C02.M Shatter, the modern half, and a version boolean that had no source

The modern carrier was never in doubt: `EncShatter` = 11 in both builds, written to
`BaseUnits[].CombatEnchantmentFlags` and read back through the aggregate
`if U.EnchantmentFlags[EncShatter] then` (`Units.RecalculateUnits.pas`:2341). What made the row worth
doing was the spell record.

**The two modern builds do not ship the same Shatter.** Base CoM2 keeps it at `spells.ini` [88] with
`SpellTypeGroup=16`; Warlord moves the spell to [272] with `SpellTypeGroup=13` and hands [88] to
Rust. F264.1 already said so in as many words, under *The group-16 spell set*, and added that the
F264 item body's claim that the reconstruction "settles Rust, Shatter and every future targeting
gate at once" was wrong for Warlord Shatter. So the row's spell table is one record per build, and
copying C01.M's single shared object would have quietly given Warlord base CoM2's slot and group.

**That is also what removed a version boolean from the consumer.** `c:shatter`'s modern arm read
`isWarlord || isNormalUnitType(...)`, and the `isWarlord` disjunct was carried by the Warlord
helptext ("Target: enemy unit") alone. It is now
`!modernShatterNormalUnitGated(version)`, which asks the build's own record whether its group reaches
the normal-unit arm. A version test says "Warlord differs" without saying what makes it differ; a mod
that regrouped the spell back would have left it answering the old question. This is the difference
the mutation measured: with Warlord's record replaced by base CoM2's, the Fantastic fixture moves
0.300 -> 1.500. Under the old spelling it would not have moved at all.

**The rank question came out the same as C02.D's, from different evidence.** On DOS the objection is
that the engine reads the battle unit's race and region-`a` conversions have not run at `debuffs`
rank. On the modern side F264.1 names the record outright - the group-16 arm reads the *calculated*
`Units[u].Fantastic` at `$0053DD20`, against its group-15 mirror's permanent read at `$0053DCC5` -
and a calculated record is by definition one a recalculation produced. Either way the term stays at
`c:shatter`. Worth recording that the two families agreed for reasons that are not the same reason.

The existing modern spelling was checked rather than kept by default:
`legacyUnitTypeFromLiveRecord` returns `hero` for `ishero && !fantastic` and `normal`/`normal_<realm>`
for everything else with `fantastic` clear, so
`isNormalUnitType(unitTypeAt(u)) || unitTypeAt(u) === 'hero'` **is** `!u.fantastic` on every record.
Unlike C02.D's DOS race-byte change, there was no answer to correct here.

**One fixture in four does not discriminate, and the reason is structural rather than an oversight.**
The handler's immunity refusal and the source step's own `when` apply `curseRefusedByImmunity` to the
same record at the same rank, so removing either one alone leaves every number where it was: the
request is admitted and then writes nothing. The corpus cannot see that, and it is exactly what a
migrated cast must not be able to do, so the claim went into `derivation_stages` as a structural
assertion instead. Deleting the handler's refusal now fails with "Magic Immunity refuses the Shatter
request at admission, not only at the write".

**The review found the sharper version of the fixture point above.** The Sky Drake row's
description had claimed a falsifying mutation - "deleting the refusal from the admission caps both
strengths at 1" - that the row's own mutation table contradicts. The row was kept, because it is the
only Warlord Shatter card and the only roster-unit modern one, and because it does reach
`mode: 'cast'` with the admission refused (measured, not assumed); what changed is that the
description now says plainly that no single mutation moves it and points the admission-level claim
at `derivation_stages`.

**The other required finding was about what the admission does not say.** F264.1 states that
`ValidUnitSpellTarget` is a ladder with no early exits in which the last matching arm wins, and that
its extent stops before a realm/immunity tail at `$0053E216`. The handler comment had read as though
the ladder were three terms with one deferred. Two claims were being made silently: that no arm in
the uncovered tail refuses a Shatter this admission accepts, and that the group-16
`SPTMustBeNormal` assignment `c:shatter` treats as decisive really is the last arm to fire. Both are
now named as open, in the handler and in the plan row, which is what the common acceptance criterion
asks for.

Also learned, the hard way: the modern cast program's `state.calculated` is `{ units: [...] }`, not
the DOS program's flat battle record, so C02.D's `read('calculated', 'magicImmunity')` does not
transfer. The admission reads `persistent.units[0]` - which is the record the write routine itself
operates on, so admission and write cannot disagree by construction.

A marked Magic Immunity still keeps the whole modern run flat (`markedAbilities:magicImmunity` is
`unresolved`, owned by C01.M's unbuilt cell), so the only card that reaches the handler's refusal is
one with an *innate* Magic Immunity. On Warlord that is the Sky Drake; on base CoM2 the target class
refuses first, so the build has no witness for it at all.


## 2026-09-18 - C02.D Shatter, the first DOS battle curse off the permanent record

The DOS battle curses are not in the enchantment word. `BATTLE_UNIT.Combat_Effects` is a separate
16-bit field at `+0x22` (`combat.c`:5995) with its own bit list (`unitcalc.c`:107-118), so
`UNIT_ENCHANTMENT_FIELDS` could not carry them: its `dos` masks name bits of the 32-bit word
`unitEnchantmentPresent` ORs across three layers, and there is no second layer here. A separate map
`DOS_COMBAT_EFFECT_FIELDS` was the answer, and it is the shape C04.D declined to invent for the
mutation byte - the difference being that this row has a consumer waiting for it, while the
Chaos Channels cells had none.

**The interesting part was not the carrier, it was the gate.** `c:shatter` carried
`isNormalUnitType(unitTypeAt(u)) || unitTypeAt(u) === 'hero'` inside the recompute step, above a
comment that already said the term does not belong there - A32 finding 6 is that the consumer
carries "no race, hero, or unit-type test" - and that it sat there only because "a targeting
restriction has no chain position". Migrating the cast gave it one. Two things changed with it:

- The **rank** looked like it should move from region `c` to `debuffs`, and must not. `debuffs`
  ranks before region `a`, so `a:constructCatapult` and `a:summonBranch` have not run there, while
  the engine writes a summoned unit's race at summon time and reads it at cast time. The first
  revision moved it and the review caught it: a CoM 1 combat-summoned Catapult marking Shatter
  reads 0.400 with the gate at the cast against 2.400 with it at `c:shatter`, and the engine gives
  2.400. Nothing in the corpus reached that combination before; a fixture does now. Where a DOS
  cast request *should* read a converted record is left named as unresolved at the handler.
- The **spelling** moved from the Fantastic flag to the race byte, `dosRaceByteForGate(race) < 15`,
  which is what `A32_human_shatter_target` compares. That is a changed *answer*: a `normal_life`
  card, or anything a conversion gave a realm race without the Fantastic flag, was admitted before
  and is refused now.

The corpus could not have caught any of it. `shatterBeforeSupremeLightCoM` was the only DOS Shatter
fixture, it states a To Hit override (so its run stays flat, and a stated threshold leaves the DOS
cast closure unqualified) and its unit carries no established race. Three fixtures were added: an
admitted and a refused MoM 1.31 card, both reaching `mode: 'cast'`, and the CoM 1 Catapult above.

The spelling change also **overrides an explicit conclusion of the evidence it cites**. A32's scope
section says outright "no calculator behavior, specification, or test change is needed", resting on
all 35 MoM 1.31 hero records carrying `baseFantastic: false` - which shows the two formulations
agree on shipped roster records, and says nothing about a custom card stating a realm race with the
flag clear, or a unit a conversion gave one. Worth knowing that an evidence file's "no change
needed" can be scoped to the roster without saying so.

Two AI/human path facts worth not re-deriving. `A32_ai_shatter_candidate` and
`A32_human_shatter_target` are different predicates and only the second is a human cast: the record
effect-mask test, CoM 1's `0x52` conflict mask, CoM 1's melee/ranged > 2 island and MoM's
Righteousness rejection are all inside the AI one, and A32 finding 4 says they affect AI target
choice rather than the target kinds a human may choose. And the human predicate's opening
`bu->controller_idx == 0` refusal cannot be modelled here at all: every cast record the calculator
builds carries `owner_idx: 0`, so the buff handlers' `controller_idx !== 0` inverted would refuse
every card, while the term is satisfied by construction for a curse whose caster is the opponent.

Sizing: 1 of 3 cells. `weakness` `0x0020` is the same shape and should be cheap. `blackSleep`
`0x0040` is not - its consumers are outside the stat chain entirely (`combat.js`:150-151, :960,
`combat_special_attacks.js`:472) and the group scope asks to separate its immediate continuation
from later recalculation, which is a second question the carrier migration does not answer.

## 2026-09-17 - What the orchestrator got wrong, and why the briefs caught it

Eleven corrections to the main agent's own claims across this batch. Worth recording because the
distribution is not random and the countermeasure is cheap.

**Eight were factual claims fed into briefs.** G05.M's brief: `MASTER.CAS` defines no Nature
Conjunction constant (it defines `EvNatureC = 3` in both builds); Nature Conjunction writes movement
(Good Moon's alone); `darkForce` is unmeasured (`backlog_checks.js:18-19` covers it). C07.b.D's
brief: `USA2_CAUSE_FEAR` is never OR-ed on DOS (the CP 1.60 / CoM 1 type import writes it);
`UE_CLOAK_OF_FEAR` appears four times (twice — a different symbol's define and mask were counted);
immolation has one DOS write path (four). G05.M's revision brief: three "modern fixtures with
`rtb > 0`" that were all DOS. And, before the context break, MoM's `0x2000` is Black Channels.

**Seven of the eight were caught by the receiving agent before anything changed**, because each
brief said *re-verify these, do not take them from me*. The exception is the `0x2000` claim, which
predated that instruction and reached nine code sites across five files before a review caught it.
The instruction exists as a scar from it.

**Two mechanisms produced all eight.**

*Precision loss in relay.* An agent reports a hedged finding; the main agent compresses it and the
hedge falls off. "No enchantment block ORs it" became "never OR-ed by any DOS block". "The symbol
appears in these contexts" became "appears four times". The conclusion survives, the qualifier that
made it true does not.

*Inference from adjacency.* A ternary read without its enclosing branch (DOS, not modern). Fixtures
in `presets_warlord_effects.js` read as Warlord — after establishing in the same session that a
fixture's version comes from its own field or its `TEST_TREE` group. Grep hits for one symbol
attributed to another.

**The fix is not less context.** The richest brief of the batch — C07.a.D, carrying the binary
block, three disagreeing homes and a probe table — produced the most focused work, because every
line of it had been checked against the files first. The wasteful ones supplied *derivable* facts:
counts, cell lists, write paths the agent could grep in seconds, where supplying them only created
an anchor to disprove. C07.D's brief did it right — "enumerate your cells from the plan, do not
work from a list I supply, print the enumeration" — and that enumeration was correct and
self-checking.

**The agents' own dominant failure was different in kind**: seven true conclusions resting on false
reasons, which is why reviews attack reasoning while briefs demand re-derivation. The two failure
modes need different countermeasures and should not be conflated.


## 2026-09-17 - `generate_preset_stdev --check`'s counter is not a regression signal

Third encounter, so it is worth writing down rather than re-deriving. The counter increments on a
**string** comparison — `generate_preset_stdev.js:279`, `if (replacement !== lines[only.index])` —
between the regenerated `expected:` line and the file's line. A moved number and a changed line
ending count identically.

So `linesThatWouldChange` / `linesChanged` measures two filed defects, not correctness: the mixed
CRLF working tree (**F303**) and six `expected:` lines that differ from the generator only by a
missing space after each colon (**F304**). It has now read 6, 172, 757, 758 and 1272 across
environments **for identical code**. Whatever it says, it is not telling you a value moved.

To find out whether a value actually moved, compare the spreads directly, or run the generator in
write mode in a disposable worktree and read the resulting diff. Both have been done; both say no
value moved.

## 2026-09-16 - Mixed line endings make every text-comparing tool lie

Cost an hour in G05.D's verification. Worth knowing before the next baseline comparison.

The repo has **no `.gitattributes`**, and `core.autocrlf` is `true`, inherited from the global
config with no repo-local entry. So files an agent has rewritten sit in the working tree as **LF**,
while files untouched since the original clone are still **CRLF**.
The tree is mixed, and git's constant "LF will be replaced by CRLF the next time Git touches it"
warnings are that state, not noise.

Consequence: any tool that compares generated text against file text reports differences that are
not there. `generate_preset_stdev --check` reported **757** differing lines in the main tree and
**1272 of 1272** in a `git worktree add` checkout of HEAD. The true content-level figure is **6**,
and all six are whitespace — `dmgToA:0` against `dmgToA: 0`, every numeric value byte-identical.
The five "newly differing" files were exactly the ones no agent had rewritten, which is also why
`presets_immunities_and_abilities.js` moved between the differing and matching lists with nobody
editing it.

**To get a truthful baseline**, force the checkout to match the working tree, scoping the setting
to the one command:

```
git worktree add <path> <rev>
cd <path> && rm -f <the files> && git -c core.autocrlf=false checkout -- .
```

**Never use a bare `git config core.autocrlf false` inside a linked worktree.** A linked worktree
shares `.git/config` with the main repo, so it writes the setting to the *repository*, and every
later `git add` then stores CRLF verbatim. That is exactly how this file came to be committed as
the only CRLF blob in the tree — `e8a403b`, a 9792-line diff for a 70-line entry, normalised back
in `b463270` and the stray config entry unset. The `-c` form is per-invocation and was verified not
to persist: it checks a file out at 0 CR bytes where `-c core.autocrlf=true` gives 129, and
`.git/config` is untouched either way.

Then copy the uncommitted files in, and the comparison measures content. Confirm with
`tr -cd '\r' < file | wc -c` — **not** `od -c | grep -c '\r'`, which counts lines of `od` output
and returns the same answer for LF and CRLF files. That mistake cost a second pass here.

G05.D's agent reported the 1272 as proof its failure was pre-existing. The conclusion was right and
the evidence was void — the same shape as the four below.

## 2026-09-16 - C09.c.D / C09.c.M Land Linking and Nature Link

One calc key, two per-build chain placements. `spells.ini` [16] is `CastingLocation=1` on base CoM2
(overland only, so it joins the leading overland group) and `2` on Warlord, which takes an ordinary
combat position. Group 1 on both, so no permanent-Fantastic refusal. CoM 1 is the only DOS build
with the key: MoM keeps Path Finding in the `0x80` slot, so the carrier stays version-scoped — and
unlike Endurance, that slot *is* genuinely reused, so `versionScopedCarrier`'s halt text is true of
it.

**The fourth true-conclusion-false-reason in a row.** The scoping was justified by claiming
`BU_Apply_Specials` carries per-build applicability in its address annotations, and that Land Link
at `com1:0x8F75C` lacks the `131:`/`160:` addresses its Iron Skin neighbour has. Void:
`unitcalc.c` is preprocessor-split, `#if BUILD == MOM131 || CP160` at `:736-968` and
`#elif BUILD == COM1` at `:970`, whose header says every statement in that branch carries the com1
address alone. *No* statement there has MoM addresses. The Iron Skin "with all three" is `:791`,
inside the MoM branch; the one beside Land Link is `:1092` and looks identical to it. The comparison
crossed the branch boundary. The conclusion survives on a scan of `:736-968` finding
`UE_PATH_FINDING|UE_LAND_LINK|0x00000080` **nowhere**.

Coverage went **down**: the new fixture duplicated `landLinkingFantasticDefenseCoM2`, because
`presetIdentity` (`card_state.js:327-331`) regexes `unitType: 'fantastic_nature'` into
`baseFantastic: true`. Deleted, discriminator moved into the survivor's rationale.

**Three "the only fixture" claims in this row's prose were false**, and the row had re-touched one
of the lines while carrying it forward. `raiseDeadBeforeLandLinkingCoM` is a third `com_6.08` Land
Linking fixture and a *positive* one (atk 1 → 3, expecting 3.000). That killed two filed rows:
**F215.2** asked for a positive CoM 1 assertion that already exists, and **F216**'s degenerate
subgroup now has three members signing `0/3`, `0/2`, `0/2` where `versionDifferenceGroups` fires
only on `distinct.size === 1`. Both deleted.

Note for any row that reads a fixture's `version:` field: under `npm test` the fixture's own field
governs, not `TEST_TREE` grouping — `preset_checks` hands every fixture `startVersion` and only
re-reads `evaluated.state.version` when `--chained`. F215's own `blackSleep` row warns about the
opposite, which is the browser's behaviour.

Filed out of it: **F300** (CoM 1's Land Link ranged arm admits gaze, calculator tests breath only),
**F301** (that block's `bu->melee += 2` is ungated where the calculator gates it, and all three
sibling writers in the branch *do* carry `if (bu->melee > 0)`), **F302** (provenance anchors hash
`{versions, citations, sourceDigests}`, not the function body, so logic can change under a VERIFIED
anchor). **F295** widened to the four `EncLandLink` script writes.

## 2026-09-16 - C09.b.D / C09.b.M Endurance and Lionheart

Both keys onto native execution, and no value moved on any of the 96 probe rows that still produce
values. The qualifier matters: 24 rows changed from producing values to *halting* — MoM × Endurance —
which is the mirror of the halt C09.a.D introduced off MoM and is unreachable from the UI, but is a
behaviour change and should not be filed under "no change".

The row's real substance was a `CastingLocation` byte. Endurance's `spells.ini` [123] is `1` —
overland only — where Iron Skin and Insulation are `0`, which genuinely admits either arm. So
modelling Endurance's combat arm would have been a named deviation, not a shortcut, and the faithful
path made it an overland request. Endurance is base CoM2's first overland cast; the entire overland
apparatus had lived inside a Warlord branch. The cost turned out to be a hoist rather than new
machinery, because `beforeRequest`, `finalize` and the eight `modern.overland.*` routines were
already built for every modern program. `a:modern.enterCombat` and `.context` widened to
`SCOPE_MODERN` as a consequence.

**The lesson of this row is a false fact I introduced myself.** I read
`R6.1a.evidence.md:221-229` — a table headed `| # | mom131 / mom160 | com1 |`, listing **block order
inside `BU_Apply_Specials`** — as a statement about bit ownership, and concluded that MoM's
`0x00002000` belongs to Black Channels. It does not: `unitcalc.c:32` gives Black Channels
`0x00000010` and `:44` gives Endurance `0x00002000`, one header covering all three DOS builds, and
`MoM binary analysis.md:129` decodes MoM's own mask the same way. I wrote the error into the evidence
packet, repeated it as fact in the implementation brief, and it reached nine code sites across five
files before the review caught it.

What is true is narrower and more interesting: MoM **carries** Endurance at `0x2000` and items grant
it (`131:0x8E201`), but MoM compiles no Endurance *stat* block — the `defense += 2` is `com1:0x8F439`
alone — and MoM's only consumer is movement, `moves2 += 2` at `131:0x9860E`, which is out of the
calculator's scope. CP 1.60 even has a to-block line for it, marked NOT EXECUTED.

That correction changed the design. The first pass had excluded MoM from the carrier via
`versionScopedCarrier`; the revision deleted the exclusion, because that mechanism exists to make a
*reused* slot unrepresentable and says so in its own halt text — and Endurance's slot is reused by
nobody. Keeping the guard would have replaced one false statement with another, inside an error
message. The faithful identity is `dos: 0x2000` on all three DOS builds, and the real constraint was
never the carrier list: MoM's origin table gives the key no row, so a MoM card stating Endurance
halts at the seed. Verified after the change — both MoM builds still halt.

Three claims went the other way, and are worth recording because two of them were withdrawals rather
than fixes. The "modern Lionheart melee gate mismatch" is not one: `hasMeleeAttackAt` is
`runCtx.base.atk > 0` and the binary's gate is `if B.attack > 0`, the same base record. The ranged
gate is not a divergence either — `isNonMagicalRangedFieldSlot` selects by channel identity, not
occupancy, so a typeless field passes exactly as `Ismagicalranged` returning False for `rt < 1` makes
it pass in the engine. What that investigation did turn up is a stale reference row still naming a
deleted `lionheartRtbMod`, filed as F298. `LionheartoldHPBonus`, which the binary adds to both
`goldhp` and `hp` and the calculator drops silently, is F296.

The fallback key in `derivation_stages` moved again — `lionheart` → `animated`, chosen from outside
C09 this time, so the next row in the group need not move it a third time. C09.a.D had already moved
it once and predicted exactly this.

## 2026-09-16 - C09.a.D physical armor/strength, absorbing C09.a.M

Three keys — Iron Skin, Stone Skin, Giant Strength — off the flat path onto native execution. The
migration moved no number: a 66-row A/B probe over all five builds and every key subset is
byte-identical once the `mode` field is normalised. 51 rows switch to cast; the 15 that stay flat
are the `none` subset, which marks no key and so has no cast to admit.

Iron Skin forced the scope. It is one step and one `SCOPE_ALL` origin row shared by all five
versions, and the audit that ties a field-map entry to a positioned `buffs:<key>:cast` step applies
across that row's whole scope — so it cannot be half-converted. C09.a.M was absorbed rather than
leaving DOS reading the record while modern read the ability map.

Admission had no class to key on. No SPELLDAT class and no SI is recorded for any of the three, and
`P1.3` recovers a class per spell from its live entry, so C08.D's class-keyed gate could not be
mirrored without inventing one. The evidenced non-class form — controller-is-caster plus the
three-carrier presence test — is what `holyWeapon` and the elemental pair already use. On the modern
side `spells.ini` [24] is group 1, so Iron Skin takes Guardian Wind's admission and a permanently
Fantastic target does not refuse it; that is now the row's discriminating fixture, because group 1
gives 3.000 where a group-15 gate would give 8.000.

The reused CoM 1 slots are the hazard worth remembering. `UE_FOCUS_MAGIC = UE_STONE_SKIN` and
`UE_ORIHALCON = UE_GIANT_STRENGTH` are `#define` aliases, so a raw-bit Stone Skin test on CoM 1
reads Focus Magic's bit. The field map gained an optional `versions` list — presence, not a
differing mask value, since no mask value differs by build. The first attempt claimed that made a
wrong-build read "unrepresentable" and it did not: eleven sites still index the map directly, safe
only because their key lists exclude the new keys. The review caught the overclaim, and the fix was
to make the claim true rather than soften it — a scoped entry's `dos`/`modern` are now throwing
getters with the identity behind a `WeakMap`, so `UNIT_ENCHANTMENT_FIELDS.stoneSkin.dos` halts, and
an `ability_origins` block fails if the guard is removed.

Two more claims were true in conclusion and false in reason, which is the pattern this row kept
producing. Giant Strength's melee gate moved to the running record, and the comment said no DOS
writer reaches melee in between; in fact `c:level`, `c:weapon` and `c:chaosSurge` all write it
directly. The conclusion holds because each is a positive write gated on the running `u.atk > 0`, so
melee keeps the sign it had at `base.atk` — which is what the comment says now. And the report
claimed the corpus already pinned every number these keys produce; it did not. The three Iron/Stone
Skin fixtures state no version at all and default to MoM, so modern Iron Skin had no fixture and the
admission choice had nothing pinning it. Three fixtures were added and fourteen duplicated
assertions removed from `derivation_stages`, where they were a second home for facts the corpus
holds.

Both halves of this row ran as subagents — implementation, then revision — with the coordinator
verifying every reported number on its own unpiped run. Worth recording that each agent's *counts*
survived independent checking and each agent's *prose* did not: the first overstated the probe as
"all 66 rows moving", the second's review misattributed a line number by two. The numbers were the
trustworthy part.

F243 turned out to be implemented but never closed — commit 0ac43e0 landed both the live-figs seed
and the positioned `alumniOfAcademy:figures` step, and its report records no outstanding decisions.
Only the closure was skipped, so its body is deleted here. The `F279.5b20`/`5c23`/`5c25` and
migration-plan references stay: they are dependency history, not pending work.

## 2026-09-16 - F282 Fiery Fury joins the modern cast scope

Straightforward in outline — add the key, add its handler — and the interesting parts were all in
what "add the key" turned out to touch.

The scope gate is narrower than its siblings and the reason is the spell table, not the mechanic.
Guardian Wind and Flame Blade are records both modern builds ship; base CoM2 has no Fiery Fury at
all, because its `spells.ini` [86] *is* Flame Blade, while Warlord moved Flame Blade to [281] and
gave [86] to Fiery Fury. So the key needs a Warlord-only test or a base CoM2 card states a cast
against a record that does not exist. That also turned the stale "stays outside the scope"
assertion into a genuine version-difference check rather than a flipped expectation.

[86] is `SpellTypeGroup=1` — an ordinary friendly unit buff with no target predicate — so the
group-15 permanent-Fantastic refusal does not apply to it, and the handler's existing
`key === 'flameBlade'` keying already expressed that without modification. This is where F281 paid
off: had Fiery Fury been group 15, admitting it would have *depended* on the combat-summon record
ruling instead of merely following it.

The handler could not use `UNIT_ENCHANTMENT_FIELDS`. That map is deliberately the set of carriers
every version can hold, and Fiery Fury is Warlord's own spell, so `field.modern` would have been
`undefined` — and an `undefined` key in the presence test reads as absent, silently admitting a
duplicate cast. It names `EncFieryFury` directly, as `modernFlag` does.

Clearing the mark is what makes the handler's native write the single route: leaving it set would
have let `buffs:fieryFury:cast` fire alongside it and write the flag twice. Measured after the
change — one `fieryFury.write` invocation, one execution-trace firing, none in `statTrace`. The
comment that said the key is "deliberately NOT cleared" was inverted by this row.

The A/B probe found something the suite could not: admitting one key moves **every** key on the same
card onto the native path, and eight base-Fantastic rows carrying Destiny or Flame Blade lost
packages the flat path had been granting them. That is the engine's own group-15 refusal finally
applying — Apotheosis is `SpellTypeGroup=15` in `spells.ini` [229] — so the cast path is right and
the flat path was wrong. My first reading blamed my own `castMarks` edit; probing `destiny` alone,
with no Fiery Fury on the card, showed the same refusal and proved it pre-existing. Filed as F293.

One citation this row got wrong, and it was mine: the new evidence helper cited `COSpell.CAS`, whose
only `EncFieryFury` write is inside the Power of Chaos mass-grant, a different spell handing out a
bundle of flags. `COSpell.CAS` has no `SP=SFieryFury` branch; the combat cast is engine-native and
the only scripted handler is overland. I had taken the citation from a pre-existing comment without
reading the script — and that comment carried the same error, which is now corrected in place.

Verification cost six runs and every failure was self-inflicted: two wrong diagnoses made before
reading the output, a citation fixed in the wrong file while a scan naming the right one sat in
front of me, and three consecutive verification scans that could not fail. The last flagged ten
correct comments because it cut the gap text at `pointer=` rather than `; pointer=`, leaving the
field separator inside every capture. Worth remembering: a check that cannot distinguish pass from
fail is not evidence, and should be tried against a known-bad case before being believed.

Review was a substitute same-model Claude reviewer, recorded as an approved deviation — the required
GPT reviewer is out of credits until 2026-09-20. It returned "not ready to close" with four required
findings, all accepted, including the citation above. Not cross-model corroboration.

## 2026-09-16 - F281 combat-summon base Fantastic

The task framed this as two records disagreeing and asked which one the engine's own test reads.
The framing is wrong, and that is the finding: there are **two engine writes, not one record
question**. `CombatSummonUnit` writes permanent `BaseUnits[Mx].Fantastic` at `$005CBFF2` and only
then calls `RecalculateUnits` at `$005CC061`; the recalculation's own head re-asserts the same flag
on the calculated record at `$00599FA8` (`if Units[i].combatsummoned then Units[i].Fantastic :=
True`, rated exact), before the `UnitCalcPre` hook. Both records end up Fantastic, so no record
answers "not Fantastic" for a combat summon and the published `baseFantastic: false` was simply
wrong rather than one defensible reading of two.

The anchor review: `$005CBFF2` disassembles to `c684826718ac0101`, byte-identical to the
`R9-G1a-R2.evidence.md:183` ledger row, and an inbound scan of `$005CBFC6..$005CBFFA` reports the
span nested inside no branch — the two internal branch targets are the range-check and overflow
stubs. So the write is unconditional, matching `R9-G1a-R2.evidence.md:23-25`. No Method B round was
opened: the routine is already reconstructed and merged from independent derivations, and this was a
check against that rather than a new reconstruction.

That narrowed the defect considerably. `a:combatSummoned` already modelled `$00599FA8` correctly and
at the right rank — its `PROVENANCE` cites that very span — so nothing needed re-ranking or
deleting. What was missing was any flat-path model of the *permanent* write; the cast path already
had one. The new `combatSummonPermanentFantastic` supplies it at template rank, which is where the
engine's permanent record already holds it.

Three homes were rejected, and the reasons are worth keeping because each is enforced mechanically.
The identity seed is pinned by a *source-text* check to the five stated-identity spellings (F267.6)
and three `cast_execution.js` domain callers read it. A `statStep` cannot reach it — no phase runs
before `stats.js:126` takes the scalar, and a template-phase write would break the cited F267.1
invariant. And the citation could not sit on the record-literal spread at all, because
`discoverFormulaSites` only recognises step-shaped sites and `directFunctionIds` named functions.
The named-function shape is what satisfies all three at once.

Two corrections to my own working assumptions, both caught late. First, `a:baseCopy` ranks *before*
`a:combatSummoned`, so this moved `ctx.base.fantastic` as well as the published value — about twelve
gates, not two. I had it backwards from a survey and only caught it because `ffRegularBonusAt`'s +3
disappeared. Second, and worse: I declared the Fiery Fury fixture non-discriminating and re-aimed it
on that basis. In this model only First Strike suppresses a counter — a unit that dies in the
exchange still counters — so the original hp 8 *did* discriminate, and my hp 6 made it weaker. The
review caught it. The root cause was reasoning about the ELSE arm rather than running it, and the
same trap nearly repeated on the Flame Blade fixture, where the `d:flameBlade` step's "+1 per owned
slot" is only part of what the Warlord combat cast does (+3 melee plus an unconditional
`SFireBreath += 1`, 4.300 from base 1).

A consequence the suite could not see: the ruling changes **Flame Blade's admission**. Group 15 is
`SGUnitBuffNormalUnit`, whose gate reads the permanent flag, so a Combat Summoned card is now
refused outright. That is binary-faithful but was unwitnessed, and it now has a fixture. A sweep of
every existing `combatSummoned` preset found nothing else moved silently: Breakthrough's gate
already carries its own `combatSummoned` term, and `holyArmsRefusedCombatSummonedCoM2` already
agreed with the binary.

Review was a **substitute same-model Claude reviewer**, recorded as a deviation the user approved —
the required GPT reviewer is out of credits until 2026-09-20. It states itself that it ran nothing
and corroborated none of the counts, the probe or the disassembly. It is not cross-model
corroboration and should not be read as such.

## 2026-09-16 - G01.M modern light, darkness and prayers

The modern half of G01, and the answer has the same shape as G01.D's: every one of the eight keys
is a combat global or a wizard global, never a bit on the unit. `Units.RecalculateUnits.pas` reads
`inferred_CombatGlobals[ownCG][CGHighPrayer|CGPrayer]`, `[3 - ownCG][CGBlackPrayer]`, either side's
`[CGDarkness]`, `[CGSupremeLight]`, and `Wizards[n].GlobalEnchantments[GEEternalNight]`; Warlord's
script arms ask `HASCOMBATGLOBAL` and `ETERNALNIGHTCOUNT` for the same facts. `stats_origins.js`
already filed all of them `nonRecord`, and the marks are correspondingly left uncleared in
`castMarks`: the gates are prepare-time closure constants over that very map, so a clear deletes
the write rather than positioning it. No writer was added and no cast request: none of these is a
unit cast, which is why `CAST_REQUEST_CHAINS` gains nothing.

Where the modern half differs from the DOS one is the domain. `unitCastDomain`'s `input:` loop
admitted `trueLight`/`darkness`/`enemyEternalNight` for DOS builds only, so the modern row had to
add that admission as well as the selection; on the DOS side the three context keys already reached
the domain and only the selection was missing.

Three version splits fall out of the sources rather than being chosen, each asserted both ways.
Base CoM2's prayer block is an `else if`, so High Prayer supersedes Prayer; Warlord's `!NOPRAYER!`
arm adds +1/+1/+1 back when both globals are up and writes no To-Hit/To-Block, so the pair reads
7/6/9 there against 6/5/8 in base CoM2, with To Block 0.4 in both. Warlord's `!NOETERNALNIGHT!`
Poor Vision arm costs a non-Death unit 2 Ranged that base CoM2 never charges. True Light is
Warlord's alone among the modern builds, and a stated base CoM2 True Light keeps rejecting, since
the migration plan leaves that matrix-only control to U02/.5a. Supreme Light, by contrast, is both
modern builds' — the mirror of the DOS half, where it is CoM 1's alone.

One gap is stated rather than closed: the modern Supreme Light arm ends with
`U.EnchantmentFlags[EncSupremeLightRegen] := True` (`:2641`), a real native carrier write with no
modelled consumer. Regeneration is out of project scope and nothing on either path reads the flag.

The row also repaired two pre-existing order checks, and the reason is worth keeping. Native
execution runs the modern recalculation twice, once before the cast is admitted and once after.
Both checks projected the whole `statTrace` and used `indexOf`, which finds the first occurrence,
so once these globals qualified they compared an entry from one pass against an entry from the
other. The Misfortune-versus-Supreme-Light case is the sharper one: Misfortune is an admitted cast
whose mark is cleared, so it writes only in the post-cast pass, while Supreme Light is an uncleared
global writing in both. Both now slice to the final pass. The numbers never moved — the A/B probe
found cast and flat identical on every one of 900 rows — so what was wrong was the question the
checks asked, not the engine.

## 2026-09-16 - C11.M modern material/elemental/Rust closure

C11 owns five control keys and three of them were already migrated when this row came up: the
elemental pair by F272.3 in all five builds, and Rust by its own group-16 handler and the nine
permanent clears. So the modern half is Warlord's Insulation and Transmute Equipment, and unlike
C11.D — which closed with no `Calculator/` change at all — both of these genuinely forced the whole
run flat and both needed a carrier.

The two take different routes, and the deciding fact is one byte of `spells.ini`. Insulation is
[252], `SpellTypeGroup=1`, `CastingLocation=0`: an ordinary combat cast, combat carrier,
`continueModernCombatCast`, no target predicate. Transmute Equipment is [264], group 15,
`CastingLocation=1` — overland only — so it takes the same generic overland store the Sanctify /
Spirit Link / Apotheosis handlers use, and its request has to precede combat entry. That store's
own fragment is what licenses the reuse: it admits exactly the groups whose `SpellGroup - 1` is 0
or $0E, which is groups 1 and 15, so a group-15 overland cast reaches it just as a group-1 one
does. Slot 264 is also not one of the slots the overland continuation tests for specially (229 and
168), so it takes the ordinary single `$5C5032` recalculation rather than Apotheosis's extra call.

Insulation is the carrier lesson for the fourth row running. Its one consumer, `b:insulation`, read
the card's ability map, so under native execution — which clears the mark and admits a request —
there was nothing to read. The script itself asks the record,
`GetEnchantmentFlag(U,EncInsulation,0)`, selector 0 being the calculated aggregate, so the gate
became that read and `buffs:insulation:cast` now writes the combat layer the merge folds into it.
The execution trace shows the gate working in a way a card-mark gate could not express:
`b:insulation` is **skipped** on the recalculation before the cast is admitted and **applied** on
the one after. Publication needed the same treatment — the finished record's flag, not the cleared
mark, or an admitted Insulation would grant its three immunities and still publish `false`.

Transmute Equipment's writes were already built (F256.2) and are reused as the handler's writers
rather than reimplemented: the OLSpell arm clears the overland flag, sets the permanent one and
re-equips a non-hero, which is exactly the two existing steps. Its group-15 gate moves from the
flat path's calculated `u.fantastic` to the permanent `BaseUnits[].Fantastic` the group actually
reads. The published weapon is `adamantium`, not `magic`: `EncAdamant` overrides `EncMithril` and
`EncMagic` in the quality ladder, which is worth writing down because guessing `magic` from the
three flag writes is the natural mistake and a check caught it.

This row also closed the cell T07.M left open. The Warlord adamantium+orihalcon pair was the one
modern loadout combination still forcing flat, and by a producer T07.M did not own:
`training:transmuteEquipment:materialGrant` fires exactly on that pair. It is covered rather than
excluded now — `pilot.prepare` runs the training steps into the permanent record before the first
recalculation copies it, so the grant writes on the native path as on the flat one.

Two citations are UNVERIFIED with their gaps stated rather than promoted. `insulation:cast` is the
ordinary cast-landed assumption every `buffs` cast step carries. `transmuteEquipment:overlandSource`
is the more interesting one: the generic overland store is reconstructed and its three sibling
formulas share one anchor hash, so promoting it is a one-line manifest addition — but the reviewed
span was read for those siblings and no anchor review was performed for this id, and T07.M's nine
Rust clears set the precedent for not claiming a review that did not happen.

## 2026-09-16 - T07.M modern stated loadout

The modern half of T07 is not the scope-only row it looks like. `pilot.prepare` already runs
`training:veterancy`/`weaponQuality`/`armorQuality` into the permanent record, and the modern
consumers (`c:level`, `c:weapon`, `c:orihalcon`) read those record fields directly, so a 576-row
published-stat A/B showed zero divergence and the row looked done. The existing
`resolution_steps` weapon-immunity family is what said otherwise: flat publication *derives*
`encMagic` from the finished material, while cast publication reads the calculated record's own
`EnchantmentFlags.EncMagic`, and nothing wrote it. `ApplyMagicWeapons` writes it itself, first
thing inside the material block - `if b then Units[i].EnchantmentFlags[EncMagic] := True` at
$00598EA7 - and `c:weapon` had never modelled that write. So a stated modern material lost its
Weapon Immunity bypass the moment the input started running natively.

Worth keeping: this is T07.D's carrier lesson with the carrier one layer over. On DOS the missing
carrier was a permanent field (`mutations`); here it is a *calculated* one, and the flat path hid
it by deriving the same fact at publication instead of writing it. A published-stat A/B cannot see
it either, because the bypass is a per-attack property - C11.D's trap, hit again from the other
side.

The rival King of Underworld term ($00598E96) is not a gate on the new write. The flat term it
mirrors carries none, and `encMagicIndependentOfMaterial` is published separately so the grants
that survive suppression stay distinguishable; suppression is applied where the enemy context is
known.

Second-order, and all forced rather than chosen: the canonical version-scope sweep states
`level: 'elite', weapon: 'magic', armor: 'orihalcon'` on every unit type it visits, so a stated
loadout had been forcing whole-run flat fallback and an entire family of cast-executor steps had
never been swept. Admitting the loadout brought 12 steps into the registry at once
(`a:modern.combatSummon.identity`, the `enterCombat` pair, the nine Rust permanent clears) and let
26 entries out of `unreachedByTheSweepEntries`. The nine Rust clears had been built by a loop, so
no literal step id existed for a citation to bind to; they are unrolled now, in the shape the
Apotheosis clears already had, and cited UNVERIFIED with the gap stated - the COSpell `!NOTRUST!`
span that `rust:material` cites was reviewed for the weapon-material projection, not for these
nine writes.

The F245 Spirit Link check needed restating, not weakening. Its card states a level and a material,
so it runs cast now, and both its assertions were reading flat-mode trace artifacts: the permanent
write is `spiritLink:script:level` against `BaseUnits[0]`, which `publish` filters out of
`statTrace`, and `c:level:fantastic` does fire in cast mode - in the recalculation passes *before*
the cast, where the permanent Fantastic flag still stands (indices [4, 9], clear at [15]). Flat has
no pre-cast pass at all, which is why it never fired there. The published value never moved.

The Warlord adamantium+orihalcon pair stays flat, on one unresolved cell:
`producer:transmuteEquipment:0`, whose step fires exactly on that pair. That is C11.M's, and either
material alone qualifies.

## 2026-09-16 - C11.D DOS elemental closure

C11.D turned out to be a verification row, not a wiring row. The plan's C11 owns five keys;
three (`insulation`, `rust`, `transmuteEquipment`) are Warlord-only and belong to C11.M, leaving
the DOS half of `resistElements`/`elementalArmor`. F272.3 had already migrated those two requests,
and T07.D and C08.D had since admitted the loadout and blade/wind keys, so every DOS combination
already qualified: a 144-row sweep found 130 cast, the 14 flat rows being the empty baselines and
CoM 1 Metal Fires (no such block compiled, C08.D). A 42-row companion sweep left 12 flat rows, all
owned elsewhere - marked magic/missile immunity (C01.D), an unrecognized summon source (G06), MoM
`training:armor` (CoM 1-only), CoM 1 Metal Fires.

A forced-flat A/B over 324 cast rows diverged on `weapon`, `atk`/`rtb`/`flameBlade` and `toHitRtb`,
and none of it is elemental: the same diffs reproduce with no elemental mark at all, being the
pre-existing `fantastic:weapon` divergence, T07.D's `Weapon_Plus1`/level carriers and C08.D's
class-15 refusal. The forced-flat side is the unfaithful one in each.

Worth keeping: the elemental bonus is a per-attack defense/resistance write and moves no numeric
card stat - only the published ability boolean - so a published-stat A/B is vacuous on it. The
36-row combat A/B (0 mismatches) is what actually sees it. The same fact shaped the new checks:
they assert through `resolveCombat`, on cards held in cast mode by an unrelated admitted key so
the comparison does not straddle two execution modes.

## 2026-09-13 - F242 Rust permanent clears

Admitted Warlord Rust now runs nine source-ordered permanent aggregate clears inside
`modern.cast.script`, after the native combat `EncRust` store and before combat recalculation.
Material scalars clear at the matching Magic/Mithril/Adamant/Orihalcon store. Combat, overland and
item carriers survive and can re-merge; innate Missile Immunity remains independent. Numeric
witnesses distinguish cleared Lava Smelter protection from the Golem item grant that reasserts.
The whole-run flat path retains its old weapon-only Rust approximation for F279.5.

## 2026-09-13 - F276 calculated Rust admission complete

Warlord Spirit Link and Apotheosis now run through their evidenced overland stores, native
recalculation schedule and persistent transformations before Rust reads the calculated Fantastic
field once at request admission. Qualified Spirit Link + Apotheosis admits Rust; qualified clergy
+ Sanctify refuses it. Other historical identity/control families remain on the explicit whole-run
flat fallback until their dependencies are sourced.

Claude Opus low review found one medium executable defect and audit/completeness findings; all were
resolved. Final `npm test` passed 1,248 fixtures, 4,960 moment comparisons, 24,960 category
comparisons, 36,407 Node assertions and the 459-formula provenance audit. Source, review and closure
artifacts are in `Reference docs/Caster binary/F276-*` and `.reviews/rust-four/REPORT.F276.md`.

## 2026-09-13 - F272.2a native Rust clear-target presence complete

[Source and handoff](Reference%20docs/F272.2a.rust-presence.md) records native Guardian Wind,
Flame Blade and Transmute Equipment carriers, grant producers, separate permanent/combat
origins, repeated Guardian consumers and saved DOS mask semantics. Elemental fields are reused.
Rust admission and clears remain with F276/F272.7/F242; whole-run qualification is unchanged.
The remaining requested breath-channel allocation belongs to F279.5 and must not be mistaken
for admitted Flame Blade state by F242.

Opus 5 low review and focused continuation resolved the findings, including the source-backed
Guardian carrier rebuttal. Revised npm test passed 1,246 fixtures and 36,155 Node assertions;
the preceding full test:all passed all 86 browser tests. Review artifacts and closure are in
`.reviews/rust-four/REPORT.F272.2a.md`. Unrelated working changes are preserved.

## 2026-09-12 — F279.3b Holy Weapon pilot complete

The [five-version pilot](Reference%20docs/F279.3b.holy-weapon-pilot.md) now supplies qualified
record initialization, admission, native source writes, repeated routine arguments and shared
publication. [Function-call diagram](Reference%20docs/F279.3b.holy-weapon-flow.html) shows the
qualified domain and temporary flat fallback. A fresh qualified 1.31 combat cast is present
but not consumed by its constructor's permanent/item mask; unqualified inputs can retain the
old flat result until their migration. Other active effects/grants remain outside this pilot.

Claude Fable 5.1 medium review found no reachable faithfulness error; trace/field projection,
validation and documentation findings are resolved. Ordered repeated production requests
verify first-admitted/second-already-present behavior. Final test:all passed 1,189 fixtures,
34,554 Node assertions, citations and 81 browser tests. Desktop/mobile diagram QA passed.

## 2026-09-11 — F279.3c outer cast executor

The separate-record outer executor, versioned call scaffolding and nested write snapshots are
implemented. [Handoff and call diagram](Reference%20docs/F279.3c.cast-execution.md) describe the
qualification boundary; the qualified production integration is described in the
[Holy Weapon pilot](Reference%20docs/F279.3b.holy-weapon-pilot.md). The executor alone
claimed no numeric correction. Source-projection qualification is explicit in the ledger and
provenance audit; no opaque-call or whole-lifecycle equivalence is assumed. Claude review fixes
are resolved. Final test:all passed 1,179 fixtures, 34,290 Node assertions and 81 browser tests.
The TESTS family-description update is proposed in PROPOSALS.md.


## 2026-09-11 — F279.3a invocation and trace representation complete

Existing calculation calls now carry separate invocation and source-occurrence identities,
copied arguments and live record bindings. Repeated calls retain their trace order; hovers
show call labels only when a routine repeats. Numerical schedules remain unchanged.
[Execution diagram](Reference%20docs/F279.3a.execution-representation.svg) marks the remaining
outer-executor and Holy Weapon integration sites; their current state is in the pilot handoff.
Claude review findings are resolved. Validation passed:
81 browser tests, then final assertion corrections passed 34,211 Node assertions, all presets
and citations, plus 13 affected hover tests. The 64,456-case comparison found no numeric changes.

## 2026-09-11 — F271 source-input migration complete

The merged-input API, reverse splitter and unused DOM adapters are removed. Inputs retain
separate innate and marked maps; calculated output and stored control formats are unchanged.
The [input-flow diagram](Reference%20docs/F271.source-input-flow.svg) shows the completed boundary
and the remaining F279 execution work. Sol high approved the final tree. All required checks
passed: 80 browser tests, 34,145 Node assertions, all presets and citations. Every one of the
64,456 generated inputs is explicit. No provenance-manifest change was needed.

## 2026-09-11 — F271.5 tool and page-test callers converted

Seven files now preserve sources through generation, diagnostics and page-evaluated inputs.
All 64,456 generated cases are explicit; refusals remain unchanged. Existing numeric outputs
are unchanged; received-only aura inputs no longer falsely echo a provided value. Sol high
review fixes are applied. Required tests passed: 34,143 Node assertions, all presets/citations
and 12 modifier-trace browser tests. Hidden-source sweep: 503 pairs, zero numeric leaks.

## 2026-09-11 — F271.4 custom matrix projection complete

Custom matrix rows now retain innate and matrix enchantment controls through the shared
card projection, fixing the overwrite of provided aura values. The existing maximum rule
is unchanged: with base attack 5, provided 5 and received 3 give 5 + max(5, 3) = 10.
Sol high review and all required checks passed: 79 browser tests, 34,123 Node assertions,
all presets and citations. Unused DOM adapters are recorded for F271.6 removal.

## 2026-09-11 — F271.3 remaining unit checks converted

Fifteen files now preserve source inputs through their factories and sweeps; source-neutral
consumer checks cover separate origins and cross-origin pairings. The Windows source-reader
failure is fixed. Sol high review findings are resolved. Final npm test passed all 1,179
presets, citations and 34,123 Node assertions. Of 23,376 instrumented derivations, only the
intentional rejection and two F271.5 generator forwards used nonstandard input shapes.
The [inventory](Reference%20docs/F271.1.source-input-inventory.md) corrects that forwarding dependency.

## 2026-09-11 — F271.2 derivation checks converted

Main derivation and range/level inputs now state their sources explicitly. All 329 targeted
assertions passed over 150 calls; expectations are unchanged. Sol high review found no
defects. Required full tests passed citations and all presets, then reproduced the existing
identity-reader CRLF failure. F271.3 owns that repair and the remaining unit-check migration.

## 2026-09-11 — F271.1 source-input inventory complete

[Inventory](Reference%20docs/F271.1.source-input-inventory.md) assigns 23 caller files to
F271.2–.5, including source-neutral test combinations and the generator assertion revisit.
Sol high reviewed the actual sources after Claude's quota failure; all findings resolved.
No calculator code changed. Pre-conversion presets and citations passed; the Node baseline
stopped at a CRLF-sensitive source scan in identity.js, owned by F271.3.

## 2026-09-11 — F279.2 design approved and complete

[Design](Reference%20docs/F279.2.cast-execution-design.md) and diagram separate requests,
records and call occurrences. Claude review fixes and the user's approved contract changes
are applied; `CLAUDE.md` owns the rulings. Links and diagram checks pass. No calculator code
changed. F271.1 inventories source-qualified callers next.

## 2026-09-11 — P2.1 modern Holy Weapon links complete

[Evidence](Reference%20docs/Caster%20binary/P2.1.evidence.md) adds the bounded target and
animation continuations: 273 instructions plus 28 data bytes, one Astra/Claude Method B
packet. Stable slot/group checks preserve the earlier target result; renderer completion
connects to the known effect wrapper with live state. Opaque earlier helper/initializer
boundaries remain explicit. Thirty extent checks, links, byte/hash joins, diagram inspection
and citations passed. No calculator behavior changed. F279.2 is next.

## 2026-09-11 — P1.1 DOS cast-exit bridge complete

[Bridge evidence](Reference%20docs/DOS%20reconstructed/P1.1.evidence.md) adds 25 instructions
and joins CoM's cast exit to the existing aggregation/rebuild loop. MoM/CP retain their
opaque calls and far return. Astra/Claude Method B completed; live stack and argument
conditions are explicit. No calculator behavior changes. P2.1 is next.

## 2026-09-11 — P1.1 and P2.1 approved

The user approved both bounded reconstruction packets. They are queued before F279.2;
P1.1 executes first, then the combined P2.1 packet. Exact extents remain in the P1/P2
source inventories.

## 2026-09-11 — P8.1 MoM 1.31 invocation preparation complete

[Local-call ledger](Reference%20docs/DOS%20reconstructed/P8.1.mom131-specials-calls.md)
reuses all requested source: copied P OR I / M1 at the constructor call, B AND NOT P / M2
at the battlefield call, and local reset/retain witnesses. Holy Weapon is constructor-inline.
No new binary packet is needed. Claude Fable 5.1 medium review passed after quota reset;
minor scope/locator wording was corrected. Six links,62 existing locators and whitespace
checked. Required P1/P2 missing-link packets await approval before the dependent pilot design.

## 2026-09-11 — P2 modern Holy Weapon preparation complete

[Source-availability ledger](Reference%20docs/Caster%20binary/P2.holy-weapon-cast-boundary.md)
reuses the known target prefix, cast stores, post-store recalculation, caller prefix and
Warlord Tattoo Magic transfer. Remaining target and animation links are sized at273
instructions plus28 data bytes for one proposed P2.1 packet; approval was requested.
Sol high review and follow-up cleared the corrected menu/initializer, script and enclosing
validator boundaries. Raw counts/identities,21 local links and whitespace passed.
No new binary source or calculator change. P8.1 continues; required new evidence remains gated.

## 2026-09-11 — P1 DOS Holy Weapon preparation complete

[Source-availability ledger](Reference%20docs/DOS%20reconstructed/P1.holy-weapon-cast-boundary.md)
reuses the shared class-15 writer, MoM/CP local recalculation calls and CoM's known broader
aggregation/rebuild loop. The missing cast-exit bridge is sized at25 instructions; approval
for P1.1 was requested separately. No new source was derived. Sol high review corrected
opaque-call labels, post-call binding conditions and version-specific bridge claims; local
links, binary/data identity checks and scope boundaries passed.

## 2026-09-11 — F250.4 Illusion-refusal reconciliation complete

[DOS target-screen evidence](Reference%20docs/DOS%20reconstructed/F250.4.dos.evidence.md)
adds the Vertigo/Mind Storm battle-attribute refusal in all three builds.
[Modern caller/key evidence](Reference%20docs/Caster%20binary/F250.4.modern.evidence.md)
adds the Illusion-byte loader and conditional animation path into the existing effect guard.
Astra medium/Sol high completed both Method B units: 605 DOS and 398 modern instructions;
raw hashes, source/citation coverage, links and rendered diagrams passed. Full admission,
runtime installation and intervening state remain qualified. No calculator numbers or
provenance statuses changed. F250 is complete; P1/P2/P8.1 precede F279.2.

## 2026-09-11 — F250.3 DOS writer reconciliation complete

[Coverage ledger](Reference%20docs/DOS%20reconstructed/F250.3.reconciliation.md) maps all nine
keys using existing consumers and reviewed missing writers. The final overland True Sight
unit establishes the permanent enchantment store and conditional CoM1 Status clear. Astra
medium/Sol high completed Method B after Claude quota exhaustion; 373 instruction bytes,
hashes, three-build citations and rendered flow passed. Runtime loading, full admission and
enclosing timing remain qualified; full-pass equivalence is not established. The calculator
retains all 21 UNVERIFIED claims. F250.4 and the approved preparation tasks continue.

## 2026-09-10 — F277.2 invocation decision complete

The user selected [explicit invocations of one shared Specials routine](Reference%20docs/DOS%20reconstructed/F277.2.invocation-decision.md).
Sol high review clarified the open MoM 1.31 schedule boundary, copied enchantment arguments versus
mutable local state, and chain identity versus citation identity. F277.2 is complete; F279.2 owns
the representation design. The approved decision is proposed for contract persistence in PROPOSALS.
No calculator implementation changed.

## 2026-09-10 — F236.1 source distinction complete

[Holy Weapon source handoff](Reference%20docs/DOS%20reconstructed/F236.1.holy-weapon-sources.md)
separates direct casts, Holy Arms and Heavenly Light using existing reconstructions. Sol high
review corrected an overbroad handoff claim: grant predicates/destinations are established,
while the pilot still requires its separately scoped direct-cast admission and timing evidence. F236.1 is
complete; F236.2 remains for implementation. Links and task dependencies checked; no code changes.

## 2026-09-10 — F250.4 script-source reconciliation

[Script ledger](Reference%20docs/Caster%20binary/F250.4.script-reconciliation.md) resolves
Conjuring Pact's synthetic nausea input, Rebuild and Eye of Heaven from existing scripts/API
definitions/hooks. Conjuring Pact [343] is explicitly NonMagic; no Nausea-named record was needed.
Player-cast Illusion refusal remains the sole F250.4 source question. Representation/timing
discrepancies go to the existing migration owners. Sol high review revisions and citation checks
completed; no numeric change or new reconstruction.

## 2026-09-10 — F250.2 record ownership reconciled

The [modern cast evidence](Reference%20docs/Caster%20binary/F250.2.combat.evidence.md) now joins
its stores to the existing F264.1 accessor mapping and RecalculateUnits copy/merges:
combat flags belong to BaseUnits, in a different layer from base enchantment flags.
GPT-5.6 Sol high confirmed that correction and identified Rebuild's scripted writer as already
available; its scope was narrowed accordingly. F250.2 stays open for explicit remaining gaps.
No new binary derivation or calculator behavior change.

## 2026-09-10 — F250.3 existing-source reconciliation

[DOS coverage ledger](Reference%20docs/DOS%20reconstructed/F250.3.reconciliation.md) reuses A32's
battle writer and the nine existing consumers. The remaining named-writer/binding gaps are explicit;
F250.3 stays open. The unmerged handler extension is retained, not automatically resumed.
GPT-5.6 Sol high reviewed this Method A pass at the user's request and found no defects.
Citation/provenance checks pass; only documentation and comments changed.

## 2026-09-10 — Evidence-task scopes corrected

On the user's request, F250 now separates citation, interpretation, implementation and missing
reconstruction work, reusing A32 and the completed modern combat packet. F232/F235 use existing
script interpretation and implementation; F236.1 and F41 explicitly reuse their existing source.
Queue order and dependencies are unchanged. Unmerged F250.3 work is retained, with further
reconstruction subject to the corrected scope rather than an automatic packet continuation.

## 2026-09-10 — F250.1 spell qualification

The [eleven-key metadata report](Reference%20docs/Caster%20binary/F250.1.spell-classification.evidence.md) records both modern INIs after independent GPT/Claude derivation, reciprocal review and fresh revisions. Shatter is C2 [88] group 16 versus W [272] group 13; Weakness changes group 13 to 14. The three Warp controls share [89], without an EnchantmentID. Nausea has no named record; base Rebuild is absent. All present scoped records omit NonMagic, but the documented default sits under damage-spell parameters and does not establish per-handler blocking or DOS behavior. Cast provenance remains UNVERIFIED with narrower gaps; no executable behavior changed.

## 2026-09-10 — Stat-derivation queue reorganized

The user approved reorganizing the tasks around complete control coverage, after clarifying
that Holy Weapon was an example they happened to ask about. F279 now owns the full census and
completion audit; F272.1 is absorbed, caller migration and execution-pass work are prerequisites,
and F273 owns the overlapping Sancta Basilica/Pillar of Faith work from F200 stage 3 and Q30.
F239 closed with the replacement of the stale F209/F200 task descriptions and closed dependencies.
No calculator code changed. Additional migration tasks discovered by the census still require
explicit approval before filing; the final audit remains blocked until its assigned work is done.

The former queue provenance follows verbatim as history. Its statements about open proposals,
file paths and then-current implementations are historical, not current status.

**Provenance of the queue.** Items are named rather than numbered here, so a reorder does not rot this paragraph. **F260** and **F261** were filed 2026-09-05 out of the preset-suite cost measurement and moved above the backlog the same day so the rows below run against the cheaper suite; F261 was ordered after the refactor on the user’s ruling and executed 2026-09-07. **F267** was filed 2026-09-05 out of the identity-object read; its first subtask, F267.1, absorbed the CoM 1 template-phase follow-up the F262 close proposed and was executed 2026-09-07, and the item closed on 2026-09-08. **F264** and **F265** were filed 2026-09-05 out of the F244.3h and F246 close blocks; **F279** was filed 2026-09-09 as top priority: the "marked write" / "recalculation write" pair reads as two kinds of effect when it is two moments of one control, and the words hide controls that have a stat write but no cast-phase presence write and therefore no eligibility gate — Holy Weapon among them. It supersedes a phase-table wording proposal withdrawn the same day. **F277** was filed 2026-09-09 from the F267.1 close discussion and absorbed **F274**, whose rank framing the `BU_Apply_Specials` two-caller reading superseded. **F264** closed 2026-09-08 on the user’s ruling, its question answered by the first Method B subunit (`Reference docs/Caster binary/F264.1.evidence.md`) with the two remaining subunits unfiled, and **F276** was filed from it. **F253** and **F259** were filed 2026-09-03 and 2026-09-04 out of the F244.3c close and the digest-blindness findings; **F259** closed 2026-09-08 (F259.1, F259.2), and `tools/derivation_equivalence.js` now prints and stores the input surface each run ranged over, halts on a boundary field it neither varies nor declares, and states the boundary's ability halves as well as the merged map. **F254**, **F255**, **F256** and **F257** were filed 2026-09-04 out of the F244.3f and F244.3g reviews. **F254** closed 2026-09-08 (F254.1, F254.2): the exclusion is a spell-targeting rule at `buffs:discipline:cast`, base CoM2 refuses a hero and both modern builds refuse a permanently Fantastic target, and 95 digest cases moved — 36 of them the solo CoM2 hero block F244.3d had measured, and every Warlord case Fantastic rather than hero. **F255** closed 2026-09-08 (F255.1, F255.2): `hasImplementationWrite` recognises `SETHEAB` and `SETOLENCHANTMENTFLAG` in both shipped call spellings, and the 17 citations that had been widened past the write they evidence were narrowed back to it, with the audit totals unchanged. **F256** closed 2026-09-09 (F256.1, F256.2, F256.3): the enumeration went from three writer sites to seven grants plus Rust’s clear, the cast became a Warlord control whose hero-augmentation step stopped calling itself a Marionette, and the six-site Adamant-plus-Orihalcon equip rule was ruled out of scope on two grounds — what the six produce is already the Weapon Type and Armor Type inputs, while the machinery deciding it is overland state for five and a random draw for Mystic Surge’s combat-only loop; and the flag is the only residue, whose one combat reader is hero-gated while no path gives a hero orihalcon armour, so a step keyed on the material pair would fire on a non-hero and still move nothing. The gap left open is a hero holding orihalcon, which is hero equipment. Rust’s strip, the figure split and **F249** were approved 2026-09-03 from the No Heal merge. **F250**, the evidence debt the F244.3b writes declared, was filed 2026-09-03 on the user’s approval. Then the Create Undead damage-bucket item and the composition normalisation decision F225.1 surfaced, and below those the standalone and structural backlog, F251 and the F224 race and realm findings among it. F239–F248 were approved 2026-09-02 from the F210/F204 close. Closed: F244 (F244.1, F244.2, F244.3a–F244.3i), F245, F246, F247, F248, F252 (F252.1–F252.6, executed 2026-09-07; the marked half is a positioned write for every `immunities`/`buffs`/`debuffs` key the record carries, and the keys it does not carry are left unfinished rather than exempt — the scope question is open in `tmp/REPORT.F252.5.md` and `tmp/REPORT.F252.6.md`), F258, F262, F263 (executed 2026-09-07; the Sapiens label is a record field with its own `buffs:spiritLink:sapiens` write and the `NOTSAPIENS` gate is two `ctx.base` reads), F260 (F260.1–F260.10, executed 2026-09-05/06; its tier promotions are an open `PROPOSALS.md` entry), F261 (executed 2026-09-07; one gating test, `abilityVersionGated`, and numbers moved in Warlord matrix runs), F268 (F268.1–F268.7, executed 2026-09-06/07 on the user’s ruling that Playwright is retired for non-UI testing; `npm test` is now the Node default and `npm run test:all` is what a page change runs, with three further `PROPOSALS.md` entries open), F267 (F267.1–F267.6, executed 2026-09-07/08; the identity object is gone and the five `UnitT` identity members — `race`, `fantastic`, `unittype`, `herotype`, `ishero` — are fields of the one sequence record, seeded at the input boundary and read at a position; the constructors survive as the input-shape declaration and `version` is no longer a member of one; nothing moved in any of the six).

**F271**, **F272**, **F273**, **F274** and **F275** were filed 2026-09-07 as low priority from the rows 3–13 run (**F274** since absorbed by **F277**): F271 on the user’s ruling that compatibility-only code is not kept, and the other four out of the F252.2, F252.3/F252.4, F252.5/F252.6 and F267.1 close blocks.

F211–F216 were filed 2026-08-30 from the T2.11–T2.23 run, which found them while reading fixtures
against the code. Each is verified against source and none makes a test red.


## 2026-09-09 — F257.2: four new retort controls, because the fifth was already there

The subtask was handed to me as "five Warlord-only booleans". It is four. The tail's fifth retort is
Artificer, and `enchantments.js` has carried an `artificer` control since F142/F208, whose origin
row reads `input:the owner holds the Artificer retort` in so many words. So the wizard fact the
Marionette write is gated on is already an input; a second control saying the same thing would be a
duplicate of exactly the kind `CLAUDE.md`'s *Single source of truth* names. F257.3 gates its
`HAMechanicalMaster` step on `abilities.artificer`.

The reason this is safe to reuse rather than a conflation: the existing consumer,
`training:artificer`, gates on `retort && u.mechanical` at training time, and the Marionette write
gates on `retort && marionetteOwned && ascension` in region `b`. Two readers, two gates, one input.
The control never meant "the unit is Mechanical and the owner has Artificer" — the Mechanical half
is the step's own test, read off the record at its rank.

Two smaller things I did not expect:

- **Retort controls are already a named category in the build.** `guardian` and `tactician` are
  labelled "Guardian retort" and "Tactician retort" and have been for a long time, so the four new
  labels are "<X> retort" rather than "Marionette: <X>". `channeler` and `marionetteConjurer` carry
  the Marionette prefix because their *only* readers are the Marionette branch; a retort whose
  effects reach elsewhere in the engine should not be filed under one hero.
- **`match:` is for roster ability text and nothing else.** Only `parseAbilitiesFromUnit` reads it,
  and only over `ABILITY_DEFS`; an `ENCHANTMENT_DEFS` `match` is dead weight. `channeler` and
  `marionetteConjurer` have none and the new four have none. `artificer`'s is inert but I left it
  alone — deleting it is not this subtask's business.

Version gating, persistence, the share link and Reset all came free: `subgroup: 'Warlord only'` is
read by `abilityVersionGated`, which is the single home for the rule since F261, and
`collectFullState` enumerates `#calcMain input, #calcMain select` generically rather than from a
key list. I checked both rather than assuming, since the subtask names them as obligations.

The honest note F257.1 left standing still stands: these four controls move no number. They will
move none after F257.3 either that a user could not already get by ticking Lucky, Charmed and Spell
Lock. What F257 buys is the hover chain naming the retort. Nothing I found while implementing
changes that assessment in either direction.

**The review round moved the tooltips, not the design.** No P1. The reviewer confirmed the
Artificer reuse independently, having read the training step, the origin row and the Warlord
block, and it caught that my Sage and Astrologer lines — "an overland research bonus no combat
calculation reads" — were the guide’s forbidden hedge wearing a mechanic’s clothes. They now state
the rank grant and put the exclusion on the guide’s `Not modeled:` line. It also caught that the
reused `artificer` tooltip goes stale the moment the input boundary exists, not when F257.3 lands,
which is right: the control now stands for a retort with two modelled uses. Fixed here rather than
deferred.

**And the inherited inventory undercounted itself.** F257.1 said the card carries nine wizard-level
inputs. It carries twelve, and five rather than two of them are retorts: its table listed the
Marionette cluster and missed `guardian`, `tactician` and `artificer`, which have been retort
controls all along. Corrected in the reference doc. The moral is the same one that produced the
`artificer` reuse: the answer to "is a wizard retort an input here?" was already yes, in more
places than the reading found.

## 2026-09-09 — F257.1: the retort tail is six writes, and the calculator already takes wizard retorts as controls

The reading and the ruling live in `Reference docs/Caster binary/F257.1 Marionette retort tail.md`.
This entry records only what surprised me while getting there, and none of it is authoritative.

**The item said five writes; the Charismatic block holds two.** `SETHEAB(W,48,HACharmed,1)` is
followed by `SETHEAB(W,48,HALucky,1)` inside the same `IF`, and `lucky` is the one key in the whole
tail with the largest combat consequence (+10 To Hit, +10 To Block, +1 Resistance). It is not that
key's only owned-branch producer — `b:marionette:books:lucky` writes it from five Life books, which
the review caught me claiming otherwise — but it is a second, independent route. Every prior pass over this tail — F244.3f, F244.3g, the retort-tail comment in
`stats_sequence.js` — enumerated five, so the miscount is inherited rather than the item body’s.

**The contract question answers itself against the build.** The item was filed on "a wizard retort
is none of [the input kinds]", which is true of CLAUDE.md’s text and false of `enchantments.js`:
`channeler` and `marionetteConjurer` are literally two retorts, and `outlanderWizard`, the five book
counts and `marionetteBaseSkill` are seven more wizard facts — nine in all. So F257.2’s proposal
regularises existing practice.

**And the "stated value or control" question is a false alternative.** Both shapes are already in the
build and the tail splits across them: four *more* retorts in the same tail (Warlord, Guardian, Cult
Leader, Conjurer) write `HALeadership`, `HADivineBarrier`, `HAPrayermaster` and `HASoulLinker`, and
all four already have `*Aura` numeric controls. `heroabil.ini` is the discriminator and I did not
expect it to be that clean: `Levelscale=No, Bonus=0` for Charmed and Lucky (flags, so the cause is
statable) against `Levelscale=Yes` for all four aura abilities (magnitude is f(level, super) over a
stack maximum, so only the effect is statable). The retort-tail comment in `stats_sequence.js` lists
three of those four as things the record "does not hold at all", which is wrong; F257.3 fixes it
where it stands.

**The uncomfortable finding, which argues against doing F257 at all.** `lucky`, `charmed` and
`spellLock` are already card controls, so every number the six writes could move is reachable today
by ticking three boxes; `sage`, `mechanicalMaster` and `ritualMaster` have zero readers in
`combat_*.js` and `engine.js` (counted, not assumed). What F257 buys is provenance in the hover
chain, not arithmetic. I put that in the report as a question rather than deciding it.

**`HALucky` has no read behind it.** `HACharmed` is read straight off `Wizards[..].Hero[..]` at
`$00595BC0`, but `U.Lucky` is a unit boolean and the candidate bridge is `ApplyHeroBonus`, whose body
is unreconstructed. I first cited `D29.evidence.md` as its boundary proof; the review corrected that
— D29 bounds `ApplyMagicWeapons` and only lists `ApplyHeroBonus` in its adjacency table. Filed as
`D37`.

While in `Engine verification evidence.md` I retargeted its one reference to `Calculator/BACKLOG.md`,
a file that has not existed for some time, at `TASKS.md`.

## 2026-09-09 — F256.3: the Adamant-plus-Orihalcon equip rule is out of scope, and why the ruling is not a shrug

F256 closes here. Six of the eight sites that write `EncTransmuteEquipment` are one rule — the
`: give transmutes equipment flag … :` idiom, gated on `EncAdamant %AND EncOrihalcon`, at the
Caravanserai retrain, both Outlander re-equip paths, both spell-creation paths and Mystic Surge's
tail. They are out of scope. The full statement with citations is the `transmuteEquipment` comment
in `Calculator/stats_origins.js`; this entry records only how the call was reached.

**The reason is not "overland, therefore out."** That framing was in the first draft and the review
was right to kill it: the six are city training, two retrain/re-equip passes, two unit-creation
blocks (one overland spell, one combat spell) and the tail of a random-grant loop belonging to a
spell that is *combat only* (`spells.ini` `[94]` Mystic Surge, `CastingLocation=255`, which the
file's own legend at the `; Casting Location determines where the spell may be cast.` line gives as
combat only). Two grounds hold instead:

- **What the six produce is already an input.** Which materials a unit carries into combat is
  stated on the card by Weapon Type and Armor Type, written onto the record by
  `training:weaponQuality` and `training:armorQuality`. The part the calculator declines to model
  is the machinery each site uses to *decide* them: ore in range, the fortress, the Alchemist
  Guild, the Sorcerer's Stone, the Lava Smelter and Strategic Logistics for five of them —
  overland state, and overland play is out of scope — and for Mystic Surge a random draw over 46
  outcomes, which is not a user input at all.
- **The flag is the residue, and it cannot change a combat number.** Note the shape of that claim.
  It is *not* "a step could not fire": a `training`-rank step keyed on the material pair would fire
  on an ordinary non-hero carrying both, which is the shape F256.2's report proposed. It is that
  firing could not move anything. `b:transmuteEquipment:heroAugment` is the field's one combat
  reader, it is hero-gated, and no path gives a hero `armorMaterial === 'orihalcon'` — the Armor
  Type control refuses it (`armorTrainingInputAt`'s `!isHero`, `stats.js`) and
  `buffs:transmuteEquipment:materials` carries `!u.ishero`.

**The honest limit.** That second inertness is the *calculator's*, not the script's. The Outlander
re-equip pair excludes only base-Fantastic units, and Mystic Surge's `R=41`/`R=42` draws sit
outside the `ISHERO(TU)=0` guard its other grants take — so in Warlord a hero really can acquire
both materials and stand Body Augmented. The calculator cannot express that hero because of the
armour control's hero exclusion, which `stats.js` already records as the control's choice rather
than the engine's, on the ground that a hero's equipment is items. That is hero equipment, which
`CLAUDE.md` defers until the rest works. Modelling the equip rule before hero equipment lands would
add a step with a provenance citation and nothing downstream of it — coverage that reads as real
and is not.

The other four sites cannot reach a hero even in the engine: the Caravanserai retrain excludes one
outright, `CreateUnit.CAS` is city training, and the two creation sites write a spell's `NEWU`
(Air Support Doctrine's summon, per the review).

Nothing moved. No fixture was added, because the ruling states no numeric claim.

## 2026-09-08 — F256.2: the Transmute Equipment cast becomes a control, and one step loses a name it never earned

The cast is `spells.ini` `[264]`, Realm 1 (Nature), `EnchantmentID=69`, and its `OLSpell.CAS` block
is **two** writes: the permanent `EncTransmuteEquipment` for every admitted target, and, behind
`IF ((ISHERO(TU))=0)`, `EncMagic` + `EncAdamant` + `EncOrihalcon`. Both are steps now,
`buffs:transmuteEquipment:cast` and `buffs:transmuteEquipment:materials`, Warlord-scoped, in
`permanentCastFlagSteps` beside Rebuild's and Haste's.

The three material flags come to two record fields because the compiled quality ladder reads them
as three separate tests in which Adamant overrides Mithril and Magic alone keeps 0
(`Units.RecalculateUnits.pas`, $00598ED9..$00598F43) — so all three together *is* adamantium, and
`EncOrihalcon` is the armour material outright. Both are assignments rather than the floor
`training:artificer` makes of its lone `EncMagic`, because each is the top of its ladder.

**The target gate came from the row, not from the script.** `SpellTypeGroup=15` and no `NonHero`,
read through F254.1's reconstruction of `@Spelltargeting@ValidUnitSpellTarget`: a permanently
Fantastic target is refused, a hero is admitted. Reading it any other way would have been a guess —
no line of `OLSpell.CAS`'s own block tests either.

### The step that was never a Marionette block

`b:marionette:strayedTransmute` is now `b:transmuteEquipment:heroAugment`, sourceId
`transmuteEquipment`. The script block is `: Hero augmentation effect of transmute equipment spell :`
and sits in `UnitCalcPre.CAS`'s hero region, 298 lines after the strayed package; its gate has read
the record flag rather than the branch constant since F244.3f. While the strayed package was the
flag's only writer nobody could see the difference. With a control, an ordinary hero reaches the
block, and the hover chain would have told the user a Marionette did it — the modifier-chain
contract in `CLAUDE.md` is what makes the rename obligatory rather than cosmetic. One provenance
anchor moved with it (`tools/rebind_provenance_anchors.js --write`, hash unchanged).

### The `SRanged` defect F244.3f reported

The block's `SETSTAT(U,SRanged,0,(GetStat(U,SRanged,0)+2))` has no strength and no type test, and
the apply walked `ctx.channels` writing only where `marionetteRangedSlot` was true — a slot flag
carrying the *branch* terms. So the +2 would have vanished for exactly the heroes the new control
creates. It is `addToSlot(u, ctx, 'rangedField', 2)` now, the same gate `training:artificer`
(`combat_abilities.js`) already models the identical `SETSTAT(U,SRanged,…)` line with.
`marionetteRangedSlot` had no other reader and went with it; `marionetteOwnsThisRangedSlot`, the
owned branch's, stays.

That change moves one existing number, and only one: a strayed Wanderer whose **shared** slot
states no ranged type used to publish `rtb` 2 and now publishes 0 — the shared byte is the DOS
record's ranged/thrown/breath/gaze projection, and `rangedField` asks whether it currently *is* the
ranged field. Where the shared slot states a type, and on every modern `ranged` channel, nothing
moved.

### What the corpus says, and what it cannot

`tools/derivation_equivalence_diff.js` reports 15,976 differing cases, and **every one of them is a
`combo*` case**: those blocks pick their abilities by index over the def lists, so adding one def
re-rolls their membership. Over the 63,686 shared cases with no `combo` in the name the diff is
zero, and 150 cases are new (30 per version — the corpus reached `transmuteEquipment` for the first
time, so the "keys the corpus never states" count fell from 27 to 26 and the stated-key count rose
from 202 to 203). The single existing move above was measured by direct A/B probe instead, which is
what a combo-reshuffling corpus makes necessary.

## 2026-09-08 — F255.2: the CAS citations widened past their write are narrowed back

F255.1 bounded the sweep: 238 of the 753 `PROVENANCE` citations resolve into a `.CAS` file and
25 sites over 6 distinct spans carry `SETHEAB` or `SETOLENCHANTMENTFLAG`. Re-verified here from
the same script (`tmp/f255_scan.js` while it existed): the six spans and their site counts are
exactly what F255.1 reported.

The test applied to each span was mechanical, not editorial: enumerate every contiguous sub-range
that passes the audit today (gate + write) and would have failed it before F255.1, i.e. whose only
write is one of the two verbs. Two spans had such a sub-range that also still carries the claim.

- **The ascension gate, 255-259 → 255-257**, on the 16 `marionette:ascension:*` formulas in
  `stats_sequence.js`. The gate is `IF (SPELLSTATE(W,SMarionetteAscension)<>2) …` and the write it
  controls is `SETHEAB(W,48,HAArcanePower,2)` two lines down. The fifth line, the `SCHARGE`
  recompute, was the only thing the old recogniser could see, and none of the 16 claims it.
  `marionettePackage` (`stats_identity.js`) keeps 255-259, because its own comment names the
  `SCHARGE` recompute as part of what it decides — the span is wide there for a real reason.
- **Spell Lock, 374-394 → 368-394**, on `marionette:spellLock`. The old span began mid-block on
  line 374’s `SETENCHANTMENTFLAG(U,EncRebuild,1,1)`, a write belonging to the neighbouring
  `marionette:strayedPackage` step, reached for solely because `SETOLENCHANTMENTFLAG` at 394 was
  invisible; the step’s own comment said so. The replacement runs from the skip at 368 to the write
  at 394, so it holds both ends of the jump and shows that both paths reach the write — which is
  the claim. **This is not the narrowest window, and the first pass got it wrong**: 388-394 also
  passes the audit and is 20 lines shorter, but its only `IF` is the other step’s Arcane Ward skip,
  which gates nothing for this write. The GPT review named that as the same defect F244.3g deleted
  a span for, and it is right — disclosing that a gate is satisfied syntactically does not make it
  relevant. The test F255.2 applies is "does the span evidence the claim", not "is it short".

Four spans stay wide, each for a stated reason rather than for the recogniser:

- `OLSpell.CAS` 489-498 (Spirit Link, 4 sites) and 581-593 / 581-594 (Rebuild, 2 sites). The
  newly-citable sub-span in each is the 3-line head — the `IF (SP<>S…)` dispatch plus the
  `SETOLENCHANTMENTFLAG` clear — which does **not** contain the writes those formulas make
  (`SResist`, the `BASEFANTASTIC` block; the non-hero stat block). Three of the four Spirit Link
  formulas cite nothing else at all. Narrowing would have left them citing a block without their
  write.
- `UnitCalcPre.CAS` 364-390 (`marionette:strayedPackage`). Every newly-citable sub-range is 2-3
  lines and carries one of the seven writes the step makes; the span is the package.
- `UnitCalcPre.CAS` 255-259 for `marionettePackage`, above.

What the sweep does **not** establish, and should not be read as establishing: the audit pairs a
gate and a write positionally, so a narrowed span is not proof the gate found controls the write
found. Both narrowings were checked by reading, not by the tool. Untouched and still true: CAS `=`
is equality and the recogniser’s bare-identifier branch counts `IF (R=3)` as a write, and
`DEALCOMBATDAMAGE` (39 sites) and `APPLYCHAOSCHANNEL` (7) are shipped mutators the recogniser
still does not know. Neither was in F255’s scope.

Verification: audit totals unchanged at 365 formulas / 346 verified / 19 UNVERIFIED, so no
narrowing was load-bearing. `tools/rebind_provenance_anchors.js` rehashed exactly the 17 changed
ids, none added or removed. Every changed line in `Calculator/stats_sequence.js` is a `//`
comment, and `tools/derivation_equivalence.js` is byte-identical to a run over the same tree with
the two span strings reverted (sha256 `56c930aef435f16a29eaa51650a99e6e128f7011bf85c996c478929a209bf90c`,
the same digest F255.1 recorded).

## 2026-09-08 — F255.1: the provenance audit recognises `SETHEAB` and `SETOLENCHANTMENTFLAG`

`hasImplementationWrite` (`tools/provenance_audit.js`) now lists both verbs alongside `SETSTAT`,
`SETENCHANTMENTFLAG` and `SETCOMBATENCHANTMENTFLAG`. Their readers `GETHEAB` and
`GETOLENCHANTMENTFLAG` are deliberately absent, and `tools/provenance_audit_tests.js` asserts both
halves rather than only the positive one.

Measured before and after, on the shipped `Warlord 1.5.12.9/UnitCalcPre.CAS`:

- the three lines around the first `SETHEAB` (a `SPELLSTATE` gate, a blank, the write) and
- the one line carrying the first `SETOLENCHANTMENTFLAG` (gate and write on the same line)

both resolved `write: false` under the old regex and `true` under the new one. That is the F244.3f
finding reproduced from a different span, and it is what the tests encode: the window is found by
searching for the verb, not by a line number, because a bare `<script>.CAS:<line>` citation is
deprecated by the CAS citation grammar and `tools/cas_citation_audit.js` budgets it at 0.

The GPT review round found two things the first pass missed, both fixed here.

- **The shipped scripts use two call spellings.** `Scripts.TXT` documents the argument form
  (`SETSTAT U,S,B,V`), and the scripts use it as well as `VERB(...)`: 41 `SETSTAT`, 29
  `SETCOMBATENCHANTMENTFLAG`, 8 `SETENCHANTMENTFLAG` and 2 `SETOLENCHANTMENTFLAG` sites, across
  6 base-CoM2 and 3 Warlord scripts, are written without parentheses; `SETHEAB` has none. The
  recogniser required the paren, so 80 shipped write sites were invisible. It now accepts either
  spelling for all five CAS verbs, still requiring an argument so a bare mention of the name is not
  a write. Applying it to the three pre-existing verbs as well as the two new ones is a scope
  choice, taken because the alternative is a recogniser where two verbs have two spellings and
  three have one.
- **A CAS comment could carry a call-shaped write.** Comments sit between two `:` characters and
  may be mid-line, so `IF (R>3) THEN { :SETHEAB W,1,2,3;: }` read as gate + write. A `.CAS`
  excerpt is now read as code only, for the gate test as well as the write test. No existing
  citation depended on comment text: the audit still reports 365 formulas, 346 verified.

Left alone, and both worth knowing before F255.2: `DEALCOMBATDAMAGE` and `APPLYCHAOSCHANNEL` are
documented, shipped mutators the recogniser still does not know, and the gate/write pair is
positional only — nothing checks that the gate found in a span controls the write found in it.

**Sizing for F255.2.** Probe over the 753 `PROVENANCE` citations in the formula-bearing sources:
238 resolve into a `.CAS` file, 237 of those span more than one line, and 25 citation sites — over
**6 distinct spans** — contain one of the two new verbs:

| span | sites |
|---|---|
| `UnitCalcPre` @span:5 (marionette ascension) | 17 |
| `OLSpell` @span:10 (Spirit Link) | 4 |
| `UnitCalcPre` @span:27 (marionette strayed) | 1 |
| `UnitCalcPre` @span:21 (marionette spell lock) | 1 |
| `OLSpell` @span:13 (rebuild) | 1 |
| `OLSpell` @span:14 (rebuild derivation) | 1 |

Every one of the 25 also carries an already-recognised verb, which is what the old gate forced. The
two 21- and 27-line spans are the sharpest narrowing candidates. Nothing outside these 6 spans can
have been widened *for this reason*, so F255.2's search is bounded by them; a span widened for some
other reason is a different question.

Not fixed here, and noted only as a lead: `hasImplementationWrite`'s
bare-identifier-assignment alternative treats a CAS *comparison* such as `IF (ABase=1)` as a
write, because CAS uses `=` for equality. That predates F255 and was not touched.

## 2026-09-08 — F259.1: the digest states its own scope, and a refusing corpus cannot report a zero

`tools/derivation_equivalence.js` now prints, and writes into the digest under `__scope`, exactly
what the run varied. The statement is computed from the cases the run actually yields, and its
denominator is the shipped input boundary — `cardStateToDerivationInput` projected per version from
`presetDefaultCardState` / `presetGlobals` — so nothing about it is a hand list that can drift.

What the tool's own scope block says about the tree of 2026-09-08 (52,440 cases):

- **10,500 cases (20.0%) already refuse**, in 38 distinct messages, all F253.1's version-scope halt:
  the case list states every control in every version. A refusing case digests to its message, which
  is a constant, so those cases can never show a value moving. The comparable population is 41,940.
- **24 top-level fields varied, 6 held** (`dmg`, `prefix`, `toBlkMod`, `toHitMod`, `toHitRtbMod`,
  `unitType`). Every case derives side `a`; nothing varies starting damage or a To-Hit modifier.
- **17 boundary fields the run never states**: `innateAbilities` and `markedAbilities` (the F252.1
  blindness, now derived from the boundary rather than asserted in prose — the tool builds a merged
  `abilities` map instead), `enemyEyeOfHeaven`, `wallOfFire`, `hurricane`, `poxHost`, `name`,
  `generic`, `irrecoverableDamage`, `undeadDamage`, `baseBonusHp`, `noHealing`, and the five modern
  To-Hit fields `hitChance`/`hitMelee`/`hitRanged`/`hitThrown`/`hitBreath`.
- **3 fields it states that the boundary does not**: `abilities`, `unitType` — the legacy input
  shape — and `chaosChannels`, which is the `ENVS` row F182 already suspects of being dead: the card
  path produces no such field at all.
- **27 of the 229 `ABILITY_KEY_ORIGINS` keys are never stated**, because the case list enumerates
  controls and those keys have none. That is F253.2's blind spot, counted by the tool itself.

The guard is `assertCorpusCanSpeak`: the run halts when any version's cases all refuse, or when the
corpus-wide refusal share exceeds `REFUSAL_SHARE_BUDGET = 0.35`. `derivation_equivalence_diff.js`
applies the same budget to the files it reads, measuring the share from the digests so a file
written before this change is guarded too, and it now prints the population its zero ranges over
(shared cases, and how many refuse on both sides). Both halts were exercised: the budget lowered to
10% halts the real run and writes no file; a fabricated all-throwing pair exits 2 from the diff.

Numbers: 0 of 52,440 against the pre-change tree. The instrument still bites — `mithril`'s attack
bonus 1 → 2 in `combat_abilities.js` moves 1,331 cases, 5,534 field differences.

The GPT review found the guard leaking in two ways, both fixed: a refusal was detected by testing
`__throw` for truthiness, so `throw new Error()` with an empty message counted as a comparable
case, and the diff applied only the corpus-wide share, so a wholly refusing *version* passed at 25%.
The census and the guard now live in one place (`refusalCensus`, `isRefusal`,
`assertCorpusCanSpeak`) and the diff calls them, reading the version off the case name. The budget
is applied to the exact ratio rather than the rounded one it reports (7,001 of 20,000 rounds to
0.35 and was admitted), an empty corpus is refused, and the distinct count is taken over a
canonical rendering with sorted keys that keeps `undefined` apart from `null`. The printed text no
longer says a held field means its gate is unexercised — it says this run never tests changing it —
and the scope block carries that reading in the JSON.
`runF259Checks` in `tools/unit_checks/backlog_checks.js` carries the claim: the classification is a
partition of what the cases stated, every boundary field lands on exactly one side of the
never-stated list, the printed text names each unstated field, and the two halts fire. It feeds the
collector 300 cases and fabricated scope objects, so it costs nothing near a real run.

## 2026-09-08 — F253.2: the origin table records which input key admits each write

The other half of F253's erasure, and the one F253.1 could not see. A key can have an origin row in
the active version and *still* be dropped in silence, because the row's write is admitted by a
**different input key**. Warlord `fieryBlade` is the case the item was filed on:
`training:lavaSmelter:flameBlade` writes it, and the step's `when` reads `lavaSmelterFieryBlade`.

`ABILITY_KEY_ORIGINS` rows now carry an optional `admits` list — the input keys whose statement
admits that row's write. `abilityKeyAdmitsOwnWrite(key, version)` is the predicate, and it answers
*yes* three ways: a `template` row (the seed carries the statement), a `nonRecord` or `derived` row
(nothing seeds the key but the input map is read directly), and any write row admitted by the key
itself — which is the ordinary `debuffs:<curse>:cast` / `buffs:<spell>:cast` shape, and why the halt
fires on no cursed unit. Every seeded key that has an in-version row and no `template` row now
carries a correct `admits` on each of its rows; rows of `template`-origin keys (`armorPiercing`,
`largeShield`, `poison`, …) were **not** audited, and omission is therefore read permissively rather
than as a claim. That asymmetry is deliberate and safe in one direction only: a missing `admits` is
a missed erasure, never a false halt. Completing the audit would tighten the halt further.

**Refusal set: 21 keys, all Warlord, 0 in the other four versions.** `sage`, `mechanicalMaster`,
`ritualMaster`, `arcaneWard`, `transmuteEquipment` (the strayed Marionette branch, chosen by the
Wanderer hero record and admitted by no input key at all — `admits: []`), `regeneration`,
`counterImmunity`, `createUndead`, `healingAura`, `forester`, `mountaineer`, `healer` (the owned
branch's book and ascension grants), `wallCrusher`, `fieryBlade`, `resistElements`,
`elementalArmor`, `armorclad`, `powerEngine`, `blackpowder`, `energyCannon`, `energyWeaponry`.
The four non-Warlord versions have none: every non-template seeded key there is a curse or a
beneficial cast whose step reads the key the card marked.

**Why the halt cannot fire from the page, checked rather than argued.** None of the 21 has a control
at all — `abilityUiDefs` names no def whose calc key is any of them, in any version — so no card,
roster selection, saved state or share link can state one. That is a stronger statement than
F253.1's, which had to close a real version-switch hole first. `tools/f253_card_path_probe.js`
(scaffolding, deleted with the subtask) measured it anyway, across version switches as well as fresh cards, because the
F253.1 review's lesson is that a probe over fresh cards says nothing about a transition: 4,494 cases
through `presetDefaultCardState` → `applyRosterUnit` → `applyVersionGating` →
`cardStateToDerivationInput` → `deriveUnitStats`, 0 refusals and 0 other throws. It halts if more
than 2% of its cases throw at all, and its `--mutate` arm narrows Spell Lock's `buffs` row so the
probe must see refusals: 9 of them, in CoM 1, base CoM2 and Warlord, and none in the two MoM builds
that hide the control. A zero here was only read after the mutation had been seen to resolve.

**Five of the 21 never reach the halt, and finding out why was the suite's doing.** `armorclad`,
`powerEngine`, `blackpowder`, `energyCannon` and `energyWeaponry` are `DERIVED_OUTLANDER_STATE_KEYS`,
and `deriveOutlanderReformRecord` **deletes** them from the ability map before the sequence runs. A
transform deletion is the deliberate erasure the seed's halts keep legal (that is why the seed reads
`effective` and not `supplied`), so stating one of the five was never silent — the strip is the
thing that ignores it, one layer above the seed, and it is named where it happens. `deriveUnitStats`
therefore halts on 16 of the 21 and passes the other five through to the strip. The declaration on
all 21 rows is still true; only its reachability differs. `warlord_abilities.js`'s
`staleDerivedInputs` check is what caught this: converting it to a refusal assertion — as F253.1
converted its own erasure assertions — failed, because the erasure it asserts is the strip's, not
the seed's. It keeps its original claim with the reason written beside it.

**Completeness of the refusal set, measured.** A sweep stated each non-template, not-yet-refused
seeded key on its own and compared the derivation against not stating it, over two unit shapes.
Only `discipline` came back silent, and that is the probe's own fault — it states `true`, which is
not one of the select's values. So nothing else is being erased that the declarations miss.

**One incidental finding, not acted on.** `lavaSmelterGrantSteps`'s legacy selector term,
`marked.lavaSmelter`, reads a calc key **no control produces**: the origin table gives
`lavaSmelter` a `nonRecord` row saying old presets and share payloads keep loading through it, and
no shipped preset or def states it. The term is therefore dead for every input the page can build.
It is named in the two Lava Smelter `admits` lists because it is genuinely what the gate reads.

**Two existing checks asserted the erasure and now assert the halt.** `ability_origins.js`'s Lava
Smelter block held "`<key>` has no control of its own, so the step is its only source and a raw mark
writes nothing" for `fieryBlade`, `resistElements` and `elementalArmor` — the erasure, written down
as intended behaviour — and it is a refusal assertion now. Its seed-execution block's
all-carriable map was the other one, and it tripped on `sage`.

**`admits` is a dependency account, not a trigger list**, and the first draft's wording promised more
than that. The reviewer caught two places: `abilityRowAdmittingKeys` said "the caller states it and
the write follows", and the halt message joined the list with "or", which reads as each entry being
individually sufficient. Some entries are alternatives (either Lava Smelter control, or the legacy
selector) and some are conjuncts (Armorclad needs the Outlander owner *and* the research state *and*
permanent Mechanical), and satisfying all of them is still not sufficient — the step's own
eligibility terms stand behind them. What the seed asks is only membership. The reviewer's other
finding was a genuine omission: `wallCrusher`'s Bombs & Grenades row left out `sapiens`, which
`explosiveEligibleAt`'s `outlanderSapiensAt` tail reads, and a Fantastic Warlord unit needs it for
the write to land at all. Neither finding moved the refusal set.

`seedRefusesKeyIn` / `assertSeedRefusesKey` (`tools/unit_checks/assertions.js`) answer both refusals
through the seed's own predicate, and `ability_origins.js`'s local `keyHasNoOriginRowIn` is deleted
in favour of them — it was a second, now-wrong spelling of the question, and it is what the first
suite run tripped on (`sage`, stated by the seed-execution block's all-carriable map).
## 2026-09-08 — F253.1: the silent seed erasure becomes a halt

`seedNonStatRecordFields` (`Calculator/stats_identity.js`) now halts where the input states a
seeded record field the origin table gives **no row at all** in the active version. The predicate
is `abilityOriginsInVersion` (`Calculator/stats_origins.js`), which returns the origins the table
offers for the key in this build; empty means nothing in this version can carry it, so the old
`seed[key] = false / undefined` arms were dropping the caller's statement in silence.

Three decisions inside it that a reader will want the reason for:

- **The map read is `effective`, not `supplied`.** A pre-sequence transform *deletion* — the
  Outlander reform stripping its derived output names — must stay legal, and `effective` is the map
  after the transforms, so a deleted key states nothing. A transform *write* already halts one
  branch earlier (F244.3g).
- **A control's off value states nothing, and the control says which value that is.**
  `abilityValueStatesGrant(key, value)` answers absence itself and then asks `abilityValueIsActive`
  (`ability_gating.js`), the existing home of the rule. This is deliberately the opposite reading
  from the transform guard's, where writing `0` over nothing is a write. The baselines differ: the
  card hands over its whole control surface on every call and `applyVersionGating` *resets* a hidden
  control rather than omitting it, so every MoM card carries `discipline: 'none'`. Reading
  `!= null` here halts on the default card in three versions — measured, not predicted. A blanket
  token list (`false`/`0`/`'none'`) was the first draft and was wrong in one place the reviewer
  found: a `numcheck`'s off is `null` alone, `0` being a ticked box stating a zero modifier, so
  `exorcise: 0` in a MoM build has to halt exactly as `exorcise: -1` does.
- The rule is "no origin row", not "no template row". 42–43 seeded keys per version have no
  template row and are written at their own rank; only 31/31/29/28/0 have no row of any kind.

Re-measured census (2026-09-08): **65** seeded non-stat fields; keys with no origin row at all are
**31** in each MoM build, **29** in CoM 1, **28** in base CoM2, **0** in Warlord. The ten that any
caller actually reached are `mechanical`, `exorcise`, `flying`, `discipline`, `sapiens`, `rage`,
`bloodSucker`, `rebuild`, `nausea`, `spellLock`.

**The page *could* produce one, through a version switch, and that hole is now closed.**
`versionGatedClearedValue` (`card_state.js`) used to return `undefined` for a `num` or `numcheck`,
meaning "the page leaves this control alone", and `applyVersionGating` left the state alone to
match — the page's own `applyDisabled` never touched a number input. It cost nothing while the
derivation ignored a key the version cannot carry. `exorcise` is a `numcheck`, offered in CoM 1 and
hidden in both MoM builds, and named by no MoM origin row: setting it and switching to MoM 1.31
handed the seed a key it now has to refuse. A hidden numeric control is therefore cleared like
every other — `null` for a numcheck, `0` for a num — and the page follows automatically, because
`updateTypeVisibility` writes back whatever the gating pass changed (F260.3's design). The looseness
`version_gate_divergence.js` asserted as carried is asserted as cleared instead, and
`tests/version-gating.spec.js` gained the switch as a case in the suite it already has. Found by
the GPT reviewer, not by the author's own probes, which is worth remembering: a probe over *fresh*
cards, roster selections and individually visible controls says nothing about a **transition**.

With that in place a card-path probe over the default card, every roster unit in all five versions,
and every visible control at each of its non-off values — 1,702 cases through `applyRosterUnit` →
`applyVersionGating` → `cardStateToDerivationInput` → `deriveUnitStats` — reports 0 refusals and 0
other throws. Its sensitivity was demonstrated rather than assumed: narrowing `discipline`'s
`buffs` row from `SCOPE_MODERN` to `SCOPE_WARLORD` made it report exactly the two base-CoM2
Discipline cases, and restoring the row returned it to 0. Statically, no control
`abilityVersionGated` leaves visible in a version names a key with no row there, in any of the five.

`derivation_equivalence`: 52,440 cases, 41,940 identical, **10,500 differing only by becoming an
F253.1 refusal, and 0 differing in any value**. The tool enumerates every control in every version
without version-gating them, which is why it reaches the refusals at all; both sides of a future
comparison carry the same ones, so it still measures what it is for. F259 is the item that owns
what the tool does and does not vary.

The suite cost is in the checks that used to *state* an out-of-scope key and assert the record
published nothing. That particular claim is now made one layer earlier and more strongly — the input
is refused — via `assertSeedRefusesKey` / `seedRefusesKeyIn` / `abilitiesStatableIn`
(`tools/unit_checks/assertions.js`). Converted: the F222 rider histograms and rider chains
(`phases.js`), the hidden-control gating sweep (`hidden_control_gating.js`, which now also asserts
the refused pair list equals the table's own), the canonical version-scope sweep and the F20 anchor
probe (`version_scope.js`, `step_traces.js`), and six blocks in `ability_origins.js`. No suite was
added and none deleted; Node assertions went 33,276 → 33,358, and Playwright 76 → 77.

Two of the conversions are **filters** rather than replaced assertions, and are the one place
coverage genuinely narrows: the canonical version-scope sweep and the F20 anchor probe drop the
keys this version cannot carry from their all-controls-on map instead of asserting anything about
them. Both keep every other claim they made — the anchors, the scope membership and the step
coverage assertion — and the keys they drop are refused-input keys, asserted as refusals in
`ability_origins.js` and `hidden_control_gating.js`.

## 2026-09-08 — F267.6: the identity object is retired, and F267 closes

`initializeUnitIdentity` is gone. Its replacement, `unitIdentityRecordSeed(input)`
(`stats_identity.js`), runs the same constructor branch and returns the five-member record fragment
`{ race, fantastic, unittype, herotype, ishero }`; `deriveUnitStats` spreads it into `statRecord`
and nothing holds the constructor's result afterwards. `createUnitIdentity`,
`createRosterUnitIdentity` and `createCustomUnitIdentity` survive untouched in shape — they are the
declaration of what a *caller* states, and ~90 call sites across `tests/` and `tools/` depend on
that — minus one member: `version`. It is still a **parameter** of the construction, because the
malformed-id halt names the version whose identity stated the value; it is no longer a field,
because the one thing it scoped, the `unittype` resolution, happens at the derivation boundary where
`input.version` is the only version the run has.

Four predicates changed hands from the object to the record:

| predicate | reads |
|---|---|
| `isConstructCatapultUnit(u, abilities, version)` | `u.unittype`, `u.ishero`; the `meta` argument gone |
| `identityConversionSteps(u, abilities, version)` | `u.unittype` (Call to Arms 113, CoM 1's summon branch 113/54), `u.ishero`, `u.herotype` |
| `spiritLinkClearsPermanentFantastic(abilities, version, baseFantastic)` | the **permanent** flag, not the running one |
| `deriveMarionettePackage(u, abilities, version)` | `u.ishero`, `u.herotype` |

`ctx.identity` is gone from the stat run; `ctx.isHero` and `ctx.isFantasticBase` replace its three
readers in `stats_sequence.js`. **`result.identity` is no longer published**: every remaining reader
wanted a permanent fact the derivation already publishes off the record — `abilities.baseRace` /
`abilities.baseFantastic`, and `isHero`.

**Where `templateId` became `unittype`, the two cannot disagree in a way that matters.** `unittype`
is the stated template id when there is one and otherwise the id the `Special unit` key names, and
no key names 113 or 54. Measured: 0 of 52,440.

### The finding: `isConstructCatapultUnit`'s `!ishero` term had no witness at all

Deleting the term moved 0 of 52,440 in `derivation_equivalence`, 0 of 2,336 on the card path, and
left `npm test` green. `constructCatapultRefusedOnHeroCoM` (`presets_curses_and_undead.js`) is the
witness: a CoM 1 combat-summoned custom **hero** stating the `catapult` type falls to
`a:summonBranch` instead, keeps a normal weapon and rolls melee at the base 30% for 1.800; admit the
hero and Magic Weapons' +10 percentage points make it 2.400. Both arms leave the unit Fantastic, so
what the number reads is the weapon and not the conversion — which is why a realm-sensitive fixture
would not have worked.

Two other terms were checked the same way and are covered: the Marionette strayed-Transmute
`isHero` term fails a Node assertion, and the Fiery Fury / Angelic Guardians base-Fantastic read
fails two fixtures.

### Traps

- **The Bash-tool heredoc collapses backslashes.** `python - <<'PY'` with a JS regex in the patch
  string arrives as `\s` where the file has `\\s`, so the match silently fails and the `assert`
  fires instead of the edit. Every patch carrying a regex went through a file written with the Write
  tool instead. This cost three rounds before it was diagnosed.
- **A `// STAT-FORMULA[...]` marker must sit immediately above its function.** Putting an
  explanatory comment between the `PROVENANCE` line and `function deriveMarionettePackage` makes the
  provenance audit report an *orphan marker*, which reads like a missing formula rather than a
  displaced comment.
- `grep -c $'\r'` under Git Bash reports every line whatever the file's endings are, so it cannot
  tell CRLF from LF. `python -c "d=open(f,'rb').read(); d.count(b'\r\n')"` can. In this tree
  `Calculator/*.js`, `tools/unit_checks/*.js` and `TASKS.md` are LF; the specs and
  `tools/derivation_equivalence.js` are CRLF.
- The card-path probe's corpus must be **unchained** (each fixture applied to a fresh default
  state). Chaining makes one fixture's throw shift every later fixture's base, so a single early
  failure turns the whole sweep into noise that still digests to something comparable.

### The review's finding: removing `result.identity` cost a claim the page alone can make

The GPT review's one P2. The roster smoke spec used to read the two source ids off
`derived.identity`, so it witnessed *page storage -> derivation input -> the derivation*. Reading
them off `unitIdentity[prefix]` instead witnesses only the storage. The reviewer demonstrated the
loss by nulling template id 56 between the page's identity and the derivation: the old assertion
failed, every revised one passed, and neither numeric probe nor any Node assertion saw it (no
derivation-equivalence case and no fixture states template 56).

The fix is a derivation-side carrier: `unittype` and `herotype` are published on the result, read
off `statUnit` — the record the run left, not the seed. They are record members rather than a
restatement of the input, and `unittype` is the resolved id. The spec asserts both against the
roster source beside the stored ids, and the restored assertion fails the reviewer's own mutation.

### F267 as a whole (F267.1–F267.6, 2026-09-07/08)

The item's premise was that `Typedec.pas` keeps one flat `UnitT` and three of the calculator's
identity-object fields are ordinary members of it (`ishero` :203, `unittype` :246, `herotype` :247),
so the calculator's side object had no engine counterpart. What the six subtasks did:

- **F267.1** made CoM 1's two combat-summon conversions region-`a` steps, so `u.fantastic` at
  `template` rank is the permanent flag in all five versions.
- **F267.2** seeded `unittype`, `herotype` and `ishero` onto the record with no readers.
- **F267.3** dissolved the `specialUnit` token into `u.unittype = <id>` compares against the
  version-scoped `UNITTYPE_IDS`, and made a malformed stated id halt.
- **F267.4** moved the record's construction to the input boundary, so the eager scalars read the
  record the sequence runs over rather than a shadow copy.
- **F267.5** deleted the object's live `race`/`fantastic` pair.
- **F267.6** retired the object.

Not one of the six moved a number that a product state can reach. F267.3 moved 259 of 52,440
deliberately — a synthetic identity stating a special template id with no key now takes the
exception, which is the compare the engine makes.

**Left open by F267.** (a) The seed is still in **two stages** onto one object, because
`seedNonStatRecordFields` reads the ability map the pre-sequence transforms leave and those
transforms are handed the identity scalars; F267.4's report puts the fork — two-stage seed, or make
the transforms positioned steps — to the user, and F267.6 did not touch it. (b) The `specialUnit`
token survives as the `Special unit` **control's vocabulary** and as a card-state field
(`specialUnitDerivesResistElements`, `cardStateLoadoutLocks`'s Zombies term, `ui_units.js`,
`ui_state.js`); it no longer reaches the derivation, and retiring the control itself was never in
any subtask's scope. (c) Golem's compiled Resist Elements grant is observable only through the
direct-derivation path, so F269.2 must not delete `runUnittypeIdTableChecks`'s last family as
redundant (F267.3's flag, still live).

## 2026-09-08 — F267.5: the identity object's live pair is deleted

`initializeUnitIdentity` returns `{ ...base }`. The mutable `race`/`fantastic` copy it carried
beside `baseRace`/`baseFantastic` is gone, and with it `identityAt`, the closure that rebuilt an
identity object per read, and the two write-backs (`identity.race = statUnit.race`) below the run.

The four live readers now name a record and a position:

| Reader | Was | Is |
|---|---|---|
| `unitTypeAt` | `legacyUnitTypeFromLiveIdentity(identityAt(u))` | `legacyUnitTypeFromLiveRecord(u)` |
| `unitRealmAt` | `realmOfUnitType(unitTypeAt(u), identityAt(u))` | `realmOfUnitType(unitTypeAt(u), u.race)` |
| hover trace, finished end | `identity.race` / `identity.fantastic` | `finishedIdentity` |
| `combat_effects.js`, `ui_matrix.js` | `unit.identity` / `stats.identity.fantastic` | `abilities.liveRace` / `abilities.liveFantastic` |

**The two unit-type projections are not one function and must not be merged.**
`legacyUnitTypeFromRecord` (F267.4, the permanent reading) routes through `legacyUnitTypeFor`,
which collapses every non-Fantastic unit to `normal`/`hero`. `legacyUnitTypeFromLiveRecord` keeps
the `normal_<realm>` tag, which a conversion can produce on a non-Fantastic unit — Sanctify's
`u.race = 'Life'`. Folding the live reader onto the permanent core loses that: 136 of 52,440
derivation cases and 52 of 2,334 card cases move.

**`realmOfUnitType`'s second parameter is a race string now, not an identity object.** It was only
ever read for `.race`, and the two callers hold a record (`u.race`) or a published pair
(`abilities.liveRace`).

**`identityPairAt` exists for the two readers that outlive their position**: the `c:chaosSurge`
chain-rank sample and `finishedIdentity`. Aliasing the record instead of copying moves 107 of
52,440 and 36 of 2,334 — the sample would hold a record that keeps being written.

**The Angelic Guardians live-realm read was measured by nothing.** Replacing
`unit.abilities.liveRace` with `null` in `combat_effects.js` moved **0** in both probes. The read
is load-bearing only for a *hero*, whose compact token is `hero` and hides the realm the record
carries; every other shape's token already begins `normal_`/`fantastic_` and answers by itself, so
the Sanctify fixture that looks like it covers the Life tier does not.
`angelicGuardiansLifeHeroTierWarlord` (Warlord, Life-race hero, Angelic Guardians, 6.000 with the
read and 5.000 without) is the witness, and it fails that mutation. Same hero-token blindness F195
and F224 found from the other side.

**Numbers.** 0 of 52,440 in `derivation_equivalence` and 0 of 2,334 in a card-path sweep over both
attack modes. Both comparisons exclude the identity object's own `race`/`fantastic` keys on either
side, because deleting them is the change; `abilities.liveRace`/`liveFantastic` are compared.

**The probe halts when the corpus throws** (F267.4's finding), and the guard fired for real: the
first draft omitted `version`/`presetVersions` from `presetToCardState`'s options and 608 of 2,334
cases threw. Without the guard that would have read as a comfortable 0.

**Line endings in this tree are mixed per file, and `grep -c $'
'` in Git Bash does not tell you
which.** Measured with `open(f,'rb').read().count(b'
')`: `Calculator/stats.js`,
`stats_identity.js`, `combat_abilities.js`, `combat_effects.js`, `ui_matrix.js`, `test_tree.js`,
`tools/unit_checks/identity.js`, `TASKS.md` and `JOURNAL.md` are LF;
`tools/unit_checks/backlog_checks.js`, `derive_unit_stats.js`, `resolution_steps.js`,
`warlord_abilities.js` and `tests/matrix.spec.js` / `roster-smoke.spec.js` are CRLF; and
`Calculator/presets_warlord_effects.js` is genuinely mixed (1,247 CRLF, 151 LF). An edit has to
match the file it is editing — this subtask put one CRLF line into LF `test_tree.js` and had to
take it back out. F267.4's note that the Node source-text checks assume LF says what they would
reject, not what the tree is.

**The review found two things nothing measured, and both are now measured.** (1) The absence
assertion was asked only of the unconverted unit, so a write-back *conditioned on the pair having
changed* reinstated the copy on converted units alone and passed all 33,005 assertions — and both
numeric comparisons discard those two properties by construction, so no probe could see it either.
It is asked of every control now, and fails that mutation. (2) The matrix row's class term is page
scope: swapping `stats.abilities.liveFantastic` for `stats.identity.baseFantastic` also passed
everything, and it feeds `matchText`, which the matrix filter box searches. `tests/matrix.spec.js`
now builds the Warlord attacker rows with and without Spirit Link and requires the units whose live
Fantastic it clears to change class; that fails the mutation.

**F267.6 inherits** `initializeUnitIdentity` returning `{ ...base }` — a pure pass-through of the
constructor output, which is exactly the shape that makes it retireable — and `createUnitIdentity`
still reading `version` for `baseUnittypeId`'s version-scoped lookup, unchanged from F267.3's
handoff. `result.identity` is still published and still read by `card_state.js`, `ui_card.js`,
`ui_matrix.js` (the `specialUnit` read) and a dozen checks, all for **base** fields only.

## 2026-09-08 — F267.4: the record is built at the input boundary, in two stages

`deriveUnitStats` constructs `statRecord` immediately after `initializeUnitIdentity` with the five
identity members (`race`, `fantastic`, `unittype`, `herotype`, `ishero`), and the eager scalars
`baseUnitType`, `isHero`, `isFantasticBase`, `unittype` and `baseUnitRace` are reads of it. The
former seed site — ~2,500 lines further down — became `Object.assign(statRecord, { … })` onto the
same object. No closure over `u` / `runCtx` was converted; the item body said not to and none
needed it.

**The ability half of the seed cannot stand at the boundary, and the constraint is an ordering
one, not a cycle** (the first draft said cycle; the review corrected it and the report carries the
correction). `seedNonStatRecordFields` takes the ability map the pre-sequence transforms leave, and
those transforms (`applySanctaBasilicaGrant`, `applyPillarOfFaithGrant`,
`deriveOutlanderReformRecord`) are handed `baseUnitType`, `baseUnitRace` and `isHero` — the very
fields the boundary seeds. The channel fields need the slot contexts, built from the same map. The
constant stat and loadout defaults were free to move up and did. Making the three transforms
positioned steps is what would let the whole record be one literal; that is F244-family work with
its own numbers, and the fork is in `tmp/REPORT.F267.4.md`.

**The split reverses a precedence F267.2 relied on.** In the single literal the explicit
`unittype:` / `herotype:` / `ishero:` properties stood *after* the `...seedNonStatRecordFields(...)`
spread and would have overwritten it. Now the spread stands last and would overwrite the boundary
seed, so a misfiled type field costs the value and not only the classification.
`runSeededRecordTypeFieldChecks`'s list-hygiene family is the guard either way.

`legacyUnitTypeFromIdentity` and the new `legacyUnitTypeFromRecord` share a
`legacyUnitTypeFor(race, fantastic, isHero)` core (`stats_identity.js`). The record spelling reads
the engine's own member names, so nothing rebuilds an identity object to ask the question.

### The trap: a probe that measured nothing and said zero three times

The card-path probe's first draft passed `origin: 'probe_f267_4'` to `presetToCardState`, which
halts on an origin the build does not define (`authored`, `ablation-probe`). **All 1,167 fixtures
threw, every fixture digested to its constant throw message, and three separate one-point mutations
in a row therefore reported 0 of 1,167 differing.** The zero looked exactly like the zero the
subtask wanted. Two lessons, both cheap:

- Import `ORIGIN` from `tools/preset_evaluation.js` rather than inventing a caller name.
- A probe must **halt when most of its corpus throws**, because a uniformly throwing corpus is a
  constant and compares equal to any other tree. The probe now does.

The mutation battery only exists because of that: it is what turned three fake zeros into a real
one. Two of its results are worth keeping.

- `unittype: null` in the boundary seed moves **exactly 2** fixtures,
  `eternalNightNightGoblinsExemptWarlord` and `zombiesToBlockByUnitTypeCoM` — not the Golem one,
  because the card supplies `elemArmor` from the token before the derivation (F267.3's finding),
  and not `chosen`/`catapult`, which the conversion assertions pin instead. The corpus's resolution
  on this field is 2 of 1,167, which is worth knowing before trusting a zero on it.
- `herotype: null` moves **0**, which is F267.2's "nothing reads it yet" measured rather than
  assumed. It stays true after F267.4.

### Two dead mutations, if you are testing a record seed

`toBlk: 30 → 31` and `def: 0 → 1` in the second-stage seed both move **0 of 1,167**. Those literals
are placeholders that later steps overwrite (the base-phase writes; `toBlk` also has the separate
chance run behind `chanceUnit`). F267.2's report cites a `toBlk` mutation moving 561 fixtures —
that is no longer true of this tree, so do not reach for it. Live one-point mutations of that
object are `weaponMaterial`, `energyCannonToHit` and the seeded ability fields.

### `runInputBoundaryRecordChecks`, and which family catches what

Four families (`tools/unit_checks/identity.js`), each verified to bite on its own:

| Mutation | Fails |
|---|---|
| `baseUnitType` back to `legacyUnitTypeFromIdentity(identity)` | family 1, the scalar spelling |
| `legacyUnitTypeFromRecord({ ...statRecord })` — a copy | family 1 (and family 2 if spelled past it) |
| `baseUnitRace = identity.baseRace` | family 1, the spelling |
| one `identity.baseRace` read restored far from the boundary | family 1, the stray-read scan |
| the sequence runs over `{ ...statRecord, … }` instead of the object | **family 2 alone** — every source line family 1 checks is untouched |
| a pre-sequence transform reached before the record exists | **family 3 alone** |

Family 2 is the one a source regex cannot express: it asserts `===` between the object the eager
unit-type read is taken from and the object `runStatSteps` runs over. That is the "no shadow
permanent record" claim itself.

### A latent CRLF trap in the Node suite (pre-existing, not fixed here)

`core.autocrlf` is `true` in this clone, so a fresh `git checkout` writes CRLF working files — but
the source-text checks assume LF. Converting `Calculator/stats_identity.js` to CRLF fails
`identityConversionSteps has a closing brace at column 0`, and an `indexOf('… {
')` anchor stops
matching. Every source file involved is LF in the working tree today, which is why nothing has
noticed. `runInputBoundaryRecordChecks` normalises its own read; nothing else does. Not filed.

### Inherited by the rest of F267

- **F267.5**: `identity.race` / `identity.fantastic` are still live — `identityAt`, the two
  `modifierTraces` *finished* values, and `identity.race = statUnit.race` below the run. Their two
  *base* counterparts already read the boundary scalars.
- **F267.6**: unchanged from F267.3's handoff. `createUnitIdentity` still reads `version` for
  `baseUnittypeId`'s lookup.

## 2026-09-08 — F269.2: the matrix builds its roster row through the card's own path

`buildMatrixUnitStats` (`ui_matrix.js`) no longer assembles a derivation input. It composes
`presetDefaultCardState` -> `applyRosterUnit` -> the matrix's own side settings ->
`applyVersionGating` -> `cardStateToDerivationInput`, and `matrixGlobalsForSide` states the
battlefield in the shape the projection takes. The matrix's enchantment rows arrive as *controls*
(`matrixEnchantmentRows`, keyed by `uiKey`) instead of as calc values, so a key an ability and an
enchantment both name keeps two values and they contend at the derivation boundary (F252.1)
instead of the enchantment overwriting the record.

**53 roster records moved, not the 41 the item predicted, and the extra 12 are the same defect.**
Measured through the real reader (a probe outside the repo loading `ui_matrix_properties.js` +
`ui_matrix.js` into a core `vm` context with a stub DOM), every roster record of every version,
before and after:

| Version | Records that differed | Of |
|---|---|---|
| MoM 1.31 | 16 | 184 |
| MoM CP 1.60 | 16 | 184 |
| CoM 1 6.08 | 17 | 192 |
| CoM2 1.05.11 | 4 | 194 |
| Warlord 1.5.12.9 | 0 | 345 |

F260.4's 13 / 13 / 15 counted the six **flagged** consumers of the DOS shared byte
(`DOS_SPECIAL_CONSUMERS`) and not the **gaze** consumers, which read the same byte through
`ranged_type` and carry no flag (`dosGazeAbilityValues`). Adding them gives 3 + 3 + 2 = 8 more
records — MoM's Night Stalker, Basilisk and Gorgons, CoM 1's Night Stalker and Gorgons — for 49 in
the DOS family. The remaining four are CoM2's ships (Trireme, Galley, Warship, Lizardman Carrack),
carrying a `sailing` row the card hides outside Warlord: the matrix passed `parseAbilitiesFromUnit`
straight through and gated no innate row at all. That one is an INV-2 hole, and it moves no number
in CoM2 because Warlord is the only version whose Sailing arm computes anything.

After: **0 of 1,099** records differ, in all five versions.

**Which gating rule is authoritative, F261's open question.** The reader is, for enchantment rows —
`matrixEnchantmentValue` refuses a gated row, so a version-hidden enchantment never enters the card
state. `applyVersionGating` is authoritative for the innate rows, which the reader never sees.
Neither is the other's second opinion, so they cannot disagree.

**Loadout locks are deliberately not applied.** A matrix side setting is written after the roster
statement and is not put back by `cardStateLoadoutLocks`, which is exactly how `presetToCardState`
treats a fixture's own `level`/`weapon`: the setting is a statement about the whole filter, made
after the record was named, not a control the record locks.

**Where the claim lives.** No new suite. `tools/unit_checks/card_state_projection.js` gained a
section that loads the two matrix page sources into a stub-DOM `vm` context and compares the
matrix's projected derivation input against **`presetToCardState`'s**, for every roster record of
every version (1,099), plus a stride pass with six enchantment drawer rows enabled, Golem by name in
its three versions, and nine named witness records through `buildMatrixUnitStats` itself. The
comparison target matters: the preset applier reaches a roster card by a different route, and
`tests/preset-equivalence-gate.spec.js` ties that route to the real page's card, so the chain
asserted is matrix == preset applier == page card. It costs ~4.6 s and 26 assertions.

**The review found one thing the enumeration could not.** A matrix drawer row naming `elemArmor`
overwrote the value a Golem's *identity* owns (`specialUnitDerivesResistElements`), because the rows
went on after `applyRosterUnit` and nothing restated the derive — where the card restates it in
`refreshAbilityFieldVisibility` and `presetToCardState` restates it after its own overlay. It moved
no number, since `deriveUnitStats` corrects Elemental Armor to Resist Elements on a Golem anyway, so
no fixture could have caught it; the input comparison is what does. Fixed by restating the derive
after the rows, and the case is named in the check.

Four mutations bite, each naming its mechanism: `applyVersionGating` dropped (MoM Draconian's
`flying`), the rows keyed by `calcKey` again (`markedAbilities.holyBonus` 0 vs 2), the DOS byte
zeroed (Assassin's `poison` 0 vs 5), the Golem derive dropped (CoM 1 Golem's `elemArmor`). `tools/derivation_equivalence.js` is 0 of 52,440 and is blind
by construction — it loads core sources only, and this row changed no core source.

**Two stale things noticed, not fixed here.** `TASKS.md` F146 ("the seven roster facts the card and
matrix decode separately") names `buildMatrixUnitStats` as the second reader; it no longer decodes
a roster field at all, so the matrix half of that item is closed. And `presetDefaultCardState` is
now called by the matrix as well as by the preset applier, so its name is narrower than its job.

## 2026-09-07 — F261: the matrix stops asking a weaker version question than the card

`ABILITY_VERSION_GATES`, `abilityGatedForCard` and `abilityGatedForMatrix` are gone. All three
matrix gating sites in `ui_matrix_properties.js` — the candidate list, `matrixEnchantmentValue`,
the row render filter — call `abilityVersionGated`, and `applyVersionGating(state, version)` lost
the gate parameter that existed only because two gates did.

**Numbers move, and by exactly the shape the twin predicts.** A probe outside the repo loaded the
real `ui_matrix_properties.js` + `ui_matrix.js` before and after into a core `vm` context with a
stub DOM, then ran `buildMatrixUnitStats` → `resolveCombat` → the worker handler's own ratio.
Over six Warlord matchups × the six controls, **22 of 36 matchups moved**, and in every one of the
36 the "after" value equalled the value with no row enabled while enabling the **Warlord-named
twin** reproduced the "before" value to the last digit. So the ghost rows were duplicates, not
capability: a Warlord user expresses each effect through Apotheosis / Nature Link / Chaos Embrace /
Liability / the Warlord Flame Blade / the Warlord Discipline instead. Sample, Paladins vs Great
Drake with the `destiny` row on: mean damage to B 10.4006 → 3.8348, ratio 0.5145 → 0.0998,
`apotheosis` 10.4006 / 0.5145.

**The `blur` exception was already dead** when it was written down (F260.3 measured it and said
so): `blur` carries `subgroup: '_All versions bools'` and no version overrides, so the disjunct it
guarded could never be true. Retired, not ported.

**What replaced `KNOWN_GATE_DIVERGENCES`.** The worklist could only be emptied, and an empty list
asserts nothing. `version_gate_divergence.js` now asserts *structurally* that a second gate cannot
come back — none of the three retired names is defined, `applyVersionGating.length === 2`, and
`ui_matrix_properties.js` calls `abilityVersionGated` three times and `subgroupAllowedForVersion`
zero times — plus a `WARLORD_RENAME_PAIRS` table stating each of the six gated, its twin ungated
and the pair sharing one `calcKey`. Both halves were mutation-tested: reverting one matrix site to
the bare subgroup test, and appending a second `abilityGatedForMatrix`, each fail the family by
name.

The page-level witness is one new test in `tests/version-gating.spec.js`. The existing matrix test
uses `eyeOfHeaven`, which is *subgroup*-gated — the retired filter caught that one already, so it
never witnessed the `exceptVersions` half at all.

**Measurement note.** `derivation_equivalence` is **0 of 52,440** here and could not have been
anything else: it walks the card's derivation path, which this change does not touch. The digest is
not the measurement for a matrix-reader change; the probe above is.

## 2026-09-07 — F269.1: the worker boundary gets a mechanical check

`tools/unit_checks/worker_boundary.js`, inside `node tools/node_unit_checks.js`. Two halves, and
the second is the one the item asked for.

**Measurements, worth keeping.**

- The realm/context gap that F260.9 measured for the corpus reproduces here: the same worker sample
  costs ~84 ms per matchup cell inside a `vm` context and ~7.6 ms in a realm's own global. That is
  why the executed half runs in a child process (`runInThisContext` populates the realm it runs in,
  so it may not be the runner's).
- The probe is **7.8 s**, of which **~6.1 s is one fixture**, `hasteComplexThrownDefenderGaze160`;
  everything else in the 146-case preset stride costs well under a second together. `node
  tools/node_unit_checks.js` measures 102.7 s with it (≈95 s without, by subtraction); assertions
  32,363 → 32,381.
- Coverage of the worker realm's own global functions (308 of them, `const`-declared helpers
  invisible to the count): the roster grid alone reaches 164; the preset stride alone reaches 216;
  a roster grid eight times larger reaches 203. **Configuration breadth beats matchup count**, by a
  lot — the preset fixtures carry enchantments and a bare roster record does not.
- Uncalled, and expected to be: the whole of `steps.js` and the stat-step machinery inside
  `combat_abilities.js`. The worker is handed finished stats and never derives any, so that code is
  present but unreachable there.

**The one cross-scope reference that exists today.** `combat_abilities.js` (a `data-worker` source)
names `outlanderBattleArmorAt`, which only `stats_identity.js` declares. It is real, and it is
harmless: the reference is inside a region-`b` stat step's `when`, which only `deriveUnitStats`
runs. `DERIVATION_ONLY_REFERENCES` declares it, and the declaration is checked in both directions
so a stale exemption fails.

**There was nothing to delete from `TESTS.md`.** The item body says to remove the prose mitigation
that routed manifest and file-scope changes to the UI suite; F268's rewrite of `TESTS.md` had
already dropped that sentence, and the surviving routing line ("a task that changes page code runs
`test:all`") is correct and untouched by this row. Note that it never covered the F268.6 case
anyway — relocating `convolveDists` between two core files changes no page code. What is open
instead is a `PROPOSALS.md` addition of the `worker_boundary` row to entry 2's family table, which
that entry's own rule ("an aggregate entry cannot see its own contents grow") requires.

**What the GPT review changed, and why the findings are worth keeping.**

- **A silent 35-case loss.** `presetVersionsFromTestTree()` returns an empty map when called
  without `TEST_TREE`, and the first cut called it that way and then `continue`d past every fixture
  whose version comes from the tree — 35 of 146, `stoningTouchBasic` and `doomGazeKill` among them.
  The sample reported 111 cases and looked healthy. Selection now halts on an unresolved version,
  and the parent asserts *selected === run* rather than a floor.
- **A regex inventory of top-level bindings cannot be complete**, and it drove both halves. It is
  now measured instead: a name is a non-worker binding when a core-only `vm` context defines it and
  the worker realm does not. Over-broad candidates (every identifier-shaped token in the core
  sources) plus two `typeof` probes give the set exactly — and it came back as the same 196 names
  the regex had found, so nothing was hiding, but the method no longer has to be trusted.
- **Three real gaps in the lexical scan**, each reproduced by the reviewer against the shipped
  functions: a string literal inside a template interpolation ended the interpolation early; a
  spread's third dot read as a property access and erased the call after it; a regular expression
  after `return` read as division and produced a false hit. Fixed, and the five inputs are pinned
  in `STRIPPER_CASES` — the scan is checked against them rather than described in prose. It remains
  a lexical scan, not a parse: `this`, computed members and `eval` are the executed half's to
  cover, and a parser would be a new dependency in a project that ships none.

**The demonstration.** In a scratch copy outside the repo, `convolveDists` moved from `engine.js`
to `data.js`: `node tools/preset_checks.js` green on all 1,167 fixtures, `node
tools/node_unit_checks.js` green at exactly 32,363 assertions with the new family unregistered —
and red with it, from either half alone. The executed half's failure names the chain
(`calcAreaDamageDist` → `calcDamageSpellDist` → `applyWallOfFirePhase`).

## 2026-09-07 — F267.2: `unittype`, `herotype` and `ishero` become record fields

Three lines in the `statRecord` literal (`Calculator/stats.js`), beside `race`/`fantastic` and the
F244.2 loadout fields:

```
unittype: identity.templateId, herotype: identity.heroTypeId, ishero: isHero,
```

Nothing reads them. That is the subtask, and it is what made the acceptance interesting rather than
trivial: a seed with no reader is invisible to the fixture corpus and to
`tools/derivation_equivalence.js` alike, so **no measurement can hold it in place** — only a check
that opens the record can.

**How the check opens it.** `deriveUnitStats` keeps `statRecord` as a local; the result object never
carries it and `modifierTraces` only projects fields something writes. The one seam that sees the
object is `runStatSteps`, which is a top-level `function` and therefore a property of the loaded vm
context — so `ctx.runStatSteps = wrapper` intercepts it and reads the record at three positions in
one call: the seed as it is handed over, `runCtx.base` after the call (what `a:baseCopy` publishes,
i.e. the permanent record), and the record the run leaves. Restore it in a `finally`. This is worth
remembering for any later subtask that needs to assert something about the record itself rather than
about a published value — F267.4 and F267.5 both will.

**Verified traps, both by mutation:**

- The citation audit does **not** validate `.pas:N` citations in `Calculator/*.js` comments. I
  rewrote `Units.RecalculateUnits.pas:768` to `:99768` and `npm test` stayed green. Those citations
  are prose; check them by hand. (The CAS `!ANCHOR!` grammar and the `PROVENANCE[...]` spans *are*
  audited — this is about bare `file.pas:N` in a comment.)
- Two of the item body's own citations were slightly off and are corrected in the code comment:
  `Spells.CombatSummonUnit.pas:136` reads `= inferred_DemonLordUnitType`, not `= $00AD`; and
  `Combat.ApplyAttack.pas:361` indexes `BaseUnits[au].herotype` — the *permanent* record — while the
  `ishero` gate ten lines up at :351 reads `Units[au].ishero`, the calculated one. That pair, in one
  expression, is the cleanest evidence that all three fields live on both arrays; the Charmed step
  (`CoM2 binary - resolution helpers.md:208`) is the second, reading
  `Wizards[BaseUnits[u].owner].Hero[Units[u].herotype]`.

**F263's trap, stated in reverse.** F263 found that a `template` origin row is not a record field.
The mirror is that these three are record fields but **not ability keys**: they are seeded verbatim
like `race` and `weaponMaterial`, not through `seedNonStatRecordFields`. Putting one on
`POSITIONED_GRANT_FIELDS` (and so on `SEEDED_NON_STAT_KEYS`) gives it an `ABILITY_KEY_ORIGINS` row
it has no business owning and a second seeding source, and every origin check and F244-family rule
then reasons over it as an ability key. A bare list-addition is caught upstream by
`abilityOriginRows`' own halt; the list *plus* an origin row is not, and that combination is what
family 2 of the new check exists for — verified by making exactly that mutation.

**The first draft of that comment got the direction of the damage wrong, and the GPT review caught
it.** I had written that the seed would overwrite the field with `false`. It would not: the
`...seedNonStatRecordFields(...)` spread stands *earlier* in the record literal than the explicit
`unittype:` / `herotype:` / `ishero:` properties, so the later properties win. The harm is to the
classification, not to the value. Worth remembering generally — in that literal, spread order
decides, and a later explicit property silently beats a seeded one.

**Measured.** `derivation_equivalence`: 0 of 52,440 against an out-of-repo copy of `9b9adbf`. A
card-path probe over all 1,165 fixtures (`presetToCardState` → `cardStateToDerivationInput` →
`deriveUnitStats` → `resolveCombat`, melee and ranged): 0 of 1,165. `npm test`: 1,165 fixtures
unchanged, Node assertions 31,576 → 31,910: 330 from the execution family, 4 from the source and list-hygiene
families.

Note for whoever writes such a probe next: `presetDerivationInputs({}).cases[name].a` is a
*flattened* JSON string, not a derivation input — feeding it to `deriveUnitStats` halts on the armor
quality. Use `.states[name]` and call `cardStateToDerivationInput` in the context. And
`resolveCombat`'s options are `{ version, isRanged }`; a `{ mode: 'melee' }` guess makes every case
throw inside `combatEffectInVersion`, which the probe then dutifully hashes as a difference of zero.


## 2026-09-07 — F267.1: CoM 1's two combat-summon conversions leave the `template` phase

`template:constructCatapult` and `template:summonBranch` are gone. CoM 1's Construct Catapult
conversion is folded into the existing `a:constructCatapult` step (one `when`,
`(isBaseCoM2 || isCoM1) && isConstructCatapult`, one shared `PROVENANCE[constructCatapult]` that
already named all three versions), and `a:summonBranch` stands beside it, both ranked immediately
behind `a:baseCopy` in `CHAIN_COM_6_08`. The persistent half of the same construction,
`template:constructCatapult:weapon`, keeps its rank.

**The evidence is a routine boundary.** `BU_UnitLoadToBattle` calls `Load_Battle_Unit` at
com1:0x75C8A; that routine imports the persistent record, runs the whole calculation and returns at
com1:0x8F30A. Only afterwards does the CoM 1 arm reach `bu->race = RACE_LIFE` (com1:0x75D56),
`bu->race = RACE_NATURE` (com1:0x75D65) and `bu->Abilities |= UA_FANTASTIC` (com1:0x75D6C) — all on
the battle unit, none on `_UNITS[]`. The Catapult's `_UNITS[si].mutations = UM_MAGIC_WEAPONS` at
com1:0x8EEAF is the one genuinely persistent write, and it sits *inside* Load_Battle_Unit ahead of
the quality read at com1:0x8F024 that re-reads the record. That split is the whole subtask.

**Nothing moved, and the reason is worth carrying forward: no CoM 1 gate reads the permanent
`race`/`fantastic` at all.** `derivation_equivalence` 0 of 52,440; a purpose-built probe 0 of 7,360
(a saturated CoM 1 census — every ability and enchantment control on at once, across nine identity
rows including templateId 37/54/113 and `specialUnit: 'catapult'` — plus a card-path sweep over all
1,165 fixtures with `combatSummoned` forced on both sides). The sharp measurement is the mutation:
ranking both steps *ahead* of `a:baseCopy`, i.e. back onto the permanent record, also moves **0**.
So the permanent/calculated distinction is unobservable in CoM 1 today; `ctx.base.fantastic`'s
readers are the modern ones (`c:level:fantastic`, Heavenly Light's material tail, Breakthrough, the
astronomical events) and the Warlord ones (Fiery Fury, Soul Flay, the Outlander reform). It is
F267's later subtasks that will make it observable, which is exactly why F267.1 had to run first.

**The rank inside region `a` is a named deviation, and the GPT review is what settled the
evidence.** My first draft called it "a ruling, positional alternative = end of region `c`". Both
halves were wrong, and the reviewer read the binary rather than the prose: the stores sit between
**two** stages that region `c` draws from. `Load_Battle_Unit` (com1:0x75C8A..0x8F30A) applies the
constructor effects — Survival Instinct at com1:0x8F277..0x8F29E among them — and returns *before*
the stores, so its `race >= RACE_FIRST_FANTASTIC` gate meets summoned Paladins while they are still
High Men. `BU_Apply_Battlefield_Effects` runs *after* them, and its second `BU_Apply_Specials`
call at **com1:0x90743** is passed `battleEnchantments & ~persistentEnchantments` with the mutations
byte **zero** — it does not repeat the constructor's effects — so Darkness, Supreme Light and the
node effects *do* see the converted realm. The faithful rank is therefore that routine boundary
*inside* region `c`, and neither head-of-`a` nor end-of-`c` is it. Head-of-`a` was kept because it
reproduces the behaviour the `template` misfiling had and so keeps F267.1 a reclassification; it is
recorded as a deviation in an open `PROPOSALS.md` entry, and splitting region `c` at the boundary
is put to the user as its own faithfulness task. Measured: end-of-`c` moves 101 census cases, and
the boundary rank moves a subset of those. **A zero establishes preservation, not faithfulness** —
the reviewer's phrase, and the right one.

**Ranking an `a` step after the `c` entries in the chain list halts.** `assertStatChain` refuses
`execution chain entry a:constructCatapult is declared after a later phase`. That is why the
positional experiment had to change the steps' declared phase as well, and it is a useful
fail-loud site to know about.

**Structural coverage, and the assertion a phase label cannot make.**
`runTemplateRankPermanentIdentityChecks` (`tools/unit_checks/identity.js`, in `runIdentityChecks`):
a source scan for `phase: 'template'` inside `identityConversionSteps`; per version and identity
shape, no `template`-phase entry in the `race` or `fantastic` modifier trace and a seed value equal
to the permanent one; and the **copy boundary** — every write of either field stands on the side of
`a:baseCopy` its phase requires, permanent phases ahead, calculated regions behind. The third came
out of the review: the reviewer moved both conversions ahead of `a:baseCopy` in memory and the
first draft's check *passed*, with the converted values entering `ctx.base` and every phase label
still reading correctly. A first draft also re-asserted the conversions' realm, Fantastic flag and
Magic Weapons; `runIdentityChecks` already pins all three for CoM 1's Catapult, Centaurs and
Paladins, and disabling both conversions fails *those*, so the duplicate family was deleted rather
than kept. Each surviving family was mutation-verified and the source scan and trace scan bite
independently. No preset fixture: nothing moved, so there is no new numeric claim.

**Assertion count fell 31,202 → 31,195 before the new check, and every one is accounted for.**
Dumping the assertion *messages* in both trees and diffing the multiset is the cheap way to prove a
count drop is bookkeeping: one `unitType`-token scan and one conversion-writes assertion (two
conversions became one), plus the per-step-key rows for two deleted scope entries against one added.
Worth reusing whenever a merge drops the total.

**Two traps hit, one of them expensive.** `git checkout -- Calculator/steps.js`, used to undo a
mutation experiment, silently reverted F252.3's and F263's *uncommitted* edits to that file as well
— the working tree is the only copy of them. Restored from the out-of-repo baseline tree, which
happened to hold the pre-F267.1 working state. Use a file copy, never `git checkout`, to undo an
experiment while a run's earlier subtasks are uncommitted. The second is the familiar one: text
dumps written under `tmp/` fail the citation audit (`citation-bearing sources this audit does not
classify`), now for the third recorded time.


## 2026-09-07 — F263: the Sapiens label is a record field

`SMultiLabel = 14` is now `sapiens` on the sequence record. `POSITIONED_GRANT_FIELDS` takes it as a
read side, `POSITIONED_GRANT_WRITES` as a write side, so it joins `SEEDED_NON_STAT_KEYS` and its
Warlord `template` row (already there, from F252.3 — verified, not assumed) seeds the ability
control's mark. Spirit Link's `SETSTAT(TU,SMultiLabel,1,14)` is `buffs:spiritLink:sapiens`.
`outlanderSapiensAt` reads both terms of `BASEFANTASTIC(U)>0 %AND (GETSTAT(U,SMultiLabel,1)<>14)`
off `ctx.base`; `spiritLinkSentience` and `sapiensLabelled` are gone.

**The step is ranked ahead of the Fantastic clear, and that is the whole reason it can read the
record.** `OLSpell.CAS` writes the three fields inside `IF BASEFANTASTIC(TU)` in the order
`SMultiLabel`, `AFantastic := 0`, `ALevel := 1`. Put the label first and its `when` is
`u.fantastic` at its own position, because the clear has not run. `buffs:spiritLink:level` stands
behind the clear and still needs the latch, which is why `spiritLinkClearsPermanentFantastic`
**survives** — the F262-era comment claiming the `spiritLinkSentience` argument was its last reader
was simply wrong, and the level step had always read it too.

**No number moved, and I could not have known that from the digest.** `derivation_equivalence`
reports 1,962 of 52,440 differing and the only differing field in any of them is the published
`abilities.sapiens`; the card-path probe over 37,280 cases (1,165 fixtures x 2 sides x 16 variants,
against a baseline outside the repo root) says the same. Two classes, both intended:

- **12,016 cases `true -> false`, non-Warlord.** A card stating `sapiens` where no `ABILITY_DEFS`
  control offers it used to have the bit published straight off the input map. The record is the
  carrier now and has no template row there, so nothing publishes it. `flying` — also a
  Warlord-only ability control on `POSITIONED_GRANT_WRITES` — already had exactly this shape, and
  `runSeedExecutionChecks` already asserted it. Unreachable from the page: version gating strips
  the control.
- **164 cases `false -> true`, Warlord.** Spirit Link on a base-Fantastic unit: the cast's write is
  on the record and reads back into the published set.

Nothing outside the reform gate consumes `abilities.sapiens`, so neither class reaches combat.

**Three fixtures, and they pass in the baseline too.** `bombsGrenadesSapiensLabelKeepsGrantThrough
ApotheosisWarlord` (56.0), `bombsGrenadesSpiritLinkLabelSurvivesApotheosisWarlord` (56.0) and
`bombsGrenadesSpiritLinkLabelNeedsBaseFantasticWarlord` (8.0). I ran `preset_checks.js` in the
pre-F263 tree with them copied in — 1,165 green — so they are new coverage of a claim the corpus
never measured (the `SMultiLabel = 14` arm, which
`bombsGrenadesSkipsApotheosisPermanentFantasticWarlord` names and explicitly does not test), not a
measurement of the migration. Worth remembering as the general shape: a faithfulness change that
moves no number is not thereby untestable — what it moves is *which read produces the number*, and
the fixtures that pin the number belong with it anyway.

**`runSapiensLabelChecks`** (`tools/unit_checks/ability_origins.js`) is the structural half. The
F252.6 lesson holds here without effort, because the label's two writers are *different keys* — the
`sapiens` ability control and the `spiritLink` enchantment — so no half-merge can let one stand in
for the other, and the innate arm is a real card statement rather than a branch conditional on a
control existing. Mutation-verified: dropping `&& !!u.fantastic` from the step fails the
base-normal arm; ranking the step behind the clear fails the pre-existing F245 value witness in
`derivation_stages.js` (0.5 -> 0.3) and the new `applied` arm alike.

**The review found no P1 or P2 and no numeric regression**, and independently re-derived the two
things worth re-deriving: `MASTER.CAS:985-986` (`ABase=1`, `ACurr=0`) with `Scripts.TXT:266-270`
for the selector, and the manifest mutation (label after the clear -> the F245 witness moves 0.5 to
0.3). Its two P3s were both about comments overclaiming, and both are worth keeping in mind rather
than only fixing: the check block observes the published flag and the step status, which cannot
separate a `ctx.base` read from a running-record read while nothing writes `sapiens` after
`a:baseCopy` — the selector is what settles that, by inspection.

**The `SPEC.md` staleness is still there and is now measured.** The reviewer's first P3 was a
`SPEC.md` citation in a comment I had just written. See *Repo-wide staleness noticed and not fixed*
(2026-09-04) for the standing finding; the count today is **81** sites across `Calculator/` and
`tools/unit_checks/`. It is on the F263 close block as a question.

**The `tmp/` trap again.** A baseline tree, or any scratch script carrying a CAS citation, placed
under the repo root fails `npm test` at the citation audit, which walks the filesystem. F252.6
recorded it for `tmp/baseline/`; this pass hit it with a two-line reverse-patch script in `tmp/`.
Comparison trees and citation-bearing scratch go outside the repository.

## 2026-09-07 — F252.6: the marked curses, and what the F252 item did and did not finish

The last subtask of F252. `curseCastSteps` now takes `cardMarkedAbilities` instead of
`markedAbilities`, so all three cast groups in `baseStatSteps` — `immunities` (F252.4), the
beneficial `buffs` casts (F252.5), the nine curses (this) — read the `ENCHANTMENT_DEFS` half and
none reads the merged map.

**The census, re-derived rather than inherited.** `ABILITY_KEY_ORIGINS` has 13 keys with a
`debuffs` row. All 13 have an enchantment control, **none has an ability control**, and none is one
of F252.2's nine dual-source keys — so F252.2's three OR shapes have no member in this slice at
all. They partition 9 / 4: the nine `MAGIC_IMMUNITY_GATED_CURSES` flags are sequence record fields
with a positioned `debuffs:<key>:cast` step; `hierophany`, `mislead`, `soulFlay` and `rust` are not
record fields. The GPT reviewer re-derived the same 13 and the same partition independently.

**The re-source moved no number, and that is a coincidence.** With no curse flag carrying an
`ABILITY_DEFS` control, `splitAbilityCalcValuesBySource` puts each of the nine only in the marked
half, so the merged map carried the same bit on every input a *card* can build. That is why a value
probe cannot see this change — the card-path probe over 37,184 cases returned 0 differing rows, and
`derivation_equivalence` is blind to it by construction.

**What made the mutation bite.** My first draft copied F252.5's `runMarkedBuffPhaseChecks` shape,
which skips the innate arm when a key has no ability control. Under that shape, reverting
`curseCastSteps`' argument to the merged map passed the whole suite — there was no assertion the
two reads could disagree on. The fix is that `deriveUnitStats`' halves are its documented input
boundary, so the check states the innate half **directly**, with no control behind it, and asserts
what only the marked read makes true: a curse flag has no `template` row in any version, so an
innate statement reaches nothing and the cast step stands down. Reverting the argument now fails on
`mom_1.31: 'blackSleep' stated in the innate half alone reaches nothing`. `assertEqual(!!innate,
false, ...)` beside it is what makes a curse flag gaining an ability control fail loudly rather
than silently changing what that arm means. **Worth carrying to any similar block: a four-way
end-to-end check whose innate arm is conditional on a control existing proves nothing about
sourcing for the keys that have no such control.**

**The `rust` fork, and how it went.** `debuffs:rust:material` is the phase's tenth step; its cast
term reaches `abilities.rust` — the merged map — through `rustActiveAt`. I first left it alone and
wrote down why: `rustActiveAt` is documented as one decision read at four writes, and re-sourcing
one read would give it a second source. I put the fork to the reviewer as an explicit question. The
reviewer ruled against me: sharing an *eligibility* test does not oblige sharing a *cast's input
source*, and the "four-way" framing overstated the code — the melee −3 in `combat_abilities.js` is
a separate `hasAbil(abilities, 'rust')` with no Fantastic term at all, reached through
`getAbilityStatSteps`, which is handed the merged map and nothing else. I agree, and re-sourced
`rustActiveAt` wholesale. Its two region-`d` consumers take the same source as a consequence, which
moves nothing (`rust` is enchantment-only) and is not a migration of them.

**One overstatement corrected.** I had written that the merged-read defect is "guarded twice", by
`seedNonStatRecordFields`' `abilityMarkedWriteIsPositioned` halt and by the new check.
`abilityMarkedWriteIsPositioned` reads the origin table's *producers*: it sees a missing positioned
write, not a positioned write reading the wrong map. Only the execution check catches this.

**What the F252 item as a whole achieved, since the body is deleted with this pass.** The ability
input carries its source from `card_state.js` to `deriveUnitStats` (F252.1); the dual-source ruling
is written down with its three engine shapes (F252.2, `ability_gating.js`); the record seed reads
the innate half with a fail-loud guard and no exception left (F252.3, F252.4); and every marked
write of a key **the sequence record carries** is now a positioned step reading the marked half —
2 `immunities`, 8 `buffs`, 9 `debuffs`, plus Rust's cast term.

**What it did not achieve.** Every `immunities`/`buffs`/`debuffs`-origin key that is *not* a record
field still combines its two sources at the input boundary in `mergeAbilitySourceHalves`, not at
the grant position F252.2 ruled on: 41 `buffs` keys (F252.5, including `fear`, `immolation`,
`teleporting` and `undead`) and 4 `debuffs` keys (this pass). Finishing them is a record-field
migration per key with readers moved off the merged map, not a step addition. It moves no number by
construction, so nothing measures it except the checks. Both `runMarkedBuffPhaseChecks` and
`runMarkedDebuffPhaseChecks` state this in their own comments so the partition cannot be mistaken
for a discharge. The scope question is open to the user in `tmp/REPORT.F252.5.md` and
`tmp/REPORT.F252.6.md`; no `TASKS.md` row was added.

Two smaller debts survive F252 and are named in the code rather than here: the `training`-rank
`transform:` producers for `lucky` and `magicImmunity` that owe positioned steps (F252.3, F252.4),
and Rust's own record-field question, which is what keeps the melee −3's gate on the merged map.

**Operational note.** A baseline tree copied to `tmp/baseline/` fails `npm test` at the citation
audit — the audit walks the filesystem and classifies every citation-bearing source, so a second
copy of `Calculator/` is 22 unclassified files. Fail-loud working as designed. Keep comparison
trees outside the repo root.

## 2026-09-07 — F252.5: the marked buffs, and where the phase actually has members

All eight `buffs:<key>:cast` steps read `cardMarkedAbilities` now, not the merged card map, and the
`cardAbilities` context field is deleted — it had one consumer. F252.3 had already done
`invisibility`; the other seven (True Sight, Resist Magic, Discipline, Rebuild, Haste, Spell Lock,
Bless) follow, and no number moves because none of the seven has an `ABILITY_DEFS` control, so
`splitAbilityCalcValuesBySource` puts each only in the marked half and `mergeAbilitySourceHalves`
merges innate-first — `merged[key] === marked[key]` identically. That is a coincidence of which
controls exist today, not a property, which is why `runMarkedBuffPhaseChecks` asserts it: adding an
ability control for any of the seven later would have made the old spelling silently wrong.

**The partition is the finding — but it is coverage, not an exemption.** 51
`buffs`-origin rows; `mechanical` and `supernatural` have no enchantment control (they are written
by `buffs:rebuild` and `buffs:destiny:supernatural`), so 49 marked `buffs` keys, matching F252.1's
census. Of those 49, **8** are `SEEDED_NON_STAT_KEYS` and carry a `step:buffs:<key>:cast` producer;
the other **41** are not record fields at all. Their rows carry `cast:` producers, which by the
origin table's own grammar name an engine write no calculator step makes — no seed, no record
write, and no rank for a positioned write to take. The merged ability map is their only carrier.

Four of the nine dual-source keys live in that 41: `fear`, `immolation`, `teleporting`, `undead`.
Their OR therefore still happens in `mergeAbilitySourceHalves`, at the input boundary rather than at
a grant position on the record.

My first draft called that settled — "the calculator's record holds nothing for them, so there is no
ordering for a rank to express". The GPT reviewer pushed back and is right: that is a description of
where the implementation stands, not a derivation that the keys owe nothing. F252's own rule says
the marked half is a positioned write, and the honest reading is that the 41 are **unfinished**.
Finishing them is a record-field migration (36 condition flags, `elemArmor` as a value field,
modern `fear`/`immolation` as F252.2 shape-1 ability fields with DOS `fear` keeping four separate
contributions, `teleporting`/`undead` as shape-3 condition fields), with readers moved off the
merged map — adding steps whose consumers still read the merged map would not complete it. It is
also not measurable by any equivalence run, because it moves no number by construction. The scope
question went to the user in the F252.5 close block; nothing was filed as a TASKS row.
`runMarkedBuffPhaseChecks` asserts the partition in both directions, so the migration cannot be done
half-way in silence.

**Warlord's Hierophany strip is untouched by any of this.** `applyHierophanyAbilityStrip` runs on
the *calculated combat* ability map, downstream of the whole sequence, so the grant-position scoping
F252.2 warned about is not reachable from the seed/step split. Checked rather than assumed.

The F244.3d rationale for `cardAbilities` — that the effective map carried the Marionette book
package's grants of `resistMagic` and `rebuild`, which are not casts — is dead: F244.3g positioned
all of those as steps, `ABILITY_ORIGIN_TRANSFORMS` is down to `golemShaping`,
`applySanctaBasilicaGrant` and `applyPillarOfFaithGrant`, and none of them writes a key these steps
name. The marked half is pre-transform in any case.

Test note: `runMarkedBuffPhaseChecks` replaced the Invisibility-only block inside
`runSeedExecutionChecks` rather than joining it — same claims, over the whole key list read off the
origin table. Mutation-checked twice: passing the merged effective map instead of the marked half
fails it on `mom_1.31: 'buffs:invisibility:cast' is skipped`, and moving `fear` to a positioned cast
producer without giving it a record field fails the partition assertion.

A closing loop asserting "no ability control names this key" was tautological — it skipped on the
same search it then asserted — and is deleted (review, finding 2). Nothing is lost: adding an
ability control for one of the seven halts in F252.3's own check 4 first (an ability control obliges
a `template` row), and if that were ever relaxed the innate-only arm here is the second net.

Measurement note, third time of stating it: `tools/derivation_equivalence.js` is **blind to this
class of change by construction** — it builds merged `abilities` inputs, and
`splitAbilityCalcValuesBySource` puts a dual-source key in both halves, so an innate-only card is
unreachable from it. The card-path probe through `presetToCardState` ->
`cardStateToDerivationInput` -> `deriveUnitStats` is the one that speaks.


## 2026-09-07 — F252.4: the `immunities` seed suppression retires

The `immunities` origin had two jobs. One was ordinary — name the phase a marked immunity's write
takes. The other was a **seed suppression**: `abilityOriginIsMarkedImmunity` told
`seedNonStatRecordFields` to leave `magicImmunity` and `missileImmunity` at `false` however
template-capable they were, because `immunities:*:marked` read the *merged* card map and would
otherwise have restated a bit the seed had already hoisted. That second job is what F244.3b's
"Option C" was, and it is what made the two keys the only `ABILITY_DEFS` calc keys F252.3 could not
seed from the innate half.

Both jobs came apart cleanly. `markedImmunitySteps` takes `cardMarkedAbilities` (the channel F252.3
built for `buffs:invisibility:cast`), the seed's branch is deleted, and `MARKED_IMMUNITY_ORIGIN` and
`abilityOriginIsMarkedImmunity` are gone. **The seed now has no exception at all**: `template` row
present means seeded, absent means not, for all 48 keys.

Three things that had to be checked rather than assumed:

- **The rank moves for an innate-only unit** — the bit lands at `template` instead of `immunities`.
  Nothing reads either key off the record in between: the only `training`-phase toucher is
  `training:lavaSmelter:missileImmunity`, which sets and does not read, and `d:fortification`'s
  already-shielded arm is three phases later. `curseRefusedByImmunity` reads `magicImmunity` at
  `debuffs` rank, after both.
- **`applySanctaBasilicaGrant` grants a High Men Paladin `magicImmunity`.** It is a pre-sequence
  transform, so before this change the grant reached the record through the step (which read the
  post-transform map); now it rides the seed's `transformWrote` arm at `template` rank. Same value,
  and the curse-refusal matrix still passes on it. **This makes `magicImmunity` a second member of
  the `lucky` F244-family debt** F252.3 flagged: an origin row filed `training` with a `transform:`
  producer whose write is carried by the `template` seed. Same repair, same subtask if it is filed.
- **`derivation_equivalence` is blind to this change by construction**, for the third subtask
  running: it builds merged `abilities` inputs and `splitAbilityCalcValuesBySource` puts a
  dual-source key in *both* halves, so an innate-only card is unreachable from it. The card-path
  probe is what speaks.

**The two steps' provenance gap was overstated, and the review caught it.** The old text said no
supported source reconstructs "a cast **or a building**" writing either immunity onto the permanent
record. A building demonstrably does, in Warlord, at creation time:
`CreateUnit.CAS~"SETSTAT(U,AMagicImmunity,1,1)"` for Sancta Basilica's Paladins and
`CreateUnit.CAS~"SETSTAT(U,AMissileImmunity,ABase,1)"` for the Lava Smelter mithril/crysx pair —
both already positioned elsewhere, at `training` rank. The real gap is the **marked controls'** own
writers (the Magic Immunity and Guardian Wind casts, and Hillfort), and with them the `immunities`
rank, which is the calculator's ordering ruling rather than a read. Both gap texts now say that.
Note for the next author: the UNVERIFIED comment grammar is `gap=([^;]+)`, so a semicolon inside the
gap text fails the provenance audit with "malformed UNVERIFIED comment"; and a new
`CreateUnit.CAS:<line>` citation fails the CAS audit's deprecated-line ceiling — use a text anchor.

`MARKED_IMMUNITY_FLAGS` in `stats_identity.js` was dead — declared, never read — and went with the
change. The two `statStep` calls stay written out rather than looped, because each carries its own
`PROVENANCE[...]` anchor and the audit reads those literally.

## 2026-09-07 — F252.3: the seed reads the innate half

`seedNonStatRecordFields` used to seed template-origin keys from `effectiveAbilities`, the merged
map after the pre-sequence transforms. It now takes four arguments and seeds from
`innateAbilities`, with the effective/supplied pair kept only so the transform-write guard can
still see a transform's write.

**The second half of the row was empty, and that is worth recording so nobody hunts for it again.**
"Any innate key with no `template` origin becomes a positioned `template` step" has zero members:
all 48 `ABILITY_DEFS` calc keys already carry a `template` row covering *exactly* the versions the
ability control offers them, and no key carries a template row without an ability control. Measured
both directions over `abilityUiDefs()` x `ENGINE_VERSIONS`. `ability_origins.js` check 4 now asserts
it both ways, and its template-row scope narrowed from the union of both control sources to the
**ability** control's scope alone — the two coincide today, so the narrowing costs nothing and
refuses the wrong widening later (an enchantment control reaching a new version is a cast, and a
cast takes a positioned write, not a wider template row).

**What the change actually moved was one key.** Cross the seeded-key list with the nine dual-source
keys and you get three: `magicImmunity`, `missileImmunity` and `invisibility`. The first two are
`immunities`-origin and were already seeded `false`, so only `invisibility` had its *cast* riding
the template seed. It got `buffs:invisibility:cast` in all five versions. That step reads the
**marked half** rather than the merged card map, which the other six `permanentCastFlagSteps` writes
still read: for those six the two maps are the same set (no `template` row, so no ability control
states them), but for a dual-source key the merged map cannot support the claim a `buffs:<key>:cast`
step makes. Caught by an assertion, not by inspection — the first draft used the merged map and an
innate-only Invisibility showed the cast step as `applied` in the execution trace.

**The guard.** A template-seeded key whose marked half changes what the seed would carry must have a
positioned marked write, or the seed halts. `abilityMarkedWriteIsPositioned` reads that off the
origin table (a row in `immunities`/`buffs`/`debuffs` whose producers are all `step:`), so there is
no hand list. The flag arm compares truthiness and the value arm compares the value, because an
enchantment control the card merely *offers* and leaves unticked projects as `false`, not absent —
comparing raw values there would have fired the guard on every ordinary card.

**Two things deliberately left.**

- The `immunities` token stands. `magicImmunity` and `missileImmunity` are still not seeded from the
  innate half; their innate control reaches the record through `immunities:*:marked`, which reads
  the merged map. Retiring the token *is* F252.4 — the token's entire meaning is the seed
  suppression, and F252.4's row already says each key's rows go back to `template` plus `buffs` with
  the step splitting to match. Doing half of it here would leave a token whose comment lies.
- `lucky` still rides the template seed from `applySanctaBasilicaGrant` / `applyPillarOfFaithGrant`.
  Its own origin row files it `training` with `transform:` producers, so under F244's rule it owes a
  positioned `training` step it does not have; the F244.3g throw misses it because that throw only
  fires for keys with **no** template row. F252.3 keeps the carry (removing it drops the grant and
  moves numbers) and the seed comment now names it. It is an F244-family debt, not an
  innate/marked one.

**Measurements.** `derivation_equivalence` 0 of 52,440 — but that tool builds merged `abilities`
inputs, so it is blind to this change by construction: `splitAbilityCalcValuesBySource` puts every
dual-source key in *both* halves, and a 0 there says only that the compatibility arm still folds.
The card-path probe is the one that speaks: 1,162 fixtures x 2 sides x 22 variants forcing the
innate/marked distinction = 51,128 cases, 0 differing, 0 throws, against a baseline tree with only
this change reverted.

## 2026-09-07 — F252.2: the dual-source ruling, and where the maximum belongs

The nine keys split 7 bool + 2 num, and the two halves want different answers.

**Booleans.** The outcome is an OR at the grant position in every case, so the input fold was right
about the value and wrong about the moment. But the OR arrives three different ways, and my first
draft flattened them — the GPT review caught it:

1. *Same field.* `if (ench & UE_GUARDIAN_WIND) bu->Attribs_1 |= USA_IMMUNITY_MISSILES`
   (`unitcalc.c` com1:0x8F51A), likewise `UE_MAGIC_IMMUNITY` (0x8F53B), `UE_IMMOLATION` (0x8F5E7),
   `UE_INVISIBILITY` (0x8F32B); modern `U.missileImmunity := True` ($0059FD93), `U.magicimmunity`
   ($0059FDED), `U.immolation` ($005A00E7), `U.fear` ($0059EA8B). The cast lives in its own
   enchantment word and sets the template's ability field. Idempotent.
2. *Distinct fields, OR'd by the reader.* DOS Cause Fear: `BU_CauseFear` tests innate
   `Attribs_2 & USA2_CAUSE_FEAR`, the battle enchantment, the item enchantment and the permanent
   unit enchantment as four disjuncts (131:0x9BB63/0x9BB82/0x9BBA1/0x9BBCE) and merges nothing. One
   calc key for these is a calculator convenience, not the record shape.
3. *A condition flag gating a normalisation.* $0059FBD0 tests `EncUndead` and rewrites race,
   Fantastic, three immunities, upkeep and healing — it derives no Undead ability bit; DOS gates the
   same on `UM_UNDEAD` (com1:0x8F4B4). So the innate Undead control means "the flag is already on
   the record", which F252.3 has to state rather than infer from a Death-race Fantastic identity.

And "never clears" is false outside the grant position: Warlord's Hierophany strip clears Missile
Immunity, Magic Immunity and Teleporting at `regionD`, which the origin table already files.

**A gap the ruling exposed.** The modern Immolation block sets `U.coldimmunity` alongside
`U.immolation` ($005A00E7), and it is gated on `EncImmolation` — the *cast* — not on the ability
field. So in CoM2/Warlord a marked Immolation grants Cold Immunity and an innate one does not. The
DOS side has no such grant at all (`unitcalc.c` com1:0x8F5E7 sets `USA2_IMMOLATION` and nothing
else). The calculator models neither: grepping `coldImmunity` finds Undead, Black Channels,
Insulation and the Marionette book grant, and no Immolation site. It is a modern-only faithfulness
gap and it is exactly the kind of thing the merged map hid, since before F252.2 there was no place
to ask which Immolation a unit had.

**Numbers.** Neither family folds two numbers on a unit. DOS keeps `battlefield_holy_bonus_max` /
`battlefield_resist_prayer_max` per controller over every battlefield unit carrying the provider bit
(`combat.c` 131:0x9AA1C, 131:0x9AA70) and the recompute adds the winner once (`unitcalc.c`
131:0x900C5). Modern `BuildAuraTable` gates on the calculated field but reads
`BaseUnits[i].HolyBonus`, and `AddtoAuraTable` retains only the higher value per owner/tile/type;
the region-`e` pass applies the survivor. Note the provider is on its own tile, so its own value is
one of the candidates — which is exactly why "provided" is not a bonus the unit gives itself but a
candidate in the maximum it receives.

**The measurement that settled the generalisation.** 218 defs, 202 calc keys; `holyBonus` and
`resistanceToAll` are the only calc keys any two defs name with a numeric type. The seven multi-def
keys inside one source (`missileImmunity`, `flameBlade`, `landLinking`, `discipline`, `destiny`,
`mislead`, `blazingEyes`) are all bool or select. So the numeric contending arm had exactly two users
and now has none. It halts instead.

The review also caught two implementation slips worth remembering as a pattern: I had put the
maximum in the *closure* rather than in the step body ("at position" has to mean inside `apply`),
and I had reached for `parseInt(x) || 0` / `Math.max(0, x)` as "normalisation" — which is exactly the
silent repair fail-loud forbids (1.5 became 1, `"3oops"` became 3, `-1` became 0). Both fixed: the
candidates are validated as integers or absent, and `maxCandidate()` runs inside each `apply`.

`holyBonus`/`resistanceToAll` were never seeded record fields (`SEEDED_NON_STAT_KEYS` does not list
them) and nothing outside the two `getAbilityStatSteps` blocks reads them, which is why moving the
maximum from the boundary to the step moved no number: 0 of 52,440 on `derivation_equivalence` and
0 of 750 on a card-path probe over the halves.

Their origin rows were already right and I nearly filed a second one by reflex: `template`/control is
the ability def and `nonRecord`/"a stackmate provides the bonus" is the enchantment def. A received
aura value is not on this unit's record, so there is no `buffs` write to give it. F252.1's close
question 2 asked for a row; the answer is that the row exists and only needed labelling.

## 2026-09-07 — F252.1: the two ability halves, and the DOS byte's received field

The boundary. `deriveUnitStats` now takes `innateAbilities` (`ABILITY_DEFS` — built with) and
`markedAbilities` (`ENCHANTMENT_DEFS` — the card marks) and puts them back together with
`mergeAbilitySourceHalves` (`ability_gating.js`). The card produces genuine halves; a control-free
probe still hands the merged `abilities` map and `splitAbilityCalcValuesBySource` derives the halves
from the def lists.

Why split-then-merge is value-preserving, checked arm by arm. `abilityUiDefs()` lists every ability
def before every enchantment def, so the old single fold *is* innate-then-marked. Per
`mergeAbilityCalcValue` arm: `bool` ORs (associative); the numeric default is `Math.max`
(associative); `select` keeps the last non-default, which the marked half already holds if any;
`numcheck` keeps the last non-null, same argument; `signed` takes the last write, which is the
marked half's when it has one. `ABILITY_DEFS` (48) uses only `bool`, `num` and `numcheck` and no
`signed`, and the nine dual-source calc keys agree on type across the two lists, so putting a dual
key in *both* halves of a derived split is `merge(def, v, v) === v` in every case.

The DOS byte. `dosSpecialAbilityValues` used to take a `received` value per consumer and fold it in.
Provided-against-received *is* the innate/marked split, so the byte now states the provided side
alone. That deleted `cardStateDosReceivedValue`, the `withReceived` parameter (the matrix already
passed `false`) and the `received` consumer field — three fewer places holding one rule.

What the acceptance numbers do and do not cover. `derivation_equivalence` builds merged-`abilities`
inputs, so its 0-of-52,440 measures the split-then-merge arm and nothing of the card path. The card
path needed its own probe: 1,162 fixtures × both sides × 13 forced DOS-byte/received variants =
30,212 digests, 0 differing. Anyone repeating this kind of refactor should assume the digest is
blind to `card_state.js` and build the second probe.

The matrix still diverges. Both matrix paths combine the roster's innate map and the applied
enchantments by plain override, where the card contends them. Reachable: Warlord Seraph has innate
Holy Bonus 4, so a matrix "Received holy bonus" of 1 computes 1 there and 4 on the card. F252.1 left
it alone deliberately — F269.2 makes `buildMatrixUnitStats` the card's own path.

Census of the marked half by target phase (163 calc keys an enchantment def writes): `immunities` 2,
`buffs` 49, `debuffs` 13, no permanent-record write 99. The F252.4/F252.5/F252.6 partition is
therefore 2 / 49 / 13. `holyBonus` and `resistanceToAll` have no `buffs` row at all — their marked
def is the *received* value, filed `template`+`nonRecord` — so F252.2's ruling, not F252.5, is where
they land.

## 2026-09-07 — One fixture for modern Haste + Cause Fear, and what it measured

`hasteIndependentFearSampleCoM2` (`Calculator/presets_ranged_and_haste.js`), the fixture F268.5
put to the user: CoM2 1.05.11, a two-figure Hasted attacker (atk 1, res 8, hitChance 70) against a
one-figure Cause Fear defender (res 8, hp 10). `fearFailProb` gives the CoM builds a -3 save
modifier, so res 8 is an effective 5 and each figure is feared at 0.5; the strikes deal exactly 1
each, so the total is the unfeared-figure count. Mean 2.000, spread 1.000.

**CoM2 rather than Warlord** because the sampling sits behind `isCoM2 = version.startsWith('com2')`,
which both modern builds satisfy — measured identical numbers and an identical response to the
mutation — and all three existing modern Haste fixtures are Warlord.

**The mutation, and a correction to how F268.5 stated it.** The defect has *two* halves in
`combat_fear_and_touch.js`, not one:

- `independentModernFear = false` alone makes the second call skip fear entirely
  (`sharedDosFigures` falls back to `secondMaxFigs`): mean 2.000 -> **3.000**, spread
  1.000 -> 0.707. Caught, but by the *mean* — not the signature F268.5 described.
- Adding `sharedDosFigures = Math.max(0, secondMaxFigs - prior.fearFailures)` unconditionally is
  the real shared sample: mean **2.000 = 2.000, err 0**, spread **1.000 -> 1.414, err 0.414**.
  Exactly F268.5's prediction, and it fails **1 of 1,162** fixtures — this one.

So `[HGF-6]`'s arithmetic was right and its *mutation recipe* was under-specified. Anyone
reproducing it by flipping the one flag would have seen a moved mean and concluded the spread was
not load-bearing.

**`[HGF-6]` cannot be retired.** Only half of it is now corpus-covered. Under
`firstStrike = true` the pair resolves through `applyFsBlockHasteWithHealing`
(`combat_state.js`), where the two strikes are separate phase objects each drawing their own fear
in `buildMeleePhase` — the mutation above leaves it at 1.000 in both modern versions. That is a
second implementation of the same claim, and closing it would need a second fixture
(`firstStrike: true`), which is a corpus-growth decision for the user. `[HGF-1]`..`[HGF-5]`
(the gaze repeats) remain unreached: no fixture pairs modern Haste with a gaze.

Note the coupled sibling `applyFsBlockHasteCoupledWithHealing` *does* share one `k` across both
strikes by design (`coupleKa` / CoM1); the modern non-coupled branch is the one under test here.


## 2026-09-06 — F268.6: the two commands, and what the suite actually costs now

`npm test` is the Node default (`cas-citations` → `provenance` → `preset-checks` →
`node-unit-checks`, cheapest first), `npm run test:ui` is Playwright, `npm run test:all` is both.
Which one a task runs is stated in `TESTS.md`; the same rule is proposed for `CLAUDE.md`.

**Measured alone, idle machine, this laptop.** Node default **110.4s** — cas 1.4, provenance
3.9 + 3.9, preset-checks 9.8, node-unit-checks 91.4. UI suite **393s** for 137 tests. Before this
row a non-UI task ran the old `npm test` (preset-checks + Playwright) *plus* the three Node suites
separately: ~500s, of which ~390s was the browser. The default is **4.5x faster**, and that is the
item's whole delivery.

**The suite did not get faster; it got split.** The 2026-09-05 entry measured 144 tests at 196.5s.
Today's 137 tests take 393s. F268 removed 36 tests and added one, so it is not the cause — F260's
four two-path suites arrived in between (`preset-applier-f260.6` ~100s,
`preset-equivalence-gate-f260.8` ~65s, `card-state-writer-f260.7` ~20s,
`roster-card-state-f260.4`), each walking 1,161 fixtures or a whole roster through the real page.
Those are precisely the suites that cannot move to Node, since comparing the browser against Node
needs both. **Worth stating plainly: F268 made the default cheap by not running the expensive
thing, not by making the expensive thing cheaper.** If a UI task's 6.5 minutes becomes the
complaint, the target is those four, not the 25 specs around them.

**The item's arithmetic, counted rather than netted** (the first draft of this entry netted it and
the review caught three errors). The 12 deleted spec files held **39** tests; F268 added **3**
(`exorcise-f43-matrix`, plus one test each in `presets.spec.js` for the spreads and the category
pairs); 173 → 137 is the net −36. Spec files 36 → 29 (−12, +1, +4 of F260's). Node 29,664 →
30,055, **+391 for the item** (the +138 is F268.5's share alone), in **five** new
`tools/unit_checks/` files of which F268.4 deleted two. Corpus comparisons 2,306 → 4,612 plus
23,220 new category comparisons: **+25,526**, not the ~27,800 that is the combined total. So: fewer
tests, more assertions — the shape the item wanted, since the growth sits inside families that
already existed and inside a fixture format that costs no measurable wall clock (a whole-corpus run
with the second moment stubbed out timed no faster).

**The finding worth keeping from this row, from its GPT review.** The premise underneath the whole
item — *core sources load headlessly, so Node can carry them* — is true of Node and false of the
matrix worker. Node loads the whole manifest; the worker loads only the nine `data-worker` sources.
Relocating `convolveDists` from `engine.js` to `data.js` is a core-to-core refactor that moves no
number, passes all 30,055 Node assertions, all 1,161 fixtures, provenance and the CAS audit, and
makes the worker throw `ReferenceError: convolveDists is not defined`. The only surviving guard is
`chaos-conjunction-f39`'s worker-boundary test, in Playwright. So the boundary in `TESTS.md` names
manifest and file-scope changes explicitly — a prose mitigation for a mechanical gap. **A Node
check that loads the nine worker sources alone and calls the matrix handler would close it, and
does not exist.** (Closed 2026-09-07 by F269.1: `tools/unit_checks/worker_boundary.js`. The
`TESTS.md` sentence this describes was already gone by then, dropped in F268's own rewrite.)

## 2026-09-06 - F268.3: a second moment for the preset corpus

`expected` blocks now state four numbers, not two: `sdDmgToA` / `sdDmgToB` beside the means. The
useful findings, none of which is a reason on its own - re-verify against the code.

**The evidence the later rows were filed on.** A mean-preserving perturbation of `convolveDists`
(1% of each interior cell's mass moved symmetrically outwards; the first moment is unchanged by
construction) fails **330** of 1,161 fixtures. Of those 330, **313** have both means *exactly* on
their expectations and **317** have both means inside tolerance, so only **13** are reachable by a
mean at all. The GPT reviewer reproduced it from the description and got the same 330 and the same
313. F268.4 and F268.5 judge deletions against that.

**What two moments cannot reach, which matters more to the disposition rows than what they can.**
The reviewer's counter-examples, all confirmed: `[0.25,0.25,0.25,0.25]` and `[0.2,0.4,0.1,0.3]`
both render mean 1.500 and spread 1.118, so the corpus cannot separate them; and
`[0.999999,0.000001]` renders 0.000/0.001, which passes against a stated 0.000/0.000, so a zero
spread means "deterministic to three decimals", not "deterministic". A claim needing skew,
multimodality or the joint across the two sides is a claim this corpus cannot carry, and F268's own
rule for that case is to report it rather than design around it.

**433 of 2,306 spreads are non-zero.** The other 1,873 say a side is deterministic to three
decimals, which is a real claim - it fails the moment a wrong implementation introduces variance
where the engine has none (the M1 sweep's first two hits were exactly that, `sdToB` 0 -> 0.1).

**Where the two oracles could still have drifted, and what closed it.** The comparison is
deliberately restated in each runner (F260's design, pinned by literal self-checks). What is *not*
restated is the reading of the `expected` block: `presetExpectation` in `Calculator/presets.js` is
one shipped function both call, because the block's shape is the half a new field silently changes
in one place and not the other. Same reasoning for `distributionStdDev` in `Calculator/engine.js` -
one function, called by `renderDistPanel` and by the Node evaluation.

**Pairing was not enough on its own, and the review is what found that.** The rule stops half a
side being deleted; it does not stop a *whole* side going. Removing `dmgToA` and `sdDmgToA`
together took the corpus from 4,612 comparisons to 4,610 and reported a pass, because every count
in the tree was derived from the very expectations that had been deleted. The fix is to pin the
corpus's shape independently of the fixtures: every fixture states the defender side, and at most
16 omit the attacker side. Both live in `preset_checks`' `report`. The lesson generalises past this
row - a vacuity guard computed from the thing it is guarding is not a guard.

**The mandatory pairing is the other half of the anti-vacuity device.** A side stating a mean without its spread
halts every runner. Without that, F260.9's "an `expected` block with no numbers is a passing check"
comes straight back one field down: deleting 1,161 `sdDmgToB` lines would have halved the
comparisons and left a green run. Both runners now report the comparison count (4,612), and
`presets.spec.js` recomputes the expected count from the corpus in its own `page.evaluate` so the
number answers to something other than itself.

**`data-sd` on the `.avg` span.** The page had no rendered spread to read, and the alternatives were
worse: a module-level `lastCombatResult` can go stale against the panel the mean was read from, and
rendering a visible sigma is a UI change nobody asked for in a testability row. The attribute is on
the *same element* the mean's text comes from, so the two moments provably describe one panel of one
render. Removing it halts `runTests` rather than comparing NaN (probed).

**Timing.** `preset_checks` took 24-30s here against the 8.5s F260.9 recorded. It is not the second
moment: a whole-corpus run with `distributionStdDev` stubbed out timed *no faster* (30.5s), 100
iterations of both spreads cost 2ms, and `hasteComplexThrownDefenderGaze160` alone spent 13.3s
inside `resolveCombat`. The wall clock is that one fixture. Machine-of-the-day, or tree drift since
F260.9 - not established which, and worth knowing before F268.6 makes this the default `npm test`.

**A duplication to surface, not fix.** `expectedDamage` (`combat_fear_and_touch.js:708`) and
`distExpectedValue` (`ui_matrix.js:49`) are the same four-line mean over a distribution, in two
files. A third copy inside `MATRIX_WORKER_HANDLER` (`ui_matrix.js:305`) is legitimate - a worker
blob has no access to the page's scope. `distributionStdDev` deliberately did not become a fourth
of anything, but it also did not merge the existing two; that is someone's call, not this row's.
(Merged 2026-09-07 by F269.3: `expectedDamage` is `engine.js`'s, and only the worker blob's copy
survives.)

## 2026-09-06 — F268.1: the Node home for migrated browser regressions

`tools/unit_checks/` already was the home — one file per check family, each exporting a
`run*Checks(ctx)` the entry point calls. F268.1 did not invent a place; it decided what a
*migrated* family owes that a native one does not, and the answer is an identity of its own.

Shape the six later rows copy:

1. One file per migrated spec, named for the spec (`phase_order_f29.js`,
   `mechanical_expert_f196.js`). Not one collecting file: seven rows would put ~700 lines of
   unrelated probes in one place, lose the 1:1 spec→family mapping the parity accounting depends
   on, and give six sequential subtasks one file to conflict over.
2. A `MIGRATED_SUITES` registry in `tools/node_unit_checks.js` keyed by the suite's `TESTS.md`
   name, plus `--only <name>`. This is what makes the anchor survive: a migrated suite whose only
   command is `node tools/node_unit_checks.js` has been absorbed into that entry's `scaffolding`
   tag, and its own `regression` tag stops meaning anything runnable. `--only` keeps the
   `TESTS.md` section honest.
3. The migrated spec's own probe builder is carried over **verbatim**, not rebased onto
   `baseUnitInput`. F29's builder differs from the shared one in `atk`, `hp`, `res` and every
   to-hit field — exactly the fields F29 is about. Rebasing would have changed the inputs while
   the assertions stayed still, which is the silent weakening the item exists to prevent.
4. Parity is stated per assertion, not in aggregate: each check carries an `[F29-N]` / `[F196-N]`
   marker, and the assertion total moved by exactly the expect count (29,664 → 29,690 = +20 +6).
   Counting equal is not the same as claiming equal — see the review notes below.

**The GPT review was worth more than the migration.** It built working counter-examples against
three assertion substitutions I had taken for equivalent, and each one is a trap the later rows
would have copied:

- `assertClose(x, 2, msg, 1e-12)` is *not* `expect(x).toBeCloseTo(2, 12)`. The matcher's predicate
  is `|d| < 10**-precision / 2`, i.e. `< 5e-13`, strict; `assertClose` accepts `<= 1e-12`. Worse,
  `Math.abs(NaN - e) > eps` is false, so `assertClose` accepts `NaN` outright. A Lightning Breath
  distribution of `[1 - 7.5e-13, 7.5e-13]` and one of `[NaN]` both failed the retired spec and
  passed my first migration.
- `assertSameKeyList` compares `join(', ')`, which erases element type. Replacing a phase label
  string with a singleton array holding that string passed the whole new family.
- `String(label).includes('Melee')` coerces the receiver, so `['Wrong Melee']` passed where
  `toContain('Melee')` failed.

`tools/unit_checks/assertions.js` now carries `assertCloseToPrecision`, `assertStrictArrayEqual`
and `assertStringContains`, each documented with the counter-example that forced it. **A migrated
family uses these, not the nearest-looking general helper.** Note that `assertClose`'s `NaN` hole
is repo-wide and older than F268 — untouched here, and worth its own item.

The review also broke my `expectNoConsoleErrors` reasoning. `openCalculator` installs its
listeners before navigating and leaves them installed, so the tail caught errors raised inside the
spec's own `page.evaluate` — not only page-load ones. A `console.error` on the path of F29's
synthetic one-HP breath attacker against its retaliation-gaze defender is reachable by nothing
else in the tree; `roster-smoke` does not build that matchup. So the tail migrated rather than
being dropped: `assertNoConsoleErrors(ctx, label, body)` swaps the `vm` context's `console` for a
recorder around the body and asserts nothing was recorded. Only `error` is captured, because
Playwright's `msg.type() === 'error'` is `console.error` alone. One per retired *test*, which is
why F29 has two: parity is 20 and 6, not 18 and 5.

And it found a fail-loud hole in my own argument parsing: `--only phase-order-f29 --only bogus`
exited green having run one suite, because `indexOf` validates only the first occurrence. Every
argument is now consumed and checked.

One more thing worth knowing before the later rows move a spec carrying CAS citations:
`tools/cas_citation_audit.js` reaches into `tools/`, and it failed the new F196 file for a
`!NOTGOBLINCOUNT!+12` offset whose statement quote I had wrapped onto the next line. The quote
must sit on the citation's own line, however long that makes it.

Mutation probes, run before the reviewer and restored byte-identically: reordering
`combat_phases.js:492` `['lightningBreath', 'fireBreath', 'thrown']` fails old spec and new family
at the same opening-order assertion; deleting "Klackon" from the `mechanicalExpert` tooltip fails
both at the same naming assertion.

## 2026-09-06 — F260.10: the browser preset suite becomes a 146-fixture control-path sample

`tests/presets.spec.js` no longer drives 1,161 fixtures. **42.1 s -> 13.4 s** (236 fixtures; 11.1 s for
the sample leg, 0.7 s for the drawer contract), measured alone. The numeric run is `tools/preset_checks.js`,
which `npm test` now runs first so the authority is in what a routine run executes.

**The sample is derived, not listed.** `tools/preset_control_path_sample.js` gives every fixture a
token set — version, fixture file, each field and enumerated value it states, the kinds of value its
ability rows hold, and the magnitude bucket of each expected mean — and greedily covers the
vocabulary. 236 fixtures over 876 tokens, all five versions, all seven fixture files. A hardcoded
list would go stale in the one direction that still looks green; this one grows when a fixture
states a control nothing else states, and halts when a token cannot be covered.

**The argument for a sample was wrong as first written, and the GPT review broke it.** The claim
had been: gate (inputs, all 1,161) + `preset_checks` (numbers, all 1,161) + both realms running the
same sources ⟹ the browser-only residue is `render(mean) -> text -> parseFloat`, a function of one
number. It is not. Everything the page does *after* building the input is browser-only —
`readUnitStats` handing it to `deriveUnitStats`, `recalculate` wiring the combat arguments,
`resolveCombat`, and `renderDistPanel` computing the mean itself. The reviewer's counter-example:
forcing `abilities.longRange = false` inside `readUnitStats` moves `longRangeMissile` 0.900 -> 0.700
and `longRangeBoulder` 0.900 -> 0.800, with every field of every derivation input still matching and
neither fixture sampled. The old whole-corpus browser run caught it; the arrangement as first
proposed did not.

**The fix cost nothing, which is the interesting part.** The gate's corpus leg already runs the full
`applyPreset` 1,161 times, and `applyPreset` recalculates — so the rendered mean is sitting in the
DOM when the leg reads the card. It now reads `.dist-header .avg` where `runTests` reads it and
compares to the same `expected` block: 2,306 comparisons, and the leg went 43.0 s -> 42.5 s, inside
the noise. **The page's numbers never left the browser.** What `presets.spec.js` gave up is the
*second* browser pass over them, not the only one.

**Measured, not assumed:** a token vocabulary scoping every ability key *per version* selects
**531** fixtures — half the corpus, and most of that is coverage the gate already has field by
field. Dropping the version scope from the row tokens while keeping the row *name* gives **236**;
dropping the row name entirely gave 146 but made `abilities.longRange` indistinguishable from any
other boolean, which is how both Long Range fixtures came to be unsampled.

**The five homes for "presets are browser-bound" are now one.** `TESTS.md` gained a *The preset
corpus* section stating which suite carries which claim; `tools/node_unit_checks.js`,
`Calculator/presets.js`, `tools/calculator_sources.js` and `tests/presets.spec.js` point at it
instead of restating it. The prohibition on reconstructing the translation stays where it belongs,
in `node_unit_checks.js`, because it is a rule about that file.

**`defaultSelectedVersion` has one home.** Moved to `tools/calculator_sources.js`, which already
owns reading `index.html`; `tools/unit_checks/preset_applier.js`'s hardcoded `'mom_1.31'` is gone.
Probe P6 shows the constant is **inert for `preset_checks` on the shipped corpus** — 857 fixtures
state their own version and the other 304 resolve through `TEST_TREE`, so the fallback is never
reached — and probe P6b shows the gate spec catches a wrong value. A third reader of the same
`<select>` remains: `tests/helpers.js`, for the version *list*, which is a different fact.

**The terminus moved once and is worth knowing where it is.** Every guard inside
`controlPathSample` runs *before* it returns, so trimming the returned array at the return statement
escaped all of them: `names: sampleNames.slice(0, 1)` reported five versions, seven files and a
1,161 corpus while returning one fixture (probe R2, the reviewer's). The selector now returns
per-name `meta` and `tests/presets.spec.js` recomputes the spread from the names it actually got.
Deleting the selector's own spread guard still survives (probe P8) — the usual terminus, one level
further out than it was.

**Sixteen mutation probes across two sweeps, 15 caught.** The five from the review (R1-R5) are all
caught. Target text verified present exactly once before each sweep; tree md5-verified
byte-identical after each.

## 2026-09-06 — F260.9: the corpus runs in Node in 10 s, and a `vm` context costs 5.5x

`tools/preset_checks.js` evaluates all 1,161 shipped fixtures through
`presetToCardState` → `cardStateToDerivationInput` → `deriveUnitStats` → `resolveCombat` and checks
the same `expected` blocks the browser's `runTests()` checks, at the same 0.002 tolerance. All
1,161 pass. **10 s** on 8 cores against the browser spec's 42.1 s, measured alone.

**The measurement worth keeping: a `vm` context is 5.5x slower than the realm's own global.**
Same sources, same corpus, same thread — `vm.runInContext` 116.9 s, `vm.runInThisContext` 21.3 s.
It is not `setStatStepDebug` and not `riderChains`: the four cells of that 2x2 are 116.9 / 124.9 /
115.1 / 133.1 s, all inside the noise of each other. The gap concentrates where the work is —
`hasteComplexThrownDefenderGaze160` alone is 59.1 s in a context and 7.6 s in the realm. Property
lookups on a context's global proxy do not stay on V8's fast path, and the derivation is little
else. `node_unit_checks.js` pays this today (~85 s, every suite in a `vm` context); nobody has
measured what it would cost in a worker's own global, and that is a real item, not a micro-tuning
one. So the worker loader (`loadPresetSourcesIntoRealm`) runs the manifest's sources into the
worker's global, where a `worker_threads` isolate already provides the separation a context was
standing in for.

Second measurement: **four fixtures are the corpus.** 7.6 + 4.8 + 1.1 + 1.0 s of a 21.3 s serial
total; the other 1,157 come to ~7 s. So the parallel floor is one fixture, not one core — past
four workers the wall clock barely moves, and static sharding would be actively bad because two
heavy fixtures can land in one shard. The queue hands out one fixture at a time instead.

Third: **F260.8's licence to parallelise re-checked on the numbers, not the inputs.**
`--compare-chained` walks the corpus independently and then chained, in one realm, and compares the
two damage averages fixture by fixture: **0 of 1,161 differ.** Blunter than the gate's claim rather
than stronger — rounding to three decimals can absorb a small input difference — but it is the
property the split actually needs, stated where the split is made. `--compare-base` is the same
shape for the other claim `presetDefaultCardState` rests on: the applier's default card against the
page's own (Hell Hounds and War Bears), also 0 of 1,161. Nothing measured that pair before; F260.8's
test 2 hands the page's card to both of its walks.

**A survivor verdict the GPT review overturned, and it is the interesting one.** Dropping the
TEST_TREE version map survived the sweep, and the census above (857 fixtures state their own
version, the other 304 all map to `mom_1.31`, which is also the fallback) made that look like the
map being inert. It is not. The browser's fallback is the *currently selected* version, not a
constant, and it chains — so without the map the 19th fixture, `thrownBasic`, inherits CoM2 from
`distPenaltyCoM2_16` and halts on the modern record. Independent evaluation hands every fixture the
start version and cannot see it. That is the one thing the parallel model covers less of than the
page, and `--chained` is where it comes back.

**Five homes for "presets are browser-bound", not the two `TASKS.md` names.** Found while lifting
the prohibition: `tools/node_unit_checks.js`'s header, `TESTS.md`'s `node-unit-checks` entry,
`Calculator/presets.js`'s header, `tools/calculator_sources.js`'s `FIXTURE_SOURCE` comment, and
`tests/presets.spec.js`'s header. The first four were made true here; the fifth is still true of
that spec and is F260.10's. Whether the claim should have one home at all is F260.10's question,
and the answer is probably `TESTS.md` with the code comments pointing at it.

`presetDefaultCardState`'s "the state a fresh page has" is corrected in all three places it was
stated (F260.8's finding 1, documentation only). It matters more than it did: the Node runner is
the first caller that actually takes the default `base`.

## 2026-09-06 — F260.8, the equivalence gate

The row's stated shape ("every preset through both paths, derivation inputs compared field by
field") had partly degenerated: since F260.7 the page *is* the pure path, so a page-versus-pure
comparison inside the browser is a comparison of a thing with itself through the writer, and
`preset-applier-f260.6.spec.js` already makes it. The gate was built as headless-versus-page
instead — the Node-built derivation input against the browser-built one — which is what F260.9 and
F260.10 need and what no suite made.

**A fresh page does not hold `presetDefaultCardState`.** `resetCalculatorState` (`ui_state.js`)
writes those defaults and then runs `selectDefaultUnit`, so a fresh page and the Reset button both
leave Hell Hounds and War Bears selected. The function's own comment and `presetToCardState`'s
`base` documentation both say otherwise. Nothing depends on it today — every page caller passes its
own `base` — but a control-free caller that takes the default starts from a card no page ever has.
The gate therefore hands the page's own starting card in.

**Independent evaluation is not the same run as the page's.** Applied over the starting card rather
than over the previous fixture's finished one, 138 of the 1,161 shipped fixtures end on a different
card state. All of it is `modernAttacks` on a custom side under a DOS version, which
`cardStateToDerivationInput` nulls off those versions — so no difference reaches a derivation input
and a parallel Node evaluator computes the same numbers. That is the fact F260.9 needs, and the
gate asserts it rather than assuming it.

**Two censuses, both measured from what the gate applies.** Over the shipped corpus alone, 169
card-state and globals fields hold one single value — the `chaosConjunction` hazard, at scale. The
saturating fixtures cut that to four, all `null` by construction. Varying each field turned out not
to be enough: the GPT review found `magitekScience` and `xenopsychology` carrying the *same vector*
of values in every case, so a writer sending one row into the other was invisible. The fixtures now
give every ability row and every card scalar its own vector, which needs nine variants per version
rather than two — a version-gated row is only free to move in the version that offers it. 24 groups
of fields still move together, and all 24 are projections of one control.

**The page takes about 65 s to render a card with every ability on**, against 414 ms for the same
combat in Node with rider chains asked for. That is why the saturating fixtures take
`applyPreset`'s body without its final `recalculate()`. Not investigated further; it is rendering
cost, not combat cost, and no shipped fixture comes near it.

The saturated fixtures cannot state `rangedCheck` under Warlord: with every ability on, side a's
derived Ranged strength is zero there, and `assertPresetRangedMode` halts on a tick that would not
survive the page's own withdrawal. The generator applies each fixture once and drops the tick where
that happens, in Node, before the fixture is shipped to the page — so both realms state the same
thing.

## 2026-09-05 — F260.7: `applyPreset` becomes the pure applier plus a control writer

`applyPreset` (`Calculator/ui_state.js`) no longer decides anything. It calls
`presetToCardState` with the card as `base`, runs `onVersionChange` for its page work, and then
writes: per side the roster/custom selection, `writeCardStateToControls`, `refreshUnitLockDom`,
`syncUnitDisplay`; then `writeGlobalsToControls`, `refreshAbilityFieldVisibility`, `recalculate`.
The Test Cases drawer is unchanged for the user (the F260 user ruling).

`writeCardStateToControls` (`ui_card.js`) replaces `writeRosterCardState` and is written as the
deliberate inverse of `collectCardState`, so `applyUnit` uses it too — one writer, not two. It
also writes the two facts the reader takes from the page's JS maps, `unitIdentity[prefix]` and
`unitBaseStats[prefix].generic`, because without them the round trip loses the display name, the
template ids and the roster flag.

Three things worth remembering:

- **The stored identity record is not the card state's identity.** Writing the card identity
  straight into `unitIdentity[prefix]` dropped its `version` field, which
  `tests/identity.spec.js` and `tests/identity-r8.4.spec.js` read. `setCardStateIdentityRecord`
  rebuilds the record through `createUnitIdentity({ ...identity, version })`, which is what both
  existing producers (`rosterStoredIdentity`, `setCustomUnitIdentity`) produce.
- **Ordering: the loadout reset must not run after the fixture's own level.** `updateUnitLock`
  mixes value writes into its DOM work — its custom branch resets a locked Level or Weapon — and
  the pure applier already applied that reset *before* re-applying the fixture's own. So the
  value-free half was split out as `refreshUnitLockDom` and `applyPreset` calls that;
  `updateUnitLock` now calls it too, which is where its `clearUnitInnateLocks`/`markUnitInnateLocks`
  pair moved from.
- **The Golem undo buffer.** The writer replaces the identity record, so `_preGolemElemArmor` does
  not survive a preset. That is the F260.6 review's finding 3 (a stale buffer overwriting a
  fixture's stated `elemArmor`) ceasing to happen on the preset path. No shipped fixture names a
  special unit, so no number moves. The hidden `IdentityPreGolemElemArmor` control is still not
  cleared with it — pre-existing, and only reachable by hand.

**The GPT review found two defects, both in the Golem undo buffer, and both of them mine.** The
buffer (`_preGolemElemArmor` on the identity record, plus the hidden `IdentityPreGolemElemArmor`
control) is page state that a whole-card write has to *state*, not inherit — which is what
`setCardStateGolemMemory` now does. Unifying `writeRosterCardState` into `writeCardStateToControls`
made the writer write the enchantment rows, and `applyRosterUnit` states `elemArmor:
'resistElements'` for a Golem record, so selecting a roster Golem remembered the derived value
instead of the user's own and destroyed what it exists to restore. Separately, replacing the
identity record dropped the property while leaving the hidden control set, and
`updateSpecialUnitDerivedEffects` prefers the hidden control — so a later Golem selection restored a
value belonging to an identity the card no longer had. Neither is visible to a round trip or a
corpus walk, because the buffer is not card state; `tests/card-state-writer-f260.7.spec.js` now
drives both sequences directly.

The generalisable lesson, and it is the same one as probe M9: **a green suite says nothing about a
field no fixture and no record ever moves off its default.** M9 dropped `chaosConjunction` from the
globals writer and the 1,161-fixture walk compared `false` against `false` every time. The reviewer
then ran the same census over the card writer and named `hitMelee` and sixteen ability keys in the
same position. Both are closed by writing *varied* values rather than data-derived ones.

Also folded in: the global-enchantment clearing had three statements (F260.3 question 2, F260.6's
surfaced note). `GLOBAL_ENCHANTMENT_CONTROL_IDS` (`ability_gating.js`) names the four ids,
`updateGlobalEnchantmentVisibility` is the one DOM home (class, `disabled`, and the clearing taken
from `applyGlobalVersionGating`), `updateTypeVisibility` calls it, and the three now-dominated call
sites in `ui_state.js` are gone. `chaosConjunction` consequently gains the `disabled` treatment the
other three already had, on a row that is `version-hidden` at the same moment.

## 2026-09-05 — F260.6: the preset applier becomes pure, and the two paths measurably agree

`presetToCardState(name, preset, options)` (`Calculator/card_state.js`, `data-scope="core"`)
returns both sides' card states and the globals object for a fixture, with no DOM anywhere. It runs
`applyPreset`'s own order — version, clear, unit, the roster-side enchantment overlay, identity,
loadout fixups, globals tail, Golem derive, version gating, then the two asserts — and the order is
load-bearing: `assertPresetRangedMode` reads side a's *derived* record, so it can only run once
everything else is finished.

The claim was measured rather than argued. `tests/preset-applier-f260.6.spec.js` walks the whole
1,161-fixture corpus in the browser, comparing the page's finished card states and globals against
the pure applier's field by field, with the page's own pre-preset state handed in as `base`. It
agrees on **every field of both sides and every global, for every fixture**, and the derived
records agree too. The four fields `applyPreset` never writes were given a declared exemption while
the suite was being written; it fired zero times over the corpus, so the exemption was deleted
instead of kept — a category filter that never fires is a place a future divergence would hide.

Three page inputs had to become parameters rather than reads, because core may not reach page
scope: the selected version, the TEST_TREE group-version map (`presetVersionsFromTestTree`, now a
pure fold the renderer folds into `PRESET_VERSIONS`), and the roster lookup (`loadUnitDatabase`,
passed as `roster`). The alternative — moving `loadUnitDatabase` and its `unitDatabases` cache into
core — was rejected to keep `card_state.js` free of mutable page caches.

`assertPresetRangedMode` no longer calls `readUnitStats`. It takes `held` (did the tick survive the
withdrawal) and `describeSideA` (a thunk for the failing branch's message). On the page `held` is
the checkbox as `updateTypeVisibility` left it; in the pure applier it is
`declared && hasConventionalRangedAttack(sideA)` — the same thing, because the globals tail writes
the fixture's own value immediately before the withdrawal runs. `hasConventionalRangedAttack` moved
to core for that reason.

Two moves that were not strictly required and are worth remembering: `loadoutLockState`
(`ui_abilities.js`) kept its DOM half and handed the rule to `cardStateLoadoutLocks`, because the
preset applier has to reproduce `updateUnitLock`'s level/weapon reset; and `syncModernSpecialCard`'s
mirror became `cardStateModernSpecialMirror`, which `applyRosterUnit` had already open-coded.

`unitBaseStats` is finally `{ generic }` alone. F260.4 found its stat fields dead and F260.5 left
them; they were a second copy of the roster statement that no longer answered anything. One reader
had to move with them: `tests/custom-level-f42.spec.js` read `unitBaseStats.a.atk` where it means
the roster record's melee, which it now reads off the record. Cost: `setRosterUnitRecords` no longer
calls `predefinedModernAttacks`, so the restore path (`updateUnitLock(prefix, false)`) loses that
record validation — `applyRosterUnit` still performs it at selection.

The GPT review found three reachable divergences the corpus walk could not see, and all three are
worth remembering as a pattern rather than as three bugs: **a corpus walk from a fresh card cannot
test what a preset inherits.** Every one of them lived in the fields `applyPreset` does not restate.

1. `chaosConjunction` was missing from the globals model altogether — not just from the pure
   applier, but from `collectGlobals` and `REQUIRED_GLOBAL_FIELDS` since F260.1. It is the one
   battlefield enchantment the derivation does not read (`resolveCombat` takes it as an option), so
   the list built from "what the projection needs" dropped it, and `applyGlobalVersionGating` never
   gated it. The page gated it anyway in `updateGlobalEnchantmentVisibility`, so nothing had moved.
   Both oracles omitted it, which is why both suites passed.
2. The version switch inside `applyPreset` resets a locked Level or Weapon **under the target
   version**, over the card as it stands, before the preset states either side. A fantastic side
   holding `elite` under Warlord with Spirit Link ticked loses the level when a CoM2 preset is
   applied, because CoM2's Spirit Link lifts no lock. This is now reproduced, and the Playwright
   suite gained a second walk over a *perturbed* card to keep it honest: dropping the step fails on
   `a.level`, `a.weapon`, `b.level`, `b.weapon` and on nothing else in the repository.
3. The Golem undo buffer (`_preGolemElemArmor`) survives into a *later* preset. Applying a Golem
   preset and then a non-Golem one that states `elemArmor` leaves the page holding the remembered
   pre-Golem value, because `updateSpecialUnitDerivedEffects` restores it after the fixture's own
   abilities were written and the custom path never writes them again. **Not reproduced** — the
   page is wrong there, a fixture's explicit statement overwritten by a stale buffer — and filed
   rather than copied. It does not contradict F260.5's ruling that the memory is page-only; it
   shows that the memory is a page *defect*, which is a different thing.

Two smaller ones. The `roster` callback the applier first took is gone: a callback receives the
version but nothing checks it *read* it, and a provider ignoring its argument applies the MoM Hell
Hounds record under CoM2 rules. `rosterRecordsForVersion` is core now and `loadUnitDatabase` is the
page's cache over it, so there is no provider to get wrong. And the `unitBaseStats` trim silently
removed a halt: `setRosterUnitRecords` had been reaching the roster record's projectile-vocabulary
checks by accident, through `predefinedModernAttacks` called for a stat copy that is now deleted.
The restore path is the only caller that does not also run `applyRosterUnit`, so it had lost the
check entirely. `assertRosterRecordStatable` names it and calls it on purpose. **Deleting dead
state can delete a live assertion with it** — worth checking for next time, not just "is anything
reading this?".

Assertion delta 29,353 → 29,664 is +311, all the one new `preset_applier` family, which loads the
fixture corpus and so builds its own `loadPresetContext` context.

## 2026-09-05 — F260.5: the card state carries one identity, and a preset states one without controls

`storedIdentity` + `identityControls` on the card state become a single `identity` field. The
choice between them — a stored record naming a template is a roster pick and wins, otherwise the
four editable controls state the unit — moved from *reading* the identity (`cardStateIdentity`,
which is now one `createUnitIdentity` call) to *stating* it. Three producers state one:
`rosterCardIdentity(unit, version)`, `customCardIdentity(values, version, source)` and
`presetIdentity(fixture, version, source)`, all in `Calculator/card_state.js`. The page's producer
is `cardIdentity(prefix)` (`ui_units.js`), which is also all `unitIdentityForDerivation` is now.

`presetIdentity` was a closure inside `applyPreset` (`ui_state.js`); it is core and pure now, and
it **clamps** the special-unit key. That is not cosmetic: on the DOM path a fixture naming `golem`
under a MoM version leaves the card holding `none`, because `populateSpecialUnitOptions` and
`setIdentityControls` both clamp before writing. Without the clamp in the pure translation, F260.6
would have derived a Golem where the page derives an ordinary unit — the item's stated failure
mode, and invisible to every existing suite because no preset does it. The two questions keep
their order: `specialUnitAllowed` asks `specialUnitDef` first, so an *undefined* key still halts
and only a *defined, disallowed* one clamps.

Findings worth keeping:

- **The roster clamp is inert, and now provably so.** `specialUnitForRoster` guards every answer
  with a version test at least as narrow as that key's own `versions` entry, so the roster's
  identity is the same before and after the clamp. Asserted per record per version in
  `runIdentityChecks` rather than reasoned about, because a future key with a wider roster map
  would otherwise change what a roster card derives with nothing noticing.
- **`_preGolemElemArmor` stays page-only.** It leaked onto the card state before, through
  `collectCardState`'s `{ ...unitIdentity[prefix] }` spread, and nothing read it there. It is the
  undo buffer for the one control an identity *derives*; the derived value itself is fully
  determined by `(version, specialUnit)` through `specialUnitDerivesResistElements`, which the
  card state already states. A control-free caller has no previous selection to restore, so the
  field could never be filled on that path. Dropping it deleted the last declared allowance from
  `tests/roster-card-state-f260.4.spec.js`, which now compares the identity whole.
- `unitIdentity[prefix]` (the page's module map) survives, because the persistence path reads it —
  `persistedIdentity`, `applyFullState` and the swap in `ui_state.js`. It is now upstream of the
  card state rather than beside it.
- **`unitIdentityForDerivation` had no coverage at all.** It is the matrix's only identity reader
  (`buildMatrixUnitStats`, `ui_matrix.js`); rewriting it to resolve from the controls alone left
  the full Playwright suite at 149 passed. Found by mutation, closed in
  `tests/roster-card-state-f260.4.spec.js`.
- Three behaviour changes on **malformed** input, none reachable from shipped data (the GPT review
  found the last two): a non-string `specialUnit` now halts instead of silently becoming `none`; a
  present non-string `baseRace` now halts instead of reaching the derivation as the literal
  `[object Object]` the `<select>` coerced it to; and an identity that is a `Date` or `RegExp`
  rather than a plain object now halts instead of spreading to an all-defaults unit. The
  plain-object test is `Object.prototype.toString`, not a prototype comparison, because the Node
  suites build a card state in one realm and project it in a `vm` in another.

## 2026-09-05 — F260.4: the roster statement becomes a pure card-state transform

`applyRosterUnit(state, unit, version)` (`Calculator/card_state.js`) returns the card state a
roster selection produces; `applyUnit` (`Calculator/ui_units.js`) computes it and
`writeRosterCardState` (`Calculator/ui_card.js`) writes it. Five pure helpers moved into core with
it — `predefinedUnitRtb`, `predefinedUnitRtbType`, `predefinedModernAttacks` (were `ui_matrix.js`),
`parseAbilitiesFromUnit` (was `ui_abilities.js`) and `specialUnitAllowed` (was `ui_units.js`) —
plus `abilityValueIsActive`, which moved to `ability_gating.js` because the pure DOS block asks it.

Measured, not assumed:

- `tests/roster-card-state-f260.4.spec.js` compares the two paths field by field over all 1099
  roster records of the five versions: the page's state after `applyUnit` equals
  `applyVersionGating(applyRosterUnit(before, unit, version), version, ABILITY_VERSION_GATES.card)`
  everywhere, with one declared exception (Golem's derived Elements value, F260.5's).
- **Write order matters and was preserved**: the card mirrors the modern nine-value block from the
  ability rows *between* the two DOS steps, so in a DOS version that block holds the record's
  parsed consumer values, not the shared magnitude the ability rows end up with. Mirroring it after
  the write-back instead moves the block on the 13 MoM 1.31 records whose consumers take a
  magnitude (13 in 1.60, 15 in CoM 1) — measured by making that mistake and reading the diff. Invisible to the derivation
  (`cardStateModernSpecialValues` reads it only in the modern versions), visible in the state.
- **The matrix's roster rows do not apply the DOS shared byte at all.** `buildMatrixUnitStats`
  (`ui_matrix.js`) hands `parseAbilitiesFromUnit`'s output straight to `deriveUnitStats`, so where
  the card gives Wraiths `lifeSteal: -3` from `spec_att_attrib`, the matrix gives `0`, and Great
  Wyrm's Poison Touch is 1 rather than 15. **41 records**: 13 in MoM 1.31, 13 in 1.60, 15 in CoM 1.
  Pre-existing, numbers move if fixed, so it was surfaced rather than touched.

The GPT review found three real defects, all fixed: `applyRosterUnit` did not state Golem's
derived Resist Elements (so a control-free Golem was a different unit); the new spec's oracle
omitted `rtbType`, the modern projectile, the stored identity and every innate ability but the six
DOS consumers; and `to_hit`, `to_block`, `figures` and `spec_att_attrib` were unvalidated. Thirteen
mutations across three rounds are now caught by the spec — the first round caught only three of
eight, because `applyUnit` *calls* `applyRosterUnit` and a wrong rule moves both sides of that
comparison equally. A pure twin's test needs an oracle that does not go through the twin.

The three duplicate statements of the MoM "no armor quality" rule F260.3 surfaced
(`stats.js`'s `armorExists`, and two in `ui_matrix_properties.js`) now read
`versionHasArmorQuality`. Same expression in every case, so no number moved.

## 2026-09-05 — F260.3: the version-gating clear becomes pure, and two hazards found

`applyVersionGating(state, version, gate)` (`Calculator/card_state.js`) is now the only
implementation of the clearing `updateTypeVisibility` did inline; the page collects a card state,
runs it, and writes back only the values it changed. `applyGlobalVersionGating(globals)` is the
same for the battlefield-wide enchantments. The gate is a mandatory argument out of
`ABILITY_VERSION_GATES` (`Calculator/ability_gating.js`), because the card and the matrix disagree
and F260 must move no number.

Measured, not assumed (probe over `abilityUiDefs()` × `ENGINE_VERSIONS`):

- The card/matrix gate divergence is **exactly six defs, all in `com2_warlord_1.5.12.9`** —
  `flameBlade`, `landLinking`, `discipline`, `destiny`, `mislead`, `blazingEyes` — and always in
  the direction of the matrix admitting what the card hides. That is F261's list.
- The `blur` exception at the matrix render filter is **dead**: the only `blur` def carries
  `subgroup: '_All versions bools'` and no version overrides, so `abilityVersionGated` is false for
  it in all five versions. It was preserved verbatim inside `abilityGatedForMatrix` so this subtask
  moved no number; F261 deleted it with the rest on 2026-09-07, along with the six-def worklist and
   the gate parameter.

Two hazards found while reading the code they replace, both **pre-existing and both carried, not
fixed**:

1. `applyDisabled` cleared a checkbox and a select and **touched neither a `num` input nor a
   `numcheck` pair**. So 17 version-gated numeric controls in MoM 1.31/1.60 (13 in CoM 1, 11 in
   CoM2, 0 in Warlord) keep their values when the version hides them, and their `calcKey`s reach
   `deriveUnitStats`. `tools/unit_checks/hidden_control_gating.js` shows none of them moves a
   derived stat, so INV-2 holds — by what the derivation happens to read, not by construction.
2. The clearing of a version-hidden **global** enchantment lives in two DOM places,
   `updateGlobalEnchantmentVisibility` (four ids, including `chaosConjunction`) and the block in
   `updateTypeVisibility` (three ids). Both now share `globalEnchantmentAllowedForVersion` for the
   rule, but the write is still duplicated.

Also: the MoM "no armor quality" rule had three homes (`loadoutLockState`, the reset in
`updateLoadoutLocks`, and `armorExists` in `stats.js:423`). The first two now call
`versionHasArmorQuality`; `stats.js` was left alone deliberately and raised to the user instead.

## 2026-09-05 — The identity object read against `Typedec.pas` (F267 filed)

Asked why `identity` exists at all. Read the engine record rather than arguing from our code.

`Reference docs/Script source/CAS reference/Typedec.pas` — one flat `UnitT`:

    Fantastic,LargeShield,Planeshifting,wallcrusher,healer,...  : boolean;   { :199 }
    firststrike, lightningresist, healingaura,bloodsucker: boolean;          { :201 }
    ishero : boolean;                                                        { :203 }
    ...
    unittype : smallint;                                                     { :246 }
    herotype : smallint;                                                     { :247 }

`ishero` sits among the stat flags, not apart from them. `BaseUnits[]` and `Units[]` are both
arrays of this record.

Dependency trace above `stats.js:2531` (the seed), done to size F267:

| Milestone | Line |
|---|---|
| `deriveUnitStats` opens | 8 |
| `identity` | 23 |
| `suppliedAbilities` | 31 |
| `abilities` (post-Outlander) | 121 |
| `recordContext` / `derivationContexts` | 1618 / 1733 |
| `effectiveAbilities` | 1892 |
| `sampledStatSteps` | 2448 |
| `statRecord` | 2531 |

The seed's transitive inputs are `abilities`, `input` and the base identity triple. No record.
Almost everything between :23 and :2531 is a closure over `u` / `runCtx` and does not need the
record to exist at definition time; the eager scalars are `baseUnitType` :24, `isHero` :25,
`isFantasticBase` :26, `baseUnitRace` :65 and their dependents (`trainingLevelEligible` :240,
`weaponEligibleAt` :389, `armorTrainingInputAt` :428, `baseNormalTrainingUnit` :455,
`naturalSelectionEligibleAt` :1061, `survivalInstinctToBlkBonus` :1089, `pillarOfFaithCountAt`
:1201). That is the whole cost of moving the seed up, and it is why F267 splits six ways rather
than one or twenty.

`createUnitIdentity` / `createRosterUnitIdentity` / `createCustomUnitIdentity` have ~90 call sites
across `tests/` and `tools/`. Keeping them as the input-shape declaration is what keeps F267 out of
those files.

## 2026-09-05 — F262: `permanentFantastic` and `loadoutEligible` are gone

The last pre-sequence spelling of the permanent Fantastic flag is deleted, and with it the
post-run assertion that kept it honest. Three kinds of reader were separated:

- **The two `training` loadout gates read the permanent flag at their own rank.**
  `weaponEligibleAt()` and `armorTrainingInputAt()` test `identity.baseFantastic` instead of an
  end-of-`buffs` snapshot. That is the creation-time state, which is what the question is: the
  material is a stored flag a training city writes once (`CreateUnit.CAS`, the Alchemist retort
  and the ore block) and every engine only ever *reads* it afterwards —
  `BaseUnits[i].EnchantmentFlags[EncMagic] or EncMithril or EncAdamant` at `$00598D91`,
  `_UNITS[si].mutations & UM_WEAPON_QUALITY_MASK` in the DOS builds. No material block in either
  engine family carries a Fantastic gate at all, so no later cast can equip or unequip a unit.
- **The three Outlander reform states read `ctx.base.fantastic`.** `sapiensEligible` split into
  `sapiensOwned` + `sapiensLabelled` behind `outlanderSapiensAt(ctx, reform)`; `battleArmor`
  became `battleArmorEligible` behind `outlanderBattleArmorAt`; `combatSoldierEligible` became
  `combatSoldierOwned` and `outlanderCombatSoldierAt` grew the third record read.
  `deriveOutlanderReformRecord` no longer takes the snapshot. `b:battleArmor` is now composed and
  reported skipped rather than never built, the shape F244.3h gave `c:breakthrough:normal`.
- **`sapiensLabelled` stays a pre-sequence read on purpose.** The Sapiens label is not a record
  field yet. *(Superseded 2026-09-07 by F263, which makes it one. The prediction that
  `spiritLinkClearsPermanentFantastic` goes with it was wrong — `buffs:spiritLink:level` reads it
  too.)*

**The ordering check.** The deleted assertion also caught a manifest ranking `buffs:destiny` ahead
of `buffs:spiritLink:fantastic`. On the user's 2026-09-05 ruling it is **not** replaced by a rank
assertion — the manifest is the ordering authority, so restating it would assert a constant
against itself. It is replaced by measurement: the preset
`spiritLinkApotheosisKeepsPermanentFantasticWarlord` is the only fixture in the corpus marking
both writes. Mutation-verified: swapping the two chain entries in
`CHAIN_COM2_WARLORD_1_5_12_9` makes exactly that one preset fail, 2.000 → 8.000, and nothing else
in the 1,161-preset suite moves.

**Numbers moved, 3,576 of 182,560 saturated-census cases, in two classes and nothing else.**
Before-tree = the working tree with the five behavioural changes reversed *and the deleted
assertion restored*; it never fired, which is the zero-movement proof for the reform half and for
`explosiveEligibleAt` (`ctx.base.fantastic` equals the old snapshot on every case).

| Cases | Class |
|---|---|
| 2,400 | modern Destiny/Apotheosis on a normal unit — the stated material survives the cast (1,200 CoM2 + 1,200 Warlord) |
| 1,176 | Warlord Spirit Link on a base-Fantastic unit — the cast does not equip it retroactively |

**The loadout gates read `identity.baseFantastic`, not the running `u.fantastic`, and the GPT
review is why.** The first draft read the running record at the `training` rank, which moved a
further 1,200 **CoM 1** cases — combat summons and Construct Catapults losing their stated
material, because `template:summonBranch` and `template:constructCatapult` write `fantastic` on
the *calculated* record inside the `template` phase. *(That misfiling is what F267.1 fixed on
2026-09-07: both are region-`a` steps now, and the `training` gates could read the running record
after all — they were left on `identity.baseFantastic`, which is the same value.)* The engine does the opposite: in
`BU_UnitLoadToBattle`, `Load_Battle_Unit` (`combat.c`, com1:0x75C8A) makes the quality read at
com1:0x8F024 and returns **before** the combat-summon path reaches
`bu->Abilities |= UA_FANTASTIC` at com1:0x75D6C, and the Catapult constructor writes
`_UNITS[si].mutations = UM_MAGIC_WEAPONS` at com1:0x8EEAF ahead of the same read. So a calculated
Fantastic conversion cannot erase a stored DOS material. `identity.baseFantastic` is the permanent
flag at the `training` rank in all five versions — identical to the running record in the four
whose `template` phase writes nothing past the seed — and it is what the file's two other
`training`-phase Fantastic gates (`trainingLevelEligible`, `baseNormalTrainingUnit`) already read.
DOS movement after the fix: **zero**.

The widened thrown seed (`bombsGrenadesCanWriteThrown` lost its `NOTSAPIENS` term) moved nothing:
an empty typeless channel no step writes is not published. Probed directly, both trees.

**The preset that had to be re-derived, not re-baselined.** `spiritLinkWeaponMaterialWarlord` pinned
3.000 on the claim that Spirit Link's permanent clear lets the stated adamantium reach the record.
The claim is false against the sources — the cast writes no material flag — so the preset is
replaced rather than re-numbered: `apotheosisKeepsWeaponMaterialWarlord` pins the Destiny side
(atk 1 × 2 at `c:destiny`, +2 at `c:weapon` → 4.000, both marks live), and
`spiritLinkApotheosisKeepsPermanentFantasticWarlord` pins the ordering.


## 2026-09-05 — F246: the identity projection is gone

`targetingIdentity` is deleted. Every read it answered is now classified and rebound.

**The permanent-record half (one gate, and it moves numbers).** `rustActive` became
`rustActiveAt(u, runCtx)`. Its three `d`-phase halves read `ctx.base.fantastic`;
`debuffs:rust:material` stands ahead of `a:baseCopy` and reads the running record, which at that
rank *is* the permanent one — verified, no identity conversion sits between Warlord chain rank 53
and rank 63.

**The post-run half (four reads, no movement).** `finishedIdentity`, `finishedUnitType` and
`identityAtRank` are re-declared below the run from `statUnit`; `unitType`, `liveRace`,
`liveFantastic` and the Supreme Light normalization moved from `effectiveAbilities` (pre-run) to
`curseGatedAbilities` (post-run); `metalFiresActive` became `metalFiresActiveAt(statUnit)`;
`c:shatter` reads `unitTypeAt(u)`. The assertion that the projection matched the sequence is
deleted; the separate `permanentFantastic` / `a:baseCopy` assertion beside it stays.

**Two of the item's four "targeting" reads were misclassified, and were not moved.**
Metal Fires' `!(bu->Abilities & UA_FANTASTIC)` at 131:0x9069A is a term of the block, on the
calculated record at its own position — not a target class. Mislead's is
`inferred_AuraMisfortune: if not U.Fantastic` in the region-`e` aura pass, likewise positional and
already spelt that way. Both keep the calculated record. The reviewer confirmed both readings.

**Shatter was not in the item text and needed handling.** Its target class read
`finishedUnitType` from inside a `c`-phase step, which no post-run value can serve. `c:shatter`
outranks every identity conversion in the four chains that evaluate the term (57/61 MoM 1.31,
56/60 CP, 70/79 CoM 1, 85/98 base CoM2; last conversion 38, 37, 46, 51), and Warlord
short-circuits the term away through `isWarlord ||`, so the record standing at the step already
*is* the finished one and `unitTypeAt(u)` is exact.

**Measured.** Two saturated censuses against a before-tree carrying the restored projection:
census A (five versions x 8 identity shapes x singles and pairs over 23 race/Fantastic controls,
11,080 cases) moved 14; census B (Warlord x 8 shapes x every subset up to 4 marks of the 14
controls that can make the two records disagree, Rust always on, 11,768 cases) moved 2,117.
Every moving case is Warlord Rust, in exactly two classes:

- **1,485 "Rust now lands"** — the permanent record is not Fantastic but a calculated-record
  conversion made the unit Fantastic during the recalculation: Chaos Channels (flight, armor,
  fire breath), Undead, Animate Dead, Blood Lust, Mystic Surge, Raise Dead, a clergy Sanctify, a
  Marionette channeler. The effect is the whole curse landing: -3 melee, -3 physical ranged, the
  Large Shield clear, the Thrown clear, the weapon-quality clear.
- **632 "Rust no longer lands"** — Spirit Link **and** Destiny both marked. The cast clears the
  permanent flag, Destiny's permanent write re-asserts it, while the per-pass `b:spiritLink` /
  `d:spiritLink` pair still leaves the calculated record non-Fantastic.

`derivation_equivalence` moved 39 of 52,440, all Warlord combos — corroboration only; its
identity axis draws no base-Fantastic row beside Spirit Link (F259).

**The record choice is a ruling, not a reading, and the reviewer said so.** No reconstruction of
Warlord's `SpellTypeGroup=16` target dispatch exists. The contract's *Architecture* line gives
targeting the permanent record, and the item is approved on it — but `UnitCalc.CAS`'s own comment
at the Spirit Link tail clear says the *calculated* flag is what changes targetability, and that
is evidence pointing the other way in exactly the 632-case class. Both the code comment and the
preset prose now say the choice is ruled rather than proven. Reading that dispatch is a candidate
task.

**Two unblockings fell out.** `b:sanctify`'s gate could not read the record while the projection
existed (the projection did not run `training:sanctaBasilica`); that obstacle is gone, so F200
stage 3 can simply make the read. And `tools/unit_checks/identity.js` bounded its conversion-list
scan on the next top-level `function`, which happened to be `targetingIdentity`; deleting it
silently widened the scan over two `const` tables and tripped the scan's own assertion. The bound
is now the function's column-zero closing brace.

**The three cross-boundary rows were kept, not deleted.** The item said to delete them. Retargeted
to the post-run symbols they still halt if one of the three tokens reappears inside a step symbol,
which is the shape F163 and F246 removed. The reviewer preferred this to literal deletion.

**Review round (Method A, GPT 5.6 Sol).** `.reviews/F246.review-of-Claude.md`. No functional
defect. Three findings, all taken: qualify the Rust record choice as ruled-not-proven in both the
code comment and the preset prose; fix the `soulFlayActiveAt` comment that still said Rust reads
the finished record; redefine `finished` in the `LANDED_CORRECTIONS` vocabulary as the post-run
class rather than the targeting class, and reword the cross-boundary assertion message.

## 2026-09-05 — F244.3h: the permanent Fantastic flag stops being a pre-sequence constant

Eleven gates named in the item. **Nine** of them stand at or behind `a:baseCopy` and now read
`ctx.base.fantastic` at their own rank: `b:fieryFury:race`, `c:badMoon`, `c:goodMoon`,
`c:natureConjunction`, `b:wallOfFire:garrison`, `b:fieryFury` (`ffRegularBonusAt`), `b:soulFlay`,
`c:heavenlyLight`'s material tail, and `c:breakthrough:normal`.

**Two cannot, and that is a phase fact, not a shortcut.** `pillarOfFaithCount` and
`naturalSelectionEligible` gate `training` steps, four phases ahead of the only publisher of
`ctx.base`. What a `CreateUnit.CAS` training gate asks about is the permanent record the training
phase is *building*, before any cast — which is the running `u.fantastic` at that rank, and that is
what both read now. It is the same value the template flag gave (nothing writes `fantastic` ahead
of `training` in any Warlord chain), so no number moves; what changes is that the read is
positional. `loadoutEligible` and the Outlander reform's `NOTSAPIENS` gate were the same class and
were why `permanentFantastic` survived F244.3h at all.

**The assertion stayed — until F262 (2026-09-05), which retired both.** The item expected
`stats.js`'s post-run Fantastic assertion to become redundant and F244.3h left it standing,
because `permanentFantastic` still had those two `training` readers. F262 moved them and deleted
the snapshot, the assertion and the manifest-ordering mutation test it doubled as; the ordering is
defended by the preset `spiritLinkApotheosisKeepsPermanentFantasticWarlord` instead.

**`targetingIdentity` had to grow a base copy** — and then F246 deleted the whole function, so
this is history. It replayed the conversion list without the stat sequence, so it carried no
`a:baseCopy` and passed `base: identity`. Once `b:fieryFury:race` reads `ctx.base.fantastic`, a
Destiny or Spirit-Link card would have made the projection disagree with the sequence. F244.3h
split its ordered list at the `debuffs`/`a` boundary and snapshotted between the halves; F246
retired the projection instead.

**Breakthrough moved from creation-gating to a `when`.** `identityPredicates.baseFantastic` is gone;
`c:breakthrough:normal` carries `!combatSummoned && !ctx.base.fantastic` itself, so the exclusion is
a step present and unfired rather than a step that was never built — one instance of the F244.1
census's defect 4 closed as a side effect. `tools/unit_checks/ability_origins.js`'s
`COMPATIBILITY_ABILITY_KEYS` lost the `combat_abilities.js` site for `baseFantastic` (the check
caught it, which is the check working).

**Numbers moved: 33 of 52440 digest cases**, `com2_1.05.11` and Warlord only, every one with Destiny
on beside Heavenly Light, Breakthrough or Soul Flay. Hand probe, both directions, Warlord unless
said: normal + Destiny + Heavenly Light `toHitMelee` 0.4 → 0.3 (defect 2); base-Fantastic + Spirit
Link + Heavenly Light 0.3 → 0.4; modern normal + Destiny + Breakthrough loses melee +1 (defect 3);
base-Fantastic + Spirit Link + Breakthrough gains it; normal + Destiny + Soul Flay loses the
penalty; base-Fantastic + Spirit Link + Soul Flay takes it. The digest's identity axis never draws
`unitType: 'fantastic_*'` beside Spirit Link, so the four gaining directions are probe-only — a
concrete instance of what its header warns a zero does not cover (F259).

A **saturated census** over the surface the digest cannot reach settles completeness: both modern
versions x four identity shapes (normal, base-Fantastic, hero, combat-summoned) x three
Breakthrough values x every <=3-flag subset of the twelve controls that gate on the flag, 7176
derivations. **806 move, and zero of them lack one of Heavenly Light, Soul Flay or Breakthrough** —
so the other eight gates moved nothing, which is the claim that the six already-`permanentFantastic`
terms and the two `training` terms carry no delta. The driver is Destiny on a non-base-Fantastic
unit (574 cases) or Spirit Link on a base-Fantastic one (131); the remainder are cards carrying
both.

**Soul Flay is the judgment call.** Its block carries no Fantastic test at all — the whole gate is
`IF (GetEnchantmentFlag(U,EncSoulFlay,0)=0)` (`UnitCalcPre.CAS`, after `!NOTCOMBATSUBMARINE!`) — so
the exclusion is a *targeting* term read off the helptext. `CLAUDE.md`, *Architecture*, gives
targeting the permanent (base) record, which is what it now reads. Rust's structurally identical
exclusion reads the **finished** record instead, on F183's Spirit-Link evidence that this block has
no counterpart to. If F183's reading generalises, Soul Flay belongs with Rust and this is the site
to revisit.

**Review round (Method A, GPT 5.6 Sol).** `.reviews/F244.3h.review-of-Claude.md`. No blocking
findings. It agreed the nine positioned reads take the record their engine gate takes, agreed the
two `training` gates are right despite the item's literal `ctx.base` wording, agreed the assertion
should stay, checked the `targetingIdentity` split reproduces `a:baseCopy`, and ruled Soul Flay
belongs with the contract's permanent-record default rather than with Rust — Rust's
`finishedIdentity` is F183 reasoning F246 is already scheduled to move, so it is not a precedent.
Its one should-fix was accepted: the three corrections had no durable regression, so reverting any
of them left the suite green. **Eight presets** now pin both directions of each —
`breakthroughRefusedByDestinyPermanentFantasticCoM2`,
`breakthroughReachesSpiritLinkedFantasticWarlord`,
`soulFlayRefusedByApotheosisPermanentFantasticWarlord`,
`soulFlayReachesSpiritLinkedFantasticWarlord`, `heavenlyLightTailRefusedByApotheosisWarlord`,
`heavenlyLightTailReachesSpiritLinkedFantasticWarlord` and the two `…RangedTail…` siblings that
cover the second picker path — plus three `derivation_stages` assertions that
`c:breakthrough:normal` is composed and reports itself *skipped* rather than being absent. All
eleven were mutation-tested: every one fails against `HEAD`. Warlord cards had to state
`apotheosis`, not `destiny` — the CoM2-named control is version-hidden there and the preset path
goes through the real controls, which is a difference a Node probe does not see.

Line-number citations inside four preset `vacuity` notes were rewritten to name the new predicates
instead; the `stats.js:NNN` numbers in the untouched notes have drifted by this change like every
other edit to that file, which is the standing cost of citing a line rather than a name.

## 2026-09-05 — Where the Playwright suite's time actually goes, and why the presets are browser-bound

Measured while answering “why can't the core math run without the browser”. Numbers are this
laptop, headless Chrome, `workers: 1`. Re-measure before leaning on them.

**The suite.** 144 tests, 196.5 s of test time, 3.3 min wall. `presets.spec.js` 42.1 s (one test,
1152 presets), `roster-smoke.spec.js` 30.6 s, the other 34 files 124 s at ~0.9 s each. The floor per
test is ~0.52 s, so roughly **75 s of the 196 s is page loads** — 2.86 MB of `Calculator/*.js`
parsed 144 times, ~0.8 MB of which is the preset fixtures every test loads whether it uses them or
not. Peak headless Chrome RSS ~398 MB.

**One preset pass**, 1152 presets, 36.6 s (mean of three interleaved baselines): `resolveCombat`
~17 s, `refreshAbilityFieldVisibility` ~6 s, `onVersionChange` ~6 s over **329 version switches**,
`readUnitStats` ~6 s (of which `deriveUnitStats` ~4 s), rendering ~9 s — and of that rendering only
`renderDistPanel`'s `.avg` text is ever read. About half the pass is the page maintaining itself.

**Two harness-only levers, measured against interleaved controls.** Iterating the presets grouped by
version (329 switches → 4) costs 26.4 s, **−28%**. Dropping the four renders `runTests` never reads
plus the `riderChains` the card's histograms alone consume costs 33.0 s, −10%. Both together 24.5 s,
−33%. Neither touches production code. Grouping changes iteration order, so a preset that depends on
residual state would surface — which is worth knowing either way.

**Why Node cannot just run them.** The math is already Node-runnable and already run there:
`deriveUnitStats` and `resolveCombat` are `core`-scope and `node_unit_checks.js` exercises both.
What is browser-bound is the *fixture translation*. `readUnitStats` is a thin adapter — 25
`getElementById` reads handed to a pure function — but the path into it is not: version gating
clears gated controls, several controls merge onto one `calcKey`, roster records are applied through
`applyUnit`, and legacy identity is translated. Filed as F260.

**Method note.** Two of the runs behind these numbers were wasted: a full-suite log piped through
`tail -60` threw away the per-test timings it was run to collect, and a measurement run concurrently
with the suite read 50.2 s where the clean run read 38.8 s — a 29% distortion that produced a wrong
conclusion (“version grouping saves 4%”) and had to be redone. On this suite, concurrent measurement
is not merely slower, it is wrong.

**Found while mapping F260.** The card and the matrix use different version-gating tests, and six
Warlord enchantments sit in the gap. Filed as F261, closed 2026-09-07; detail in that entry.

## 2026-09-04 — F258.2: the gaze zeroing becomes a region-`d` step, and the DOS cases go to zero

Executed F258.1's adjudication. Four changes in `Calculator/`, one new step.

**The gate took the version test.** `gazeDisabled` (`stats.js`) was `enemyEyeOfHeaven` bare; it is
`isWarlord && enemyEyeOfHeaven` now. It was the one `eyeOfHeaven` read in the calculation layer
with no version test, and the input names a Warlord combat global.

**The zeroing left both wrong ranks and became one step.** `d:eyeOfHeaven:enemyGaze`, in
`magicCalcScriptStatSteps`, between `d:energyCannonThreshold` and `d:blazeOfGlory`. Resolving every
Warlord `UnitCalc.CAS` span in `stats_sequence.js` back to line numbers confirms the rank
mechanically rather than by reading: colossalStrength 1219, vampirism 1237, shadowStrike 1254,
energyWeaponry 1396, psychoForce 1405, pneumaField 1411, energyCannonThreshold 1427,
**eyeOfHeaven 1475**, blazeOfGlory 1482, beatOfSwiftness 1501, hierophany 1547. That technique is
worth keeping: a one-liner over `provenance_audit.parseSourceCitation` turns every span citation in
a source file into a line-ordered list, which is how a new step's rank inside a region can be
checked against the script instead of argued.

**`doomGazeFloorKeeps` is gone.** Its DOS arm was `hasDoomGazeSlot`; its modern arm carried only
Eye of Heaven's zeroing, so the region-`e` Doom Gaze floor is now DOS-only. Measured before
deciding rather than assumed: no modern step can drive `doomGaze` negative — `c:darkness`'s
subtracting arm is its DOS branch, `c:blazingEyes`, `c:chaosSurge` and `c:nodeAura` only add, and
`c:warpAttack` halves — so dropping the modern `Math.max(0, …)` moves nothing today.

**The two sentinel writes stayed at resolution.** `SETSTAT(U,SStoningGaze,0,100)` and
`SETSTAT(U,SDeathGaze,0,100)` name fields this model carries as card marks, not record fields —
neither is in `SEEDED_NON_STAT_KEYS` — so there is nothing on the record for a step to write. One
engine block is therefore modelled in two places, and that is a real seam: the step and the strip
in `stats.js` have to be changed together, and the strip's `doomGaze: 0` is only there because the
modern arm of `shapedGazeAbilities` does not project the derived field onto the published set.

**Measurement, and why the digest could not do it.** `derivation_equivalence.js` reports 0 of
52,440 and that zero is worthless here — `enemyEyeOfHeaven` is not in its `ENVS` list, so it never
varies (F259). Two hand probes against a `git worktree` of the parent commit did the work: 264 of
464 cases differ across the five engines, and the DOS invariant — turning the input on must change
nothing in a build that has no such enchantment — went from **522 of 648 violated to 0**, 32 of
those being the Chaos Channels class F244.3i's sixteen belonged to. A `git worktree` of the
baseline commit is much the better way to run a before/after probe than stashing:
`loadCalculatorContext` takes its root from `tools/calculator_sources`, so pointing `require` at
the worktree loads the old calculator with no mutation of the working tree at all.

**Mutation battery, 8 of 8 caught**, including the cheap fix F258.1 named (version test only, seed
placement kept) and both rank errors. Two were initially "caught" for the wrong reason: the battery
re-read the *saved* buffer for each edit, so two edits to one file silently kept only the last. A
multi-edit patch has to accumulate in memory and write once, and a per-file sha check does not
catch the bug, because the file did change.

**The review found four wrong implementations my own battery missed**, and the shape of the miss is
worth keeping: every one of them agrees with a correct build on a *positive* Doom Gaze.

- The modern region-`e` floor restored as `if (isCoM2) u.doomGaze = Math.max(0, u.doomGaze)` beside
  a correct DOS arm. My battery's version of that mutation also zeroed a Blazing Eyes grant, so it
  failed for a reason the mutation did not have to have.
- The step written as `if (u.doomGaze > 0) u.doomGaze = 0` — a floor where the script has an
  assignment.
- The resolution strip narrowed to `gazeDisabled && !!shapedGazeAbilities.doomGaze`, which my
  Doom-only fixture could not see because it compared two *absent* Stoning/Death values.
- Psycho Force moved past the Eye block in the manifest: asserting the band's two endpoints does
  not constrain what sits between them.

The fix in all four cases was a fixture, not a stronger assertion: a **negative** Doom Gaze (`-4`,
reachable — `doomGaze` declares no `min`, so its control takes the default floor of -50), a card
that actually states Stoning and Death Gaze, and an increasing-rank walk over the whole run of
blocks from Spirit Link to Blaze of Glory. The general lesson: when a write is an assignment to a
constant, the fixture has to hold a value on the *other* side of that constant, or every
floor-shaped wrong implementation passes.

## 2026-09-04 — F258.1: Eye of Heaven's gaze zeroing is a region-`d` write, no DOS build has the enchantment, and the matrix leaks the input anyway

Adjudication only; no `Calculator/` file changed. The finding is
`Reference docs/Caster binary/F258.1 Eye of Heaven gaze zeroing.md`.

**Where the write is.** Grepping `SStoningGaze|SDeathGaze|SDoomGaze` across every `.CAS` in the
shipped Warlord set returns two files: `MASTER.CAS` (the three constants) and `UnitCalc.CAS` (three
writes, all in one block) — so "the only gaze write" is a search result, scoped to that set, not
something the block asserts. The block is
`UnitCalc.CAS!IMMUNETOROT!+8..+11 "IF (HASCOMBATGLOBAL(W,CGEyeOfHeaven,2)>0) THEN {" "SETSTAT(U,SDoomGaze,0,0);"`.
`I=2` is the opponent's combat global (`CAS reference/Scripts.TXT:387-391`), which is what
`enemyEyeOfHeaven` means. `UnitCalc.CAS` **is** region `d` — by the phase table's own definition
(`Calculator/steps.js:37`), by the hook at `0x5A65D7` and the five-region table
(`CoM2 binary - unit recalculation.md:20,:31`), and CAS runs in source order (`:261-265`).

The `UnitCalcPre.CAS` block writes `EncTrueSight` and nothing else. Its comment names the gaze half;
the comment is not the write.

**The calculator carries the zeroing twice and neither copy is at `d`** — once at the seed
(`stats.js:1239`), once at the region-`e` floor, where `stats_sequence.js:2320-2324` states outright
that the modern arm of `doomGazeFloorKeeps` exists *only* to carry it. One region too early and one
too late.

**Two things this run got wrong and the reviewer caught.**

1. **I "corrected" four rows of the region-`d` map and had to revert.** The bands looked 8–10 lines
   late against the shipped script. They are not: that section declares at `:266-276` that its
   numbering is **Warlord 1.5.12.7**, which the tree no longer ships. Recovered it from
   `2c0fd48^:Reference docs/Script source/Warlord 1.5.12.7/UnitCalc.CAS` — 1667 lines, Eye of
   Heaven at 1484, Hierophany's `!NOEPIPHANY!` at 1582, Red Button at 1600. Every original band is
   right; my edit would have left the table mixed-basis. Reverted in full. **This is the argument
   for label anchors in one incident:** `!IMMUNETOROT!+8` resolves in both releases, a line number
   in neither reliably.
2. **I called the 16 cases unreachable. They are not.** `matrixHasActiveEnchantment`
   (`ui_matrix_properties.js:272`) reads a persisted matrix row with **no version check** — unlike
   its sibling `matrixAppliedEnchantments` (`:250`), which checks `subgroupAllowedForVersion`. A
   Warlord-only row is merely *hidden* on a switch to DOS (`:313`), never cleared, and nothing
   clears `matrixPropertyState` on a version change. `ui_matrix.js:217,302` pass it straight through
   as `enemyEyeOfHeaven`. Tick it in the Warlord matrix, switch to MoM 1.31, and a DOS matrix run
   carries it: a live INV-2 violation, and the route by which F244.3i's 16 cases are real.
   `enemyEternalNight` (`ui_matrix.js:216,301`) has the identical shape and was not checked.

   Related correction: the control-clearing owner is `applyDisabled` inside **`updateTypeVisibility`**
   (`ui_abilities.js:471`, clear at `:498`), not `updateAbilityVisibility` (`:614`), which only
   controls presentation. The two-card UI is genuinely safe; the matrix is a separate path.

**The DOS absence, narrowed to what the evidence carries.** Supported per build: no spell or named
feature called Eye of Heaven, from a 215-name scan of each pinned `SPELLDAT.LBX` plus exact-name
scans of all three `WIZARDS.EXE`. Also supported: this *implementation* cannot exist, being a
scripted combat global in engines with no script system. **Not** supported, and now stated as
unsettled: that no differently named DOS effect suppresses a gaze. Two reasons the easy argument
fails — `unitcalc.c:210-238` is introduced at `:19` as the symbols the *landed* reconstruction uses,
not a complete slot table (`combat.c:226` defines Blur at `0x1C/0x1D`, absent from it); and grepping
`ranged_type =` / `bu->ranged = 0` is not a census, since Mind Storm subtracts 5 from the shared
gaze byte at `unitcalc.c:3808` (MoM builds only) and the floor at `:4002` finishes the job.

**The leak nobody can see.** `stats.js:1239` is the one `eyeOfHeaven` read with no version test; its
siblings have them. `enemyEyeOfHeaven` appears in **no tool in the repository** — not
`hidden_control_gating.js`, `hidden_control_leak_sweep.js`, `ability_read_census.js`,
`narrow_control_scope_sweep.js` or `derivation_equivalence.js`. `enemyEternalNight` is the only
top-level enemy input any of them varies. F259's blind spot, seen from the standing checks' side.

## 2026-09-04 — F245: Spirit Link's cast takes the permanent Fantastic flag and the base level

Two new steps, both `buffs`, both Warlord. `buffs:spiritLink:fantastic` (`stats_identity.js`) clears
the permanent record's Fantastic flag; `buffs:spiritLink:level` (`stats_sequence.js`) puts the base
level back to Recruit. Together they are `OLSpell.CAS!NOTAIRSUPPORT!+2..+11`'s
`IF BASEFANTASTIC(TU)` pair, selector 1 — `ABase`, `MASTER.CAS~"ABase=1"`. Both copies of
`permanentFantastic` (`stats.js`, `stats_identity.js`) subtract the clear, and the two temporary
2026-09-02 `spiritLinkLevelWidening` terms are gone: `c:level:fantastic` reads `ctx.base.fantastic`
alone and `trainingLevelEligible` is `isCoM2 || !isFantasticBase`.

### Premise: right about the writes, wrong about the second temporary term

Every `.CAS` under `Reference docs/Script source/Warlord 1.5.12.9/` grepped for `SpiritLink`, all 21
hits read in context. Three things the item does not say:

- The **Air Support Doctrine grant exists twice**, `COSpell.CAS` 208-214 and `OLSpell.CAS` 181-186,
  not once; both write the Fantastic/level pair on `NEWU` and neither writes the +2 Resistance.
- A **fourth site** writes the whole package: `SpellMysticSurge.CAS`'s random table at `R=43`.
- **Great Unbinding's Spirit Link exclusion is not a temporary term.** It is a script gate F217.2
  added on 2026-08-30 — `UnitCalcPre.CAS!NOETERNALNIGHT!+3` exempts a unit carrying `EncSpiritLink`
  outright — and `greatUnbindingSpiritLinkExemptWarlord` pins it at 10.0 against 8.0. The reviewer
  agreed independently: "there is no defensible F245 reading under which that exclusion retires."
  Left in place.

### The level write was declined, and the decline was wrong

`SETSTAT(TU,ALevel,1,1)` looked like an initialisation of the field the Unit Level control states:
modelling it makes Spirit Link's advertised level effect exactly unobservable, and
`spiritLinkGrantsLevelBonusWarlord` pinned 3.000 on precisely that. The reviewer produced the line
that settles it — **`MASTER.CAS~"ALevel=26;"`: "When setting the base level, it also sets experience
to the amount required for that level."** The write destroys state, and a marked enchantment is a
cast that landed, so the stated Elite is the pre-cast record. `debuffs:rust:material` is the same
shape and already discards the stated weapon material.

So the level effect *is* unobservable on a card, and that is the engine's answer, not a modelling
gap: the level a Spirit-Linked creature holds is earned after the cast, which is overland play.
`spiritLinkGrantsLevelBonusWarlord` became `spiritLinkCastResetsLevelWarlord`, 3.000 → 1.000, and
`spiritLinkWeaponMaterialWarlord` was added beside it so the same cast's live half is pinned too.

**The cost of the wrong call was one review round.** The evidence was one grep away.

### `SMultiLabel := 14` is the Sapiens label, and it is not redundant

The block's third write is the Sapiens marker: `DisAbil.CAS` prints "Sapiens" on it, and the
Outlander tail's entrance tests `BASEFANTASTIC(U)>0 %AND (SMultiLabel<>14)`
(`UnitCalcPre.CAS!NOMAGITEKENGINE!+2..+4`). A first draft called it redundant with the Fantastic
clear. The reviewer found the case where it is not: **Destiny's `B.Fantastic := True` is re-made on
every pass and stands after the clear, and it does not touch `SMultiLabel`**, so a Spirit Link +
Destiny unit is permanently Fantastic again and still labelled 14 — which the script's conjunction
admits and the calculator refused. `deriveOutlanderReformRecord` now takes the label as a
`spiritLinkSentience` predicate. Measured: with the three Sapiens-gated reform states researched,
ranged To Hit is 30% without and 50% with.

### The gate cannot disagree with the constant, measured

The Warlord chain has **63 permanent-phase entries** before `a:baseCopy`, and exactly two of them
write `fantastic`: `buffs:spiritLink:fantastic` and `buffs:destiny`, in that order. So at the step's
own position `u.fantastic` is `identity.baseFantastic` and the pre-sequence helper reads the same
thing. The level step stands *behind* the clear and takes the predicate latched, because re-reading
would find the flag its own sibling just removed.

### The digest is blind here; the probe says 1,172 of 4,560

`derivation_equivalence` says 0 of 52,440. It does vary `level` and gear — its `ENVS` list carries
both — but it pairs a base-Fantastic identity with the `spiritLink` control only by seeded chance.

The instrument that works compiles **two calculator contexts from the same `index.html` manifest** —
the working tree, and the same tree with the F245 edits reverse-applied — and derives the same card
on both. 4,560 Warlord cards (5 identities x 4 levels x 3 weapon materials x 2 armour materials x 19
ability packs x Spirit Link on/off). Traces are excluded: adding two chain entries renumbers every
later step's `order`, and a trace-inclusive diff reports all 4,560 and says nothing.

**1,172 move, every one of them Spirit Link on and base-Fantastic.** By consumer, classes
overlapping: 918 the level reset, 768 weapon material, 599 armour material, 216 Outlander reform,
72 Bad Moon / Good Moon / Nature Conjunction, 72 Fiery Fury, 72 Wall of Fire. None unattributed.
The Wall of Fire and Sapiens packs were missing from the first grid and the reviewer caught it — the
figure is probe-grid coverage, not proof of complete consumer coverage.

### Military Drilling's gate moved to its own rank, and it cost the F198 Apotheosis finding

`training:militaryDrilling` ranked ahead of both cast writes but was gated on the constant they
move — index 26 of the Warlord execution trace against `a:baseCopy` at 58. **The user ruled it be
fixed inside F245**: the reform record now carries the research state alone and the step reads
`u.fantastic` at its own rank, the shape `training:temporalDrive` and `training:magitekScience`
already have. It is the reform's only `training` gate with a Fantastic term; the other four keep
`baseFantastic` because every step they gate is region `b` or later.

**The Destiny term's loss is a real behaviour change and it was not free.** Isolated over 48 cards
differing only in that gate, **6 move, in two directions**: 4 where an Apotheosised non-Fantastic
unit now *takes* the Discipline grant it used to be refused (`discipline` undefined to `overland`,
Armor +1), and 2 where a Spirit-Linked base-Fantastic unit now *loses* it — the gate move partly
undoing F245's own widening, correctly, since `training` precedes `buffs`.

The first direction retires an F198 finding. `militaryDrillingSkipsApotheosisPermanentFantasticWarlord`
pinned 5.000 on the claim that Apotheosis closes the grant; it is now
`militaryDrillingReadsFantasticAtItsOwnRankWarlord` at **4.000**, asserting the opposite, and the
`identity_record_choice.js` row moved from `permanent` to `positional`.

**Which history this represents, and that the source does not settle it.** The block has two
entrances. At creation no cast has reached the unit, so `BASEFANTASTIC(U)` is the template flag and
the grant lands. At the `OverlandEndTurn.CAS` upgrade pass — which runs every turn, on a unit that
may have been Apotheosised or Spirit Linked since — it is the flag those casts left, and the grant
is closed. They genuinely disagree for such a unit; the calculator models the creation position.
Nothing in the scripts ranks the two entrances, so this is a choice, recorded at the predicate.

`deriveWithPatchedBase` is **inapplicable** to this gate and the reason is the finding: the step
runs before `a:baseCopy`, so no patch can reach it, and patching `fantastic` onto the published
record halts the run on the copy-agrees-with-the-loadout-gate assertion. The rank is asserted
directly instead, and two mutations — reverting the reform field, and dropping the step's positional
term — are both caught.

The 4,560-card probe still reports **1,172**: the 144 Outlander cases keep moving through
`battleArmor` and `sapiensEligible`, which read the permanent record at region-`b` ranks and are
right to. What changed there is measured separately — **144 of 144 lost their `abilities`
difference**, which was the Discipline grant.

### The F19 check's card became a separating one

`backlog_checks.js`'s Spirit-Linked base-Fantastic card used to have both records Fantastic, so it
could not tell a `B.Fantastic` read from a live one for the three astronomical events. It now has
permanent `false` and calculated `true` where they run, and the expected/excluded sets swapped:
`badMoon`/`goodMoon` fire, `natureConjunction` does not.

## 2026-09-04 — F244.3i: the permanent attack record moves to `ctx.base`, and one of the four readers cannot follow

Three of the four gates the item names read `ctx.base` now. The fourth,
`alumniOfAcademy`'s, stays a pre-sequence constant, and the item's prescription for it is not
merely blocked but wrong.

### What the record actually is, measured

A probe composed each version's chain, filtered it to version scope, and intersected every step's
`writes` with the strength and type fields of all five derivation slots. **In `mom_1.31`,
`mom_cp_1.60.00`, `com_6.08` and `com2_1.05.11`, `template:stat:base` is the only permanent-phase
writer of an attack field.** Warlord has eight more: `training:altarOfTheMoon`,
`training:militaryWorkshop`, `training:lightningBlade:breath`, `training:dragonMound`,
`training:ludusAgoge`, `training:motherFungus`, `training:naturalSelection:wildGame` and
`training:energyCannon`.

So the relocation is a statement of *which record* in four builds and a real change of record in
the fifth. A second probe wrapped `a:baseCopy` and read what it publishes: the Ranged field differs
from the card input in **48 of 144** Warlord records — a card stating `{strength: 2, type:
'missile'}` publishes `base.rtbRanged = 7`, `base.rangedTypeRanged = 'magic'`.

**And still no number moves.** `derivation_equivalence` 0 of 52,440; a saturating probe with all
eight training controls plus the Outlander reform on together, crossed with the reader controls
over 5 versions × 6 races × 3 unit types × 8 slot shapes × 8 control sets, 0 of 5,760. The reason,
measured rather than assumed: the one retype that lands ahead of a reader
(`training:energyCannon`, missile → `magic`) stays inside `RANGED_TYPES`, which is the whole of
what these gates ask of the type, and every training strength write is itself gated on a Ranged
field that already carries strength, so nothing can drive a field from 0 to positive.

### The three that moved

- **`slots.persistentRanged`** is a predicate over the run context now, exactly as `slots.melee`
  already was. `slotGateAdmits` (`combat_abilities.js`) grew a fourth parameter, `ctx`, which its
  one caller `addToSlot` already held. Readers: `e:holyBonus`'s CoM2 arm and `e:mislead`.
- **`energyCannonResearch`** became `energyCannonResearchAt(runCtx)`. It has **two** readers, not
  the one the item names: `d:energyCannonThreshold` and the post-run Destruction rider in
  `stats.js`. Both transcribe one script block, so a record read they did not share would let the
  threshold be taken and the rider not written.
- **`ccDosBreathEligible`** became `ccDosBreathEligibleAt(runCtx, context)`. The original tested one
  raw token; the record stores the identity in two fields, so `rtbTypeRaw === 'none' || === 'thrown'`
  is now `base[rangedTypeField] === 'none' && (base[thrownTypeField] === 'none' || === 'thrown')`.
  A gaze template leaves both fields `none` and is refused by `hasGazeAttack`, which stayed on the
  slot context only in part. Which mirrors of the shared byte the record carries is structure — the
  same fact `hasGazeRangedSlot` and `gazeMirrors` already treat as structure — and `stoningGaze`
  and `deathGaze` are card marks that are not record fields at all, neither being a member of
  `SEEDED_NON_STAT_KEYS`, so there is nothing on `ctx.base` to read them from. **Its fourth term
  was none of those and I called it structure anyway.** `doomGaze` is an ordinary stat field:
  `template:stat:base` writes it and `a:baseCopy` publishes it, so the defect this subtask exists
  to remove was surviving inside the one predicate I decided not to move. It reads
  `base.doomGaze > 0` now.

`ccFireBreathGranted` left the slot context with them. Its two remaining readers are channel
*seeding* tests inside `if (isCoM2 && input.modernAttacks)`, and `isCoM2` is
`ccIndependentChannels`, so the DOS admission half was vacuous there; they read `ccFireBreathAbil`.

### The fourth: two independent reasons, and the second is the interesting one

`training:alumniOfAcademy:figures` runs in the **figure sequence** (`stats.js`, `figureSteps`),
whose record is `{ figs: baseFigs }` — no attack field at all — and which has no `a:baseCopy`, so
it publishes no `ctx.base`. That alone blocks it.

But `ctx.base` would also be the **wrong record**. The Warlord chain
(`stats_manifests.js`) puts `training:alumniOfAcademy:figures` at `CreateUnit.CAS`'s `!NOACADEMY!`
position — after `training:militaryWorkshop` and before `training:energyCannon`, whose Beam
conversion retypes the Ranged field into the magical band. `ctx.base` is the record four phases
later, *after* that conversion, so reading it would hand the Academy's +2 figures to a Halfling
missile unit in a Beam-Weapons empire that `GetStat(U,SRangedType,1) > 29` refuses. The record this
gate wants is the one standing at its own `training` rank.

The constant is exact today, which is why it waits rather than being scaffolded: of the seven
permanent-phase attack writes ahead of it, the only retype (missile → boulder) stays non-magical
and every strength write is gated on a Ranged field that already carries strength, so no reachable
state flips `permanentMagicalRangedField` between the card input and that rank. **F243 is the
prerequisite** — it folds `figs` into the stat record and retires the separate run, after which
this is an ordinary live read at its own rank. The alternative, sampling the main record at the
Academy's chain rank and handing it to the figure run the way `identitySamples` does, is scaffolding
F243 deletes on arrival.

Four more readers of `c.hasPermanentRangedStat` are in the same position and were not in the item's
scope either: `training:altarOfTheMoon`, `training:ludusAgoge`, `training:motherFungus` and
`training:naturalSelection:wildGame`, plus the slot-level `energyCannonResearch` gating
`training:energyCannon`. A `training` gate cannot read the permanent record through `ctx.base` at
all — the same wall F244.2's Fantastic ruling hit.

### One dead constant found

`const hasPermanentRangedStat = recordContext.hasPermanentRangedStat;` (`stats.js`) was passed into
the step context and read by nothing. Deleted.

### Why the checks had to reach the predicates

A relocation whose every output is identical is unfalsifiable through inputs, so
`tools/unit_checks/ability_origins.js` section 14 composes each gate with its live closures and
calls it against a run context whose `base` says the opposite of the card — the shape F244.3f's
review finding 5 established. `slots.persistentRanged` is reached through the real
`slotGateAdmits` arm with the run context's own slot contexts, captured by wrapping `a:baseCopy`;
fabricating a slot context would fabricate the thing under test.

**The review found four vacuous tests, and it found them by mutating the production call site.**
That is the lesson worth keeping from this subtask, above anything about the record. My own battery
of ten mutations reported 12 of 12 caught, and four wrong implementations still passed all 23,054
assertions — because a battery only tests the paths its author thought to mutate, and I had mutated
the helpers I wrote rather than the call sites that reach them. Each of the four regressed a
production path while leaving the helper my battery targeted untouched: `addToSlot`'s forwarding
under a correct `slotGateAdmits`; the Chaos Channels `apply`'s independent re-check of
`ccGrantsThisSlot` under a correct `when`; the post-run Destruction rider under a correct
`d:energyCannonThreshold`; and the Energy Cannon type test narrowed to `=== 'magic'`, the one token
every synthetic base I wrote happened to name.

Calling a composed predicate proves what that predicate does. It does not prove the production path
reaches it. So section 14 gained a second instrument beside the predicate calls,
`deriveWithPatchedBase`: it doctors the record `a:baseCopy` publishes and then reads a *derived
output*, which drives each call site whole. All four of the reviewer's mutations are caught by it,
as is a straight revert of the Doom Gaze term.

**Ten earlier mutations, all reverted; eight caught on the first pass.** The two escapes were both terms
with no assertion of their own rather than wrong code: `persistentRanged`'s
`channelKey === 'ranged'` — every base handed to it named the Ranged channel, so a build letting
the aura reach Thrown passed — and `energyCannonResearchAt`'s type test, since every base I wrote
named a ranged type. A Thrown-channel assertion and two typeless/Thrown-typed bases close them, and
all ten are caught now. Both escapes were in the half of a predicate the hand-written cases
happened to hold constant — which is the same failure the review then found four more of, one
level up.

### The Doom Gaze fix is the one change in this subtask that moves a number

`derivation_equivalence` reports 0 of 52,440 — and that 0 is worthless here, because the tool never
sets `enemyEyeOfHeaven` on any case. A hand probe over the state where the card and the record can
actually disagree found **16 of 540**, all in the three DOS builds, all with enemy Eye of Heaven on,
a Doom Gaze ability marked, and Chaos Channels marked.

The mechanism: Eye of Heaven zeroes the gaze (`gazeDisabled`), and the calculator applies that
zeroing to `baseDoomGaze`, which `template:stat:base` writes. So `a:baseCopy` publishes
`doomGaze = 0` while the card's ability value is still positive. Reading the record, DOS Chaos
Channels now admits the Fire Breath conversion on such a unit and the shared byte becomes
`fire` at strength 2 (MoM) or 4 (CoM 1); reading the card, it was refused.

**This is a behaviour change and it rests on a modelling choice I did not make and did not verify.**
Eye of Heaven is a combat effect, and the calculator models its zeroing as part of the permanent
seed. Given that model the new reading is internally consistent and is what F244's rule requires.
If the *phase* of Eye of Heaven's zeroing is wrong — if it should land in a recalculation region
rather than at `template` — then this gate is reading a record that should not yet have been
zeroed, and these 16 cases are wrong. That is a question about Eye of Heaven, not about this gate,
and it is not one this subtask settled. It is in the decisions block.

Neither `preset_vacuity_sweep` (byte-identical to the F244.3g baseline) nor the Playwright suite
(143 passed) covers the combination, which is consistent with no fixture stating it.

**One claim of mine the review corrected and I had already relayed as fact.** The Halfling-missile
Beam example in the Academy comment is not independently source-reachable: `CreateUnit.CAS`:677-699
makes the Beam conversion Mechanical-only and the `OverlandEndTurn.CAS`:664 upgrade route requires
Power Engine, while the Academy branch excludes Mechanical at `CreateUnit.CAS`:467 — so no unit the
scripts can build takes both, and the example lives only in this calculator's mixed-entrance and
Rebuild abstractions. The positional argument stands and the reviewer confirmed it independently;
the reachability claim is softened to what the sources support.

## 2026-09-04 — F244.3g: the owned Marionette's thirty-one grants take region-`b` positions, and a hoisted immunity stops refusing a curse

`deriveMarionettePackage` grants nothing at all now, on either branch, and has left
`ABILITY_ORIGIN_TRANSFORMS`. The owned branch's thirty-one keys are thirty-one positioned steps.

### The premise held, and the count is exactly right

The item said "up to 31 keys, book-count gated" and "positioned `b` writes". Both true. Established
by grepping all 38 `.CAS` files under `Reference docs/Script source/Warlord 1.5.12.9/` for each of
the thirty-one engine flags and reading every hit, not by trusting the census.

| `UnitCalcPre.CAS` | Gate | Writes | Selector |
|---|---|---|---|
| 194-205 | `BOOKS(W,Nature) > 1 / 2 / 4` | forester, mountaineer, poisonImmunity, stoningImmunity | `SETSTAT(…,0,…)` |
| 207-217 | `BOOKS(W,Sorcery) > 1 / 2 / 4` | largeShield, missileImmunity, **resistMagic** | 0, 0, **`SETENCHANTMENTFLAG(…,1,1)`** |
| 219-229 | `BOOKS(W,Chaos) > 1 / 2 / 4` | firstStrike, fireImmunity, lightningResist | 0 |
| 231-241 | `BOOKS(W,Life) > 1 / 2 / 4` | healer, illusionImmunity, lucky | 0 |
| 243-253 | `BOOKS(W,Death) > 1 / 2 / 4` | coldImmunity, deathImmunity, weaponImmunity | 0 |
| 261-281 | Ascension + `PRIMARY = 1..5` | poison, stoningTouch / counterImmunity, illusion / wallCrusher, armorPiercing / exorcise, **bless** / bloodSucker, createUndead | 0, except **`EncBless` at 1** |
| 283-301 | Ascension + `BOOKS(W,…) > 4` | regeneration, **invisibility**, destruction, healingAura, lifeSteal | 0, except **`EncInvisibility` at 1** |

Twenty-eight write the calculated record, three the permanent one, and all three keep phase `b` on
F244.3f's ruling: what the phase records is where the evidence was found, and the block runs in the
precalc hook.

**One step per engine write, thirty-one of them — and the first attempt got this wrong.** The
subtask first grouped them by realm, five book steps and two ascension steps, on the argument that
the script's own paragraph layout is by realm and that `b:insulation` and
`b:marionette:strayedPackage` already cover several writes each. The review rejected it against
`CLAUDE.md`'s *Architecture* rule — "Each engine write is its own step carrying its provenance
citation" — and, more decisively, showed the grouping **cannot express the order**:
`SETSTAT(U,SRangedType,0,30)` sits on the *third line of the Chaos arm*, after Wall Crusher and
Armor Piercing and before the Life arm's Exorcise, and one ascension step cannot be both before and
after it. Ordering is what this whole item exists to get right, so a shape that cannot state it
fails on its own terms, not only on the contract's.

Reworked to thirty-one. `b:marionette:ascensionRangedType` now sits between
`b:marionette:ascension:armorPiercing` and `b:marionette:ascension:exorcise`, which is exactly
`UnitCalcPre.CAS` 271-272-275. **The thirty-one-step build is byte-identical to the seven-step build
on all 52,440 digest cases**, so the rework moved provenance and order, not numbers.

The bodies come from one table, `MARIONETTE_OWNED_GRANTS`, which the package's display list reads
too; the thirty-one `statStep` calls are written out rather than mapped because a formula id is
discovered by matching the literal constructor call that opens with it, so a generated id would
carry no anchor.

### The one number that moves: a region-`b` grant is too late to refuse a curse

Three Life books grant `AIllusionImmunity`, and `illusionImmunity` is a member of
`ILLUSION_IMMUNITY_GATED_CURSES`. While the grant was hoisted into the ability map before the
sequence began it stood on the record ahead of every `debuffs` write, so a Channeler-owned
Marionette refused Mind Storm and Vertigo. It is a region-`b` write now — two phases after
`debuffs:mindStorm:cast`, with only `a` between them — so both curses land.

`marionetteIllusionImmunityStripsMindStormWarlord` asserted the refusal at dmgToB 2.000. It is now
`marionetteRegionBGrantDoesNotRefuseMindStormWarlord` at **0.800**, asserting the opposite, and its
own desc named that number as the alternative. The mechanism it used to pin is pinned twice over by
`illusionImmunityGatesMindStorm` and `illusionImmunityGatesVertigo`, which state the immunity on the
card and are untouched — a *stated* Illusion Immunity still refuses, because the card's mark rides
the template seed. `runImmunityRefusalMatrix` (`tools/unit_checks/ability_origins.js`) carried a
comment saying the Marionette package was the Illusion arm's grant counterpart; there is no grant
counterpart any more and there cannot be one.

### Fifteen new record fields, and `bless` forced a fifth cast route

Eleven flags (forester, mountaineer, stoningImmunity, healer, counterImmunity, illusion, bless,
bloodSucker, createUndead, invisibility, healingAura) and four values (stoningTouch, exorcise,
destruction, regeneration). Six of them — forester, mountaineer, healer, counterImmunity,
createUndead, healingAura — have no control in any version and no reader in the calculator, but each
stands for a real engine flag (`AForester`, `AMountaineer`, `AHealer`, `ACounterImmunity`,
`ACreateUndead`, `AHealingAura`), so they are record fields rather than retired keys. That is the
line F198 and F244.3e drew: no engine flag means not an ability key, and these have one.

`regeneration` is the branch's only **increment**,
`SETSTAT(U,SRegeneration,0,GETSTAT(U,SRegeneration,0)+2)`. The old code assigned 2. Nothing else
writes the key today, so the two agree — but the record is what would carry a second writer.

`buffs:bless:cast` is the fifth time this mechanism has forced a cast step (after `resistMagic` and
`discipline` in F244.3d, `haste` in F244.3e, `spellLock` in F244.3f). `bless` has no `template` row,
so once it became a record field the seed would have dropped every card's Bless mark in all five
versions.

**An open question the gap text raises and does not settle:** every reconstructed *reader* of the
flag is `GETENCHANTMENTFLAG(U,EncBless,0)`, selector 0, the aggregate
`Units.RecalculateUnits.pas` builds by OR-ing base/item/combat/overland; the only reconstructed
permanent writer is Consecration's city-enchant grant in `COSpell.CAS`, not the Bless spell; and
`COSpell.CAS` also writes `SETCOMBATENCHANTMENTFLAG(TU,EncBless,1,1)` on combat entry. Whether
`bless` belongs on the permanent record at all is not decided by anything in the tree.

### `TRANSFORM_SEED_CARRY` is gone, and `luckyPhaseB` with it

The carry list was F244.3b's one declared exception. Its last two entries were this branch's
`resistMagic` and `wallCrusher`. `seedNonStatRecordFields` now throws unconditionally on a
transform-granted seeded key with no template row, and the check that walked the carry list is
replaced by the stronger claim read off the two sources instead: a transform may write a seeded key
only where that key has a `template` or `immunities` row (which is what keeps Sancta Basilica's and
Pillar of Faith's `lucky` and `magicImmunity` legal).

`luckyPhaseB` was set beside the Life-book `lucky` grant. It is write-only — `drift_class_sweep.js`
named it as one of the two standing examples — and it stands for no engine flag: the grant is
`SETSTAT(U,ALucky,0,1)` and nothing else. Retired via F198's route. Its one probe,
`derivation_stages.js:73`, asserted `phaseOf({lucky:true, luckyPhaseB:true}) === 'c'`, which the
line above it already asserted without the flag — vacuous since the day it was written.

### Two origin rows were simply missing

`bless` and `bloodSucker` were granted by `deriveMarionettePackage` and had **no** `regionB` row in
`ABILITY_KEY_ORIGINS`. Nothing caught it, because no check required a transform-written key to have
a row naming that transform — `TRANSFORM_WRITES` is checked against the transform, and the origin
table is checked against controls and steps, but the two were never joined on this axis. Worth
knowing for whoever audits the table next.

### Measured

`derivation_equivalence`: **2,952 of 52,440**, and **no stat field moves at all**. Two classes:
`abilities.bloodSucker` true→false, 522 in each of the four versions whose control does not offer
it, and `abilities.exorcise` 3→undefined, 467 in each MoM build. Zero Warlord cases — the digest's
identity axis does not select a hero type 48, so the Marionette path is invisible to it and was
probed separately.

Both classes are F253.1: a raw-supplied key with no `template` row for that version is erased.
Whether that is inert was **measured, not assessed** — a probe patched each key back onto the derived
unit and re-ran `resolveCombat`:

| | MoM 1.31 | MoM 1.60 | CoM 1 | CoM2 | Warlord |
|---|---|---|---|---|---|
| `exorcise` 3 | inert | inert | 8.0 → 33.6 | 8.0 → 14.4 | 8.0 → 14.4 |
| `bloodSucker` | inert | inert | inert | inert | 8.0 → 10.0 |

Each key moves a number in exactly the versions where its `template` row keeps it seeded, so every
erased case is inert. `resolution:exorciseTouchRider` is `SCOPE_COM_PLUS` (`steps.js`) and the
Blood Sucker rider gates on `p.version === 'com2_warlord_1.5.12.9'`
(`combat_fear_and_touch.js`), which is why.

Seeded record fields 50 → **64**. Keys with no origin row in the version: MoM 21 → **30**, CoM 1
20 → **28**, base CoM2 20 → **27**, Warlord 0. No fixture needed retriage (running total across the
run: 3c five, 3d zero, 3e zero, 3f zero, 3g zero).

The readers behind the two classes, enumerated rather than assessed: `exorcise` is read by
`abilities.js`, `combat_special_attacks.js`, `combat_fear_and_touch.js`, `combat_effects.js`,
`combat_phases.js`, `combat.js`, `stats_origins.js`, `stats_identity.js`, five `presets_*.js`,
`ui_card.js` and `ui.js` — and every one of those paths is version-gated or unreachable in MoM:
`resolution:exorciseTouchRider` is `SCOPE_COM_PLUS` (`steps.js`), `ui_card.js`'s
`modernSpecialValues` returns `{}` unless the version starts with `com2` and reads controls rather
than the derived map, and `ui.js`'s `RIDER_LABELS` labels riders the resolver emits.
`bloodSucker` is read by `abilities.js`, `combat_effects.js`, `combat_phases.js`, `combat.js`,
`stats_origins.js`, `stats_identity.js` and `presets_warlord_effects.js`, and its rider gates on
`p.version === 'com2_warlord_1.5.12.9'` (`combat_fear_and_touch.js`). Neither key appears in any of
the four `units_*.js` rosters — no `ABILITY_DEFS` entry matches them from a roster string in a
version where the control is hidden — and share state carries control state, not the derived map.

### The vacuity sweep confirmed the flip on its own

`marionetteIllusionImmunityStripsMindStormWarlord` declared `a.ability.mindStorm` as a deliberate
vacuity: with the curse refused, ablating it changed nothing, and the declaration is what kept
`preset_vacuity_sweep` quiet. After the flip the sweep reported that declaration **stale** — the
mark now moves the number, so it needs no declaration at all. The fixture's vacuity block is gone
and the sweep is byte-identical to the F244.3f baseline again.

That is a second, independent confirmation of the ordering change, arrived at from the opposite
direction: the fixture was written because the term was inert, and the sweep noticed the moment it
stopped being. A vacuity declaration written for a rewritten fixture without re-running the sweep
would have hidden it.

### The checks two mutation batteries forced

Twenty-three wrong implementations across two rounds, each applied and reverted. Round 1, against
the seven-step build, caught **three of six** it could apply:

| Mutation | Round 1 | After section 13 |
|---|---|---|
| swap the ascension realm arm and the projectile retype | **passed** | caught |
| move Illusion Immunity from three Life books to two | **passed** | caught |
| drop the book term from a step's gate | **passed** | caught |
| the Life ascension arm loses Bless | caught | caught |
| the Sorcery five-book grant loses Resist Magic | caught | caught |
| `exorcise` leaves the value-write list | caught | caught |

The three passed for one reason: **nothing asserted a threshold, a gate or an intra-phase rank.**
The origin table and the version scopes say a step exists and where it may run; neither says what
admits it or what it writes. Section 13 of `tools/unit_checks/ability_origins.js` now asserts every
threshold on both sides of its boundary, calls each gate directly (F244.3f's technique), and checks
the whole chain order against `statExecutionTrace` for a saturated ascended Chaos Marionette — the
one shape in which every step fires.

**The reviewer then broke the Regeneration check, which was the fourth vacuous probe of this run.**
It injected a step that called the correct helper and *then* assigned `u.regeneration = 2`; all
22,498 assertions passed, because the check tested the table helper directly and only asserted that
the captured step's `apply` was a function. It now takes the apply off the **composed step** and
runs it, which is the difference between testing the rule and testing the step that is supposed to
follow it.

Round 2, against the thirty-one-step build, added the reviewer's own mutation and the
zero-valued-grant one, and all thirteen are caught.

Four of round 1's ten reported `SKIP` rather than a result: the anchors were written with LF and the
sources are CRLF, so the replacement matched nothing. **A mutation battery that reports SKIP has
proved nothing**, and the line reads almost like a pass.

### What the review changed, beyond the rework

Three of the eight findings were citation defects of the same family this run keeps producing.

- `marionettePackage` had stopped citing `UnitCalcPre.CAS` 269-273 while still deriving
  `ascensionRangedType` from it. Restored.
- `b:marionette:ascensionRangedType` cited the Chaos arm alone, showing `IF (PRIMARY=3)` but neither
  the ascension gate nor the branch entrance, both of which its `when` carries. It has three
  citations now, the shape the reviewer confirmed `ascensionBooks` already had.
- **The charge-store citation was gamed and said so.** The first revision cited 354-362 for
  `SETSTAT(U,SSpellCharges,1,SCHARGE)` at 360, reaching back to pick up the Enchanter retort's `IF`
  — which gates nothing there — and wrote a comment admitting the span existed only to satisfy the
  audit. Disclosure does not make a citation true, and the audit's own output was then wrong. The
  span is gone: the write is a *mention* now, and what the remaining citations carry is the two
  `SCHARGE` assignments that decide the value. There is no honest span for line 360 — it is
  unconditional in its region and its gate is the branch entrance 270 lines above.

The seed guard was truthiness-based (`!!marked[key] && !supplied[key]`), so a transform writing an
unseeded **value** key to `0` read as absent and was seeded away instead of halting. It compares the
two maps now, with a `!= null` term so a legitimate *deletion* — `deriveOutlanderReformRecord`
strips its derived output names — still passes. This is F253.1's territory and the item should know
about it.

### The ascension retort tail — and the reachability claim that was wrong

`UnitCalcPre.CAS` 303-356 is sixteen `IF RETORT(W,…)` blocks holding twenty-two conditional writes,
of which at most eighteen run for one primary realm (Specialist's five arms are one `IF (PRIMARY=n)`
each); the unconditional `SETHEAB(W,48,HAArcanePower,2)` at line 257 makes nineteen.

**The first reason given for leaving it out was "no control, therefore unreachable", and that was
wrong** — the same shape as F244.3f's "therefore unreachable" that its own reviewer overturned.
`marionetteConjurer` *is* a control, and it stands for the same `RETORT(W,Conjurer)` that writes
`SETHEAB(W,48,HASoulLinker,2)` at line 347. One of the sixteen retorts is reachable from the page
today.

The real reason is that the tail's writes have no **target** in the calculator's record.

- `HASoulLinker`, the reachable one, is not a unit key at all. The calculator models Soul Linker as
  `soulLinkerAura`, a `nonRecord` **input** the user states — "Enter the strongest friendly
  side-maximum aura value" (`enchantments.js`) — read by `c:soulLinkerAura` and `e:soulLinkerAura`
  (`combat_abilities.js`). A step would have to write that input, turning a query field into a
  derived one. The magnitude a rank-2 hero ability confers is not in the tree either: nothing
  reconstructs `HASoulLinker` rank → aura value, so even a step that wanted to write it has no
  number. **A user who wants the effect can already state it**, which is the point of the input.
- Five more target keys the calculator does carry — `sage`, `mechanicalMaster`, `ritualMaster`
  (Sage Master, Artificer, Astrologer), `charmed` (Charismatic) and `spellLock` (Enchanter) — each
  the *second* write of that key, the strayed branch having made the first. All five need a
  wizard-retort control that does not exist.
- The rest are hero-ability ranks and overland stats the record does not hold at all
  (`HALeadership`, `HALogistics`, `HANoble`, `HASupplycommander`, `HAPrayermaster`, `HAChosenOf…`,
  `HAAEtherMaster`, `HAIrresistibleCharge`, `HADivineBarrier`, `HAArcanePower`, `APlaneShifting`,
  `SMaxMP`).

### Repo-wide staleness noticed and not fixed

Comments across `Calculator/` and `tools/unit_checks/` cite `SPEC.md`, which does not exist — the
contract is `CLAUDE.md`. It is one rename over **81** sites (counted 2026-09-07) and would have
swamped that diff, and every diff since.

## 2026-09-04 — F241: the touch-tooltip flake is F151's DOM dance, not a missed re-render

`Element is not attached to the DOM` at `tests/touch-tooltips.spec.js` was filed as a scroll that
did not wait for the render `applyPreset` causes. It is not that. `applyPreset` ends in
`recalculate()`, which is synchronous, so the render is complete before the `page.evaluate`
returns. What detaches the node lands **250 ms later**:

1. `recalculate()` ends `if (!_restoring) scheduleSaveState();` (`Calculator/ui.js:584`).
2. `scheduleSaveState` (`Calculator/ui_state.js:928`) arms a 250 ms `setTimeout` on `collectState()`.
3. `collectState` calls `getDefaultIds(version)` (`Calculator/ui_state.js:790`). On a **cache miss**
   that resets the whole DOM to the version's defaults and applies the live state back.
4. The restore re-renders, and `renderBreakdownGrid` (`Calculator/ui.js:327`) opens
   `grid.innerHTML = ''`.

So the first save for a version replaces every node under `#breakdownGrid`, once, a quarter second
after the test's last action. That dance is F151, already filed at priority row 71. F134 fixed one
observer that latched the transient; this is a second, and `modifier-trace-tooltips.spec.js:211` is
a third that survives on timing. Guarding observers is not the same as fixing the cause.

### The two sites were never symmetric

The item said both scrolls follow `applyPreset`. Only the second does; the first follows
`setValue(page, 'aAbil_highPrayer', true)`. More to the point the **targets** differ: `#aAtkMod` is
a static element of `index.html:160` whose `textContent` is rewritten in place, so it cannot
detach. Only the second target lives under `#breakdownGrid`. That is why only the second test ever
failed.

### Measured, not argued

A throwaway probe made the failure deterministic rather than sampled — which is what the flake had
resisted across three full runs:

| Probe | Unguarded | Guarded |
|---|---|---|
| rider node `isConnected` 600 ms after `applyPreset`, test otherwise idle | `false` (every run) | `true` |
| `elementHandle.scrollIntoViewIfNeeded` after that wait | `Element is not attached to the DOM` | scrolled |
| `MutationObserver` on `#breakdownGrid`, 600 ms after `setValue` | fires | silent |

The guard is `warmDefaultStateCache(page)` in `tests/helpers.js`: one `collectState()` inside an
awaited `evaluate`. It does not wait for the rebuild, it **takes** it — the armed timer then finds a
cache hit and its save is a plain snapshot.

The visibility wait the item prescribed would not have worked, and the review confirmed why against
the installed Playwright: both renders are synchronous, so `toBeVisible()` passes at once, and
`scrollIntoViewIfNeeded` resolves the selector to a fixed handle before acting through it. The
window is between resolve and act, not before the assertion. A causal *wait* does exist —
`page.waitForFunction(() => _saveTimer === null)` — but it only holds while a save is armed and
costs the full debounce.

`setValue` already carried this trick inline, gated on `id === 'gameVersion'`. That gate is why
every other trigger stayed exposed. The inline copy is gone and that branch calls the helper.

### Three sites, one cause

`scrollIntoViewIfNeeded` appears exactly three times in `tests/`. F241 named two; the review found
the third: the scroll at `tests/modifier-trace-tooltips.spec.js:216`, now guarded at line 180.
Its fixture declares `version: 'com2_1.05.11'`, so the cache is cold and the rebuild certain — it
survived only because `riderChainTooltips` happens to spend more than the debounce first. The
ruling was that leaving a known-exposed site unguarded while fixing two others is worse than the
fourth patch, when the review has already said where it is.

A fourth inline copy of the same trick still sits at `tests/modifier-trace-tooltips.spec.js:12`,
inside `configureTracedCards`'s `evaluate`. It is correct — it warms before the cards are
configured — and it predates the helper. Folding it in was out of F241's scope.

### Incidental, unfixed

`getDefaultIds` (`Calculator/ui_state.js:790-801`) has two unprotected edges. The
`collectFullState()` at line 794 sits outside the `try`, so a throw there leaves `_restoring`
stuck true — the DOM is untouched, but every later `recalculate()` stops saving. And
`applyFullState(saved)` is the first statement of the `finally`, so a throw there skips the
`_restoring` restore at line 800 *and* leaves the live page showing the version defaults it was
reset to. No valid state at today's call sites reaches either. Belongs with F151.

## 2026-09-04 — F244.3f: the strayed Marionette's eight writes take region-`b` positions, and Spell Lock needed a cast route

`deriveMarionettePackage`'s strayed branch grants nothing. Its eight keys are
`b:marionette:strayedPackage` (seven) and `b:marionette:spellLock` (one), at the ranks
`UnitCalcPre.CAS` gives them.

### The item's premise held this time — the first of the five that did

F244.3b found its key counts wrong, F244.3d an evidence claim wrong, F244.3e its phase assignment
wrong for every key. This one says "positioned `b` writes" and that is what they are: the
`!STRAYEDMARIONETTE!` block is lines 364-394 of `UnitCalcPre.CAS`, which is region `b`. Established
by grepping every `.CAS` for each engine flag before writing any code, not by trusting the census.

| Key | Line | Write | Selector |
|---|---|---|---|
| `transmuteEquipment` | 371 | `SETENCHANTMENTFLAG(U,EncTransmuteEquipment,1,1)` | 1 |
| `rebuild` | 374 | `SETENCHANTMENTFLAG(U,EncRebuild,1,1)` | 1 |
| `sage` | 377 | `SETHEAB(W,48,HASage,2)` | wizard hero record, type 48 |
| `mechanicalMaster` | 380 | `SETHEAB(W,48,HAMechanicalMaster,2)` | same |
| `ritualMaster` | 383 | `SETHEAB(W,48,HARitualMaster,2)` | same |
| `charmed` | 386 | `SETHEAB(W,48,HACharmed,1)` | same |
| `arcaneWard` | 389 | `SETHEAB(W,48,HAArcaneWard,2)` | same |
| `spellLock` | 394 | `SETOLENCHANTMENTFLAG(U,EncSpellLock,1,1)` | 1 |

Every write is *permanent*, and it is still region `b`: what the phase records is where the
evidence was found, and this block runs in the precalc hook. The four `SETHEAB` values are ranks,
not flags, so they went on `POSITIONED_GRANT_VALUE_WRITES` beside `poison` and `lifeSteal`.

### Why two steps and not one

Line 394 sits *after* `!NOLONGERSTRAYEDMARIONETTE!` (392). The skip at 368,
`IF (GETOLENCHANTMENTFLAG(U,EncSpellLock,1)>0) THEN { GOTO "NOLONGERSTRAYEDMARIONETTE"; }`,
refuses the seven writes on a Wanderer that is already locked; it does not refuse the eighth. One
step could not carry two different gates.

### The read side is real, and "unfalsifiable by input" was the wrong conclusion

Two blocks 298 lines later open on the permanent flags the package wrote:
`GetEnchantmentFlag(U,EncTransmuteEquipment,1)` at 669 and `EncRebuild` at 683. So
`b:transmuteEquipment:heroAugment` reads `u.transmuteEquipment` off the record now instead of the
branch constant, and `b:rebuild` already read `u.rebuild`.

The first revision of this subtask recorded those reads as unfalsifiable, on F244.3e's
`u.powerEngine` precedent: no control can set the flag, so no *input* reaches the false arm, and
only a rank mutation (M6/M7) fails. **The review showed that reasoning is wrong, and it is worth
carrying forward because F244.3e's entry makes the same claim.** A predicate is an ordinary
function. Wrapping `statStep` for one derivation keeps the composed steps with their live closures,
and the gate can then simply be called on a record no control can build. Five wrong implementations
that passed every derivation-level assertion now fail:

| Mutation | Caught by |
|---|---|
| package drops the `!u.spellLock` skip | `packageGate({spellLock:true})` |
| the Spell Lock write gains a skip it must not have | `lockGate({spellLock:true})` |
| Transmute augmentation reverts to the branch constant | `transmuteGate({transmuteEquipment:true})` on an *owned* run |
| either `SETHEAB` per-write skip dropped | `apply({sage:1})` must leave 1 |

The limit is on the reachable **inputs**, not on the claim. Rank mutations are a fallback, not a
substitute. 20 mutations run in total across both rounds, all reverted; **18 fail a check**, and the
two that do not (the hero-region terms on `deriveMarionettePackage` and `b:transmuteEquipment:heroAugment`)
are covered by their own predicate assertions instead.

### Three things the first revision got wrong

1. **The per-write `IF (GET…=0)` skips are not no-ops.** They were dropped with a comment saying a
   constant assignment cannot change a value already present. True of the two `SETENCHANTMENTFLAG`
   booleans, false of the five `SETHEAB` ranks: a unit holding Sage 1 keeps 1, where an ungated
   write raises it to 2. All seven are modelled now, and the Sage-1 case is asserted.
2. **The `ISHERO` gate was missing.** `UnitCalcPre.CAS:81` opens the hero-only region that holds the
   whole Marionette block and both later augmentations; `deriveMarionettePackage` tested version and
   hero type only, so a record stating type 48 with `isHero` false took the strayed branch. Two
   check identities in `ability_origins.js` constructed exactly that, which is why the invariant
   could not simply be asserted. Enforced, and the augmentation step carries the region term too —
   it lost it when its gate stopped being the branch constant.
3. **The Spell Lock span cited an `IF` that gates a different write.** Line 368's skip does not
   gate line 394; both arms converge on it. Both formulas now cite the branch entrance (lines
   80-92) first and the local block second, with the comment saying which is which.

### The defect the measurement caught: Spell Lock lost its cast route

`spellLock` becoming a record field with no `template` row means the seed refuses the card's mark —
the mechanism F244.3d named and F244.3e hit for `haste`. The first digest run showed
`abilities.spellLock` going true → false in **all five** versions, including `com_6.08`, where the
control is offered and `combat_special_attacks.js:155` reads the key to refuse Exorcise. That is a
live user-visible regression, not a published-map artefact. `buffs:spellLock:cast`, CoM 1 only, is
the fix, and it took the movement in CoM 1 to zero.

Worth carrying forward: **the digest is what found this, not reasoning about the key.** The
`spellLock` origin row already said `buffs` / `SCOPE_COM1`; nothing in the code said the seed would
stop honouring it.

### Erasure census, re-measured (F253.1 inherits it)

50 seeded record fields now (was 43). Keys with no origin row at all in the version, and therefore
silently erased when a caller supplies them raw: **21** in each MoM build, **20** in CoM 1 and in
base CoM2, **0** in Warlord. The five with no control anywhere — `transmuteEquipment`, `sage`,
`mechanicalMaster`, `ritualMaster`, `arcaneWard` — joined every non-Warlord list, and `spellLock`
joined all but CoM 1's. Zero fixtures tripped: no preset and no roster supplies any of the eight.

### Digest

628 of 52,440, every one `abilities.spellLock` true → false, 157 in each of the four versions that
do not offer the control. No stat field moves, and CoM 1 is byte-identical. Unchanged by the
revision round: the hero gate and the seven restored skips move nothing, because every state they
separate is unreachable.

**The "so it is unreachable" half of that was wrong, and the review is what caught it.** Spell Lock
is a castable unit enchantment in base CoM2 and Warlord too — `spells.ini` [54] in both, Realm 2,
casting cost 100, `EnchantmentID=26` — and the shared modern executable refuses Exorcise on it
(`Combat.ApplyAttack.pas`, the `aflags.exorcise and not … EnchantmentFlags[EncSpellLock]` gate).
The control is hidden outside CoM 1 and `combat_special_attacks.js` reads the key only for
`com_6.08`, so a Spell-Locked Fantastic target takes Exorcise at **0.6** in base CoM2 and Warlord
where it should take 0 — measured, `scratchpad/probe_exorcise.js`. That is a pre-existing
faithfulness defect this subtask exposed and did not fix. The hidden control is part of the defect,
not evidence that the state cannot occur.

### Spell Lock was fixed here, not deferred (user's ruling, round 2)

The paragraph above reports the scope defect as pre-existing and unfixed. The user ruled that it
be fixed inside F244.3f, so it was. Nine sites moved together:

| Site | Was | Is |
|---|---|---|
| `enchantments.js:72` subgroup | `CoM only` | `CoM, CoM2 & Warlord` |
| `abilities.js:17` Exorcise tooltip | Spell Lock named under `CoM 1:` | named in the general paragraph |
| `stats_identity.js` step gate | `isCoM1` | `isCoM1 || isCoM2` |
| `steps.js:182` | `SCOPE_COM1` | `SCOPE_COM_PLUS` |
| `stats_origins.js:1052` | `SCOPE_COM1` | `SCOPE_COM_PLUS` |
| `stats_manifests.js` | CoM 1 chain only | plus both modern chains |
| `combat_special_attacks.js` | `version === 'com_6.08' && hasAbil(...)` | `hasAbil(...)` |
| `PROVENANCE[spellLock:cast]` | `versions=com_6.08` | all three CoM-era engines, still UNVERIFIED |
| `ability_origins.js` claim 7 + `tests/exorcise-f43.spec.js` | pinned the defect | pin the fix |

**Measured against the real change, not the trial.** Digest movement versus the pre-F244.3f
baseline fell **628 to 314**, and the 314 survivors are `abilities.spellLock` in the two MoM
builds alone — correct, since neither MoM `spells.ini` has the spell and
`resolution:exorciseTouchRider` is `SCOPE_COM_PLUS`, so no MoM build routes to the rider at all.
No stat field moves. The probe flips as predicted: a Spell-Locked Fantastic target takes
Exorcise at **0** in all three CoM-era engines, where base CoM2 and Warlord gave 0.6 before;
unlocked cases are untouched at 0.8 (CoM 1) and 0.6.

**A regression test asserted the defect.** `tests/exorcise-f43.spec.js` is tagged `regression`
and anchored to F43, and two of its expectations — `report.gates.spellLock` and
`report.matrixSpellLock` for the two modern versions — recorded the control being hidden there.
Both flipped. What F43 itself established is asserted unchanged in the same file: the two DOS
names stay gated (`gates.dispelEvil` / `.exorcise`) and the modern Exorcise mechanic is
undisturbed (`unaffected`, whose cases carry no Spell Lock and therefore cannot move). A third
assertion was added rather than edited — `lockedExorcise`, the number the correction moves —
because nothing in the file reached it before. Worth remembering: **a regression tag says a test
is pinned to an observed bug, not that its expectations are right**, and this one had been
recording a second bug beside the one it was written for.

**The tooltip was the same trap one level down, and the first attempt walked into it.** The
Exorcise tooltip carried "Spell Lock blocks it" inside its `CoM 1:` paragraph, and
`exorcise-f43` asserts `toContain('Spell Lock blocks it')`. The first fix reworded the line to
keep that substring so the assertion would keep passing. That is a **mechanical** pass of the
same shape as the span the round-1 review rejected — enlarging a citation until the audit saw
an `IF`. What matters is whether the tooltip is *true*, not whether it still contains a phrase.

`Reference docs/Tooltip style guide.md` settles it without judgement: an ability an **opposing**
unit holds that blocks the effect goes on the `Opponents with … are unaffected.` line, which is
the file's fixed vocabulary for enemy-held blockers, and the tooltip's own `Versions:` line
already scopes the whole thing. So the blocker belongs beside Magic Immunity:

```
before  Opponents with Magic Immunity are unaffected.
        … CoM 1: … the entered value only records
        that the common 0x0800 flag is present. Spell Lock blocks it.
after   Opponents with Magic Immunity or Spell Lock are unaffected.
```

and the assertion changed with it, to the canonical line. Longest tooltip lines are 67 and 44
characters against the guide's 75 (`mechanical-expert-f196` enforces that limit for its own).

**The lesson, which is the same one twice in one subtask:** when a change makes an existing
assertion fail, the question is which of the two is now wrong. Preserving the input that keeps a
stale assertion green answers it by assumption.

### Round-2 review: widening the control made a gate reachable, and one claim was simply false

**The widening paid for itself in coverage.** `b:marionette:strayedPackage`'s `!u.spellLock`
gate was recorded above as unfalsifiable by input, on the ground that nothing could put the flag
on a Warlord record before region `b`. Widening the Spell Lock control to Warlord made exactly
that state reachable from the page: a card-stated Spell Lock reaches the record at
`buffs:spellLock:cast`, closes the skip, and the Wanderer loses the package **and** the two
later augmentations that read the flags it would have written — 5/5/10 instead of 9/9/11.
Mutation M9 is now caught by a full derivation, not only by the predicate probe. A control's
version scope was load-bearing for test coverage, which is not where one looks for it.

**One claim was false, not merely imprecise.** The step comment said the MoM builds have
"neither the spell nor the Exorcise rider". The second half is right; the first is wrong.
`Reference docs/MoM binary analysis.md` decodes mask `0x00004000` as **Spell Lock** in the
unit-enchantment table read from all three DOS executables, so both MoM builds have the
enchantment. What they lack is a *reader*: the same file's comparison table records
`Extra exclusion: none` for MoM's Dispel Evil against CoM 1's `[bx+0x19] & 0x40`, and the one
reconstructed test — `combat.c`'s `& UE_SPELL_LOCK` — sits at com1 addresses inside the Exorcise
arm. So in MoM the flag reaches no modelled number. Whether a control that moves nothing should
still be offered there is a decision, and F244.3f did not take it: the ruling it had named
`SCOPE_COM_PLUS`.

**Two corrections to the gap text, which had again claimed more than it could.** It said
`Combat.ApplyAttack.pas` proves the *permanent* record carries the flag. It does not:
`Units.RecalculateUnits.pas` builds `EnchantmentFlags` by OR-ing the base, item, combat and
overland layers, so the reader sees an **aggregate** and cannot say which store supplied it.
And the enumeration of reconstructed writers was missing a fifth, Nodeborne Souls'
Sorcery-node grant in `EnterCombat.CAS`. Both fixed. Third time in this run that an entry's
evidence claim had to be narrowed after review.

### Other engine writers of these keys, none of them modelled

Found while checking the premise, and relevant to whoever takes F244.3g and F147:

- `transmuteEquipment` has writers besides the package, none with a control. **This makes F147's
  premise wrong**: it called the flag "a redundant second home" for
  `b:transmuteEquipment:heroAugment`, and the flag is now that step's only input as well as a real
  cast target. F256.1 (2026-09-08) corrected F147's body and re-read the scripts: the three-writer
  count above was low. The cited enumeration lives on the `transmuteEquipment` entry in
  `Calculator/stats_origins.js` and is not repeated here — the grep that found it must range over
  **all** shipped scripts, not the four files the earlier reading happened to open; the GPT review
  round is what caught that, in `COSpell.CAS` and `SpellMysticSurge.CAS`. Rust's clear of the same
  flag is one of the eight and belongs to F242, which is a second reason F147 must not delete the
  key: a clear needs something to clear.
- The ascension block's retort tail (`UnitCalcPre.CAS` 303-356) writes `HASage`,
  `HAMechanicalMaster`, `HARitualMaster`, `HACharmed` and `EncSpellLock` again behind five wizard
  retorts. F244.3g's, with the rest of the owned branch.
- The `SRanged +2` in the Transmute augmentation is ungated in the script
  (`UnitCalcPre.CAS` 675-676) while the step applies it only to a `marionetteRangedSlot` channel.
  Predates this subtask and moves numbers.

### A tooling limit worth knowing

`hasImplementationWrite` (`tools/provenance_audit.js`) recognises `SETSTAT`,
`SETENCHANTMENTFLAG` and `SETCOMBATENCHANTMENTFLAG` but **not `SETHEAB` or
`SETOLENCHANTMENTFLAG`**, both of which the shipped Warlord scripts use. A citation carrying only
those verbs is rejected as writing nothing, so it has to be widened until it swallows an unrelated
`SETSTAT` — which is exactly the "span proves something else" shape the audit exists to prevent.
`marionette:spellLock`'s local span reaches back to line 374 for that reason alone.

## 2026-09-03 — F244.3e: the reform's last seven grants take positions, none of them in region `b`, and F209's `flying` ruling falls

`applyOutlanderReformGrants` is `deriveOutlanderReformRecord` and grants nothing at all. Its seven
remaining ability writes became three different things, and the item's premise — that they are
region-`b` grants — did not survive reading the scripts.

### Where the seven writes actually are

`UnitCalcPre.CAS` makes none of them. Its one Anti-Gravity block, `!NOZOMBIEMASTERY!+5` onwards, is
an **overland stack scan**: it reads `EncHaste`, `AIllusionImmunity` and `EncPowerEngine` on
neighbouring transports and writes `AStealth`, a movement stat outside the calculator's record. It
is guarded by `IF INCOMBAT(U) THEN { GOTO "NOTEMPORALDRIVE" }` and makes no per-unit grant.

| Key | Real site | Selector | Became |
|---|---|---|---|
| `haste` | `CreateUnit.CAS` 686-692, `OverlandEndTurn.CAS` 649-657 | `ABase` | `training:temporalDrive` |
| `flying` | same block, Sailing branch | 1 | same step |
| `illusionImmunity` | same block, Sailing branch | 1 | same step |
| `energyWeaponry` | `UnitCalc.CAS!COMBATOVERRIDE!` `SETSTAT(U,AFDoom,0,1,2)` | 0 | `d:energyWeaponry` |
| `psychoForce` | no engine flag | — | `reform.psychoConverter` + a positional gate |
| `pneumaField` | no engine flag | — | `reform.pneumaReactor` + the same gate |
| `temporalGravityDrive` | no engine flag | — | gone; it was a label for the Sailing branch firing |

The three with no engine flag took F198's route, the one it gave `battleArmor`, `magitekEngine` and
`sapiensEligible`: a gate label the calculator invented is a `reform` field, not a key on the unit's
ability map, and it leaves `ABILITY_KEY_ORIGINS` entirely.

### F209 / F202: the last of the four rulings

F202's first exclusion said a permanent write carrying no stat delta earns no step. `stats.js` used
to state it in as many words beside `bombsGrenadesFlying`: "both are permanent writes that set flags
and movement alone, with no stat delta, so neither earns a step." F244 overturned that half.
`fieryBlade` fell in F244.3c, `powerEngine` and `discipline` in F244.3d, and `flying` here — **all
four are now decided and none of F209's rulings still stands on the retired criterion.**

`flying` is the *ordinary* shape, both sides positioned: `training:temporalDrive` writes it and
`b:bombsGrenades`'s qualification gate (`GETSTAT(U,AFlying,1)`) reads it off the record. `haste` and
`energyWeaponry` are the third shape F244.3d found for `resistMagic` — writes positioned, no read
row — because their only readers are combat resolution over the finished map (`combat.js`'s
attack-repeat gate and melee-Doom decision), which F202's *second* exclusion still covers.

### Two things that cost time

**Positioning a training grant drags the cast write in with it — again.** `haste` has no `template`
row (its only control is a cast enchantment), so once `training:temporalDrive` made it a record
field the seed refused the card's mark and `buffs:haste:cast` became its only route. That is the
third time in this run: F244.3d hit it for `resistMagic` and `discipline`. The step reads the
supplied `cardAbilities`, not the post-transform map, which is the defect F244.3d's review caught.

**`u.powerEngine` and `u.armorclad` are value-identical to the constants they replaced, so the
"record read" claim is unfalsifiable by input.** Swapping `u.powerEngine` back to
`outlanderReform.powerEngine` moves no number and fails no check. What *is* falsifiable is the
**rank**: moving `training:temporalDrive` ahead of `training:powerEngine` in the chain manifest
fails, because the flag is not on the record yet. A mutation on the chain order is the only
instrument that reaches this class of claim; a mutation on the expression is not.

### Measured

Digest 2,260 of 52,440, every one inside the published `abilities` map; no stat field moves.

- 1,988 = 497 × 4 non-Warlord versions, `abilities.flying` `true → false`. The Flying control is
  Warlord-only (`abilities.js`, `subgroup: 'Warlord'`), so outside Warlord the key has no
  `template` row and no seed; the digest generator supplies every control key in every version
  regardless of gating. No preset and no roster supplies `flying` at all. Same class as F244.3d's
  1,146 DOS `abilities.discipline` cases.
- 155 `pneumaField` + 117 `psychoForce`, Warlord, `true → undefined`: the keys that stopped being
  keys.

The F253.1 erasure census, re-measured: of 43 seeded record fields, **15 have no origin row at all
in each of the three DOS builds, 14 in base CoM2, 0 in Warlord.** F244.3c measured 13 per
non-Warlord build; `psychoForce` and `pneumaField` left the list, `powerEngine`, `flying` and
`energyWeaponry` joined it, and `discipline` joined the DOS three alone.
- **Warlord `flying`, `haste`, `illusionImmunity` and `energyWeaponry`: zero.** Which is also what a
  dead step looks like, so eleven mutations were run and reverted; all eleven fail a check.

F253.1 inheritance: **zero fixtures tripped.** `tests/f20-source-order.spec.js` supplies
`psychoForce` and `pneumaField` raw, and still passes — its anchor comparison runs over the
*execution* trace, which carries a skipped step, not over applied writes.

The `flying` consumers were enumerated rather than assumed: a per-file scan over every
`<script src>` in `index.html` found exactly one read of the key in the whole manifest,
`stats.js`'s `bombsGrenadesActive`, which is Warlord-only through `explosiveEligible`. Every other
occurrence is the control definition, the origin row, a record-field list, or the step's own write.
No roster file carries the key in any version, and no preset supplies it.
No `ui_*.js` reads a derived `.abilities` map at all — the five occurrences of `.abilities` there
are preset input maps, saved-state maps and roster ability-name lists — and `collectState` reads
DOM control ids, never a derivation, so no published value reaches share state or `localStorage`.

### The review's one real defect, and why the check missed it

Removing the three names from `DERIVED_OUTLANDER_STATE_KEYS` also removed their **strip**, so a raw
`psychoForce: true` rode the input straight into the published map — contradicting the same
function's declaration that they are not ability keys. The two facts had been carried by one list:
"this build produces the name" and "a caller may not supply it". They are now two lists,
`DERIVED_OUTLANDER_STATE_KEYS` and `RETIRED_OUTLANDER_STATE_KEYS`, stripped by the same loop, with
only the first in the origin table's key universe.

The check missed it because it asserted the *derived* case — a full reform set produces no such
key — and a raw input never goes near a reform gate. The replacement asserts the raw case for every
name on both lists. Blast radius was callers (fixtures, tools), not saved state: none of the three
was ever a control, so no share link or `localStorage` blob can carry it as a control id.

The other two findings: Psycho Force shares the new `!COMBATOVERRIDE!` soldier gate with Energy
Weaponry and Pneuma Field, and its refusal is the only one of the three invisible in the ability map
— it writes a To-Defend delta — so deleting the predicate from `d:psychoForce` alone left every
check green. It no longer does. And a `SPEC.md` citation in a new gap: that file has not existed for
some time, the specification is in `CLAUDE.md`, and about eighty comments across `Calculator/*.js`
still cite it. This journal recorded the count as 68 on 2026-08-30 and left it open; it has grown.

The Anti-Gravity block turns out to have **four** entrances, not two: `OLSpell.CAS!NOHQ!+2..+9` and
`COSpell.CAS!NOHQ!+2..+9` repeat it verbatim on a newly summoned unit, with the same
`GETENCHANTMENTFLAG(U,EncPowerEngine,1)` guard. All four are permanent and idempotent, so one step
at the creation position stands for the set. The corpus's other `EncHaste` writers — Power of
Sorcery in `COSpell.CAS` and Mystic Surge — set the *combat* enchantment flag, a different record,
which is what keeps `buffs:haste:cast` UNVERIFIED rather than promotable.

## 2026-09-03 — F244.3d: the Outlander reform's four permanent writes take positions, and F209's `powerEngine` and `discipline` rulings fall

`applyOutlanderReformGrants` no longer merges Armorclad, Power Engine, Resist Magic or Discipline
into the ability map. Each is a `training` step in `combat_abilities.js` — `training:armorclad`
(which now writes the flag beside the +6 Defense its block already made), `training:powerEngine`,
`training:magitekScience` and `training:militaryDrilling` — and the transform supplies their `when`
through the `reform` record the way F198 did for Battle Armor and Magitek Engine.

### The script order, which is what the chain positions state

`CreateUnit.CAS`, inside the `!HASEVILPRESENCE!` enchantment block: Discipline 659-664, the
mechanical gate 677, Power Engine 680-681 with the Beam Weapon block **nested inside it** 693-699,
Armorclad 702-705 with Resist Magic **nested inside it** 706-708. `OverlandEndTurn.CAS`'s upgrade
pass runs Power Engine 414-420, Armorclad 425-430, Resist Magic 436-442 and Discipline 446-453, each
guarded on the marker the creation site left. The two entrances are one modelled step at the
creation position, for the reason `training:armorclad` already was.

Two of the reads are the script's own, not an invention: `training:magitekScience` reads
`u.armorclad` because the overland route is `IF (GETENCHANTMENTFLAG(U,EncArmorClad,1)=0) THEN { GOTO
"NOMAGITEKSCI"; }`, and `training:energyCannon` reads `u.powerEngine` because the overland beam
route is `IF (GETENCHANTMENTFLAG(U,EncPowerEngine,1)>0)`.

### F209 / F202, re-opened and settled for two of its four

F202's first exclusion was that a permanent write carrying no stat delta earns no step, so no step
could move the key and a record field would restate a constant. F244 overturned that half.
`powerEngine` and `discipline` were two of the four keys still standing on it; both now have a
`training` write, so the premise is gone and their readers moved to the record —
`training:energyCannon`, `d:energyCannonThreshold` and the post-chain Destruction block for the
first, `c:discipline` and the Combat-Discipline First Strike cancellation for the second.
`flying` is the one of the four left, and F244.3e owns it. `fieryBlade` fell in F244.3c.

`resistMagic` is a third shape and did **not** take a read side: its only reader is
`effectiveResistance:resistMagic`, an attack-specific step over the finished set, so F202's
*second* exclusion (a key whose readers are result fields has nowhere to take a rank) still holds
for it even though its writes are positioned.

### What positioning a key with a cast control costs

`resistMagic` and `discipline` are cast enchantments with no `template` row. Making either a record
field means the seed refuses the card's own mark, so each needed a `buffs` write of its own —
`buffs:resistMagic:cast` in all five chains, `buffs:discipline:cast` in the two modern ones, both
UNVERIFIED for the same reason `trueSight:cast` and `rebuild:cast` are. That is the general shape:
**positioning a training grant of a key whose control is an enchantment drags the cast write in with
it.** F244.3e and F244.3f/3g should expect the same for any key with a `buffs` origin row.

`discipline` is the first *value* field to arrive this way. The retired merge was
`discipline === 'combat' ? 'combat' : 'overland'`; the chain states the same precedence by order —
`training:militaryDrilling` writes `overland`, and the later `buffs:discipline:cast` overwrites it
with whatever the card says.

### The non-Outlander deletion

The `if (!outlanderWizard) delete …15 keys` block is gone; `research(key)` carries the term at each
read. Auditing the readers first was the cheap part of the change: every read inside the transform
was already `outlanderWizard && …` directly or through `sapiensEligible` / `powerEngine` /
`outlanderSoldier`, and exactly three reads live outside it — `abilities.rocketry`
(`blackpowderSource`), `abilities.energyBeamWeapons` (the two Energy Cannon constants) and
`abilities.explosive`, the last already gated through `sapiensEligible`. The first two now read
`reform.rocketry` and `reform.energyBeamWeapons`.

The visible consequence is that a non-Outlander unit keeps the raw research states in its
**published** ability map, where the deletion used to drop them. Nothing reads them there.

### What the review round changed

**A cast step must read the card's map, not the effective one.** `permanentCastFlagSteps` was
handed `markedAbilities` — the map *after* the pre-sequence transforms — so
`deriveMarionettePackage`'s book grants of `resistMagic` and `rebuild` were indistinguishable from
a cast. It takes `cardAbilities` (the supplied map) now. The bug was invisible today because
`TRANSFORM_SEED_CARRY` leaves the record already true, so a wrongly admitted cast wrote `true` over
`true`; **F244.3f/3g deletes both carries**, at which point it becomes a wrong answer.

Proving it needed the right instrument. `statTrace` carries only steps that *changed* something, so
the no-op was invisible there too and the first version of the check passed under the mutation.
`statExecutionTrace` records every visited step as `applied` or `skipped`, which separates "the gate
was false" from "the gate was true and the write changed nothing" — the exact distinction. Any
future claim about a positioned write whose value is already on the record has to use the ledger.

**Two UNVERIFIED gaps were factually wrong, and so was a third from F244.3b.** `OLSpell.CAS`
reconstructs the Resist Magic and Tactical Drill casts writing their permanent flags
(`!NOPERMENCHANT!-59` and `-5`), behind the Tattoo Magic research gate at `!NOPERMENCHANT!-74`; the
gaps now say what is known and what is not, and point at `OLSpell.CAS` rather than the compiled
read. The third is F244.3b's `rebuild:cast`, whose gap said the write is reconstructed nowhere —
`OLSpell.CAS!NOTMARKOFCONQUEROR!+5` is that write, **unconditional and in the step's one version**.
Its text is corrected; the promotion to VERIFIED is left to F250. A gap that misstates the evidence
landscape is worse than no gap, because F250 inherits it as a starting point.

**A defect the review found and this subtask did not fix.** Base CoM2 marks Discipline
`NonHero=True` (`spells.ini` [221]), and the control's own tooltip says it affects neither heroes
nor Fantastic units, but nothing in the calculator enforces either — before this change or after.
Warlord's [221] is `Tactical Drill` and carries **no** `NonHero`, so the two builds genuinely
differ and the Warlord rule needs its own reading. 36 hero cases per version in the digest. Left
for the user to schedule; positioning the write did not create it and fixing it moves numbers.

### Measured

Digest: 52,440 derivations, **1,146 differ — every one `abilities.discipline` in the three DOS
versions, from the card's raw value to `undefined`. No stat field moves; Warlord and CoM2 are
byte-identical.** The `discipline` control is not offered in the DOS builds and the retired
`disciplineVal` already gated on `version.startsWith('com2')`, so it never moved a number there;
the record simply no longer carries it.

Zero movement in Warlord is also what a step that never fires looks like, so it is paired with six
mutation tests, each reverted after running. All six fail a check: dropping `!!u.armorclad` from
`training:magitekScience`; dropping `!!u.powerEngine` from `training:energyCannon`; breaking
`disciplineActiveAt`; `training:armorclad` not writing the flag; dropping the `outlanderWizard`
term from `research`; and dropping `!!u.powerEngine` from `d:energyCannonThreshold`. The last was
caught only after a **step-trace** assertion was added: that step's write (`energyCannonToHit`) is
read solely inside the post-chain block that gates on the same flag, so a wrong gate there is
invisible in the finished record. Worth remembering — a step whose only consumer shares its gate
cannot be proved from output alone.

No preset and no roster in `Calculator/units_*.js` supplies `armorclad`, `powerEngine`,
`resistMagic` or `discipline` raw, so unlike F244.3c this subtask tripped **zero** fixtures on the
silent-erasure path F253.1 will make fail loudly.

## 2026-09-03 — F244.3c: the Lava Smelter grants take positions, and F202's `fieryBlade` ruling falls

`applyLavaSmelterGrant` is gone. Its five mineral-pair grants are `training:lavaSmelter:*` steps
(`lavaSmelterGrantSteps`, `stats_identity.js`), and `hasWarlordBlade` is now `hasWarlordBladeAt(u)`,
a read of `u.fieryBlade` at each consumer's own rank.

**Where the block sits.** `CreateUnit.CAS`:476-498, the `ISBUILT(C,BLavaSmelter)` block between
`!NOACADEMY!` (473) and `!NOLAVASMELTER!` (502), which puts the five chain entries between
`training:alumniOfAcademy:figures` and `training:survivalInstinctToBlock`. The retrain entrance is
`OverlandEndTurn.CAS`:523-551, one modelled step at the creation position the way `armorclad` is.
The only gate outside the mineral tests is permanent Fantastic — no race term, no hero term, in
either block.

**What re-opening F202 actually cost.** F202's stage-2 ruling was that a permanent write carrying no
stat delta earns no step, so `fieryBlade`'s grant stayed a pre-sequence constant while the key kept
a record *field* for `c:metalFires` to read. The stated blocker was that `hasWarlordBlade` gates a
step **and** a result field, and the result field could not take a rank. That premise is false in
the shape it was written: `effectiveWeapon` is computed after the run, so it can read `statUnit`,
the record the run leaves. Once it does, all four consumers read one value from one place, and the
constant simply disappears. The unwind was mechanical and moved no number.

**The read-back is what publishes them.** All five keys went onto `POSITIONED_GRANT_WRITES`. That
has a consequence worth recording, because two fixtures hit it: `resistElements`, `elementalArmor`
and `fieryBlade` have no `template` origin row in any version, so the post-chain read-back
*erases* a raw mark of one of them wherever the step is out of scope. That is F244.3b's `rebuild`
rule applied again, and it is invisible from the UI — the controls are the five `lavaSmelter*`
booleans and the `elemArmor` select, none of which names those calc keys. What it caught was two
node-check fixtures stating their case through a key the derivation no longer reads:
`resolution_steps.js`'s EncMagic arm (`fieryBlade: true`, restated as `lavaSmelterFieryBlade: true`)
and four `phases.js` targets (`resistElements: true`, restated as `elemArmor: 'resistElements'`).
Both had been passing on an input path the origin table does not model. F251.2 gives
`resistElements` and `elementalArmor` controls of their own and will restore the raw mark.

**Should the erasure halt instead?** `CLAUDE.md`, *Architecture*, says to fail loud on an
out-of-range value, and silently dropping a caller's mark is the opposite. `seedNonStatRecordFields`
already throws for one half of this — a *transform* granting a key with no `template` row and no
`TRANSFORM_SEED_CARRY` entry — but a key the caller supplies raw falls into the `else seed = false`
arm without a word. Measured while assessing whether to close that:

- 39 keys are in `SEEDED_NON_STAT_KEYS`. In each of the four non-Warlord versions, 13 of them have
  **no origin row at all**: `nausea`, `fieryBlade`, `armorclad`, `mechanical`, `rebuild`,
  `psychoForce`, `pneumaField`, `resistElements`, `elementalArmor`, `rage`, `blackpowder`,
  `energyCannon`, `wallCrusher`. Warlord has 0 such keys. A raw supply of one of those in a version
  that has no origin for it is unambiguously out of range, and throwing on it is ~15 lines.
- Scanning all 1,151 presets against that rule: **0 would halt**. So the cheap check is free today,
  and it would have caught 4 of the 5 fixtures this subtask found (`phases.js`'s four
  `resistElements` targets, which are `com2_1.05.11`/DOS).
- It would **not** have caught the fifth (`resolution_steps.js`'s raw `fieryBlade` in Warlord).
  There, `resistElements`/`fieryBlade` *do* have a Warlord origin row — the training step — but the
  step's gate reads a *different* input key (`lavaSmelterFieryBlade`), so the raw mark is erased
  even though the table says the key is reachable. Catching that needs the table to record which
  input key admits each write, which is not in it. That declaration is what F252.1–F252.3 build.
- The wider rule "throw whenever a supplied key has no `template` row" is wrong and must not be
  written: 20-22 keys per version lack one, the nine curses among them, and their `debuffs:*:cast`
  steps read `marked` rather than the seed. It would fire on every cursed unit.

Blast radius of the cheap halt: the roster path is covered by INV-4 (`roster-smoke.spec.js`), the
matrix supplies control keys rather than calc keys, and a saved state that fails to apply is already
specified to halt and be discarded. Nothing in `units_*.js` mentions the three Lava keys.

**Anchors moved, then two were trimmed.** The five `PROVENANCE[lavaSmelter:*]` comments went onto
the steps byte-identical, keeping the anchor names (`resistElementsAlias`, `elementalProtection`,
`flameBlade`) as the step ids so three of the five `provenance_verified_anchors.json` bindings did
not move at all. The review's blocking finding was the other two: `resistElementsAlias` and
`elementalProtection` also carried `Combat.ResolutionHelpers.pas` and `MODDING.INI` spans proving
the flag's *effect*, which `effectiveResistance:resistElements`, `effectiveDefense:resistElements`
and `effectiveDefense:elementalArmor` (`combat_effects.js`) already own. Six spans came off in the
revision round and both anchors were re-pinned. What is left proves the write and nothing else:
`CreateUnit.CAS@span:23` ends on `SETENCHANTMENTFLAG(U,EncElementalArmor,ABase,1);` with the
`EncResistElements` line above it, and `OverlandEndTurn.CAS@span:23` carries both retrain writes
behind their "does it already have it" skips. The two anchors now compute the *same* binding hash,
because after the trim their citation lists are identical — the one span covers both writes.

**F209.1 lost a ruling to this subtask.** F209.1 (`TASKS.md`) is "F202's four immovable rulings"
— `fieryBlade`, `powerEngine`, `flying`, `discipline`. F244.3c decided the `fieryBlade` one, so
three remain. The F209 item body still says four; it was not edited here, and neither was F209.1's
row.

**Measured.** `derivation_equivalence.js`: 0 of 52,440 cases differ. That is consistent with five
steps that never fire, so the proof is elsewhere: `runLavaSmelterGrantChecks`
(`tools/unit_checks/ability_origins.js`) derives each control and asserts the key lands and no
sibling comes with it, and the Fiery Blade arm asserts `atk` 1 to 4 and `weapon: 'magic'`. Breaking
`hasWarlordBladeAt`'s record read to a nonexistent field makes it fail with `expected 4, got 1`.

## 2026-09-03 — CoM 1 stacks Elemental Armor with Resist Elements; filed as F251

Asked whether the CoM 1 binary lets a unit hold both. It does, and the exclusivity in MoM/CP is in
the defense code rather than in the flags: two bytes at `0x9A753`, `EB 14` in MoM/CP skipping the
Resist Elements test after Elemental Armor fires, `90 90` in CoM 1 so both add (+12 then +4). The
resistance side inverts — CoM 1 stranded Elemental Armor's `add di,10` behind an unconditional
`EB 05`, so it grants no resistance and Resist Elements' +4 always gets tested, Nature only.
Readers take `_UNITS[].enchantments | bu->enchantments | bu->item_enchantments`, so nothing keeps
the bits apart in any build.

Reachable without hero items: CoM 1's battle-unit constructor ORs `UE_RESIST_ELEMENTS` into
Golem's `item_enchantments` (com1:`0x8EE40`), and CoM2 does the same on base `unittype` 81. The
calculator's Golem shaping overwrites the `elemArmor` select instead, so a CoM 1 Golem under
Elemental Armor prints +4 where the engine gives +16 — the one concrete number this costs today.

Not checked, and not needed for the Golem case: whether CoM 1's spell-targeting filter would
refuse casting Resist Elements onto a unit already showing Elemental Armor. Nothing in the repo
reconstructs that path, and overland casting is out of scope.

## 2026-09-03 — F244.3b: the seed asks the origin table, and a curse is refused rather than stripped

The record seed stopped being "the ability map after the transforms". `seedNonStatRecordFields`
([stats_identity.js:724](Calculator/stats_identity.js:724)) seeds a non-stat field only where
`abilityOriginIsTemplate(key, version)` says the roster record can carry it; everything else starts
unwritten and a positioned write fills it. `statRecord` ([stats.js:2310](Calculator/stats.js:2310))
is one call now instead of four spreads off `effectiveAbilities`.

### The nine curses, and the strip that went

`immunities:immunityCurseGating`, `immunityStrippedCurses` and `finishedImmunities` are gone, with
the declared cross-boundary read in `tools/unit_checks/identity_record_choice.js`. Each curse is
its own `debuffs:<curse>:cast` write (`curseCastSteps`), gated by `curseRefusedByImmunity`, which
reads `magicImmunity`, `illusionImmunity` and `trueSight` **off the record** at its own rank. An
immune unit never receives the flag. That is the user's ruling of 2026-09-02 implemented.

`magicImmunity` had to become a record field for the gate to read it positionally, so it joined
`POSITIONED_GRANT_FIELDS`. `eyeOfHeaven` stays a constant: the origin table calls it `nonRecord`.

**The `immunities` phase has two real writes** — `immunities:magicImmunity:marked` and
`immunities:missileImmunity:marked`. The first draft left the phase empty and seeded the marked
immunities instead; the review called that non-defensible and the user ruled for Option C. See
*Option C, and the half of it that could not be built* below.

### Two cast flags, and what an anchor may claim

`trueSight` (all five) and `rebuild` (Warlord) are the only `buffs`-origin record keys with no
`template` row, so the seed cannot carry them: `permanentCastFlagSteps` writes each at the `buffs`
rank.

The first draft gave the nine curse steps nine `VERIFIED` anchors carrying one shared set of spans,
and exempted the two cast flags in `SCOPE_IDS_WITHOUT_PROVENANCE`. Both were wrong, and the review
was right on both. **The spans prove the refusal, not the write.** So the mechanism now has one
audited home — `curseRefusedByImmunity` is registered in `directFunctionIds` and carries
`PROVENANCE[curseImmunityRefusal]` with the four spans the retired strip carried — and all eleven
cast writes are `UNVERIFIED` with a stated gap: no supported source in this tree reconstructs a
cast putting its own flag on the permanent record. `Spells.InitializeCombatSpellcasting.pas`
reconstructs exactly one such write, Raise Dead's `EncNoHeal`. `SCOPE_IDS_WITHOUT_PROVENANCE` is
empty again: a declared gap says more than an exemption hides.

`npm run provenance` therefore reports **315 formulas, 304 verified, 11 UNVERIFIED** where it used
to report 304/304/0. The eleven are not a regression in evidence; they are eleven writes that never
had evidence, now saying so.

### Option C, and the half of it that could not be built

The ruling was: give the `immunities` phase real steps sourced from the **enchantment control
alone**, keeping the innate control in the seed, for the two keys whose calc key more than one
control can set. The second half of that is **not implementable without changing the derivation's
input**, and the reason is one line: `readAbilitiesFromDOM` (`ui_card.js`) runs every def through
`mergeAbilityCalcValue` (`combat_abilities.js`), which is `!!current || !!next` for a boolean. The
controls are distinct DOM elements with distinct saved state — `aAbil_magicImmunity` and
`aAbil_enchantment_magicImmunity`, and for Missile Immunity the innate control plus `guardianWind`
and `hillfort` — but all of them write one calc key, and `guardianWind`/`hillfort` survive nowhere
else: no line of `Calculator/` reads either as a key. Both other input paths lose it the same way
(`modernSpecialValues` carries only gaze/touch fields; the matrix's `parseAbilitiesFromUnit` maps
roster strings onto calc keys). So there is no value to source "from the enchantment control alone"
without carrying a second map through the derivation, which is Option B.

What was built instead is the ruling's own words: **the `immunities` phase writes the immunities
the card marks** — the merged flag — and those two keys leave the seed entirely, so the phase write
is their only source. That is what makes it positioned rather than a hoist the phase re-states, and
it is what the CLAUDE.md phase table asks for. It does not distinguish innate from cast; nothing in
the current input can.

`ORIGIN_PHASE` gained one token, `immunities`, and it is the only origin that names no engine
writer — labelled in the code as scaffolding that retires when the input can tell the two controls
apart, at which point each key's row goes back to `template` plus `buffs` and the step splits with
it. A key with a row there is never seeded, which `seedNonStatRecordFields` enforces ahead of its
template branch.

**Option C moved no number.** The digest against the pre-F244.3b baseline is 6,570 of 52,440 both
before and after it, the same five ability-map keys, and **no stat field in any case**. Every read
of the two keys is post-chain or region `d`, so moving their arrival from the seed to the
`immunities` rank has no reader in between — enumerated with the same lexical census, not assumed.

### The evidence debt this run declared, filed as F250

Eleven writes carry `UNVERIFIED` provenance because no supported source reconstructs a cast putting
its own flag on a permanent record; Option C added two more of the same kind, so it is thirteen.
F250 was approved by the user on 2026-09-03 and is filed pre-split into four subtasks under Method
B: the `spells.ini` qualification and classification pass first, then the modern family's cast
writes, the DOS family's, and the Illusion Immunity branch with the Warlord script-side writes.
Priority rows 13-16 — directly after the phase-restructuring block that created the debt, and above
the standalone backlog, since nothing is blocked on it but burying it at row 78 would lose it.

### The declared carry, which is what F244.3c–F244.3g delete

Six keys have no `template` row and no positioned writer yet, because the only thing granting them
is a pre-sequence transform a later subtask owns: `fieryBlade` (F244.3c), `armorclad` (F244.3d),
`psychoForce` and `pneumaField` (F244.3e), `rebuild`'s Marionette half and `wallCrusher`
(F244.3f/F244.3g). `TRANSFORM_SEED_CARRY` names each with the subtask that retires it, the seed
carries `marked[key] && !supplied[key]` for exactly those, and `seedNonStatRecordFields` **throws**
if a transform grants a non-template key that is not on the list. Each follow-on deletes its line.

### `markIntrinsicLucky` is deleted

With it went its `luckyPhaseA` origin row, its `TRANSFORM_WRITES` entry and its
`ABILITY_ORIGIN_TRANSFORMS` member. That closes one of the three write-only markers **F147**
(absorbing F205) owns; `luckyPhaseBase` and `luckyPhaseB` remain, produced by transforms F200
stage 3 and F244.3f/3g still own.

### The counting, settled by execution

Three different true answers, which is why the item and the review disagreed without either being
careless. Measured by running the code against each tree:

| | union | template row | none | curses |
|---|---:|---:|---:|---:|
| item as filed, 2026-09-02 | 36 | 17 | 19 | 10 |
| HEAD before this subtask | **35** | 17 | 18 | 9 |
| after this subtask | **36** | 18 | 18 | 9 |

`temporalTwist` left `MAGIC_IMMUNITY_GATED_CURSES` in the committed `5dc2530` (F244.3a), taking one
off the non-template side; adding `magicImmunity` as a record field put one on the template side.
Two independent changes returned the union to 36 by coincidence. My first report gave the
pre-change figures as "the measured truth" without saying which tree they described; the review's
36/18/18 is the one that matters, because it describes the tree that ships.

**A journal correction while there.** The 2026-09-03 F244.3a entry says the Temporal Twist
disagreement "is declared in `CURSE_LIST_KEYS_NOT_DEBUFFS` … and the check enforces the declaration
in both directions". No such symbol exists anywhere in the tree; the key was simply removed from the
list. The journal is a lead, not authority — this is what re-verifying it turned up.

### Measured

- `derivation_equivalence` **6,570 of 52,440 differ, and every difference is inside the published
  `abilities` map — no stat field moves in any case.** Five keys: `luckyPhaseA` `true → undefined`
  (2,030, the deleted marker no line reads), and `mechanical` (2,084), `rage` (2,084), `rebuild`
  (688) and `nausea` (548) `true → false` outside Warlord. All four of those are Warlord-only
  controls fed to every version by the digest's version-blind case list; every reader was
  enumerated by a two-pass lexical census over the `index.html` manifest and every one is
  Warlord-scoped. The published map is neither displayed nor serialized: `collectState` reads DOM
  controls, and no `ui_*.js` reads the derived `.abilities`.
- A saturating probe over the curse/immunity cross-product, 350 cases: **40 differ, all
  `abilities.nausea` outside Warlord.**
- `node_unit_checks` **21,261** (20,327 before). `npm run provenance` 317 formulas, 304 verified,
  13 UNVERIFIED. `cas_citation_audit` PASS. `npx playwright test` **143 passed**, no flaky. The
  vacuity sweep's 12 stale declarations are byte-identical to the pre-change tree's.

### What cost real time

1. **A loop cannot carry a citation.** The nine curse steps were first built by mapping over the
   curse list with a template-literal id. `discoverFormulaSites` (`tools/provenance_audit.js`)
   matches `statStep({ id: '<literal>'` only, and `constructibleStepKeys`
   (`tools/unit_checks/version_scope.js`) needs `phase: '<literal>'` inside its own window. Both
   forced the nine to be written out one per line, each spelling its phase even though a spread
   supplies the rest.
2. **An `UNVERIFIED` gap may not contain a semicolon.** `validateUnverifiedComment` parses
   `gap=([^;]+);\s*pointer=`, so a gap sentence with a semicolon in it reports only "malformed
   UNVERIFIED comment" — the message does not name the character.
3. **A probe that states an input field the derivation does not read passes vacuously.** The first
   curse probe stated the Sancta Basilica case with `baseRace`; `deriveUnitStats` reads `race` and
   `name`. The grant never fired, so the "granted immunity behaves like a stated one" arm proved
   nothing while reporting agreement. The corrected probe prints how many cases the grant actually
   fired in, and the committed immunity matrix in `ability_origins.js` asserts the granted arm
   directly. **The same trap caught the matrix itself**: its Marionette arm could not fire without a
   roster unit's identity, so it was dropped rather than left passing vacuously, and the comment
   names the preset that covers it through the DOM instead.
4. **`git checkout` of one file rewrites its line endings** under this repo's `core.autocrlf`,
   turning an 11-line diff into a 313-line one. Re-normalise to LF; the same trap catches a Python
   rewrite that does not pass `newline=''`.

### The architectural half, costed — and how the user ruled

The review's two blocking findings were one question: the seed takes the *complete effective value*
whenever a key has any template row, so a contribution that is not template-intrinsic can still
reach the seed. Three sources of that were separated, and they are not the same problem:

- **A transform's grant** is separable today — it is exactly `marked[key] && !supplied[key]`, which
  the seed already computes and the new checks assert per key. For the six non-template keys it is
  the declared carry; for a template-row key it is the hoist F244.3c–F244.3g exist to remove.
- **A second control on the same calc key** is separable, but only at the merge.
  `mergeAbilityCalcValue` (`combat_abilities.js:31`) is `!!current || !!next` for a boolean, and
  `readAbilitiesFromDOM` runs it over every def, so `aAbil_magicImmunity` (innate) and
  `aAbil_enchantment_magicImmunity` (cast) — **distinct DOM elements, distinct saved state** — are
  OR-ed into one key before derivation. Of the 36 seeded record fields exactly **two** have this
  shape: `magicImmunity` and `missileImmunity` (whose three sources are the innate control,
  Guardian Wind and Hillfort).
- **One control covering both innate and cast** is irreducible without a new control, and CLAUDE.md
  already governs it under the assumed-cast-order deviation. That is the other 34.

So positioning Sancta Basilica and Pillar of Faith would *not* empty the hoist for `magicImmunity`:
an enchantment-supplied one still arrives indistinguishable. That is the crux, and it is why the
fix is an input-boundary question rather than a step-positioning one.

Two of the three transforms the review called unowned do have an owner: **F200 stage 3**
(`TASKS.md`, Priority row 27, with Q30) is titled "Position Sancta Basilica's and Pillar of Faith's
ability grants", and the F244.1 census excludes both from F244.3 by name. Only the Golem shaping is
genuinely unowned, and its key `elemArmor` is not a record field at all — its only readers are
result fields in `combat_effects.js`, which is the F202 stage-2 exclusion.
## 2026-09-03 — The modern No Heal conversion is one step, and CoM 1 keeps its own two

User ruling, 2026-09-03: the modern engines get one `c:noHealConversion` that both Raise Dead and
Mystic Surge trigger. The question came out of F244.3a's classification of `raiseDead`.

**Why the old shape was wrong.** `c:raiseDead` and `c:mysticSurge:race` were two steps, both scoped
to CoM 1 and both modern builds, both writing `race = 'No Heal'; fantastic = true`. In the modern
engines that claims two blocks where the binary has one: the cast writes a *flag* on the permanent
record (`Spells.InitializeCombatSpellcasting.pas`, `B^.CombatEnchantmentFlags[EncNoHeal] := True`),
Mystic Surge derives the same flag during the recalculation at `$005A016D`, and the single
conversion at `$005A0420` reads it — `if U.CombatEnchantmentFlags[EncNoHeal] then U.race := 21;
U.Fantastic := True`. One block, two flag sources.

**The flag needs no record field.** That conversion is its only reader in either engine family, so
modelling the reader with a disjunctive gate is equivalent to carrying the flag, and the state the
block leaves — the race — is what every consumer actually asks. CoM 1 confirms it independently by
having no flag at all: `unitcalc.c:1118` writes the race for Mystic Surge during recalculation, and
`combat.c:5325` writes it for Raise Dead at the resurrection site.

**What each version has now.**

| Version | Steps |
|---|---|
| CoM 1 | `c:mysticSurge:race` (its own block, com1:0x8F79E) and `c:raiseDead` (the resurrection write, com1:0xAB2B8) |
| CoM2, Warlord | one `c:noHealConversion`, gated on Mystic Surge or Raise Dead |

The two modern chains lose their only deduced identity position with it: `$005A0420` is a
transcribed block of the recalculation, where the spell write `c:raiseDead` stood for was not.
`DEDUCED_IDENTITY_C_POSITIONS` is retired and CoM 1 states its own list.

**Measured.** `derivation_equivalence` 0 differing of 52440. The two merged steps were chain-adjacent
in both modern versions, so nothing could read the race between them; the chain dump differs by
exactly those two lines becoming one, in CoM2 and Warlord, with CoM 1 untouched. A probe of all four
Mystic Surge / Raise Dead combinations in all five versions gives the identical unit type in every
cell.

**Anchors.** `rebind_provenance_anchors.js --write` moved three keys: `noHealConversion` is new,
and `mysticSurge:race` and `raiseDead` narrowed to CoM 1 as their modern spans regrouped under it.
No new evidence — the same reviewed spans, regrouped, which is the rebinding tool's stated use.

**Still open.** CoM 1's `c:raiseDead` is still a deduced region-`c` position for a write the engine
makes at the unit's creation moment. Moving it to `training` is its own item and will move numbers
in CoM 1, where the race would become visible to everything in regions `a`-`c` that reads it.

Tests: `node_unit_checks` 20,327; `npm run provenance` 304/304; `cas_citation_audit` PASS.

## 2026-09-03 — Magic Immunity stops gating Temporal Twist

User ruling, 2026-09-03, acting on the disagreement F244.3a's classification exposed. `temporalTwist`
leaves `MAGIC_IMMUNITY_GATED_CURSES` (`stats_identity.js`), so the artificial curse strip no longer
clears it and a Magic Immune Warlord unit is affected by the Twist like any other.

**The source.** Warlord's block gates on `HASCOMBATGLOBAL(W,CGTemporalTwist,2)` (`UnitCalc.CAS`, the
`!NOTEMPORALTWIST!` block) and then clears `AFirstStrike`, `ANegateFirstStrike` and `ATeleporting`
and applies movement penalties. Read end to end, from the gate to the label, it carries no per-unit
flag and no immunity term of any kind — its only other conditions are Entangle, Non-Corporeal and
base Fantastic. The spell writes the global (`COSpell.CAS`), a combat can open with it already set
(`EnterCombat.CAS`), and it expires on a one-in-three roll each turn (`CombatEndTurn.CAS`); none of
those touches the unit. So there is no roll for an immunity to refuse, which is the same reason
Black Prayer and Eternal Night's Darkness were never on the list.

**Measured.** `derivation_equivalence` reports 51605 of 52440 cases differing, in exactly two field
signatures and no numeric field at all: `abilities.temporalTwist` `false -> undefined` in 51540
cases, which is the key ceasing to be a seeded record field, and `false -> true` in 65, which is the
fix — the cases where the strip had been clearing a Twist the engine leaves standing. The damage
change is in combat resolution, which the digest does not cover: a probe of a Warlord attacker with
First Strike, Temporal Twist and Magic Immunity against a plain defender moves expected damage to
the attacker from 0 to 10, because the attacker now loses First Strike and the defender survives to
counterattack.

**The fixture that asserted the old rule.** `magicImmunityGatesTemporalTwist` failed, as it should
have — it pinned the behaviour this ruling overturns. It is re-aimed rather than deleted, and
renamed `temporalTwistBypassesMagicImmunity` after its sibling `blackPrayerBypassesMagicImmunity`:
same fixture, `dmgToA` 0 becomes 5, and the vacuity note now says the immunity's *inertness* is the
subject. `CURSE_LIST_KEYS_NOT_DEBUFFS`, the exemption F244.3a added to declare the disagreement,
is deleted with the disagreement.

**Not fixed, and unrelated.** `preset_vacuity_sweep.js` reports one `name-binds-nothing`,
`lavaSmelterFlameBladeWarlord`. It is pre-existing: a worktree at `7899bd7` reports the identical
finding and count, and no Lava Smelter preset or control was touched here.

Tests: `npm test` 143 passed; `node_unit_checks` 20,328; `npm run provenance` 303/303;
`cas_citation_audit` PASS.

## 2026-09-03 — F244.3a: every ability key gets an origin, and the origin table gets a check

`Calculator/stats_origins.js` is new: for each of **234** raw ability keys, one row per **origin** —
how the unit comes to carry the key in the engine — with that origin's version scope and the
producers that make it. `abilityOriginRows` halts on a key no row claims; `abilityOriginPhases` and
`abilityOriginIsTemplate` are what F244.3b reads. No calculation code changed: the chain dumps are
byte-identical and `derivation_equivalence` is **0 differing of 52440**.

### The key universe, enumerated rather than restated

234 keys: the **202** distinct calc keys of `ABILITY_DEFS` and `ENCHANTMENT_DEFS` (218 controls, 16
of them aliases naming a key another control already names), plus **32** keys no control names — the
ones a pre-sequence transform or a positioned step writes. The check enumerates all three sources
from the code: the defs through `abilityUiDefs`, the transforms through `TRANSFORM_WRITES` (pinned by
running each transform), and `MAGIC_IMMUNITY_GATED_CURSES`, `POSITIONED_GRANT_FIELDS`,
`POSITIONED_GRANT_WRITES`, `POSITIONED_GRANT_VALUE_WRITES` and `DERIVED_OUTLANDER_STATE_KEYS`
directly.

### Nine origins, not six

| Origin | Rows | What it is |
|---|---:|---|
| `template` | 48 | a roster/card fact the template step seeds |
| `training` | 20 | a `CreateUnit.CAS` / `OverlandEndTurn.CAS` / constructor write |
| `buffs` | 53 | a beneficial cast's permanent write |
| `debuffs` | 13 | a curse's permanent write |
| `regionA` | 1 | the Golem's `elemArmor`, a hard-coded region-`a` unit-type grant |
| `regionB` | 44 | a `UnitCalcPre.CAS` grant |
| `regionC` | 2 | `c:trueSight`'s `illusionImmunity`, and Dark Force's item-power grant |
| `regionD` | 20 | a `UnitCalc.CAS` grant, including the two the calculator makes post-chain |
| `nonRecord` | 98 | the permanent record never carries it |
| `derived` | 7 | a calculator-internal key standing for no engine flag |

306 rows over 234 keys; **43 keys have more than one origin**, `missileImmunity` with five. The item
named six classes; two are split. Region-`b`/`d` became four tokens because two real grants sit in
regions `a` and `c` and `ORIGIN_PHASE` has to give F244.3b the right phase for them. Non-record input
split off `derived` so a key the *engine* never carries is not confused with one the *calculator*
invented.

The discriminator for a Warlord effect is the script's own gate: `GETENCHANTMENTFLAG(U,Enc…)` is a
flag on the unit, so a cast; `HASCOMBATGLOBAL(W,CG…)`, `HASGLOBAL(W,GE…)`, `CITYENCHANT(C,CE…)` and
`SPELLSTATE(W,…)` are not. That is what moved Plague, Rally, Dishearten Prophesy, Beat of Swiftness,
Great Unbinding and Lucky Star to `nonRecord` and kept Insulation, Divine Protection, Venom,
Sanctify, Blaze of Glory, Colossal Strength, Shadow Strike, Fiery Fury, Vampirism, Revenant, Zeal and
the Warlord Berserk in `buffs`. For the modern builds the equivalent is
`inferred_CombatGlobals[…][CG…]` in `Units.RecalculateUnits.pas`, which is how Breakthrough, Supreme
Light, Blazing March, Prayer, High Prayer and Black Prayer are `nonRecord`.

### What it says to F244.3b

Of the **36** non-stat record fields the four grant and curse lists seed (38 with `race` and
`fantastic`), **none is template-only**. Nineteen have no `template` row at all and leave the seed
entirely: the ten curse flags plus `fieryBlade`, `armorclad`, `rebuild`, `trueSight`, `psychoForce`,
`pneumaField`, `blackpowder`, `energyCannon` and `wallCrusher`. The other seventeen keep a template
row and gain positioned writes for their non-template origins.

`ORIGIN_PHASE` gives the phase each positioned write takes, and with it what its `when` may read: a
`training` write runs four phases before `a:baseCopy`, so its gate cannot read `ctx.base` at all; a
`buffs` or `debuffs` write reads the record as the earlier phases left it, which is what makes the
ten curse flags refusable by the immunities the `immunities` phase wrote (the 2026-09-02 ruling); a
region write reads the calculated record at its own rank.

### The home

A new `Calculator/stats_origins.js`, `data-scope="core"`, between `stats_manifests.js` and
`stats_identity.js`. Not `steps.js`: that file is indexed by step id and this table by ability key,
and 1,100 lines of rows would swamp it. Not `stats_identity.js` either, though it owns
`POSITIONED_GRANT_*` and the curse lists — the check reconciles the two rather than merging them, and
that file is already 1,012 lines. It joins `provenance_audit.js`'s `excludedJavaScript` beside
`stats_manifests.js` (no `STAT-FORMULA` site of its own; its `cast:`/`input:` producers are mentions
whose anchors stay on the step that reads the flag or the transform that makes it) and, for the same
reason `steps.js` and `stats_manifests.js` are there, `comment_citation_census.js`'s `SOURCES`.

### The check

`tools/unit_checks/ability_origins.js`, **3,805 assertions**, in `node tools/node_unit_checks.js`
(16,209 → 20,014). Universe equality; row shape and one row per origin; a `step:` producer names a
real step whose id's phase prefix equals `ORIGIN_PHASE[origin]`; a row whose producers are all steps
carries exactly the union of their `STEP_VERSION_SCOPES` scopes; a `template` row's versions are
exactly the versions a control offers the key in (`abilityVersionGated`) and the union over a key's
rows covers every version a control offers it; `debuffs` against the two curse lists with declared
exemptions; every seeded record field has an origin that can take a position, and nothing without one
is a record field; and each transform writes exactly the keys the table classifies for it, measured
by running it over the strayed, owned and five ascension Marionette branches and the Crusader and
Paladin Basilica branches.

Mutation-tested rather than assumed: renaming a key, widening a `template` row's scope, relabelling
Bless as a curse and moving a producer's step to the wrong phase were each caught.

**What it cannot see.** It cannot check that an origin is *right* — only that it is well formed and
consistent with the control set, the step table and the grant lists. A key classified `buffs` that is
really a combat global passes. `TRANSFORM_WRITES` is the one hand-stated list; the runs beneath it
pin it, but a branch no probe reaches would go unmeasured.

### Two corrections made while classifying

- **Hillfort is not a training grant.** Its Missile Immunity write is the defending-city block in
  `UnitCalcPre.CAS` (region `b`) with a counterpart in `UnitCalc.CAS` (region `d`), so the control
  sits on `missileImmunity`'s region rows, not its training row. The first draft had it under
  `training` beside Lava Smelter.
- **A region-`d` ability write runs after the chain.** `applyHierophanyAbilityStrip` (13 clears)
  transcribes a `UnitCalc.CAS` block but runs on the finished ability map — the census's defect 5.
  A clear is a write, so each key it touches takes a `regionD` row naming the post-chain producer.
  (Angelic Guardians' `exorcise` write was the second such rewrite; G07.a made it the positioned
  step `d:angelicGuardians`.)

### Findings, described and not filed

1. **`rust` is a per-unit curse outside `MAGIC_IMMUNITY_GATED_CURSES`.** *Faithfulness.* Its gate is
   `GETENCHANTMENTFLAG(U,EncRust,0)` and its `spells.ini` record `[88]` carries no `NonMagic`, so the
   membership rule the list states in its own comment puts it on the list. It is not on it, and
   adding it would move numbers.
2. **`temporalTwist` is on that list and looks like the excluded class.** *Faithfulness.* Its Warlord
   gate is `HASCOMBATGLOBAL(W,CGTemporalTwist,2)` and `spells.ini [273]` is a both-sides combat
   enchantment — the shape the list's comment excludes Black Prayer and Darkness for.
3. **`bombsGrenades` and `upgradedExplosive` are dead keys.** *Other.* Both are stripped from the
   input map by `DERIVED_OUTLANDER_STATE_KEYS`, and nothing writes or reads either as a key: the
   calculator derives both as pre-sequence constants.
4. **The three `luckyPhase*` markers stand for no engine write**, which F147/F205 already own.
5. **`hierophany`, `mislead` and `soulFlay`** are per-unit curses outside the lists for stated
   reasons, now recorded in `DEBUFFS_OUTSIDE_CURSE_LISTS` rather than left implicit.
6. **Two census counting corrections.** F244.1 says six pre-sequence transforms and lists seven; and
   it says the transforms write 56 keys, 20 on the record and 36 not. Counting the Golem shaping's
   `elemArmor`, which it names as a transform but drops from both totals, the figures are **seven
   transforms** and **57 / 20 / 37**.
7. **T8's stated count is stale.** `comment_citation_census.js` reports 275 unsourced multi-line
   blocks before this item and 281 after it; `TASKS.md` T8 still says 163.

### Review round (Method A, GPT 5.6 Sol)

REVIEW_PLACEHOLDER

### The review round, and the eight rows it overturned

The subtask agent was killed by a session limit at 22:40 on 2026-09-02, after the review landed and
before its findings were applied. The main agent applied them on 2026-09-03, re-verifying every
cited line against the sources first rather than taking the review's word.

`.reviews/F244.3a.review-of-Claude.md`, verdict *changes requested*. Eight origin rows were wrong,
and all eight are confirmed:

| Key | Was | Is | Source |
|---|---|---|---|
| `temporalTwist` | `debuffs` | `nonRecord` | `UnitCalc.CAS` tests `HASCOMBATGLOBAL(W,CGTemporalTwist,2)` |
| `blur` (DOS) | `buffs` | `nonRecord` | side-indexed `combat_enchantments[BLUR_ATTKR/BLUR_DFNDR]`, `combat.c:4765`, `:4769` |
| `survivalInstinct` | `buffs` | `nonRecord` | `unitcalc.c:2653`; `Units.RecalculateUnits.pas:1849` |
| `blazingEyes` | `buffs` | `nonRecord` | `Units.RecalculateUnits.pas:1892` |
| `innerPower` | `buffs` | `nonRecord` | `Units.RecalculateUnits.pas:1867` |
| `reinforceMagic` | `buffs` | `nonRecord` | `Units.RecalculateUnits.pas:1902` |
| `charmOfLife` | `buffs` | `nonRecord` | `unitcalc.c:1622`, `:1737`; `Units.RecalculateUnits.pas:1938` |
| `darkForce` | `nonRecord` | `regionC` | `Units.RecalculateUnits.pas:1084-1085`, the item-power loop, after the UnitCalcPre hook |

Seven would have had F244.3b manufacture a permanent-record write for something the record never
carries; `darkForce` had the opposite error, discarding a real recalculation-time grant.

Two keys were missing from the universe, both compatibility reads no definition exposes:
`lavaSmelter`, the legacy selector the Lava Smelter grants still accept (`lavaSmelterGrantSteps`
since F244.3c), and `baseFantastic`,
identity metadata the combat sources read off the ability map as a fallback. Both are classified,
and `COMPATIBILITY_ABILITY_KEYS` in the check asserts each is still read where it says it is, so the
list cannot rot.

`raiseDead` moved from `buffs` to `nonRecord`. No engine flag of that name exists: CoM 1's routine
sets none, and the modern cast writes a different key, `B^.CombatEnchantmentFlags[EncNoHeal]`
(`Spells.InitializeCombatSpellcasting.pas:85`). Ruled 2026-09-03 and reversible; classifying the
key by the action that caused it would put it back in `buffs`.

The check was tightened on three counts the review named. Each producer form now admits only the
origins it can stand for (`cast:` → `buffs`/`debuffs`, `input:` → `nonRecord`, the new `grant:` →
training or a region, bare `control` → `template`), which is what makes the eight errors above
mechanically impossible to reintroduce. `TRANSFORM_WRITES` is asserted equal to
`ABILITY_ORIGIN_TRANSFORMS`, closing a hole where naming a transform on one side only silently
skipped its write check. And the header's claim that the table "cannot drift from the control set or
the chain" was false for most rows; it now says which two row classes are re-derived and states
plainly that every other scope is read off the sources by hand and is not mechanically visible.

### A defect the classification exposed: Temporal Twist is not a per-unit curse

`MAGIC_IMMUNITY_GATED_CURSES` carries `temporalTwist`, so the calculator seeds a record field for
it and lets Magic Immunity refuse it per unit. The Warlord block tests a side-wide combat global and
reads no per-unit flag, so there is nothing for an immunity to refuse. Removing it from the list
would move numbers, and F244.3a moves none, so the disagreement is declared in
`CURSE_LIST_KEYS_NOT_DEBUFFS` with its evidence and the check enforces the declaration in both
directions. *Category: faithfulness.* Warlord only.

### Measured after the revision

`derivation_equivalence` 0 differing of 52440 against this subtask's own before state; chain dumps
byte-identical; `node_unit_checks` 20,330 (the `ability_origins` family 4,121); `npm run provenance`
303/303; `cas_citation_audit` PASS; `npm test` 143 passed.

## 2026-09-02 — Ruling: no curse strip in `immunities`; a curse is refused at its own `debuffs` write

User ruling, 2026-09-02, on the follow-on F248 raised. The `immunities` phase writes the marked
immunities themselves (Magic Immunity, Illusion Immunity, …) to the permanent record. A curse is
not "stripped" afterwards: it is a `debuffs` write whose own eligibility test, read against the
record as the earlier phases left it, refuses it where an immunity stands. That is what the
CLAUDE.md phase table already says; `immunities:immunityCurseGating` and its `finishedImmunities`
cross-boundary read are the stand-in to retire. Proposed as a TASKS item, awaiting approval; it
belongs with F244.3, whose seed change is what makes the curse flags positioned writes.

## 2026-09-02 — F248: `cast` and `immunity` become `immunities`, `buffs` and `debuffs`

`STEP_PHASES` is now `template, training, immunities, buffs, debuffs, a, b, c, d, e,
attackSpecific`, matching the phase table CLAUDE.md carries. Seven scope rows moved: 1 to
`immunities` (`immunityCurseGating`), 5 to `buffs` (`rebuild`, `spiritLink`, and Destiny's three
permanent writes), 1 to `debuffs` (`rust:material`, which F244.2 added after F248 was filed — so
`debuffs` starts with one entry, not empty as the item said). 56 key references and 12 quoted
phase tokens rewritten across 14 files, plus the four `TASKS.md` bodies that named the retired
tokens (F239, F242, F245, F246) and two Priority rows.

**Three chain entries move, not one.** The item predicted a chain dump byte-identical after
normalising the prefixes. It is not:

- Warlord: `rust:material` from between Spirit Link and Destiny to behind `buffs:destiny:level`,
  since every `debuffs` step now follows every `buffs` step. (Anticipated when the subtask was
  briefed.)
- **CoM2 and Warlord: `immunityCurseGating` from behind Destiny's three permanent writes to ahead
  of them**, since `immunities` ranks before `buffs`. Nothing anticipated this, and it is the
  larger of the two moves. MoM 1.31, CP 1.60 and CoM 1 are untouched: they have no cast-time
  entries, so their strip already sat where the new ranks want it.

Normalising the new prefixes back gives a dump identical to the old one except those three lines.

**Neither move can change a number**, because the field sets are disjoint. `immunityCurseGating`
writes only the ten `MAGIC_IMMUNITY_GATED_CURSES` flags and reads only those flags plus
`finishedImmunities`, which is computed before the sequence and is therefore position-independent
(the declared cross-boundary read, `tools/unit_checks/identity_record_choice.js`). The five `buffs`
steps and the one `debuffs` step write `race`, `fantastic`, `supernatural`, `level`, `atk`, `def`,
`mechanical`, `res` and `weaponMaterial`, and their `when` predicates read `rebuild`, `rustActive`
and `destinyActiveForUnit` — no curse flag among them.

Measured rather than argued: a saturating probe over all five versions × {normal, hero,
fantastic_life} × four weapon materials × a 6-bit mask on {Destiny, Rebuild, Spirit Link, Rust,
Magic Immunity, Illusion Immunity}, with all ten strippable curses and every material / level /
Mechanical / identity consumer on at once, recording ~25 finished fields and the ten curse flags
per case: **0 differing of 3840**. `derivation_equivalence` **0 differing of 52440**, as expected —
the digest's cases are solo controls plus seeded draws, so it could not have seen either reorder
on its own.

The pre-change tree both comparisons used was reconstructed (sources copied, rename reversed
textually) and then verified two ways: its chain dump is byte-identical to the dump taken from the
real tree before any edit, and its digest is 0-differing against the digest taken from the real
tree before any edit.

**The one thing that reads oddly.** `immunities` now holds a curse *clear*, not an immunity write,
because that is what the item specified. Under the CLAUDE.md table `immunities` is where the marked
immunities are written before anything tests them and `debuffs` is where a curse's own eligibility
test consults them. The artificial strip is today's stand-in for that test; when F242 and F244.3
give the debuffs real gates, whether the strip still belongs in `immunities` is worth re-asking.

Also fixed while there: `stats_identity.js`'s Destiny comment still called it "a `base` step", a
token F210 retired.

Tests: `npm run provenance` 303/303 (PROVENANCE ids carry no phase prefix, so
`tools/provenance_verified_anchors.json` needed nothing); `node tools/cas_citation_audit.js` PASS;
`node_unit_checks` 16208 passed, unchanged in count by this item; `npm test` 143 passed, no flaky, no new warning..

Method A. The GPT review (`.reviews/F248.review-of-Claude.md`) confirmed the disjointness argument
independently — it traced the strip's reads and the six cast-time steps' predicates and agreed
neither reorder is observable — accepted the reconstructed baseline as sound for a mechanical
rename, and endorsed putting the artificial clear in `immunities` as the consequence of an immunity
rather than a curse's own write. Its four cleanup findings were all accepted: `TASKS.md`'s
queue paragraph still called the rename pending, `version_scope.js`'s `constructibleStepKeys`
scanner still matched the retired tokens in its phase alternation, `stats_sequence.js` still said
"the four phases" above `a:baseCopy`, and F236's body still named "the **immunity** phase". Nothing
was declined.

## 2026-09-02 — F244.2: the weapon material, the armour material and the experience level become record fields

Three persistent fields joined the stat record — `weaponMaterial`, `armorMaterial`, `level` — each
seeded at the roster template's value (`normal`) and moved only by a positioned write. `c:weapon`,
`c:orihalcon` and `c:level` read them at their own ranks instead of closing over a constant, and so
do `c:discipline`, `b:soulFlay`, `d:psychoForce`, Heavenly Light's material tail and the two DOS
gaze ladder magnitudes.

### Seven new steps

| Key | Scope | What it is |
|---|---|---|
| `template:constructCatapult:weapon` | CoM 1 | `_UNITS[si].mutations = UM_MAGIC_WEAPONS` in the Catapult constructor (com1:0x8EEA4-0x8EEAF), the one assignment rather than a floor |
| `training:weaponQuality` | all | what the training city left in the weapon-quality field |
| `training:armorQuality` | CoM 1, CoM2, Warlord | the same for `EncOrihalcon` |
| `training:veterancy` | all | the same for the persistent Level |
| `cast:rust:material` | Warlord | Rust's three weapon-material clears |
| `cast:destiny:level` | modern | Destiny's `B.level := 1` at $0059A445 |
| `c:level:fantastic` | modern | `if B.Fantastic then U.level := 1` at $0059A118 |

`training:artificer` gained a fourth write, the block's own first line
`SETENCHANTMENTFLAG(U,EncMagic,1,1)`; it is a floor at `magic`, not an assignment, because the city
ore block may already have set mithril or adamantium.

### Positions, and what is transcribed

Warlord's `training` group is `CreateUnit.CAS` line order (F204). `armorQuality` (the ore block's
`EncOrihalcon`, line 70) and `veterancy` (the veterancy block at line 732, behind `armorclad` at
702) are each one block's write and are non-provisional there. No other build's training-site code
is reconstructed, so their `training` positions are in `DEDUCED_POSITIONS` even though the phase as
a whole is transcribed — the mechanism `DEDUCED_POSITIONS` exists for.

`weaponQuality` is one position for **five** entrances: the Alchemist retort at line 34, a Magic
Perimeter city at 53, and the ore block's `EncMagic`/`EncMithril`/`EncAdamant` at 63-65. Four of
the five sit *behind* `training:artificer` (line 37), so the chain's line-34 rank is the first
entrance rather than the one a given unit took, and the review round was right that Warlord cannot
claim it as transcribed either; it is deduced in all five builds. No number depends on the choice:
the engine reads the highest quality flag standing in the record and Artificer's write is a floor
at Magic Weapons, so mithril-then-artificer and artificer-then-mithril leave the same quality, and
the control states the finished value rather than which writer produced it.

### Three rulings, and how they landed

**Rust's material clear.** The main agent's ruling was to model it now rather than leave it a
pre-sequence constant once `c:weapon` reads the record. `cast:rust:material` clears
`weaponMaterial` alone. The `SRust` block clears **nine** flags, `EncOrihalcon` among them, and
`training:armorQuality` has just given the calculator the field that clear would write — but
clearing it would move numbers, and F242's body says its material half should not. So the step
carries three of the nine and says at its own comment that the other six, `EncOrihalcon` included,
belong beside it and are F242's. F242's body was rewritten to match: it now asks for six clears,
not nine, and says all six move numbers.

**The Fantastic gate, and `ctx.base.fantastic`.** The ruling was that the level gate should read
`ctx.base.fantastic`. It half can and half cannot, for two reasons found while implementing:

- A `training` step runs four phases before `a:baseCopy`, which is the only publisher of
  `ctx.base` (F247). A training-time gate therefore cannot read the permanent record at all.
- `ctx.base.fantastic` is not `permanentFantastic` in CoM 1. Three `template`-phase conversions —
  Zombies, Construct Catapult, the summon branch — write `fantastic` on the calculated record
  before the copy, so a CoM 1 Construct Catapult publishes `ctx.base.fantastic === true` while
  `permanentFantastic` is false. Reading the copied record for the CoM 1 level gate would withhold
  the ladder from that unit. The post-run assertion at `stats.js` guards the agreement for the
  modern builds alone, and that is why.

So the read went where the engine makes it. `$0059A02C..$0059A172` is the first represented block
after the UnitCalcPre hook: an `EncHeroism` arm that floors the calculated level at 4, and an else
arm that forces it to 1 when the **permanent** record is Fantastic. Only the else arm is modelled —
there is no Heroism control — and it is `c:level:fantastic`, `SCOPE_MODERN`, gated on
`runCtx.base.fantastic`, placed ahead of `c:destiny` where its address puts it. The DOS builds have
no reconstructed counterpart, so they keep the exclusion on the training gate, where
`trainingLevelEligible` is `isCoM2 || !isFantasticBase || spiritLinkLevelWidening`.

That split also let Destiny's own permanent level write become a step. Without it the modern
Fantastic reset would come too late for `b:soulFlay`, which reads the level in region `b`, one
region ahead of `c`. `cast:destiny:level` is a `cast` write, so every reader sees the same value
the pre-sequence constant used to give them. It is a separate id from `cast:destiny` for the reason
`cast:destiny:supernatural` is: the identity conversion must keep writing `race` and `fantastic`
and nothing else, which is what makes `targetingIdentity` exact.

**The Spirit Link widening** is `spiritLinkLevelWidening` (`stats.js`), read at both the training
gate and `c:level:fantastic`, and both comments date it 2026-09-02 and name F245 as what retires
it: once Spirit Link's cast writes `AFantastic := 0` on the permanent record, `ctx.base.fantastic`
is false there and the term has nothing to do.

### Result fields, read back after the run

`effectiveWeapon`, `weaponUpgradedByHW`, `wraithFormBypassesWI`, `weaponUpgradedByWoF`,
`weaponUpgradedByHeavenlyLight`, `modernEncMagicFromMaterial` and
`combatDisciplineNegatesFirstStrike` are read by combat resolution, not by a step, so they moved
below the run and read `statUnit.weaponMaterial` / `statUnit.level` — the finished record — rather
than staying pre-sequence constants. `wpn` and `lvl` in the returned object are republished the
same way. None needed a new declared cross-boundary read: a post-run read of the finished record is
what `hp`, `race` and every other returned stat already is. `artificerMagicWeapon` had no reader
left and was deleted.

The three new fields are strings, so they never reach a numeric stat's tooltip projection — the
same as `race` and `fantastic`. They do reach `statTrace`, the chain dump and the execution ledger.
Whether the Weapon Type / Armor Type / Unit Level controls should get a hover chain of their own is
a UI question this item did not open.

### Measured

- `derivation_equivalence` digest: **0 of 52440 differ** (0 field differences), against the state at
  the end of F244.1.
- Saturating probe, **57600 cases, byte-identical**: 5 versions × 3 unit types × 2 melee values ×
  5 slot types × 3 levels × 4 weapon materials × 2 armour materials × Artificer × Rust ×
  Spirit Link × Destiny, with every consumer of the three fields switched on (Discipline, Soul
  Flay, Psycho Force, Heavenly Light, Holy Weapon, Flame Blade, Fiery Fury, Metal Fires, Wall of
  Fire, Wraith Form, Focus Magic, Lionheart, Endurance, Mechanical). The digest cannot see an
  intra-phase reorder or a two-control interaction, which is what this probe is for.
- Chain dumps: exactly the seven new keys inserted at their positions; nothing else moved, and
  every `provisional` flag is as described above.
- `node_unit_checks.js` 16,208 assertions, all passing (16,090 before). `npm run provenance`
  303/303 (296 before F247's `baseCopy`; seven new formula ids here). `cas_citation_audit.js` PASS.
  `npx playwright test` 143/143.

### The duplication this touched

`DEDUCED_POSITIONS` is stated twice: in `Calculator/stats_manifests.js`, where `versionChain` reads
it, and again in `tools/unit_checks/version_scope.js`, which asserts the chain's `provisional` flags
against its own copy. The duplication is deliberate — a check that read the calculator's own table
would be vacuous — but nothing enforces that the two are edited together, and this change had to
edit both. Both now carry a note saying so.

### Review round (Method A, GPT 5.6 Sol)

`.reviews/F244.2.review-of-Claude.md`. It re-derived the digest (0 of 52,440), hashed the three
probe runs and found them identical, ran `node_unit_checks.js` (16,208), the CAS audit and the
provenance audit itself, and resolved all seven new stable spans against their claimed source
regions. Two blocking findings, two should-fix, two nits.

**Accepted, and fixed in this change.**

- *`training:weaponQuality` cannot honestly claim one non-provisional Warlord position.* Right.
  The step merges five `CreateUnit.CAS` material writes and takes the rank of the first, so a unit
  the city equipped in mithril did not take its write at line 34. It is now in Warlord's
  `DEDUCED_POSITIONS` as well, and the comment says why. Its `PROVENANCE[weaponQuality]` also
  gained the Magic Perimeter entrance's span, which the comment named and the sources omitted.
- *F245's body named the deleted `levelEligible`.* Rewritten to name `spiritLinkLevelWidening`,
  `trainingLevelEligible` and the loadout gate, and to say what each has to become.
- The two nits: twelve comments still spelling the pre-review step keys, and a
  `versionChain` comment saying the two MoM deduced-position lists are empty when they no longer
  are.

**Declined, with reasons, and both are worth the next reader's attention.**

- ***Destiny's level write executes before readers that precede it in the engine.*** The reviewer
  is right about the executable's order — UnitCalcPre, then `$0059A118`, then `B.level := 1` at
  `$0059A445` — and right that `cast:destiny:level` runs ahead of all three. But that is the
  position `cast:destiny` and `cast:destiny:supernatural` already hold, and for the stated reason:
  the Destiny block's permanent writes are the ones "a recalculation re-makes on every pass",
  idempotent, so the record a *steady-state* pass starts from already carries them
  (`stats_manifests.js`, the CoM2 chain's note). `B.level := 1` is an assignment and is idempotent
  in exactly the same way. Modelling it at region-`c` rank instead would model the **first** pass
  after the cast, which the calculator does not have a notion of, and would move numbers — which
  F244.2 must not. It is a pre-existing ruling about Destiny's per-pass modelling, not something
  this item introduced; if it is wrong it is wrong for `race` and `fantastic` too, and reopening it
  is its own item.
- ***`loadoutEligible` includes `destinyActive`, so a Destiny unit loses its weapon and armour.***
  A real faithfulness defect, and the reviewer's reading of the sources is correct: Destiny writes
  `B.race`, `B.Fantastic`, `supernatural`, `experience` and `level` and touches no material flag,
  `ApplyMagicWeapons` gates on the three base material flags with no Fantastic test, and
  `c:orihalcon` gates on `EncOrihalcon` alone. A modern unit with Destiny, Mithril and Orihalcon
  therefore keeps both in the engine and loses both here. It is **pre-existing**: `loadoutEligible`
  is unchanged by this item, the F244.1 census classes its `!permanentFantastic` term as a UI-only
  gate (class (e)), `stats.js` says outright that the material block has no Fantastic gate in
  either engine family, and two later items already own the term — F244.3h retires
  `permanentFantastic` as a pre-sequence read, and F245's body expects this exact gate to move.
  Fixing it here would move numbers against an item whose contract is that none move. Reported to
  the user as a decision instead; category faithfulness.
  **Correction, 2026-09-05 (F244.3h).** F244.3h did *not* retire the term here. `loadoutEligible`
  feeds `training:weaponQuality` / `training:armorQuality`, which rank four phases ahead of
  `a:baseCopy`, so there is no `ctx.base` for the gate to read — the item's premise held for the
  nine gates at or behind the copy and not for this one. The Mithril/Orihalcon finding is still
  open and still needs a decision.
  **Closed 2026-09-05 (F262).** The gate is gone. `training:weaponQuality` and
  `training:armorQuality` test the permanent Fantastic flag as it stands at their own `training`
  rank — `identity.baseFantastic` — so a Destiny'd normal unit keeps its Mithril and its
  Orihalcon. Measured: 2,400 of 182,560 census cases, both modern builds.

## 2026-09-02 — F244.1: census of the pre-sequence constants a step's gate or magnitude reads

Report only; no `Calculator/` code changed. This entry is the census's home — the scratch copy
under the run's scratchpad is a convenience for the following subtasks and is ephemeral.

uncommitted changes, so `git status` is not a check on that claim — it is an author statement.

### Method, and what the scan cannot see

The universe is **every `when:` or `apply:` property whose value is a function expression** in
`Calculator/stats.js`, `stats_sequence.js`, `stats_identity.js`, `combat_abilities.js`,
`combat_effects.js` and `steps.js` — not only `statStep({…})` literals. That is what makes the
wrappers and the post-construction patches visible. A lexical walk over the shared lexer
(`tools/js_lexical_scan.js`) extracts each body and lists the identifiers it reads that are not its
own parameters, its own locals, a JS built-in, or a property name. Each is then resolved to its
declaration site, and the transitive closure over `deriveUnitStats`' own constants gives the
helper-closure hop. The scripts live in the run's scratchpad and are ephemeral; the method is
~150 lines and re-derivable from this paragraph.

**333** function-valued `when`/`apply` properties, **220** distinct free identifiers, of which
**169** are constants declared in `deriveUnitStats`' own scope (`Calculator/stats.js`). The rest are
module-level helpers and tables, `getAbilityStatSteps`' own locals, and the locals of the builder
that emits the step.

A first pass that scanned only `statStep({…})` literals found 142 literals and 193 identifiers.
The review round found it wrong in two ways, both fixed above and both worth recording because the
same mistakes are easy to repeat:

- **A ternary arm read as a property access.** The "skip `.x` and `?.x`" test was written as
  "skip an identifier preceded by `.` or `?`", which silently drops the first operand of every
  `a ? b : c`. That is how `baseHitMelee` — read by both halves of `template:baseThresholds` —
  went missing.
- **Three wrappers and two patches hidden from a literal scan** (below).

Five things a `statStep({…})` scan cannot see:

1. **`abilityStep(id, phase, {…})`** (`combat_abilities.js:659`), 44 call sites. Its object is the
   third argument. Covered; see *The `getAbilityStatSteps` boundary*.
2. **`chaosChannelsFireBreathWrite(ctx)`** (`stats_sequence.js:346`) returns the `writes`/`when`/
   `apply` triple, which `chaosChannelsFireBreathStep` spreads into `statStep`. Its closures read
   four pre-sequence constants — `channels`, `ccGrantsThisSlot`, `ccIndependentChannels`,
   `ccFireBreathStrength` — all now in the tables.
3. **`attackSpecificStep(id, writes, apply, when, sourceLabel)`** (`combat_effects.js:377`), **55**
   call sites, positional arguments. Scanned separately: its `apply`/`when` closures read exactly
   nine identifiers — `DOS_DEFENSE_FULL`, `DOS_DEFENSE_NONE`, `DOS_DEFENSE_WEAPON_IMMUNITY`,
   `HALT`, `elemResistBonus`, `hasElementalArmorEffect`, `hasResistElementsEffect`,
   `riderResistanceQuery`, `hasAbil` — **every one module-level**. So the two attack-specific
   sequences are a gap in the *scan's universe* and contribute **nothing** to the census population:
   their closures read module constants, and the lists themselves (`EFFECTIVE_RESISTANCE_STEPS`, the
   defense list) are module-level too, built once rather than per derivation. The only
   attack-specific steps built inside `deriveUnitStats` are the To-Hit ledger's (`stats.js:2668`),
   whose closures are `chanceFields` and `allHitFields`, both listed.
4. **The Rust patch** (`stats.js:1816-1821`) re-writes the ability layer's `rust` step with
   `when: () => rustActive` and an `apply` closing over `legacyApply` and `rustRangedStep`.
5. **The identity-sampling patch** (`stats.js:2272-2283`) returns `{ ...step, when }` for the step
   at `c:chaosSurge`'s rank, with a predicate closing over `keys`, `identitySamples`, `identityAt`
   and the step's prior `when`. Instrumentation, not an engine write, but it is a second replaced
   `when` and is counted.

**Computed `writes:` arrays are deliberately out of scope, and that is a conclusion rather than an
omission.** They do read pre-sequence constants (`strengthFields`, `rangedTypeFields`,
`thrownTypeFields`, `secondaryHitFields`, `attackWrites`, `rtbWrites`). But `writes` is
declaration metadata for `assertStepWrites` and the trace: evaluating it changes no record field
and decides neither a write's admission nor its magnitude. Under F244's rule it is not a missing
positioned write. An ability-dependent `writes` expression would be a trace-shape question, not a
record-seeding one.

The **Versions** column is the *effective* scope: where the constant's read is live — the reading
step's `STEP_VERSION_SCOPES` scope (`steps.js`) narrowed by the constant's or the branch's own
version term. Where the two differ the row says both. 21 rows were checked against the table.

---

### Class (a) — template / roster / input facts that legitimately stay constants

The record's seed values and the identity of the unit as the roster ships it. These are what
`template:*` writes; a constant here is the input, not a stand-in for an engine write.

| Constant | `stats.js` | Read by | Computed from | Engine write it stands for | Versions |
|---|---|---|---|---|---|
| `version` | 10 | `cast:destiny[when]`, `cast:destiny:supernatural[when]`, `immunity:immunityCurseGating[when]+[apply]`, `b:marionetteChanneler[when]`, `c:landLinking[apply]`, `c:lionheart[apply]`, `c:weakness[apply]` | `input.version` | none — the model dimension | all |
| `isCoM1` | 27 | `template:constructCatapult[when]`, `template:zombies:toBlock[when]`, `c:heavenlyLight[apply]`, `c:warpDefense[apply]`, `c:supremeLight[when]`, `e:supremeLight[when]` | `version` | none — version test (F145) | all |
| `isCoM2` | 30 | 15 steps incl. `template:baseThresholds`, `c:weapon`, `c:level`, `e:clamp`, both `attackSpecific:chance:*` | `version` | none — version test (F145) | all |
| `isCoMVersion` | 741 | `c:flameBlade[apply]`, `c:holyArmor[apply]`, `c:warpAttack[apply]`, `c:warpDefense[apply]` | `version` | none — version test (F145) | all |
| `isWarlord` | 219 | 11 steps incl. `b:nausea`, `c:shatter`, `d:fortification`, `d:hierophany` | `version` | none — version test (F145) | all |
| `identity` | 23 | `template:zombies:toBlock[when]` (`.specialUnit`), `a:chosen[when]` (`.specialUnit`), `d:nightGoblinsNightVision[when]` (`.specialUnit`), `c:level[apply]` (`.isHero`), `b:marionetteChanneler[when]` (`.heroTypeId`) | `initializeUnitIdentity(input)` | template record fields; `specialUnit`/`heroTypeId`/`isHero` are roster facts no step writes | all |
| `isHero` | 25 | `b:sanctify[apply]` | `identity.isHero` | template field. F187 ruled no conversion writes it | Warlord |
| `calcBaseAtk` | 513 | `template:stat:base[apply]` | `input.atk` | the template's `attack` | all |
| `calcBaseDef` | 514 | `template:stat:base[apply]` | `input.def` | the template's `defense` | all |
| `calcBaseRes` | 515 | `template:stat:base[apply]` | `input.res` | the template's `resistance` | all |
| `calcBaseHP` | 516 | `template:stat:base[apply]` | `input.hp` | the template's `hitpoints` | all |
| `baseToHitMod` | 520 | `template:baseThresholds[when]+[apply]` | `input.toHitMod` | the DOS record's `melee_tohit` | step `SCOPE_ALL`; DOS branch — a modern caller supplying it is halted by `foreignHitInputs` (`stats.js:534`) |
| `baseToHitRtbMod` | 521 | `template:baseThresholds[when]+[apply]` | `input.toHitRtbMod` | the DOS record's `ranged_tohit` | as above |
| `baseToBlkMod` | 522 | `template:baseThresholds[when]+[apply]` | `input.toBlkMod` | the record's to-block modifier | all |
| `baseHitChance` | 543 | `template:baseHitChance[when]+[apply]` | `input.hitChance` | the modern record's `hitchance` | `template:baseHitChance` is `SCOPE_MODERN` |
| `baseHitMelee` | 544 | `template:baseThresholds[when]+[apply]` | `input.hitMelee` | the modern record's `hitchancemelee` | step `SCOPE_ALL`; modern branch, same halt |
| `modernSecondaryHitMod` | 545 | `template:baseThresholds[when]+[apply]` | `input.hitRanged/hitThrown/hitBreath` | `hitchanceranged`/`thrown`/`breath` | step `SCOPE_ALL`; modern branch, same halt |
| `baseGazeRanged` | 1863 | `template:stat:base[apply]` | `recordContext.dosGazeStrength`, `gazeDisabled` | the template's shared `.ranged` byte as a gaze | step `SCOPE_ALL`; 0 outside DOS, where no record carries the mirror |
| `baseDoomGaze` | 1868 | `template:stat:base[apply]` | `recordContext`, `effectiveAbilities.doomGaze`, `gazeDisabled` | the template's Doom Gaze strength | all |

19 rows, all class (a). `finishedUnitType` looks like a template fact and is not; it is in class (d).

*Reached only through a helper (18):* `baseUnitType` (24), `isFantasticBase` (26),
`suppliedAbilities` (31), `baseUnitRace` (63), `unitName` (64), `identityMeta` (104),
`baseDoomGazeStat` (446), `inputBaseDef` (485), `inputBaseRes` (486), `inputBaseHP` (487),
`nodeAuraVal` (632), `legacyLightDarkVal` (740), `ownEternalNight` (742), `enemyEternalNight` (743),
`hasAnyEternalNight` (744), `enemyEyeOfHeaven` (746), `gazeDisabled` (1240), `hasDoomGazeSlot` (1886).

### Class (b) — a training-time engine write, carried as a constant

| Constant | `stats.js` | Read by | Computed from | Engine write it stands for | Versions |
|---|---|---|---|---|---|
| `wpn` | 351 | `c:weapon[apply]` | `weapon` → `weaponPreRust` → `artificerMagicWeapon`, `constructCatapult`, `weaponEligible`, `input.weapon`; then `rustActive` | the **weapon-material enchantment on the permanent record**: `CreateUnit.CAS!NOLOGISTIC!+9 "SETENCHANTMENTFLAG(U,EncMagic,1,1);"` (Artificer, training), CoM 1's Catapult constructor `_UNITS[si].mutations = 1` (`unitcalc.c`, com1:0x8EEA4-0x8EEAF), and the roster unit's own `mutations & UM_WEAPON_QUALITY_MASK` | all |
| `hasWeaponMaterial` | 2014 | `c:weapon[when]` | `weapon` | same write, read as a gate | all |
| `materialSecondaryOpen` | 1971 | `c:weapon[apply]` | `isCoM1`, `focusMagicActive` | none — a version/effect interaction | `c:weapon` is `SCOPE_ALL`; the term only bites in CoM 1 |
| `appliedRtbToHitWpn` | 1960 | `c:weapon[apply]` | a `let` the step mutates | none — step-internal state | all |
| `weaponHitWrite` | 1981 | `c:weapon[apply]` | `wpn`, `materialSecondaryOpen`, slot predicates | the material's To-Hit tail; magnitude of the same write | all |
| `weaponMeleeOpen` | 2008 | `c:weapon[apply]` | `isCoM2`, `runCtx.base.atk` / `u.atk` | already a positioned read — the model to copy | all |
| `lvl` | 218 | `c:level[apply]` | `level` → `levelEligible` → `loadoutEligible`, `abilities.spiritLink`, `destinyActive`; `input.level` | the **experience level on the permanent record**: DOS `_UNITS[].Level`, modern `B.level`. Destiny writes it (`B.level := 1`, $0059A445); Spirit Link widens eligibility for it (F245) | all |
| `levelRank` | 866 | `c:discipline[apply]`, `d:psychoForce[apply]` | `level` | same field, as an ordinal | modern / Warlord, per those two steps |
| `gazeLvlMod` | 1249 | `c:level[apply]` | `lvl`, version | magnitude of the level write | `c:level` is `SCOPE_ALL`; non-zero in the DOS branch |
| `doomGazeLvlMod` | 1252 | `c:level[apply]` | `lvl`, version | magnitude of the level write | as above |
| `soulFlayLevels` | 902 | `b:soulFlay[apply]` | `levelRank` | magnitude read of the same field | Warlord |
| `orihalconActive` | 1008 | `c:orihalcon[when]` | `armor` → `armorInput`, `armorExists`, `loadoutEligible`, `isHero` | `B.EnchantmentFlags[EncOrihalcon]`, a permanent armour-material flag. **The write is cited for CoM 1 only** (`unitcalc.c`, com1:0x8F853 and the creation write at com1:0x8EE45ff); `Units.RecalculateUnits.pas:1784` is the modern **read**, and no modern write site is reconstructed. Stated rather than assumed | CoM 1, modern (`c:orihalcon` is `SCOPE_COM_PLUS`) |
| `altarOfTheMoon` | 238 | `training:altarOfTheMoon[when]` | `isWarlord`, `abilities.altarOfTheMoon`, `baseUnitRace`, `isHero` | the `CreateUnit.CAS` Altar of the Moon block (mention — see the citation note) | Warlord |
| `altarHunter` | 245 | `training:altarOfTheMoon[apply]` | `altarOfTheMoon`, `unitName` | its `STypeID=210` branch | Warlord |
| `altarWitchdoctor` | 246 | `training:altarOfTheMoon[apply]` | `altarOfTheMoon`, `unitName` | its `STypeID=203` branch | Warlord |
| `altarOfTheSun` | 255 | `training:altarOfTheSun:figures[when]` | `altarOfTheSunEligible`, `unitName` | the Altar of the Sun +1 figure branch | Warlord |
| `altarOfTheSunHolyMother` | 254 | `training:altarOfTheSun:holyMother[when]` | same | its Holy Mother +1 melee branch | Warlord |
| `dragonMound` | 262 | `training:dragonMound[when]` | `isWarlord`, ability, `baseUnitRace`, `isHero` | the Dragon Mound block | Warlord |
| `ludusAgoge` | 270 | `training:ludusAgoge[when]` | same + Legionary name | the Ludus Agoge block | Warlord |
| `motherFungus` | 278 | `training:motherFungus[when]` | same | the Mother Fungus block | Warlord |
| `poolOfRepentance` | 284 | `training:poolOfRepentance[when]` | same | the Pool of Repentance block | Warlord |
| `sanctaBasilica` | 292 | `training:sanctaBasilica[when]` | same | `CreateUnit.CAS!NOFROSTCLUB!+2..+31 ": new effect of Sancta Basilica :" "!NOBASILICA!"` | Warlord |
| `pillarOfFaith` | 1100 | `training:pillarOfFaith[when]` | `pillarOfFaithCount` | the Pillar of Faith religious-building resistance | Warlord |
| `pillarOfFaithCount` | 1097 | `training:pillarOfFaith[apply]` | `isWarlord`, `isFantasticBase`, `isHero`, `abilities.pillarOfFaithRes` | magnitude of the same write | Warlord |
| `naturalSelectionCoal` | 978 | `training:naturalSelection:coal[when]` | `naturalSelectionEligible`, ability | the Natural Selection mineral branches | Warlord |
| `naturalSelectionIron` | 979 | `training:naturalSelection:iron[when]` | same | same | Warlord |
| `naturalSelectionNightshade` | 982 | `training:naturalSelection:nightshade[when]` | `naturalSelectionEligible`, count | same | Warlord |
| `naturalSelectionNightshadeCount` | 980 | `training:naturalSelection:nightshade[apply]` | `abilities.nightshade` | magnitude | Warlord |
| `naturalSelectionPowerMinerals` | 991 | `training:naturalSelection:powerMinerals[when]` | count | same | Warlord |
| `naturalSelectionPowerMineralsCount` | 988 | two `training:naturalSelection:*[apply]` | `naturalSelectionEligible`, ability | magnitude | Warlord |
| `survivalInstinctToBlkBonus` | 1003 | `training:survivalInstinctToBlock[when]+[apply]` | `isWarlord`, `isNormalUnitType(baseUnitType)`, ability | the Survival Instinct To-Block training write | Warlord |
| `alumniOfAcademy` | 1703 | `training:alumniOfAcademy:figures[when]` | `isWarlord`, ability, `baseUnitRace`, `isHero`, `unitName`, `abilities.mechanical`, `rangedFieldContext.permanentMagicalRangedField` | the Academy +2 figure training write; the last two terms are **permanent-record reads** — class (d). F244.3i left it here and says why: the figure sequence carries no attack field and no `ctx.base`, and `ctx.base` would be the wrong record anyway. F243 is the prerequisite | Warlord |
| `energyCannon` | 1710 | `d:energyCannonThreshold[when]` | `isWarlord`, two abilities, `rangedFieldContext.hasPermanentRangedStat` | the Energy Cannon grant; the last term is a permanent-record read, and reads `ctx.base` since F244.3i — as does its second reader, the post-run Destruction rider this row missed | Warlord |
| `energyCannonHitField` | 1716 | `d:energyCannonThreshold[apply]` | record shape | none — record structure | Warlord |
| `lightningBladeSlots` | 1909 | `training:lightningBlade:breath[when]+[apply]` | `lightningBladeAbil` (→ `baseNormalTrainingUnit`), the channel list | Altar of Storm, `CreateUnit.CAS!NOBARAY!+10..+15 ": new effect of Altar of Storm, all units recruit from the city gains +1 lightning breath, if unit already have thrown then convert innate thrown to innate lightning breath :" "ENDOFUNIQUEBUILDING"` | Warlord |

**Citation note.** Only five of these rows carry a resolvable anchor (Artificer, Sancta Basilica,
Lightning Blade, plus the two DOS addresses). The Altar of the Moon, Altar of the Sun, Dragon
Mound, Ludus Agoge, Mother Fungus, Pool of Repentance, Pillar of Faith, Natural Selection, Academy
and Energy Cannon rows carry **mentions**, which the grammar does not audit. Each step already
carries its own `PROVENANCE[…]` span in `stats_sequence.js`; the anchors belong there and this
table points at them rather than restating them. F244.2 and F244.3 should quote the step's span
rather than re-deriving.

*Reached only through a helper (17):* `loadoutEligible` (207), `levelEligible` (215),
`level` (217), `artificerMagicWeapon` (231), `altarOfTheSunEligible` (252),
`weaponEligible` (337), `constructCatapult` (345), `weaponInput` (347), `weaponPreRust` (348),
`weapon` (350), `armorInput` (363), `armorExists` (370), `armor` (371),
`naturalSelectionEligible` (977), `rangedFieldContext` (1687), `weaponHitRanged` (1972),
`weaponHitThrown` (1979).

### Class (c) — a permanent-record write made before the sequence

Not all of these are cast-time; the class is "an engine write to the record that the calculator
makes before any step runs", and the *Engine write* column says which kind each is. Splitting the
class by kind is not possible at the granularity of a constant: `abilities` alone carries template,
training, cast and region-`b` writes at once, which is exactly the problem F244.3 exists to solve.

| Constant | `stats.js` | Read by | Computed from | Engine write it stands for | Versions |
|---|---|---|---|---|---|
| `rustActive` | 320 | the patched ability `rust` step and its `rust:ranged` subformula, applied from inside it rather than composed on its own — which is why `steps.js` scopes `d:rust` and has no `d:rust:ranged` row — and `weapon` | `version`, `abilities.rust`, `finishedIdentity.fantastic` (F246 made it `rustActiveAt`, over the permanent record) | **cast**: the Rust cast's permanent clears (`COSpell.CAS`, the `SRust` block after `!NOTHIEROPHANY!`), nine flags (F242) | Warlord |
| `destinyActive` | 80 | `c:destiny[when]` | `destinyActiveForUnit(suppliedAbilities, version)` | **cast**: Destiny's `B.race := 19; B.Fantastic := True; B.experience := 0; B.level := 1` ($0059A35E..$0059A633). `cast:destiny` and `cast:destiny:supernatural` already exist; the constant is a third reader | modern |
| `permanentFantastic` | 81 | `b:fieryFury:race[when]` | `isFantasticBase \|\| destinyActive` | **template or cast**: the permanent `Fantastic` flag, which `a:baseCopy` now publishes as `ctx.base.fantastic`; the post-run assertion at `stats.js:2400` checks the two agree | Warlord |
| `marionette` | 67 | `b:marionette:rangedType[apply]`, `b:marionette:ascensionRangedType[when]+[apply]` | `deriveMarionettePackage(identity, markIntrinsicLucky(suppliedAbilities), version)` | **region `b`**, not cast: the `UnitCalcPre.CAS` Marionette package. Its 30+ ability grants are merged into `abilities` pre-sequence | Warlord |
| `marionetteOwned` | 203 | three `b:marionette:*[when]` | `marionette.state` | the owned branch's gate | Warlord |
| `marionetteStrayed` | 204 | `b:transmuteEquipment:heroAugment[when]` | `marionette.state` | `UnitCalcPre.CAS!STRAYEDMARIONETTE!+0..+28 "!STRAYEDMARIONETTE!" "!NOLONGERSTRAYEDMARIONETTE!"` | Warlord |
| `marionetteAttackBonus` | 205 | `b:marionette:stats[apply]` | `marionette.attackBonus` | magnitude | Warlord |
| `marionetteDefenseBonus` | 206 | `b:marionette:stats[apply]` | `marionette.defenseBonus` | magnitude | Warlord |
| `outlanderReform` | 92 | four `b:outlander*[when]` | `applyOutlanderReformGrants(…, permanentFantastic, isHero)` | **training / overland / region `b`, mixed**: the reform block's own eligibility, from four `BASEFANTASTIC(U)` sites (F198). Its ability grants are merged into `abilities` pre-sequence | Warlord |
| `abilities` | 96 | 24 steps' `when`, 2 `apply` | the five grant hoists over `input.abilities`, plus the Golem shaping | **all four kinds at once.** The ability map is the calculator's carrier for every enchantment flag, and six pre-sequence transforms write it. See the transform table | all |
| `finishedImmunities` | 1777 | `immunity:immunityCurseGating[when]+[apply]` | `effectiveAbilities` | **none** — the strip is artificial (`CLAUDE.md`, *Deliberate deviations*); a declared cross-boundary read in `tools/unit_checks/identity_record_choice.js` | all |

*Reached only through a helper (3):* `marionetteDerivation` (65), `outlanderDerivation` (85),
`explosiveEligible` (409).

Two more — `ccFireBreathAbil` (455) and `ccDosBaseRangedMax` (466) — reach `ccGrantsThisSlot` only
through the slot context `buildSlotContext` builds (`ccFireBreathGranted`, `ccDosBreathEligible`),
which is a named function outside `deriveUnitStats`, so the initializer closure does not follow
them and they are not counted in the 68. `ccFireBreathAbil` is the Chaos Channels cast flag;
`ccDosBaseRangedMax` is a version magnitude.

### Class (d) — a recalculation-region read that should be a positioned record read

| Constant | `stats.js` | Read by | Reads today | The engine's own read | Versions |
|---|---|---|---|---|---|
| `inputBaseAtk` | 483 | `c:heavenlyLight[apply]` | the card's melee input | `if B.attack > 0` (`Units.RecalculateUnits.pas:1431`, and `:1450` in the $0059E2B8 tail) — the **permanent** record, which `training:artificer` (+1) and `cast:rebuild` (+2) write. **Defect 1** | `c:heavenlyLight` is `SCOPE_COM_PLUS`; the `inputBaseAtk` branch is the modern one |
| `heavenlyLightMeleeToHitAt` | 1186 | `c:heavenlyLight[apply]` | `heavenlyLightMaterialTail` and (CoM 1) `u.atk` / (modern) `inputBaseAtk` | same; the CoM 1 arm is already positional | CoM 1, modern |
| `baseFigs` | 482 | `b:bombsGrenades[apply]` | `input.figs` | the finished `U.figures`; **F243 owns it** | Warlord |
| `finishedUnitType` | 112 | `c:shatter[when]` | the identity projection | the calculated record at the block's rank; F246 made it `unitTypeAt(u)` | all (`c:shatter` is `SCOPE_ALL`) |
| `ccGrantsThisSlot` | 1917 | `chaosChannelsFireBreathWrite`'s `when` and `apply` — `a:chaosChannels:fireBreath` (modern), `c:chaosChannels:fireBreath` (DOS), and MoM 1.31's recompute copy | `context.ccFireBreathGranted` (from `abilities.ccFireBreath`), `context.ccOwnsThisSlot`, `context.ccDosBreathEligible` (the template's ranged type/strength), and the live `u[rangedTypeField]` | the admission gate is the permanent record and reads `ctx.base` since F244.3i; whether the slot is free is the block's own live read, and that half was already positional | all |
| `identityAt` | 115 | the identity-sampling patch's `when` (`stats.js:2277`) | `identity` plus the running `u.race`/`u.fantastic` | already positional; the sampler is instrumentation | all |
| `blazingEyesActive` | 444 | `c:blazingEyes[when]` | `unitInRealmAt(u,'chaos')` — positional | `IsChaosUnit` at the block's rank | modern |
| `hasMeleeAttackAt` | 1144 | 8 steps' `apply` | `runCtx.base.atk` — positional | `B.attack > 0` | all |
| `bombsGrenadesActive` | 426 | `b:bombsGrenades[when]` | `ctx.base.atk` positional, plus `explosiveEligible`, `bombsGrenadesFlying` | `GETSTAT(U,SAttack,1)>0 %OR GETSTAT(U,AFlying,1)>0` — the first term already positional | Warlord |
| `warlordEternalNightActive` | 803 | `b:eternalNight:poorVision[when]` | `unitRealmAt(u)` positional, `undeadEnchantmentFlag` pre-sequence | `EncUndead` at the block's rank; the pre-sequence half is **F235's open question** | Warlord |
| `greatUnbindingActive` | 956 | `b:greatUnbinding[when]` | `u.fantastic` positional, six `hasAbil` flags pre-sequence | the enchantment flags at the block's rank | Warlord |
| `unitIsChaos` | 1299 | `c:warpReality[when]` | positional | correct; the DOS half is F234 | all |
| `nodeAuraActive` | 642 | `c:nodeAura[when]` | positional | correct | all (`c:nodeAura` is `SCOPE_ALL`) |
| `spellWardActive` | 690 | `c:spellWard[when]` | positional | correct | modern |
| `realmWardActive` | 696 | `c:realmWard[when]` | positional | correct | CoM 1 |
| `landLinkingEligible` | 626 | `c:landLinking[when]` | positional | correct | CoM 1, modern |
| `supremeLightEligibleAt` | 1926 | `c:supremeLight[when]`, `e:supremeLight[when]+[apply]` | positional, plus `abilities` and `context.rtbTypeRaw` | `U.race = RCLife`; the type-token half is F230 | CoM 1, modern |
| `chaosSurgeCount` | 720 | `c:chaosSurge[when]` | positional | correct | all |
| `chaosSurgeMeleeBonus` / `RtbBonus` / `ResBonus` | 723/726/729 | `c:chaosSurge[apply]` | positional | magnitudes | all |
| `darknessAtkBonus` / `DefBonus` / `ResBonus` | 819–821 | `c:darkness[apply]` | positional | magnitudes | all |
| `eternalNightEnemyResPenalty` | 783 | `c:eternalNight:enemyResistance[when]+[apply]` | positional | correct | CoM 1, modern |
| `trueLightBonuses` | 836 | `b:trueLight` / `c:trueLight`[apply] | `unitRealmAt(u)` positional, `undeadEnchantmentFlag` pre-sequence | F235's open question again | MoM, Warlord |
| `warlordFlameBladeOwnsSlot` | 1920 | `d:flameBlade[when]+[apply]` | positional | correct | Warlord |
| `weaknessBinaryHits` | 2087 | `c:weakness[apply]`, `d:weakness[apply]` | positional | correct | all |
| `fieryFuryRtbWrite` | 2114 | `b:fieryFury[apply]`, `c:flameBlade[apply]` | positional slot predicates, `ffRegularBonus` pre-sequence | mixed | Warlord |
| `recordContext` | 1512 | `c:weapon[apply]`, `training:militaryWorkshop[apply]`, `c:supremeLight[when]`, `e:supremeLight[when]+[apply]` | the slot context from `input.rtb`/`input.rtbType`/`input.modernAttacks` — the **permanent** attack record | `BaseUnits[i].ranged`, `rtbTypeRaw`. F244.3i moved the three readers that could take it off `a:baseCopy`; what is left on the slot context is record *structure* (which field a slot is, which gaze mirrors it carries) and the `training`-phase readers, which run ahead of the copy | all |
| `derivationContexts` / `channels` | 1624 | 60 steps' `apply` | same | record structure plus the permanent attack record | all |
| `hasGazeRangedSlot` | 1883 | `e:clamp[apply]` | `recordContext.gazeType`, `gazeDisabled` | which mirrors of the shared byte the record carries — structure | `e:clamp` is `SCOPE_ALL`; true only in DOS |
| `doomGazeFloorKeeps` | 1889 | `e:clamp[apply]` | `isCoM2`, `gazeDisabled`, `hasDoomGazeSlot` | same | all |

**11 of these 34 already read the record positionally** — `blazingEyesActive`, `hasMeleeAttackAt`,
`bombsGrenadesActive`, `nodeAuraActive`, `spellWardActive`, `realmWardActive`,
`landLinkingEligible`, `unitIsChaos`, `warlordFlameBladeOwnsSlot`, `weaknessBinaryHits`,
`identityAt` — and are the model the other 23 should follow.

*Reached only through a helper (13):* `finishedIdentity` (111), `unitTypeAt` (116),
`unitRealmAt` (117), `undeadEnchantmentFlag` (129), `encUndeadAtClassifier` (150),
`chaosChannelFlag` (156), `helperRealmRecovery` (180), `realmMembershipAt` (181),
`unitInRealmAt` (193), `spellWardArmMatches` (687), `isDeathUnitAt` (774),
`heavenlyLightMaterialTail` (1182), `effectiveAbilities` (1741).

### The `getAbilityStatSteps` boundary

`getAbilityStatSteps(effectiveAbilities, version, identityPredicates)` (`stats.js:1799`) is called
with seven `identityPredicates` fields. They are pre-sequence constants that a `when` or a
step-creating `if` reads, and they are not among the 169, because the wrapper hides them.

| Field | Source | Read by | Engine write it stands for | Versions |
|---|---|---|---|---|
| `isHero` | `identity.isHero` | `cast:rebuild` / `b:rebuild`'s phase choice, `c:tactician` / `b:tactician`'s branch pair | the hero flag; F187 ruled no conversion writes it, so a constant is right | all |
| `misleadEligible` | `u => misleadActiveForUnit(abilities, u.fantastic, version)` (`stats.js:630`) | `e:mislead[when]` | already positional | modern |
| `survivalInstinctEligible` | `u => survivalInstinctActiveForUnit(abilities, unitTypeAt(u), version)` (`stats.js:614`) | `c:survivalInstinct[when]` | already positional | CoM 1, modern |
| `outlanderReform` | `applyOutlanderReformGrants` | `b:battleArmor`, `b:magitekEngine` gates | the reform block's `BASEFANTASTIC` eligibility; class (c) | Warlord |
| `strengthFields` | `derivationContexts.map(c => c.strengthField)` | every ability step's `writes` array | record structure | all |
| `baseFantastic` | `identity.baseFantastic` | the `if` around `c:breakthrough:normal` (`combat_abilities.js:1026`) | `not B.Fantastic` at $005A376D — the **permanent** record, which `cast:destiny` writes. **Defect 3** | modern |
| `combatSummoned` | `effectiveAbilities.combatSummoned` | the same `if` and `c:breakthrough:combatSummoned` | `not U.combatsummoned` — the calculated record; the flag has no positioned writer, so a constant is right | modern |

### Class (e) — UI-only gates, no engine term

| Term | `stats.js` | Carried by | The term | Stated where |
|---|---|---|---|---|
| `loadoutEligible`'s `!permanentFantastic` | 207 | `weapon`, `armor`, `level` | fantastic exclusion | `stats.js:337` says outright the material block "has no Fantastic gate in either engine family… The `!isFantasticBase` gate below is the UI's — a fantastic creature is never equipped" |
| `armor`'s `!isHero` | 371 | `orihalconActive` | hero exclusion | `stats.js:363` — "the control's, not the engine's: the compiled block gates on `EncOrihalcon` alone" |
| `hasTrueLight`'s `(!isCoMVersion \|\| isWarlord)` | 752 | `b:trueLight`/`c:trueLight`[when] | version scope | duplicate of `STEP_VERSION_SCOPES` (F145) |
| `gazeDisabled` | 1240 | `baseGazeRanged`, `baseDoomGaze`, `hasGazeRangedSlot`, `doomGazeFloorKeeps` | `enemyEyeOfHeaven` zeroing a template stat | no engine write; it suppresses the seed |
| the seven race-building `baseUnitRace === '<race>' && !isHero` terms | 238–292 | the seven `training:*[when]` | race + hero | **F213** — the scripts carry neither term |

### Class (f) — magnitudes, record structure and machinery

Each is the value a step writes, the shape of the record it writes into, or the sequence machinery.
None stands for a permanent-record write, and giving one a record field would restate a constant —
the F202 stage-2 ruling recorded at `POSITIONED_GRANT_FIELDS`.

`warlordCombatFlameBlade` 223, `ccIndependentChannels` 465, `ccFireBreathStrength` 471,
`focusMagicActive` 562, `vampirismActive` 567, `shadowStrikeActive` 575, `blazeOfGloryActive` 583,
`venomActive` 587, `darkForceActive` 647, `heavenlyLightActive` 654, `badMoonActive` 662,
`goodMoonActive` 663, `natureConjunctionActive` 664, `com1GuidingBeaconAura` 701,
`com1DivineBarrierAura` 702, `com1SoulLinkerAura` 703, `hasDarkness` 747, `hasTrueLight` 752,
`lionheartHpMod` 850, `enduranceActive` 856, `enduranceDefMod` 857, `enduranceHpMod` 858,
`charmOfLifeActive` 862, `disciplineActive` 887, `disciplineDefMod` 889, `disciplineAtkMod` 890,
`soulFlayActive` 899, `soulFlayAtkMod` 903, `soulFlayDefMod` 904, `soulFlayResMod` 905,
`plagueActive` 914, `poxHostActive` 928, `poxHostIsGoblin` 929, `goblinPoxAtkMod` 930,
`goblinPoxDefMod` 931, `goblinPoxResMod` 932, `natureLinkActive` 987,
`wofDefenderBonusActive` 1030, `hasWarlordBlade` 1054, `nonWarlordFlameBlade` 1055,
`fbAtkBonus` 1069, `ffRegularBonus` 1073, `ffMeleeBonus` 1077, `colossalStrength` 1089,
`colossalScaled` 1091, `holyArmorActive` 1092, `uphillBattleActive` 1105,
`godsPlayDicesResMod` 1106, `classicBerserk` 1118, `warlordBerserk` 1119, `weaknessPenalty` 1163,
`hwMeleeToHit` 1170, `gazeWarpHalves` 1262, `warpRealityActive` 1268, `hurricaneActive` 1302,
`vertigoHitPenalty` 1308, `vertigoBlockPenalty` 1309, `secondaryHitFields` 1657,
`secondaryHitTargets` 1670, `rustRangedStep` 1786, `legacyApply` 1817,
`focusMagicBranchSlots` 1895, `heavenlyLightHitPick` 1936, `holyWeaponHitPick` 1944,
`bladeMeleeBonus` 2117, `identitySamples` 2258, `keys` 2273, `when` 2275, `chanceFields` 2581,
`allHitFields` 2584.

Five of those — `rustRangedStep`, `legacyApply`, `identitySamples`, `keys`, `when` — are the two
post-construction patches' captures, not effect state.

*Reached only through a helper (17):* `bombsGrenadesFlying` (425), `strengthFields` (1625),
`com1AuraValue` (699), `darknessAtkDefMagnitude` (779), `darknessResMagnitude` (782),
`darknessBonuses` (808), `lionheartActive` (849), `disciplineVal` (886), `greatUnbindingCast` (953),
`warlordFieryBlade` (1053), `hwActive` (1169), `heavenlyLightThrownToHit` (1188),
`channelContexts` (1623), `SECONDARY_HIT_KINDS` (1634), `SECONDARY_HIT_FIELD_BY_KIND` (1635),
`SHARED_HIT_FIELD` (1638), `secondaryHitFieldsFor` (1655).

Six carry a term that belongs to another class: `badMoonActive`, `goodMoonActive`,
`natureConjunctionActive`, `ffRegularBonus` and `wofDefenderBonusActive` read
`permanentFantastic`, and `soulFlayActive` reads `isFantasticBase`. Under F244's rule those six
terms become `ctx.base.fantastic`.

---

### The record seed beyond the template stats, and the transforms that fill it

`statRecord` (`stats.js:2335`) seeds, beyond `res/def/atk/hp/gaze/doomGaze/toHit/toHitMelee/toBlk`
and the per-channel strength and type fields:

| Seed | Source | Count | What it is |
|---|---|---:|---|
| `POSITIONED_GRANT_VALUE_WRITES` | `effectiveAbilities[key]` verbatim | 2 | ability fields carrying a value, written by 5 positioned steps |
| `MAGIC_IMMUNITY_GATED_CURSES` | `!!effectiveAbilities[key]` | 10 | the curse flags `immunity:immunityCurseGating` clears (F199) |
| `POSITIONED_GRANT_FIELDS` | `!!effectiveAbilities[key]` | **11** | grantable keys some step *reads* at a rank (F202) |
| `POSITIONED_GRANT_WRITES` | `!!effectiveAbilities[key]` | 18 | grantable keys some step *writes* (F200) |
| `race`, `fantastic` | `identity.baseRace`, `identity.baseFantastic` | 2 | the permanent identity (F163) |

The two grant lists share five keys, so the record carries **38** non-stat fields. Every one is
seeded from `effectiveAbilities` — `abilities` after the transforms, plus the identity
passthroughs. So the seed is already "the ability map after the transforms", not the template.

**Six pre-sequence transforms** write that map, not four or five:

| Transform | Where | Writes | Engine write it stands for | Versions |
|---|---|---|---|---|
| the Golem shaping | `stats.js:44-46` | `suppliedAbilities.elemArmor = 'resistElements'` | a region-`a` hard-coded unit-type grant: `Caster.exe` 0x599E31 on base `unittype` 81, and CoM 1's `COM1_UT_GOLEM` — an inline mutation ahead of the four hoists, easy to miss | CoM 1, modern |
| `markIntrinsicLucky` | `stats_identity.js:692` | `luckyPhaseA` | **none.** A write-only marker; F147/F205 delete it | all |
| `applyLavaSmelterGrant` | `:523` | `weaponImmunity`, `missileImmunity`, `resistElements`, `elementalArmor`, `fieryBlade` | training/upgrade grants; five `PROVENANCE[lavaSmelter:*]` spans over `CreateUnit.CAS` and `OverlandEndTurn.CAS` | Warlord |
| `applySanctaBasilicaGrant` | `:590` | `sanctify`, `lucky` (+`luckyPhaseBase`), `magicImmunity` | `CreateUnit.CAS!NOFROSTCLUB!+2..+31 ": new effect of Sancta Basilica :" "!NOBASILICA!"` — four mutually exclusive `STypeID` branches. The hoist is **wider than the block** (Q30, F200 stage 3) | Warlord |
| `applyPillarOfFaithGrant` | `:701` | `lucky` (+`luckyPhaseBase`) | the Pillar of Faith 20% Lucky training grant, modelled as landed. **F200 stage 3 owns this one too** | Warlord |
| `deriveMarionettePackage` | `:753` | strayed: 8 keys. owned: up to 31 more, incl. `poisonImmunity`, `largeShield`, `missileImmunity`, `firstStrike`, `fireImmunity`, `lightningResist`, `illusionImmunity`, `lucky`, `coldImmunity`, `deathImmunity`, `weaponImmunity`, `poison`, `illusion`, `wallCrusher`, `armorPiercing`, `exorcise`, `bless`, `createUndead`, `lifeSteal` | the `UnitCalcPre.CAS` Marionette region-`b` book-count block | Warlord |
| `applyOutlanderReformGrants` | `:893` | `armorclad`, `powerEngine`, `haste`, `temporalGravityDrive`, `flying`, `illusionImmunity`, `energyWeaponry`, `psychoForce`, `pneumaField`, `resistMagic`, `discipline`; **deletes** 15 reform keys for a non-Outlander wizard and the `DERIVED_OUTLANDER_STATE_KEYS` | `UnitCalcPre.CAS`'s `NOTSAPIENS`/`NOXENOVET`/`COMBATOVERRIDE` blocks and `OverlandEndTurn.CAS!NOMAGITEKSCI!+2 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"` — training, overland and region `b` mixed | Warlord |

`applyHierophanyAbilityStrip` (`:994`) is the mirror image and belongs in the same discussion: it
clears 13 immunity/movement flags on the **finished** ability map (`stats.js:2476`), after the
chain, so a `UnitCalc.CAS` region-`d` write has no chain entry and no tooltip.

**Keys a transform writes that the record does not carry** (so a reader necessarily reads the
transformed map rather than the record): `weaponImmunity`, `resistElements`, `elementalArmor`,
`sanctify`, `magicImmunity`, `transmuteEquipment`, `sage`, `mechanicalMaster`, `ritualMaster`,
`charmed`, `arcaneWard`, `spellLock`, `forester`, `mountaineer`, `stoningImmunity`, `resistMagic`,
`healer`, `stoningTouch`, `counterImmunity`, `exorcise`, `bless`, `bloodSucker`, `createUndead`,
`regeneration`, `invisibility`, `destruction`, `healingAura`, `powerEngine`, `haste`,
`temporalGravityDrive`, `flying`, `energyWeaponry`, `discipline`, and the three `luckyPhase*`
markers — **36 keys**, 33 real plus 3 markers. The transforms write 56 keys in all; the record
carries 20 of them. Three of the 36 are live today: `sanctify` gates `b:sanctify`, `magicImmunity`
reaches `immunity:immunityCurseGating` through `finishedImmunities`, and `discipline` gates
`c:discipline`.

`fieryBlade`, `powerEngine`, `flying` and `discipline` are also the four keys **F209 reopened**:
F202 ruled each earns no step because its grant is a permanent write with no stat delta, and the
rebuilt SPEC states the opposite. Whichever F244.3 subtask touches Lava Smelter or the Outlander
reform must take that ruling as open rather than settled.

---

### Classification summary

Each constant has one **primary** class; a second is noted in its row. Both partitions are exact —
169 direct and 68 helper-only. `$S/f244_classify.js` re-derives both from the scan output and
**exits non-zero** on a name no class claims, a duplicate, or a class member the scan never saw; it
prints `OK — both partitions exact.`

| Class | Direct | Helper-only | Total |
|---|---:|---:|---:|
| (a) template / roster / input facts that stay constants | 19 | 18 | 37 |
| (b) training-time engine writes carried as constants | 35 | 17 | 52 |
| (c) permanent-record writes made before the sequence | 11 | 3 | 14 |
| (d) recalculation-region reads that should be positioned | 34 | 13 | 47 |
| (e) UI-only gates | 0 | 0 | 0 |
| (f) magnitudes, record structure and machinery | 70 | 17 | 87 |
| **total** | **169** | **68** | **237** |

Plus two constants reached only through a `buildSlotContext` field and seven reached only through
`getAbilityStatSteps`' `identityPredicates`, both noted where they belong rather than counted.

Class (e) has no primary member: every UI-only gate is a *term* of a constant whose primary class
is (a), (b) or (f) — which is why it is easy to turn one into a claimed engine write by accident,
and why the (e) table lists terms rather than constants.

---

### What F244.2 takes, and what is left

**F244.2 (weapon material and experience level).** `wpn`, `hasWeaponMaterial`, `weapon`,
`weaponPreRust`, `weaponInput`, `weaponEligible`, `artificerMagicWeapon`, `constructCatapult`,
`weaponHitRanged`, `weaponHitThrown`, `weaponHitWrite`, `materialSecondaryOpen`; `lvl`, `levelRank`,
`level`, `levelEligible`, `gazeLvlMod`, `doomGazeLvlMod`, `soulFlayLevels`; and the gate both chains
share, `loadoutEligible` → `permanentFantastic` → `ctx.base.fantastic`.

Two dependency corrections the review made, both accepted:

- **F242 must land first, or with it.** F244.2 would have `c:weapon` read the material the record
  carries, but Rust's clear of that material is a *pre-sequence constant* until F242 makes it a
  step. Sequencing F244.2 first would leave `weapon` reading a record no step has rusted.
- **F245 must land first, or `levelEligible` needs an explicitly temporary term.** Today
  `levelEligible` widens for a Spirit-Linked base-Fantastic Warlord unit. `ctx.base.fantastic` does
  not carry that widening until F245 makes Spirit Link's Fantastic clear a `cast` write.

**Armour is the same architectural class but is *not* mechanically inseparable** — the review is
right and the first draft was wrong. `armor` hangs off `loadoutEligible` and a separable `!isHero`
UI conjunct, and can keep a compatibility gate while weapon and level move. It still has to be
scheduled: either add it to F244.2 explicitly (with the same F245 dependency) or give it its own
F244.3 subtask. It is in neither today.

**Explicitly not F244.3's, though the class boundary would otherwise sweep them in:** `baseFigs`
(F243), `rustActive` and the Rust clears (F242), `finishedUnitType` and the `finishedIdentity`
readers (F246), `applySanctaBasilicaGrant` and `applyPillarOfFaithGrant` (F200 stage 3 + Q30),
`undeadEnchantmentFlag` / `chaosChannelFlag` / `encUndeadAtClassifier` (F235 must settle whether
Vampirism and Revenant set `EncUndead` first), and the seven race-building race/hero terms (F213).

### Proposed split of F244.3

The first draft's 3a would have seeded the record from the *pre-transform ability map*, which is
wrong: `input.abilities` is not template state — it carries selected buffs and curses. The review
caught it, and the split below fixes it by making the origin classification a subtask of its own.

| Subtask | Next outcome | Depends on | Size |
|---|---|---|---|
| **F244.3a** | Every raw ability key is classified by origin — template intrinsic, training grant, beneficial cast, detrimental cast, region-`b`/`d` grant, or non-record global/query input — and the classification gets a home and a mechanical check. Report plus the table; no seed change yet. | F244.1 | medium |
| **F244.3b** | The record seed carries only the keys F244.3a calls template-intrinsic. Every other seeded key becomes a positioned write, and `markIntrinsicLucky` is deleted (it writes a marker no line reads). The two smallest transforms are the worked example. | F244.3a | medium |
| **F244.3c** | `applyLavaSmelterGrant`'s five grants become `training` steps, each on its own `PROVENANCE[lavaSmelter:*]` span; `hasWarlordBlade` reads `fieryBlade` off the record. Re-opens F209's `fieryBlade` ruling and says so. | F244.3b | medium |
| **F244.3d** | `applyOutlanderReformGrants`' **training and overland** grants (`armorclad`, `powerEngine`, `resistMagic`, `discipline`) become positioned writes; the non-Outlander key deletion becomes an explicit gate rather than a mutation of the map. Re-opens F209's `powerEngine` and `discipline` rulings. | F244.3b | medium |
| **F244.3e** | The reform's **region-`b`** grants (`haste`, `temporalGravityDrive`, `flying`, `illusionImmunity`, `energyWeaponry`, `psychoForce`, `pneumaField`) become `b` writes at their block's rank. Re-opens F209's `flying` ruling. | F244.3d | medium |
| **F244.3f** | `deriveMarionettePackage`'s **strayed** branch (8 keys) becomes positioned `b` writes. | F244.3b | small–medium |
| **F244.3g** | The **owned/ascension** branch (up to 31 keys, book-count gated) becomes positioned `b` writes; the package's non-ability outputs (spell, charges, ranged type) stay constants. | F244.3f | large |
| **F244.3h** | `permanentFantastic` and `isFantasticBase` stop being read pre-sequence: `b:fieryFury:race`, `badMoon`, `goodMoon`, `natureConjunction`, `wofDefenderBonus`, `ffRegularBonus`, `soulFlay`, `pillarOfFaithCount`, `naturalSelectionEligible`, `heavenlyLightMaterialTail` and `identityPredicates.baseFantastic` read `ctx.base.fantastic`. Fixes defects 2 and 3. The post-run assertion at `stats.js:2400` becomes redundant and goes. | F245; order after F244.2 | small–medium |
| **F244.3i** | Closed 2026-09-04 for three of the four readers; `alumniOfAcademy`'s stays a pre-sequence constant and waits on F243, for the two reasons the F244.3i entry above gives. | F244.3b | medium |

Two things the split deliberately does **not** absorb, both flagged for a decision:

- **`getAbilityStatSteps`' creation-time gating** (defect 4). Where a positioned grant must make a
  later block *appear*, removing a hoist would remove the consumer step instead of leaving it
  unfired. That coupling is real, so it cannot simply be filed as unrelated cleanup — but it is
  also not F244's stated scope. It needs its own item or an explicit widening of F244.
- **`applyHierophanyAbilityStrip`** (defect 5), the post-chain write. Same class, opposite end.

### Defects the census turned up

1. **`c:heavenlyLight`'s modern melee gate reads the card input, not the permanent record.**
   *Category: faithfulness.* `stats_sequence.js:1016` is `if (inputBaseAtk > 0) u.atk += 1`, and
   `heavenlyLightMeleeToHitAt` (`stats.js:1186`) uses the same value for the To-Hit tail. The block
   is `if B.attack > 0` in both places — `Units.RecalculateUnits.pas:1431` for the strength write
   and `:1450` in the $0059E2B8 material tail. `B.attack` is not the card's melee: two
   permanent-record steps write it ahead of `a:baseCopy`, `training:artificer` (+1) and
   `cast:rebuild` (+2), so a unit whose roster melee is 0 can satisfy the engine's gate and fail
   the calculator's. Exactly the case `bombsGrenadesActive` was corrected for in F202. It is a
   modern **semantic** defect; both writes are `SCOPE_WARLORD`, so the divergence is currently
   observable in Warlord only. CoM 1 reads live `bu->melee` (`unitcalc.c:3646`) and is a different,
   correct block.
2. **`heavenlyLightMaterialTail` tests the template Fantastic flag where the block tests the
   permanent one.** *Category: faithfulness.* `stats.js:1182` is `… && (isCoM1 || (!isHero &&
   !isFantasticBase))`; the block is `not B.Fantastic and not B.ishero`
   (`Units.RecalculateUnits.pas:1447-1448`), and `cast:destiny` writes `B.Fantastic := True`
   ($0059A390). A Destiny unit keeps a +10% To-Hit tail the engine withholds. Both modern builds;
   CoM 1 short-circuits the term. Same shape as F192. The material term beside it is already right:
   `weapon === 'normal'` carries Artificer's permanent `EncMagic` and Rust's clear, which is what
   `not B.EncMagic and not B.EncMithril and not B.EncAdamant` asks. **Closed by F244.3h**: the
   Fantastic term is `!runCtx.base.fantastic` now.
3. **`c:breakthrough:normal`'s Fantastic term is the template flag, not the permanent one.**
   *Category: faithfulness.* `combat_abilities.js:1026` reads `identityPredicates.baseFantastic`,
   which `stats.js:1800` supplies as `identity.baseFantastic`. The block's admission is
   `(not U.combatsummoned) and (not B.Fantastic)` ($005A376D..$005A3DDE), and the comment beside the
   code says so — but `B.Fantastic` includes `cast:destiny`'s write and `identity.baseFantastic`
   does not. A Destiny unit with Breakthrough takes a +1 melee package the engine withholds. Both
   modern builds. Third instance of the F192 shape here. **Closed by F244.3h**, and with it this
   step's instance of defect 4: the term is the step's own `when` over `ctx.base` now, so the
   exclusion is a step present and unfired.
4. **`getAbilityStatSteps` gates most of its 44 steps by not creating them.** *Category:
   structural.* The eligibility sits in an `if (hasAbil(abilities, …))` around the `abilityStep`
   call rather than in a `when`, so the step is absent from the chain instead of present and
   unfired. That is invisible to the chain dump and to `STEP_VERSION_SCOPES`' complement check, and
   defect 3 is one of its consequences.
5. **`applyHierophanyAbilityStrip` is an engine write made after the chain.** *Category:
   faithfulness.* `stats.js:2476` applies a `UnitCalc.CAS` region-`d` write to the finished ability
   map, outside the sequence, so it has no chain entry and no tooltip.

### Review round (Method A, GPT 5.6 Sol)

`.reviews/F244.1.review-of-Claude.md`. The reviewer ran its own AST walk rather than the scan
scripts. Four blocking findings, all accepted and all folded into the text above: the missed
`baseHitMelee` and the ternary bug behind it; the two unscanned wrappers
(`chaosChannelsFireBreathWrite`, `attackSpecificStep`) and the second `when` patch; the F244.3 split
that would have seeded cast state as template state; and the count and dependency errors (36 not 34,
`POSITIONED_GRANT_FIELDS` 11 not 12, six transforms not four, the omitted Golem shaping, the
F242/F245/F200-stage-3 ownership corrections, and 3c/3d being too large for one prompt).

Of its should-fix findings, accepted: the class-(c) title ("cast-time" was wrong for the Marionette
and Outlander rows), the modern `EncOrihalcon` write being uncited, the training rows carrying
mentions rather than anchors, the *Versions* column not following its stated rule, "armour is
inseparable" being false, and the `writes:`-array conclusion needing to be stated rather than
implied. Its nit — that `git status` cannot establish "no calculator code changed" from a tree that
already carried F247's work — is accepted and the claim is now phrased as an author statement.

The reviewer's own count claims are worth recording. It re-derived 142 `statStep` literals and 44
`abilityStep` calls independently and agreed. Its 55 `attackSpecificStep` call sites is right: a
naive scan gets 56 by counting the definition. Two of its numbers were computed against a copy taken
before that round's corrections landed and are stale rather than wrong — the summary table as
`19+35+11+29+62`, and the arrow count as 27 against a claimed 34, both already recomputed. Its
report that the direct `deriveUnitStats` count is 160 rather than 159 was right in substance for the
wrong reason: the round-1 160 included the false positive `target` *and* missed `baseHitMelee`. The
corrected figure over the wider universe is **169**.

It did not verify the modern `EncOrihalcon` write either, and says so; that gap is recorded in the
table rather than papered over.

## 2026-09-02 — F247: `Units[i] := BaseUnits[i]` becomes a step, and `ctx.base` has one publisher

The permanent record used to be frozen by the runner: `runStatSteps` re-snapshotted `ctx.base`
after every step whose phase was in `PERMANENT_RECORD_PHASES`, so the freeze was a property of the
phase table rather than of a position. It is now a step. `a:baseCopy` heads region `a` in all five
chains, its `apply` is `runCtx.base = { ...u }` and nothing else in the calculation layer assigns
`ctx.base`; `PERMANENT_RECORD_PHASES` and the snapshot are gone.

**Boundary steps.** `statStep` grew one exception: a step with `boundary: true` may declare an
empty `writes` list, and `assertStepWrites` then demands it change nothing (the same loop, with an
empty declared set). It reaches the sparse trace with `changes: {}` and `boundary: true`,
`assertStatTraceOrder`'s "records no changes" rejection exempts it, and `projectStatTrace` projects
it onto every field as a value-free marker whose `from` and `to` are the running value.
`formatTraceTooltip` renders it as `— Calculated record seeded from the permanent record (phase a) —`,
with no `from → to`, since printing `5 → 5` would read as a transform that did nothing.

A projection therefore always has at least one entry, so "does this stat have modifiers" is no
longer the entry count: `traceHasWrites` (steps.js) answers it, and the four sites that asked by
counting — `updateModifiedDisplay` in `ui_card.js` and the three `to…HasModifiers` flags in
`stats.js` — call it. That matters beyond tidiness: dropping a marker-only projection instead (the
first attempt) lost the marker whenever `appendProjectedTraceEntry` later added a transform, which
is exactly the displayed Vertigo Defense penalty.

The To-Hit/To-Block ledger is a second sequence built by projecting the stat trace, so it projects
the position too, as `chance:baseCopy` with `projectionOf: 'a:baseCopy'` and no delta. Without it a
To Hit tooltip crossed from `template:baseThresholds` straight to a region-`c` write with no
divider, which is the case the boundary exists to mark.

**Citation.** Modern: `Units.RecalculateUnits.pas` $00599A8D..$00599B30, the `$01E1`-dword record
copy after `prevmaxmoves[i]` is saved. The enchantment-layer merge immediately behind it
($00599B30..$00599C2D — clear `EncMagic`, then OR the item/combat/overland layers into the copied
base layer, which is the same array) has no counterpart, because the calculator carries one flag
set per unit rather than four layers; that is said at the step, and both spans are cited.

DOS: there is no whole-record copy instruction at all. The battle-unit record is materialised from
the persistent unit field by field — `Load_Battle_Unit` `_fmemcpy`s 0x24 bytes out of
`unit_types[_UNITS[unit_idx].type]`, i.e. the *type table* selected by the persistent record, then
reads that record's own owner, Level, enchantments and Damage, and calls `BU_Construct`, which
re-seeds `tohit`, `resist` and the type attributes from the same table. `BU_UnitLoadToBattle`
(`combat.c`) calls that pair and only then reaches `BU_Apply_Battlefield_Effects`. So the seed and
the boundary are one position there; four DOS spans cite it.

**Measured.** 0 of 52440 derivations differ (`derivation_equivalence_diff.js` against the run's
baseline, 0 field differences). Because that tool's blind spot is a change that only shows with
several controls on at once, and what F247 could move is the *content* of `ctx.base`, a saturating
probe was run beside it: every control that writes the permanent record on together with every
control whose gate reads it, over 5 versions × 4 unit types × 2 melee values × 5 slot types ×
3 levels × 3 weapon materials = 1800 cases. 0 differ. Each version's chain dump differs from
baseline by exactly one inserted `a:baseCopy (provisional)` line. `node_unit_checks.js` 16,090
assertions, all passing, against 16,032 before; the increase is counting, not derived numbers — the
per-entry loops in `runModifierTraceChecks` and `runIdentityChecks` see one more entry per
record-derived projection, and `runCanonicalVersionScopeChecks` asserts one new scope row and five
new chain entries. `npm run provenance` 296/296, `cas_citation_audit.js` PASS, `npx playwright test`
143/143.

**Tests touched.** Eight assertions that indexed `entries[0]` or counted `entries.length` on a
projection now read a boundary-filtered view — `traceWrites` in `tools/unit_checks/assertions.js`,
`writes` in `tests/modifier-traces.spec.js`. They assert the same thing about the same write. Four
exact tooltip strings gained the marker line. `modifier-traces.spec.js` gained a positive assertion
that every chain carries the marker exactly once, the ledger's `chance:baseCopy` included, and a
new test pinning the DOS Vertigo-only Defense tooltip, which is the case the dropped-marker bug
produced.

**Review (GPT 5.6 Sol, `.reviews/F247.review-of-Claude.md`).** No blocking defect; three "should
fix", all accepted, and all three are folded into the description above: the citation covered less
than the comment claimed (six spans now, up from three) and its label was modern-only; the ledger
omitted the marker; the drop rule lost it after an appended transform. Its nit was accepted too —
the post-run assertion guarded on `baseRecord &&`, which would let a future failure to publish the
record slip past, and an absent record now throws by name.

Two of the reviewer's own claims are worth recording: it re-derived the 52440-case digest and the
five chain dumps independently and agreed, and it could not run the provenance tooling self-tests
(`EPERM` under its sandbox), so that half of `npm run provenance` is verified here only.

## 2026-09-02 — F228: nothing loads `Casapi.dll`; it is the published SDK

New file `Reference docs/Caster binary/Casapi.dll.md`, plus a subsystem-index row in
`CoM2 binary analysis.md`. No code change.

The DLL is the modding SDK the developer ships in `<CoM2>/CasApi/`, alongside `CasApi.pas`,
`Typedec.pas`, `SharedConstants.pas` and a `Readme.txt` that says so outright — and those four
files are byte-identical to what this repo vendors as `Reference docs/Script source/CAS reference/`,
so that directory is the SDK's headers, not a CAS artefact. A `casapi` scan over both shipped
distributions (40,936 + 11,227 files) hits only the DLL's own self-description and the manual's
1.5.2 changelog; no PE imports it; there are five PE files in the install and no launcher.

The DLL is `Caster.exe`'s engine modules minus the 20 presentation/input/audio modules and
`CasterCore`, plus one module `Casapi` that is the 914 stdcall exports. `CasterCore` turns out to
be a UI-facing facade, not the CAS script bridge — every external call into it comes from a
presentation module, none from `@Scripts@`.

The thing worth remembering: the DLL is built with range checking off for the units the accessors
reach (`Casapi`, `Units`, `Combat` emit zero `@BoundErr` calls; `Scripts`/`Init`/`OverlandMovement`
/`Economy` keep theirs, which is all 1,172 of the residual), and overflow checking off but for one
site. So `UnitBuildingRequirement`'s missing bounds are not a one-off bug — the whole export
surface has no compiler-emitted check, and `BuildingRequirement` shows the hand-written kind
failing open into an unassigned result. Hazard for native tool authors only.

GPT reviewer (Sol High, `.reviews/F228.review-of-Claude.md`) caught five real errors, all fixed:
the DLL has 8,707 `casapi` occurrences (8,705 TD32 names), not just its export-directory name; the
"no LoadLibrary-able spelling" line was false; 912 of 914 entry VAs coincide, not 914; the residual
1,172 checks are not `Init`'s twenty; and the out-of-table consequences were stated too
deterministically. Its one wrong claim: it puts the `@Castercore@UnitBuildingRequirement` caller at
`$0067BC97`, which is `push 0` — the call is at `$0067BB17`.

Note: the first two `codex_agent.py` runs lost their review — the launcher writes the agent's final
chat message over `--out`, so pointing the agent at the same path clobbers it. Third run wrote to a
different path and the file was moved into place.

## 2026-09-02 — F204: the Warlord `training` group takes `CreateUnit.CAS` line order

The 22 entries now run in the script's order, and `training` joined `TRANSCRIBED_PHASES`, so all 22
positions are non-provisional. `tools/unit_checks/version_scope.js` and
`tests/f20-source-order.spec.js` moved `training` to the transcribed side in the same change; only
Warlord has `training:` entries, so the global `TRANSCRIBED_PHASES` set reaches nothing else
(checked: the other four chains have 0).

Order, with the 1.5.12.9 block each step's `@span` digest resolves to: `artificer` 37, `militaryWorkshop`
248, `lightningBlade:breath` 296, `poolOfRepentance` 313, `dragonMound` 321, `ludusAgoge` 337,
`altarOfTheSun:holyMother` 362 / `:figures` 366 (exclusive arms of one `IF` at 357–368),
`altarOfTheMoon` 374, `sanctaBasilica` 414, `motherFungus` 445, `alumniOfAcademy:figures` 462,
`survivalInstinctToBlock` 523, then the five `naturalSelection:*` by their own write lines —
`powerMinerals` 539, `nightshade` 543, `wildGame` 547, `coal` 554, `iron` 558 — `pillarOfFaith` 574,
`malnourished` 616, `energyCannon` 693, `armorclad` 702. **Every number in the F204 body was 2 low
except `artificer`**, so those were a pre-1.5.12.9 release. Every `GOTO` across the represented
blocks jumps forward, so line order is creation order; the file's one back edge is the `FOR` loop
at `:17-28`, which ends before the first represented block. Many blocks `GOTO
"ENDOFUNIQUEBUILDING"` and so are mutually exclusive on a legal unit — that makes some pairs
unobservable, but does not disturb the linearization.

`armorclad` and `alumniOfAcademy:figures` take their `CreateUnit.CAS` line (702, 462). The
`OverlandEndTurn.CAS` route reaches an already-created unit, outside this script's order. The guard
is one-way, not symmetric: the creation site tests only its own building or spell, the upgrade site
tests the marker creation left. That is enough for the write to land once.

**One number moved, and the TASKS body predicted none.** `abilities.poison`: Gnoll Hunters 3 → 2
and Witchdoctors 1 → 0. Altar of the Moon's two `STypeID` arms *assign* `AFPoison` (`=2`, `=100`)
while Military Workshop's is a read-modify-write increment, and the script runs the workshop first
(258 vs 385). The old authoring order had them the other way round, so the increment landed on the
assignment. The new value is the script's.

`derivation_equivalence` reported **0 of 52440** across the change and is blind here by
construction: its cases are every control *solo* plus seeded 12-control draws, which cannot put
Military Workshop and Altar of the Moon on the same unit. **A digest of 0 is not evidence about an
intra-phase reordering** — reach for a saturated probe instead. That limit is now stated in the
tool's own header, which is where the next agent will look.

The probe that found it turned every training control on at once, over 8 base races × 7 unit names
× 6 attack shapes × {normal,hero} × {mechanical,not} × 3 figure counts = 4032 cases, run under both
orderings and diffed on the same derived-value digest. 96 differed, and the count factors exactly:
1 race (Gnoll) × 2 names (Hunters, Witchdoctors) × 4 attack shapes (the four with a blackpowder
channel; the magic-ranged and no-attack shapes give Military Workshop nothing to increment) × 3
figure counts × 2 mechanical × 2 unit-type. **The unit-type axis was inert** — `isHero` reads the
identity record, not the top-level `unitType` field the probe varied, so all 2016 normal/hero pairs
came back byte-identical and the 96 are 48 configurations counted twice. Altar of the Moon really
is non-hero-gated (`stats.js`); the probe never built a hero. A future probe of this shape should
vary the identity and should also cover a non-zero starting poison and the 100 sentinel.

Checks: `npm test` 142 passed; `npm run provenance` 295/295; `node_unit_checks` 16032 passed;
`cas_citation_audit` PASS, in-scope anchors 554 → 558 (four new ones in the rewritten chain comment).

GPT review (`.reviews/F204.review-of-Claude.md`) independently resolved all 22 spans to the same
lines and agreed with both rulings, the promotion and the poison direction. Its Medium finding was
that nothing pinned the *order* — `provisional` is a claim about evidence, and the assertion would
have passed with two entries swapped — so a 22-entry order assertion went into
`tests/f20-source-order.spec.js`. **Removed the same day on the user's decision**: it was a second
copy of the manifest order. The order is now pinned only by the manifest; a script-derived check
(resolve each entry's span anchor and assert the lines ascend) is the alternative if one is wanted
later. Its second Medium was the unexplained 96, now
factored above. Both Lows (the "every jump is forward" overclaim and the too-symmetric
two-entrances comment) are fixed.

## 2026-09-02 — F210: `base` splits into `template`/`training`/`cast`/`immunity`

`STEP_PHASES` is now `template, training, cast, immunity, a, b, c, d, e, attackSpecific`, and
`BASE_WRITE_KINDS` / `baseKind` / `baseWrites()` are gone — a step's position is spelled once. The
code tokens are the identifier form of the SPEC labels, the way `attack-specific` is `attackSpecific`,
because a chain key is literally `` `${phase}:${id}` `` and `assertStatChain` enforces that.

33 scope rows moved: 6 to `template` (`stat:base`, `baseThresholds`, `baseHitChance`,
`zombies:toBlock`, `constructCatapult`, `summonBranch`), 22 to `training` (every `CreateUnit.CAS`
write, Warlord only), 4 to `cast` (`rebuild`, `spiritLink`, and the two former-`perPass` Destiny
writes), 1 to `immunity` (`immunityCurseGating`, verified to be the only `artificial` entry in all
five chains). 167 `base:<id>` references and 33 construction sites rewritten across 21 files.

**`ctx.base` closes on `immunity`.** `PERMANENT_RECORD_PHASES` is the set of four, and
`runStatSteps` refreshes the snapshot through all of them. That is byte-identical to the old
behaviour — `immunity:immunityCurseGating` is the last former-`base` entry in every chain — and it
is what the artificial step means: its whole content is the assumption that the curse never landed,
so a later `BaseUnits[i].…` gate should read the stripped record. The step writes only curse flags,
never `atk`/`race`/`fantastic`, so no consumer distinguishes the two candidate freeze points today.

**One invariant is deliberately lost.** `contestedPermanentIds` / `assertPermanentWritesLandOnce`
are deleted with their four F20 cases (three more retired with `baseWrites()` — seven in total, the
only assertions F210 touched). Folding `perPass` into `cast-time` also means the phase-rank check
cannot preserve the old one-shot-before-per-pass ordering: `cast:destiny` ahead of `cast:rebuild`
would now pass. The Warlord chain still has them the right way round and the comment there says the
order is the list's own.

Tests: `npm test` 142 passed; `npm run provenance` 295/295; `node_unit_checks` 16032 passed;
`derivation_equivalence` 0 differing of 52440. Separately, dumping each version's chain from a
`HEAD` worktree and normalizing the four new prefixes back to `base:` gives a byte-identical
key order in all five versions.

GPT review (`.reviews/F210.review-of-Claude.md`) confirmed the mapping, `ctx.base`, assertion
integrity and the arithmetic; its Medium finding was the lost cast/per-pass ordering claim (accepted
and now stated accurately in the chain comment) and its Low findings were six stale "base stage" /
"`base` phase" comments, all fixed. Its `luckyPhaseBase` point is declined here: that is a control
id, not a phase token, and renaming it would break stored states — F205 deletes it.

## 2026-09-02 — F227.6: the seven small scripts take anchors, and the audit runs clean

49 line citations → 50 anchors from the map (one comma list emits two), 14 of them **text anchors**
— `MASTER.CAS` and `SpellMysticSurge.CAS` define no labels, and each anchor was checked unique in
the shipped file before use — 14 continuations expanded, all seven budget rows lowered to 0.
`--strict` and plain mode are now the same green check: 554 anchors, 139 delegated, 0 unresolved or
malformed, every one of the ten scripts at 0/0. No `@span`, no re-delimiting, no `/N`, no
`PROVENANCE` range into any of the seven. The map is deleted; the builder still runs (`build()`
through its export, 0 entries) and nothing outside itself names it. **F227 is closed.**

Alignment 1.5.12.7 → 1.5.12.9: `MASTER`, `CombatEndTurn`, `SpellMysticSurge` shift 0 (`MASTER` 403
changed in place); `OverlandEndTurn` shift 0 through 996, +21 after; `DisAbil` shift 0 through 355,
+5 from 357, +10 after 3464; `OLSpell` and `COSpell` shift 0 through 180 / 207, +308 after.
1.5.12.6.2 equals 1.5.12.7 for all but `DisAbil` (+10 at 29) and `OLSpell`.

`DisAbil.CAS:840`/`:846` read as 1.5.12.7 — the Artificer Upgrade gate and the Magical Weapon
Artificer arm, where the 6.2 lines are a Magical Weapon `AddAbilityLine` and `ORELEVEL=0` — →
`!NOLOGISTIC!+3` and `+9`, shipped 845 and 851. `OLSpell.CAS:587` is a different statement in each
release; every citing file is 1.5.12.9-numbered and means the Rebuild Mechanical write →
`!NOTMARKOFCONQUEROR!+8`.

**The wide scan** — bare `:N` in any paragraph carrying a `.CAS` mention, plus prose "line N" —
found stragglers across all ten scripts that the audit's heuristic never attributes: five into
`UnitCalcPre` (`:1058`, the 1.5.12.7 True Light block `:1507-1540`, `:30`/`:94` in a spec, Eye of
Heaven "lines 1839-1841", Lucky Star "line 1020" ×2), one into `UnitCalc` (the Sentience tail
`:1305-1306`), `CreateUnit` "lines 412-441" and "line 40" ×2, `DisAbil` "lines 1036-1046" (text
anchor on the section comment — no label within 200 lines), `COSpell` "line 1328", `OverlandEndTurn`
`:425`/`:577` and "line 391". Half came from the review. Left bare on purpose: Pascal, JS, `HELP.TXT`,
`UNITS.INI`, `spells.ini` numbers, and the inventory's `Line` column.

**Left whole, as a decision:** the md5-pinned 1.5.12.7 source-order tables in
`Reference docs/Caster binary/CoM2 binary - unit recalculation.md` §"Warlord regions b and d" —
46 rows and six bullets. The section states its own referent, so its numbers are not stale against
what they cite, and re-pinning is the alternative F227 rejected. Preamble corrected to say the release
is no longer shipped and is recoverable at `2c0fd48^`. Re-deriving it against 1.5.12.9 with
label-bounded rows is its own item, not a citation swap.

Two traps worth keeping. Writing ``(`File.CAS:N`)`` in the audit's own header or in `TESTS.md` is
itself a malformed citation to the audit — the first wording of both went red. And a `| tail` on the
review command masked the audit's exit code, so codex started against a red tree and the harness
timed the pipeline out; the orphaned session finished and wrote the file on its own.

Method A. Review MISS 1 (self-inflicted red) and MISS 2/4 (eight prose "line N" stragglers) accepted;
MISS 3 (convert the md5-pinned tables) rejected as above. Two gaps the audit cannot see — a locator
followed by `/N`, and a bare `:N` or prose "line N" under a `@span` line or bare mention — are the
one part of F227's body worth carrying forward as an item.


## 2026-09-02 — F227.5: `CreateUnit.CAS`'s citations take label anchors

69 line citations → 70 anchors from the map (one comma list emits two), 57 continuations
expanded, budget row lowered to 0. Audit: `CreateUnit.CAS` 0/0, 49 deprecated remain across the
seven small scripts, `--strict` red only on those. No `@span`, no re-delimiting; one statement
shortened to a `'`-free fragment because the Malnourished header's apostrophe broke a
single-quoted `desc:` in `presets_protections_and_weapons.js`.

**Unlike `UnitCalc.CAS`, no head was re-pinned at the landing.** `2c0fd48` touched only `@span` paths
for this script, so heads and continuations alike are 1.5.12.7 numbers. Alignment 1.5.12.7 →
1.5.12.9 is one hunk: 1–49 shift 0, old 50 became 50–52 (the Magic Perimeter gate gained an Evil
Presence term), 51 onward +2. 1.5.12.6.2 is identical to 1.5.12.7 here; the superseded 1.5.12.6 set
has no `CreateUnit.CAS`.

Retargets beyond the map, each hand-verified: `stats_identity.js`'s Sancta Basilica `:414-419`
covered one `STypeID` branch where the prose says two → `!NOFROSTCLUB!+5..+14` (shipped 417–426,
the +3 Resistance write through the second Sanctify write); `stats_sequence.js`'s `SRage` `:375` was
off by one (old 375 is `SMultiLabel`, `SRage` is 376) → `!NOALTAROFTHESUN!+6`. The Basilica block at
shipped lines, for Q30 and F204: 418 `STypeID=108` Monks (Sanctify, Exorcise −1), 424 `=231`
Inquisitors (Sanctify, Exorcise −3), 430 `=111` Crusaders (Lucky), 435 `=113` Paladins (Magic
Immunity), 440 fallthrough; Q30's `:412-441` is the old header-to-label span, shipped 414–443.

**The audit's continuation heuristic has a blind spot.** It sets an antecedent only on a
`File.CAS:N`, `!` or `~` locator, so a bare `:N` under a `@span` provenance line or after a bare
filename mention is attributed to nothing. 28 `CreateUnit.CAS` continuations were of that shape —
11 after mentions in `presets_buildings_and_machines.js`, 17 found only by the review in
`stats_sequence.js` and `stats.js`. A wider any-mention scan now finds no stragglers outside the
inventory's table columns. Left bare on purpose: three `OverlandEndTurn.CAS` lines in
`combat_abilities.js` (F227.6's), a `UNITS.INI` range, and the table columns.

Method A; codex emitted within the ceiling. Both MISS clusters accepted; nothing rejected.


## 2026-09-02 — F227.4: `UnitCalc.CAS`'s citations take label anchors

117 line citations → 119 anchors from the map (two comma lists emit two each), 42 continuations
expanded (40 from the map's rows plus the `:333`/`:498` pair handed off from F227.3), budget row
lowered to 0. Audit: `UnitCalc.CAS` 0/0, 118 deprecated remain across eight scripts, `--strict` red
only on those. No `PROVENANCE sources=` range needed `@span`; provenance and rebind unmoved. One
double-quoted `desc:` re-delimited (the Fortification fixture).

**The continuations were nearly all 1.5.12.7-numbered even beside a 1.5.12.9 head.** `git log -S`
shows the landing commit re-pinned the head citations and left the bare `:N`s. So the map's per-entry
attribution does not transfer to an entry's continuations; each was read against both sets.
Alignment 1.5.12.7 → 1.5.12.9 for this script: 49–334 shift +2, 335–344 gone, 345 onward shift −8.
One `stats.js` comment (Colossal Strength) still carried 1.5.12.6-superseded numbers — Rust 500–512,
Focus Magic 83/515, Weakness 317–323 — recoverable from `b5c97e5^`.

Retargets beyond the map, each hand-verified against the shipped script: the Night Goblin
comment's `:498` names Rust but shipped 498 is the Focus Magic header, so it anchors to Rust's gate
(`!NOTCITY!+11` → 485); Favored Terrain's "doubled branch" `:646-658` narrowed to the IF block
(`!TACTICIANEFFECT!+2..+11`); "Colossal `:1227`" read as the 1.5.12.7 block header (`!NOCOMBAT!+4`);
the mixed-release `550,569-571` anchored to 550 and 561–563 (`!NOAETHERSURGE!+3` and `+14..+16`).
Review added one: the Energy-Weaponry fixture's Outlander gate `1398-1400` was off by one from the
three lines it quotes (→ `!COMBATOVERRIDE!+5..+7`). Left bare on purpose: `stats.js`'s `:1730`,
`:1554`, `:651`, which are `Units.RecalculateUnits.pas` lines the audit's heuristic hangs on a CAS
antecedent, and the inventory's table columns.

Method A; codex emitted within the ceiling. Its one NIT — six blank-ending ranges (Night Goblin ×3,
Rust ×3) carry only a first-line assertion — was not applied: that is the form the map emits and
F227.3 kept, so changing it belongs to F227.6 uniformly or not at all.


## 2026-09-02 — F227.3: `UnitCalcPre.CAS`'s citations take label anchors

151 line citations → 158 anchors from the map (seven comma-list entries emit two each), 23
continuations expanded (22 bare `:N` plus one `/661` the map did not see), budget row lowered to 0.
Audit: `UnitCalcPre.CAS` 0/0, 235 deprecated remain across the nine other scripts, `--strict` red
only on those. No `PROVENANCE` `sources=` list carried a `UnitCalcPre.CAS` line range, so nothing
went to `@span` and no rebind was needed.

The map's `sourceLine`s had drifted in three files edited since F227.2 built it (+72, +24/+61, +40
lines); every entry was paired by citation **string and rank** within its file, none by line number,
and none was unlocatable.

Two retargets beyond the map in one comment. `stats.js`'s `UnitCalcPre.CAS:87` is blank in every
set; the `SETSTAT(U,SRanged,0,…)` it quotes is shipped `:97` → `!NOVAMPIRISM!+19`. Its companion
`:412` was a second bad number nobody had listed — a Righteous Ward line in every set — and the
strayed-branch Transmute Equipment ranged write it describes is shipped `:675` → `!NOSACRED!+18`.
Both confirmed by hand against the script.

The review added four more, each a case where the anchor's quoted statement made an imprecise
original visible: three `:834` citations whose prose names `IF (BASEFANTASTIC(U))` pointed at the
comment line above it (→ `!NOTHERO!+6`), a Breakthrough-grant citation spanning the whole block
(narrowed to the one write, `!NOTTACTICIANHERO!+10`), and a Guardian → Divine Barrier range that
included the Procurator `IF` (→ `+133..+135`). Kept pending the user's yes.

Two things for F227.4–.6. A citation inside a double-quoted JS `desc:` string cannot carry an
anchor's `"` in a form the audit reads, so two strings were re-delimited to single quotes with no
words changed. And 28 bare `:N` the audit's nearest-antecedent heuristic attributes to
`UnitCalcPre.CAS` are misattributions — inventory table columns, and two `UnitCalc.CAS` region-`d`
lines at `stats_sequence.js:1567-1568` (`:333`, `:498`) that F227.4's own map rows do not carry.
Handed off in F227's body.

Method A. First codex run hit the 600 s ceiling after analysis but before emitting; resumed with
`codex exec resume <id>` and it emitted in a minute. Review caught the `/661` dangling locator,
which neither the audit's `:N` heuristic nor its tail check sees — a candidate item.


## 2026-09-02 — F224.2c: Eternal Night's enemy-Resistance arm and Darkness's Death arm on the reader

`isDeathUnitAt` in `stats.js`: `unitInRealmAt(u, 'death')` for `com2_*`, the scalar compare for
DOS. Drives H3 (`$005A22D9`), H6 (`$005A45EF`) and the CoM2 Eternal Night doubling. Darkness's Life
arm, Warlord's Poor Vision (S9) and True Light (S8) are untouched — not in the diff — and F235 is
left open exactly as F224.2a left it.

The finding worth keeping: **the F224.1 reproduction card does not discriminate for these two
consumers.** `c:undead` has already written Death before both blocks fire, so the scalar already
says Death and before equals after on `ccDefense`+`undead`. The recovery arm differs from the
scalar only after ladder block 8's `RCNoHeal` overwrite (`$005A0472`), which `Q31.evidence.md`
predicts — so the discriminating card is `ccDefense`+`undead`+`raiseDead` (or `mysticSurge`). F224.2b
found the same thing independently for the Spell Ward Death arm. The same card *without* Chaos
Channels stays penalised, which is BUG-Q31 reproduced as written.

Measured headlessly on that card (`com2_1.05.11`, atk 5 / def 6 / res 9): with enemy Eternal
Night, res 8 → 10 and the doubled Darkness arm lands (atk 7, def 11); with Darkness alone, atk/def/res
each +1. `com_6.08` byte-identical before and after.

Five fixtures in `presets_ranged_and_haste.js`. Method A; GPT review at
`.reviews/F224.2c.review-of-Claude.md` approved with no findings, having reproduced all five values
headlessly and confirmed the binary's two independent `if`s versus the calculator's if/else-if is
harmless (no modern chain can be scalar-Life and helper-Death at that block). Interrupted by a rate
limit before the review; resumed and run foreground.


## 2026-09-02 — F224.2b: Spell Ward and Node Aura split per arm

The Death and Chaos wards and the Chaos node arm read `unitInRealmAt`; the Nature, Life and
Sorcery wards and the Nature and Sorcery node arms keep the scalar compare, byte-for-byte. The
split is per arm because the binary's is: Spell Ward's Death arm calls `IsDeathUnit` at
`$005A5E0F` and its Chaos arm `IsChaosUnit` at `$005A5E51`, while its other three arms are
`cmp race` (`$005A5D68`, `$005A5DCC`, `$005A5EB0`); Node Aura's `case 3` calls the helper at
`$005A272B` while `case 1`/`case 2` compare the scalar. Life stays scalar on the binary's say-so —
the Q31 loose end that the ladder overwrites Life yet the ward still compares `race` directly —
and the code carries no "overwritten realm ⇒ helper" path.

Two things worth keeping. The value-moving H7 case needs a **post-Undead overwrite** (`raiseDead`
or `mysticSurge`) to show: without a later conversion the scalar already says Death, so the
recovery arm changes nothing. And Chaos Channels ablation is inert in the two ward fixtures **by
coincidence** — its +3 armor cancels the ward's −3 — which the review caught as a false vacuity
claim; both fixtures now declare it inert-by-coincidence with the reasoning.

Measured on the F224.1 card (`com2_1.05.11`, `ccDefense`+`undead`): `spellWard:'chaos'` def 9 →
6, `nodeAura:'chaos'` atk 5 → 7 / def 9 → 11. All three DOS versions unchanged.

Node Aura fixtures are parked in `presets_curses_and_undead.js` this wave because
`presets_ranged_and_haste.js` was F224.2c's. TESTS.md's "154 of 1132" desc-citation recount is
stale by its own regex; re-measured in the authoritative pass after the wave rather than trusting
the agent's 144 of 1146.

Method A. GPT review at `.reviews/F224.2b.review-of-Claude.md` approved the predicate and caught
the vacuity claim; nothing rejected. Interrupted by a rate limit between review and revision;
resumed with the review already on disk.


## 2026-09-01 — F227.2: the CAS citation conversion map

`tools/build_cas_citation_map.js` -> `tools/cas_citation_map.json`, one entry per **occurrence**,
rebuilt in ~30s. 386 in-scope stale line citations: 382 clean, 1 ambiguous, 3 unconvertible. 394
anchors emitted (380 label, 14 text — `MASTER.CAS` and `SpellMysticSurge.CAS`, the two label-less
scripts), all 394 re-resolved through `cas_citation_audit.js`'s own resolver onto the exact lines
the map claims, all via diff alignment with no content-search fallback.

Attribution is by **introduction**: the oldest revision in the current contiguous run of the citing
file that already carries the exact citation string. Not blame — a reflow moves a line without
re-deriving its number — and not first-ever appearance, since one `stats.js` citation was removed
and re-added. 227 by introduction, 159 new in the working tree, 0 falling back to blame. Candidate
sets come from a git-derived timeline (`e17404e` 07-29 adds 1.5.12.6-superseded and 1.5.12.6.2;
`b5c97e5` 08-04 drops the superseded; `b844423` 08-09 adds 1.5.12.7; 1.5.12.9 lands on disk 08-30
20:26, untracked, twenty minutes after the last commit). Newest candidate wins, with one content
narrowing (a candidate reading blank on the first cited line is dropped — 3 occurrences, each
disclosed). Every entry also records what all four sets would give: **139 of 386 are set-independent,
so 247 rest on the attribution and say so.**

Three class-3 findings for F227.3–.6: `UnitCalcPre.CAS:87` is blank in every set, so the citation
never named the `SETSTAT(U,SRanged,0,…)` its own text quotes (the statement is at shipped `:97`);
`CreateUnit.CAS:414-419` starts on a blank line; and `UnitCalc.CAS:550,569-571` is **one comma list
carrying line numbers from two releases** — `550` is a 1.5.12.9 number while `569-571` are
1.5.12.7's, so someone re-pinned the first and not the rest. The single ambiguous case,
`DisAbil.CAS:840`, is decided by its own citing prose in favour of 1.5.12.7, which is what recency
picked anyway.

The map never writes `<script>.CAS` glued to a locator — `script` and `citedLines`/`anchor` are
separate fields — so it is out of the audit's scope **by content rather than by path**, enforced by a
fail-loud self-check that runs the audit's extractor over the serialised JSON before it lands. That
check has already fired, catching a stray locator in a code comment. Chosen over a path exclusion
deliberately: an exclusion would move ~400 strings into the out-of-scope census instead of
eliminating them, and would permit a future map to emit anchors nothing checks.

Operational lesson worth keeping: a build that timed out and was backgrounded completed twenty
minutes later and overwrote the map with pre-fix output, turning the audit red for defects already
fixed in source. Kill superseded background builds.

## 2026-09-01 — F225.2: the DOS gaze's stoning kill is routed to its own bucket

`buildGazeDist` no longer collapses the two kill loops into one joint per-figure probability. It
convolves them independently, and the DOS arms pass `stoningFail = 0` and hand the stoning kill to
`convolveTouchAttacks` as a `stoningGaze` rider with category `irrecoverableDamage`. Both
distributions are built from the same `tAlive`: the DOS loops share one unchanging `Cur_Figures`,
unlike the modern arm where `Dealdamage` runs between the two `ApplyAttack` calls.

The exhaustive sweep is the part worth keeping. 53 DOS gaze presets, 57 (preset, side) pairs, and
**exactly four can reach both kill loops** — the rest are single-loop gazes or type-104 pairs that
deliberately suppress the rolls to isolate the doom component. Three moved and are now pinned;
the fourth, `combinedStoningDeathGaze`, passes at 9.640 under **both** models because its 10 HP clip
absorbs the difference, which its `desc` now states. `combinedStoningDeathGazeUnclipped` (8 figures
x 10 HP, per-loop fail 0.1) publishes 17.000 against 16.20 for a one-charge model and is the fixture
that actually guards the change.

`predefChaosSpawnVsUnicorns` moved 0.929/20.805 -> 0.508/22.209 and was **derived, not observed**:
per-loop fail 0.5 against effective Resistance 9, `N = S + D ~ Binomial(8, 0.5)`, damage `4 + 6N`
clipped at the 24 pool giving `5676/256 = 22.171875`, plus a `0.1029 x 93/256` melee term; survivors
`140/256 = 0.546875` against the old model's exactly 1.0, and retaliation linear in survivors. The
parameters were confirmed independently against the F45 comment's own recorded 68.6% -> 31.6%, which
pins Resistance 9 without reference to any run. F45's defect arm moved with the model (0.260/23.129
-> 0.051/23.814) and the comment now carries the current pair, since the old one is no longer
reproducible by the procedure the note describes.

Two defects the review caught, both fixed in the same change: placement was gated on the gaze being
*active* rather than on the loop being *reached*, so a Stoning-Immune target drew a phantom all-zero
rider; and the kill roll's hover chain stayed on the base-roll slot, rendering a false "scored
against neither" message. `gazeKillProbs` now marks the DOS stoning record with its rider id and
`rowRiderChains` partitions on that mark, leaving modern routing untouched.

A new rider key also needs a `RIDER_LABELS` entry in `ui.js` — `riderDisplayName` throws on an
unlabelled key, so a rendered DOS gaze row would have taken the whole suite red. That file sits
outside the calculation layer and was in no agent's ownership list.


## 2026-09-01 — F227.1: the CAS citation grammar and audit

`Reference docs/CAS citation grammar.md` and `tools/cas_citation_audit.js` land; `TESTS.md` gains
`cas-citations` as scaffolding. Four locators after a `<file>.CAS` token: label anchor (preferred),
text anchor, line list (deprecated), and `@span` delegated to `provenance_audit.js`. An offset must
carry a statement assertion binding the first cited line — without that, an insertion between label
and target moves the citation silently, which is the failure F227 exists to end.

Exit contract is green-today: a line citation is *deprecated* under a **per-script** ceiling rather
than a failure, so deleting a citation from one script cannot pay for a new one in another, and each
of F227.3–.6 has an explicit exit (set its row to 0). `--strict` zeroes every ceiling and is F227.6's
clean-state proof. Chosen over red-by-design because a suite red for the whole of F227.2–.6 conflicts
with the project rule that a failing test is never dismissed.

Every count in the F227 body was confirmed by measurement: 433 line citations (159/126/76/72),
100/95/21 labels, 1915/1659 lines. Not in the body: 141 `@span` citations and 215 bare `:N`
continuations. Of the 433, 389 are in scope; the rest sit in `.reviews/`, `JOURNAL.md` and
`TASKS.md`, counted but not gated.

Two facts that cost time to find. `MASTER.CAS` and `SpellMysticSurge.CAS` define **zero labels**, so
the label anchor alone cannot cover the 16 citations into them — hence the text anchor. And
`UnitCalc.CAS:286-293`, the Mechanical Expert gate cited from `TESTS.md`, is off by two in 1.5.12.9:
the eight `STypeID` lines are 288-295.

The reviewer found that `OLSpell.CAS:587` names three different statements across 1.5.12.6.2,
1.5.12.7 and 1.5.12.9, with `combat_abilities.js:1352` intending the 1.5.12.9 one. F227.2's map
cannot be keyed on `(file, stale line)` alone; carried into F227.2's body as a scope note.

Method A. The GPT review returned "request changes" and found real defects, all adopted: malformed
locators were truncating into valid ones (so `--strict` could never have proved line locators gone),
`@span` delegation was looser than `provenance_audit.js:64` actually accepts, path prefixes silently
fell back to Warlord, and optional statement assertions defeated the point of the offset form. One
point rejected: a space before an offset reads as prose, not a typo, and flagging it would fail
ordinary sentences.

Separately: `npm run provenance` was red through this work from the uncommitted `unitcalc.c`
constant merge (Q18) invalidating the `heavenlyLight` span at `stats_sequence.js:965`. Resolved by
repointing the locator and running `tools/rebind_provenance_anchors.js --write` on the user's
explicit call — the tool's header restricts it to formula-identity moves, and this was a symbol
rename inside cited source, one step outside that scope. Single-key delta; audit back to 295
formulas, 0 UNVERIFIED.


## 2026-09-01 — F224.1: eight helper call sites, and the sweep turned up four more gaps

`Reference docs/Modern realm test inventory.md` is the ruling table. `IsChaosUnit`/`IsDeathUnit`
have exactly eight call sites (`Q31.evidence.md:142-153`), all in `RecalculateUnits`; every other
modern realm test, binary and `.CAS` alike, is a scalar race compare. Seven distinct calculator
consumers need the helper form, past F224's threshold of four, so F224.2 was gated for re-split
into three groups: the membership reader plus the three sites F224 names, then the two mixed-arm
blocks (Spell Ward, Node Aura) where one calculator predicate must split per arm, then the two
Death-side reads (Eternal Night, Darkness) which are `com2_*`-only.

Measured headlessly: `ccDefense`+`undead` in CoM2 makes `spellWard:'chaos'`, `nodeAura:'chaos'`
and `chaosSurge` all inert where the binary fires all three. F224's reproduction confirmed, and
wider than the item stated.

The instructive pair is S8/S9 — True Light and Eternal Night's Poor Vision in Warlord. Where the
script author wanted the flag as well as the realm he wrote both terms out, and the calculator
already carries both. That is what the binary's recovery clause does by hand, and why a
scalar-compare block must not silently acquire one.

Four things the sweep turned up that are not the collapse, each verified against its block:
Exorcise's created-undead penalty carries a `fantastic_death` term no version's block has
(`Combat.ApplyAttack.pas:482-484` is `EncUndead` alone; all three DOS builds are `mutations & 0x20`
alone); `supremeLightActiveForUnit` tests the compact token, so a Life-race hero fails a gate
`U.race = RCLife` passes; `unit.raceNoHeal` has no producer anywhere, and the case it loses is Raise
Dead, not Mystic Surge; and `UnitCalc.CAS:93-98` is an unmodelled region-`d` Sanctify race re-write
that in Warlord would undo a region-`c` conversion.

Loose end that bears on F224.2b: `Q31.evidence.md:171-172`'s own open point. Life *is* overwritten
by ladder block 5 yet Spell Ward still gives it a direct `race` compare, so the recovery reading
explains four of Spell Ward's five arms and not that one. F224.2 therefore cannot generalise
"realm the ladder overwrites ⇒ helper form".

Method A. GPT review at `.reviews/F224.1.review-of-Claude.md` caught the Exorcise omission, a
Mystic-Surge-for-Raise-Dead error, and stale line numbers the agent's own comment edits had
created. All accepted, none rejected.

## 2026-09-01 — F225.1: the DOS gaze kill loops charge twice

Settled by reading WIZARDS.EXE directly. The stoning loop (`0x99D73`-`0x99E0F`) writes
`local_damage[2]` (irreversible) and the death loop (`0x99E11`-`0x99EAE`) writes `local_damage[0]`
(regular). Both are bounded by the defender's `Cur_Figures`, re-read at `0x99E07` and `0x99EA6` and
unmodified between them, and neither loop identifies a figure. A Multiple Gaze (type 104) therefore
charges a defender twice for a figure that fails both rolls. `BU_ApplyDamage` derives kills from the
*sum* of the buckets (`figures_lost = total / hits`, `0x8747E`), so the second charge raises expected
figures killed across the normal range; the clamp at `0x874D3` bites only in overkill. On
`doomGazeChaosSpawn` that is 1.588 expected kills against 1.440 for a one-charge-per-figure model.
The per-bucket split in `bu->damage[]` (capped at 200 each) survives independently and is what
reaches the disposition ladder and healing.

`0x99D73`-`0x99EB0` is byte-identical in all three DOS builds (slice SHA-256 `03B71480...`). The one
neighbouring build difference: MoM 1.31's `jg 0x99ED7` at `0x99ED2` falls through to the epilogue, so
1.31 discards the whole `local_damage` record when `attack_strength <= 0`; CP 1.60 and CoM 1 patched
it to an unconditional jump. Already modelled by `hiddenGazeLevelLadderNeedsStrength`.

Bucket 2 = irreversible confirmed twice downstream: `Battle_Unit_Heal`'s
`healable = UNDEATH + REGULAR` (`0x7FCC5..0x7FCF2` — exclusion by omission, not the subtraction
form, which is Caster's), and `BU_ApplyDamage`'s disposition ladder where irreversible-largest gives
`BUS_GONE` (`0x875B9`). Both `BUS_GONE` comparisons are `>=`, so an equal-charge Multiple-Gaze kill
leaves the unit GONE rather than DEAD. Not modelled; post-combat disposition is out of scope.

Both loops read the same attacker byte `Spec_Att_Attrib` and differ only in the realm argument
(0 = Nature, 4 = Death), so the modifier is shared but the two fail probabilities still differ via
realm-specific defender resistance. Do not collapse them.

`buildGazeDist`'s `jointFail` is a plain faithfulness defect, not a recorded deviation: its stated
reason is true of the figure count and false of the damage record, which is what the calculator
publishes. Ruling and evidence:
`Reference docs/DOS reconstructed/F225.1 gaze kill adjudication.md`.

Fixture consequence: `combinedStoningDeathGaze` stays at 9.640 because the 10 HP clip absorbs the
difference, so it is *not* a guard on F225.2; `doomGazeChaosSpawn` moves 11.133 -> 11.716.

Method A. GPT review at `.reviews/F225.1.review-of-Claude.md` caught the 1.31 `attack_strength`
qualification and a PRNG-independence overclaim; both folded in.


## 2026-09-01 — Q18: the CoM 1 `0x97` unit-type ceiling is the normal/fantastic cut

Settled by decoding the CoM 1 unit-type table rather than by reading more code. The compared value
is a base unit type — a raw index into the `0x24`-stride table at `DS:0x019C`, not a roster id — so
the `units_mom.js` `id = index + 1` convention that generated the doubt never applied. Row `0x98`
is `Boars` (race byte `0x10`, Nature) and every row from there
to the table's last, `0xC5` `Nagas`, carries a realm, so `type < 0x97` is "normal unit" with the
cut one row low: it also drops `0x97`, the last of six `Settlers` rows.

Two rounds of undercounting before this landed. First pass I reported five consumer sites when my
own byte scan had returned fifteen and I only wrote up the ones I recognised; second pass I found
23 by sweeping more encodings; the review found the 24th, `0x5C269`, which compares a word stack
local and so is invisible to any `es:[bx+5]` pattern. Lesson worth keeping: when a scan returns N
hits, write up N or say why not — recognising a subset is not a census, and "I scanned every
encoding" is a claim that needs the sweep to be built from the decoder, not from patterns I
thought of.

`0x5C269` turned out to be the best evidence in the item and it inverted a claim I had made twice.
The bytes `[0x5C240,0x5C274)` are identical across all three builds except one immediate: `0x9A` in
1.31/CP, `0x97` in CoM 1. So the ceiling is **not** a CoM 1 addition — it is a MoM constant that
CoM retargeted. 1.31 has 11 sites at `0x9A` and CP has 11; CoM 1 has none, and 24 at `0x97`. Since
`0x9A` is exactly 1.31's first fantastic row, the gate was *correct* in 1.31, and CoM's retarget to
`0x97` undershot its own new boundary (`0x98`) by one. That converts "one row low" from an
observation into a demonstrated regression, and it explains where D37's wrong name came from:
`UNITTYPE_MAGIC_SPIRIT_BOUND` is right for 1.31's `0x9A` and wrong for CoM 1's `0x97`.

The reviewer's finding 9 ("this ceiling is CoM 1-only") is wrong in the same way mine was — they
swept the earlier builds for `0x97` and concluded the concept was absent, when it is the value that
is CoM-only. Worth remembering that a cross-build absence check has to sweep for the *homolog*,
not the constant.

Other real corrections from the review, all accepted: "admits `type < 0x97`" was too strong as a
universal (13 `jae`, 9 `jb`, 2 `jl`, no `jbe`/`jle` — the durable claim is that every site
partitions strictly at `0x97`, while which arm matters is local); `0x5C269` is a second signed word
compare, so "only `0x97656`" was false; and four sites (`0x7358E`, `0x7365A`, `0x9D27B`,
`0x9D290`) take the type from a **lair record** guard slot (`DS:[0x9CC0]`, stride `0x18`,
`+0x05`/`+0x07`) rather than `_UNITS`.

The alignment came from the Tweaker export's `Nr` column, which is the binary index outright —
its six `Settlers` rows sit on the six binary `Settlers` indices. That is a cheaper alignment
method than name-matching stat columns and is worth reaching for first next time.

Two loose ends I did not chase, neither of which moves the answer. Whether type `0x97` is
reachable at all in CoM 1 is open: CoM 1 rewrote its race byte from `0x0D` to `0x00` and five of
the six `Settlers` rows now read `0x00`, so race is no longer the settler selector. And the
engine has a *different*, exact normal-unit predicate — `unit_types[type].race < 0x0F`, used at
`0x5FD12` and `0x60900` — which the four ceiling sites do not use.

Written to `R6.1a.evidence.md` (semantics) and `MoM binary analysis.md` (table extent and
alignment). `UNITTYPE_MAGIC_SPIRIT_BOUND` in `combat.c`/D37 was simply wrong — `0x9A` is Magic
Spirit — and `unitcalc.c` carried two names for the same byte; all four are now
`COM1_UNITTYPE_NORMAL_CEILING`. Both `.c` renames were kept line-count-neutral because
`Calculator/combat.js` cites `combat.c:<line>`.

## 2026-09-01 — The post-combat block states a composition, and doing so exposed three gaps

User's decision, replacing the three magnitudes the block used to show. The magnitudes were
misleading because the accumulators are uncapped by design: a Destruction success books a flat 150
against a unit whose whole pool is 40, so the block read "75.000" beside a damage figure of 20.

**Why a composition is the right thing to show.** `Combatheal` defines healable damage as
`Totaldamage - Irrecoverabledamage` and never decrements the irrecoverable figure, and it removes
plain normal damage before undead damage
([Combat.DamageHandling.pas:80-95](Reference%20docs/Caster%20binary/Combat.DamageHandling.pas:80)).
So the split says how much of a wound is permanent, how much is healed last, and how much is
ordinary — which is a live question for the wounded survivor that most combats produce, where the
magnitudes said nothing useful.

User ruled two choices explicitly: the denominator is the **accumulated** categories, not the
capped damage figure above the block (they coincide for a survivor and diverge only on overkill);
and the percentages are a **ratio of means**, not the mean of per-path ratios.

### What the display now rests on, and where that is thin

The three categories partition the record's total in both families — modern derives regular as
`total - irrecoverable - undead` and `normalizeCombatHealState` clamps the other two so it cannot
go negative; the DOS record stores its own regular byte and derives the total by summing them.
Probed both.

The weak point is not the arithmetic, it is the **coverage of the category routing**. Where the
calculator does not route a category, the block does not report an absence — it reports the wound
as wholly regular, which reads as a measurement. So the display promoted three previously harmless
gaps into wrong answers. `runRiderHistogramChecks` now places every rider that writes a non-normal
bucket and asserts its category arrives.

| Gap | Status |
|---|---|
| A DOS gaze carries the touch group, so a Stoning Touch on the ranged record reached the irrecoverable bucket while `trackModernHealing` was false | **Fixed** — the gate gained `aStoningWithGaze \|\| bStoningWithGaze`, and a fixture pins it; removing the term makes that check fail |
| The DOS stoning gaze's own kill books regular damage; `combat.c:4419` writes `local_damage[2]`, the irreversible bucket | **Open, not fixed** — number-moving through DOS combat healing |
| Create Undead routes the whole ordinary roll into the undead bucket (`Combat.ApplyAttack.pas:624`); the calculator omits the flag | **Open, not fixed** — the omission was justified by it moving no displayed number, and this readout is that number |

The DOS bucket indices were read off the source rather than inferred: index 1 is the Create Undead
branch and index 0 its else arm ([combat.c:4934](Reference%20docs/DOS%20reconstructed/combat.c:4934)),
which fixes 0 = regular, 1 = undead, 2 = irreversible.

### Review round (Method A, `codex exec` GPT 5.6 Sol)

Six findings. Two were the gaps above — it disproved the "no non-normal category can be written on
a numeric joint" claim my code carried as a comment, with a concrete input for each, and that
comment is now rewritten to say what is actually checked and what is not. Two presentation defects
were real and fixed: three equal shares printed 33.3 each for 99.9%, so the largest share now
absorbs the rounding residue; and "Damage taken: none" could sit beside a positive damage figure
when Life Steal healed the wound away, so it reads "Damage remaining: none".

Its DOS-saturation finding is **not** a defect: `BU_ApplyDamage` saturates each stored byte at 200,
so a saturated record is what the engine holds, and the user's denominator is what the record
holds. Its capped-versus-uncapped weighting finding is real but unreachable — it needs a target
that starts with non-regular damage, which no control exposes.

## 2026-09-01 — F222 correction: the cap belongs at the phase boundary, not inside it

The user's correction of the F222 run. The ruling F222.1 wrote said damage is not truncated
**inside** a combat phase; F222.2 read that as no truncation at all and removed the cap on what a
phase *publishes* too. The result was phase-total and combat-total histograms running past the
target's remaining HP — a Destruction row reading 150 against a 12-HP unit, "% HP" readouts over
100%. Two things came out of one instruction.

### Where the cap went back, and where it stayed out

| Quantity | Capped? |
|---|---|
| Rider accumulators on the outcome (`outcome.riders`) | **No** — user's explicit ruling |
| The three category accumulators, and the combat-healing state | **No** |
| `convolveTouchAttacks` and everything under it in `engine.js` | **No** |
| A phase's published marginal (`marginal`, `marginalA/B`, `fsMarginal`, `counterMarginal`, `secondMarginal`) | **Yes** |
| `aDamageTaken` / `bDamageTaken`, which is all `totalDmgToA/B` is | **Yes** |
| The joint cumulative-damage coordinate | Yes, as before |

`shownDamage(damage, cap)` in `combat_state.js` is the single clip, applied on the way out of a
phase and nowhere earlier. The cap is the HP the target had *entering* that phase —
`healingStateRemainingHp(targetState)` on the healing paths, so an intervening Life Steal that
restored capacity is respected — and the two Haste second-strike arms take the post-first-strike
capacity rather than the capacity entering the block. The ranged volley has no joint traversal to
clip it, so it clips its own published total through `clipDistAtRemainingHp`.

Keeping the internal accumulators uncapped is not a compromise: it is what makes category
attribution order-independent, which is the one real correctness gain F222.2 had. `Dealdamage`
(`Combat.DamageHandling.pas:134`) does `Inc(Totaldamage, irrec + undead + normal)` with no clamp
anywhere, so uncapped state is also the engine-faithful half. The clip is presentation.

**The consequence to know:** riders no longer sum to their phase total. They *bound* it. In an
overkill cell the rider values sum past the published figure, and that is what overkill now means
in this build. `tools/unit_checks/phases.js` had asserted the equality; it now asserts the bound
plus "the published total stops at the target's remaining HP", which is the half that would have
caught this in the first place.

### Every number F222.2 moved came back on its own

All 21 preset expectations recomputed to their pre-F222 values exactly, without touching a
formula — which is the measurement that says the cap is back in the right place and nothing else
moved with it. `bloodsuckerCapAtRemHPWarlord` got its name back for the same reason: the clamp it
names exists again, at the phase boundary.

Two spec fixtures went back too. `life-steal-healing.spec.js`'s F57 regains its 100-HP defender
and its clipped-maximum discriminator, so the fixture-input change that run made to a
**regression** suite is undone. `modern-riders.spec.js`'s F26 keeps its flat-150 assertions
against `convolveTouchAttacks` — correct, that is inside the phase — and re-aims the two that
read `totalDmgToB` at the clipped bin.

### The review round found two more, one of them pre-existing

Method A, `codex exec` GPT 5.6 Sol, one round. It confirmed the clip's placement everywhere else
— no leak into the rider tallies, the category accumulators or `applyOutcomeDamageToState`, and
both second-strike arms already on the post-first-strike capacity.

1. **The counter read A's capacity from before the strike that healed it.** `capA` is taken from
   `path.aState` at the top of the cell, but A's own First Strike can heal it (Life Steal,
   Bloodsucker) and the counter lands after that heal — `Combatheal` runs inside the strike's own
   `ApplyAttack` (`Combat.ApplyAttack.pas:511`; DOS `combat.c:4672`, before the counter call at
   `:3992`). With the clip in place that under-reported the counter. Both FS blocks now derive
   `capAAfterFs` / `aAliveAfterFs` from `postFsPath.aState`, which is what
   `applySimultaneousPairWithHealing` already did for its own counter target and what the same
   blocks already did for `capBAfterFs`. The two fall-through arms keep `capA`: no strike precedes
   their counter.
2. **A published distribution summing to zero, and it predates all of this.** CoM 1 omits the
   Haste repeat against a top figure above 24 HP; the plain (non-healing) arm of
   `applyFsBlockHaste` dropped that mass instead of folding it in, so the row's `secondMarginal`
   stayed `[0]` — an INV-1 violation on a distribution the breakdown draws. `git show HEAD` has
   the same gap, so it is not this run's, but it is a spec invariant and the healing arm two
   hundred lines up already folds at damage 0, so it is fixed here rather than filed.
   `phaseDistSums` in `tools/unit_checks/phases.js` now asserts every published phase
   distribution is a PMF; removing the one-line fold makes it fail with "expected 1, got 0",
   which is the check this needed all along.

Its third finding was fair and is why the partition assertion exists: the bound alone survives a
rider marginal read at the wrong probability weight, because the other riders still clear the
published total. `assertRidersPartitionTotal` asserts the equality on a rider set that cannot
overkill, in both engine families, which is the case where the clip is the identity and the
equality still holds.

### The rider panels were in the wrong column

Second half of the correction, and an independent defect. `phaseRiderRows` tagged every rider
with the right `side` and the panel title read "Poison Touch → defender", but `renderRiderPanels`
laid the band out as one wrapping grid under both phase panels, so the first rider took the left
slot whoever it damaged. A defender's Poison Touch was drawn under "Mean damage to attacker". The
band is now two columns on the same tracks and gap as `.breakdown-phase-panels`, each rider in the
column of the unit whose HP it is, both columns always emitted so a one-sided phase still leaves
the other column under its own unit. `tests/rider-histograms-f222.spec.js` pins it by geometry —
each rider panel's horizontal centre must fall inside its own side's phase panel — rather than by
class name, so a later layout change cannot pass it by accident.

## 2026-09-01 — F222.5: the chain rides out of the query, and three slots were scored against nothing

### The shape

A rider histogram's hover chain is a record the query that produced its number built:
`{ quantity: 'resistance' | 'defense', realm, trace }`, where `trace` is `projectStatTrace`'s
ordinary projection. `riderResistanceQuery` (`combat_effects.js`) makes one call and hands back
both the figure and the projection of the trace that call recorded — there is no second reading
of the sequence anywhere, which is the whole reason F222.5 sits after F223. `fillDefenseChain`
does the same for the two EffectiveDefense routines.

`projectStatTrace` gained `options.baseId` because these two sequences seed from the record's own
Resistance or Defense rather than from zero. A seed that writes nothing but the base drops out; a
seed that writes more than it — City Walls into the modern EffectiveDefense, the DOS Vertigo
subtraction — stays as the transform it is, which is why those two steps carry explicit
`sourceLabel`s.

Chains are opt-in (`opts.riderChains`, set only by `recalculate()`). The matrix draws no
histogram and allocates no trace array; the coverage asserts that rather than assuming it.

### The realm is in the header, and so is the subject

`Effective Resistance (defender) vs Nature`. Both halves are load-bearing, and the second was not
in the plan. Driving the page found `Life Steal healing → attacker` showing a chain built from the
*defender's* Resistance, which read as a chain about the attacker. Every chain on a row is about
that direction's target, so `phaseRiderRows` states `chainSubject` and the heading names it.

Measured on one CoM2 defender in one attack: Nature 17, Death 18, Chaos 18, realm-less 8. Two of
the four are the same number under different questions and one is the record's own untouched
Resistance — a chain without its realm cannot be read.

### Three riders were being shown a Defense that produced nothing

The review round found these; all three are fixed, and each fix names the rule once.

- **A gaze row.** Only a gaze's conventional component is scored against Defense, and Black Sleep
  turns even that into Doom damage. A pure kill or Doom gaze consults none.
  `gazeConsultsDefense` (`combat_special_attacks.js`) is now the rule, read by `buildGazeDist`
  itself and by the row's chain gate.
- **Immolation.** The modern spell path returns before reading Defense on Magic Immunity and
  turns into Doom damage under Black Sleep. `damageSpellArm` classifies the cast, is dispatched
  on by `calcDamageSpellDist`, and `damageSpellConsultsDefense` is what the chain gate asks.
- **A Doom melee/thrown/ranged slot**, which was already suppressed before the review.

Nothing here moves a number: all four predicates are read by the computation and by the chain.

### An immunity-skipped gaze kill roll no longer shows a chain

F223 left open that a rider's resistance step is gated on the rider being *present*, not on the
engine *reaching* the roll, and named F222.5 as where that would surface. For the touch group it
does not: `touchParams.placed` applies the seven `*ReachesRoll` predicates and a panel exists
only for a placed rider, so `placed` is a subset of the step's `when` and no unreached roll has a
histogram to hang a chain on. The **gaze** group was the exception — the base-roll slot always
draws — and against Stoning Immunity it showed a Nature chain for a roll `ApplyAttack` skips.
`gazeKillProbs` now withholds those two chains behind the same predicates the fail probabilities
read; `deathGazeFailProb` was routed through `deathTouchReachesRoll` so the immunity pair has one
home rather than two copies.

**F222.2's journal entry overstates the fix it recorded.** It says the seven predicates are read
"by both the step's gate and the fail function". They are read by the *placement map* and the
fail function; the resistance steps' `when` still asks only presence. The query is still made for
a roll the engine never attempts — F223's open item stands as written — but nothing renders it.

### What a zero-probability rider shows

The same chain, unchanged. R5 draws it with all its mass at 0, and the chain is what makes the
zero readable: `stoningHighRes` shows Resistance 13 against a −3 save, i.e. the figure the roll
had to beat. That is different from an immunity-skipped roll, which shows no chain at all,
because there was no call.

### Known gap, not fixed: the DOS marker steps are invisible in their own chain

`Battle_Unit_Defense_Special` carries two values — a running defense and a `defenseSpecial`
marker — and the immunity steps write the marker, not the defense. Projected onto
`effectiveDefense`, a Magic-Immune DOS defender's chain reads
`Defense Special (phase attackSpecific): 4 → 50` with no line naming Magic Immunity. Modern has a
milder version: the six immunity assignments are one step, labelled `Immunities`. Both are the
step granularity the sequences were transcribed at, so closing either means splitting steps and
moving `STEP_VERSION_SCOPES` rows — number-neutral but wide. Presented rather than done.

### Cause Fear is out of scope and stays out

The five realms the item names are covered (Death appears twice), but Cause Fear's own Death
query is not rendered: a `mode: 'feared'` row carries no `riders` key and therefore no rider
panel, by F222.4's design. Hanging a chain there means attaching to the row's two ordinary phase
panels, which is a different attachment path.

### Verified by driving the page, not only by tests

Modern CoM2 with four rider realms at once (Nature/Death/Chaos/realm-less), plus Life Steal's
two histograms; MoM 1.31 and CP 1.60 with Dispel Evil / Stoning / Death / Poison and a City-Walls
melee chain reading `Editable base: 5 | Vertigo: 5 → 4 | City Walls: 4 → 7`; a modern gaze pair
showing one kill roll each and no Defense; Immolation rolled (Bless +5 on the Chaos-realm spell)
and Immolation under Magic Immunity showing the stated no-roll line; `stoningHighRes` drawing all
its mass at 0 with its chain intact; and long-press at 375px on a rider name inside a scrolling
histogram, which shows the overlay inside the viewport and dismisses on the next tap. No console
errors in any case.

### Review round (Method A, `codex exec` GPT 5.6 Sol, one round)

Five findings. Four acted on: the gaze immunity skip, the gaze Defense chain, the Immolation
Defense chain, and the DOS City-Walls append (one expression now produces both the returned
figure and the chain's last line, so they cannot diverge). The fifth, that the coverage cannot
*establish* the same-path property, is true and unfixable by assertion — the same shape F222.3
recorded for R4. The check was strengthened to the strongest available necessary condition: the
chain's entry ids, their order and their running values must equal an independently traced run of
the same query, so a reconstruction would have to reproduce this version's step list exactly.

Its Cause Fear finding is the scope decision above, declined with the reason.

### Coverage

`runRiderChainChecks` (`tools/unit_checks/phases.js`), 15,938 assertions total (was 15,555): the
five realms in one modern attack and their distinctness, the realm table against both engine
families, chain continuity and endpoint on both, no cross-family step in either, no chain without
a request, the gaze row's single kill roll, the immunity-skipped gaze, the kill/Doom gaze
carrying no Defense against a DOS conventional gaze that does, Immolation's three arms, and the
DOS City-Walls entry appearing exactly once. Page-side, `modifier-trace-tooltips.spec.js` pins the
heading vocabulary and the bookends and `touch-tooltips.spec.js` the long-press path.

## 2026-09-01 — F222.4: the rider band wraps, never collapses, and two rows had to start existing

### The layout decision

Rider panels flow in a wrapping grid beneath the row's two existing panels:
`repeat(auto-fill, minmax(min(220px, 100%), 1fr))`. 220px is the width of one of the phase row's
own panels inside the fixed results column (`--two-panel-width` = 250px×2 + 1.5rem), so the band
is 2-up at desktop and 1-up on a phone, matching the phase panels' column count at every width
with no breakpoint of its own. `min(220px, 100%)` is load-bearing: a bare `minmax(220px, 1fr)`
auto-fill track overflows a container narrower than 220px and would scroll the page sideways,
which `mobile-layout` forbids.

**Collapse was rejected, and the reason is R5.** The omission-versus-all-zero distinction is only
readable when the panels are on screen; behind a disclosure it reintroduces exactly the ambiguity
the rule exists to prevent. Riders are made subordinate by rank instead — smaller type, denser
padding, a 170px scroll cap against the phase panels' 300px, a left rule and a `Riders (n)`
caption. Measured worst case: 13 synthetic panels render as a 1659px band at any desktop width;
the realistic maximum is 12 (all nine damage riders plus a counter slot and the two heals).

### Two rows that had to start existing, or the feature is invisible where it matters most

- **A plain unhasted melee emitted no phase row at all.** `breakdown.length > 0 || aHaste ||
  bCounterHaste` was the whole gate, so `phases` came back `null` and a Stoning-Touch attacker in
  the commonest matchup in the tool showed no rider histogram anywhere. The gate now also fires on
  `meleeCarriesRider` — a rider other than the two base `melee` slots. A row carrying only the
  base slots is still suppressed, deliberately: its two histograms are the two top-level panels
  restated. `renderBreakdownGrid`'s matching `phases.length <= 1` early return got the same
  exception.
- **The ranged volley has no rows to hang anything on** (`phases: null`, riders at the top level).
  `renderRangedRiderGrid` gives it the grid to itself under a `Rider breakdown` heading.

### `melee` is one key and needs five names, so the resolver states them

`melee` is the base-roll slot in every phase, and a simultaneous row carries **two** of them —
`riders=[stoningTouch:def, poison:def, melee:def, melee:atk]` on a melee+counter row. Parsing the
row's `label` for the name is not viable: `appendBreakdownTouchLabels` joins rider names with the
same `' + '` separator. So each breakdown row now carries `attackLabels: { def?, atk? }`, and the
five `*BreakdownLabel` builders compose their heading out of the same
`thrownAttackName` / `gazeLabel` / `meleeAttackName` / `secondStrikeAttackName` /
`counterAttackName` helpers, so heading and panel cannot drift. A `melee` slot on a side with no
name halts (`riderDisplayName`), which is why the coverage below asserts the field across every
phase shape in every version rather than sampling.

### Verified by driving the page, not only by tests

Nine matchups through the real controls at 1500px, 1000px and 375px, plus a synthetic 13-rider
row. No horizontal page scroll at any width; no console errors. What the cases showed: a CoM2
Destruction rider drawing 250% of the target's HP (overkill displayed, not clipped); MoM 1.31
Thrown and melee rows each naming their own base roll; a Warlord multi-channel row naming
"Lightning Breath" and "Fire Breath" in their own rows; `stoningHighRes` drawing an all-zero
Stoning Touch panel; `magicImmunityPoisonTouch` + the DOS Stoning flag drawing Poison and
omitting Stoning from the same grid; Wall of Fire drawing no band at all; and the ranged volley's
band naming its slot "Ranged".

Two rendering defects only the page showed: the 170px window opens scrolled to the mean, so the
column headings scrolled away (now `position: sticky`, `z-index: 2` — `.chance-text` lifts itself
to 1 to clear its own bar), and `colHeader: 'HP healed'` wrapped to two lines in the 50px value
column (now `Healed`).

### Review round (Method A, `codex exec` GPT 5.6 Sol, one round)

Eight findings; five acted on, three rejected with reasons.

Acted on: the scroll container was keyboard-inaccessible (only a container that actually overflows
now becomes a tab stop, labelled from its own header, with a `:focus-visible` outline — WCAG
2.1.1); `--muted` (#999) on `--panel` (#2d3561) is ~4.0:1 and both new labels used it (they take
`--text`; the pre-existing uses elsewhere are untouched); the new spec covered no ranged mode, a
weak off-axis assertion that only read the column heading, and no attack-label coverage beyond
Thrown/Melee/Counter — the last is now a resolver-side battery in `runRiderHistogramChecks`
across eight phase shapes × five versions plus the volley (15,365 → 15,555 assertions), which is
where the gap actually lived.

Rejected:

- *"Base-only melee riders are still omitted."* Deliberate, as above: that row's two panels are
  the two top-level panels restated.
- *`renderDistPanel`'s `dist[maxD] < 1e-10` tail trim breaks the no-truncation rule.* It trims a
  trailing run of bins below 1e-10 from the **display** only; `expected` sums the whole array and
  the resolver's distribution is untouched. Pre-existing and shared with every other panel.
- *No heading semantics / table captions.* The substantive half (an accessible name on each
  scrollable histogram) is fixed above. Making only the rider caption a heading would be
  inconsistent with `.breakdown-heading` and `.breakdown-phase-label`, which are plain divs; that
  is a page-wide question, not a rider one.

### Knock-on correction, worth knowing

The phase panels' "% HP" denominator was `figs × hpPerFigure`, not the target's remaining HP. Both
they and the rider panels now pass `leadFigureRemainingHp(remHP, perFig, figs)`, derived from the
row's own numbers, so the denominator and the figure-kill ticks are right for a pre-damaged
target. Visible only when a unit starts with damage; no preset moved.

### What F222.5 gets

Each rider histogram is a `.dist-panel.rider-panel` inside `.breakdown-rider-panels`, carrying
`data-rider-key`, `data-rider-side` and `data-rider-quantity`, with the rider's name in a
`.rider-name` span inside `.dist-header`. That span is the hook for the effective-resistance and
effective-defense chain; the dataset gives the realm query its subject without re-deriving it.
The row's own `attackLabels[side]` names the base-roll slot.

## 2026-09-01 — F222.3: the DOS side already emitted; what it needed was proof and one closed question

### The finding that made this a short subtask

F222.2's machinery is engine-family agnostic in fact, not just in intent. Probed across all three
DOS builds and every DOS-reachable phase — melee, counter, Thrown, both Breaths through the
shared slot, attacker and defender gaze, First Strike and its CoM 1 fall-through, the ranged
volley — the ruled shape was already coming out: correct keys, correct sides, `dispelEvil` in the
two MoM builds and `exorcise` in CoM 1, no `destruction` anywhere, every histogram a valid PMF,
and the riders summing exactly to their phase total on both sides. **No calculation code
changed.** What F222.3 adds is the coverage that pins it, one closed evidence question, and three
corrected comments.

### The question F223 left open is answered, and the answer is "the DOS gate is hoisted"

F223 recorded that the DOS blocks at `combat.c:4603` and `:4628` test only Stoning/Death Immunity
while `stoningFailProb` / `deathTouchFailProb` apply a Magic-Immunity gate in every version, and
asked whether the calculator over-tests. It does not. The DOS rider group **opens** with
`!(_battle_units[du].Attribs_1 & USA_IMMUNITY_MAGIC)` at `131:0x99F67`, and its false arm jumps to
`0x9A1E6` — past Dispel Evil, Stoning Touch, Death Touch, Life Steal *and* Destruction together.
Caster.exe spells the same test five times inside the individual rider conditions
(`Combat.ApplyAttack.pas:477`, `:491`, `:499`, `:507`, `:519`); the DOS builds hoist it once. Both
families therefore skip the same five blocks, which is why one set of `*ReachesRoll` predicates
serves both. Poison is outside the gate in both — DOS at `0x9A2D8` behind `USA_IMMUNITY_POISON`
alone, Caster at `:526` with no `magicimmunity` term — and `poisonReachesRoll` matches. The
reachability header in `combat_special_attacks.js` now carries this; it is the single home.

Under R5 this is load-bearing rather than cosmetic: a Magic-Immune DOS defender must draw *no*
panel for those five, not five all-zero ones, and the check now asserts exactly that alongside
Poison still drawing.

### DOS Destruction is compiled, not modelled

All three DOS builds compile an `ATT_DESTRUCTION` block (`combat.c:4684`: `local_damage[2] += hits`
in MoM/CP, a flat 100 in CoM 1). The sole writer of the flag is `BU_Apply_Item_Attack_Specials`
(`unitcalc.c:1488`, `IP_DESTRUCTION` at `131:0x8E550`) — an item power, and hero equipment is
deferred by SPEC. So no DOS unit the calculator can build carries it, which is what TASKS `M3`
records and what makes `destructionInVersion` a **modelling** scope. F222.2's comment there said
Destruction "is only ever rolled by Caster.exe", which the reconstruction contradicts; corrected,
with the warning that widening the predicate before F41 lands would draw a panel no DOS matchup
can reach.

### `TOUCH_RIDER_KEYS` is a display order, and said it was an execution order

Immolation is dealt before the per-figure loop (`Combat.ApplyAttack.pas:378`, `combat.c:4353`) and
Bloodsucker once after it closes (`:631`), so neither is "in the order the per-figure loop runs
them". Nor is the list universal: the DOS builds generate conventional damage before entering
Poison (`combat.c:4733`, `:4892`) where Caster runs Poison before its own roll. Only the six
middle entries are an engine order, and `convolveTouchAttacks` does not compute in list order
either. Comment corrected; nothing reads the order as a computation order, because the buckets
are additive and Destruction's assignment is resolved as a joint rather than by list position.

### Coverage added (`tools/unit_checks/phases.js`)

`runRiderHistogramChecks` gained a DOS block per version: Thrown + melee rows, the DOS gaze row
(which exercises `gazeTouchParams`' narrowed placement map — the thing F222.2 handed over as
believed-right-but-untested), the ranged volley's top-level array against `totalDmgToB`, a
single-figure Life Steal fixture for the source-side `lifeStealHeal` histogram and the DOS healing
record, a 30-HP-figure First Strike fixture for the `isCoM1Only` fall-through arm, and both halves
of R5. INV-1 is asserted as a real PMF test — every bin finite and in [0,1], then the sum —
because a sum-only test admits a negative bin against an oversized one and `NaN` slips through any
`Math.abs(x − y) > eps` comparison. R1 is asserted twice per side: the means agree *and* the phase
total's maximum equals the sum of its riders' maxima, which a rider read at the wrong probability
weight and a rider dealt against the wrong HP scale fail separately.

### The review round (Method A, `codex exec` GPT 5.6 Sol, one round)

It confirmed the two evidence findings above independently, found no tally-weight defect across
every DOS-reachable applicator arm, no double-tallied rider, and no surviving within-phase
truncation. Six of its eight findings were about the new checks being weak rather than wrong —
sum-only INV-1, no volley PMF/sum check, an inert-rider assertion that would accept extra mass in
later bins, a comment claiming First-Strike coverage the fixtures did not have, and no DOS Life
Steal coverage at all — and all six are fixed above. Its `TOUCH_RIDER_KEYS` finding is the comment
correction above.

Its remaining finding is that mean-equality does not *establish* R4, only fail loudly when R4 is
broken by weighting. That is true and unfixed: per path the riders sum to the damage exactly, so
the sum's marginal is not the convolution of the rider marginals and no distribution-level
identity is available to assert. The two equalities are necessary conditions, not a proof.

### One defect found, deliberately not fixed: modern Exorcise ignores Spell Lock

`exorciseReachesRoll` (`combat_special_attacks.js`) exempts Spell Lock only for `com_6.08`, but
`Combat.ApplyAttack.pas:477` tests `not Units[du].EnchantmentFlags[EncSpellLock]` unconditionally.
The reviewer built a reachable modern carrier: the strayed Warlord Wanderer takes `spellLock`
(`stats_identity.js:772`) and can be made Fantastic through Animate Dead / Undead, at which point
the calculator rolls Exorcise against a target the engine skips — an R5 violation *and* a moved
number. It is **pre-existing**, not F222.2's: the `com_6.08`-only test is what `exorciseFailProb`
carried before F222.2 moved it into the predicate. Out of F222.3's scope, on the modern side, and
it moves numbers, so it is presented rather than fixed.

### Two things measured in passing, neither acted on

- **The DOS hasted-melee hang is pre-existing.** A `mom_1.31` attacker with Death Touch + Life
  Steal + Haste takes **209 s** for one `resolveCombat`; the same case on `HEAD` (before F222.2)
  takes **189 s**. `repeatTouchAttack` squares an unmerged outcome list per joint cell, and the
  DOS drain is wide. F222.2's accumulators cost about 11%, not the two orders of magnitude
  separating this from the modern path's 1.2 s.
- **`dosChannelTouchModifier` (`combat_phases.js`) is dead code.** It returns 0 unless
  `self.touchFlagRecords[record][key]` is set, and `touchFlagRecords` is written only by
  `applyWarlordTouchFlagPlacement`, which returns early for every non-Warlord version. So the
  DOS `channel_attack_flags` −1 / −3 Stoning/Death modifiers (`combat.c`, the
  `channel_attack_flags & ATT_STONING_TOUCH` tests) never apply. Fixing it moves numbers.

### What F222.4 gets

`phase.riders` is `[{ key, side, quantity, dist }]` on every damage row in every version;
`mode: 'feared'` rows carry no `riders` key at all, and a phase every path skipped (the target
already dead) emits an empty array. DOS keys: `immolation`, `dispelEvil` (MoM 1.31 / CP 1.60) or
`exorcise` (CoM 1), `stoningTouch`, `deathTouch`, `lifeSteal`, `poison`, `melee`, plus source-side
`lifeStealHeal`. Never `destruction`, never `bloodsucker` / `bloodsuckerHeal` — those two are
Warlord's. The ranged volley carries the same array at the top level as `result.riders`. Wall of
Fire is not an `ApplyAttack` call and emits no riders in any version; its row's single
distribution is the whole story.

## 2026-09-01 — F195: Spell Ward is a realm test, and the item's own witness was wrong

### The block

`$005A5D36..$005A607F` (`Units.RecalculateUnits.pas`) is a settlement-index guard over five realm
arms and nothing else: `U.race = 16` (Nature), `U.race = 19` (Life), `IsDeathUnit(i)`,
`IsChaosUnit(i)`, `U.race = 17` (Sorcery), each paired with its own city byte, and Q31 shows the
two classifiers are `(race = RCChaos) or (ChaosChannel and EncUndead)` and its `RCDeath` twin.
No Fantastic test anywhere. `spellWardActive` (`stats.js`) lost its live-Fantastic term.

Node Aura's block, `$005A25F0`, is the same shape and had the same term removed earlier; its
`nodeAuraNonFantastic` / `nodeAuraNonFantasticNatureCoM2` presets are the pattern the three new
Spell Ward presets follow.

### The TASKS body named a case that was already correct

F195 justified the removal with Spirit Link: "a spirit-linked Death or Chaos creature is warded by
the block and not by the calculator". Probed against the code, that unit **was already warded**.
`d:spiritLink` clears Fantastic in region d and `c:spellWard` stands in region c, so the flag is
still set where the step reads it — which is what the comment the change replaced said in as many
words. The item's witness and the item's fix pointed in opposite directions.

The term was reachable through a different door: units the recalculation gives a realm *without*
making them Fantastic. Two classes, both live:

- **Realm-tagged non-Fantastic heroes in the roster.** `units_com2.js` #34 Chosen (Torin), race
  Life; `units_warlord.js` #29 Black Knight (Mortu) and #32 Necromancer (Ravashack), race Death,
  #33 Everchosen, race Chaos, #34 Avatar, race Life. All `baseFantastic: false`.
- **A Sanctified non-clergy Warlord unit.** `b:sanctify` writes `u.race = 'Life'` and only sets
  Fantastic for clergy non-heroes, so a sanctified hero or non-clergy unit carries the Life realm
  with the flag clear.

Before the change all five ward arms were inert for these; after, all five fire, while a
realm-less unit and a wrong-realm ward stay inert.

### Two things found in passing, neither touched

- **The Q31 recovery clause is unmodelled.** A Chaos-Channelled undead unit is `IsDeathUnit` *and*
  `IsChaosUnit` in the binary — `race` carries only the last conversion, and the
  `ChaosChannel and EncUndead` arm recovers the destroyed `RCChaos`. `unitRealmAt` returns one
  realm, so a Chaos ward is inert against it (probed: `ccDefense` + `undead` + `spellWard:'chaos'`
  does not fire, `spellWard:'death'` does). Independent of F195 — the old Fantastic term was not
  what blocked it. Fixing it means a realm *set* rather than a scalar, which also touches Node
  Aura, Chaos Surge, Blazing Eyes and Eternal Night. **Filed as F224** on 2026-09-01, which found
  the scope is wider than the ward: `IsChaosUnit` has three different calculator spellings
  (`unitRealmAt(u) === 'chaos'`, and the compact token twice), two of which also demand Fantastic.
- **CoM 1's `realmWardActive` carries the same `u.fantastic` term, and correctly so.** Read during
  the review round: `unitcalc.c:3966-3975` gates on `bu->race != rt_Fantastic_No_Realm &&
  bu->race > RACE_FIRST_FANTASTIC`, a race-range test that in CoM 1's encoding *is* the fantastic
  realms. Not the same defect; the term stays, and `realmWardActive` now says why.

### Review round (`codex exec`, `.reviews/F195.review-of-Claude.md`)

Confirmed the removal against the block, Q31 and the routine's outer filters, and confirmed the
TASKS witness is wrong by an independent probe. Three revisions taken: the comment and tooltip
said "realm test alone" / "applies only to", which overstates what Q31 proves given the
unmodelled recovery clause, and now say "no Fantastic condition" / "applies to"; coverage gained
a To-Hit assertion and the two hero cases, since the hero path reaches the ward only through
`realmOfUnitType`'s live-identity fallback.

One finding not acted on: `tools/unit_checks/identity_record_choice.js:75-86` repeats the EncMagic
address, the result-field rationale and the rank-sampling rule that `stats.js`'s `identitySamples`
comment now owns. Pre-existing duplication, surfaced rather than edited in two places.

### Dead code removed with it

`fantasticAtModernEncMagicRule` had exactly two consumers; Spell Ward was one, and the other
(`modernEncMagicIndependentOfMaterial`) reads `identityAtRank('c:chaosSurge').fantastic` inline.
The helper and its comment are gone, and the block extent `$005A1217..$005A1271` that only that
comment carried moved to the `identitySamples` comment, which is now the rule's single home.

## 2026-08-31 — F222.2: riders ride the outcome, the caps are gone, and Destruction assigns 150

### Shape emitted

Each breakdown row now carries `riders: [{ key, side, quantity, dist }]`, ordered by the engine's
per-figure loop. `side` is the panel column (`atk`/`def`), `quantity` is `targetHp` for the shared
HP axis and `sourceHp` for Life Steal's healing. The ranged result, which resolves without a
joint, carries the same array at the top level. Keys: `immolation`, `exorcise`, `dispelEvil`,
`stoningTouch`, `deathTouch`, `lifeSteal`, `destruction`, `poison`, `melee`, `bloodsucker`, plus
source-side `lifeStealHeal` and `bloodsuckerHeal`.

`melee` is the base-roll slot in every phase, so in a gaze row it carries the gaze's own damage
(physical component + doom + kill rolls). That is the ruling's key set taken literally; F222.4 can
label the slot per phase.

### Where the marginal is read

Per-phase, in the same traversal and at the same probability weight the phase's existing damage
`marginal` uses (`newRiderTally`/`tallyRider*`/`finishRiderTally`, `combat_state.js`). Rider
totals are **not** added to `healingPathKey`. The journal's F222.1 wording asked for that; doing it
would multiply the joint's per-cell path count by the product of the rider value ranges, and
nothing reads a cross-phase cumulative rider total — F222.4 renders per-phase rows. The per-phase
accumulation is still a marginal read of the joint: for every incoming path (probability p) and
every outcome (probability q) it books p·q at that outcome's rider value.

INV-1 holds per rider: a path that skipped the phase carries no accumulator, so `finishRiderTally`
folds `1 − Σ` in at 0.

### Presence

`touchParams` now returns a `placed` map — `fires && the rider is on this phase's attack record` —
threaded into every touch spec and read by `touchRidersPresent`. Two consequences worth knowing:

- **An immune target draws nothing, a merely resistant one draws an all-zero histogram.** The
  first version of this shipped the immune case as an all-zero histogram and recorded it as a
  deviation; the review round overturned that (see below). Reachability is now a named predicate
  per rider.
- **Destruction needed its own version predicate.** `TOUCH_KEY_SCOPE_IDS.destruction` is `null`
  (all versions) because placement is the same everywhere; only the *roll* is Caster-only, inside
  `destructionFailProb`. Placing the key off the ability alone would have drawn a Destruction
  panel in MoM. `destructionInVersion(version)` now sits beside `destructionFailProb` and both
  read it.
- **Poison places on strength, not on key presence.** The DOS shared-byte marshalling gives an
  unchecked Poison Touch the value 0 rather than `null`, so `values.poison != null` would have
  drawn an empty Poison panel on every DOS phase row. `ApplyAttack`'s own block tests
  `aflags.poisonvalue > 0`, which is the test used.

### Destruction: both findings confirmed against the binary

`Combat.ApplyAttack.pas:519-523` — `Result.field_00 := 150`, an assignment at `$005B2DC2`, inside
the per-figure loop and after that figure's Exorcise and Stoning Touch blocks. So:

- a success discards every irrecoverable HP booked so far in the same `ApplyAttack`;
- figures after the last success accumulate on top of the 150;
- 150 is a flat constant, unrelated to the target.

`calcIrrecoverableRiderOutcomes` (`engine.js`) enumerates that exactly: no success, probability
`(1−pd)^N`, all N figures' kills stand; otherwise the last success sits `m` figures from the end
with probability `pd·(1−pd)^m` and only those `m` figures contribute alongside the 150. The three
irrecoverable riders resolve as one joint whenever Destruction is placed, and as independent
addends otherwise.

### What the removal of the caps moved

21 of 1134 presets. For **every one**, clipping the new distribution back at the target's
remaining HP reproduces the old expectation exactly — measured, not argued — so the only change is
that overkill is now displayed.

| Preset | Before | After | Arithmetic |
|---|---|---|---|
| `stoningGazeBasic` | 8.060 | 8.300 | 0.8×10 stoning + 0.3 physical, no longer sharing a 10-HP cap |
| `stoningGazeMultiFig` | 12.261 | 12.300 | 4×0.6×5 + 0.3; the clipped 0.6⁴×0.3 comes back |
| `stoningGazeBilateral` | 1.612 / 8.060 | 1.660 / 8.300 | B's 20% survival × 8.30 |
| `combinedStoningDeathGaze` | 9.640 | 10.600 | doom 1 always lands beside the 0.96×10 kill |
| `hiddenGazeStoningKillsPerDefenderFigure` | 20 | 22 | 20 kill + the physical 2 |
| `doomGazeKill` | 10 | 12 | doom 12 against a 10-HP pool |
| `doomGazeChaosSpawn` | 11.133 | 11.200 | 4 + 4×0.36×5 |
| `hasteGazeNotDoubled` | 8.060 | 8.300 | control for `stoningGazeBasic` |
| `righteousnessStoningGazeNotBlocked` | 8.060 | 8.300 | control for `stoningGazeBasic` |
| `bloodsuckerCapAtRemHPWarlord` → `bloodsuckerOverkillPastRemHPWarlord` | 6.000 | 7.000 | 5 + 2 against a 6-HP target |
| `destructionWholeUnitCoM2` | 20.000 | 75.000 | 0.5 × 150 |
| `destructionPerAttackerFigureCoM2` | 37.500 | 140.625 | 0.9375 × 150 |
| `destructionSaveModifierCoM2` | 32.000 | 120.000 | 0.8 × 150 |
| `destructionRangedMagicCoM2` / `…Warlord` | 20.000 | 75.000 | 0.5 × 150 |
| `destructionBlessCoM2` | 12.000 | 45.000 | 0.3 × 150 |
| `destructionBlessWarlord` | 16.000 | 60.000 | 0.4 × 150 |
| `destructionDeathImmunityNoProtectionCoM2` | 20.000 | 75.000 | 0.5 × 150 |
| `energyCannonDestructionWarlord` | 7.000 | 105.000 | 0.7 × 150 |
| `predefLongbowmenVsOrcSpears` | 3.929 | 3.937 | overkill past the 8-HP pool |
| `predefChaosSpawnVsUnicorns` | 20.805 | 22.070 | overkill past the 24-HP pool |

The Bloodsucker fixture's key was renamed because its old name asserted the clamp the ruling
removes; `test_tree.js` was updated with it.

Four spec files needed call-site or expectation work beyond the parameter removals:

- `life-steal-healing.spec.js`'s F28 case now asserts that the damage distribution *equals* the
  raw drain distribution, which is what "the drain is not truncated" means once the damage is not
  either.
- Its F57 case lost its discriminator: the CoM 24-HP First-Strike suppression used to be visible
  only as a difference in the clipped maximum damage to A, which was an artefact of the clamp.
  The fixture's defender dropped from 100 HP to 25 (still above the 24-HP threshold, so CoM still
  suppresses) so that A's 21..30 drain kills it 70% of the time; the claim is now the mean damage
  to A, 4.5 with First Strike in the MoM builds against 15 in CoM 6.08.
- `modern-riders.spec.js`'s F26 case reads the 150 payload rather than the target's HP.
- `wall-of-fire-f36-f40.spec.js`'s reference implementation sizes its axis from the spell's own
  maximum.

### Cost

Measured, not guessed.

- A 40×40 Warlord melee matrix: **832 µs/cell**, largest outcome list seen **19**. The matrix
  suite is unchanged (11.4 s for six tests).
- The pathological rider stack the F222.1 entry warned about is real but **pre-existing**: a
  CoM2 attacker carrying Poison 3 + Stoning + Death + Exorcise + Destruction + Life Steal, two
  figures, against a four-figure Fantastic Death defender takes **39.6 s** for one
  `resolveCombat` after the change and **48.2 s** before it (measured on the stashed tree). So
  the rider accumulators did not make it worse — the destruction joint replaced three
  independent addends and paid for them — but `addDamage`'s unmerged cross product remains a
  latent hang for a unit nobody ships. No roster unit reaches it.

A keyed merge inside `addDamage` was considered and rejected: with per-rider accumulators on the
outcome, two paths that reach the same total damage differ in their rider vectors, so the merge
would deduplicate nothing and only cost the key construction.

### The review round changed four things

Method A, `codex exec` GPT 5.6 Sol, one round. It confirmed the Destruction joint against
`Combat.ApplyAttack.pas:477-523` line by line, found no surviving truncation, no rider/total
conservation error and no stale caller, and re-derived four of the moved preset numbers. Its four
findings, all acted on:

1. **R5 was genuinely broken for an immunity that skips the block.** The placement gate deviation
   this entry originally recorded was not defensible: a Magic-Immune defender drew empty Stoning
   Touch and Destruction panels, and the engine does not reach those rolls at all
   (`Combat.ApplyAttack.pas:491`, `:519`). Fixed rather than deviated from. Each rider's
   reachability is now a named predicate — `poisonReachesRoll`, `stoningTouchReachesRoll`,
   `deathTouchReachesRoll`, `lifeStealReachesRoll`, `dispelEvilReachesRoll`,
   `exorciseReachesRoll`, `destructionReachesRoll` — read by both its own `*FailProb` and the
   placement map, so the immunity test has one home. `fantasticResistKillFailProb` lost its own
   Magic Immunity branch to the two callers' predicates, and `dispelEvilPenalty` was split out so
   the realm eligibility could be asked without computing a probability. A resistance the roll
   cannot beat still emits, at zero; that half was already pinned and the immunity half now is
   too. The proposal filed against `CLAUDE.md`'s *Deliberate deviations* is withdrawn.

   This is also the answer to F223's open item for the touch group: naming the predicate once is
   what that entry said the fix required, and these seven are it. The `when` gates on the rider
   resistance steps still ask only whether the rider is placed, so F222.5 can narrow them to the
   same predicates without inventing anything.

2. **Three tooltips promised the caps this change removes.** `abilities.js`: Life Steal said
   "Target damage is capped by remaining HP", Destruction said "Any failed attempt destroys the
   whole target unit", Blood Sucker said its damage lands "before target rendering caps
   overkill". All three now state the uncapped behaviour, and Destruction's states the
   assignment.

Moving the new predicates also moved two `STAT-FORMULA`/`PROVENANCE` markers off the function
they name — `npm run provenance` caught it as an orphan marker, which is what that check is for.
The helpers sit above their formula's comment block instead.

### Left for F222.3 / F222.4

The tally machinery in `combat_state.js` is engine-family agnostic and already runs on the DOS
blocks (`applyDamagePhase`, `applySimultaneousPair`, `applyFsBlock*` plain variants), so F222.3
extends it rather than rewriting it: what it has to add is the DOS placement map on the gaze path
(`gazeTouchParams` currently narrows `touchParams`' map by the `*With` gate, which is right but
untested for DOS) and the rider-set difference (no `destruction`, `dispelEvil` for `exorcise`).
F222.4 renders `phase.riders`; nothing in `ui*.js` was touched.

## 2026-08-31 — Q31 reconstructed: `IsChaosUnit` is realm-plus-recovery, and the defect is in `IsDeathUnit`

Method B, three routines, `$00594FE4..$0059511F` (315 bytes). Merged evidence in
`Reference docs/Caster binary/Q31.evidence.md`; that file owns the result. Notes here are the
things the evidence doc does not carry.

**The compiled predicate.** `IsChaosUnit = (race = RCChaos) or (ChaosChannel and EncUndead)`, on the
calculated record. `ChaosChannel = EncCCArmor or EncCCFlight or EncCCBreath`. `IsDeathUnit` is the
same with `RCDeath`.

**Why the tail is not a defect.** `race` is one scalar the ladder overwrites repeatedly. Chaos
Channels writes `RCChaos`; if the unit is also undead, a later block overwrites it with `RCDeath`.
The conjunction recovers exactly the units whose `RCChaos` write was destroyed. Both agents first
called it a clone-and-edit defect and both revised after reading the ladder's write order — the
defect reading is what you get from the three routines alone, and it is wrong.

**Process notes for the next Method B run.**

- The extent was three routines, not one. `IsChaosUnit` alone is not derivable: the callee and the
  byte-identical sibling are both load-bearing for the answer. Sizing the extent by the named
  symbol would have produced a confident wrong answer.
- **Neither derivation could settle the question from its assigned extent.** The answer came from
  `RecalculateUnits`, outside it. What produced it was asking the *review* round a question neither
  derivation had raised. Worth repeating: the cross-review is not only an error check.
- I launched the two revisions concurrently, and Claude re-read `Q31.GPT.md` mid-revision while GPT
  rewrote it twice. No damage — the revision's real input is the other agent's *review*, both review
  files were stable, and Claude noticed the change and re-verified. The fix is not snapshot
  machinery (my first instinct, and wrong): the other agent's derivation is simply not an input to
  the revision round, having already been read during the review round. Saying that in the prompt
  rules the read out and leaves the two revisions safely concurrent. Proposal filed.
- My brief said the extent was 323 bytes. It is 315 (`$68+$68+$6B = $13B`). Both agents caught it
  independently. The per-routine extents were right, so nothing downstream moved.

**Open, and deliberately not acted on.** The calculator's four `IsChaosUnit` sites, `BUG-Q31`, and
the stale `IsChaosUnit` framing in `CoM2 binary - unit recalculation.md` §Spell Ward are all
presented to the user, not changed. F195 is unblocked but not touched.

## 2026-08-31 — F191 closed: the strip-only Rust state stays unexposed

Ruled by the user: do not expose Warlord Rust's "materials stripped, no stat penalty" state. The
single `rust` control keeps meaning both halves landed, which is what SPEC's cast-curse rule already
gives; the ruling is only that the intermediate state is not worth its own control. F191 deleted from
`TASKS.md`, and the priority list renumbered from row 5 down. Filed as a *Deliberate deviations*
addition in `PROPOSALS.md` so the collapsed control is not later read as a defect.

## 2026-08-31 — F222.1 ruled: nothing is truncated inside a phase, and every rider plots uncapped HP

Deliverable of F222.1: the ruling and the shape F222.2/F222.3 must emit. No code.

### What the engine actually accumulates

`ApplyAttack` returns a three-field record, not a number — `irrecoverable` +$00, `undead` +$04,
`normal` +$08 ([Combat.PerformAttacks.pas:27](Reference%20docs/Caster%20binary/Combat.PerformAttacks.pas:27)).
Every rider writes into one of the three; the ordinary attack roll accumulates in a local
`TotalDamage` and is deposited into one bucket after the per-figure loop closes.

| Rider | Rolls | Per success | Bucket | `Combat.ApplyAttack.pas` |
|---|---|---|---|---|
| Cause Fear | one per **attacking** figure, before the loop | removes one attacking figure | none | `:251` |
| Immolation | one `DamageSpell`, melee only | a whole three-bucket record, `AddDamage`d in | all three | `:378` |
| Death Gaze | one per **defending** figure | `HpPerFigure(du)` | normal | `:386` |
| Stoning Gaze | one per **defending** figure | `HpPerFigure(du)` | irrecoverable | `:405` |
| Exorcise | one per attacking figure | `HpPerFigure(du)` | irrecoverable | `:477` |
| Stoning Touch | one per attacking figure | `HpPerFigure(du)` | irrecoverable | `:491` |
| Death Touch | one per attacking figure | `HpPerFigure(du)` | normal | `:499` |
| Life Steal | one per attacking figure | roll result `i` HP, and `Combatheal(au, i)` | undead | `:507` |
| Destruction | one per attacking figure | `field_00 := 150` — an **assignment** | irrecoverable | `:519` |
| Poison | `poisonvalue` rolls per attacking figure | 1 | `TotalDamage` | `:526` |
| Melee / Doom | one per attacking figure | `dam2` after blur, defense, invulnerability | normal, or undead under Create Undead | `:543`, `:554` |
| Bloodsucker | once, after the loop, if anything landed at all | flat `BloodsuckerDamage` | normal | `:633` |

Three properties of that loop decide the ruling:

- **Nothing is capped, anywhere.** Not in `ApplyAttack`, not in `Dealdamage`
  ([Combat.DamageHandling.pas:134](Reference%20docs/Caster%20binary/Combat.DamageHandling.pas:134)),
  which does `Inc(BaseUnits[u].Totaldamage, irrec + undead + normal)` and then tests
  `HpPerFigure(u) * figures <= Totaldamage` for death. Overkill accumulates and is ignored.
- **Riders and the attack roll never meet inside `ApplyAttack`.** They are added only downstream,
  by `Dealdamage`. The three buckets partition every HP the attack produced, so per-rider HP sums
  exactly to the phase total — a property that only holds while both are uncapped.
- **Rider kills are already denominated in HP.** The engine's unit for "one figure killed" is
  `HpPerFigure(du)`. Figures-killed is derived; HP is the primitive.

The DOS engines have the same shape — three separate accumulators, no cap; Stoning Touch is
`local_damage[2] += hits` at [combat.c:4616](Reference%20docs/DOS%20reconstructed/combat.c:4616).

### The ruling

**R1 — one axis, and its unit is HP.** Every rider that writes into one of the three damage
buckets plots on a single shared HP axis: Poison, Stoning / Death / Dispel Evil / Exorcise Touch,
Stoning and Death Gaze, Destruction, Immolation, Life Steal's drain, Bloodsucker's damage, and the
ordinary melee / ranged / breath / thrown roll. No rider gets its own unit. Figures-killed is a
derived label (`hp ÷ HpPerFigure(target)`), not a second emitted quantity — the resolver emits HP
and F222.4 may add a secondary figure tick to the axis.

**R2 — two riders are off that axis, and stay off it.** Cause Fear removes attacking figures
before any roll and writes to no bucket; its quantity is figures removed, and it keeps the
`fearSamples` histogram it already emits. Life Steal's *healing* is a source-side quantity the
engine keeps somewhere else entirely (`Combatheal`, not `field_04`); Life Steal therefore gets two
histograms in its row — drain on the shared target-HP axis, heal on a source-HP axis — because they
are two different numbers, not two views of one.

**R3 — no truncation inside a phase.** The within-phase caps come out. Uncapped is what the engine
computes, and it is the only regime in which R1's per-rider values sum to the phase total. What is
removed is *truncation*; remaining-HP as an engine input stays.

Removed:

| Site | Today | After |
|---|---|---|
| [combat_fear_and_touch.js:181](Calculator/combat_fear_and_touch.js:181) `addDamage` | `Math.min(cap, outcome.damage + damage)` | plain addition |
| `addDamage`'s category write | `outcome[category] + cappedDamage - outcome.damage` | `outcome[category] + damage` |
| [combat_fear_and_touch.js:266](Calculator/combat_fear_and_touch.js:266) `collapseTouchOutcomes` | `new Array(cap + 1)` | sized from observed max, as `outcomeMetricDist` already does |
| [engine.js:651](Calculator/engine.js:651) `calcFigureKillDmgDist` | `Math.min(k * defHP, cap)` | `k * defHP` |
| `calcTotalDamageDist`'s `remHP` truncation | clipped at `remHP` | natural maximum |
| Life Steal and Bloodsucker folds | `Math.min(cap, …)`, `Math.min(cap - outcome.damage, …)` | plain |

Kept, because these read remaining HP as engine state rather than as a clamp:

- `woundedTopFigHP(remHP, hp)` ([combat_abilities.js:53](Calculator/combat_abilities.js:53)) — the
  partially-damaged top figure, i.e. `topfdam` at `Combat.ApplyAttack.pas:605`.
- The `cap <= 0` early exit in `applyDamagePhaseWithHealing`, which mirrors the engine's dead/zero-figure gates.
- The joint grid coordinate, `Math.min(targetCum + outcome.damage, targetTotalRemHP)`
  ([combat_state.js:323](Calculator/combat_state.js:323)). This is a bucketing axis and must stay
  finite; it is not a clamp on any value anyone reads.

The parameter currently called `cap` should be renamed `remHP` at the same time — it is doing two
jobs under one name, and that is what made the truncation look like engine behaviour.

**R4 — the marginal is a read of the joint, never a separate computation.** Each rider accumulator
becomes a field on the existing outcome/healing path and is threaded through the same traversal
that already carries `aRawDrain` and `aDamageTaken`
([combat_state.js:53](Calculator/combat_state.js:53)). The histogram is
`jointMetricDist(joint, key)` — the identical mechanism `aRawDrain` uses today, which sizes itself
from the observed maximum and therefore needs no cap to exist. No rider distribution is ever
computed standalone and convolved into a total. INV-1 holds because there is still exactly one
distribution: the joint, with per-path accumulators hanging off it.

**R5 — an inert rider is omitted, and omission keys off the gate, not off the values.** A rider
whose gate is false for this matchup — no attack flag, target immune, version does not have it —
emits no key and draws nothing; ten blank panels per phase row is not a UI. A rider that is *on*
but landed with probability zero **does** draw, with all mass at 0. INV-2 is satisfied by the
gate being the same version-gated predicate the resolver already evaluates: a rider a version does
not have never emits, so nothing hidden can move a number. The failure mode the rule exists to
prevent is inferring omission from an all-zero histogram, which would make "immune" and "absent"
indistinguishable to the reader.

### Shape F222.2 and F222.3 must emit

Per outcome path, a map of uncapped HP keyed by rider id, alongside the existing per-category
totals:

```
riders: {
  melee: 9, stoningTouch: 10, poison: 3, ...   // HP dealt to the phase target, uncapped
}
```

carried target-side the way `aDamageTaken` / `bDamageTaken` are, and merged in `healingPathKey`.
Source-side keys (`lifeStealHeal`) ride with the existing `aHealedDamage` group. Gate presence is
emitted separately from value — a `ridersPresent` set on the phase result, so R5's omission rule
reads the gate rather than the histogram.

Keys are the rider ids already in `touchSpec` (`poison`, `stoningTouch`, `deathTouch`,
`dispelEvil`, `exorcise`, `destruction`, `lifeSteal`, `immolation`, `bloodsucker`) plus `melee`
for the ordinary roll. F222.3's DOS set drops `destruction` and renames `exorcise` to `dispelEvil`.

### Consequences, and the one that changes an existing display

**The total damage histograms change.** `bDamageTaken` becomes genuinely uncapped, and
[combat.js:1085](Calculator/combat.js:1085) already prefers it over the capped marginal. A
four-figure Stoning Touch attacker against a 12-HP defender will show mass out past 30. This is the
price of riders that sum to their total, and it is honest to `Totaldamage`, but it is the one place
the ruling moves a number a user sees today. Lethality reporting is unaffected — `aDestroyPct` /
`bDestroyPct` read the healing state, not the dist.

**Category attribution stops being order-dependent.** Today the surplus in an overkill cell is
charged to whichever contributor was folded in last, because `addDamage` writes
`cappedDamage - outcome.damage`. Constructed case: cap 10, melee rolls 9, Stoning kills two 5-HP
figures. Binary: `normal = 9`, `irrec = 10`, and `Dealdamage`'s classification
(`irrec >= undead and irrec >= normal`) marks the unit irrecoverable. Calculator today:
`irrec = 1`, not irrecoverable. Uncapping fixes this as a side effect.

**Outcome-list growth is the real cost.** `addDamage` pushes `|outcomes| × |riderDist|` entries
with no keyed merge; widening `|riderDist|` multiplies through. `collapseTouchOutcomes` only
collapses at the end, and `addHealingPath` only merges once the path reaches the joint. F222.2
should budget for a keyed merge inside `addDamage` rather than discovering it as a hang.

### Two Destruction findings this turned up, not filed

Both land on F222.2 and neither is in F222.1's scope.

1. **`Result.field_00 := 150` is an assignment, not `Inc`** (`Combat.ApplyAttack.pas:523`). A
   Destruction success inside the per-figure loop **discards** whatever irrecoverable HP Exorcise
   and Stoning Touch had accumulated so far in the same `ApplyAttack`. A later figure's Stoning
   success then `Inc`s on top of 150. The calculator adds Destruction as an independent addend
   ([combat_fear_and_touch.js:210](Calculator/combat_fear_and_touch.js:210)) and models neither the
   overwrite nor the ordering.
2. **150 is a flat constant, not the target's remaining HP.** `calcUnitKillDmgDist(pFail, cap)`
   ([engine.js:668](Calculator/engine.js:668)) uses `cap` as the *payload*, so under R3 this rider
   has nothing to fall back to — it needs the constant. Uncapping without fixing it would silently
   leave Destruction dealing whatever `cap` last happened to be.

### Filed as proposals

Two lines to `CLAUDE.md` — the no-truncation rule under Architecture, and R1/R2's unit rule, since
F222.2 and F222.3 are separate runs that must emit the same shape and the journal is not
authoritative.

## 2026-08-31 - F223: the resistance cross product is gone; each rider asks its own query

`buildResistanceContext` and its `PROVENANCE[resolutionResistanceContext]` are deleted. In their
place, `Calculator/combat_effects.js` carries six ordered step lists under "Per-roll resistance
queries (F223)" - touch / fear / gazeKill, one pair per engine family - and
`resistanceQueries(group, target, version, values, fires)` dispatches by `startsWith('com2')`.

**Rider order and realm, read off the sources rather than assumed.**

| Rider | Caster.exe | DOS |
|---|---|---|
| Dispel Evil / Exorcise | Life, `Combat.ApplyAttack.pas:485` | Life, `combat.c:4556` (MoM arm) / `:4590` (CoM 1 arm) |
| Stoning Touch | Nature, `:494` | Nature, `combat.c:4617` |
| Death Touch | Death, `:502` | Death, `combat.c:4641` |
| Life Steal | Death, `:511` | Death, `combat.c:4672` |
| Destruction | Chaos, `:521` | Chaos, `combat.c:4686` |
| Poison | realm 0, `:533` | `sbr_NONE`, `combat.c:4905` (CoM 1 pushes -1 for both realm and modifier) |
| Cause Fear | Death, `:258` | Death, `combat.c:2266`/`:2270` |
| Gaze kill rolls | Stoning then Death, `Combat.PerformAttacks.pas:157`/`:172` | Stoning then Death, `combat.c:4414`/`:4438` |

**The gaze kill rolls are not riders, and the first naming said they were.** A kill gaze is its own
`ApplyAttack` call — `PerformAttacks` dispatches `ATStoningGaze` (8) and `ATDeathGaze` (7)
separately, and the shared dispatch arm sets `atk := 0` (`Combat.ApplyAttack.pas:314-324`), so the
per-figure resistance roll is the whole call rather than something riding one. Nothing rides on
them either: types 6..8 jump past all six touch-rider blocks. The DOS pair is the same — gated on
the selected attack's `ranged_type` being a gaze, so it is the gaze's own effect there too; what
genuinely rides a DOS gaze is the *touch* group, because `BU_ProcessAttack` merges its ranged flag
record into every non-melee call. The four steps are therefore `gazeKillResistance:*` and
`dosGazeKillResistance:*`, the group key is `gazeKill`, and the runner is `resistanceQueries`
rather than `riderResistances` — two of its three groups are riders, one is not. Cause Fear keeps
the rider name: it runs inside the `ATMelee` arm at `:251-265` and modifies that exchange.

The touch-rider order is identical in the two families, and so is the gaze order. `ApplyAttack`
lays its Death-Gaze block out *before* its Stoning-Gaze block, and reading that as an execution
order was wrong: `at` selects exactly one of the two per call, so the layout says nothing about
which is dealt first. The order is the caller's, and `PerformAttacks` deals Stoning then Death
for the attacker group and again for the defender group. Both modern gaze steps therefore cite
the caller alongside the `ApplyAttack` block that supplies the realm. The GPT review round caught
this; the first version of the list had the two the wrong way round.

**Dispel Evil and Exorcise are one slot.** `combat.c:4537` is one `ATT_DISPEL_EVIL` block whose
MoM/CP arm and CoM 1 arm are the two builds' names for the same Life-realm roll, and Caster.exe
has the same slot under the Exorcise name. So one step (`lifeRider`) makes one query and both
fail-probability formulas read it. Which name a build gives the flag stays in
`TOUCH_KEY_SCOPE_IDS` -> `COMBAT_VERSION_SCOPES`; the new `STEP_VERSION_SCOPES` rows say only
which engine family makes the call, which is why they are `SCOPE_MODERN` / `SCOPE_DOS` and not a
second copy of the per-key scope.

**What the old shape hid.** `needsAgainst` gated the modern arm on *ability presence*, while the
consumers gate on *activity*: a unit with a Death Gaze ability that is not active would have been
handed the target's raw `res` and, had `gazeKillProbs` ever consumed it, would have rolled against
an unmodified figure. No path reaches that today - the activity flags require the ability - so no
number moves, but the new shape cannot express it at all.

**Cost.** Measured in the node context (Warlord, target with Bless/Resist Magic/Resist Elements):
one `effectiveResistance` is 0.77 us; a touch group with no rider present is **0.34 us** against
the old fixed ten-query cross product's **6.9 us** per attack; a touch group with all six riders
present is 4.7 us. The common case is an order of magnitude cheaper and the pathological case -
every rider on both sides in all seven phases - is about 40 us against 7.7 us, roughly 0.7 s
across a full 150x150 matrix that no roster can actually populate.

`lifeStealRes` now travels on the touch params rather than being threaded from the cross product,
so the drain margin comes from the same query the roll used. It is `null` when the rider did not
fire; the only consumer (`combat_fear_and_touch.js:217-219`) reads it under `lifeStealMod != null`,
which is the same predicate the step fires on.

**The review round (Method A, `codex exec` GPT 5.6) changed three more things.** The modern gaze
order above; the deletion of a dead thrown destructure at the top of `resolveCombat`, which had
been harmless while it only read precomputed figures and became a duplicate rider query once
each call did its own; and `gazeTouchParams` now folding gaze activity and Black Sleep into the
group gate it passes down, so an undealt gaze queries nothing. All three are behaviour-preserving:
every consumer of a gaze rider value was already `*With`-gated, and `*With` collapses to false
whenever the new gate does. `tools/unit_checks/phases.js` gained an active-Life-Steal thrown case,
because both existing cases pass `aLifeStealModT: null` and so never read the renamed parameter.

**Open, and not fixed here: a rider step is gated on the rider being present, not on the engine
reaching the roll.** `ApplyAttack` tests `not magicimmunity`, `not stoningimmunity`,
`not deathimmunity` and the Exorcise eligibility/Spell-Lock pair *before* calling
`ResistanceRoll`; the `when` predicates ask only whether the rider is placed and the group fires.
No number moves, because every `*FailProb` function in `combat_special_attacks.js` returns 0 (or
`lifeStealEffective` null) on the same immunities before it reads the resistance figure. But the
query is made, and F222.5 would render a chain for a roll the engine never attempted. Fixing it
means naming each rider's "the engine reaches the roll" predicate once, where both the step's
`when` and the fail function read it — and that surfaces a second question: the DOS blocks at
`combat.c:4603` and `:4628` test only Stoning/Death Immunity, with no Magic-Immunity term, while
`stoningFailProb`/`deathTouchFailProb` apply a Magic-Immunity gate in every version.

Green after the change: `npm run provenance` 295 formulas (was 278), `node tools/node_unit_checks.js`
14,916 assertions (was 14,670), `npm test` 130 passed.

## 2026-08-30 - F219.1: the Node aura gate was right, the tooltip was the outlier

Both blocks gate on **race**, never on the Fantastic flag.

| Source | True location | Gate |
|---|---|---|
| DOS | `Reference docs/DOS reconstructed/unitcalc.c:3336-3344`, `BU_Apply_Battlefield_Effects` | `bu->race == rt_Sorcery` / `rt_Chaos` (131:0x8FF42) / `rt_Nature`, else-if chain |
| CoM2/Warlord | `Reference docs/Caster binary/Units.RecalculateUnits.pas:1955-1966`, `$005A25F0..$005A273C` | `NodeAuraType` 1/2/3 -> `U.race = 16` / `U.race = 17` / `IsChaosUnit(i)` |

Neither has a Fantastic term, so `nodeAuraActive` (`Calculator/stats.js:553-557`), which tests the
realm alone, matches; index.html:85's "Fantastic units of the node's realm" did not. The gate is
reachable non-vacuously: Spirit Link clears live Fantastic without touching race, so a
spirit-linked realm creature still keeps the aura.

**Q31 does not block the Fantastic question** for four of the six arms directly (Nature and Sorcery
in CoM2 are `U.race = 16/17`; all three DOS arms are race equality). The reviewer's caveat is
recorded and is real but narrow: CoM2's *Chaos* arm alone routes through the unreconstructed
`IsChaosUnit`, so if Q31 later finds that helper tests Fantastic-and-Chaos, the CoM2 chaos arm -
and only that arm - would narrow. The tooltip states the modelled behaviour, which is realm-only
in every arm today.

No number moved: the code was already correct and only the tooltip changed. Two fixtures now pin
the ruling - `nodeAuraNonFantastic` (MoM 1.31, Chaos race, non-Fantastic, 1.800 against
`nodeAuraNoMatch`'s 1.200) and `nodeAuraNonFantasticNatureCoM2` (CoM 2, Nature race, exercising the
modern branch's provably realm-only arm rather than the Q31 one).

Checked and dismissed: the non-CoM2 branch of `c:nodeAura` (`stats_sequence.js:1228`) looked wider
than the DOS write (it touches channels and both gazes where the block writes only melee, ranged,
resist, defense), but outside CoM2 the channel list holds the single shared DOS ranged slot and the
gaze fields are projections of it. No divergence.

## 2026-08-30 - F217.3: a Rebuilt hero is not Mechanical

The item's cited lines all drift, and by much more than the ~8-11 lines the sibling items saw.
Located by content in `Reference docs/Script source/Warlord 1.5.12.9/`:

| Cited | True |
|---|---|
| `UnitCalc.CAS:276` | `UnitCalc.CAS:278` - `IF (GETSTAT(U,SCustomAttribute,1)<>1) THEN { GOTO "NOTENGINEERCOUNT"; }`, opening the Engineers/Mechaniacs block at :277-311 |
| `OLSpell.CAS:278-285` | `OLSpell.CAS:581-596` - the `SP<>SRebuild` block; the `IF (ISHERO(TU)=0)` body is :585-592 and its `SETSTAT(TU,SCustomAttribute,1,1)` is :587 |
| `UnitCalcPre.CAS:685` | `UnitCalcPre.CAS:685` - correct as cited; `SETSTAT(U,SCustomAttribute,0,1)`, inside the hero Rebuild branch at :682-693 |

The fork is settled by a census rather than by either cited line: across every `.CAS` in the
version, `SCustomAttribute` is read at selector 1 in 22 places and at selector 0 in exactly one -
`CombatEndTurn.CAS:525`, testing value 2 (Clergy corruption). Value 1 (Mechanical) has no
selector-0 reader anywhere: not `UnitCalc.CAS:278` (Mechanical Expert), not `:367` (the Mechanical
Master hero bonus), not `CreateUnit.CAS:38` (Artificer) or `:467` (the Academy magical-ranged
gate), not `DisAbil.CAS:483` (the display line), not `OverlandEndTurn.CAS:411`. So the hero
branch's write is inert in the engine, and the gate reading the permanent record is not a divergence
to model - it is the only record anything reads.

Hence `u.mechanical` is the permanent-record carrier and `b:rebuild`'s hero branch writes nothing to
it. `stats_identity.js`'s `permanentMechanical` already carried the same `&& !isHero` for the
Outlander derivations, so the change makes the record agree with a ruling the file had already made
on its own half.

Numbers moved: a Warlord hero with Rebuild and Mechanical Expert loses +20% To Hit / +10% To Defend.
New fixture `mechanicalExpertRebuildHeroNoBonusWarlord` pins 3.600 where the old code gave 6.000;
`mechanicalExpertRebuildMakesMechanicalWarlord` is the non-hero sibling at 6.000, differing only in
`unitType`.

No step id was added or removed, so `steps.js` and `stats_manifests.js` needed no entry; only the
`writes` list of the existing `rebuild` step became branch-dependent.

The GPT review caught the second carrier: `applyRebuildEffects` (`combat_effects.js`) projected
`mechanical: true` onto every Rebuilt unit for combat resolution, heroes included. Nothing reads it
today, so the fixture passed either way, but it contradicted the ruling and the display; it is now
non-hero-only. Its three other grants stay ungated - both branches write them
(`OLSpell.CAS:590-592`, `UnitCalcPre.CAS:688-690`).

Its second finding is not F217.3's: `stats_identity.js`'s comment on `outlanderSoldier` says the
gate admits heroes explicitly, and `UnitCalc.CAS:1397-1399` carries no hero term. The formula is
right, the comment is not. Left for whoever owns that block.

While here, every Rebuild-block script citation in the calculator was re-aimed by content, since
they had drifted with the same tree the item's did: `OLSpell.CAS:273-286` -> `581-595`, `:279` ->
`:587` (and, at `combat_abilities.js`'s `ISHERO` note, `:586`), `:280` -> `:588`. The
`combat_abilities.js` line numbers quoted inside four preset `desc`/`vacuity` strings moved with
this change and were updated too. `TESTS.md`'s preset census was recounted under its own rule
rather than incremented: 154 of 1132.

## 2026-08-30 - F217.2: Great Unbinding's two gates

The block is `UnitCalcPre.CAS:1362-1382`, not the 1352 the item cited — the same ~11-line drift
F217.1 hit. The existing `PROVENANCE[greatUnbinding]` span resolves to 1363-1379, so it already
covered both gates and needed no change.

Gate one, `:1363`, is an outright exemption: `IF (HASGLOBAL(W,GEGreatUnbinding)) %OR
(GETENCHANTMENTFLAG(U,EncSpiritLink,0)>0) THEN { GOTO "NOTUNBINDING"; }`. Only the Spirit Link half
is modelled. The `HASGLOBAL(W,…)` half has no counterpart: the calculator's single `greatUnbinding`
control is the *opponent's* cast reaching this unit — gate two, `HASGLOBAL(OPPONENT,…)` at `:1365` —
and the page has no "this unit's own wizard also has it" input.

Gate two's eligibility disjunction (`:1367-1374`) is `FANTASTIC(U)` plus `EncUndead`, `EncCCBreath`,
`EncCCFlight`, `EncCCArmor`, `EncNecromancy`, `EncRevenant`, `EncVampirism`. `greatUnbindingActive`
now reads live `u.fantastic` at the step rather than `isFantasticBase`, plus every one of those
flags that has a calculator input. `EncNecromancy` has none, so it has no term.

The live read is load-bearing, not cosmetic: `c:undead` writes `fantastic` in region **c**, after
this region-`b` block, so an Undead-flagged normal unit is not yet Fantastic when the gate runs —
which is exactly why the script lists `EncUndead` separately. That is what
`greatUnbindingUndeadFlagWarlord` pins. `chaosChannels:fireBreath:race` writes `fantastic` in `a`
for the modern builds, so the CC terms are redundant there, as they are in the script; they are
written out anyway because `chaosChannels:flight` and `:armor:race` are not all in `a`.

Judgment call worth re-checking: reading live `u.fantastic` in a `when` predicate is the same
positional form as `fantasticAtModernEncMagicRule` (F188), but it is also the shape F195 is
scheduled to *remove* from Spell Ward. If F195 rules that live-Fantastic reads are wrong in
general, this step is a second site to revisit.

Review round (GPT, `codex exec`) added a third fixture and three wording fixes. Its P2 was that the
live read was untested — every fixture would still pass with `isFantasticBase` back in place — so
`greatUnbindingLiveFantasticWarlord` (a Sanctified Clergy with a non-fantastic base, made Fantastic
by `b:sanctify` just before this step) now discriminates the two. Its P3s: the old "only fantastic
creatures are affected" wording survived in two `stats.js` comments, the preset section heading and
the non-fantastic fixture's `desc`; and the tooltip disclosed only Confusion as unmodelled, not the
`HASGLOBAL(W,…)` half of the exemption. All accepted.

Numbers moved: no roster default changes (Great Unbinding is a toggle). Three fixtures added,
`greatUnbindingSpiritLinkExemptWarlord` (10.0, was 8.0 under the old gate),
`greatUnbindingUndeadFlagWarlord` (8.0, was 10.0) and `greatUnbindingLiveFantasticWarlord`
(8.0, was 10.0). No existing fixture's number changed. The stale `isFantasticBase` citation inside
`greatUnbindingNonFantasticUnaffectedWarlord`'s vacuity note was rewritten to the disjunction.

## 2026-08-30 - F217.1: Night Goblins get their Darkness bonus

`UnitCalc.CAS:351-360` (the item text said 359-368; the gate is at 351, the label `!NOTNIGHTGOBLIN!`
at 361) is a second engine block on template 356, the inverse of the Poor Vision exemption F189
modelled: `IF (GetStat(U,STypeID,1)<>356) THEN GOTO "NOTNIGHTGOBLIN"`, then `+10` `SToHit` and
`+10` `SToDefend` when `ETERNALNIGHTCOUNT>0` or either `HASCOMBATGLOBAL(W,CGDarkness,1|2)`.

Modelled as `d:nightGoblinsNightVision` (`Calculator/stats_sequence.js`), gated on
`isWarlord && identity.specialUnit === 'nightGoblins' && hasDarkness`. `hasDarkness`
(`Calculator/stats.js`) is already exactly the script's disjunction: plain Darkness on either side,
or Eternal Night held by either wizard, which makes Darkness global. The label is "Night Vision",
which is what `DisAbil.CAS:487` prints for the same template.

Chain position: `d:flameBlade` (`UnitCalc.CAS:333`) then this, then `d:rust` (`:498`) — Warlord
chain only, so `STEP_VERSION_SCOPES` in `Calculator/steps.js` gets `SCOPE_WARLORD`.
`magicCalcScriptStatSteps` did not previously destructure `hasDarkness` or `identity`; both were
already on the context.

`eternalNightNightGoblinsExemptWarlord`: 14.000 -> 18.000 (40 dice at 30+5+10 = 45% instead of
35%), and the "not modelled ... will move to 18.000" sentence in its `desc` is replaced by the
block's actual reading. Its vacuity note's counterfactual moved 8.400 -> 10.800. The control
`eternalNightGoblinBowmenNotExemptWarlord` is template 348 and is untouched at 2.800.

Reviewer (codex) raised two points on the fixture. Acted on: its `vacuity` note claimed
`b.ability.eternalNight` was inert, which stopped being true — ablating it now returns 14.000 — so
the note is gone and the sweep reports no inert feature for the preset. Flagged, not acted on: the
fixture now asserts two template-356 blocks at once, so the 18.000-versus-2.800 gap against its
control no longer isolates the exemption alone.

Not renamed: the fixture still measures the Poor Vision exemption (it is the only thing separating
it from its 2.800 control), so `...ExemptWarlord` still describes what it asserts; the +10 is now
part of the arithmetic rather than a caveat.

## 2026-08-30 - F214: six fixture names stop claiming a version or a channel they do not run

Renames (each key has a second site in `test_tree.js`):

| Old | New | Why |
|---|---|---|
| `blessBreathBonusMoM` | `blessMagicRangedDefMoM` | magical-ranged card, not breath; MoM blocks 3 |
| `blessBreathBonusCoM` | `blessMagicRangedNoDefCoM` | asserts *no* bonus |
| `blessBreathBonusCoM2` | `blessMagicRangedNoDefCoM2` | asserts *no* bonus |
| `blessBreathBonusWarlord` | `blessMagicRangedNoDefWarlord` | asserts *no* bonus |
| `blurInvisCoM2` | `blurInvisCoM` | runs `V_COM` = com_6.08 |
| `blurPlusInvisCoM2` | `blurPlusInvisCoM` | runs `V_COM` = com_6.08 |

`blurPlusInvisCoM2v2` is the real CoM 2 arm and was left named as it is; the `CoM2v2` suffix now
reads oddly next to a free `blurPlusInvisCoM2`, but renaming it was outside the item and every
preset-key rename costs a stored-state migration.

The item asked whether `CoM2` is a legacy family label for the CoM family elsewhere in this
cluster. It is: `lionheartHpCoM2` (`presets_curses_and_undead.js:853`) also carries `version:
V_COM`. It is a third instance of the same class and was **not** renamed - not named by F214.
The dominant convention is the honest one (`blessMagicRangedNoDefCoM`, `blessFireBreathDefCoM`
= com_6.08), which is why the two Blur keys took `CoM`.

`spiritLinkBlessNoBonusWarlord` re-aim: the desc's "3.0 with Bless's +7" counterfactual is
unreachable, so the desc now states why rather than naming a number - `effectiveDefense:bless`
needs `magicImmunityEligible && spellId > 0` with a Chaos/Death realm
(`combat_effects.js:448-450`) and every unit-attack descriptor passes `spellId: 0` (`:654`,
`:663`, `:689`, `:701`); Immolation (`:709-717`) is the only modern channel that reaches the gate
and Spirit Link does not participate there. The key name was kept: "no bonus" is what the fixture
witnesses and the number was the only false part. Spirit Link itself remains inert on this card -
the same 10.000 holds without it - so a later pass may still prefer deletion over the re-aim.

`Reference docs/Version gating census.md:302` no longer says this fixture covers the
`d:spiritLink` fantastic-clear; `spiritLinkWeaponImmunityBypassWarlord` and
`spiritLinkExorciseImmuneWarlord` do.

Suites: `presets` pass, `node-unit-checks` pass, `provenance` pass, `version-gating` and
`f20-source-order` pass. The GPT reviewer reported an unreproducible
`d:nightGoblinsNightVision has no canonical version scope` from its own run; the scope is present
at `steps.js:290` and no suite here hits it.

## 2026-08-30 — F220: Destruction's resistance roll moved to the chaos bucket

`Reference docs/Caster binary/Combat.ApplyAttack.pas:521` passes `inferred_ChaosRealm` to the
Destruction `ResistanceRoll`, where the Life Steal roll six lines above passes
`inferred_DeathRealm`. `buildResistanceContext` had Destruction in its `death` need bucket, so
`touchParams` fed `destructionFailProb` the Death-realm resistance.

`buildResistanceContext` (`Calculator/combat_phases.js`) now carries a fifth pair,
`bResChaos`/`aResChaos`, whose CoM2 need term is Destruction alone; the DOS branch computes the
Chaos pair unconditionally like its four siblings. `touchParams`, `meleeTouchParams` and
`gazeTouchParams` take the value as a new positional argument after `otherResDeath`, and the
seven `combat.js` call sites pass it.

Confirmed numerically inert: `EFFECTIVE_RESISTANCE_STEPS` gates Bless on
`realm === 'chaos' || realm === 'death'` and Resist Elements on nature only, so the CoM2 chaos and
death values are equal today; `destructionFailProb` returns 0 outside `com2_`, so the DOS pair
feeds nothing. `presets`, `modern-riders`, `result-invariants`, `phase-order-f29`,
`node_unit_checks` and `provenance` all passed unchanged.

The DOS Chaos pair is dead today and the GPT review said so. Kept: MoM's
`elementalRealms: ['chaos','nature']` is exactly the thing that would tell chaos from death if a
DOS rider ever reads it, and the whole DOS branch already computes every realm unconditionally.

Follow-on, not acted on: the positional argument list of `touchParams` is now nine long and every
call site restates the same six resistance figures. Passing the resistance context object would
remove that; it was not in scope here.

## 2026-08-30 — F219.2: two records of a closed Artificer divergence removed

Verified in the shipped `Unit rosters/Warlord mod unit data/HELP.TXT`: `#Retort Artificer` (:216)
and `#UA ARTIFICER UPGRADE` (tag at :6334, effect at :6337 — TASKS.md's ":6332" is off by two)
both read "+2 Resistance", agreeing with `CreateUnit.CAS:40-43` and with §6's closure in
v1.5.12.6.2. No shipped *prose* source still says +1; `CreateUnit.CAS:37`'s own in-script comment
does, and that is the only survivor.

Removed both stale records named by the item: the trailing line of the `artificer` tooltip
(`Calculator/enchantments.js:131`), and the sentence in `Reference docs/Source discrepancies.md` §6
*Calculator* that asserted the tooltip notes the divergence. The review round found three more
in-code claims that the helptext still says +1 — `Calculator/combat_abilities.js:1245,1249`,
`Calculator/presets_buildings_and_machines.js:794` (preset `desc`),
`tools/unit_checks/derivation_stages.js:77` — all corrected, and §6's claim that a
`node_unit_checks.js` assertion pins +2 (it pins only the stage; the preset pins the magnitude). §6's Status row ("closed in
v1.5.12.6.2") was already correct and is untouched; the granted value (+2) is unchanged, so no
number moves.

## 2026-08-30 — Warlord 1.5.12.9 migration

`Raw install files/CoM2ModWarlord1.5.12.9` replaces 1.5.12.7 as the supported Warlord build. The
1.5.12.7 and 1.5.12.6.2 script trees, both superseded roster snapshots, and the 1.5.12.6/1.5.12.7
manuals were deleted rather than kept beside the new one.

**The engine binary did not change.** `CoMWin1511/Caster.exe` in the new install is 10,584,041
bytes, md5 `540c22dbd701fb2caa95bd3ecccd9447` — byte-identical to the documented one. Every
compiled-behaviour reconstruction therefore carries over untouched; only the script layer moved.

**Two content-addressed anchors broke, and they were the only two.** Repointing the citation paths
to `Warlord 1.5.12.9/` and re-resolving all 193 left exactly `outlanderBallisticsTraining` and
`berserkWarlord` unresolvable. Since `@span:<lines>:<sha>` locates its window by digest, an
unchanged block survives a line shift and only genuinely edited text fails — so that pair is a
mechanical confirmation that nothing else the calculator models changed between the two builds.
The 226 rebinds `rebind_provenance_anchors.js` then wrote were all rehashes; no key moved.

**What changed behaviourally** (both from the v1.5.12.8 change log):

- Ballistics Training split its three channels — `SToRanged` cut to `+10`, `SToBreath` and
  `SToThrown` still `+20` (`UnitCalcPre.CAS:1082-1088`). It had been one scalar applied to all
  three; it now resolves per kind the way Hurricane's split does.
- Berserk moved from `UnitCalc.CAS` (phase `d`) to `UnitCalcPre.CAS:1120-1129` (phase `b`), and
  traded `SToDefend -10` for `SDefense -1`.

**`SDefensePenalty` (stat 31) is a ledger, not an armor term.** Berserk's block writes
`SDefense -1` *and* `SDefensePenalty +1`, which reads at first like a second subtraction. It is
not: every writer of stat 31 pairs `SDefense -X` with `SDefensePenalty +X` for the same X — Blaze
of Glory (`UnitCalc.CAS:1489-1490`), Beat of Swiftness (`:1505-1506`), Hierophany
(`:1553-1554`) — exactly as the Blaze block pairs `SRanged -X` with `SRangedPenalty X`. Helptext
`#UA BERSERK` states the net as *"-1 Armor"*. The calculator already modelled the other three from
their `SDefense` half alone, so ignoring stat 31 was correct all along and stays correct here.

**Roster.** One new unit, `[364]` Aerial Support Drones (Arcane, flying, 3 figures, Thrown 7
beside Ranged 9 at `RangedType=13`). It is the first shipped user of ranged type 13, which
`tools/ranged_types.py` had annotated as unused. Its `Custom13=14` makes it the 32nd Sapiens unit
and its two attack channels the 30th multi-channel unit; both inventory counts in the Node checks
moved by one. Wanderer's cost went 200 → 1100, which touches no combat number.

**Out of scope, noted rather than done.** Air Support Doctrine (tech 380, replacing Corporate
Charter) is a combat *summon*; the Evil Presence / Magic Perimeter and Mariner Mastery fixes are
city and movement code the calculator does not model; and Invisibility from item power 65 waits on
hero equipment.

**Manual vs script.** The v1.5.12.9 manual still prints Ballistics Training as `+20%
Range/Breath/Thrown`, contradicting its own change log two hundred pages later. Helptext and script
agree with the change log. Filed as `Source discrepancies.md` §16.

## 2026-08-30 — F212: five fixture `desc` fields corrected, and the ordering fixture renamed

All five of the item's readings held against the code, and two of the three wrong numbers turn out
to be **DOS values carried into Warlord fixtures**.

- Large Shield is `+3` in the modern engines (`effectiveDefense:largeShield`,
  `Calculator/combat_effects.js`). `+2` is the MoM/CP value; the version split is already recorded
  at `Reference docs/DOS reconstructed/R6.version-differences.md`, C33.
  `rustEliminatesLargeShieldWarlord` carried the DOS number *and its counterfactual*: the sweep's
  ablation of `b.ability.rust` measures dmgToB 7, not the 8 the `desc` claimed.
  `fortificationRestoresRustedLargeShieldWarlord` had `12−(2+3)=7` right all along.
- Magic Immunity raises modern effective Defense to `100` (`effectiveDefense:immunities`). The DOS
  path writes a symbolic `defenseSpecial = 'full'` and never a 50 at all; `50` is manual prose
  (`Reference docs/MoM binary analysis.md`).
- Both grant fixtures closed with "so both named features are live", which the sweep contradicts:
  `a.ability.weakness` and `a.ability.mindStorm` both ablate at delta 0. The halves that move the
  number are `a.ability.sanctaBasilica` (6 → 3) and `a.ability.marionetteLifeBooks` (2.0 → 0.8) —
  and it is the Life books, not `channeler`, which ablates to 2.4.

**Row 5's mechanism was verified before the rename, because the rename depends on it.**
`hasMeleeAttackAt` is `runCtx => runCtx.base.atk > 0` (`Calculator/stats.js`); the CoM2 ranged,
Thrown and Breath arms of the `level` step read `base[...]` (`Calculator/stats_sequence.js`); and
`runStatSteps` reassigns `context.base` only for a step in one of the permanent-record phases
(`base` at the time; `template`/`training`/`cast`/`immunity` since F210 — `Calculator/steps.js`). The `focusMagic` step is phase `c` and writes only `u`. So the two
region-`c` steps are order-independent on this card and the old key claimed an ordering the code
does not have. `focusMagicCreationAfterLevelCoM2` → `focusMagicCreatedRangedNoLevelBonusCoM2`; the
key had exactly two sites (its preset file and `Calculator/test_tree.js`) and no other reader
anywhere in the repo. The new key deliberately keeps a `level` token: that is what binds the
`a.level=champion` candidate to the key in the sweep (`camelTokens`/`containsRun`,
`tools/preset_vacuity_sweep.js`), so its `vacuity` declaration stays non-stale — confirmed by the
after-sweep, which reports the renamed fixture with `a.level=champion` inert and no finding.

**`TESTS.md`'s numerator was settled by recount, not by patch.** It said "103 of 1126". The figure
entered the file as "101 of 1122" (commit `3c67338`) and was hand-incremented since. No rule
reproduces 103: `<file>:<line>` alone gives 88, a binary address alone 71, either 146. Recorded as
**146 of 1126** with the regex written beside it so the next agent recounts instead of
incrementing.

The GPT reviewer independently measured **144** from the same sentence, which is the best argument
for recording the rule: its 87 for the file-location half is exactly this count with the `c`
extension dropped, and `combat.c`/`unitcalc.c` are the DOS reconstruction filenames, so `c` has to
stay in. (Its 70 for the address half is one below the 71 measured here and could not be
reproduced under any variation of the threshold.) The recorded rule is now a single regex and says
to test the **evaluated** `PRESETS` object rather than the file text.

Left open, none of it filed:

1. **SSOT overlap between `desc` and `vacuity`.** Three of the five fixtures now state the
   inertness in the `desc` *and* in the `vacuity` reason, and `focusMagicCreatedRanged…`'s reason
   still carries an aside correcting an ordering claim that the key and `desc` no longer make. I
   edited only the `desc` side. A defensible split is: `desc` owns what the fixture asserts and the
   arithmetic; `vacuity` owns the mechanism and its citations, and must stand alone because the
   sweep prints it without the `desc`. Under that split the three reasons' closing sentences
   ("…is the assertion; X is the live half, at melee 6 against the ungated 3") are the redundant
   copies. Not touched: `vacuity` reasons are inherited as settled.
2. **`vacuity` line citations have drifted and nothing checks them.**
   `focusMagicCreatedRangedNoLevelBonusCoM2`'s reason cites `stats_sequence.js:733/747/786/791/848/915-917`;
   the real lines are `737/751/790/794-795/852/919-921`, a uniform +4. The reviewer found the same
   in two more of the five: `rustEliminatesLargeShieldWarlord`'s reason cites `stats.js:1622` for
   the Large Shield clear, now `:1658`, and
   `sanctaBasilicaMagicImmunityStripsWeaknessWarlord`'s cites old positions for the curse lists and
   the finished-immunity logic. `PROVENANCE` citations are machine-checked; `vacuity` and `desc`
   citations are not, and the drift is repo-wide rather than anything F212 created.
3. `spiritLinkBlessNoBonusWarlord` was excluded from F212 by the item and stays untouched.

## 2026-08-30 — F131: the withdrawn ranged-mode tick is declared, and the Blaze of Glory distance fixture is re-aimed

**The item's mechanism was imprecise, and it mattered.** F131 said the affected presets "leave the
Ranged field empty". They do not. `updateTypeVisibility` (`ui_abilities.js`) gates `#rangedCheck`
on `hasConventionalRangedAttack(readUnitStats('a'))`, and `readUnitStats` returns the **derived**
record. Two of the four state a Ranged strength on the card and an effect under test then removes
it — Blaze of Glory moves Ranged onto Thrown, Mind Storm zeroes it.

**Four, not three.** Measured through the real page (`applyPreset` on every preset with
`rangedCheck: true`, 250 of 1126): `holyBonusNeedsRangedStrengthCoM` joined the three the item
names. It was filed earlier in this same run, which is why the item's count was short.

**The field is inert in the number and load-bearing in the counterfactual.** Removing
`rangedCheck`/`rangedDist` moved no measured number in any of the four. But hand the fixture the
value it says must not appear and the two answers separate:

| Fixture, counterfactual record | with the tick | without it |
|---|---|---|
| `holyBonusNeedsRangedStrengthCoM`, Ranged 2 | 2 | 0 |
| `supremeLightSkipsZeroedRangedCoM2`, net Ranged 2 | 2 | 0 |

So deleting the field would have left both fixtures green against the regression they exist to
catch. They keep the tick and declare `rangedModeWithdrawn: true` instead;
`focusMagicDoomGazeCoM` does the same, its `desc` having always described the fall-back to melee.
None of the three had a stat, an ability or an expectation touched, so the `vacuity` keep reasons
T2.07 and T2.16 settled still read true.

**Blaze of Glory can never be observed on this axis.** It empties the Ranged field
(`UnitCalc.CAS:1494-1500`) and no later step puts a conventional ranged attack back, so ranged mode
is always withdrawn and `distancePenaltyFor` answers 0 at `!input.rangedCheck` before it reads any
type. The fixture's counterfactual could not fire in either direction — vacuous, not merely weak.
`c:focusMagic` is the write that *is* observable: it retypes a live missile in place to the IsMagic
shot type with the strength intact, so the control is kept. Measured at range 6: **1.000** with
Focus Magic against **0.840** without, which is `distPenaltyCoM2_6` unchanged. That pair is the
re-aimed `focusMagicRetypeSkipsDistancePenaltyCoM2`. The comment above `distancePenaltyFor` named
`d:blazeOfGlory` as the write that separates finished type from permanent; corrected.

**The blast radius was the sweep, not the suite.** `tools/preset_vacuity_sweep.js` drives its
ablated variants through `applyPreset`, and an ablation can itself be what removes the ranged
attack — the first run after the halt landed died on `__vacuitySweepProbe__`. The exemption went
into the fixture first (`derivedFixture: true`) and the GPT review was right that this is a fixture
authorising itself past the boundary: `runTests` hands authored presets to the same function. It is
now `applyPreset(name, { origin })`, a caller statement over a closed set, with the sweep the one
caller that passes `'ablation-probe'`. `rangedModeWithdrawn` takes `true` or absence and halts on
anything else, so a truthy `'false'` cannot clear the finding it is supposed to state.

**Nothing moved.** `npm test` 130/130, `npm run provenance` 277/277, `node_unit_checks` 14646/0,
sweep 10 findings before and after with identical buckets, `derivation_equivalence` 52440
derivations.

`TESTS.md`'s presets entry had "103 of 1125 `desc` fields"; the corpus is 1126 and already was
before this item (F175/F189 added presets earlier in the run). Denominator corrected; the
numerator 103 was not recomputed, because the regex that produced it is not recorded anywhere.

## 2026-08-30 — F181: an unrecognised slot attack type halts, and it caught an F117 straggler

`buildSlotContext` (`Calculator/stats.js`) read the slot's token through three positive
`includes` predicates over `RANGED_TYPES`, `THROWN_TYPES` and `GAZE_TYPES`, so a token no
vocabulary defines answered `none` to all three and the slot derived with no attack in it.

**Scoping was measured, not reasoned.** A temporary census in `buildSlotContext` recorded every
value reaching `slot.type`, then two runs:

- Browser (every preset via `runTests()`, every roster unit on both sides in all five versions,
  every `<option>` of `#*RtbType` and `#*ModernRangedType`): **empty**. No `''`, `null`,
  `undefined` or stray token ever arrives from the page.
- Node (`tools/node_unit_checks.js`): exactly one offender, `'ranged'`, **1085 times**, from
  `tools/unit_checks/version_scope.js`.

So the legal "no attack" token is `'none'` alone. The item's open question — what a modern record
with no shared slot carries — has no separate answer: `sharedSlotRangedType` (`ui_card.js`) falls
through to the `#*RtbType` select whose default `<option>` is `none`, `modernAttackRecord`
(`ui_units.js`) seeds a typeless channel as `'none'`, and `predefinedUnitRtbType` (`ui_matrix.js`)
returns `'none'`. The blank the `ui_card.js` comment still describes was already closed by
`setSharedSlotRangedType`'s throw and the modern branch of the reader.

`SLOT_ATTACK_TYPES` in `data.js` is the union plus `none`; `version_scope.js` now reads its sweep
axis from it instead of re-deriving the same union, so the two cannot drift.

**The straggler.** `version_scope.js`'s ability-probe pair passed `rtbType: 'ranged'`, which names
nothing in any vocabulary. F117 corrected exactly this class in the token *list* above it — its
comment names `ranged`, `stoning`, `death` and `doom` — and missed this pair, so 1085 probes swept
a typeless slot. Now `'missile'`, pairing with the sibling `'thrown'` probe. The corrected axis
still passes: `node_unit_checks.js` reports the same 14646 assertions, all green.

**Nothing moved.** `tools/derivation_equivalence.js` before-vs-after: 0 differing cases of 52440.
`npm test` 130/130, `npm run provenance` 277/277, `tools/preset_vacuity_sweep.js` completed with 0
baseline disagreements (the sweep ablates ability flags only, never `rtbType`, so the halt cannot
reach its findings).

**Not a duplicate of the page layer.** `assertRestoredValuesAreOffered` (`ui_state.js`) and
`setSharedSlotRangedType` (`ui_card.js`) answer "is this a value the *control* offers" — a
version-agnostic option list that excludes `magic`/`magic_lightning`, which the computation must
accept. The new halt answers "is this a token the *derivation vocabulary* defines". Two questions,
two homes, the same split the existing `specialUnitAllowed` (page) / `specialUnitDef` (core) pair
already has.

**F161's `'stoning_gaze'` was already fixed** — `tools/unit_checks/backlog_checks.js:468` reads
`gaze_stoning`, and the token appears nowhere in the repo outside `TASKS.md`. It survives as the
literal handed to the new `tests/fail-loud-f113.spec.js` case, so the shape that hid it is now
pinned by the typo that exposed it.

**The review found two more of the same shape, both fixed.**

- `applyModernAttackFields` (`ui_units.js`) assigned the modern projectile straight to a
  `<select>`, so a token the control does not offer left it holding `''` and `modernAttackRecord`
  read that back as `'none'`. Reproduced: `{ ranged: { strength: 4, type: 'magic_i' } }` derived
  without throwing and without a ranged channel. That put the new halt out of reach of the exact
  producer the item was filed about — a fixture typo in a preset's `modernAttacks`. It now checks
  the token against the control's own option list and names the caller, which is the boundary
  `setSharedSlotRangedType` already held for the DOS shared slot one line earlier in `applyPreset`.
- The channel loop's drop test read `attack.type` before anything validated it, so
  `{ strength: 0, type: '' }` and a channel with no `type` were *filtered out* rather than
  rejected. The vocabulary check is now a named helper called from both the loop and
  `buildSlotContext`.

**Left open.** 68 comments across `Calculator/*.js` cite `SPEC.md`, a file that no longer exists;
the specification moved into `CLAUDE.md`. The new comment cites `CLAUDE.md`, so the file is now
mixed. `Reference docs/Attack-type predicate inventory.md` carries `stats.js` line numbers from
2026-08-20 that had already drifted before this change.

## 2026-08-30 — F196: the eight ids behind Mechanical Expert get names

The gate, re-read at `Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS:277-307`:

- Recipient gate `:278` is `GETSTAT(U,SCustomAttribute,1)<>1` — the **permanent** Mechanical flag.
- The scan `:280-302` walks `UNITONTILE` over `NMAXCOMBAT`, drops units whose `GETSTAT(UOT,SOwner,0)`
  is not `W`, and counts one when `GETHEAB(UOT,HAMechanicalMaster)>0` or `GETSTAT(UOT,STypeID,1)`
  is 52, 78, 110, 117, 144, 292, 357 or 363. Both reads are the **base** record.
- `:302-305` then writes `SToHit+20` and `SToDefend+10` on record 0, once, if `ENGINEERS>0`.

Names, cross-checked between `Unit rosters/Warlord mod unit data/UNITS.INI` (section index = STypeID;
[358] is Poxbearers, matching the Goblin Pox test at `:258`) and `Calculator/units_warlord.js`, which
race-prefixes the same records. The two agree:

| id | UNITS.INI `Name` (Race) | roster name |
|---|---|---|
| 52 | Engineers (1) | Beastmen Engineers |
| 78 | Combat Engineers (4) | Dwarf Combat Engineers |
| 110 | Engineers (8) | High Men Engineers |
| 117 | Engineers (9) | Klackon Engineers |
| 144 | Engineers (12) | Orc Engineers |
| 292 | Engineers (22) | Xuanyuan Engineers |
| 357 | Mechaniacs (25) | Goblin Mechaniacs |
| 363 | Clockwork Tinmen (15) | Clockwork Tinmen |

Five share the bare name "Engineers", so the tooltip carries the race word and folds the five into
one clause: "Beastmen, High Men, Klackon, Orc, or Xuanyuan Engineers". That is what made all eight
fit inside the style guide's 75-character lines without dropping any.

**Rebuild does not set the tick.** The first draft said a Rebuilt unit "takes the bonus but does not
itself set this". The reviewer caught the first half: for a **hero**, Rebuild writes
`SCustomAttribute` at record **0** (`UnitCalcPre.CAS:685`), while the recipient gate at
`UnitCalc.CAS:276` reads record **1** — so a Rebuilt hero gets nothing from the script. Only the
non-hero branch (`OLSpell.CAS:279`) writes record 1. The tooltip now claims only the presence half,
which holds for both: Rebuild changes no `STypeID` and grants no `HAMechanicalMaster`.

The calculator disagrees with the script here and it was left alone — see *Left open* below.

**Two things found while checking that the Mechanical flag itself is described** (item step 4). It is
user-visible: `abilities.js` `mechanical` is a checkbox with `match: 'Mechanical'`, auto-ticked from
the roster ability string. Its tooltip said Artificer grants "+1 melee/ranged/armor/resistance";
`CreateUnit.CAS:43` writes `GetStat(U,SResist,1)+2`. Corrected, along with the Magic Weapons half
(`:39`), and "To Defend" aligned to "To Block" (16 uses to 5 across the two def files).

Unfixed, and reported instead because it is outside F196: the `artificer` control's tooltip ends
"In-game helptext says +1 resistance; the script grants +2." This repo's
`Unit rosters/Warlord mod unit data/HELP.TXT:216` and `:6332` both say **+2**, and
`Reference docs/Source discrepancies.md:31` records the helptext as corrected in v1.5.12.6.2 — but
`:191` of that same doc still says the tooltip "notes the divergence". Two stale claims, one fact.

The `mechanical-expert-f196` suite (scaffolding) resolves the eight ids out of the live roster
and asserts each resolved name's words appear in the tooltip, so a roster rename fails there rather
than leaving the tooltip quietly wrong. `tools/derivation_equivalence.js`: byte-identical against a
worktree at the parent commit, 0 of 52,440.

**Left open.** `d:mechanicalExpert`'s gate is `when: u => !!u.mechanical` — the live flag — while
`UnitCalc.CAS:276` reads the permanent one. For non-heroes the two agree, because `cast:rebuild`
writes the permanent record. For heroes `b:rebuild` writes only record 0, so the calculator grants a
Rebuilt hero +20%/+10% that the script would not. Not fixed: it is a behaviour change, not a tooltip.
No fixture covers a Rebuilt hero either way.

## 2026-08-30 — F211: the Bless gate is right, the tooltip was wrong in three versions

F211 offered a fork: narrow the tooltip to Immolation, or establish the modern `effectiveDefense:bless`
gate is wrong and fix the code. The binary settles it for the gate.

`Combat.ResolutionHelpers.pas:197-200` — `EffectiveDefense`'s Bless term is
`EncBless and ismagic2 and (spellid > 0) and (SpellTable[spellid].Realm in [Chaos, Death])`.
`Combat.ApplyAttack.pas:446-457` is the only call site for a unit attack and passes the literal `0`
for `spellid` in every `at` case — melee, ranged, thrown, both breaths, all three gazes. So no unit
channel can satisfy `spellid > 0`, whatever `ismagic2` says (breath and gaze both set
`magicranged := True` and still get nothing). The only positive-`spellid` caller is
`Spells.DamageSpells.pas:169`, reached from `ApplyAttack`'s own `DamageSpell(du, SImmolation, ...)`.
The calculator's gate (`combat_effects.js`, `effectiveDefense:bless`) reproduces that clause term for
term, and `tests/defense-cap-bless-f32-f34.spec.js` ("F34 keeps Bless Defense spell-only in both
modern versions") already asserts it across all four unit channels.

So the tooltip was the outlier, and the change is tooltip text plus one code comment.
`tools/derivation_equivalence.js` output is byte-identical before and after (52,440 derivations).

Three corrections, not one:

- **CoM 2 / Warlord.** Old text promised breath, magical Chaos ranged, and thrown/physical ranged
  from Chaos/Death creatures. None of those reach the gate. What does: Immolation
  (`spellId: 99`) and Wall of Fire, which `combat.js` routes through the same `aDefForImm` channel
  (`combat.js:299`, `:441`). Both are `Realm=3` = Chaos in both `SPELLS.INI` files
  ([99] Immolation, [87] Wall of Fire; `Chaos = 3` at `Combat.ResolutionHelpers.pas:49`).
- **MoM 1.31 / 1.60.** The listed five channels are right against `dosDefenseForAttack`, but the
  list omitted Wall of Fire, which shares the `blessEligible: !isCoM1` immolation descriptor.
- **CoM 1.** Same omission on the exclusion side; the old "not to … any ranged attack" is now
  "not to melee, thrown, ranged, Immolation, or Wall of Fire".

The resistance half needed nothing: `buildResistanceContext` (`combat_phases.js`) puts Cause Fear,
Death Touch, Death Gaze, Destruction and Life Steal in the death-realm bucket and the Bless gate is
chaos-or-death, so the tooltip's five are exactly the set. Exorcise/Dispel Evil (life), Stoning
(nature) and Poison (null realm) correctly get nothing.

Also corrected: the `effectiveDefense:immunities` comment claimed `EncBless` is "keyed on
`SpellTable[spellid].Realm` in GetEffectiveResistance". It is keyed on `SpellTable[spellid].Realm`
in `EffectiveDefense` (`:197-200`) and on the caller's `realm` argument in `GetEffectiveResistance`
(`:125-126`). Two functions conflated; the comment now names both.

Left open, not touched:

- The `blessBreathBonus*` family (`MoM`, `CoM`, `CoM2`, `Warlord`) is misnamed: all four fixtures
  drive a **magical ranged** attack, not breath. `blessFireBreathDef*` are the actual breath cards.
  Same class as F214 (fixtures whose names claim something they do not run), but not in F214's list.
- `abilities.js:21` (Destruction) says "Chaos-realm resistance attempt". The binary agrees —
  `Combat.ApplyAttack.pas:521` passes `inferred_ChaosRealm` — but the calculator routes Destruction
  through the **death** bucket (`combat_phases.js`, `bResDeath`). Numerically inert in CoM2/Warlord
  (Bless, Magic Immunity and Resist Magic all treat chaos and death alike, and Resist Elements is
  nature-only), and Destruction does not fire in the DOS builds where MoM's elemental resistance arm
  would tell the two realms apart. Unfiled.

## 2026-08-30 — F197: Spirit Link's tooltip re-derived, not just renamed

The item was "the tooltip names Dispel Evil, which is MoM-only; the rider Warlord has is Exorcise".
That much is right — `AttackFlagsT` (`Reference docs/Caster binary/Combat.ApplyAttack.pas:98-104`)
declares `exorcise` and no Dispel Evil member, and `subgroup: 'Warlord only'` resolves to Warlord
alone (`ui_abilities.js:352`). But the rest of the old tooltip did not survive checking either.

Method: derive a Warlord unit with and without `spiritLink`, once per enchantment/ability def in
`ABILITY_DEFS + ENCHANTMENT_DEFS` plus the non-ability inputs, over eight base identities
(mundane-race normal, normal at each of five races, three fantastic realms), diffing every scalar
field. What actually moves:

- Gained while the b-write stands (`b:spiritLink` is the head of region `b`, everything below it
  reads a Fantastic unit): the fantastic-creature halves of Nature Link, Survival Instinct and
  Xenoveterinary; `b:nausea` suppressed (its gate is `!u.fantastic`); Chaos Embrace on a Chaos-race
  unit; Warp Reality's penalty escaped on a Chaos-race unit; a matching Spell Ward now bites; and
  the modern EncMagic Fantastic rule, which is what makes the attacks bypass Weapon Immunity.
- Lost or gained once `d:spiritLink` has cleared it (`e:*` and resolution): Exorcise cannot banish
  it, the level control opens (but not under Apotheosis — `levelEligible` excludes `destinyActive`,
  `stats.js:138-143`), Liability and Rust reach it, an enemy's Blood Lust doubles against it, and
  `e:leadershipAura` replaces `e:soulLinkerAura`.

The old tooltip's list "Node Aura, Darkness/True Light, Land Linking, Survival Instinct, Supreme
Light" was wrong on three of five. Node Aura (`stats.js:554-558`), Darkness and True Light
(`:676`, `:705`) and Supreme Light (`combat_abilities.js:290-306`) gate on the unit's **realm**,
and Spirit Link writes `fantastic` only — the realm is untouched, so none of them moves either way.
For a mundane-race unit the b-write does make the realm read `arcane` (Q28's path through
`legacyUnitTypeFromLiveRecord`), but the Node aura control offers only chaos/nature/sorcery, so
still nothing moves. Supreme Light's `def` does move by +1 for a Life-race unit — that is
`floor(res/3)` reading the +2 Resistance, not the flag. Same for Pneuma Field's `trunc(res/2)`.

"Grants no enemy Bless bonus" is not a modelled effect at all: the modern
`effectiveDefense:bless` step needs `spellId > 0` with a chaos/death realm
(`combat_effects.js:448-451`) and every modern unit-attack descriptor passes `spellId: 0`
(`:652`, `:661`, `:687`, `:699`), while the resistance arm keys on the rider's realm, not the
attacker's. Nothing about the attacker's Fantastic status can reach Bless in Warlord. That is
F211's evidence; the `bless` tooltip and `spiritLinkBlessNoBonusWarlord` were left alone.

The new text states the rule ("anything read in between / afterwards") rather than a closed list,
because the list is not closable: every gate that reads the running identity between the two
writes is a member, and two of the candidates (`unitIsChaos`, Spell Ward's live-Fantastic term)
are exactly what Q31 and F195 have not settled.

Left open, found while doing this and **not** fixed:

- **The Spirit Link helptext promises Sapiens, the script does not write it.** `HELP.TXT:4538` says
  "gains Sapiens and sentience"; `UnitCalcPre.CAS:28-30` sets `AFantastic` and nothing else. Under
  *Source routing* the script wins, so the tooltip says nothing about it — but if it were granted,
  the `NOTSAPIENS` gate (`UnitCalcPre.CAS:1062-1064`) would re-open Radio, Xenopsychology,
  Ballistics Training and Bombs & Grenades for a base-Fantastic unit, which is a real difference.
- **The Node aura control's own tooltip says "Fantastic units of the node's realm"**
  (`index.html:85`) but `nodeAuraActive` (`stats.js:554-558`) tests the realm alone, so a
  `normal_nature` unit takes the aura. One of the two is wrong; not read further.
- `Reference docs/Version gating census.md:297-304` still says Warlord's Spirit Link Bless
  behaviour is "covered" by `spiritLinkBlessNoBonusWarlord`. It is not — see the Bless paragraph
  above. F211/the fixture re-aim own it.

## 2026-08-30 — F206: Blaze of Glory makes its Wall Crusher grant

`d:blazeOfGlory` now writes `u.wallCrusher = true` as the first of the block's three ability
writes, matching `UnitCalc.CAS:1503` ahead of `:1504` (Armor Piercing) and `:1505` (First Strike).
The item text says the Wall Crusher write sits *between* those two; it does not, it sits before
both.

No provenance change was needed. `PROVENANCE[blazeOfGlory]` cites
`UnitCalc.CAS@span:16:6cabb4119ac66a1204ea795e`; recomputing the sha256-prefix index the way
`tools/provenance_audit.js` builds it resolves that uniquely to lines 1490-1505, so `:1503` was
already inside the reviewed span. The reviewer re-derived the same range independently.

### The open question: does Wall Crusher deserve a resolver consequence

Nothing in `Calculator/` reads the finished `wallCrusher` flag — the only occurrences are the two
writes (`b:bombsGrenades`, now `d:blazeOfGlory`), the `POSITIONED_GRANT_WRITES` entry and the
Marionette Chaos-ascension display label. The roster strings "Wall Crusher" in `units_com2.js`
(15) and `units_warlord.js` (34) are never decoded into an ability either: `abilities.js` has no
definition for it, and roster parsing only consumes definitions.

But it is **not** out of scope, and calling it a dead field would be wrong. In CoM2/Warlord the
engine's consequence lands inside one mouse click:

- `Combat.PerformAttacks.pas:91-92` (`PerformRangedAttack`) and `:146-147` (`PerformMeleeAttack`)
  call `CrushWall(au)` and then `destroywall(BaseUnits[du].cox, BaseUnits[du].coy)` **before** any
  `ApplyAttack` in that call.
- `CrushWall` requires the calculated Wall Crusher flag and rejects an attacker whose owner is the
  combat defender owner (`Combat.AttackAndWallHelpers.pas:204`).
- `destroywall` turns wall state 1 (intact) into state 2 (broken) for the slot the defender's
  coordinates map to (`:326`), and `Combat.CallClosure.R5.2i.audit.md:100` records that this
  applies "before the attack later queries the wall state for extra Defense".
- The calculator reads exactly that value at `combat_effects.js:722-723` and `:1071-1077`, from a
  per-side `cityWalls` input of `'none' | '1' | '3'`.

So a Wall-Crusher attacker should see an intact defender's +3 drop to +1 for the rest of the click.
What blocks a one-line fix is that `destroywall` acts on the wall slot the defender's *coordinates*
select: a defender standing on an intact segment loses the bonus, a defender in the inner area
keeps +3 with no segment to break. The calculator's City Walls input conflates both (`index.html`
documents the option as "Inside"), so implementing this needs either a new "on an intact wall
segment" input or an approximation the user approves. Left as follow-on; F206 asked only for the
positioned write.

### Test mechanism

Presets assert `dmgToA`/`dmgToB` only, so an inert flag cannot be asserted by one. The grant is
asserted in `tools/unit_checks/warlord_abilities.js`, beside the existing
`assertEqual(bombs.abilities.wallCrusher, true, …)` for the identical `b:bombsGrenades` grant, plus
a hero negative. 14,643 -> 14,646 assertions.

`tools/derivation_equivalence.js`: 102 of 52,440 derivations move, all `com2_warlord_1.5.12.7`, and
the only field that changes is `abilities.wallCrusher` undefined -> true. No number moved.
`tools/preset_vacuity_sweep.js --only blazeOfGlory`: 13 presets swept, 0 findings, so no `vacuity`
declaration was needed.

Tooltip: "Not modeled: ammo loss, Wall Crusher." became "Grants Armor Piercing and Wall Crusher,
and loses First Strike. / Not modeled: ammo loss, wall breaking." The reviewer was right that
naming the grant without that disclosure over-promises against the *modelled effect* contract.
The sibling `explosive` tooltip still says "plus Wall Crusher" with no disclosure and `breakthrough`
still says "Not modeled: Wall Crusher" — three phrasings for one flag, left alone as outside F206.

## 2026-08-30 — F190: Warp Reality's Immolation To Hit arm goes, and the flat 30% is sourced

`deriveUnitStats` set `toHitImmolation = 0.3` and then re-charged Warp Reality's -20% against it,
two lines under its own comment saying Immolation ignores all modifiers. Verified against the
sources rather than the item text:

- Melee Immolation is delivered by `DamageSpell` — `Combat.ApplyAttack.pas:378-383`, with
  `SImmolation = 99` at `:83`.
- `DamageSpell`'s per-attack roll is
  `dam := AttackRoll(str, SpellTable[sp].hitchance) - DefenseRoll(def, Units[u].defendchance)` at
  `$005C1696..$005C16FF` (`Spells.DamageSpells.pas:197-198`). The attack half reads the *spell
  table*; only the defense half reads a unit field. No unit-side To Hit writer can reach it.
- Spell 99 sets no `HitChance` in either `spells.ini` (base `:1899-1916`, Warlord `:2218-2235`),
  and the file's own key list gives the default: "HitChance - chance to hit, defaults to 30%"
  (base `:332`, Warlord `:614`). Warlord's copy sets `HitChance` on ~20 other spells, so the
  absence on 99 is a choice, not an unused key.

Warp Reality's own write is the unit's hitchance — `Dec(U.hitchance,20)` at
`$005A3E33..$005A3ED0`, `bu->tohit -= 2` at 131:0x9079D and com1:0x90502 (the addresses the item
text and `stats_sequence.js` give, 131:0x9077A and com1:0x904DF, are the *gate*, not the write;
that is what those comments claim, so nothing there is wrong) — and that half is untouched, still
on `PROVENANCE[warpReality]` in `stats_sequence.js`.

**The user ruled** delete the arm and file the DOS half as its own item. Three dead values went
with it: `unitIsChaosAtWarpReality`, the `'c:warpReality'` identity sample (the arm was its only
reader, so `identitySamples` is now `c:chaosSurge` alone), and the F184 `LANDED_CORRECTIONS` row
naming the arm. The identity-projection agreement check moved two lines up, to sit directly under
`const statUnit`; that is only so the cross-boundary scanner attributes it to a symbol that means
something, and the two `modernEncMagic*` bindings it displaced moved below it (they are first read
~400 lines later).

`tools/derivation_equivalence.js`: 1816 of 52440 derivations move, all five versions, and the only
field that changes is `toHitImmolation` 0.1 -> 0.3.

`warpRealityChaosExemptAtBlockImmolationWarlord` was dropped, which is what its own T2 vacuity
declaration said should happen if the arm went. Its positional claim survives in
`warpRealityChaosExemptAtBlockWarlord`, which asserts the *unit* To Hit half. In its place,
`warpRealityDoesNotReachImmolationWarlord` pins the new value: a non-Chaos Warlord attacker with
no melee strength, Warp Reality charged in full, Immolation 10 at 30% -> 3.0 (the arm gave 1.0).
It is ablation-inert on `combat.warpReality` by design and declares that.
`warpRealityDoesNotReachImmolationMoM` pins the DOS half: 1 atk at 30%->10% = 0.1 plus Immolation 4
at an unmoved 30% = 1.2, total 1.3 (the arm gave 0.5). Both of its candidates are ablation-live, so
it needs no declaration. `tools/preset_vacuity_sweep.js --only warpReality` reports 0 findings over
all ten.

**The DOS half turned out to be already answered, and no item was filed.** The item text called
`BU_ProcessAttack`'s Immolation delivery an unreconstructed overlay, and it is not. `combat.c:4080`
calls `overlay_0388_0039(SPELL_FIREBALL, ...)` at `:4355`/`:4364`/`:4382`, and `0388:0039` resolves
to `0x87036`, which `R6.version-differences.md:286` lists as a reconstructed spell-damage builder
and which `combat.c:2596` holds under the name `Apply_Battle_Unit_Damage_From_Spell` — same file,
same signature, declared as an `extern` far stub at `:330` only because the call crosses an overlay
boundary. Its per-attack roll is `CMB_AttackRoll(attack_strength, 0)` at 131:0x87239, marked
identical in CP 1.60 and CoM 1. The to-hit argument is a literal zero; the attacker's `bu->tohit`
is neither passed nor read, and Wall of Fire shares the routine and the literal. So the flat 30% is
sourced in all five versions, not three, and there is nothing left to reconstruct. Codex found this
in the Method A review round, against a premise I had taken from the item text without checking.
The user had pre-approved filing one TASKS row for the DOS question; the row was written, then
withdrawn when the premise failed. `Calculator/stats.js` now carries the DOS citation beside the
modern one.

The Warp Reality tooltip (`index.html:63`) was checked and needed nothing: it promises
"-20% To Hit (melee, ranged, thrown, breath)" and never mentioned Immolation.

## 2026-08-30 — F189: Night Goblins take a special-unit key, and the Poor Vision gate reads it

The Warlord Eternal Night gate at `UnitCalcPre.CAS:1340-1344` has four terms. F186 landed the
realm and Undead-flag terms; the template term `(GetStat(U,STypeID,1)<>356)` at `:1341` was
unimplemented, so Warlord template 356 — Goblin Night Goblins, Missile 5 — took a -2 the block
exempts it from.

Verified against the sources rather than the item text: the span at `UnitCalcPre.CAS:1337-1346` is
the one the step's existing `PROVENANCE[eternalNight:poorVision]` citation already covers, so no
citation moved. `Scripts.TXT:266` fixes the record argument — "if B=0, it checks the current stats
and abilities, if B=1 it checks the base unit" — so the template term is a permanent read while
the realm term beside it is positional. `Calculator/units_warlord.js` confirms 356 is
`Goblin Night Goblins`, 8 figures, Missile strength 5, `to_hit` 5.

**The user ruled** that a template-id exception belongs in `SPECIAL_UNIT_DEFS`
(`Calculator/stats_identity.js`) rather than as a bare `templateId === 356` read at the gate, on
the ground that every template-id exception should live in one table, and accepted that the key
becomes user-visible in the `Special unit` selector. Implemented as `nightGoblins` /
"Night Goblins" / `versions: ['com2_warlord']`, with the roster arm in `specialUnitForRoster`.

The read is permanent by construction, not by position: `identity.specialUnit` is set once at
identity construction and no conversion writes it, so nothing in region `c` can defeat the
exemption — the distinction F175 turned on one gate over.

Presets: `eternalNightNightGoblinsExemptWarlord` (roster attacker, 8 x 5 = 40 dice at 30+5 = 35%
against defense 0 = 14.000) and its control `eternalNightGoblinBowmenNotExemptWarlord` (Goblin
Bowmen, template 348, penalised to strength 1, 8 dice = 2.800). Both defenders carry Poison
Immunity: the Night Goblins record also has `Poison Touch=1`, which added exactly 8 guaranteed
points and confounded the number under test — the first measurement came back 22.000, not 14.000.

**Noted, not fixed.** A comment in `Calculator/stats.js` referred to `identityAtPoorVision`, a
symbol that does not exist; it names the block this change edits, so it was repointed at
`warlordEternalNightActive` in the same pass.

Left open: the table's stated test ("a template earns a key only where the version's *engine*
makes the exception") covers this key, but it is the first whose engine site is a negative term
inside another effect's gate rather than a block of its own. Recorded in the comment above
`specialUnitForRoster`; no contract change proposed.

**Template 356 has four engine sites in Warlord, not one.** `UnitCalcPre.CAS:1341` is F189's.
`UnitCalc.CAS:359-368` is a second, **unmodelled** block: "Night Goblin gain bonus from Darkness or
Eternal Night", `+10` To Hit and `+10` To Defend when `ETERNALNIGHTCOUNT>0` or either Darkness
combat global is up — also a `GetStat(U,STypeID,1)` permanent read. The other two are display only:
`DisAbil.CAS:481` prints the ability line "Night Vision" for the unit, `DisAbil.CAS:1287` mirrors
the Poor Vision gate for its own line, and `DisAbil.CAS:3420` prints the unit name "Night Goblins",
which is where the key's label comes from. So the item's framing — "a roster exemption with no
other engine consequence" — is not what the scripts show, which strengthens rather than weakens the
ruling to give it a key. The unmodelled `+10/+10` block is named in
`eternalNightNightGoblinsExemptWarlord`'s `desc`: it is why that fixture's 14.000 becomes 18.000
once the block lands. Not filed; needs the user's approval to become a TASKS item.

## 2026-08-30 — F175: the two Warlord hero exclusions go

Both gates now carry their block's own test and nothing else.

- `b:nausea` (`Calculator/stats_sequence.js:502`): `isNormalUnitType(unitTypeAt(u))` →
  `!u.fantastic`. The branch is `IF FANTASTIC(U)` at `UnitCalcPre.CAS:1123` and the −10% To Hit /
  −10% To Defend pair is the **ELSE** arm at :1125-1128, read at that block's own position, so it
  reaches every unit not sent to `SETCOMBATENCHANTMENTFLAG(U,EncCreatureBinding,…)`.
- `wofDefenderBonusActive` (`Calculator/stats.js:868`): the `!isHero` term dropped, leaving
  `!permanentFantastic`. The block's only skip is `IF (BASEFANTASTIC(U)>0)` at
  `UnitCalcPre.CAS:1638`.

The two Fantastic tests stay distinct on purpose: `FANTASTIC(U)` is the calculated record and
`BASEFANTASTIC(U)` the permanent one, so Spirit Link clearing live Fantastic still does not confer
the garrison bonus and Raise Dead still does not withdraw it.

`unitTypeAt` fell out of `stats_sequence.js` entirely with the nausea rewrite, so it left that
file's destructure and the ctx object in `stats.js`; it is still read five times inside `stats.js`.

Measured with `tools/derivation_equivalence.js` before/after: **64 of 52440 derivations moved**, all
`com2_warlord_1.5.12.7`, all `id:hero` — 9 solo `nausea` cases, 9 solo `wallOfFireBoost` cases, 46
combination cases. The item recorded 64 of 52575 on 2026-08-25; the moved count is identical and the
case total drifted because the control surface changed since it was filed.

Two presets are the assertion, one per site: `nauseaReachesHeroWarlord`
(`presets_warlord_effects.js`, 0.100 where the old gate gave 0) and
`wallOfFireGarrisonReachesHeroWarlord` (`presets_fire_and_blessings.js`, 6.000 where the old gate
gave 5.000). Each declares `vacuity` for its own `unitType=hero` candidate, because the sweep
ablates hero → normal and *that inertness is the claim*: the blocks are asserted to answer the two
identities alike, so no ablation between them can move a number. Sweep after: 1123 swept, no finding
names either preset, no `stale-declaration`.

The `wallOfFireBoost` tooltip said "Defending regular units" / "Applies to normal units only" and
was rewritten — that wording came from `HELP.TXT:2761`, prose the script outranks. The `nausea`
tooltip already promised only "Does not affect fantastic creatures or units with Magic Immunity",
which the change makes exactly true rather than merely incomplete.

## 2026-08-30 — `longRangeMidRange` deleted, T2 closed

Settled as **delete** and executed, which was the last of the 389 without a verdict. Removed from
`presets_ranged_and_haste.js`, from the *Ranged* group in `test_tree.js:62`, and named-and-corrected
in `longRangeClose`'s `vacuity` reason. Sweep after: 1121 swept, `baselineMismatches` empty, 0 stale,
10 open findings whose keys are exactly the ten remaining adjudicated `re-aim`/`delete`. `npm test`
green, 129 tests.

**The recorded reason was half wrong and the redundancy was re-derived before deleting.** The
original entry said "the mom_1.31 ladder at distance 5 is already pinned by `rangedMissileBasic`" —
that fixture is at distance **9**. What pins the −10 step is `distPenaltyMoM3` at distance 3;
`floor(3/3)`, `floor(4/3)` and `floor(5/3)` are all 1 and mom_1.31 and mom_cp share the `else` branch
of `distancePenalty` (`combat_abilities.js:427-439`). Mutations worked through before deleting, and
which fixture catches each:

| Mutation of `distancePenalty` | Caught by |
|---|---|
| cap written flat, `if (longRange) penalty = -10` | `longRangeClose` only |
| cap removed, or `longRange` ignored | `longRangeMissile` |
| cap applied unconditionally, or `longRange` always true | `rangedMissileBasic` |
| divisor `/3` → `/2` or `round` | `longRangeClose`, `rangedMissileBasic` |
| divisor `/3` → `/4`, or the com2 branch taken | `rangedMissileBasic` |
| `floor(d/3)` → `floor((d-1)/3)` | `distPenaltyMoM3`, `rangedMissileBasic` |

None is caught only by `longRangeMidRange`. At distance 5 the penalty is exactly −10, so the cap's
guard is false and the fixture sits in the one spot where neither the ladder nor the cap can move it
without a sibling moving first. That is why it was inert under ablation and why it is safe to drop.

The lesson worth keeping is not about this fixture: **a delete verdict whose justification was
"enumerated by hand, not measured" is a lead, not a warrant.** Re-deriving it took ten minutes and
found the cited sibling was the wrong one.

## 2026-08-30 — T2.11–T2.23 adjudicated: 195 of 202 kept, seven verdicts open

Priority rows 1–13, the remaining four preset files. The 23 slices sum to exactly 389, so there was
no balance outside them and the close-out was verification rather than more adjudication. Final
sweep: 1122 swept, `baselineMismatches` empty, **0 stale declarations** across the 258 new keys, 11
findings open — precisely the seven below plus the four from the earlier round. `presets.spec.js`
passes in 36.4 s.

T2 did not close on this run: `longRangeMidRange` was recorded as "re-aim/delete", which is not a
verdict, so one of the 389 was still unsettled. The Method A review caught that; I had called the
item done. Settled as `delete` and closed the same day — see the entry above.

The review also sharpened the completeness test, which is worth keeping because the obvious version
is wrong. `378 + 11 = 389` is not sufficient on its own: the item allows the flagged set to shift, so
a newly flagged preset outside the original slices could replace one that stopped flagging and leave
the sum unchanged. What actually proves it is comparing the sweep's finding **keys** against the
recorded open list, plus the stale-declaration count. Both hold here.

378 fixtures now carry a `vacuity` block. 906 insertions, 0 deletions, and **no file outside the four
preset fixtures was touched** — `test_tree.js` included. The declarations are inert data on a path
that already existed, which is why every expectation still holds.

### The seven verdicts that are not `keep`

Left undeclared on purpose, so the sweep keeps reporting them. Each is a lead to re-verify, not a
ruling.

- **`focusMagicDoomGazeRangedBranchCoM2`** (delete). Its attacker block is identical to
  `focusMagicDoomGazeCoM2`'s; the only defender differences are `def:0`, which is the default
  (`data.js:102-104`), and `res:50`, which nothing on the magic-ranged path reads because the gaze
  phase is `!isRanged && aGazeActiveP` (`combat.js:296`). Both expect 3.000 by the same route.
  **Caveat for whoever acts on it:** it is the CoM2 Focus Magic group's entry (`test_tree.js:516`)
  while its twin sits in the version-difference pair (`:1182`), so deleting it leaves that group
  without the fact unless the twin is also listed there.
- **`spiritLinkBlessNoBonusWarlord`** (re-aim). Its `desc` states a number the engine cannot
  produce: "10.000 vs 3.0 with Bless's +7". Modern Bless needs `magicImmunityEligible && spellId > 0`
  with a chaos/death realm (`combat_effects.js:448`), and every modern unit-attack channel passes
  `spellId: 0` — melee `:652`, ranged `:661`, thrown `:687`, gaze `:699`. Immolation is the one
  modern channel that reaches the gate (`:707-715`), and Spirit Link does not participate there
  either. `blessBreathBonusWarlord` already pins the broader behaviour. Evidence is filed as F211.
- **`missileImmunityArmorPiercing`** (re-aim). Claims an ordering — AP halves first, then MI raises
  to 50 — that the card cannot witness: three shots against either def 50 or def 25 are all blocked,
  so every cell of the 2×2 ablation is 0.000. `fireImmunityAfterArmorPiercing` in the same file has
  the shape that works (large shot strength, deep pool).
- **`lavaSmelterFlameBladeWarlord`** (re-aim, as a rename). The key names `flameBlade`; the fixture
  configures `lavaSmelterFieryBlade`. Not a tokenisation artefact — `flameBlade` and
  `flameBladeWarlord` are separate live ability keys (`enchantments.js:34`, `:163`), so the key names
  a real feature the fixture does not contain. The claim itself is sound and distinct from
  `fieryBladeMeleeWarlord`. The key also appears at `test_tree.js:628`.
- **`supremeLightCasterRangedCoM2`** (re-aim, argued). The shot is type `magic`, so
  `isMagicalRangedType` returns true at `combat_abilities.js:301` and short-circuits before the
  Caster arm at `:304`. The Caster flag decides nothing; the fixture measures the magical-ranged arm,
  which `supremeLightSkipsZeroedRangedCoM2` already depends on.
- **`goodMoonSkipsDestinyPermanentFantasticCoM2`** (re-aim, measured). At base melee 1, Destiny's
  doubling and Good Moon's `if (u.atk > 0) u.atk += 1` (`stats_sequence.js:1260`) both land on 2, so
  the fixture would still pass with its own `destiny` term deleted. Base melee 3 separates them
  (Destiny 6, Destiny-free Good Moon 4) with the same claim.
- **`focusMagicConvertsThrownCoM2`** (re-aim, measured). Every configured feature is inert: without
  Focus Magic the unaltered Thrown 5 still reaches the defender for 5.0, and Missile Immunity is
  gated on `ctx.isMissile` (`combat_effects.js:470`), which the Thrown descriptor (`:684-696`) never
  supplies. `focusMagicConvertsMissileCoM2` is the discriminating shape of the same claim.

### Where the review defects were, and where they were not

27 defects across 11 of the 13 subtasks (T2.14 and T2.20 came back clean). **Not one was in a verdict
or a declaration key** — every single one was prose claiming more than the line it cited proved. That
matters more than the count: the arithmetic was right throughout, and what needed policing was the
justification a later agent inherits as settled.

By shape, largest first: 8 wrong-line (citing the `statStep({...})` / `attackSpecificStep(...)`
opening for the assignment inside it, or the neighbouring arm of a multi-way branch); 8 citation
narrower than the claim; 3 attributing a gate to a `.CAS` script that lacks it; 2 under-scoped
absolutes; 2 false corpus claims; 2 overstated equivalences ("verbatim" where ablation *assigns*
`unitType: 'normal'` and the sibling *omits* the field); 1 incomplete sibling inventory; 1 false
counterfactual.

Three reviewers independently converged on one methodological correction worth keeping: **absence of
`every-feature-inert` proves only that *some* candidate is live, not which one.** It identifies a
specific candidate only when the preset has exactly one candidate, or when every other candidate is
named and reported inert. Every use in the landed work satisfies that, but the unqualified rule is
wrong and had begun to propagate.

### Two traps for the next round

- **A sweep can leave a server on 8080 and make the next test run a silent no-op.**
  `preset_vacuity_sweep.js` starts its own server via `startServer()` and does not always tear it
  down. `npx playwright test` then fails with "port already used" and **exits 0 without running a
  single test**. This happened here and read as green from the exit code alone. Check the output, not
  the status.
- **`tools/siblings.js` does not exist.** The 2026-08-30 T2.01–T2.10 entry cites it as the tool that
  answers "does any sibling differ only in X" — the exact claim that round's review caught three
  agents getting wrong. Nothing in the repo provides it. Every sibling claim in this round was
  enumerated by hand.

### Filed from this run

F211–F216, each found by reading a fixture against the code rather than by the sweep, each verified
against source, none making a test red: the Bless tooltip promising a gate-excluded effect; five
preset `desc` fields stating a wrong number or cause; the Warlord race-building race/hero terms no
script contains; two `CoM2`-named fixtures resolving to `com_6.08`; three effects asserted only by
absence claims in a version; and the degenerate Land Linking version-difference subgroup.

## 2026-08-30 — T2.01–T2.10 adjudicated: 183 of 187 kept, four verdicts open

Priority rows 1–3 of `TASKS.md`: the 78 flagged presets in `presets_ranged_and_haste.js`, the 51
in `presets_curses_and_undead.js`, the 58 in `presets_fire_and_blessings.js`. The re-run before
starting reproduced 389 flagged of 1122 with `baselineMismatches: 0` and the same per-file counts
the task table records, so the slice bounds held and no re-partition was needed.

`looksNegative` is gone. What replaced it is a `vacuity` map on the fixture, keyed by the sweep's
own finding — a preset-level bucket name or an inert candidate's id — with the adjudicator's reason
as the value. The schema and its two fail-loud directions live in the tool's own header comment
(`tools/preset_vacuity_sweep.js`), which is the single home for them; do not restate it elsewhere.
The stale-declaration arm caught two of my own mis-keyed entries before the file was committed,
which is the only evidence I have that it works as intended beyond the deliberate probe.

### Method A review, and the four defects it found

Run 2026-08-30 with `codex exec -s read-only -C <repo> -o <out.md> "<prompt>" </dev/null`
(gpt-5.6-sol, high effort, session 01a051ce-c5c3-7973-b185-0ccd48527d85). Reviewing agent was GPT
because the implementing agent was Claude. All four findings were verified against the code and
applied.

1. `declarationKeyFor` stripped the reason prefix off every candidate-level bucket, so one
   declaration cleared all four. Narrowed: `named-feature-inert` and `version-dead` are still
   cleared by the bare candidate id, `roster-shadowed` and `hp-cap-hides` only in full. Both of
   the latter are empty across all 1122 presets today, so this moved nothing and closes the hole
   before a fixture changes shape.
2. `rangedBoulderBasic` claimed to be the only fixture holding boulder inside the ranged-type gate.
   `longRangeBoulder` does too, and would also catch the arm being dropped.
3. `guidingBeaconExcludesThrownCoM` and 4. `immolationAtkZeroNoFire` each claimed a one-value
   sibling. Neither has one - `siblings.js` reports none for either, and it had been run over both
   during the work. Writing "differs only there" without checking the tool that answers it is the
   failure mode to watch: the claim is a proof, and asserting it without the evidence is worse than
   omitting it, because a `vacuity` reason is inherited as settled.

Not covered by the review: it sampled the 183 declarations rather than sweeping them, so "no
wrongly-cleared presets" is weaker evidence than its line-citation check, which was exhaustive. Its
claim that all 183 maps "loaded successfully" is unverified - it was told not to run the sweep.

### The four verdicts that are not `keep`

Left undeclared on purpose, so the sweep keeps reporting them: a `re-aim` or `delete` verdict has
not cleared anything.

- **`longRangeMidRange`** (**delete — settled and executed 2026-08-30**, see that day's later entry).
  Every mis-implementation of the Long Range cap it catches is also caught by `longRangeMissile` or
  `longRangeClose`. Enumerated by hand against `distancePenalty`, not measured. The other half of
  this reason was wrong: it said "the mom_1.31 ladder at distance 5 is already pinned by
  `rangedMissileBasic`", but that fixture sits at distance **9**, not 5. What actually pins the −10
  step is `distPenaltyMoM3` at distance 3 — `floor(3/3)`, `floor(4/3)` and `floor(5/3)` are all 1,
  and mom_1.31 and mom_cp share the same `else` branch of `distancePenalty`. Conclusion unchanged,
  premise corrected.
- **`hasteMagicRangedDoublesForCaster`** (re-aim). Its named feature is inert because nothing on the
  MoM path reads it: the repeat gate is `momHeroManaRanged` (`Calculator/combat.js:1225`), which
  keys on hero-ness alone, and `caster` is read only by `supremeLightActiveForUnit`
  (`combat_abilities.js:297,304`), which returns early for non-CoM versions. **That modelling is
  declared** — SPEC, *Deliberate deviations*, "MoM 1.31's hero magical-ranged repeat is modelled as
  the common case", because the real gate reads an unrelated battle-unit slot and can flip either
  way. So the verdict is about the fixture, not the model: it asserts a Caster condition the
  calculator deliberately does not test, and passes with `caster` removed. An earlier draft of this
  entry called it an F180-adjacent modelling gap; that was wrong, and the claim was mine rather than
  the sweep's. The only residue is the tooltip (`Calculator/abilities.js:26`), whose MoM line
  describes an effect that is not modelled, against SPEC's rule that a tooltip describes the
  *modelled* effect.
- **`blackSleepIncomingRanged`** (re-aim). Measured, not argued: as authored, ablating Black Sleep
  leaves 9. Drop `toHitRtbMod:70` and it moves 9 → 2.7. The fixture sets the to-hit to 100% and the
  defender's Defense to 0, which are the only two things doom-style exact damage would show
  against, so it demonstrates nothing. `blackSleepIncomingMelee` and `blackSleepIgnoresDef` each
  keep one of the two discriminators and are fine.
- **`weaknessBoulderNotAffected`** (delete). Byte-identical to `weaknessBoulderNotAffectedMoM` once
  `desc` and `version` are stripped, and both resolve to mom_1.31 — the first through the
  "Artificial MoM 1.31 tests" group version, the second through its own `version:`. The
  version-differences copy is the one with a job, against `weaknessBoulderPenaltyCoM`.

### `warpDarknessOrderMoM` cannot do both its jobs, and no verdict fixes that

Declared `keep` — its version claim is live — but the mechanism its `desc` states is unobservable
on this card. Measured at mom_1.31: atk 4 gives 2 with Darkness and 2 without; atk 5 gives 3 and 2.
So Darkness does reach a MoM Death creature and Warp does halve it afterwards. But `floor((n+1)/2)`
and `floor(n/2)` differ only for odd `n`, while the contrast against `warpDarknessOrderCoM`
(`floor(n/2)+1`) exists only for even `n` — at atk 5 both versions measure 3. Pinning the
"Darkness is inside the halving" claim needs a third preset at an odd melee.

### Version coverage gaps the `version-dead` flag surfaced

Each of these is a key whose only presets in that version are absence claims, so the version has no
positive assertion for it at all. Reported by the sweep, confirmed by counting the population:

| Key | Version | Presets configuring it |
|---|---|---|
| `chaosSurge` | mom_cp_1.60.00 | 1, an ordering exclusion |
| `illusion` | mom_cp_1.60.00 | 1 |
| `prayer` | mom_cp_1.60.00 | 1 |
| `weaponImmunity` | com_6.08 | 2, both absence claims |
| `magicImmunity` | com_6.08 | 1 |
| `supremeLight` | com2_warlord_1.5.12.7 | 1 |
| `undead` | com2_1.05.11 | 3, all absence or override claims |

The `undead` row is the one that is probably correct rather than a gap: CoM v5.45 removed the
Poison Immunity grant, and CoM2 undead may confer nothing else the calculator models.

### Two shapes that account for most of the 183 keeps

Neither is a defect, and both were repeated often enough to be worth naming.

1. **The extractor cannot reach the discriminator.** `candidates()` enumerates abilities, seven
   unit fields, four identity fields and the top-level combat toggles. It never reaches `rtbType`,
   `rangedDist`, `rtb`, `atk`/`def`/`res`/`figs`, `modernAttacks`, or anything behind
   `aUnitName`/`bUnitName`. Every `no-ablatable-feature` in these three files was this.
2. **`containsRun` is order-sensitive.** `stoningMultiFig` and
   `hiddenGazeStoningKillsPerDefenderFigure` both name their feature and both report
   `name-binds-nothing`, because the tokeniser looks for `stoning touch` / `stoning gaze` as a
   contiguous run and the keys say `stoning multi fig` / `gaze stoning`.

A third, narrower one worth recording: `combinedStoningDeathGaze` and `doomGazeChaosSpawn` report
`every-feature-inert` because `dosGazeAbilityValues` (`combat_special_attacks.js:210-211`) derives
`stoningGaze` and `deathGaze` from one shared modifier, so the two fixture entries are two views of
one byte and one-at-a-time ablation cannot move either. `--interactions` reports the pair as
non-additive, which is the measurement that separates this from real inertness.

## 2026-08-29 — Preset vacuity: sweep re-run, and why the polarity regex has to go

Context: evaluating the deprecated backlog against the rebuilt `SPEC.md` before migration. The
preset-vacuity programme (backlog F61, F68–F79) turned out to rest on rules with no surviving
home, so the sweep was re-run to get current numbers.

Reproduce with `node tools/preset_vacuity_sweep.js --out report.json`. Takes several minutes and
drives a real browser. The JSON report from this run lived in a session scratchpad and is gone;
everything below is reproducible from that command.

### Sweep run

1122 presets swept, **`baselineMismatches: 0`** — every preset reproduced its expected value
before ablation, so the suite is green underneath and all findings below concern discrimination,
not correctness. **389 presets flagged.**

| Class | Meaning | Total | 1.31 | 1.60 | CoM1 | CoM2 | Warlord |
|---|---|---:|---:|---:|---:|---:|---:|
| A | Positive claim, no named feature moves anything | 36 | 16 | 4 | 6 | 4 | 6 |
| B | Negative claim, nothing moves | 87 | 41 | 1 | 5 | 15 | 25 |
| C | Some named feature inert, another live | 101 | 35 | 2 | 5 | 19 | 40 |
| D | Negative claim, some named features inert | 70 | 40 | 1 | 1 | 12 | 16 |
| E | Key binds no feature the preset configures | 47 | 8 | 1 | 2 | 0 | 36 |
| F | Nothing ablatable at all | 31 | 15 | 4 | 8 | 4 | 0 |
| — | `version-dead` (see below) | 35 | 2 | 7 | 10 | 12 | 4 |

These supersede the per-item counts in `Deprecated BACKLOG.md` F68–F79, which were measured
2026-08-22 to 08-26 against a smaller bucket set. Class A is smaller than recorded there (36, not
43) and class D much larger (70, not 37).

By observed shape, which is how the 389 were extracted for adjudication: 193 `some-named-inert`,
123 `nothing-live`, 42 `key-binds-nothing`, 31 `configures-nothing`.

### The regex that guessed claim polarity was wrong where it mattered

Deleted 2026-08-30; the measurement below is why. Whether an inert preset was a defect or a
legitimate assertion-of-absence was decided by `looksNegative`, which matched key tokens (`no`, `not`,
`never`, `immune`, `skips`, `exempt`, …) and desc patterns (`/\bdoes\s+not\b/`, `/\bno\s+effect\b/`,
…). Nothing on the fixture declares it.

Measured on a 12-preset sample adjudicated against the implementing code: **wrong on 6 of 12, and
inverted on the cases that matter.** It missed every genuine absence claim in the sample —
`poisonImmunity` because the token list has `immune` but not `immunity`; `distPenaltyHeroMoM12` on
the phrasing "(no hero exemption)"; all three `lightningResist` presets state their exclusion in
prose no pattern covers. Its one positive match, `longRangeClose` ("no effect"), is a preset that
should *not* be suppressed — see below.

### Ablation-inert is not the same as worthless

The single most useful finding, and the one that would have caused damage if missed. Two presets
are indistinguishable under ablation and completely different in value.

`distancePenalty` (`Calculator/combat_abilities.js:438`) ends `if (longRange && penalty < -10)
penalty = -10;` — a **cap**, which only acts when the penalty is already worse than −10.

| Preset | MoM ladder gives | real line | if written `if (longRange) penalty = -10` |
|---|---|---|---|
| `longRangeClose` (dist 2) | `-10 × floor(2/3)` = 0 | 0, guard false | **−10**, so 1.0 → 0.9 |
| `longRangeMidRange` (dist 5) | `-10 × floor(5/3)` = −10 | −10, guard false | −10, no change |

Both are inert under ablation, so both look vacuous. But `longRangeClose` is the only fixture that
pins the cap's *conditionality*, while `longRangeMidRange` is inert under that mis-implementation
too and its coverage already sits inside `distPenaltyMoM3`. Judging inertness by "would this notice
if the rule were deleted" alone would file both for deletion and lose real coverage.

### What the ablation extractor cannot see

`candidates()` (`tools/preset_vacuity_sweep.js:207`) enumerates only `unit.abilities`, the seven
`UNIT_FIELD_DEFAULTS` fields, the four `IDENTITY_DEFAULTS` fields, and top-level combat toggles. It
never reaches `rtbType`, `rangedDist`, `atk`/`def`/`hp`/`figs`, or anything resolved through
`aUnitName`/`bUnitName`.

So a preset whose real discriminator is a fixture value or roster data reports as unbindable when
it is only unreachable. **Measured: 14 of the 389 are roster-driven, and only 4 of the 42
`key-binds-nothing`** — so the blindness is broader than the roster, and "these are roster presets"
is not the explanation for class E.

### Sibling pairing is cheap evidence

**203 of the 389** have another preset differing in exactly one fixture value that pins a
*different* `expected`. That pairing is the strongest available evidence that a rule is genuinely
under test, and it is mechanically computable — worth handing to any adjudication pass as an input
rather than making each reader hunt for it.

### Corroborations of open backlog items

- `version-dead` (a named feature inert in *every* preset of its version, so the version does not
  implement it or hides its control) reaches backlog F180's finding from the preset side. Two of
  F180's five keys appear — `destruction` (MoM 1.31) and `supernatural` (CoM 1). `bless`,
  `ccFireBreath` and `immolation` do **not**, meaning some preset in those versions does move them.
  The two sweeps measure different populations, so this is a discrepancy to reconcile when F180
  runs, not proof either is wrong.
- `combat.warpReality` is version-dead in Warlord. F190 has since run: the Immolation arm went, its
  fixture with it, and two replacements arrived — a Warlord absence fixture (still inert, declared)
  and a MoM one that is ablation-live. Re-measure before trusting the version-dead line.
- The one version-difference subgroup whose members share a single expectation is
  `{landLinkingRangedCoM, landLinkingRangedCoM2}` at `0/2` — what F75 recorded.

### A vacuity mode no backlog item covers

`expectationsAtHpCap`: **64 presets** state an expectation at or above the defender's whole
hit-point pool, so they cannot distinguish the true total from any larger one. A preset expecting
20 against a 20-HP pool passes whether the answer is 20 or 200. None of classes A–F sees this and
no F68–F79 item is scoped to it.

`roster-shadowed` and `hp-cap-hides` both returned empty this run.

### Two rules with no home

Both came from the deleted `Calculator/CLAUDE.md` and will stop being re-derivable when
`Deprecated BACKLOG.md` is deleted.

1. **The ablation standard**, surviving only as a quotation in `tools/preset_vacuity_sweep.js:7`:
   "prove the expected result changes when the feature is removed; otherwise the preset is not a
   regression test." It is what makes the `presets` suite an authority rather than a set of numbers
   that happen to hold. Note it is positive-only and says nothing about presets asserting an
   absence. An earlier entry recorded this as filed in `PROPOSALS.md`; checked 2026-08-29,
   it is in neither `PROPOSALS.md` nor any binding document. Not proposed.
2. **The adjacent-defect bound**, reconstructed from its ~10 citation sites across the deprecated
   backlog — a test for when a discovered defect folds into the current item versus gets filed
   separately: (1) is it in code this item touches, (2) does a source cite it, (3) is there a preset
   that fails before and passes after, (4) would the fix move numbers outside the item's declared
   version scope. No home anywhere. Not proposed.

## 2026-08-29 — Backlog-to-SPEC evaluation: rulings made

From evaluating all 46 deprecated-backlog items against the rebuilt `SPEC.md`.

- **F180's `destruction` case is not a gating defect.** Ruled: the control being shown in the DOS
  versions is correct — DOS Destruction exists but is hero-only and therefore unimplemented until
  hero mechanics land, which is M3's blocker. Its tooltip (`Calculator/abilities.js:21`) reads
  "Versions: CoM 2, Warlord", accurate about what is *modelled*. Leaves F180 with four keys.
- **F145, F181, F191 and F131 are settled by SPEC rather than open decisions.** Confirmed:
  F145 by *Architecture* ("Version is a dimension of the model…" plus fail-loud, which together
  give Option A with the halt); F181 and F131's boundary by the fail-loud rule; F191 by the purpose
  section's rule that curses are assumed to have landed, which makes Rust's single control the
  specified behaviour rather than a deviation.
- **The polarity regex is to be replaced by a per-preset declaration**, adjudicated by reading each
  preset against the implementing code. Drafted as TASKS T2, approved, and carried out for
  T2.01-T2.10 on 2026-08-30.

## 2026-08-29 — Where the preset suite's 33 s actually goes; T1 dropped

Measured before deciding T1 (extract `readUnitStats` from the DOM), because its premise was that
headless preset evaluation would be materially faster. Chrome, one page load, all 1122 presets with
`expected`, this 8-core laptop. Two instrumented runs: a wrapped-call profile, and an unwrapped
decomposition of `applyPreset` / `recalculate` / `readUnitStats` / `resolveCombat`. Numbers below
are the unwrapped run except the call counts.

| Segment | Time | Share |
|---|---:|---:|
| `runTests()` end to end | 33.2 s | 100% |
| calculation proper — 2× `readUnitStats` + `resolveCombat` | 7.3 s | 22% |
| rendering the two dist panels | 2.1 s | 6% |
| `refreshAbilityFieldVisibility` | 10.9 s | 33% |
| balance: `onVersionChange`, unit locks, control writes, option repopulation | ~13 s | ~39% |
| Playwright + Chrome + dev server startup | ~3 s | once, not per preset |

Calls per 1122 presets: `refreshAbilityFieldVisibility` 3697, `populateSpecialUnitOptions` 5101,
`clearAbilities` 4500, `recalculate` 1441, `applyAbilities` 2256.

Three consequences.

- **The browser is not the cost.** Startup is ~3 s of a ~36 s single-file run, paid once. A jsdom
  harness would do the same DOM work more slowly than Chrome and come out behind — so "run the
  presets headlessly under a DOM shim" is a speed regression, not a speed fix.
- **~72% of the suite is UI bookkeeping no number depends on.** The axis that costs time is
  *rewriting the full control set 1122 times* versus *handing over a state object* — not
  browser versus Node.
- **A cheaper 20–25% exists and was not taken.** `applyPreset` runs the visibility pass 3.3× per
  preset where once at the end would do. Note `updateTypeVisibility` clears version-gated control
  values (`Calculator/ui_abilities.js:498`), so it is the enforcement point for INV-2 — it can be
  run once, not skipped.

Also found while scoping: the `deriveUnitStats` input record is written out as a literal in four
places — `Calculator/ui_card.js:63`, `Calculator/ui_matrix.js:182`, `Calculator/ui_matrix.js:263`
and `tools/unit_checks/assertions.js:67` — and they have drifted. `baseUnitInput` carries
`unitType` and `chaosChannels`, which no other copy has, and omits `identity`, `hurricane`,
`poxHost`, `generic` and `enemyEyeOfHeaven` from its defaults. Unfiled.

Outcome: T1 dropped on the user's call, the speed gain not being worth the price. Two sentences of
`SPEC.md`, *Architecture* did not survive that: one asserting calculation correctness is tested
headlessly (the `PRESETS` authority runs in Chrome), one calling a browser-only calculation a
structural defect (which would re-file T1). Deletion of both proposed in `PROPOSALS.md`. The two
sentences before them stand — the DOM-free calculation layer is what the matrix worker and
`node_unit_checks.js` both rest on, and nothing lints it.

## 2026-08-30 — F218.1 research: what an intact wall segment would have to say

Engine reading (CoM2/Warlord, verified against the reconstruction, not the item text):

- `Combat.AttackAndWallHelpers.pas` — `inferred_InsideWallCoordinates` is the **full** rectangle
  `x=6..9, y=10..13` (16 tiles), but `ctws` (`Combat.WallStateMapping.R5.2l.evidence.md`) maps only
  the **12 perimeter tiles** to wall slots 1..12. The 4 interior tiles (7,11) (7,12) (8,11) (8,12)
  map to slot 0.
- `GetWallState` returns 0 for slot 0, so `destroywall` (`:326`) is a **no-op** on an interior tile:
  it only rewrites state 1 → 2.
- `Combat.ApplyAttack.pas:434-444`: bonus applies when `HasWall and Insidewalls(du) and not
  Insidewalls(au)`; `def := CityWallDefBonus` (+3) and drops to `CityWallBrokenDefBonus` (+1) only
  when `wallState = 2`. State 0 (interior) therefore keeps +3 permanently.
- `CrushWall` (`:204`) fires on `wallcrusher and owner <> defender owner`, before any `ApplyAttack`
  in both `PerformRangedAttack` (`Combat.PerformAttacks.pas:91-92`) and `PerformMeleeAttack`
  (`:146-147`), so the same click sees the reduced bonus.
- Same block also drops to +1 for a `teleporting` or `merging` attacker on a simultaneous non-ranged
  attack. Neither is modelled either; unfiled, same shape as F218.

So "+3" in the UI is genuinely two engine states, 12 tiles vs 4: breakable segment, and unbreakable
interior. There is no DOS reconstruction of Wall Crusher at all (`grep -i crusher` over
`Reference docs/DOS reconstructed/` is empty), so F218.2 as filed is modern-only.

Calculator surface: `cityWalls` is a per-side string `'none' | '1' | '3'`, read at
`Calculator/ui_card.js:100` and `ui_matrix.js:211,296`, mapped to `cityWallBonus` at
`stats.js:517-524` (halts on anything else, naming `MATRIX_CITY_WALL_OPTIONS`), consumed at
`combat_effects.js:722-726` (modern) and `:1071-1077` (DOS). Option list is duplicated between
`index.html:250-253` / `:449-452` and `ui_matrix_properties.js:8`. Five fixtures in
`presets_immunities_and_abilities.js` set `'3'`. `ui_state.js:833-838` already carries one retired
`cityWalls` migration (global → card B).

Migration asymmetry that decides the cost question: **adding** an option value costs no migration
(old blobs keep using values the control still offers), **retiring** `'1'`/`'3'` halts every older
saved state and obliges a stated migration per CLAUDE.md.

## 2026-08-30 — Q32: re-derived from the binary; the CoM2 helptext is wrong, F211 stands

Research only; no code, fixture or reference doc touched. Binary read directly from
`Raw install files/CoM2ModWarlord1.5.12.9/CoMWin1511/Caster.exe` (imagebase `0x400000`), which is
the shared 1.05.11 executable — Warlord is script/INI only, so both versions share this code.

**Every `E8` caller of `@Units@EffectiveDefense` (`0x5965C8`)**, found by scanning all `.text` for
rel32 targets equal to `0x5965C8`. Exactly four:

| call site | function | `spellid` argument |
|---|---|---|
| `0x544980` | `@Aicombat@CombatAttackPriority` (entry `0x5445CC`) | literal 0 |
| `0x5449CA` | same function | literal 0 |
| `0x5B292A` | `@Combat@ApplyAttack` | literal 0 (`6A 00` at `0x5B28ED`) |
| `0x5C13A4` | `@Spells@DamageSpell` | `sp`, a real spell id |

The two `0x5449xx` sites are the AI's target-scoring routine (called only from `0x547F7D`,
`0x548017`, `0x5482A8`, `0x548424`); they move no damage. So `ApplyAttack` really is the only
damage-resolving caller for a unit attack, and `DamageSpell` the only caller that can pass
`spellid > 0`.

**Argument order confirmed empirically**, not assumed. Stack params are pushed right-to-left. At
`0x5B292A` the eight pushes decode to `ismagic2=[ebp-2A]`, `isranged=(at=1)`, `isfire=[ebp-2D]`,
`islightning=[ebp-2C]`, `isbreath=[ebp-2E]`, `ismissile=[ebp-2B]`, `spellid=0`, `extradef=def` —
exactly the local map declared at `Combat.ApplyAttack.pas:24-28`. The literal `0` therefore sits in
the `spellid` slot, not somewhere else.

**The Bless term, disassembled** (`0x5966B8`–`0x596703`): `mov al,[eax+0x53B]` (EncBless);
`and al,[ebp+0x24]` (`ismagic2`); `cmp [ebp+0x0C],0 / jle` (`spellid > 0`); bounds check `<= 0x190`;
`imul 0x17` / `[edx+eax*8+0x34]` (spell realm); `sub 3 / je`, `sub 2 / jne` (Chaos=3, Death=5);
then `+= [0x708148]`. **No `isbreath`, `isfire` or `islightning` appears anywhere in the term.**
The contrast is two instructions away: Resist Elements (`0x59667D`) and Elemental Armor
(`0x5966A2`) each do `mov al,[ebp+0x24] / or al,[ebp+0x14]` — `ismagic2 OR isbreath`. Bless omits
the `or isbreath`. That omission is what the whole question turns on, and it is in the executed
bytes.

**No script override.** Base CoM2 `MASTER.CAS` mentions `EncBless` only as the constant
(`= 51`, line 454); no base script reads it in a combat-defense context. Warlord's
`EncBless → ARMOR+7` lines (`COSpell.CAS:767, 810, 961, 1005, 1046, 1222, 1256, 1299, 1334, 1390,
1437, 1478, 1520`; `CombatEndTurn.CAS:378`) are all inside scripted *damage spells* that recompute
armor by hand, alongside `EncResistElements → +4` and `EncElementalArmor → +12`. They mirror the
`DamageSpell` path, not a unit attack. Warlord ships no unit-attack resolution hook at all.

**Verdict: the binary is right and the CoM2 helptext is wrong; F211's tooltip stands.** Nothing to
change in `blessBreathBonus*` or `blessMeleeFromDeathCoM2`.

**Why the helptext reads the way it does.** The resistance half of the claim is true, which is
probably how the defense half got carried along. `GetEffectiveResistance` takes `realm` directly
(`Combat.ResolutionHelpers.pas:126-127`), and `ApplyAttack` passes the Death realm for Cause Fear
(`:258`), Death Gaze (`:395`), Death Touch (`:502`) and Life Steal (`:511`), and Chaos for
Destruction (`:521`) — so Bless *does* add resistance on gaze and touch. Stoning gaze/touch pass
Nature (`:414`, `:494`) and poison passes realm 0 (`:533`), so Bless misses those. Warlord's
helptext (`Unit rosters/Warlord mod unit data/HELP.TXT:3133`) names precisely that set — "Death
Gaze, Death Touch, Cause Fear, and Life-Steal" — which is byte-accurate and shows the author was
reading the code for that clause.

Warlord then *split* the CoM2 sentence and, on the defense line, dropped "breath, gaze or touch"
in favour of "all fire or lightning damage types and any damage-dealing spells from Chaos and Death
realms". Chaos damage spells are overwhelmingly the fire/lightning ones, so that line is loose
prose for the `DamageSpell` case rather than a claim about breath. CoM2's single sentence
(`Reference docs/CoM2 helptext.TXT:1072`) welds the true resistance clause to a false defense
clause; the parallel `#UA BLESS` entry (`:2261`) repeats it.

Magnitudes are not in dispute and match: `+5` CoM2, `+7` Warlord for defense; resistance `+5` /
`+4`.

Open, minor: whether the missing `or isbreath` is an engine bug worth an H-row for Seravy. It sits
in a run of three terms where the other two have it.

## 2026-08-30 — F218.1 ruled: option 1 (deviation)

User ruled the intact-wall-segment question as a deliberate deviation rather than an input-contract
change: the "+3" `cityWalls` value means an intact, breakable segment, and a Wall-Crusher attacker
always reduces it to +1. The 4-of-16 interior-tile case (slot 0, `destroywall` a no-op, keeps +3)
becomes inexpressible. Proposal filed in `PROPOSALS.md` against CLAUDE.md's Deliberate deviations.
F218.2 is unblocked once the proposal is merged.

## 2026-08-30 — F221: the vacuity sweep leaked its dev server

Cause: `startServer` spawned `playwrightConfig.webServer.command` with `shell: true`, so `child`
was `cmd.exe` and `child.kill()` reaped only the shell — the Python server kept the listen socket
on 8080 and the next Playwright run died with "already used". The success path's `finally` was
running; it was killing the wrong process.

Fix in `tools/preset_vacuity_sweep.js`: `stopServer()` kills the whole tree (`taskkill /F /T /PID`
on Windows, mirroring `killChrome()` in `tools/state_persistence_check.js`; `process.kill(-pid)`
against a `detached` process group elsewhere), `installCleanup()` registers `exit` plus
SIGINT/SIGTERM/SIGHUP/SIGBREAK, and `chromium.launch` moved inside the `try` so a launch failure
releases the server too. A launcher that already exited is never signalled (pid reuse), and if it
died while some other checkout's server answered the readiness probe, `startServer` returns null —
we do not kill a server we did not start.

GPT review (Method A) raised three, all taken: stale-pid kill, `browser.close()` errors swallowed
by a `.catch(() => {})`, and one exit status for every signal.

Verified: success path exit 0 with nothing LISTENING on 8080 afterwards; an injected mid-run throw
likewise leaves the port clear. The Windows abort path could not be exercised — `process.kill(self,
'SIGINT')` is TerminateProcess on Windows, so no handler runs; a real console Ctrl+C does deliver
SIGINT and is what the handlers are for.

Unrelated, seen during verification: the working tree now throws
`step d:nightGoblinsNightVision has no canonical version scope` (`Calculator/steps.js:437`) on the
first preset, so the sweep cannot complete. It appeared between two runs of this session and is
F217.1's area, not this change's.

## 2026-08-30 — F218.1 ruling corrected

The earlier note recorded the wrong deviation. The user's ruling is that Wall Crusher is not
modelled against the wall bonus at all: the `cityWalls` input states the state at resolution time,
already accounting for any Wall Crusher, rather than the calculator transitioning +3 to +1. The
12-tile / 4-tile conflation is absorbed by the same deviation instead of being ruled on separately.
Proposal in `PROPOSALS.md` replaced accordingly. F218.2's scope shrinks: the five writers no longer
need a wall-bonus resolver, and the three inconsistent tooltips still need unifying on the wording
that Wall Crusher is not modelled here.

## 2026-08-31 — F218 deleted from TASKS

The user confirmed the F218.1 ruling settles the whole item: Wall Crusher does not change wall state
in the calculator, so no resolver is needed. F218's section and its priority row (was #5) are gone
and the list renumbered; F218 had no other open subtask.

Dropped with it, unfiled: the three tooltips that describe the flag three ways — `blazeOfGlory`
discloses "wall breaking", `explosive` says "plus Wall Crusher" with no disclosure, `breakthrough`
says "Not modeled: Wall Crusher". Under the ruling `breakthrough`'s wording is the correct one, so
the other two still disagree with it.

## 2026-09-05 — F260.1: the card state, and what the split cost

`readUnitStats` is now `deriveUnitStats(cardStateToDerivationInput(collectCardState(prefix),
collectGlobals(overrides)))`. The projection lives in the new `Calculator/card_state.js`,
`data-scope="core"`.

Shape decisions the later subtasks inherit:

- **The state carries no version.** Both engine families' fields are read unconditionally and the
  projection selects; `globals.version` is the only statement of which engine is running. That is
  what lets `applyVersionGating(state, version)` (F260.3) take version as a parameter instead of
  reading a control.
- **Abilities are keyed by `uiKey`, one entry per control.** The `calcKey` merge happens in the
  projection. `uiKey` is injective over `abilityUiDefs()` by construction: an enchantment sharing a
  key with an ability is prefixed `enchantment_` exactly when both lists carry the key.
- **The cross-side enchantments travel in `globals.perSide`**, keyed by the side that *owns* them,
  and the projection reads the enemy's entry. Eternal Night and Eye of Heaven are battlefield-wide
  effects whose control sits on an owner's panel, so this is where they belong rather than in
  either card's state.
- **Identity is on the state as its two raw inputs** — `storedIdentity` (a snapshot of
  `unitIdentity[prefix]`) and `identityControls` — not as a resolved record. The resolution moved
  into the projection unchanged. F260.5 still owns replacing the two inputs with something a
  preset can state directly.

Found while doing it, and not fixed here: **`modernAttackRecord` (`ui_units.js`) is page-scope and
the projection calls it**, so the modern half of `cardStateToDerivationInput` is not callable in a
headless core context. F260.2's extraction list (`abilityUiDefs`, `abilityVersionGated`,
`subgroupAllowedForVersion`, `globalEnchantmentAllowedForVersion`, `MODERN_SPECIAL_FIELDS`) does not
name it. Measured, not guessed: loading `core` + `ui_abilities.js` + `ui_card.js` into a `vm` with
no `document` projects and derives all three DOS versions and throws `modernAttackRecord is not
defined` on both modern ones; adding `ui_units.js` makes all five pass.

`node_unit_checks.js` went 23,210 → 23,211. The delta is exactly the per-manifest-source
`exists on disk` assertion for the new file (`runSourceManifestChecks`); no family gained a case.

## 2026-09-05 - F260.2: the gating helpers become core, and the projection becomes callable

`Calculator/ability_gating.js` (`data-scope="core"`, manifest position right after
`enchantments.js`) now holds `SHARED_ABILITY_KEYS`, `abilityUiDefs`, `subgroupAllowedForVersion`,
`abilityVersionGated`, `globalEnchantmentAllowedForVersion`, `MODERN_SPECIAL_FIELDS` and
`modernAttackRecord`. Bodies unchanged; the DOM-bound callers stayed in `ui_abilities.js`,
`ui_card.js` and `ui_units.js`.

What the move actually bought, measured: `cardStateToDerivationInput` now projects **and derives**
in `loadCalculatorContext()` for all five versions. Before it threw
`ReferenceError: modernAttackRecord is not defined` on the two modern ones. That is asserted now
(`tools/unit_checks/card_state_projection.js`), so F260.9 does not discover it.

Side effect worth remembering: five Node tools were reaching into `Calculator/ui_abilities.js`
with a raw `vm.runInContext(fs.readFileSync(...))` to borrow `abilityUiDefs` /
`abilityVersionGated`, each with its own paragraph explaining that a page-scope file loads without
a DOM. All five injections are now redundant and gone; `ability_origins.js` keeps the guard as a
throw instead. The pattern is a smell to watch for elsewhere - a tool injecting a page source is
a scope boundary in the wrong place, not a clever trick.

Assertion delta 23,211 -> 23,245 is exactly +1 manifest "exists on disk" and +33 from the new
family. No existing check family gained a case.

## 2026-09-06 - F268.2: three more regressions leave Playwright, and one claim does not

`damage-spell-f35-f37-f38` (49 assertions), `defense-cap-bless-f32-f34` (216) and `exorcise-f43`
(21) are now `tools/unit_checks/*.js` families registered in `MIGRATED_SUITES`. Node total
29,690 -> 29,976 (+286, exactly the migrated `expect` count, counted as executed). Playwright
170 -> 165: six tests deleted, one kept.

The one kept is the split: `tests/exorcise-f43-matrix.spec.js` holds F43's claim that the matrix's
property list offers Spell Lock in exactly the gated versions. `matrixPropertyCandidates` is
`data-scope="page"`, reads `#gameVersion` and assembles the list itself; no Node context loads a
`page` source, and restating the claim against the shared gate (`ABILITY_VERSION_GATES.matrix`
then; `abilityVersionGated` since F261) would still pass with
the matrix's own `enchantment` filter or `uiKey` push broken. The gate is asserted in Node, the
list following the gate in the browser.

Two new matcher-faithfulness traps beyond F268.1's three, both real in this row's specs and both
now helpers in `assertions.js`:

- `expect(report.angelAbilities).toContain('Exorcise')` has an **array** receiver, so it is
  membership, not a substring test. `assertStringContains` would have accepted an abilities list
  holding only `'Exorcise=3'` - which is precisely the valued form the next assertion asserts is
  absent. `assertArrayContains`.
- Every `toEqual` in these specs compares an **object** (the gate table, the target-class table,
  the four version mechanics). `assertSameKeyList` compares joined *keys*, so it would have ignored
  every value in all four tables. `assertDeepEqual` (recursive, `Object.is` at the leaves,
  `undefined`-valued keys ignored as `toEqual` does).

`assertIs` was added for `toBe` as well: `!==` is weaker than the matcher in one direction, since
`-0 !== 0` is false.

Four mutation probes, tree restored byte-identically each time, retired spec and new family both
red at the corresponding assertion: `damageSpellArm`'s Magic-Immunity/Black-Sleep order swapped;
`capDice: 15` -> `16`; `exorciseFailProb`'s CoM 1 literal penalty replaced by `-modifier`;
`spellLock`'s subgroup narrowed to CoM 1, which also reddens the retained matrix spec.

## 2026-09-06 — F268.7: what the corpus can and cannot reach about the damage categories

Eight category pairs joined the `expected` block: undead damage, irrecoverable/irreversible damage,
bonus HP / Extra Hits per figure, and recoverable damage healed away, per side. The shape of the
work is in `TESTS.md`; what follows is what the measurements said, some of which is unwelcome.

**The corpus is far emptier of these quantities than expected.** Non-zero pairs across all 1,161
fixtures: `irrDmgToB` 59, `bonusHpToA` 9, `undDmgToB` 9, `healToA` 6, `irrDmgToA` 1, and **zero** for
`undDmgToA`, `bonusHpToB`, `healToB`. 84 pairs out of 9,288; 68 fixtures carry any.

**Two of the three mutations the brief named are unreachable by this corpus, and neither is a
field-design failure.** Both were traced to composition, not to the fields:

- *Overheal's division dropped.* `combatHealTransition`'s `bonusHpGain = Math.trunc(amount /
  livingFigures)` (`engine.js`) is entered 30 times over the whole corpus and **every one has
  `livingFigures === 1`** (instrumented histogram: `{"1": 30}`). The divisor is the identity
  everywhere the corpus goes, so replacing it with `amount` moves nothing anywhere — no fixture
  field of any kind can see it. Closing this needs a fixture with a *multi-figure* overhealing
  attacker.
- *Healing not booked out of its category.* All six fixtures with non-zero `healToA` are DOS
  (`lifeStealBasic`, `lifeStealNoMod`, `lifeStealNegativeRes`, `blessLifeSteal`,
  `righteousnessLifeStealDrain`, `righteousnessLifeStealDrain160`) and every one heals an
  **undamaged** attacker, so `state.regularDamage -= regular` in `dosLifeStealHealTransition` is a
  no-op on a zero. Closing this needs a fixture with a *damaged* healer. Separately, **no modern
  fixture has non-zero `healedDamage` at all**, so the modern `combatHealTransition` healing
  accounting is unreached by the corpus.

**What is reached**, each with all four total-damage moments at `err 0` in every failing fixture:
irrecoverable booked as normal → 32 fixtures; undead booked as normal → 3; overheal's bonus-HP
grant zeroed → 3; DOS healing not reported → 6.

**`regularDamage` was excluded, and the exclusion was wrong — the reasoning is the reusable part.**
A baseline capturing it alongside the four showed it moving in *exactly* the same fixtures as
`undDmg`/`irrDmg` under both category mutations (32 and 3), which looked like redundancy. It is not:
that experiment only ever mutated the **other** categories. The GPT reviewer mutated regular damage
itself — dropping the `next.regularDamage + outcome.normalDamage` booking in
`applyOutcomeDamageToState` — and moved **161 fixture-sides** with every total, every spread and
every other category standing still, and the corpus reported green. The DOS record *stores* its
regular byte rather than deriving it, and the front-figure/current-figure arithmetic consumes the
full damage sum regardless, so the two are genuinely independent there. The lesson worth keeping:
*a redundancy claim tested only in the direction that confirms it is not tested.*

`regularDamage` is now the fifth quantity, with its own default — a side's published total rather
than zero, since it equals that total in 2,245 of 2,322 sides and departs in 77.

**A trap worth remembering: `aPostCombatStateMean` and the new distributions are two walks of one
joint.** Rather than leave them unchecked, `renderedCategoryMoments` (`tools/preset_evaluation.js`)
compares three of the four to 1e-9 on every fixture in both runners. It passed on all 1,161 first
time, which is evidence the walks agree, not evidence the walk is right.

**Two incidental findings, neither mine to fix.**

- `tools/preset_checks.js` contains a literal **NUL byte** in `runSelfChecks`' halting fixture
  (`aUnitName: '\0 no such unit'`, F268.3). It is harmless to the check but makes `grep`/ripgrep
  treat the file as binary, so content search on it silently returns nothing.
- The same file's failure detail joins with `'\n'` — a literal backslash-n, not a newline — so a
  multi-fixture failure prints on one line. Cosmetic, visible only on a red run.
- `tools/cas_citation_audit.js` walks `tmp/`. A scratch copy of a fixture file inside the repo is
  read as a source and its citations counted; the audit has no scratch-directory exclusion.

### Later the same day — what the F268.7 review changed

Three P2 findings, all reproduced, all accepted. Beyond the `regularDamage` one above:

- **A fixture could fail a category comparison and be dropped from the verdict.** `judge` sets
  `checked: comparedA || comparedB`, and `report` filtered failures by `checked` — so `expected: {}`
  compared no total, made (and could fail) all twenty category comparisons, and left
  `allPassed: true` with every shape literal untouched. Failures are now collected from every
  result, and the three corpus-shape guards ask every fixture that *states a block* rather than
  every fixture that *compared a total*. Both halts reproduced by blanking a real fixture's block.
- **Invalid healing was repaired rather than refused.** `Math.max(0, outcome.healedDamage || 0)`
  turned `-1`, `NaN` and a string into a clean `0`, which then passed against an absent pair. Only a
  genuinely missing value defaults now; anything present and not a whole non-negative number halts
  naming the outcome and the value.

**What the ~23,000 default comparisons are actually worth**, since the count is 99% defaults and
that shape has bitten this project three times. Measured, not argued: a mutation booking every
ordinary attack's damage into the undead category fails **276** fixtures, of which only **9** state
an `undDmgToB` pair. **267 are caught by an unwritten pair alone.** If an absence were skipped
rather than compared, that mutation would have cost nine fixtures instead of 276.

## 2026-09-06 — F268.4: what the corpus can and cannot reach, measured over eight suites

39 mutations, each applied to the working tree and then run against `tools/preset_checks.js`
(1,161 fixtures, 4,612 moment comparisons, 23,220 category comparisons) and against a copy of
`node_unit_checks.js` with **all five migrated suites removed**, so a claim could not be shown
redundant by the very family under test. Tree restored and checked byte-identical after each.

**Corpus-reachable, so retired** (fixtures named because they are now load-bearing): the DOS phase
opening — `wallOfFireAfterThrown`, `wallOfFireAfterGazeCounter`, `wallOfFireAfterThrownAndGaze`;
the Black-Sleeping attacker — `blackSleepAttackerCannotInitiateMelee`; Bless's Resistance half (4
fixtures); Exorcise's target classes and Undead penalty; Destruction's payload (9) and per-figure
independence (1); the DOS/CoM 1 hero ranged arms and the CoM2 distance formula.

**Retired and then restored, because the reviewer found what the fixtures miss.** I deleted the
whole modern defense-dice split on the strength of three mutations that all failed
`weaponImmunityAfterMissileImmunityCoM2` and `lavaSmelterProtectionsStackWarlord`, and most of
Bless's Defense gate on five more. Both fixtures roll their first 15 dice at **100%**, so applying
the split only when the chance is already 1 moves the mean blocks over 20 dice from 10.5 to 12 and
passes everything; and every fixture carrying Bless's realm gate exercises the **Chaos** arm, so
dropping the Death arm takes the death-spell defence from 9 to 4 (CoM2) and 11 to 4 (Warlord) and
also passes everything. **A fixture set that catches three mutations of a rule can still be blind
to the rule's ordinary case** — "N fixtures fail" measures the mutations I happened to write.

**Corpus-unreachable, so kept:** the modern phase opening and casualty propagation; the modern
Area spell HP cap; Magic Immunity before Black Sleep; Bless's `spellId > 0` term; CoM 1's literal
Exorcise modifier and the Angel's bare flag; the modern gaze rider exclusion; the CoM2/Warlord
hero ranged exemption; every composer guard; and chain order.

**Three lessons worth more than the table.**

1. *An assertion can be defended by more mechanisms than it names.* F25's gaze/rider exclusion is
   enforced three times. Flipping `modernGazeSkipsRiders`, and separately giving the modern gaze
   the melee touch record, each produce output **byte-identical** to the baseline — so neither the
   retired spec nor its migration fails on either. Only wiring the gaze `commonSpec` to the touch
   values the DOS gaze wires moves a number, and that is caught. Had the sweep stopped at the
   first two, F25 would have been deleted as vacuous on false evidence.
2. *"I could not construct a wrong implementation" is a statement about the search, not the code.*
   I retired F56 as unfalsifiable on exactly that reasoning: a modern derived unit has no
   `gaze`/`doomGaze` field, and writing `u.abilities.stoningGaze` from inside the level step moves
   nothing, across three mutations. The reviewer aimed a fourth at the object the derivation
   actually shares — `ctx.markedAbilities`, the `effectiveAbilities` map `stats.js` hands the
   sequence, which the published combat abilities copy and the level step's closure can reach.
   Decrementing it by the ranged level bonus takes the elite gaze from −3 to −5 in both modern
   builds, caught by nothing in the tree. F56 restored. **The negative claim is the one to make
   last and least confidently.**
3. *A premise in a TASKS body is still a claim.* F268 filed `f20-source-order` as mostly deletable
   because `composeStatSteps` already enforces source order. It does not: swapping two adjacent
   region-c chain entries moves no number, so the corpus and 29,664 other assertions stay green and
   the F20 anchors are the only failure; and removing any composer guard is caught by nothing,
   since every derivation feeds it well-formed input. Verify the body's premise by mutation before
   deleting on it.

**A gap I recorded and then had to withdraw.** I claimed swapping `c:level` with `c:destiny` is
numerically meaningful and caught by nothing. It is not meaningful: Destiny's permanent write
resets the calculated level to Normal, whose ladder bonuses are zero, so with Destiny active both
orders agree and with Destiny absent its step never runs. Probed at Normal, Elite and Champion,
with and without Destiny — identical either way. I had inferred "non-commutative" from reading the
two steps rather than from running them.

**A real duplication, surfaced not fixed.** `ability_origins.js:667` already asserts Exorcise's
Spell Lock refusal that `exorcise_f43` also asserted — one rule, two homes.

**Method note for the next pass.** Two probe scripts of mine restored a file from a snapshot taken
*after* an earlier edit in the same group, leaving `stats_sequence.js` half-mutated and a later
anchor lookup silently returning zero matches. Save every file once, before the first edit of a
group, and assert the anchor count rather than trusting `str.replace`.

## 2026-09-06 — F268.5: the four specs the corpus is least likely to reach

37 mutations over `r9-g1c`, `priority-prerequisites`, `haste-gaze-fear-f30-f31` and
`life-steal-healing`, each run against `tools/preset_checks.js` and the whole Node tree, tree
restored and `git status` compared to a pre-run baseline after every one. 20 claims covered
elsewhere, **23 covered by nothing**, 6 mutations inert. Playwright 159 -> 138, Node 29,917 ->
30,049. Three suites migrated into existing families; `r9-g1c` deleted with no survivor.

**The finding that matters for the next disposition pass.** F268.3 and F268.7 both predicted
`haste-gaze-fear`'s independence claim would survive *because two moments cannot see it*. That
reasoning is wrong, and the mutation says so: sharing one Cause Fear sample across the two Hasted
calls turns `Binomial(4, 1/2)` into `2 x Binomial(2, 1/2)`, holding the mean at 2 while the
standard deviation goes 1 -> 1.414. `sdDmgToB` would catch it outright. What actually stops every
gate is **corpus composition** — no fixture pairs modern Haste with Cause Fear or with a gaze at
all. The distinction is not pedantic: "the field cannot express it" argues for a new field, and
"no fixture selects it" argues for a fixture. Only the second is true here.

**A second-order version of F268.4's lesson.** F268.4 learned that mutations you write yourself
agree with each other. F268.5 hit the mirror image: a mutation that *passes* does not prove the
assertion is worthless. The F54/F55 summon refusal survived two separate single-site mutations
because it is **doubly guarded** — `isConstructCatapultUnit`'s own version test and the step's
`when: () => isBaseCoM2 && ...` each block it alone. Only removing both moved anything. Before
concluding "no wrong implementation fails this", count the guards.

**Where refusals actually live.** The brief expected `STEP_VERSION_SCOPES` to cover the refusal
claims exhaustively. It does not, and the reason generalises: a scope row says which engines
*compose* a step, not which inputs its predicate admits. `a:constructCatapult` and
`a:callToArmsPaladins` are both `SCOPE_MODERN`, so the table permits Warlord; `c:supremeLight` has
one row across engines that disagree about Focus Magic. Every refusal of that shape is invisible to
`version_scope.js` by construction.

**Corpus composition, measured.** Modern fixtures whose derived record carries Haste: three -- `bloodsuckerHasteDoublesWarlord`,
`temporalEngineeringHasteWarlord`, `temporalGravityDriveWarlord` -- none with `fear` or a gaze.
Two of the three *derive* Haste from Temporal Engineering, so a grep for `haste:` finds one and a
substring grep for `haste` finds two unrelated fixtures whose prose quotes the filename
`presets_ranged_and_haste.js`. The review caught both errors; measure a grant by deriving, not by
grepping. Fixtures with both `haste` and `fear`: four, all MoM 1.31/1.60. Fixtures marking
`supremeLight`: all CoM 2 or Warlord, none with Focus Magic, a Life race, or a permanently magical
ranged field. Fixtures with non-zero healing: six, all DOS, all on an undamaged attacker. That last
one is F268.7's; the others are this row's.

**Environment.** The background mutation batch was OS-killed for memory partway through H7 and left
`Calculator/combat_fear_and_touch.js` mutated — the harness's `finally` never ran. Caught by
comparing `git status --porcelain` to the pre-run baseline, restored from HEAD, the mutation re-run.
`node tools/preset_checks.js --workers=3` reports identical totals to the default 8 and survives in
the background; the remaining batches ran in the foreground in chunks of four.

**Surfaced, not fixed.** `tools/state_persistence_check.js` covers abilities of all four control
kinds and has no `TESTS.md` entry, so it runs in no cycle. `Calculator/combat_fear_and_touch.js:658`
has a dead local (`const remaining = remHP;`) that nothing reads — the vestige of the cap check the
stateless repeat path still makes at `:536`, and the reason the frozen-snapshot claim needed a
different mutation than the obvious one.

**The review reversed one deletion and corrected two dispositions.** (1) Wild Game's ranged `+1`
was deleted on two fixtures that both state strength 5; `+= trunc(strength / 5)` agrees with both
and is wrong at strength 2, with every gate green. Restored. The pass had *noticed* that both
fixtures were strength 5 and then tested only the leak direction, not the magnitude at another
size, which is F268.4's lesson recurring one level up: it is not enough to ask what the catching
fixtures have in common, you have to aim a mutation at it. (2) The 200-point incoming category
ceiling was recorded as inert because the probe hit `engine.js`' Extra Hits arm; the claim is
about `combat_state.js:137-142`. Kept. (3) `assertStrictArrayEqual` used `every`, which skips
array holes, so a PMF with a hole passed where `toEqual` rejects it -- a hole in a distribution is
exactly what INV-1 forbids, and the helper is shared with every F268 suite. Fixed in
`assertions.js`. Separately self-caught before the review: `assertEqual` is `!==` where the
matcher it stands for is `Object.is`, so `-0` passed where `toBe(0)` fails, and `Math.trunc`
reaches `-0` on the very field `bonusHpGain` asserts; the migrated blocks now use `assertIs`.

## 2026-09-07 — The test list collapses to 11, and what that gave up

43 registry entries became 11 on the user's direct approval. The consolidations retired nothing:
`result-invariants` + `persistence` + `share-link` -> `invariants`; `layout-invariants` +
`mobile-layout` + `touch-tooltips` -> `layout`; `matrix-drawers` + `exorcise-f43-matrix` ->
`matrix`; `modifier-trace-tooltips` -> `modifier-traces`; `presets` -> `preset-equivalence-gate`;
`provenance` + `cas-citations` -> one `npm run citations`. Every assertion relocated.

Fourteen suites were deleted. **The ordinary-case probe that `CLAUDE.md` *Retiring a test* requires
was not run for any of them** — the user asked for immediate execution, and the probe is a
per-claim mutation battery. The claims and their new homes, so the loss is at least not silent:

| Deleted | Claim | Now carried by |
|---|---|---|
| `fail-loud-f113` | each converted site throws, naming the value | nothing — retired by the ruling that fail-loud is inspection-level |
| `roster-card-state-f260.4` | `applyUnit` equals the pure twin, per record per version | `card_state_projection`, `preset_applier` |
| `preset-applier-f260.6` | `presetToCardState` over the corpus | `preset_applier` — same subject, same corpus |
| `card-state-writer-f260.7` | the card-state writer's field-by-field result | `card_state_projection` |
| `identity`, `identity-r8.3`, `identity-r8.4` | base identity fields, ordered conversions, the v1 reader | `identity`, `identity_record_choice` |
| `custom-level-f42` | the Custom card stays the editable pre-level boundary | `card_state_projection` + fixtures |
| `roster-statement-f136` | the roster record is stated once, at selection | `card_state_projection` |
| `roster-to-block` | roster To Defend deltas reach card, derivation and matrix | `derivation_stages` + fixtures |
| `blur-global` | Blur on both cards; retired globals gone; state migrates | `version_gate_divergence` + fixtures |
| `marionette` | the Wanderer/Channeler package through UI and share state | `warlord_abilities` + fixtures |
| `chaos-conjunction-f39` | Immolation scales 10->13 exactly once, and survives state/swap/matrix | fixtures + `invariants` (INV-6) |
| `wall-of-fire-f36-f40` | Warlord WoF spills across figure boundaries; Teleporting and Merging stay independent | fixtures + `phases` |

The three rows with no Node family named against them — `chaos-conjunction-f39`,
`wall-of-fire-f36-f40` and `custom-level-f42` — rest on the corpus alone, which is the position
F268's reviews twice showed to be weaker than it looks. If any of the three is worth re-probing,
those are the three.

## 2026-09-07 — F267.3: `specialUnit` becomes `u.unittype = <id>`

`UNITTYPE_IDS` (`Calculator/stats_identity.js`) is now the one place a unit-type integer is named.
Version-prefix rows compose (`com2_warlord` inherits `com2_`), `unittypeIdFor` returns `null` where
the version has no such unit, and `unittypeIs` tests that `null` **before** the compare — otherwise
`u.unittype === null` would make every custom unit every special unit at once, which is the trap
this shape has and the token shape did not.

`baseUnittypeId(version, identity)` = the roster template id, else the id the stated key names.
That resolution is the whole of what `specialUnit` still does for the derivation: it is a way for a
unit with **no** roster template to state a `unittype`, and the record carries the integer.

### Two scopes, deliberately not one table

`UNITTYPE_IDS` answers "what integer is this unit type in this version". `SPECIAL_UNIT_DEFS.versions`
answers "which of these does the `Special unit` selector offer". They differ in exactly one place —
base CoM2 has unit type 37 (`isConstructCatapultUnit` compares against it) and offers no `catapult`
option — and `specialUnitForRoster` is the reverse lookup *filtered by the second*, which is what
keeps a CoM2 roster Catapult from acquiring a key it never had. Collapsing them would either put a
`catapult` option in CoM2's selector or put a bare `37` back in the predicate.

### The corpus is nearly blind to the id table, and one of the five keys cannot be fixtured

Mutating each id in turn and re-running a card-path sweep over the whole corpus:

| key | fixtures moved, before / after this subtask |
|---|---|
| `nightGoblins` | 1 / 1 (`nightVisionGoblinsWarlord`) |
| `zombies` | 0 / 1 (`zombiesToBlockByUnitTypeCoM`) |
| `golem` | 0 / 1 (`golemResistElementsByUnitTypeCoM2`) |
| `chosen`, `catapult` | 0 / 0, pinned instead by the conversion assertions in `runIdentityChecks` |

**A wrong id costs a roster unit its token, not just its grant** — because `specialUnitForRoster`
now reverses the table. That is why the Golem fixture works, and my first draft got it backwards: I
argued that `specialUnitDerivesResistElements` (`card_state.js`) writes `elemArmor` from the
*token* ahead of the derivation and therefore masks the id on every card path. It masks the
**compiled grant**, not the id. The GPT review disproved the claim with a fixture — CoM2 roster
Golem under magic ranged 20, mean 16.700, and 17.900 with the id mutated.

The distinction survives: deleting `stats.js`'s Golem branch outright is still invisible to every
card path, because the card's own `elemArmor` stays. Only the direct-derivation path — the
Matrix's (`ui_matrix.js` builds identities with `createRosterUnitIdentity` and never runs the card
rule) — has that branch as its sole grantor, and that is the one thing `runUnittypeIdTableChecks`
asserts through `deriveUnitStats`. Worth knowing before **F269.2** makes the matrix take the card's
path: after it, the two grants coincide everywhere and nothing observes the compiled one.

The table itself is still transcribed by hand there, because a transcription is what an id typo
breaks and the corpus reaches only three of its rows. All five id mutations and a disabled grant
were each verified to fail `npm test`.

### The one behaviour change, and why the product cannot reach it

`derivation_equivalence` moved 259 of 52,440. Every one is a synthetic identity stating a special
*template id* with no key (`template:81`, `template:34`, `template:174`) or a base-CoM2
`special:catapult`. The token used to answer "is this a Golem" and now the id does, so those cases
take the exception they should always have taken. The product cannot produce the disagreement:
`specialUnitForRoster` derives the key from the template id for every roster identity,
`setIdentityControlsDisabled` (`ui_units.js`) disables the `Special unit` select while a roster
unit is selected, and a custom unit's `templateId` is `null`. Measured: 0 of 1,165 card-path
fixtures.

### Traps met

- **`unitTypeIs` is not a legal name.** `runIdentityProjectionChecks` forbids the substring
  `unitType` anywhere in `identityConversionSteps`, because that is the compact legacy token. The
  helpers are spelled `unittype*`, lowercase, matching the engine field — which is also what
  F267.2 chose for the record field and for the same reason.
- **`version` was not in `magicCalcScriptStatSteps`'s ctx destructure.** Two step scopes in
  `stats_sequence.js` destructure different subsets; the Night Vision gate needed `version` added.
- **`preset_checks` reports a fixture that throws as a shortfall in category-field counts, not as
  the throw.** A `ReferenceError` inside a step's `when` surfaced as
  "5 category field(s) are stated by fewer fixtures than the shipped corpus states them". The
  fastest way to the real message is a direct card-path walk, not the runner.
- A new fixture must be added to `Calculator/test_tree.js` as well as to a `presets_*.js` file;
  `preset_checks` halts on a preset in no TEST_TREE group.
- **`Units.RecalculateUnits.pas:768` and `:1611` are `if` tests, not assignments.** The F267 item
  body's phrasing invites reading `B.unittype = ChosenUnitID` as a write; it is
  `if B.unittype = ChosenUnitID then`, and what the block writes is `U.race` / `U.Fantastic`. Third
  GPT review finding.
- **Keep the restore snapshot fresh.** Mutation testing by `cp file tmp/file.keep` and restoring
  loses every edit made after the snapshot. Two citation improvements were silently reverted that
  way here and had to be re-applied; re-snapshot after every edit, or diff before trusting a
  restore.

### The inherited fail-loud gap is closed

`createUnitIdentity`'s `integerOrNull` silently turned a malformed `templateId`/`heroTypeId` into
`null`. That was harmless while nothing read the field and is not once `unittype` is what every
type exception compares against: a malformed id becomes an absent one and the exception silently
does not apply. `statedUnitId` halts naming the value; absent still means `null`. No caller in
`Calculator/`, `tools/` or `tests/` supplies a non-integer, so nothing had to change to accommodate
it.

The message renders the value with `describeStatedValue`, not `JSON.stringify`: that renders `NaN`
and both infinities as the literal `null`, so the halt would have named the exact value it then
tells the caller to supply, and it throws outright on a BigInt. Second GPT review finding, and a
trap for any other fail-loud message in this codebase that formats an arbitrary value.

## 2026-09-07 — F269.3: the mean gets one home, and how the worker path was checked by hand

`expectedDamage` moved from `combat_fear_and_touch.js` to `engine.js`, immediately above
`distributionStdDev`. `ui_matrix.js`'s page-scope `distExpectedValue` is gone; `ui.js`'s four call
sites and `renderDistPanel`'s own inline mean loop call the shared function. The copy inside
`MATRIX_WORKER_HANDLER` stands.

**Why `engine.js` and not `ui_matrix.js`.** Scope decides it, not line count. `expectedDamage` has
callers in `combat.js` and `combat_fear_and_touch.js`, both core; a page-scope file cannot be the
home for something core code calls (`CLAUDE.md`, *Architecture*). Both the source file and the
destination carry `data-worker`, so the relocation is worker-visible to worker-visible — the
F268.6 class was core-worker to core-*non*-worker (`engine.js` → `data.js`), which is a different
move.

**F269.1 does not exist yet, so the worker path was verified by hand.** A throwaway script outside
the repo built a `vm` context holding *only* the nine `data-worker` sources plus the
`MATRIX_WORKER_HANDLER` text, then drove `self.onmessage` over every preset that states its own
version — 863 matchups — and compared each returned ratio against the main-thread computation
through the shared helper. All 863 matched exactly, 63 of them at a ratio other than 1. That probe
is close to what F269.1 will institutionalise; F269.1 should not take its shape from this note
without re-deriving it.

**`distributionStdDev` keeps its own first pass and that is deliberate.** It validates each cell as
it accumulates and reads an array hole as 0, where `expectedDamage` would produce `NaN`. Folding it
in would move the validation off the array the mean is actually taken over. A comment in
`engine.js` now says so, because the next reader will see two mean loops in one file and reach for
the merge.

**Ordering.** F269.3's row said *Needs F269.2*, and F269.2 (and its own prerequisite F261) are not
done. The user asked for it anyway. The dependency existed only so the dedup would not be done
twice, so the change was made in the shape most robust to F269.2's later rewrite of
`buildMatrixUnitStats`: `ui_matrix.js` retains no main-thread mean helper at all, and nothing in
the deleted helper's place needs to survive that rewrite.

**The review found a fourth restatement, in the tools.** `renderedMean`
(`tools/preset_evaluation.js`) had the same loop, and its neighbour's comment justified it with
"the page's mean is inline in the rendering" — true until this pass. It now takes `realm` and calls
`realm.expectedDamage`, matching `renderedStdDev` beside it; what stays local to both is the
three-decimal rounding, which is the thing the corpus actually compares. `renderedMean`'s one other
caller is `preset_checks.js`'s rounding self-check, which already had a `realm` in scope.

Six further loops live in `tools/` sweeps and `tools/unit_checks/` (`hidden_control_leak_sweep`,
`narrow_control_scope_sweep`, `hidden_control_gating`, `phase_order_f29`, `resolution_steps`,
`phases`). They are `reduce`-shaped, which skips array holes where `expectedDamage` yields `NaN`,
and some throw on null rather than returning 0. They are mathematically the same for dense arrays
but not semantically, so they were left alone rather than swapped blind.

## 2026-09-08 — F264.1: the group-16 targeting gate reads the calculated record

Method B, first subunit of F264. Merged evidence:
`Reference docs/Caster binary/F264.1.evidence.md`.

**Answer.** `SGUnitCurseNormalUnit` (group 16) reads `Units[u].Fantastic` (calculated);
`SGUnitBuffNormalUnit` (group 15) reads `BaseUnits[u].Fantastic` (permanent). Forced by the
arithmetic, not judged: the cross-assignment lands `$049651CF` outside a 1,924-byte record. Two
independent derivations agreed, and each reviewer re-derived it rather than accepting it.

**Consequence for the calculator, not yet acted on.** Warlord Rust is spell 88, group 16, so its
targeting gate reads the *calculated* record. F246 implemented `rustActiveAt` on
`permanentFantasticAt` — the opposite — on the strength of the `CLAUDE.md` ruling this reconstruction
overturns. 2,117 measured Warlord cases turn on the choice, of which the 632 Spirit-Link-plus-Destiny
cases are where the two records disagree in the direction `UnitCalc.CAS`'s tail-clear comment
predicted. Unfiled.

**Process findings worth keeping.**
- `codex_agent.py --out` pointing at the same path a `--write` agent writes **destroys the agent's
  file**, replacing it with the closing chat message. It cost the GPT derivation (37 KB → 295 B) and
  its review. The review was recoverable from the transcript; the derivation was not, because that
  transcript holds incremental patch hunks rather than one full write, and had to be re-emitted from
  the agent's own context. Point `--out` at a log path.
- A coverage ledger generated by a script the agent writes, computing membership by the same rule the
  verifier checks, verifies nothing. The GPT reviewer caught this in its own final ledgers; the
  hand-written ones were the reviewable artifact.
- The brief's extent end bisected a `jne`, and its instruction counts for two routines were wrong
  (thunk 15 not 13, handler 33 not 34). Both derivations caught it independently and repaired it
  differently — a one-byte and a fourteen-byte extension — which is the only material difference
  between them and changes no finding.


## 2026-09-08 — F259.2: the digest states its top-level inputs, and F259 closes

Method A, one GPT review round. Tooling only; no calculator source changed.

**What the corpus now ranges over.** 52,440 -> 63,686 cases; comparable 41,940 -> 49,468. Five added
blocks, all *new* case names, so every pre-F259.2 digest still diffs against a new run: `bnd` and
`bnd-combo` state the boundary's top-level fields (each only in the versions whose boundary carries
it), and `halves`, `halves-swap` and `halves-combo` state `innateAbilities`/`markedAbilities` — the
shape the card actually hands the derivation — instead of the merged `abilities` map.

**The scope block now reads 45 varied, 1 held (`unitType`, a legacy token the boundary does not
carry), 1 never stated (`wallOfFire`, declared).** `wallOfFire` has no `deriveUnitStats` read at
all: `combat.js` takes it as an attack option, so stating it would have been coverage the digest
does not have — the `chaosChannels` pathology this same block reports about itself (F182).

**Three probes, each reverted, each showing the old corpus was blind where the new one is not.**
Deleting the `enemyEyeOfHeaven` read moves 472 new cases and 0 of the old 52,440; deleting the
`input.name` and `input.hitChance` reads moves 724 (all five `unitName.endsWith` gates, plus
hitChance) and 0 of the old 52,440; dropping the marked half in `deriveUnitStats` moves 3,795 and 0
of the old 52,440. Shared-case diff before/after: **0 differing, 0 field differences over 52,440.**

**Refusals rose 20.0% -> 22.3%**, still under the 0.35 budget, and every one of the 3,718 new-case
refusals is a deliberate halt already known: 3,619 F253.1 version-scope, 99 F252's marked half with
no positioned cast step. A first cut of `halves-combo` split the drawn controls randomly between the
halves and refused in 87% of its cases on that second halt — measured, then replaced by the
card-faithful split, with the cross-half statement left to the smaller `halves-swap` block.

**The name axis is read out of the source.** Every `unitName.endsWith('X')` in `Calculator/stats.js`
becomes a case value, and each name is paired with the race and control its block also reads; an
unpaired name halts, so a gate added later cannot be "covered" by a case that can only take its
false arm.

**The lesson the review round paid for.** `prefix` was about to be recorded as a *held* field with
the reason "read only to name the side in halt messages", on a probe that moved 0 of 30 cases. It is
an arithmetic gate: `distancePenaltyFor` returns 0 for any side but `a`, and the probe stated no
ranged distance. A field measured inert by a probe that does not state the gate's prerequisites is
the same error F259 exists to prevent, made inside the fix for it — which is why the two damage
categories and `prefix` now carry `with` companions rather than being stated bare.
## F254.1 — Discipline's hero and Fantastic exclusion, read (2026-09-08)

Reading only; no `Calculator/` file changed. The statement is
`Reference docs/Caster binary/F254.1 Discipline eligibility.md`.

The thing that took the time and is worth not re-discovering: **the exclusion is not in the
recalculation at all.** `Units.RecalculateUnits.pas:1541-1558` applies Discipline's whole package
with no `ishero`, `Fantastic`, `race` or `unittype` term, in one shared executable for both modern
builds. Every exclusion lives in `@Spelltargeting@ValidUnitSpellTarget` (`$0053DB78`) at *cast
time*, which F264.1 had already reconstructed — so this subtask reduced to reading which arms
Discipline's `spells.ini` row selects, not to a new derivation.

Base CoM2 `[221]` takes both arms: the group-15 `SGUnitBuffNormalUnit` arm (`BaseUnits[u].Fantastic`
→ `SPTMustBeNormal`) and the table-driven `NonHero` arm (`BaseUnits[u].ishero` → `SPTNoHeroes`).
Warlord's `[221] Tactical Drill` and `[271] Discipline` keep group 15 and drop `NonHero`, so heroes
are admitted there — the Centurion, itself a hero, carries `Spellability=271`.

`ValidUnitSpellTarget` is **not combat-only**, which is what makes the cast gate load-bearing for an
overland cast too. Five callers, found by scanning `.text` for `E8` calls: `ValidCombatSpellTarget`,
`AIOverlandBuffTargeting`, `Uispell.ValidSpellTargeting` and two sites in `Ui.SpellTargetingUI`.
`IsOverlandUnitTargetingSpell` (`$0053D820`) admits `SpellGroup` in {1, 15}.

Warlord's five non-cast routes to `EncDiscipline` (Military Drilling at creation and at the
every-turn pass, the Air Support Doctrine summon, Power of Life, Mystic Surge `R=27`) test hero
nowhere and Fantastic only in the every-turn pass. So Warlord's tooltip is false on the hero half
and overstated on the Fantastic half.

**The review round corrected the record-selection advice, and it was worth the round.** The first
draft told F254.2 to read a base/template `fantastic` snapshot "the way F263's `NOTSAPIENS` gate
reads `ctx.base`". Wrong twice: `ctx.base` is published by `a:baseCopy`, four phases *after*
`buffs`, so it does not exist at `buffs:discipline:cast`; and it is not needed, because `buffs` *is*
the permanent-record phase, so the running `u.fantastic` there **is** `BaseUnits[u].Fantastic` as of
that cast. The precedent that fits is `naturalSelectionEligibleAt` in `stats.js`. The manifest
ordering (`buffs:discipline:cast` ahead of `buffs:destiny` and `buffs:spiritLink:fantastic`) is the
chain's declared cast order and is therefore a ruling with intended consequences, not a coincidence
to be defended against.

The review also caught that "no hero test in the block" is not "a hero can get it there":
`CreateUnit.CAS` is entered with a city-produced unit and the Air Support Doctrine block writes its
own summon. Warlord's hero and Fantastic conclusions rest on Power of Life (`SpellTypeGroup=1`) and
Mystic Surge, which take an arbitrary own unit.

**Left open, deliberately.** Military Drilling's two entrances disagree: `CreateUnit.CAS` has no
Fantastic test, the every-turn `OverlandEndTurn.CAS` pass has `BASEFANTASTIC`.
`training:militaryDrilling` runs the every-turn gate against the creation-time record — F245's
declared hybrid. F254.1 records it; it is not F254.2's to settle either.

## F254.2 — the Discipline cast gate, implemented (2026-09-08)

`disciplineCastTargetAdmitted` (`stats_identity.js`) is the whole change: `buffs:discipline:cast`
refuses a target whose running `u.fantastic` is set, in both modern builds, and additionally a
target whose `u.ishero` is set in base CoM2 only. `c:discipline` stays ungated and
`training:militaryDrilling` is untouched, per F254.1.

**Measured movement, `tools/derivation_equivalence.js` before/after (gate neutralised in place for
the baseline, so no second tree was made): 95 differing cases of 63,686 — 49,468 comparable, 14,218
refusing (22.3%).**

- `com2_1.05.11|solo|…|id:hero` — 36, exactly the figure F244.3d measured for a hero gate in the
  solo block. The rest of base CoM2 is 30 `combo` hero cases plus 14 from the three combination
  blocks (`hero`, `heroType:48`, `hero-fantastic`, `baseFantastic`).
- `com2_warlord_1.5.12.9` — 15, and **every one is `baseFantastic` or `hero-fantastic`; not one is
  a plain `hero`.** That is the reading's prediction holding: Warlord's rows carry no `NonHero`.

So "expect ~36 and zero in Warlord" was right about the hero half and silent about the Fantastic
half, which the digest does reach through its roaming identity pool — 15 Warlord cases and some of
base CoM2's 14. The Fantastic half was *unmeasured*, not absent.

**The five fixtures were mutation-tested, not just written green.** Removing the gate fails the
three refusal fixtures; extending the hero arm to Warlord fails `disciplineCastReachesHeroWarlord`;
making the Fantastic read consult the Destiny mark — a finished-record read — fails
`disciplineCastPrecedesDestinyCoM2`, which is the fixture that pins the positional ruling.

**Incidental:** `tools/cas_citation_audit.js` gained `tmp/` in `OUT_OF_SCOPE`. The audit walks the
whole tree, and `tmp/REPORT.F254.1.md` quotes a `.CAS` citation, so `npm test` was already red on
an unclassified citation-bearing source before this subtask touched anything. Scratchpad reports
are where the protocol puts them; they are not a home for citations.

**Review (GPT-6 Astra, one round, `.reviews/F254.2.review-of-Claude.log`):** no blocking or
substantive findings; three minor ones, all acted on — the two tooltip lines exceeded the style
guide's 75 characters and were wrapped, the gate comment said Spirit Link ranks after the step "in
both modern manifests" when `buffs:spiritLink:fantastic` is `SCOPE_WARLORD`, and this entry was
missing. The reviewer could not write its own file (read-only session); its text is the `.log`.

## 2026-09-09 — withdrawn: the innate Undead/Teleporting declaration as a deviation

F252.3's GPT review asked for the input rule — what ticking an innate `undead` or `teleporting`
control means — to be filed against `CLAUDE.md`'s *Deliberate deviations* on the grounds that it
cannot be re-derived from either binary. Proposed, and **withdrawn 2026-09-09 on the user's ruling**.

Two errors in the proposal, both worth remembering because the shape recurs:

- **It is not a deviation.** A deviation is the choice made *against* the binary-faithful option at a
  fork. There is no fork: the engine keeps the flag on the unit record, and the calculator lets the
  user assert the record has it. `CLAUDE.md`'s *Input/output contract* already states that every
  control is specifiable on every unit whether or not it could have received the effect, so a
  declaration is the input model rather than an exception to it.
- **It is re-derivable.** A later agent reading the def lists sees the key has no template
  derivation, and reading the contract rule sees what the control therefore means. Writing it into
  the contract would turn an inference into an inherited premise.

What *is* non-derivable is narrower and was smuggled in beside it: F252.2's shape-3 reading, that
these two flags gate a normalisation and derive no ability field of their own, unlike the five
dual-source booleans that set a bit on the template. That cost real binary reading, and its home is
the comment above `INNATE_CONDITION_FLAG_KEYS` in `Calculator/ability_gating.js`, which now says so
instead of pointing at an open proposal.

## 2026-09-09 — F269.1's worker-boundary check removed on the user's ruling

Filed and executed as F269.1, then removed the same week. `tools/unit_checks/worker_boundary.js`
and its registration are gone; the `node_unit_checks.js` header note reverts to `preset_checks.js`
being the one Node script that evaluates a preset. Assertions 33,928 → 33,910.

**Why it was built.** The matrix worker `importScripts` only the nine `data-worker` sources of the
24 core sources. Node loads the whole manifest and the page loads everything, so moving a function
between two core files leaves every Node assertion and every fixture green while the worker throws
`ReferenceError`. F268.6 demonstrated it with `convolveDists`.

**Why it went.** The claim that only this check could fail that class was wrong, and checking it
settled the question: `renderMatrixTable` returns early when `matrixCache` is null, `matrixCache` is
populated only after `renderMatrixSnapshot()` awaits the worker, and `tests/matrix.spec.js` waits on
`#matrixTableWrap table` — so a worker `ReferenceError` times that wait out. **The browser suite
already fails the class.** What the check bought was failing it in `npm test`, which is the suite the
routing rule selects for a change touching no page code; without it the mistake surfaces at the next
`test:all` instead. The user ruled that later discovery is acceptable and the suite cost is not.

**The hazard itself is untouched and still real.** It is not the worker but the hand-picked
nine-of-24 subset: nothing in a core source says whether the worker loads it. Making the worker
import all core sources would remove the class outright rather than guard it. Not filed — measure
the blob and parse cost first.

Three `PROPOSALS.md` blocks were withdrawn with the check. Note the deletion of "It evaluates no
preset itself" went with them: that sentence is true again now.

### F250.2 first combat subunit — 2026-09-10

[Reviewed binary evidence](Reference%20docs/Caster%20binary/F250.2.combat.evidence.md) covers 968 executable instructions. Generic modern cast stores and Warp indices6/7/8 match CombatUnitEnchantment, not BaseUnitEnchantment. The common tail runs after nonpositive resistance returns as well as successful curse paths; early rejections skip it. Nine provenance gaps narrowed, none promoted; no executable calculator change. F250.2 remains open for overland and declared context gaps. Derivations, reciprocal reviews and fresh revisions retained under .derivations/.reviews; report .reviews/F250.2/REPORT.F250.2.md.

### F250.3 Mind Storm / True Sight combat subunit — 2026-09-10

The [reviewed bounded reconstruction](Reference%20docs/DOS%20reconstructed/F250.3.mind-truesight.evidence.md) adds the missing class-14 and class-1/15 battle writers across three DOS builds (1,148 instructions). Existing dispatcher and consumer coverage is reused. Mind Storm's local Sorcery / battle Illusion Immunity refusal narrows F250.4; named runtime binding and enclosing admission remain conditional. Warp and overland True Sight are outside this fragment. Both independent derivations, reciprocal reviews and fresh revisions succeeded; bytes, hashes, links, rendered flow and citations passed. No numeric changes or provenance promotion. Report: `.reviews/F250.3-mind-truesight/REPORT.F250.3.md`.

### F250.2 modern overland store subunit — 2026-09-10

The [reviewed 37-instruction fragment](Reference%20docs/Caster%20binary/F250.2.overland-store.evidence.md) establishes the group-1/15 byte store in BaseUnits.OverlandEnchantmentFlags. Existing accessor and recalculation sources supply the object/layer mapping; they were not rederived. True Sight index 41 remains conditional on runtime binding and entry, with complete admission outside this fragment. Both independent derivations, reciprocal reviews and fresh revisions succeeded; 136 raw bytes, extent hash, links and rendered flow passed. The broader preflight is unnecessary for this store. No numeric behavior changed, and provenance remains UNVERIFIED. Report: `.reviews/F250.2-overland-store/REPORT.F250.2.md`.

### F250.2 loader subunit — 2026-09-11

The [loader evidence](Reference%20docs/Caster%20binary/F250.2.loader.evidence.md) supplies the missing key-to-field assignments and bounded cache/INI startup branch, using 809 instructions. Existing cast writers and recalculation are reused. Independent derivations, reciprocal reviews and fresh revisions completed; merge corrections and validations are in `.reviews/F250.2-loader/REPORT.F250.2.md`. F250.2 remains open for its named remaining claims; no calculator behavior changed.

### F250.2 modern reconciliation completed — 2026-09-11

The [True Sight continuation](Reference%20docs/Caster%20binary/F250.2.truesight-continuation.evidence.md)
adds 543 instructions and joins existing writers/callees: combat reaches script then full
combat recalculation; overland recalculates before the script/common tail. The existing
immunity-prefix join identifies calculated-record predicates while retaining named caller/flag
binding for F250.4. F250.2's reconciliation is complete; full targeting/lifecycle and migration
remain separate. No numeric changes or provenance promotion. Independent derivations,
reciprocal reviews and fresh revisions succeeded; raw bytes, links, rendered flow and citations
passed. Integration review and final details: `.reviews/F250.2-truesight-continuation/REPORT.F250.2.md`.

### F250.3 Warp writer subunit — 2026-09-11

The [reviewed Warp evidence](Reference%20docs/DOS%20reconstructed/F250.3.warp.evidence.md)
adds the missing battle-state writer and local caller across three DOS builds (668 instructions).
Existing resistance, constructor, battlefield and arithmetic sources are reused. The local
rebuild exists in 1.31/1.60 and is skipped in CoM1; this does not establish absent recalculation
elsewhere or full-pass equivalence. Both independent derivations, reciprocal reviews and fresh
revisions completed. No numeric change or provenance promotion. Validation and remaining
F250.3 scope: `.reviews/F250.3-warp/REPORT.F250.3.md`.
# 2026-09-13 — F276 Rust targeting

F276 moved qualified Warlord Rust targeting into the structural cast executor. Spirit Link and
Apotheosis now supply the prior overland continuations needed to form the calculated record at the
Rust request boundary. Two fixtures distinguish calculated from permanent Fantastic; unresolved
producer and identity families continue through the explicit flat fallback. Source reconstruction
and review artifacts are under `Reference docs/Caster binary/F276-source.*` and `.reviews/rust-four/`.

### F272.7 admitted Rust publication — 2026-09-13

Qualified Warlord execution now publishes Rust from final calculated `EncRust`, and the region-d
melee step is emitted independently of the requested ability map. Accepted and refused requests
therefore share F276's one calculated-Fantastic admission decision. The temporary whole-run flat
mode retains its marked-input publication until F279.5. F242 still owns permanent clears. Claude
Opus 5 low found no correctness defects; review session `4f59b08c-23be-4b19-8776-08a93dbdef49`.

## 2026-09-16 — G02.D closed: DOS received side maxima and CoM 1 retorts qualified
Received Holy Bonus / Resistance to All (marked, all DOS) and CoM 1 Guardian/Tactician (marked only) join the DOS aura scope in `cast_execution.js`. Unresolved predicate kept as the existing mark convention: CoM 1 Guardian also requires `_combat_environ == 1` and the unit's controller being the defender (unitcalc.c ~3624); the mark stands for all three. Hero Tactician stays with the hero closure (domain excludes heroes). DOS fixtures for these cells stay flat (custom units lack DOS race/type bytes, B01 domain), so cast coverage is structural in `derivation_stages`. Census execution-class rows 501/502/548/549/560-562 still read X/G-X; F279.5b18 is the audit that reconciles them.

## 2026-09-16 — G02.M closed: modern received auras and wizard context qualified
The eleven modern G02 keys (received Holy Bonus / Resistance to All, Guardian, Tactician, Guiding
Beacon, Prayermaster, Divine Barrier, Soul Linker, Leadership, and Warlord-only Gods Play Dices and
Lucky Star) join the cast scope in `cast_execution.js` via `modernAuraAbilityKeyInScope`. Scope and
qualification only: every positioned step already existed and is already executed by the modern
routines (b/c in `firstLoop`, e in `secondLoop`), so no step was added. The scope is marked-only —
nine of the keys have no record bit, and the pair's record bit is the unit's own native field
already covered by `NATIVE_INNATE_KEYS`. Base CoM2 leaves Gods Play Dices and Lucky Star flat:
both are Warlord-scoped and move no number there, and excluding them as inapplicable would assert
a control-inventory fact this subtask did not establish. An A/B probe over 384 modern derivations
moved 348 rows flat->cast with zero value differences.

Two findings reported rather than fixed, both pre-existing and outside this scope: (1)
`stats_origins.js` carries no producer row for Warlord Tactician's post-chain First Strike /
Negate First Strike grant (`applyTacticianWarlordEffects`), which runs outside the stat chain and
is shared by both execution paths; (2) `auraValue` silently clamps a negative or non-integer aura
to 0, where the `holyBonus`/`resistanceToAll` sibling `auraCandidate` fails loud — so a marked
`guidingBeaconAura: -3` now selects the cast program under an `implemented: true` coverage claim
while its value is discarded. Review: Claude Opus low, session `c016ab53-9823-4489-bd32-a18c68dd1db3`.

## 2026-09-16 — T07.D closed: DOS stated level and weapon/armor materials qualified
The three T07 card inputs (`card:Level`, `card:Weapon`, `card:Armor`) join the DOS cast scope in
`cast_execution.js` through `dosLoadoutKeyInScope`, with the usual three call sites: a
`dosLoadoutDomain` disjunct in `selectUnitCastExecution`, the `unitCastDomain` rejection loop, and
qualification (whose `inputRoots` already covered the three keys, so no coverage row was needed).
Armour is CoM 1's alone among the DOS builds, matching `versionHasArmorQuality`: `UE_ORIHALCON` is
CoM 1's alias for the enchantment slot MoM spends on Giant Strength, so no MoM build has the block.

Not scope-only, unlike G02.M. `pilot.prepare` already ran `training:veterancy`,
`training:weaponQuality` and `training:armorQuality` into the persistent record, but nothing
supplied the *native carriers* those values are read back through, so two engine reads were wrong
in cast mode. `projectDosTrainingLoadoutFields` now writes them from the record the training steps
left, as one positioned `training:dos.training.loadoutRecord` step: the 0..3 quality into
`_UNITS[].mutations`, and CoM 1's `UE_ORIHALCON` into `_UNITS[].enchantments`. Create_Unit makes
both writes from one `City_Best_Weapon` call (`unitcalc.c` 131:0x97DEA, com1:0x97DF2), which is why
they are one step. Reading the record rather than the input is what keeps `weaponEligibleAt`,
`armorTrainingInputAt` and `trainingLevelEligible` the only eligibility tests; no gate was invented.

Both reads were demonstrably broken before the fix: the constructor's
`Weapon_Plus1 = quality + 1` stayed 0 for every material, so the magic-weapon flag the Weapon
Immunity check reads was never set, and CoM 1 Orihalcon's Resistance point was lost because
`dos.specials` rebuilds its plan from the enchantment mask and the bit was absent. An A/B probe
over 744 qualified DOS derivations (version x level x weapon x armor x ranged type x Fantastic)
now shows zero divergence from the flat path on every published field, and `Weapon_Plus1` takes
the native quality+1. Twelve shipped DOS fixtures state one of these inputs and so moved
flat->cast; preset-checks passes unchanged, which is the behaviour gate for that move.

A misreading worth recording: an early probe that called `buildUnitCastProgram` directly appeared
to show a CoM 1/1.60 `toHitRtb` divergence at 0.3 vs 0.4. That was an artifact of bypassing
`selectUnitCastExecution` — through the real selector there is none. Probe the shipped entry point.

## 2026-09-16 — C08.D closed: DOS blade/wind casts and the Metal Fires global qualified
The three C08 DOS controls take three different routes, and the SPELLDAT records are what say so.
Re-reading each build's `SPELLDAT.LBX` (record area at file `0x224`, stride `0x24`, class byte
`+0x15`, effect words `+0x20/+0x22` — the layout P1 and F272.3-source established) gives Guardian
Wind record 44 class 1 mask `0x2` in all three builds, Flame Blade record 94 (MoM) / 86 (CoM 1)
class **15** mask `0x00100000`, and Metal Fires record 102 class 10, MoM only. So Guardian Wind
takes the class-1 entry F272.3 bound, Flame Blade takes Holy Weapon's class-15 entry, and Metal
Fires is not a unit cast at all — class 10 has no unit target, matching its `nonRecord` origin row.

The class-15 consequence is the substantive one. The A32 dispatcher reads only the class byte, and
the class table writes the target-type word: class 1 writes `0x14`, class 15 writes 21. The
target-kind gate at `combat.c` L862F9 branches on that **type word**, not on the record — type
`0x14` reaches `DI=1` immediately, while type `0x15` first tests the battle race against
`RACE_FIRST_FANTASTIC` (`0x0F`) in MoM, or the permanent type byte `< 0x97` in CoM 1. The predicate
is therefore a property of the class, so Flame Blade inherits it: in the two MoM builds a
fantastic-realm target refuses the cast outright. The flat path applied Flame Blade to every unit,
so this is the calculator moving to the binary, and it moves numbers — an A/B probe over 1080 DOS
derivations shows 400 rows losing the melee/ranged bonus, every one a fantastic realm, never High
Men, and never CoM 1, which reads the type byte instead. That version split falling out of the
probe unprompted is the best evidence the gate is read right.

Not scope-only. The Metal Fires block makes three writes, and the calculator had only ever made
two: `if (bu->Weapon_Plus1 == 0) bu->Weapon_Plus1 = 1` at `131:0x90723` lived inside
`metalFiresActiveAt`'s publish-time reconstruction in `stats.js`, which native execution never
consults — cast mode reads `Weapon_Plus1` itself. So the magic-weapon upgrade, and with it the
Weapon Immunity bypass, was silently lost for 75 probe rows the moment Metal Fires joined the
scope. Declaring the write on the `c:metalFires` step gives the engine's write one home both paths
reach; the set-to-1 form leaves the flat publisher's own answer unchanged. This is T07.D's lesson
a second time: preparing the value is not enough when the engine reads it back through a carrier.

A second, **pre-existing** divergence surfaced and was deliberately not repaired here: 225 probe
rows where a Fantastic or fantastic-race unit publishes `weapon: magic` in cast mode and `normal`
in flat. The cause is the VERIFIED intrinsic `fantastic:weapon` step, which the flat publisher has
no counterpart for. It already ships — `holyWeapon`, `bless`, `trueSight` and `resistElements` each
produce it on such a card today — and C08.D only widens which inputs reach it. The flat side is the
unfaithful one, and F279.5 deletes that path.

One assertion was retired rather than repaired. `derive_unit_stats.js` asserted that a Fantastic MoM
card with Metal Fires publishes weapon `normal`; that held only while the input ran flat, and under
native execution it measured the intrinsic write instead of the block's Fantastic exclusion. The
claim now rests on the surviving melee and ranged assertions plus a **mode-preserving** ablation:
both sides mark Guardian Wind, which writes Missile Immunity and no weapon field, so the pair
isolates Metal Fires. Ablating Metal Fires alone would send the card back to the flat path and
measure the execution mode rather than the enchantment — worth remembering for the rest of this
migration, where every such ablation now has that trap in it.

## 2026-09-16 — C08.M closed: modern blade/wind casts qualified, Fiery Fury held back

Each modern build's `spells.ini` decides the route, and the two groups it names are the whole
admission story. Guardian Wind is [44] `SpellTypeGroup=1` in both builds; Flame Blade is [86]
group 15 in base CoM2 and the custom [281] group 15 in Warlord, where [86] has become Fiery Fury
(group 1, `EnchantmentID=84`). The file's own `Casting Location` legend puts every one of them in
combat. Group 15 is `SGUnitBuffNormalUnit`, whose gate reads the permanent `BaseUnits[].Fantastic`
(F264.1), so Flame Blade inherits the refusal Holy Weapon's migrated handler already applies — the
modern mirror of C08.D's class-15 finding, and it moves numbers: 48 probe rows lose the blade's
melee and its magic weapon on a permanent-Fantastic card.

**Fiery Fury is deliberately outside the scope, and not because of its own record.** Admitting it
reaches a disagreement that belongs to the combat-summon identity write: under native execution
`CombatSummonUnit` writes permanent `Fantastic` ($005CBFF2, UNVERIFIED, no anchor entry), so a
combat-summoned unit's `a:baseCopy` record is Fantastic while the published `abilities.baseFantastic`
the post-chain grant reads is not. Fiery Fury is simply the first `BASEFANTASTIC` consumer a combat
summon reaches, and with both arms disagreeing the card took neither — no regular-unit package and
no First Strike. `fieryFuryUsesBaseFantasticForFirstStrikeWarlord` is the fixture that caught it.
Cast and flat agree on every other Fiery Fury card, including `fury+destiny`.

Three things that cost real time here:

1. **A created attack channel loses its identity under native execution.** `stat:base` derives a
   modern channel's type from the native record strength (`firebreath > 0 ? 'fire' : 'none'`), so a
   channel created at strength 0 — Warlord's combat-cast Flame Blade breath point — came out
   typeless and was dropped at publication as having "no resolved attack type", *after* region `d`
   had already written its strength. Three fixtures caught it. The fix is to fall back to the
   slot's declared identity where the native record states none, which is what the flat path does.
2. **`UNIT_ENCHANTMENT_FIELDS` is a five-version seed set, not a convenience map.**
   `seedNonStatRecordFields` iterates its keys on every engine and halts on one with no origin row
   there, so adding Warlord-only `fieryFury` to it broke `mom_1.31` identity checks. A Warlord-only
   carrier names its flag at its own step instead.
3. **The prepare-time reads are the ones to enumerate.** The channel list is fixed before any
   request is admitted, so Warlord's breath seeding necessarily reads the request rather than the
   record. That is not a stat write and a refused cast leaves the channel at strength 0, but it is
   the one C08 read that cannot wait for admitted state.

## G01.D — DOS light, darkness, prayers and side/global eligibility (2026-09-16)

Scope-only in the end, and the first row in this batch where that survived scrutiny. All seven
cells are `nonRecord` producers in `stats_origins.js` — battlefield and side facts, not unit casts
— and every writer was already a step the DOS schedule positions. So the marks are deliberately
*not* cleared in `castMarks`, for C08.D's Metal Fires reason: there is no carrier, and each step's
gate is built from that very map, so clearing would delete the write instead of positioning it.

Two version splits fall out of the sources rather than being chosen: True Light is the two MoM
builds' (CoM 1 repurposed its combat-enchantment slot for Supreme Light), and Supreme Light is
CoM 1's alone among the DOS builds. Each is asserted in both directions — the build that runs it
natively, and the build where the control stays flat.

Evidence worth keeping:

- Forced-flat A/B, 4860 DOS derivations, 4032 flipped flat->cast, **0** differences in a full
  number-digest of `resolveCombat`. The only published-stat differences were 3630 rows of
  `weapon` `normal`->`magic`, which are the pre-existing `fantastic:weapon` class.
- That identification was checked by race *and version*, not by race alone, after the reviewer
  pointed out that `Generic` has DOS race byte 14 and so straddles the two thresholds. It does:
  `Generic fant=false` is exempt in 1.60/CoM 1 (`>= 15`) but takes the write in 1.31 (`>= 14`).
  The probe corpus contained no `Generic`, so the 9/10 exempt ratio was sound — but a race-only
  breakdown would have hidden a version split, which is the general lesson.
- MoM 1.31's Prayer malus is applied per attack in `applyPairToHitModifiers` off the *published*
  mark, so no published stat can see it. Under native execution 1.31 resolves to mean damage
  1.2600 against the other two builds' 1.6485; that gap is the malus, and it is what the
  `resolveCombat` check pins.

## C10.a.D — DOS Haste onto the battle-unit effect word (2026-09-18)

One cell, `enchantment:haste`, on all three DOS builds. The carrier needed nothing new: C02.D's
`DOS_COMBAT_EFFECT_FIELDS` gains `haste: 0x0800`, and the fork is on build family so the DOS
consumers are converted in flat *and* cast mode.

**The row's finding is about the strength of its own evidence, not about the engine.** Where
C02.D had a located class-16 target predicate and C03.D a located class-5 writer, Haste has
neither. What is located is the store — `BUE_HASTE` `0x0800`, named at `unitcalc.c`:117 and read
by all four repeat gates (`combat.c`:3743/:3848/:4004/:4066) — and one producer that is *not*
this cast: a hero item's Haste power inside the recompute (`unitcalc.c`:3418, `131:0x9021F`).
The census keeps the cell at `G-C`, and it still does. The handler's admission is therefore
inherited from C01.D's non-class DOS form and is labelled as convention at three places rather
than presented as derived.

Worth keeping:

- **Both admission terms are unreachable.** Ownership is satisfied by construction (every cast
  record carries `owner_idx: 0`), and occupancy cannot be reached because nothing sets the bit
  before `buffs` rank — the item producer is inside the recompute and equipment is out of scope.
  So there is no refusal fixture and there cannot be one; the arm is asserted structurally by
  driving the request twice through `executeCastRequests`.
- **Four mutations, four answers, and one of them is a null result worth recording.** Removing
  `dosC10aDomain` from the execution selection leaves the whole suite **green** — the flat body
  and the handler write the same bit, so no fixture can see which path ran. That is what the
  structural block in `derivation_stages.js` is for, and it is the general shape of every
  "migration changes no number" row.
- **Changing the bit constant 0x0800 -> 0x0400 is also green**, because the write and the read
  use the same constant and no other calculator consumer names 0x0400. There is no honest check
  for this short of a second, independent transcription of the engine's bit list, which would be
  a duplicate source rather than a test.
- **CoM 1 had no reachable cast mode at all when this row ran.** Every CoM 1 card was refused
  by the whole-run closure with "CoM direct admission requires the permanent unit type byte",
  so the second fixture is CP 1.60. F309.2 later narrowed that refusal and added
  `hasteCustomCastCoM1`.
- All 16 DOS sides in the corpus that mark Haste resolved to `mode: 'flat'` before this row, so
  the migration would have been corpus-inert. Same shape as C02.D's and C03.D's corpora.

## F309.2 — shape (b), derived predicates, built (2026-09-19)

Narrowed `unitCastDomain`'s CoM 1 type-byte refusal to a *stated* non-byte, and reduced the two
class-15 kind gates plus the Holy Arms grant to one helper, `com1NormalCeilingAdmits`. Custom
CoM 1 cards naming no special unit now reach the cast path.

Worth keeping:

- **Moving those cards onto the cast path is not number-neutral, and the direction is towards the
  binary.** The flat path applied Holy Weapon (+10 pp To Hit) and Flame Blade (+3 melee) to a
  *permanently Fantastic* CoM 1 unit; the class-15 kind gate refuses both. A custom Fantastic card
  with melee 6 went 2.400 -> 1.800 for Holy Weapon and 2.700 -> 1.800 for Flame Blade. Shatter,
  Warp Creature and Haste agree between the two paths, so those three fixtures pin the handler
  rather than a delta.
- **F309-5's Chaos-Channelled discriminator is unwritable on this build.** `ccDefense`, `ccFlight`
  and `ccFireBreath` are outside the CoM 1 cast closure, so such a card falls to flat and never
  reaches the gate. `undead` is the substitute: `c:undead` writes `race = 'Death'` and
  `fantastic = true` on the calculated record during the initial pass and is in the closure.
  `holyWeaponCustomUndeadReadsPermanentCoM1` (2.400, admitted) paired with
  `shatterCustomUndeadRefusedCoM1` (1.800, refused on that same calculated race) is the
  measurement; flipping the Holy Weapon gate to `read('calculated', 'fantastic')` turns the first
  into 1.800, measured.
- **F309-4 holds after the narrowing.** A `combatSummoned` custom CoM 1 card naming no special
  unit keeps `mode: 'flat'`, refused by `summon caller outside the three converted unit types`
  alone once the type-byte reason is gone.
- **The generator cannot check the new spreads and did not author them.** F317 halts
  `generate_preset_stdev --check` on a multi-line `expected` block before it reaches them; the
  values came from `evaluatePreset`, which is the function the generator itself calls.
- **Line endings.** Editing these files through Python's text mode silently converts CRLF to LF.
  `io.open(..., newline='')` on *write* does not help; the translation happens on *read*. Restored
  with a binary rewrite before committing.

## G07.b — Warlord Great Unbinding and Temporal Twist native (2026-09-23)

- **The Spirit Link exemption was mark-only and native execution clears that mark.** Before the
  join, a native Spirit-Linked card with Great Unbinding took the −2/−20/−20 (measured: Resistance
  6 instead of 8). The exemption now reads the calculated `EncSpiritLink` on native execution.
- **Temporal Twist stays in `normalizeCombatUnit`.** Moving it alone to its `UnitCalc.CAS` rank
  would put it *before* the post-chain Zeal grant that the script runs ahead of it
  (`zealStrippedByTemporalTwistWarlord`). The script's strike-flag writers (Zeal, Temporal Twist,
  Tactician, Blaze of Glory, Hierophany) move together or not at all; that is a decision in the
  G07.b report.

## G07.c — Warlord Plague, Hurricane and Pox host native (2026-09-23)

- **Hurricane has an unread exemption.** `UnitCalc.CAS!NOAETHERSURGE!+7 "IF (GETSTAT(U,SLordOfStorm,0)>0) THEN { GOTO"`
  skips a unit with `SLordOfStorm` (Custom2, `MASTER.CAS`); `UNITS.INI` sets `Custom2=1` on Storm Giant, Air
  Elemental and Thunderbird. The roster build drops Custom2, so both paths apply Hurricane to them.
  Refused native; a faithfulness filing is in the G07.c report.
- **A Goblin Poxbearers card is always under Goblin Pox** (`UnitCalc.CAS~": Goblin Pox :"`,
  `CombatEndTurn.CAS`), for both sides. Neither path derives that; a 358 card not stating Pox host is
  refused native, and its opponent cannot be (no cross-side projection).
- Corpus: 32 fixture sides state a G07.c key, all flat at HEAD; 31 native now, 1 flat on
  `ccFireBreath`. A 120-card before/after probe moved no number.

## C14.a — Warlord Shadow Strike, Blaze of Glory and Berserk native (2026-09-23)

- **All three are compiled generic group-1 stores with no script arm** (no `SP=SShadowStrike`,
  `SBlazeOfGlory` or `SBerserk` test in `COSpell.CAS`/`OLSpell.CAS`). Each reader asks selector 0,
  so the Insulation carrier pattern applies: `buffs:<key>:cast` writes the combat flag on both paths
  and the reader reads the aggregate.
- **Berserk [280] is `Disabled=True`**; it reaches units through the Troll Medicineman's
  `Spellability=280`. Whether a charge takes `ValidUnitSpellTarget` and the generic store is not
  read (same gap as F254.1 §7 for Discipline).
- **Channel seeds read the request, not the record** (fixed before admission), as Flame Blade's
  does; `shadowStrikeRequested`/`blazeOfGloryRequested` in `stats.js`.
- Corpus: 25 fixture sides stated a C14.a key, 0 native at HEAD; 22 native now (3 flat: hero,
  `colossalStrength`, `mindStorm`). Two new order fixtures, both native.

## C14.b — Warlord Zeal, Venom, Colossal Strength and Dishearten Prophesy native (2026-09-23)

- **Zeal, Venom and Colossal Strength are C14.a's shape**: no `SP=` arm in `COSpell.CAS`/`OLSpell.CAS`,
  each reader asks selector 0, so `buffs:<key>:cast` + a reader on `EnchantmentFlags.EncXxx`.
  Zeal [240] is `Disabled=True`; its route is the Inquisitors' `Spellability=240` (UNITS.INI [231],
  [276]), inferred like Berserk's.
- **Zeal's move into the chain did not need the strike-flag group move.** Zeal (`UnitCalc.CAS`
  line ~320) is the earliest of the strike-flag writers; placing it at `d:zeal` keeps Temporal
  Twist and Tactician (post-chain) after it and puts Blaze's and Hierophany's clears after it too.
  Moving Temporal Twist is the step that would need the others to move with it (G07.b).
  `negateFirstStrike` joined `POSITIONED_GRANT_WRITES` so the flat record carries it.
- **Dishearten Prophesy's gate is `CITYENCHANT(...)>0`**, and the human player is id 0
  (`Scripts.TXT`), so a human-cast curse does nothing in the script. Other `CITYENCHANT` tests in
  the same scripts use `>=0`/`>-1`. Tooltip now says so.
- **Venom natively writes the Global attack flag record** (`SETSTAT(U,AFPoison,0,…,1)`); without
  that the three Venom fixtures lose their poison on the native path.
- Corpus: 16 fixture sides state a C14.b key, 0 native at HEAD; 15 native now (1 flat:
  `warpBeforeColossalStrengthWarlord`, warpAttack). 40 hand-built cards: native equals flat; versus
  HEAD only the strike flags move (published in derivation now rather than at normalization).

## C15 — Warlord Divine Protection native (2026-09-23)

- **Shape is Flame Blade [281]'s, not C14's**: `spells.ini` [278] is `SpellTypeGroup=15`,
  `CastingLocation=0`, `EnchantmentID=86`, no `SP=SDivineProtection` arm in `COSpell.CAS`/`OLSpell.CAS`.
  Group 15 refuses permanent Fantastic (F264.1); help text says "friendly regular unit".
- **Behaviour change**: a Fantastic DP card no longer gets Death Immunity/Lucky (HEAD granted both).
  Fixture `divineProtectionRefusedFantasticWarlord` measured 0 at HEAD, 5.0 now.
- **Carrier reads a field** (flat `!u.fantastic` stand-in), so it sits after `buffs:spiritLink:fantastic`
  and `buffs:destiny`, not beside the C14 carriers; the request follows the overland Spirit Link/Destiny
  requests. `divineProtectionAfterSpiritLinkFantasticWarlord` pins that order.
- Flat path still publishes `abilities.divineProtection` from the mark on a refused card (grants withheld).
- Death Gaze against a `fantastic_chaos` res-5 card fails half the time (not 0.3 as for Barbarian) —
  not investigated; the fixture only relies on equality with the unmarked card.
- Not this row's writers of `EncDivineProtection`: Righteous Ward 7 (hero), item power 52, Power of Life,
  neutral-lair Cosmic Chessboard buff, Mystic Surge R=7.

## F350 — Warlord strike-flag group into the chain (2026-09-24)

- **Moving the group dragged two grants with it.** Once Temporal Twist and Hierophany's strip are
  chain steps, any grant still made after the chain survives them. Two such grants existed: Fiery
  Fury's First Strike (`applyFieryFuryEffects`, post-chain; script `UnitCalcPre.CAS!NOTHERO!+7`) and
  Combat Discipline's Negate First Strike (published-set write in `stats.js`; binary `$0059F2A8`,
  region c). Both became steps (`b:fieryFury:firstStrike`, `c:discipline:negateFirstStrike`). Without
  that, Fiery Fury + Temporal Twist and Warlord combat Discipline + Hierophany would regress to
  dmgToA 0 / 5 (fixtures now pin 5 / 0).
- **Identity steps may write only race and Fantastic** (`identity.js` check), so the Fiery Fury
  First Strike cannot ride on `b:fieryFury:race`; it is its own step one rank earlier, same span.
- **`teleporting` and `merging` became record fields** (`POSITIONED_GRANT_WRITES`). The seed guard
  then requires the Planewalking mark to have a positioned write on the flat path too, so
  `buffs:teleporting:cast` lost its `useNativeCarriers` condition and its origin row became a
  `step:` producer.
- Measured moves (HEAD → now): Planewalking+Tactician+Hierophany dmgToA 5 → 0; Planewalking+Tactician
  +Blaze of Glory 0 → 5; defender Forester+Favored Terrain+Tactician+Hierophany vs First Strike 5 → 0.
  No existing fixture expectation moved.
- Hierophany's Flying, Non-Corporeal, Waterwalking, Forester and Mountaineer clears are still not
  written: nothing after the block reads them. `applyUndeadImmunities` still re-adds Death, Cold
  and Illusion Immunity after the strip (F372 names only Illusion).
- **Coverage gaps found on the way.** No fixture pinned `wallOfFireEligible`'s Teleporting/Merging
  exemption or Hierophany's clears of them; added three. `combatDisciplineEliteNegatesFirstStrikeCoM2`
  is not a witness of the Negate (B has 11 HP at Elite, so A's 10 never kills it and First Strike
  is moot either way); `combatDisciplineNegateSavesFromLethalFirstStrikeCoM2` is.
- Base CoM2 seeds `teleporting` from the template only: Planewalking's control is hidden there and
  the seed ignores a hidden control's mark. `ability_origins.js`'s marked-only seed check now
  says so instead of expecting a halt.
