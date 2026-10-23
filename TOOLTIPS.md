<!-- Tier: CONTRACT. Changed as the global contract says. -->

# Tooltip style guide

A control tooltip states what the control does to the calculated numbers in the selected
version. A version's ability, enchantment, DOS special-flag and globals-frame descriptions are its
control table's (`Calculator/control_tables.js`). Card-condition descriptions are shared with
matrix rows in `ui_abilities.js`. Do not select sentences by filtering version names from prose.

MoM 1.31, MoM CP 1.60 and CoM 6.08 have authored descriptions. Other versions show that combat
calculation is not yet implemented. A control a version with authored descriptions offers but its
port does not yet execute reads
`Not yet supported on <version>: a card that marks it shows no result.` The older all-version strings in
`Calculator/abilities.js` and `Calculator/enchantments.js` remain source material for their
future ports and F270's verification; they are not a second active presentation catalog.

A version switch refreshes control, label and matrix tooltips, including a tooltip already open.
Never overwrite calculated-output hover chains with authored control text.

## Control tooltips

### Layout

Tooltips render `\n` as line breaks. Each line is at most 75 characters. There is no line limit:
a tooltip has as many lines as it needs to state the control's effects on the calculated numbers,
and no more. Lines come in this order:

1. `Valid targets: …`, only for a spell with a target restriction, and only the spell's own
   restriction. For a curse it includes the resistance at which the curse is refused because no
   roll can land it, as `resistance < N`. The landing roll itself is never described.
2. The main effect, as a fragment with numbers: `−2 melee and −2 missile strength.`
3. Each further effect on the numbers.
4. Bugs, each line starting with the version's name and `bug:` (`MoM 1.31 bug:`,
   `MoM CP 1.60 bug:`, `CoM 6.08 bug:`), with as many lines as the bugs need. A bug the
   calculator does not reproduce, because a Ruling decides the value instead, reads
   `MoM 1.31 bug, not modeled: …` (`MoM CP 1.60 bug, not modeled: …`).

A spell that grants an ability says `Grants Flying (see ability tooltip).`, and the ability's
tooltip carries the description. A spell that grants several abilities names them in one line:
`Grants Non-Corporeal and Weapon Immunity (see ability tooltips).` A control that grants a
spell refers to the spell's tooltip by its name: `Grants Holy Weapon (see Holy Weapon tooltip).`
A globals-frame setting that applies a combat spell refers to the spell's tooltip and says the two
do not stack: `Applies True Light (see True Light tooltip).` and `Does not stack with True Light.`

### Content

State only what changes the calculated numbers. Leave out:

- in-game limits the calculator never applies: movement, ammunition or mana spent across clicks;
- mechanics that change no number under the CLAUDE.md Rulings, such as a flier crossing city
  walls;
- facts players know, such as ground units counterattacking fliers;
- detail that adds nothing to a stated number, such as "dice still roll" beside "Defense 50";
- the order in which effects apply, which the hover chain shows;
- bugs that no roster unit can trigger, and quirks of ordering within one attack phase;
- deliberate deviations, unless they change numbers in realistic cases;
- background, lore and design history;
- hedges such as "informational only".

Defaults the text does not restate:

- A bonus to an attack applies only to an attack the unit already has; write no "positive" or
  "(if above 0)". An effect that gives a unit an attack it lacks says so.
- HP is per figure.
- City effects do not apply in water combat.

`Not modeled:` appears only for an effect on the click's damage that the calculator leaves out,
never for something outside the calculator's scope.

### Interactions

Each interaction is stated once, on the side that blocks or cancels it. An immunity lists what it
blocks (`Blocks Weakness and Black Sleep.`); the attack or spell does not repeat it, and its
`Valid targets` line does not name the immunity. A bug is the exception: it is explained on the
control that misbehaves.

### Vocabulary

- Units are named with the game's terms, even where the engine's test differs slightly: normal,
  normal non-hero, hero, Fantastic, undead, and the realm units (Life, Death, Chaos, Nature and
  Sorcery units, and non-Chaos units). The units with magical weapons are, in MoM 1.31,
  "Fantastic and Generic units (Trireme, Galley, Warship and Catapult)", and in MoM CP 1.60 and
  CoM 6.08 "Fantastic units".
- "Blocks X" means the whole effect; its rolls are not mentioned.
- The parts of one attack are its phases, as the page's Breakdown numbers them; a tooltip
  says "in earlier phases", never "earlier in the click".
- A capability reads `Can …` (`Can melee flying units.`), not a bare verb.
- "It" is used only where its referent is unmistakable. The first reference to the unit is
  "the unit", and a spell, ability or enchantment is called by its name (`Cause Fear has no
  effect when the unit defends.`), never "it".
- A resistance check is the defender's, and is phrased from its side: `Each attacking figure
  forces X resistance checks; each failure deals 1 damage.`
- Attack categories follow the engine's phases:

  ```
  melee
  thrown
  breath          (fire / lightning)
  ranged          — the whole ranged phase, which splits into:
    ├─ physical ranged   (missile, boulder)
    └─ magical ranged    (magic_c / magic_n / magic_s)
  gaze
  ```

  `ranged` already includes magical ranged: write `ranged attacks`, never `ranged or magical
  ranged`. Split into `physical ranged`, `missile`, `boulder` and `magical ranged` only where the
  behaviour differs. The spelling is `magical ranged`, not `magic ranged`.

### Verification

Wording is not carried over from an existing tooltip unless the engine code or the authoritative
reference docs back it. Verify a claim before reusing a phrase, and ask the user when a term's
accuracy is unclear.

### Examples

```
Valid targets: resistance < 12.
−2 melee and −2 missile strength.
MoM 1.31 bug: thrown strength is unaffected.
```

```
Blocks Death Gaze, Death Touch, Life Steal and Cause Fear.
Blocks Weakness and Black Sleep.
```

```
Grants Flying (see ability tooltip).
```

## Calculated-value hover chains

A different kind of tooltip, and not an authored string: what the chain shows and where it comes
from are CLAUDE.md's (*Input/output contract*); only its wording is decided here. The card shows a result only when the displayed stat changes after its complete initial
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

- Where nothing changed the value, the base is the displayed result.
- A cause is named by a control's label or by its own name (`DOS_WRITE_CAUSES`). Consecutive
  writes of one cause are one line.
- A numeric change, and the unit's To hit entering a chance, state the amount and the value
  after it. A reset, a recomputed total, a value the translation states (`Card`, `Ruling`) and a
  bound (`Floor at zero`) state the value only.
- A total the engine computes without storing its parts (Hit Points) is shown by the terms the
  computing routine names with their causes, in place of its store: the unit-type value, then
  each addition, such as `+3 Lionheart`, `+1 Elite level`, `+1 Charm of Life`.
- After a reset and rebuild, a step the rebuild does not repeat is gone, and a reset to a value
  the chain never held is its own line.
- A level-bonus line names the level the log holds at the write, on the hero or normal ladder,
  and in parentheses the causes that raised the level there, in the engine's order
  (`Champion level (Heroism, Warlord retort, Crusade)`); a level reached from experience alone
  names none. A Hit Points level term names the level the routine computes it at, with the
  causes of the stored level and those the routine adds; a level past the ladder's top is
  `Level N`.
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

## No-effect marks

A "no effect" mark's tooltip is one plain sentence, from one of two templates:

- A spell the game refuses or that cannot take hold: `No effect: <reason>.` The reason says why.
- Any other marked control: `No effect on this attack: its results are the same without
  <control>.` (`with <control> at <off value>` for a control that is not a checkbox).

It names no engine routine, address or record field.

## Special cases

- Some tooltips such as the base unit stats or unit level tooltips may deviate from the above template - ask the user.
