# Tooltip style guide

Control tooltips describe the selected version's modeled behavior. A version's ability,
enchantment, DOS special-flag and globals-frame descriptions are its control table's
(`Calculator/control_tables.js`), where a spell granting an ability shares that ability's
wording. Card-condition descriptions are shared with matrix rows in `ui_abilities.js`.
Do not select sentences by filtering version names from prose.

MoM 1.31 has authored descriptions. Other versions show that combat calculation is not yet
implemented. The older all-version strings in `Calculator/abilities.js` and
`Calculator/enchantments.js` remain source material for their future ports and F270's
verification; they are not a second active presentation catalog.

Tooltips render `\n` as line breaks. Keep each line at most 75 characters. Include only relevant
lines, in this order:

1. Bearer eligibility and conditions: “Does not affect …”, “Fantastic targets only”, or
   “Applies only to …”.
2. Enemy-held blockers: “Opponents with … are unaffected.” Distinguish an immunity that skips
   the effect from one that supplies defense dice or resistance and can still take damage.
3. The selected version's mechanics, including granted abilities. Share identical wording;
   explicitly supply differing version content. Put a reproduced bug beside its effect.
4. “Not modeled:” followed by excluded kinds of effects. State a deliberate deviation where it
   changes the described mechanic.

A version switch refreshes control, label and matrix tooltips, including a tooltip already open.
Never overwrite calculated-output hover chains with authored control text.

### Attack categories

The engine's attack phases form this hierarchy:

```
melee
thrown
breath          (fire / lightning)
ranged          — the whole ranged phase, which splits into:
  ├─ physical ranged   (missile, boulder)
  └─ magical ranged    (magic_c / magic_n / magic_s)
gaze
```

- **`ranged`** already subsumes magical ranged. When a mechanic affects the
  whole ranged phase, write `ranged attacks` — never `ranged or magical ranged`
  or `ranged, magical ranged, …` (magical ranged is a subset, not a sibling).
- Split into `physical ranged` / `missile` / `boulder` vs `magical ranged` only
  when the behavior actually differs between them.
- Canonical spelling is **`magical ranged`** — not `magic ranged`.

## Don'ts

- No hedges ("informational only", "no effect in this calculator"). State an unimplemented version explicitly; do not imply its calculations run.
- Do not carry over wording from an existing tooltip unless it's backed by the actual implementation (engine code) or the authoritative reference docs. Current tooltips may contain unverified or imprecise claims; verify against the source before reusing a phrase, and ask the user when a term's accuracy is unclear.
- No background/flavor information (lore, design history, "successor to X", what a mechanic is "based on"). Tooltips state mechanics only. Add such context only if the user approves it.
- For enchantments: No resistance-roll modifiers that relate to the probability of landing the effect. The calculator models the *outcome* of a successfully landed effect, not the roll to resist it. Attack components that may or may not land in each individual attack should have their roll mechanics explained.

## Calculated-value hover chains

A different kind of tooltip, and not an authored string: the chain a calculated output shows on
hover is built from the ordered transform path that computed it, and only its wording is decided
here. The card shows a result only when the displayed stat changes after its complete initial
unit-loading call, including that call's nested constructor. Later changes that cancel still
show the result; initialization alone does not.

The chances per die (To hit, generic; To hit, melee; To hit, ranged; To block) start from the engine's fixed 30%,
which their Base cell shows for every unit, on a `Base` line. The unit's own To hit enters as the
first change, `+20% Unit's To hit → 50%`, and is absent at To hit 0. A chance shows its value
always, and its chain wherever loading or a later change moved it from 30%.

A card stat's tooltip opens on its changes by cause:

```
Editable base               1
+2 Elite level (Heroism)  → 3
+1 Giant Strength         → 4
```

- No line repeats the result: the last value shown, or the base where nothing changed it, is the
  displayed result.

- Each line is one cause, named by the write site that made the write (`DOS_WRITE_CAUSES`):
  a control's label, or the cause's own name. Consecutive writes of one cause are one line.
- A numeric change, and the unit's To hit entering a chance, state the amount and the value
  after it. A reset, a recomputed total, a value the translation states (`Card`, `Ruling`) and a
  bound (`Floor at zero`) state the value only.
- A total the engine computes without storing its parts (Hit Points) is shown by the terms the
  computing routine names with their causes, in place of its store: the unit-type value, then
  each addition, such as `+3 Lionheart`, `+1 Elite level`, `+1 Charm of Life`.
- A routine that resets the value and rebuilds it to the same result adds no line. A step the
  rebuild does not repeat is gone; a reset to a value the chain never held is its own line.
- A level-bonus line names the level the log holds at the write, on the hero or normal ladder,
  and, when the level's last write is a change, that write's cause in parentheses. A Hit Points
  level term names the level the routine computes it at, with the cause that raised it there
  (`Heroism`, `Owning wizard: Crusade`); a level past the ladder's top is `Level N`.
- No line names an engine routine or address.

A button in the tooltip (`Show write log`), a click on the output, or Enter or Space while it has
focus switches to the write log; the tooltip reopens on its changes by cause. The write log opens
on an `Editable base:` line (`Base:` for a chance) and, like the changes by cause, ends on the result. Its writes stand under a heading
naming the routines that made them, from the outermost call the chain's writes do not all share,
as `Routine › Routine:`; a routine the chain calls more than once carries `(call N)`. Each write
is one indented line, `  <address> <cause>: from → to`, the address being the reconstruction's
annotation its site names. A cause not yet identified names its engine flag here and only here.
A term of a computed total is a line of the same form under the
routine that computes it. A value the translation states is `Stated by <source>: from → to`.

A rider chain has the same two views, opening on `Stored value` rather than `Editable base` and
ending on the value the roll used, read back from the terms the attack routines that computed the
figure traced with their causes (`Combat_Effective_Resistance`, `Battle_Unit_Defense_Special`,
and `BU_ProcessAttack`'s city-wall bonus and save modifier):

```
Stored value           5
+2 Large Shield      → 7
+3 City walls        → 10
```

A resistance chain ends on the resistance plus the roll's save modifier (`-2 Special value`,
`-4 Dispel Evil`, `-5 Undead`): a d10 above it fails the save. An override states the value
only: an immunity's 50 (`Missile Immunity → 50`), Weapon Immunity's floor of 10, an Illusion
attack's 0.

A rider histogram inside a phase row carries the chains of the figures its roll was scored
against, each under a heading naming what was computed and whose it is:

```
Effective Resistance (defender) vs Nature
Effective Resistance (defender), realm-less roll
Effective Defense (attacker)
```

The realm is not decoration. One unit has one effective resistance per realm its attacker's
riders name, and up to five of them stand at once inside a single attack — Life for Dispel Evil
and Exorcise, Nature for Stoning Touch, Death for Death Touch and Life Steal, Chaos for
Destruction, and no realm at all for Poison. Two of them are often the same number and are still
answers to different questions, so a chain without its realm is unreadable. The subject is named
for the same reason: Life Steal's healing histogram is plotted on the attacker while the roll
behind it was made against the defender.

## Special cases

- Some tooltips such as the base unit stats or unit level tooltips may deviate from the above template - ask the user.
