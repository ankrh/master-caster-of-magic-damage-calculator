# CoM2 apparent bugs

Behaviour of CoM2 1.05.11's `Caster.exe` (also Warlord's) and of the CoM2 base scripts that looks
like a programming mistake. The calculator reproduces each one (`CLAUDE.md`, *Purpose and scope*),
so this list is for knowing where the game departs from what it evidently means, and for questions
to the game's author. Each entry points to the evidence that owns the detail; re-verify there
before relying on an entry. Entries are suspected bugs unless they record the author's answer,
given on Realms Beyond (`showthread.php?tid=11443`, post #7, 2026-11-01). A fix he announced there
is for a later version and does not change 1.05.11.

## Combat resolution

- **Blur protects the wrong side on the counterattack.** `ApplyAttack` reads Blur from
  `CGADEnemy`, the side opposite the side whose turn it is, not the defender's side. The initial
  strike reads the target's Blur, but the counterattack reads the counterattacker's own Blur, so
  an army's Blur weakens its own retaliation. `Caster binary/Combat.ApplyAttack.R5.2c.evidence.md`
  (H1). Seravy confirmed it and announced a fix.
- **A multi-figure defender's front-figure wound is overwritten, not added.** Each attacking
  figure's volley is defended by one `DefenseRoll`, and every further defending figure the volley
  spills into rolls again. At the end of the volley the front figure's damage is set to what the
  volley left (`topfdam := dam2`, a `mov` at `$005B3158`). When the volley did not spill, that
  drops the wound the figure already had, from earlier volleys or from before the attack, so later
  volleys spill later and fewer defending figures roll defence, so the defender takes more damage
  than an additive wound would let through. Direct-damage spells add instead
  (`Inc(topfdam, dam)`, `Caster binary/Spells.DamageSpells.pas`:229).
  `Caster binary/Combat.ApplyAttack.pas`:604–618; `Modern solver design.md`, *One `ApplyAttack` call*.
  Seravy confirmed it and announced a fix, while wondering whether the old behaviour plays better.
- **An exact kill costs the attacker an extra defence roll.** The spill test is
  `dam2 + topfdam > HpPerFigure`, strict, so damage that exactly kills the front figure does not
  spill, and the store above leaves `topfdam = HpPerFigure`. The next volley's first `DefenseRoll`
  is then spent on the dead figure, which takes 0, before the volley spills to the next figure,
  which rolls again (same lines). Seravy confirmed it and announced a fix.
- **Destruction replaces irrecoverable damage instead of adding to it.** It stores 150 with a
  `mov` (`$005B2DC2`), discarding Exorcise or Stoning damage already booked in the same call.
  `Caster binary/Combat.ApplyAttack.R5.2c.evidence.md`.
- **Bless's defence bonus never applies to a unit attack.** The `EncBless` term of
  `EffectiveDefense` (`$005966B8..$00596703`) needs `spellid > 0` and a Chaos or Death spell realm,
  and `ApplyAttack` passes `spellid` 0 (`$005B28ED`) for every unit attack, breath and gaze
  included. So Bless defends only against Chaos and Death damage spells (`DamageSpell`), although
  the helptext also promises breath, gaze and touch attacks. Adding `or isbreath` would not change
  this. `Source discrepancies.md` §17. Seravy answered that it is intended and that the
  description needs updating.
- **Cause Fear's Death Immunity shortcut reads the base record** (`$005B1D1C`), so Death Immunity
  that recalculation grants does not take it, and `GetEffectiveResistance` has no Death Immunity
  test to catch it later. Recalculation's Undead block (`$0059FCAD`) and Divine Protection write
  only the calculated flag, so a unit Animate Dead returned, or a hero with Divine Protection,
  still rolls against fear. `Combatend`'s raising also writes the base flag (`$005B6744`).
  `Caster binary/CoM2 binary - combat flow.md`. Seravy confirmed it and announced a fix.
- **Area damage spells ignore a wounded front figure.** `DamageSpell`'s area branch reads
  `TopFigureDamage` but never uses it, capping each figure's damage at the full `HpPerFigure`
  (`$005C174C`). A wounded front figure's overkill therefore lands on the figures behind it, and
  can kill one more figure than it should. `Caster binary/CoM2 binary - direct spells.md`.
  Seravy believes the original game works the same way, and announced the change anyway.
- **`PerformRangedAttack` tests Wall Crusher on the `CAAttackerunit` global, not on its attacker
  parameter;** whether the two can differ is open. `Caster binary/F856.3.evidence.md`.
- **A combat-summoned unit that dies of mostly undead damage keeps both death flags.**
  `Caster binary/CoM2 binary - damage and healing.md`.

## Unit recalculation

- **`IsDeathUnit` is a copy of `IsChaosUnit`** with only the race constant changed (`$00595089`):
  race Death, or Chaos Channels and `EncUndead`. When the combat No Heal flag (Raise Dead, Mystic
  Surge) overwrites an Undead unit's race (`$005A0472`), it stays a Death unit only if it also has a
  Chaos Channels outcome, for Eternal Night, Darkness and the Death Spell Ward. A Chaos Channels
  unit raised as Undead tests as both Chaos and Death (BUG-Q31). `Caster binary/Q31.evidence.md`.
  Seravy answered that a unit after Raise Dead should count as neither Chaos nor Death, even with
  Undead and a Chaos Channels outcome, and announced that fix.
- **Spell Ward decides realm membership three ways:** by `race` for Nature, Sorcery and Life, and
  by the Chaos and Death predicates for the other two, so a unit converted earlier in the pass is
  warded inconsistently. `Caster binary/CoM2 binary - unit recalculation.md`.
- **The three Warps assign the display penalty instead of adding to it,** so the hover shows the
  wrong modifier; the stats themselves stack correctly. Same file.
- **Black Prayer's writes are ungated,** so a unit without a Thrown attack ends at Thrown −1; a
  later clamp masks the strengths but not resistance. Same file.
- **Darkness gives Death units +k to attack and defence but only +1 resistance,** and its Life
  and Death branches gate differently. Same file; the file and `Units.RecalculateUnits.pas`
  disagree on the Life branch's guards.
- **Entangle's movement loss is undone for fliers** by the Flight minimums applied after it
  (movement only). Same file.
- **Lionheart's HP bonus has no floor of 1,** where Endurance's has. Same file.
- **The Chosen rule sets only the calculated `Fantastic`** (`$0059F76B..$0059F7D0`), so tests of
  the base flag miss it: The Chosen gets Good Moon's normal-unit bonus (`$005A2894`) and Bad Moon's
  −3 resistance (`$005A27A4`), and no Nature Conjunction bonus (`$005A2BEC`), while calculated-flag
  readers such as Land Link treat it as Fantastic. Destiny writes both flags (`$0059A3E3`). Same file.
- **The level-bonus loader binds `[Hero]ToDefend` to both arms,** so `[Normal]ToDefend` is never
  read. Inert with the shipped values. `Caster binary/D21.evidence.md`.

## Spell admission

- **The computer's Animate Dead ignores Magic Immunity.** The helptext says the spell raises "one
  slain enemy (not protected by magic immunity) or ally unit". The human's target list,
  `GetReviveTargets`, does this: it admits a Magic Immune unit only when its owner is 0
  (`$005BF388..$005BF3BE`), and every caller passes the human, `w = 0`. The computer never calls
  it: `AICombatSummonTargeting` (`$0054F13C`) refuses only heroes, combat-summoned and Undead
  units, and the cast (`$005CD372..$005CD54D`) does not re-check, so a computer wizard can animate
  the human's Magic Immune dead. Marking only an enemy unit Combat Summoned
  (`$005CD453..$005CD4B3`) is as the helptext describes: "Animated enemy units return to death
  after the battle is over." `Caster binary/F856.1.evidence.md`. Seravy confirmed it and announced
  a fix.
- **The group-15 and group-16 "normal unit" tests read `Fantastic` from different records** (base
  and calculated); whether this ever changes a result is open. `Caster binary/F264.1.evidence.md`;
  `TASKS.md` F293.
- **Resist Elements compares the unit's slot index with 81** (`$0053E0A7`), where the type
  constant `@Constants@UnitGolem` is 81: Golems have the effect built in (`$00599E55`), so the
  refusal evidently meant `BaseUnits[u].unittype`. A Golem can be given it, and the unit in slot 81
  is refused.
  `Caster binary/F264.1.evidence.md`, `F368.evidence.md` (C11). Seravy's answer explains the
  type-based Golem grant and why it stays; it does not address the target screen's index test,
  which is still open with him.
- **The `Missile` spell flag is checked against Cold Immunity, not Missile Immunity,** in both
  target screens. Latent: no CoM2 spell sets the flag. `Caster binary/F856.2.evidence.md`,
  `F347.evidence.md`.
- **Animate Ammo reads `Fantastic` from the base record,** where the rest of the combat screen
  reads the calculated one. `Caster binary/F856.2.evidence.md`.

## Inert with the shipped data

- **Fire, Cold and Poison tags are read from `SpellTable[0]` for unit attacks,** having no
  `spellid > 0` guard; a mod tagging record 0 would make the matching immunity block every attack.
  `Caster binary/Combat.ResolutionHelpers.R5.2e.evidence.md`.
- **Two `MODDING.INI` keys sit under `[Spells]`,** `CracksCallEffectScript` and
  `MysticSurgeScript`, where the game reads `[Scripts]`; the compiled defaults match.
  `Caster binary/F855.evidence.md`.
- **Node placement draws `y` from `PlaneSizeX`,** for nodes and towers. `Caster binary/F459.11.evidence.md`.
- **`LairOn` writes outside its table for an empty city slot.** `Caster binary/F827.evidence.md`.

## Script interpreter

The `.CAS` interpreter that runs `CreateUnit.CAS` groups every operator to the right with no
precedence, evaluates both sides of `%AND`/`%OR`, runs an `ELSE` not directly after `}`
unconditionally, counts braces inside strings, and halts on a second surplus `)`. A `FindVar` on
root −1 loops forever, and a nested `RunScript` reruns the current script.
`Caster binary/F854.3b.evidence.md`, `F854.3d.evidence.md`, `F854.3a.evidence.md`.
