# Engine port design

Reference tier. This is the target shape of the calculator after the break from the flat path,
with MoM 1.31 built first. Measurements were taken at `ba09f4a`. UC is
`DOS reconstructed/unitcalc.c` and CB is `DOS reconstructed/combat.c`. P, I and B stand for the
permanent `_UNITS[].enchantments`, the battle unit's `item_enchantments` and its `enchantments`.
Open decisions D1–D5 are listed at
the end. Where the design depends on one, it names it.

## 1. MoM 1.31 target

### Records

The port holds these records under the reconstructions' field names. Their 1.31 offset, width and
signedness tables are [F398](DOS%20reconstructed/F398.records.evidence.md), and
`Calculator/unit_types_mom131.js` holds the raw `unit_types` rows.

| Record | Layout evidence | Fields the 1.31 stat and attack path uses |
|---|---|---|
| `unit_types[]` | stride 0x24 from raw `0x2963C` ([R9-G1a-R3](DOS%20reconstructed/R9-G1a-R3.evidence.md):75) | Melee, Ranged, ranged_type, To_Hit, Defense, Resist, Hits, Figures, race, Abilities, Attribs_1, Attribs_2, attack_attributes, Spec_Att_Attrib, Move_Flags. `Load_Battle_Unit` copies 0x24 bytes from `.Melee` (UC:1995-2005) |
| `_UNITS[]` | stride 0x20: type +0x05, Status +0x0B, Level +0x0C, mutations +0x17, enchantments +0x18/+0x1A (overland.c:14-26) | type, owner_idx, Level, Hero_Slot, mutations, enchantments, Damage |
| `BATTLE_UNIT` | stride 0x6E ([R6.2e](DOS%20reconstructed/R6.2e.evidence.md):83) | the imported bytes, tohit, melee_tohit, ranged_tohit, toblock, Weapon_Plus1, melee/ranged_attack_attributes, item_enchantments, enchantments, Combat_Effects, Gold_*/Grey_* accumulators, controller_idx, unit_idx, damage[3], Max_Figures, Cur_Figures, front_figure_damage, Extra_Hits, Poison_Strength, mana_max, status, cgx/cgy |
| `players[]` | stride 0x4C8 ([R6.5d](DOS%20reconstructed/R6.5d.evidence.md):34) | holy_arms, Globals[] (UC:297-303), Heroes[].Items[]. 1.31 reads only player 0's Chaos Surge byte (UC:345, UC:2519-2539) |
| combat globals | slot table UC:210-231; Blur slots 0x1C/0x1D ([MoM binary analysis](MoM%20binary%20analysis.md):1812-1817) | `combat_enchantments[]` attacker/defender pairs, `_combat_attacker_player`, `_combat_defender_player`, `_combat_node_type` (UC:206-208), side maxima `holy_bonus[]` and `resistance_to_all[]` |
| `battlefield` | CB:3673-3682, CB:4161-4185, CB:5029-5047; 1.31 combat-start writer of city_enchantments[] in [F425](DOS%20reconstructed/F425.battlefield-builder.evidence.md), of walled, walls[] and wall_of_fire in [F426](DOS%20reconstructed/F426.battlefield-walls.evidence.md) | city_enchantments[], walled, walls[], wall_of_fire |
| `_ITEMS[]`, `_HEROES2` | item stride 0x32 ([D41](DOS%20reconstructed/D41.evidence.md):77) | ported with the hero rows, last |

Constants come from the reconstructions' `#define` tables with their raw values (UC:18-395,
CB:52-286). The port keeps one JS table per record family. Resolve these before porting:

- `RAT_NONE` is −1, the stored byte 0xFF, in both files; CB's former `0` is the melee-channel
  key `RAT_MELEE_CHANNEL` ([F398](DOS%20reconstructed/F398.records.evidence.md), *`RAT_NONE`*).
- One bit or array carries two names in each of these pairs: `ATT_SUPERNATURAL` and
  `ATT_DAMAGE_LIMIT` (both 0x2000, CB:92-93); `UA_LARGESHIELD` (UC:334) and `UA_LARGE_SHIELD`
  (CB:115); the side maxima `holy_bonus[]`/`resistance_to_all[]` (UC:3381-3403) and
  `battlefield_holy_bonus_max`/`battlefield_resist_prayer_max` (CB:3731-3790). The two array
  names are joined only in prose ([Engine verification evidence](Engine%20verification%20evidence.md):69-72).
  The port uses one name for each.

### Routines

| Routine | Source | Status | Port role |
|---|---|---|---|
| `Create_Unit` | UC:540 (B9) | reconstructed | Not called in 1.31, because the card states `_UNITS` XP and weapon quality directly (§7) |
| `Apply_Chaos_Channels` | UC:405 (F6) | reconstructed; ported, 1.31 arm (`dos_unitcalc.js`) | Its rejection tests refuse a marked outcome. The marked outcome replaces the random pick (ruling) |
| overland unit-enchantment writer | overland.c ([F250.3](DOS%20reconstructed/F250.3.overland.evidence.md)); its target screen, overland.c section F404 ([F404](DOS%20reconstructed/F404.target-screen.evidence.md)); the picker the screen calls, section F404b ([F404b](DOS%20reconstructed/F404b.target-picker.evidence.md)) | reconstructed; ported, 1.31 arm (`dos_overland.js`): the screen's tests, the picker's owner test, the writer and the common exit's scan; the pre-screen loops and the picker's input loop are not ported | Admission by the picker's owner test and the screen's tests, then ORs the spell record's mask words into P (D1). A request is overland when its record is in the overland spellbook ([F405](DOS%20reconstructed/F405.spell-eligibility.evidence.md)) |
| `Load_Battle_Unit` | UC:1995 (D41) | ported, 1.31 arm (`dos_unitcalc.js`) | Runs once per unit when the combat loads |
| `BU_Construct` | UC:2276 (R6.1b) | ported, 1.31 arm | Called by Load and by every rebuild. The 1.31 Holy Weapon block is inline at UC:2602-2636 |
| `BU_Apply_Level_Bonus` | UC:2756 (R6.1f) | ported, 1.31 arm | |
| `BU_Apply_Specials` | UC:732 (R6.1a) | ported, 1.31 arm | Two calls: from the constructor with (P\|I, M) at UC:2646, and from the battlefield pass with (B & ~P, M) at UC:3831-3842 |
| `BU_HitPoints`, `BU_Recompute_Hit_Points` | UC:1518, UC:1654 (R6.1e/g) | ported, 1.31 arm; hero arms not ported | |
| `BU_Apply_Battlefield_Effects` | UC:3318 (R6.1c/d) | ported, 1.31 arm; hero item loop not ported | |
| `Calc_Battlefield_Bonuses` | CB:3665 (R6.5d) | ported, 1.31 arm (`dos_combat.js`); hero block not ported. 1.31 callers 0x6B25A and 0x6C65C ([F399](DOS%20reconstructed/F399.combat-start.evidence.md)) and 0x7EB8E ([F424](DOS%20reconstructed/F424.combat-entry.evidence.md)) | Computes the side maxima and imports Darkness and True Light. The city +3 branch is not taken (A34) |
| `BU_UnitLoadToBattle` | CB:2355 (R9-G1a-R1) | reconstructed | Its 1.31 arm makes no battlefield call (CB:2490) |
| combat-start schedule | [F399](DOS%20reconstructed/F399.combat-start.evidence.md); its combat-entry writers in [F424](DOS%20reconstructed/F424.combat-entry.evidence.md) and the battlefield builder in [F425](DOS%20reconstructed/F425.battlefield-builder.evidence.md) and [F426](DOS%20reconstructed/F426.battlefield-walls.evidence.md) | ported (`dos_combat.js`): the entry to the loop, the loader, the pass, the non-input turn, the F424 writers and the battlefield builder; the first action itself and several callees open | D2 |
| class-13 curses (Weakness, Black Sleep) | CB:1829-1976 (F322, F323); store CB:1778 (A32) | reconstructed; ported, 1.31 arm (`dos_combat.js`): the class-13/16 island of `Spell_Resolve`, whose roll takes `Spell_Resistance_Modifier` (G8) and the curse rulings' die (`dosCurseRoll`): a roll no die can pass refuses the curse | Admission, then store, then continuation. The continuation runs `BU_Construct` and the battlefield pass on the target (CB:1880-1906); its three calls write only display fields ([F322](DOS%20reconstructed/F322.evidence.md), *Census of the cast paths' calls*) |
| Vertigo; Mind Storm (class 14) | CB:1979-2031 (F324); CB:2032-2093 (F325) | reconstructed; Vertigo ported through the class-13/16 island, as the row above. Mind Storm ported, 1.31 arm (`dos_combat.js`): the target screen `Combat_Spell_Target_Screen`, the resolver `Spell_Resolve` and its class-14 island | |
| Shatter (class 16) | CB:1764-1800 (A32); continuation CB:1895-1929 (F322) | reconstructed; ported through the class-13/16 island, as the class-13 row | Admission, then store, then the class-13 common tail: record 88 takes no sibling branch (G4) |
| Warp Creature | combat.c `F471_Resolve_Class5` and `Warp_Creature_Writer` ([F250.3 warp](DOS%20reconstructed/F250.3.warp.evidence.md), [F471](DOS%20reconstructed/F471.warp-target-type.evidence.md)) | the named binding depends on the runtime index. Its target type is `0x0A` (G9, [F471](DOS%20reconstructed/F471.warp-target-type.evidence.md)). Ported, 1.31 arm (`dos_combat.js`): the class-5 case of `Spell_Resolve` and the writer, with the curse ruling's roll as the class-13 row | The marked outcome is the draw (ruling) |
| Haste | CB:8088 (F313.D) | reconstructed; ported, 1.31 arm (`dos_combat.js`), through the class-1 island of `Spell_Resolve` | Sets `Combat_Effects` 0x0800 |
| combat unit-enchantment writer (class 1/15) | CB:7522 (F272.3-source, P1.3) | reconstructed for Holy Weapon and the elemental records; ported, 1.31 arm (`dos_combat.js`): the resolver's class-1 island (Haste's store and the enchantment store 131:0x82673) and the screen's presence test (131:0x86468). Berserk is the one card enchantment only castable in combat ([F405](DOS%20reconstructed/F405.spell-eligibility.evidence.md)) | Writes B. The MoM continuation rebuilds the target ([P1.1](DOS%20reconstructed/P1.1.evidence.md)) |
| combat enchantments (Prayer, High Prayer, Black Prayer, Metal Fires, True Light, Darkness, Warp Reality, Mass Invisibility, Blur) | resolver class-`0x0A`/`0x15` case (CB, section F402); readers at UC:3425-3530, UC:3681-3730 and [MoM binary analysis](MoM%20binary%20analysis.md):1808-1830 | reconstructed ([F402](DOS%20reconstructed/F402.combat-enchantment-store.evidence.md)): the store `0x827F9` and the all-unit rebuild; ported, 1.31 arm (`dos_combat.js`), with the prefix's tail. The card's Prayer, High Prayer, Black Prayer, Metal Fires and Blur, and the globals' True Light, Darkness and Warp Reality (cast by player 0), are requests through it; Mass Invisibility has no control | A request skips the target screen (131:0x83C01..0x83C1F) |
| Animate Dead, Raise Dead | combat.c, section F468 ([F468](DOS%20reconstructed/F468.raise-animate-dead.evidence.md)) | reconstructed; not ported. Neither has a card control on 1.31 (§7) | |
| attack routines | `BU_AttackTarget` CB:4208, `BU_ProcessAttack` CB:4624, `Battle_Unit_Defense_Special` CB:2828, `Combat_Effective_Resistance` CB:2572, `Battle_Unit_Attack_Immunities` CB:2648, `Battle_Unit_Attack_Magic_Realm` CB:2701, `BU_CauseFear` CB:2787, `Check_Wall_Of_Fire_Attack` CB:3066, `BU_ApplyDamage` CB:3296, `Battle_Unit_Heal` CB:3438 | reconstructed (R6.2*). Ported, 1.31 arm (`dos_attack.js`): the helpers, the in-city tests `Battle_Unit_In_City_Wall_Box` and `Combat_Grid_Cell_Has_City_Wall`, `BU_CauseFear`, `BU_ProcessAttack` and `Apply_Battle_Unit_Damage_From_Spell` (CB:3167, the Immolation and Wall of Fire Fireball calls) up to their rolls, `Check_Wall_Of_Fire_Attack`, `Battle_Unit_Heal`, and `BU_ApplyDamage` up to its elimination tail. `BU_AttackTarget` is combat resolution's sequence | §2 |
| click on a combat square | `Combat_Click_Grid_Square` CB:9987, `Battle_Unit_Is_Flying` CB:9914, `BU_Can_Reach_Target` CB:9939, `BU_Can_Melee_Across_City_Wall` CB:9959, `Battle_Unit_Attack` CB:10062 ([F442](DOS%20reconstructed/F442.click-handler.evidence.md)) | reconstructed; `Battle_Unit_Attack` only up to its `BU_AttackTarget` call. Ported, 1.31 arm (`dos_attack.js`), and every 1.31 click runs through the handler (`dosRunClick`): the grid cell it reads is stated, since its filler `0x6D3EE` is reconstructed ([F544](DOS%20reconstructed/F544.grid-fill.evidence.md)) but not ported, and so are the movement points it tests, since `Battle_Unit_Moves2` (1.31 `0x9F12D`) is not; the wall arm and the move routine are not ported | Decides whether a click attacks and whether the exchange is ranged or melee |
| hero routines | UC:1217, UC:1382, UC:1477, UC:3067 | reconstructed | Ported with the hero rows, last |

### Gaps for Method B

WIZARDS.EXE 1.31, identified in [MoM binary analysis](MoM%20binary%20analysis.md), *The binaries*.

| Gap | Range | Question | Blocks |
|---|---|---|---|
| G1 | `0x6B110..0x6B459` and its callees; reconstructed in [F399](DOS%20reconstructed/F399.combat-start.evidence.md), whose open questions remain | What does 1.31 run between loading the battle units and the first action: which calls, in what order, and for which units? | the faithful initial recalculation |
| G2 | `[0x8277B,0x828E3)` and the prefix tail `[0xAAF27,0xAB03A)`; reconstructed in [F402](DOS%20reconstructed/F402.combat-enchantment-store.evidence.md), whose open questions remain | Where are the listed combat enchantments stored, and which units does the continuation rebuild? `CE[+0x20]` of the SPELLDAT record, plus 1 when the caster's player is not `_combat_attacker_player`, is set to 1; then every status-0 battle unit of both sides is rebuilt by `BU_Construct` and `BU_Apply_Battlefield_Effects`, its movement points kept | nothing: ported (`dos_combat.js`) |
| G3 | the class-1/15 case `[0xB3041,0xB36D9)` of the overland cast routine `0xB29D4` and the Chaos Channels routine `0xA4EEE`; reconstructed in [F404](DOS%20reconstructed/F404.target-screen.evidence.md); the picker `0x50200` they call with argument 0 in [F404b](DOS%20reconstructed/F404b.target-picker.evidence.md); open questions remain in both | What is the player target screen for an overland unit enchantment? The picker returns only a unit whose `owner_idx` equals `g_BD8C` (`0x50410..0x50419`, carried through the stack popup's same-owner filter `0x5ED3B`), and tests nothing else about it. Then a re-pick loop: the unit must not carry the spell's own mask bits, and fourteen spell-specific tests refuse an existing ability or incompatible enchantment, a Fantastic or Undead unit for the class-15 records, and a Fantastic or Chaos Channelled unit for Chaos Channels | nothing |
| G4 | `0x822E9..0x82384`; answered in [F322](DOS%20reconstructed/F322.evidence.md), *Shatter (record 88) takes the same continuation* | Do the sibling spell-id tests at `0x822ED..0x8235D` divert record 88 (Shatter) before the common tail? No | nothing |
| G5 | collated in [F398](DOS%20reconstructed/F398.records.evidence.md) | The bytes and signedness it marks unresolved; the player and battlefield fields it does not collate | a port read of any of them |
| G6 | `0x99150`, `BU_ProcessAttack` `[0x999C9,0x9A587)`, `[0x9A587,0x9A857)`; reconstructed in [F412](DOS%20reconstructed/F412.lightning-resist.evidence.md), whose open questions remain | Is there a 1.31 engine field for Lightning Resist? No: ranged type 102 sets Armor Piercing unconditionally (131:0x99B46..0x99B52), nothing clears it, and the defence routine halves on it with no defender test; no immunity-mask bit is keyed to type 102 | nothing: the control is not offered on 1.31 (C8) |
| G7 | `03E0:0052` → `0x9EFE3`, `03E0:0057` → `0x9F046` (CB:5029-5047); reconstructed in [F413](DOS%20reconstructed/F413.city-wall-tests.evidence.md), whose open questions remain | What do the in-city test and the wall-square test read? | nothing: both are ported (`dos_attack.js`) |
| G8 | `0380:0020` → `0x84DF8..0x84EAD`, called at `0x81E4E`; reconstructed in [F470](DOS%20reconstructed/F470.spell-adjustment.evidence.md), whose open questions remain | What does `0x84DF8` return for each spell record? A fixed value for 20 records, 0 for every other | nothing: ported as `Spell_Resistance_Modifier` (`dos_combat.js`) |
| G9 | the target screen's class-5 body `0x85C8E`; reconstructed in [F471](DOS%20reconstructed/F471.warp-target-type.evidence.md), whose open questions remain | What target type does it store for record 89, and which screen path does that type take? `0x0A`, the class-13 curses' type; outside the F250.4/P1.3 splice the path runs only the `controller_idx` test `0x85F0F` and the type-`0x0B` test `0x85F31` | nothing: ported (`dos_combat.js`) |

### One click, re-derived

The example is a High Men Swordsmen with Holy Weapon, Lionheart, Prayer and Shatter.

1. Under D1, the overland writer ORs Holy Weapon (0x00800000) and Lionheart (0x04000000) into P.
   Admission for this step is the G3 screen: neither unit carries either spell's mask bits.
2. The combat loads under D2. For each unit, `Load_Battle_Unit` calls `BU_Construct`:
   - To_Hit is set (UC:2308).
   - The weapon quality block runs (UC:2467).
   - The inline Holy Weapon block reads P|I and writes B, `melee_tohit` +1 and `Weapon_Plus1` (UC:2602-2636).
   - `BU_Apply_Specials(P|I, M)` applies Lionheart: melee +3 and resist +3 (UC:869-882).
   - `BU_HitPoints` adds Lionheart's +3 hits from P (UC:1538-1539).

   After the load, `Calc_Battlefield_Bonuses` runs, then each preparation pass runs
   `Calc_Battlefield_Bonuses` and `BU_Construct` and `BU_Apply_Battlefield_Effects` per unit. The
   battlefield pass's Prayer block reads the unit's side slot (UC:3452-3462).
3. Before the first action Prayer's slot is zero (D2). A Prayer cast sets `CE[0x0C]`, or `CE[0x0D]` when the caster's player is not `_combat_attacker_player`, and rebuilds every status-0 unit ([F402](DOS%20reconstructed/F402.combat-enchantment-store.evidence.md)).
4. Shatter runs in three stages:
   - Admission (CB:1764-1776): the target must not be player 0's unit, and its race must be below 0x0F.
   - Its resistance roll is taken as failed (CLAUDE.md). The store sets `Combat_Effects |= 0x10` (CB:1791).
   - The continuation rebuilds the target with `BU_Construct` and the battlefield pass (CB:1895-1929, G4). That pass sets melee and ranged above 1 to 1 (UC:3888-3898).

The sketch had a separate step 5. That step does not exist: the battlefield pass runs inside the
load and inside each continuation.

## 2. Module layout

All modules are `data-scope="core"` plain scripts at the top level of `Calculator/`.

| File | Holds |
|---|---|
| `port_trace.js` | The write recorder `put(rec, field, value, site)`. It wraps the value to the field's width. When tracing is on, it also logs the routine stack, the field, before, after and the site |
| `dos_records.js` | Record schemas (field, offset, width, signedness) and the per-build constant tables |
| `dos_unitcalc.js` | The UC routines |
| `dos_combat.js` | `Calc_Battlefield_Bonuses` and the CB admission, store and continuation routines |
| `dos_overland.js` | The overland cast's target screen, picker and writer (overland.c) |
| `dos_attack.js` | The deterministic parts of `BU_ProcessAttack` and its helpers |
| `dos_translate.js` | Card and globals → engine state; the request list and its assumed order; the support table |
| `dos_run.js` | One click: overland requests, load, combat requests, and the published records for each side |

- **One function per engine routine**, with the same name, arguments and control flow. A
  reconstruction's `#if BUILD` becomes `if (BUILD === …)` at the same site (D3). An opaque
  callee that nothing modelled depends on becomes a named no-op stub (for example
  `Unit_Moves2`, movement), so the call sequence stays visible.
- **Every record write goes through `put`.** Its site is `<routine>@<build>:<address>`, the
  reconstruction's annotation for that statement. `tools/port_site_audit.js`, run by
  `npm run citations`, resolves it. A field outside the schema halts.
- **The hover chain is the write log**, filtered by record and field (`dosStatChains`,
  `dos_run.js`). It starts from the `unit_types` value the card states and ends at the final
  field. Tracing is off in the matrix, which runs the same functions. The `Gold_*`/`Grey_*` accumulators feed the card's
  bonus/penalty display.
- **Request order.** The assumed order within immunities, buffs and debuffs is the request list
  (`DOS_REQUEST_ORDER`, `dos_translate.js`).
- **`steps.js` stays, trimmed.** The CP 1.60, CoM 1 and modern combat readers run their
  attack-specific sequences on its step runner and read its version scopes; the 1.31 readers read
  the ported attack routines. It goes when the last of those versions' readers does.

**Where combat resolution reads the records.** The port publishes each side's `_UNITS` row, its
`BATTLE_UNIT` and the combat globals as they stand at the click. Combat resolution keeps its
exact-distribution machinery:
- `engine.js`;
- the joint state and phase application in `combat_state.js`;
- phase composition in `combat.js` and `combat_phases.js`.

Every per-unit fact it uses comes from the ported attack routines, called on the records:
- attack strength, flags, realm and To-Hit, from the `BU_ProcessAttack` prologue (CB:4624-4760);
- immunities (CB:2648);
- defense special, including city walls and Bless (CB:2828, CB:5029-5064);
- effective resistance (CB:2572);
- fear (CB:2787);
- Wall of Fire (CB:3066) and the spell damage of it and of Immolation (CB:3167).

The engine's random loops are replaced by distributions: `CMB_AttackRoll` (CB:2498),
`CMB_DefenseRoll` (CB:2520), the resistance rolls and the Blur loop. The 1.31 port publishes, per
attack call the click makes, `BU_ProcessAttack` run up to its rolls: what each roll is made with,
and a chain for each defense and resistance (`dosCombatUnitViews`, `dos_run.js`). A rebuild the
engine makes inside an attack runs in each joint-state cell that reaches it:
`Battle_Unit_Heal` → `BU_Construct` + battlefield pass (CB:3653-3659), for Life Steal's heal
(CB:5236). A 1.31 cell carries each side's battle record, the fields that heal writes, beside the
click's damage so far, which `BU_AttackTarget` keeps pending (`mom131CellState`, `engine.js`). The
port runs the heals at the click, over every record the side's calls can reach
(`dosLifeStealHealTable`, `dos_run.js`), because the matrix resolves in a worker that loads only
the combat sources; the cells read that table.

**Measured old read surface.** These counts are `grep` totals over the seven
`Calculator/combat*.js` files.

| Read | Count |
|---|---|
| `hasAbil(` | 165 occurrences on 153 lines: combat.js 22, combat_abilities.js 34, combat_effects.js 45, combat_fear_and_touch.js 1, combat_phases.js 33, combat_special_attacks.js 30, combat_state.js 0 |
| of which inside stat-writing code the cutover deletes | 42: `getAbilityStatSteps` combat_abilities.js:719-1747 (24); appliers combat_effects.js:64-281 (11); `applyDoomUAHalving`/`normalizeCombatUnit` combat_phases.js:341-393 (7) |
| combat readers to re-point | 123 `hasAbil(`, 7 `abilVal(`, 8 direct `abilities.<key>`; 83 distinct keys |
| result scalars, as `.field` tokens (may include same-named fields of other objects) | `.abilities` 176, hp 80, def 33, res 27, undeadDamage 20, rangedType 17, atk 16, rtb 15, irrecoverableDamage 14, unitType 13, thrownType 12, figs 9, toHitMelee 8, effectiveGazeRanged 8, toHitRtb 7, toHitImmolation 7, cityWallBonus 5, isHero 5, weapon 5, modernRiderRecords 5 |

## 3. The other versions

**CP 1.60 and CoM 1** use the same DOS files. Each routine gains the reconstruction's `CP160` and
`COM1` branches at their sites, which UC and CB already hold. Build-specific pieces:
- per-build constant aliases (UC:26-64; for example `UE_BLOOD_LUST` = `UE_BERSERK`);
- CoM 1's level and mana tables (UC:2735-2753);
- CoM-only routines: `Set_Mana_Max_From_Table` UC:2716, `Eternal_Night_Penalty_0x90B11` UC:4052,
  the all-slot rebuild CB:5724, and the summon conversions in `BU_UnitLoadToBattle` (CB:2450-2490);
- the relocated Holy Weapon tail in Specials (UC:924-967).

**CoM2 and Warlord** get `modern_*.js` files. The two share one `Caster.exe`
([Caster binary README](Caster%20binary/README.md):3-4, :30-33), so they share its compiled
routines. They differ in INI data and scripts.
- **Records:** `unitT` (`Script source/CAS reference/Typedec.pas`:161), `BaseUnits`/`Units` (:336),
  `WizardT` (:47), `CombatdataT` (:372).
- **Routines:** `RecalculateUnits` and its callees (`Caster binary/Units.RecalculateUnits.pas`:61-70);
  `ValidUnitSpellTarget` ([F264.1](Caster%20binary/F264.1.evidence.md));
  `CombatSpellEffect` (`F250.2.combat.reconstruction.md`); `CombatSummonUnit`; `ApplyAttack` and
  its helpers.
- **Scripts:** each version's `.CAS` labels on the modelled path are ported by hand, one function
  per label. They are called where the binary calls `RunScript`
  ([CoM2 binary analysis](Caster%20binary/CoM2%20binary%20analysis.md):118). The scripts are
  under `Script source/CoM2 1.05.11 base/` and `Script source/Warlord 1.5.12.9/`. The CAS
  bracket ruling and the Mystic Surge rulings apply inside those functions.
- **Data:** INI constants are data tables ([CoM2 data tables](CoM2%20data%20tables.md)). Rosters
  come from `UNITS.INI`, as now.

## 4. Cutover: what goes and what stays

D5 fixes when this happens.

| Deleted | Detail |
|---|---|
| `Calculator/stats.js`, `stats_sequence.js`, `stats_manifests.js`, `stats_origins.js`, `stats_identity.js`, `cast_execution.js`, `dos_stat_schedule.js`; `steps.js` down to its version scopes | The flat path, the whole-run selection, the qualification ledgers and the duplicate field sets with their copying code (e.g. `modern:nativeRecordProjection`, `projectDosNativeAbilityFields`). The card's unit identity and the special-unit table moved to `card_state.js` |
| stat-writing code in combat modules | combat_abilities.js:719-1747; combat_effects.js:64-281; the stat writes in combat_phases.js:341-393 |
| the readers of versions without a port | `combat_effects.js`, `combat_abilities.js`, the step runner, and each combat module's arms for them; a version's readers return with its port |
| `card_state.js` derivation projection | `cardStateToDerivationInput` and its helpers. Card state, persistence, `presetToCardState` and the version-gating pass stay |
| instruments | `tools/derivation_equivalence.js`, `derivation_equivalence_diff.js`, `bench_derive_unit_stats.js`, `ability_read_census.js` |
| unit-check families | See the TESTS.md proposals |
| PROVENANCE entries of deleted code | Removed by `tools/rebind_provenance_anchors.js --write` |

| Kept | Why |
|---|---|
| `Reference docs/` reconstructions and evidence | They are the sources of the port |
| `units_*.js` and their generators; `Unit rosters/` | Roster data. The DOS port adds `unit_types_mom131.js` and its generator |
| `engine.js`, `combat_state.js`, `combat.js`, `combat_phases.js`, `combat_special_attacks.js`, `combat_fear_and_touch.js` | Distribution machinery, reading the ported attack routines |
| `abilities.js`, `enchantments.js`, `ability_gating.js`, `data.js`, UI files | Control definitions, tooltips and gating. A tooltip is re-checked when its routine lands |
| fixtures (`presets_*.js`, `test_tree.js`) | Their `expected` blocks are the targets |
| citation, quotation, generator and derivation-verifier tools | Unchanged |

## 5. Fixtures and the page during the rebuild

- **Support table.** Each version has one table in its translator. It lists the controls and
  values the port executes. An input outside it makes the translation return `unsupported`
  with the list, rather than throw. An out-of-range value still halts.
- **`npm test`.** A fixture is pending when its translation is unsupported. The runner prints
  the pending count and inputs per version. A supported fixture that throws or misses fails.
  "Nothing checked halts" stays, so the first cutover commit must carry a passing 1.31 slice.
  Resolved-version counts are 424 for mom_1.31, 53 for 1.60, 139 for CoM 1, 277 for CoM2 and
  532 for Warlord. Coverage shrinks only by an edit to a support table, or to the reasons the
  1.31 run adds after it (`portResolveCards`, `dos_run.js`), which shows in the diff.
- **Expected blocks are not edited to match the port.** When a fixture and the port disagree, the
  reconstruction decides, or the F391 oracle if it lands. A changed expectation cites that source.
- **Page (INV-5).** When the version or any stated input is unsupported, the results area names
  the unsupported inputs and draws no distribution. No exception reaches the console. The
  matrix shows a dash in an unsupported cell, with the reason on hover, and computes the rest.
  All five versions stay selectable.

## 6. Open TASKS rows

These are recommendations; the user decides. They were applied to `TASKS.md` on 2026-09-26.

| Disposition | Rows |
|---|---|
| **Replaced** (they serve the abandoned mechanism): delete at cutover | F279.5a, F279.5b1–b22, F279.5c1–c29, F279.5d, E01, E02.c, B01.Dh, B01.Mh, B02.Dh, B02.Mh, B03.Dh, B04.Dh, B04.Mh, T07.Dh, T07.Mh, H01.a–e, F257.3, F389, F356, F305, F240, F182, F297, F298, F336 (its origin-form half), F159.1–4, F129, F284.1, F284.2 |
| **Absorbed** (their finding becomes acceptance for the port row of that version) | DOS: C01.a.D, C01.b.D, C01.c.D, C04.c.D, C07.c.D, C07.d.D, F330, F331, F384. CoM 1: F230, F300, F301. Modern: C13.a–c, C05.c.M, C05.d.M, F372, F375, F376, F352–F355, F357, F358–F367, F373, F280, F283, F285, F286, F295, F296, F299, F362, F386 |
| **Standing** | evidence rows F307, F344, F349, F363, F387, F290–F292, F345, F385; combat rows F226.2, F229, F233, F215.1, F153, T8.1–T8.5; UI rows F318, F321, F334, F335, F269, F270, F278, F140, F151, F128, F146, F378–F383; F41.1–F41.4, M3; Q1, Q2, Q6, Q8, Q12, Q19, Q21, Q26; H1, H2; T15, F115, F238, F265; F147 (paused) |

## 7. Controls mapped to engine state, MoM 1.31

The offered set is 84 definition rows (37 ability, 47 enchantment), plus the card base rows and
the globals frame. It was evaluated headlessly through `abilityUiDefs()` and
`abilityVersionGated()`. The matrix drawers use the same definitions and the same mapping. Its
unit filters iterate `_UNITS[].type`.

**Card base rows**

| Control | Engine state |
|---|---|
| Unit, Special unit | `_UNITS[].type` → one `unit_types` row (the raw rows are `unit_types_mom131.js`) |
| Hero | `_UNITS[].Hero_Slot > -1` (UC:2437). Hero rows come last |
| Fantastic, Base race / realm, Figures, Melee, Defense, Resistance, Hit Points | `unit_types` Abilities `UA_FANTASTIC`, race, Figures, Melee, Defense, Resist, Hits |
| Rng/Thr/Breath/Gaze type and value | `unit_types` ranged_type and Ranged: one shared slot, as in the engine |
| DOS special (magnitude and flags) | `Spec_Att_Attrib` plus attack_attributes/Attribs_2 bits (CB:4958-4984, CB:3775-3790). Poison moves the byte to `Poison_Strength` (UC:2140-2147). The card is already engine-shaped here (`card_state.js`:751-770), except that Poison, Holy Bonus and Resistance to All set their bits only at a positive signed byte, as every shipped row carrying one has it (`dos_translate.js`, `specialFlagsPositiveOnly`) |
| To hit (C1) | `unit_types` To_Hit (UC:2308). `ranged_tohit` is zeroed at load and in the constructor (UC:2011, UC:2313); the card shows the melee and the shared chance the record holds at the click |
| To block (C2) | no control: `toblock` is zeroed (UC:2015, UC:2316), and in 1.31 only Lucky (UC:2424) and Prayer (UC:3425-3467) raise it; the card shows the chance the record holds at the click |
| City position | the unit's current square (`cgx`, `cgy`): outside the 4×4 at 5..8 × 10..13, one of its twelve outer squares, or one of its inner four. The pairs of squares of those kinds at the click's distance are taken in row order (`dosCitySquarePairs`), and the units stand on the first pair on which the click handler reaches its `BU_AttackTarget` call, or on the first pair when none does (`dosRunClick`); the click is refused where no pair exists. The engine's placement is not ported. `BU_ProcessAttack` adds +3 defence draws when the defender stands on an outer square whose `walls[]` word is 1 and `walled` is 1, +1 on the inner four or another word, and nothing unless the defender is inside and the attacker outside ([F413](DOS%20reconstructed/F413.city-wall-tests.evidence.md), CB:5029-5047) |
| Level | the base experience, Normal to Elite: `_UNITS[].XP` is `TBL_Experience[level]`, and the stored `_UNITS[].Level` (UC:2772, ladder UC:2963) is `Calc_Unit_Level`'s return, stored by `dosRunClick` before the overland requests (CLAUDE.md, *Rulings*; F486, F505) |
| Weapon Type | `_UNITS[].mutations & 0x03` (UC:2467) |
| Damage Taken | the damage at the click (CLAUDE.md, *Rulings*): `_UNITS[].Damage` (UC:2190-2197) is stated 0, and the card's damage is applied as regular damage through `BU_ApplyDamage` (CB:3296) after the combat-start passes (`dosRunClick`) |

**Ability controls**

| Controls | Engine state |
|---|---|
| fire, stoning, missile, illusion, cold, magic, death, poison and weapon immunity | Attribs_1 `USA_IMMUNITY_*` (UC:67-76) |
| lucky; caster | Attribs_1 `USA_LUCKY` (UC:77); `USA_CASTER_20` or `USA_CASTER_40` (UC:78-79) |
| fear, immolation | Attribs_2 0x20, 0x08 (UC:84-85) |
| holyBonus, resistanceToAll | Attribs_2 0x80, 0x40 (CB:285-286), with the magnitude in `Spec_Att_Attrib` |
| armorPiercing, firstStrike, poison, lifeSteal, destruction, illusion, stoningTouch, deathTouch, dispelEvil, supernatural | attack_attributes `ATT_*` (UC:141-153, CB:80-95) |
| stoningGaze, deathGaze, doomGaze | ranged_type 103/105/104 (CB:74-76). Multiple Gaze sets Doom (CB:4768-4770) |
| doom (C6) | not offered: no 1.31 `unit_types` row carries `ATT_DOOM_DAMAGE`. The engine sets it for the multiple gaze (CB:4768-4770), against a defender in Black Sleep (CB:5022-5024), and from a hero item's Chaos power (UC:1489-1490) |
| largeShield, longRange, negateFirstStrike, nonCorporeal, invisibility, createUndead | Abilities `UA_*` (UC:89-94, CB:113-118) |
| undead | `_UNITS[].mutations` `UM_UNDEAD` (UC:126), read in Specials at UC:763 |
| charmed | hero template `HSA_CHARMED` (CB:216). Hero rows |
| lightningResist (C8) | not offered: 1.31 has no such field (G6) |

**Enchantment controls**

| Controls | Engine state and writer |
|---|---|
| holyWeapon, lionheart, holyArmor, trueSight, bless, righteousness, invulnerability, resistMagic, resistElements, elementalArmor, wraithForm, flameBlade, ironSkin, stoneSkin, giantStrength, eldritchWeapon, berserk, blackChannels, guardianWind, and the magicImmunity, invisibility, immolation and fear (Cloak of Fear) enchantments | a `UE_*` bit (UC:26-64). It goes in P when the spell's SPELLDAT record admits an overland cast (D1), otherwise in B through the class-1/15 writer |
| haste; weakness, blackSleep, vertigo, mindStorm, shatter, warpAttack, warpDefense, warpResist | `Combat_Effects` bits (UC:107-118), through the §1 routines |
| prayer, highPrayer, metalFires, blur | the unit's side slot in `combat_enchantments[]` |
| blackPrayer | the enemy side's slot (UC:3717-3730) |
| holyArms | `players[owner].holy_arms` (UC:2607) |
| charmOfLife | `Globals[OE_CHARM_OF_LIFE]` (UC:303, UC:1622) |
| crusade | `Globals[OE_CRUSADE]`, read by `Calc_Unit_Level` (131:0x977DC) and again by `BU_Recompute_Hit_Points` (131:0x8E8C3) |
| warlordRetort | `players[owner].warlord` (+0x065), read by `Calc_Unit_Level` (131:0x977BA) |
| eternalNight | not offered (C7): its one stat read sets the Darkness slots (CB:3692-3712, 131:0x9A8E1), and `Globals[OE_ETERNAL_NIGHT]` is stated 0. `scan_mom_binary.py census PL` finds eleven other 1.31 accesses of `+0x482`: two in the combat routine's call closure (root 0x6B110), both display (the enchantment icon list 0x7A10C and the icon count 0x7A36B, read at 0x6B5C6 and 0x771D7 to pick a picture), and nine outside it |
| ccDefense, ccFlight, ccFireBreath | `_UNITS[].mutations` 0x04/0x08/0x10 (UC:123-125), admitted by `Apply_Chaos_Channels`' rejection tests |
| Received holy bonus, Received res. to all | a contributor to the side maxima that `Calc_Battlefield_Bonuses` computes (CB:3775-3790) and `BU_Apply_Battlefield_Effects` reads (UC:3381-3403) |
| heroism (C4) | `UE_HEROISM` (UC:54), an overland cast whose writer stores `Calc_Unit_Level`'s return in `_UNITS[].Level` (131:0xB3725, 0xB3738; F486) |
| animated | not offered: the one mark of Animate Dead the click reads is `UM_UNDEAD` (131:0xAB782), which the undead control states ([F468](DOS%20reconstructed/F468.raise-animate-dead.evidence.md), *Animate Dead*) |
| raiseDead | not offered: nothing Raise Dead writes marks the unit; its figures and front damage are Damage Taken's, and its clears a card with no request marked ([F468](DOS%20reconstructed/F468.raise-animate-dead.evidence.md), *Raise Dead*) |
| combatSummoned (C3) | not offered: in 1.31, "summoned" is a unit-type predicate (CB:4188-4205) |

**Globals frame**

| Control | Engine state |
|---|---|
| True Light, Darkness, Warp Reality | the attacker and defender slots, which the readers OR (UC:3474, UC:3490, UC:3711). True Light and Darkness each state that end state however it was reached (Darkness: the spell, Eternal Night, Cloud of Shadow; True Light: the spell, Heavenly Light) |
| City walls | the city record's walls byte `+0x42` (1 for Damaged or Intact, −1 for None), which the builder turns into `walled` and `walls[]` (F413, *Writers*); Damaged states every outer word 2, Wall Crusher's damage |
| Wall of Fire, Wall of Darkness | the city record's enchantment bytes 0x00 and 0x17, which the builder turns into `battlefield->wall_of_fire` and `wall_of_darkness` (F426); `Check_Wall_Of_Fire_Attack` (CB:3066) and `Check_Attack_Ranged` (CB:4090) read them with the units' squares |
| Strategic defender | `_combat_attacker_player` and `_combat_defender_player`: the players of the other card's side and of this one. A city belongs to it. A city is stated on the combat square (a `_CITIES` record, `g_9284` 1 and `g_9286` its index; [F398](DOS%20reconstructed/F398.records.evidence.md), *City record*) whenever a card stands inside, the walls are not None, or a city enchantment is set |
| Player 0 holds Chaos Surge (C5) | player 0's `Globals[OE_CHAOS_SURGE]`, which 1.31 reads for the units of both sides (UC:2519-2539); player 0 is card A's side (CLAUDE.md, *Rulings*) |
| Node aura | `_combat_node_type` 0/1/2 (UC:3336-3346) |
| Ranged attack; Ranged attack distance | the click's distance, 1 for a melee click; the exchange is the engine's: at distance 1 `Battle_Unit_Attack` chooses the ranged or the melee exchange whatever the card states (CB:10062-10131, [F442](DOS%20reconstructed/F442.click-handler.evidence.md)); `Range_To_Battle_Unit` from positions (CB:2763) |

**Findings**

- **No engine counterpart:**
  - lightningResist (not located)
- **Engine inputs no control states:**
  - which side is player 0: admission (CB:1764-1772, CB:1851-1852). See D4
  - Cloud of Shadow and Heavenly Light: city enchantment bytes the translation states 0 (CB:3673-3682, `0x9E8C0`)
  - Mass Invisibility (UC:3703-3708)
  - `Combat_Effects & 0x0400`, meaning unknown (UC:3733-3739)
  - item and hero state
- **Value sets differ:**
  - Caster is a boolean where the engine has two bits (only mana_max reads them in 1.31, UC:2387-2390)
  - Warp's three bits and Chaos Channels' three mutations each come from one random spell; the controls state the outcome
  - Received holy bonus is one number where the engine takes a side maximum
- **Grouping departs from where the engine keeps the fact:**
  - side slots on the unit card: Prayer, High Prayer, Black Prayer, Metal Fires, Blur. This is equivalent with one unit per side
  - wizard facts on the card: Holy Arms, Charm of Life. The contract counts these as conditions of the owning wizard
  - a persistent mutation among the template abilities: undead
  - side maxima on the card: the two Received controls

**Control changes.** Made on the page, with the saved-state rule each states (`migrateRetiredDosChanceControls`, `ui_state.js`). A fixture side that still states a DOS `toBlkMod` or a `toHitRtbMod` is pending (`presetUnstatableDosInputs`, `card_state.js`).

| # | Change | Category | Saved-state consequence |
|---|---|---|---|
| C1 | DOS: one "To hit" control replaces To hit melee and To hit rng/thr/breath (template To_Hit) | faithfulness | Equal values migrate. Unequal values halt, naming both. A state stating only To hit melee restores it as the one To hit: it cannot be told from a current state |
| C2 | DOS: the base To block control goes; the modern record's is hidden and stated 0 | faithfulness | 0 is dropped. Any other value halts |
| C3 | 1.31: combatSummoned is not offered | other | The version-gating pass clears it |
| C4 | 1.31: a Heroism control | faithfulness | New id. An older state reads it as off |
| C5 | 1.31: Chaos Surge is stated as "player 0 holds Chaos Surge" (`chaosSurgeHeld`); the count is not offered | faithfulness | A count above 0 migrates to true; the matrix adds the row |
| C6 | 1.31: Doom Damage is not offered | faithfulness | The version-gating pass clears it |
| C7 | 1.31: Eternal Night is not offered; the Darkness global states the end state | other | A marked Eternal Night on either card migrates to Darkness unless Heavenly Light is on (131:0x9A8F1); the matrix migrates side rows when it loads under 1.31 |
| C8 | 1.31: Lightning Resist is not offered | faithfulness | The version-gating pass clears it |

## 8. Contract changes

The drafts are in `PROPOSALS.md`, appended on 2026-09-24 under F390.

## Open decisions

| # | Decision | Recommendation |
|---|---|---|
| D1 | A marked unit enchantment whose spell can be cast overland is an overland cast into P, applied before the combat loads, admitted by the player target screen ([F404](DOS%20reconstructed/F404.target-screen.evidence.md), [F404b](DOS%20reconstructed/F404b.target-picker.evidence.md), G3): a unit of player `g_BD8C` only | yes |
| D2 | The combat loads through the 1.31 combat-start schedule ([F399](DOS%20reconstructed/F399.combat-start.evidence.md), [F424](DOS%20reconstructed/F424.combat-entry.evidence.md)): the loader's `Load_Battle_Unit` per unit, `Calc_Battlefield_Bonuses` at 0x6B25A, the preparation pass, and with the attacker the player in `g_BD8C` the defender's non-input turn and a second pass before the click. Before the first action the combat enchantments are zero except `CE[1..3]`, so the pass's enchantment-gated branches do not run in passes 1 and 2. A combat-enchantment control is a request through the F402 store after the combat start, never a slot write | resolved by F399 and F424-F426 for the load; the store by F402 (G2), ported, with the three globals as requests |
| D3 | DOS routines are ported once with the reconstruction's `BUILD` branches, rather than as one body per build | yes |
| D4 | Each DOS request is admitted through the human (player 0) target screen, relative to the side the spell addresses | yes |
| D5 | Delete-first cutover: the commit that deletes the old derivation also wires the port and carries a passing 1.31 slice. The alternative is to build beside the old code and delete at 1.31 parity, which keeps two paths for the duration | yes, delete-first |
