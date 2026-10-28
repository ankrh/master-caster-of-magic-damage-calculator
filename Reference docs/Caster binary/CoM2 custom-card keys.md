# CoM2 custom-card controls against `UNITS.INI`'s keys

Reference tier. A CoM2 custom card is the row `@Init@LoadUnitsINI` builds from a section stating
only the card's keys (CLAUDE.md, *Rulings*); the key table is `F273.1e.reconstruction.md`'s,
ported in `native/caster/init.c`. "Read" is a read in the port's preparation, combat start or
click (`native/caster/`), checked against the reconstructions; a key whose only readers are
movement, upkeep, overland orders or AI is not combat-relevant. Audit of 2026-10-28.

## Keys a click depends on

| Key | Read by (`native/caster/`) | Card control |
|---|---|---|
| `Attack`, `Ranged`, `Thrown`, `Firebreath`, `LightningBreath` | the click's attack steps, `RecalculateUnits` | Melee, Ranged, Thrown, Fire Breath, Lightning Breath |
| `RangedType` | only its class (`Ismagicalranged`, `Ismissileranged`), `> 0`, and `= 30` (`apply_attack.c`:321) | Ranged type: the lowest id of the class, 30 for lightning; exact, since no other read tells two ids of a class apart |
| `StoningGaze`, `DeathGaze` (default 100), `DoomGaze` | `PerformMeleeAttack` (`click.c`), `ApplyAttack` | Stoning Gaze, Death Gaze, Doom Gaze |
| `Hit`, `ToDefend` | every attack roll | To hit, To block: 30 + the card's points |
| `Defense`, `Resistance`, `HP`, `Figures` | everywhere | Defense, Resistance, Hit Points, Figures |
| `Race` | realm tests, `CanHealNaturally` (`RCNoHeal` 21) | Base race / realm; race 21 (Mystic, `RCNoHeal`) has no roster unit and is not offered |
| `Caster` | only `maxmp > 0`: Supreme Light (`recalculate.c`:1458), Focus Magic, `SetMaxMp`; `ApplyAttack`'s mana read is hero-only | Caster: `Caster=20`, the commonest roster value; no other amount changes a number |
| `Resistance To All`, `HolyBonus` | aura table | Res. to all, Holy bonus |
| `Poison`, `Life Steal`, `Destruction`, `StoningTouch`, `DeathTouch`, `Exorcise` | `ApplyAttack` | the six touch controls |
| `Sailing`, `Waterwalking`, `Windwalking` | `Seaworthy`, `InitIncombatStatus`; with no city, Sailing states water (CLAUDE.md, *Rulings*) | Sailing, Water Walking, Wind Walking |
| `Transport` | `InitIncombatStatus`: on land a transport that does not fly takes no part; on water a flying one makes its side an island | Transport |
| `Flying`, `Teleporting`, `Merging`, `Noncorporeal` | `Meleeattackvalid`, `Seaworthy`, Wall of Fire | Flying, Teleporting, Merging, Non-Corporeal |
| `WallCrusher` | `CrushWall` in `Meleeattackvalid` (`click.c`:116) | Wall Crusher; changes nothing until city walls are ported |
| `Amplifier` | `AmplifiedDamage` on Wall of Fire's damage (`click.c`:287) | Amplifier; changes nothing until Wall of Fire is ported |
| `NoHealing` | `CanHealNaturally`: Life Steal's overheal arm (`frontier_state.c`:276) | No Healing |
| `CreateOutpost` | Destiny's target screen, C9 (`spelltargeting.c`:304) | Create Outpost |
| `Bloodsucker` | the click's Blood Sucker call | Blood Sucker |
| `LightningResist`, `Lucky`, `LargeShield`, `LongRange`, `FirstStrike`, `NegateFirstStrike`, `ArmorPiercing`, `Doom`, `Illusion`, `Supernatural`, `Fear`, `Immolation`, `Invisibility`, `CreateUndead`, `Fantastic` | `RecalculateUnits`, `ApplyAttack`, the click | one control each |
| the immunities (`Fire`, `Stoning`, `Missile`, `Illusion`, `Cold`, `Magic`, `Death`, `Poison`, `Weapon`) | `ApplyAttack`, the target screens | one control each; Cold Immunity is read only against a Cold spell and is not offered |
| `DarkForce` | `RecalculateUnits` +10% To hit and To block (`recalculate.c`:636); `CombatEndTurn`'s damage is not ported (`combat_start.c`:503) | none (see below) |
| `Moves` | Flight's target screen C15 (`spelltargeting.c`:319), combat moves | none: 1 by Ruling |
| `Ammo` | the ranged admission (`> 0`) | none: 4 by Ruling |

## Keys no click reads

`Cost`, `LairCost`, `Building1..3`, `Scouting`, `Roadbuilding`, `AIProduction`, `AIgarrsion`,
`Sound`, `Createpower`, `Ignorepact`, `Forester`, `Mountainwalk`, `MultipleHeads`,
`DisplayRace`, `LairInvalid`, `RampageInvalid`, `CounterImmunity`, `Custom1..20`, `PlaneShifting`,
`Healer`, `QuickCasting`, `Meld`, `Purify`, `Egoism`, `Stealth`, `Upkeep`, `Foodupkeep`,
`SpellAbility`, `SpellCharges`: written or read only outside the click. `Herotype`: heroes are not
supported. `Regeneration` and `HealingAura`: their healing comes before the click, which the
Damage Taken Ruling states, and the Regeneration spell is not offered. CoM2's stat scripts do not
run (`UnitCalc.CAS` begins with `HALT`), so no `Custom` key is read.

## Controls with no key

The four per-attack To hit modifiers (`hitMelee`, `hitRanged`, `hitThrown`, `hitBreath`): the
loader writes their fields 0 (`init.c`:70–73) and only modelled effects change them. CoM2 shows
their calculated values and offers no control for them.

## Open

- `DarkForce`: combat-relevant, but a unit with it reaches `CombatEndTurn`'s Dark Force damage,
  which is not ported, and how that pre-click damage meets the Damage Taken Ruling is undecided.
- Race 21 (`RCNoHeal`, `races.ini` "Mystic"): the card's race options come from the roster.
