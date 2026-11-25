# DOS reconstruction — conventions

Address-backed reconstructions of the three DOS builds, produced by **R6**. This is the DOS
counterpart to `Reference docs/Caster binary/`, and the conventions differ because the target
does: `Caster.exe` is Delphi, `WIZARDS.EXE` is Borland C++ 1991.

Binary paths and md5s live in `Reference docs/MoM binary analysis.md`, *The binaries* — the single
home; verify the hash before trusting any offset. Execution rules live in the project's
`CLAUDE.md` and `AGENT_WORKFLOW.md`; work state lives in `TASKS.md`.

## Language and layout

Artifacts are **C**, not Pascal. Use ReMoM's `MoX/src/MOM_DAT.h` type and field names
(`BATTLE_UNIT`, `ranged_type`, `Spec_Att_Attrib`) so the two are directly comparable — ReMoM is
the orientation source we most need to check *against*, and divergence is only visible if the
vocabulary matches.

| File | Holds |
|---|---|
| `unitcalc.c` | Overland `Create_Unit`; battle-unit constructor, stat recompute, `BU_Apply_Specials`, and their callees |
| `combat.c` | Combat dispatch, target admission, spell resolution, `BU_AttackTarget`, and `BU_ProcessAttack` |
| `overland.c` | Overland spell writer and post-store dispatch continuations |
| `dos_globals.h` | Everything more than one source defines: raw DS slot constants (machine-state accesses retain their live DS), the record field-bit and value tables, `Random`'s prototype |
| `spelldat.c` | Source-shaped `SPELLDAT.LBX` records materialized by dedicated table-reconstruction items |
| `unitview.c` | MoM 1.31 unit statistics window: its stat rows and their icon drawers |
| `<ID>.evidence.md` | One item's coverage ledgers, counts, findings and any `disputed` rows |
| `R6.version-differences.md` | Merged three-build difference index and overlay-aware call closure |
| `F789.cp160-diff-map.md` | Every MoM 1.31 → CP 1.60 byte difference in `WIZARDS.EXE` and `SPELLDAT.LBX` by routine, overlay export and data table; the overlays CP 1.60 relinked; the *Rulings* addresses (instrument `tools/dos_diff_map.py`) |
| `F816.com1-diff-map.md` | MoM 1.31 → CoM 1 alignment of `WIZARDS.EXE` and `SPELLDAT.LBX`: CoM 1's layout, how far each reconstructed routine differs, the port's write sites and the *Rulings* addresses at their CoM 1 offsets, and the data tables (instrument `tools/dos_diff_map.py`) |
| `F449.1.com1-records.evidence.md` | CoM 1 record layouts against F398: the unchanged anchors, the divergences (`Move_Flags` width, `BATTLE_UNIT +0x1B`, `Grey_Hits`, `_UNITS.in_tower` at `+0x13`, `unit_types +0x19`/`+0x1D`, the builder's `city_walls == 1`, node fields), and the *Rulings* addresses' counterparts |
| `F449.3.com1-click.evidence.md` | CoM 1 pass over the click path (F442, F549), the grid fill and cost grids (F544, F571, F580, F559) and the redraw/`Image_Effect` path (F509, F576, F577, F572, F579): each routine's disposition, the fragment `0x6C5C0`, the rewritten `FUN_75B58` and `0x9E544`, the wall arm's and continuation's ammunition and `Move_Flags` changes, placement `0x87823`, the distance-1 test and the *Rulings* addresses (source in `combat.c`) |
| `F449.5a.com1-constructor.evidence.md` | CoM 1 diff pass over `BU_Construct`, `BU_Apply_Specials`, `BU_Apply_Level_Bonus`, `BU_HitPoints` and `BU_Recompute_Hit_Points`: the overlay-116 layout and why F816 matches under half, each port write site's CoM 1 address, Land Link's two gates, the routines' type-row tests and Chaos Surge loop; one fill ledger row (source in `unitcalc.c`) |
| `F449.5b.com1-battlefield.evidence.md` | CoM 1 diff pass over `BU_Apply_Battlefield_Effects`, `Calc_Battlefield_Bonuses` and `Load_Battle_Unit`: the hero-aura groups and their hero bits, Terror's and Supreme Light's `Move_Flags` bits, the recompute's `Battle_Unit_Moves2` call, the all-unit rebuild ending `Calc_Battlefield_Bonuses` and its callers, each unmapped port write site's CoM 1 address (source in `unitcalc.c` and `combat.c`) |
| `F449.5c.com1-level-creation.evidence.md` | CoM 1 diff pass over `Calc_Unit_Level` (the `0x97` type compares, the experience table), `Create_Unit` (the Alchemy race test, Orihalcon, Settlers) and `Apply_Chaos_Channels`, and F505's `_UNITS[].Level` writers, with CP 1.60's identity; ledgers (source in `unitcalc.c`) |
| `F449.5d.com1-attack.evidence.md` | CoM 1 attack resolution: the diff pass over `BU_AttackTarget`, `BU_ProcessAttack`, the defence, immunity, resistance and roll helpers, `BU_CauseFear`, `BU_ApplyDamage` and `Battle_Unit_Heal`; `Random`'s 13-bit word and die weights; CoM 1's `Target_Unit_Value` `0x9B590`; where Supernatural is tested; ledgers (source in `combat.c`) |
| `F449.5e.com1-spell-resolution.evidence.md` | CoM 1 diff pass over the combat spell resolver (entry, exit, classes 5, 10/21 and 13/16), the prefix tail and Animate Dead; each combat-castable CoM 1 control's record, class, store and continuation; com1 ledgers (source in `combat.c`) |
| `F449.5f.com1-target-screen.evidence.md` | CoM 1 diff pass over the combat player target screen and its class table: every byte cluster and its reader, the class-0/5 bodies' AL stores and type-5 default, class-16 type 11 for Possession, the class-13/16 store tails' NOP fill, and each spell compare's CoM 1 record (source in `combat.c`) |
| `F449.5h.com1-movement-walls.evidence.md` | CoM 1 diff pass over `Battle_Unit_Moves2`, `Unit_Moves2`, `0x9E8C0` (Cloud of Shadow / Uranus' Blessing combat-enchantment stores, the Guardian-node Heavenly Light call), `0x9E979`, `Check_Wall_Of_Fire_Attack`, `0x9F7B8` and `0x9EAAF`, and the wall-box/cell tests; `Battle_Unit_Moves2`'s callers; the movement Rulings' CoM 1 counterparts; com1 ledgers (source in `combat.c` and `unitcalc.c`) |
| `F290.com1-best-weapon.evidence.md` | MoM 1.31 and CoM 1 `City_Best_Weapon` `0xED297` and its square collector `City_Catchment_Squares` `0xC008C` (Method B): the Alchemists' Guild / Uranus' Blessing / Evil Presence gate, the Mithril, Adamantium and Orihalcon square values, the Orihalcon bit and its battle effect (source in `unitcalc.c`) |
| `F455.3.com1-summon.evidence.md` | CoM 1 combat summon: the resolver's class-0 case and the slot placement `FUN_75BE4` (Method B), `BU_UnitLoadToBattle`'s conversions, the arrival call's and the exit's writes, what `wp == 9` means, the oracle agreement (source in `combat.c`) |
| `F456.com1-click-port.evidence.md` | CoM 1 click port: the facts the port needed (Ice Bolt is type 34, Fireball's CoM 1 SPELLDAT bytes, F659's heal rebuild re-checked, the death rebuild, the grid-fill fragment and the instruments, First Strike's defender test) and its game checks |
| `F457.1.com1-overland-requests.evidence.md` | CoM 1 overland unit-enchantment requests: methods per routine, the spell-load helper `0xB2AEC`, the 26 SPELLDAT records, port decisions, oracle checks |
| `F457.2.com1-combat-requests.evidence.md` | CoM 1 combat unit enchantments and curses: methods per routine, the confirmed com1 sites, nine SPELLDAT records, port decisions, oracle checks |
| `F457.3.com1-combat-enchantments.evidence.md` | CoM 1 combat enchantments and globals: the class-10/21 store, the drain `0x87E1D` (Method B, all builds; source in `combat.c`), ten SPELLDAT records, Terror's stated mark, port decisions, oracle changes and checks |
| `F457.4.com1-returns.evidence.md` | CoM 1 conversions and returns: method per routine; Method B of the combat target screen's no-unit arm (CoM 1 and CP 1.60 bytes) and own-arm probe bodies; diff pass of the arrival animation `0xAF380`; the returns', Mystic Surge's and Exaltation's reads; port decisions; oracle checks (source in `combat.c`) |
| `F831.com1-item-summons.evidence.md` | CoM 1 `FUN_85546` (overlay 112 slot 5), the non-input turn's item-power summons: its gate (`Move_Flags` 0x0200, status, the `+0x1B` budget), the `Random(214)` redraw loop, the budget charge, `0x80330`'s CoM 1 class-0 arm and the square scorer `0xEFB62` (Method B), absence in MoM 1.31/CP 1.60, and why only a hero item can set the flag (source in `combat.c`) |
| `F837.com1-demon-draw.evidence.md` | CoM 1 Demon draw in `BU_UnitLoadToBattle`: every caller of the loader and of `FUN_75BE4`, `FUN_75BE4`'s returned AX, the Demon Lord's summon `FUN_87BAA` (Method B), what the −1 changes in `0xAF380` (presentation only), and the Demon's state after each outcome (source in `combat.c`) |
| `F839.com1-returned-healing.evidence.md` | CoM 1 heals a returned unit can receive before the click: census of `Battle_Unit_Heal`'s six callers and their tests on the healed unit (preparation-pass arms, Life Steal, Mass Healing, Life Drain/Syphon Life, Apocalypse outcome 1; Method B of the last three), what Raise Dead and Animate Dead leave, the 24-pass bound (source in `combat.c`, section F839) |
| `F840.com1-orihalcon.evidence.md` | CoM 1 `Create_Unit` caller census (only `0xBC908` passes a city) and the city list's race gate, so which rows can carry Orihalcon; its refusals |
| `F841.com1-summon-vacant-slot.evidence.md` | CoM 1: no combat-start rebuild reaches a Combat Summoned unit's slot (count ≥ 2 before any summon; `FUN_75BE4` appends at the count); the port and oracle skip the empty slot |
| `F842.com1-earlier-animated.evidence.md` | CoM 1: a unit animated in an earlier combat beside the Animate Dead mark (oracle check; the level, overland-enchantment and damage-kind differences) |
| `SUM.mom-combat-summons.evidence.md` | MoM 1.31 and CP 1.60 unit types that exist only as combat summons: every `Create_Unit` caller and its type source, the computer's overland chooser census, the stored level, the combat target screen's class-15 body (131 `0x85C70`) and the own-arm probe bodies (diff pass of F457.4; CP 1.60's `0x8654E`) (source in `combat.c`) |
| `F847.mom-combat-summon.evidence.md` | MoM 1.31 and CP 1.60 combat summon: the class-0 case, `FUN_75BE4` and the Demon Lord's summon tail (diff passes), the loaders and exits that rebuild nothing, the combat start with no unit loaded, and the water participation test's combat-start-only call sites (source in `combat.c`) |
| `SEA.water-combat-summon.evidence.md` | Water-battle combat summons: the combat book refuses a non-flying, corporeal summon when `g_C520 == 6` (`0x8441D..0x84471`) in all three builds; the computer's scorers; placement reads no terrain (one reader's disassembly, not Method B) |
| `F448.3.cp160-click.evidence.md` | CP 1.60 diff pass over the click and resolution: each F789 cluster's disposition, `Random`'s changed LFSR feedback and how a die is drawn, and the newly read blocks in `Battle_Unit_Is_Flying`, `BU_Can_Melee_Across_City_Wall`, `Battle_Unit_Attack` and the redraw pass `0x774FB`/`0x7BFC0` (source in `combat.c`) |
| `F250.4.dos.evidence.md` | Player-target Vertigo/Mind Storm Illusion refusal; bounded `combat.c` splice; every CP 1.60 difference in the combat target screen |
| `F324.evidence.md` | Vertigo record 53 live binding, complete named player admission/refusal and immediate successful-store continuation |
| `F325.evidence.md` | Mind Storm record 67 live binding, two-stage player admission/refusal, class-14 store and version-specific recalculation continuation |
| `F326.evidence.md` | CoM 1 Focus Magic record 47 binding, player admission, battle-enchantment store and all-slot recalculation continuation |
| `F327.evidence.md` | CoM 1 Spell Lock record 54 binding, player admission, battle-enchantment store and all-slot recalculation continuation |
| `F328.evidence.md` | CoM 1 Mystic Surge record 94 binding, player admission, random battle grants, fixed battle-enchantment store and recalculation continuation |
| `F329.evidence.md` | CoM 1 Blood Lust record 179 binding, player admission, battle store, battlefield-delta consumer, persistent Undead mutation and immediate package |
| `F313.D.evidence.md` | Haste records 70/70/77 binding, three-build player admission, `Combat_Effects` store, CP `+0x07` doubling and post-store continuation |
| `P1.1.evidence.md` | Shared DOS cast-exit calls and CoM's connection to existing aggregation/rebuild source |
| `P1.3.evidence.md` | DOS Holy Weapon local admission, current record/carrier reads and conditional common-return joins; source and flow diagram |
| `F272.3-source.evidence.md` | Class-1 elemental spell records and human target-type producer binding; reuses P1.3 admission and class-1/15 writer |
| `F309.1.type-byte-reads.evidence.md` | Every `_UNITS[].type` read by kind, what a custom CoM 1 card answers each with, and the bounded residue of roster rows it cannot be; the evidence behind the derived-predicate decision |
| `F398.records.evidence.md` | MoM 1.31 layouts of `BATTLE_UNIT`, `_UNITS`, `unit_types`, the player record and the battlefield; the `RAT_NONE` ruling |
| `F399.combat-start.evidence.md` | MoM 1.31 combat start: the unit loader, the all-unit preparation pass, each side's first turn and pass count; the write census of the path's callees; ledgers (source in `combat.c`); CoM 1's differences (F449.2) |
| `F424.combat-entry.evidence.md` | MoM 1.31 combat-entry writers: the battle-memory setup and `combat_enchantments` clear, the `g_C520` classifier, the per-side status pass, the `_combat_node_type` lookup and their square predicate; ledgers (source in `combat.c`); CP 1.60's relinked lookup `0x7A4C0`; CoM 1's differences (F449.2) |
| `F425.battlefield-builder.evidence.md` | MoM 1.31 battlefield builder `0xD89F0`: battlefield `+0x157E` clear and copy, `+0x157C`, the twelve words for `0xD8FC8`, the square-seeded generator bracket, and its eight overlay-161 square predicates; ledgers (source in `combat.c`); CP 1.60's `0xD89F0`; CoM 1's differences (F449.2) |
| `F413.city-wall-tests.evidence.md` | MoM 1.31 far calls `03E0:0052`/`03E0:0057` resolved to the city-box test `0x9EFE3` and the wall-cell test `0x9F046`; `BU_ProcessAttack`'s city-wall defence decision; the writers of `walled` and `walls[]` (source in `combat.c`; ledgers in R6.2e and R6.2f) |
| `F426.battlefield-walls.evidence.md` | MoM 1.31 `0xD8FC8`: battlefield `walled`, `walls[]`, `wall_of_fire`, `wall_of_darkness` and `+0x14F2`, the slot list and three byte grids, and the battlefield-write check of its callees; ledger (source in `combat.c`); CP 1.60's `0xD8FC8`; CoM 1's differences (F449.2) |
| `F442.click-handler.evidence.md` | MoM 1.31 click on a combat square: the handler `0x6D1AB` and which clicks call `Battle_Unit_Attack`, the flying test `0x76350`, the tests `0x7645F` and `0x87D2D`, and `Battle_Unit_Attack` `0x9AD04` up to `BU_AttackTarget` (the invisibility and Wall of Darkness refusals, the ranged-or-melee choice); callee evidence; ledgers (source in `combat.c`) |
| `F444.player-zero.evidence.md` | MoM 1.31, CP 1.60 and CoM 1 reads of player 0 and `g_BD8C` on the port's path (combat start, unit records, click, combat target screen and resolver, overland request screens and picker), what each changes, measurements with the convention flipped (1.31), what F819 must measure for CoM 1, and the *Rulings*' CoM 1 sites |
| `F412.lightning-resist.evidence.md` | MoM 1.31 has no Lightning Resist field: type 102's Armor Piercing through `BU_ProcessAttack`, `Battle_Unit_Attack_Immunities`, `Battle_Unit_Defense_Special` and `Battle_Unit_Attack_Magic_Realm`, the second defence caller `0x9B590`, and a sweep of the value 102 (no source change) |
| `F507.target-score.evidence.md` | MoM 1.31 `0x9B590`, the second caller of `0x9A587`: the target score a non-input side turn gives each candidate, its reader `0x89ED6` (the target chooser's candidate loop; the whole routine's source is in section F507), the direct-call chain from `0x7464F`, why ranged types 102 and 104 never reach its ranged arm, and the two far callers of `0x9A587`; ledgers (source in `combat.c`) |
| `F508.lightning-compare-sites.evidence.md` | MoM 1.31 compare sites with `0x66` that F412 left open (`0x89AED`'s action word, overlay 144's cityscape routines `0xC8021`/`0xC8765`, and `0xBBCCC`'s per-side ranged-type totals): what each compares, their callers and closures, and why none reaches the click (no source change) |
| `F430.retreat-test.evidence.md` | MoM 1.31 end-of-combat retreat decision `0x9F7B8` and its strength callees (`0x9EAAF`, `0xBB9DF`, `0x800CA`, `0x7FF43`, `0x7FFC2`, `0x9BB03`); where the arm can fire before the first input poll; the word at `[0x912C]+0x62C` (SPELLDAT record 43 `+0x20`, 190) and its writers; ledgers (source in `combat.c`) |
| `F516.spell-data-writer.evidence.md` | MoM 1.31 the two writers of `_SPELL_DATA`, with CP 1.60's and CoM 1's diff passes (CoM 1 keeps writer A and 1.31's order) (DS `0x912C`): the startup order of overlay 152's arena store `0xD5540` and `0x395EF`, the LBX loader `0x8777` and its EMS pre-check `0xA46A`, the record layout behind `[0x912C]+0x62C` and `+0x1C64`; censuses, ledgers (source in `combat.c`) |
| `F470.spell-adjustment.evidence.md` | The routine at `0x84DF8` (far `0380:0020`) in all three builds: its per-SPELLDAT-record return, the build differences, and what its call sites pass; ledgers (source in `combat.c`) |
| `F471.warp-target-type.evidence.md` | MoM 1.31 Warp Creature: the target type the player target screen's class-5 body stores, the path that type takes through the validity region, and the resolver's class-5 case; ledgers (source in `combat.c`) |
| `F468.raise-animate-dead.evidence.md` | MoM 1.31 Raise Dead `0xAB04D` and Animate Dead `0xAB474`: admission, what each writes on the unit it returns, their arrival animation `0xAF380`, the elimination tail's dead statuses, and whether any state the click reads tells the returned unit apart; CP 1.60's Animate Dead and Raise Dead, the Undead-marker Ruling's CP 1.60 reach, and Raise Dead's bytes shared with CoM 1, whose source is the same routine's `COM1` branch (D35); ledgers (source in `combat.c`) |
| `F475.gold-grey.evidence.md` | MoM 1.31 readers of the `Gold_*`/`Grey_*` battle-record bytes (the unit statistics window's stat rows, `0x52AB9`, and its drawers `0x539B1`/`0x53B82`), the whole-binary census of their accesses, and what Chaos Channels' Armor outcome does to the defence an attack rolls; ledgers (source in `unitview.c`) |
| `F782.gold-grey-signedness.evidence.md` | MoM 1.31 signedness of the `Gold_*`/`Grey_*` battle-record bytes `+0x64..+0x6D`: the unit statistics window's sign-extending reads, the census of their other accesses, and the unresolved `Grey_Hits` (no source change) |
| `F423.first-action.evidence.md` | MoM 1.31 `0x831CB`, the first call of a non-input side turn, up to its cast part, with the chooser `0xB9B60` and `0xBBB4E`: when the call acts, what it writes otherwise, and the remaining subunits of F399's first-action question; CP 1.60's differences as far as the port reads `0x831CB`, and that it cannot change `g_C79A`; ledgers (source in `combat.c`) |
| `F423.chooser.evidence.md` | MoM 1.31 callees of the spell chooser `0xB9B60`: the list builder `0xBC1C9`, the cost routines `0x9807C`/`0x98189`, the divisor `0x84EAD`, the scorer `0xB9C1D` outside its cases and the target picker `0x80330`'s dispatch and class `0x0A`/`0x15`/`0x13` arms; when the chooser returns a spell at combat start; ledgers (source in `combat.c`) |
| `F511.units-turn-target.evidence.md` | MoM 1.31 units' turn, subunit 1: `0x89AED` (the `+0x43` store at `0x89ECC`), its target chooser `0x89ED6` (source in section F507) and the candidate test `0x6D74C`; whether card B's `+0x43` is still `0xFF` at the retreat test `0x6B3EE`; censuses of `_combat_winner` and of overlay 114's `+0x43` stores and calls; ledgers (source in `combat.c`) |
| `F509.image-effect.evidence.md` | MoM 1.31 `Image_Effect` (`+0x60`): every writer, the redraw pass `0x774FB` and its unit callees `0x7BE3B`/`0x7BFC0`/`0x7C12F`, the redraw callback at `DS:0xE8A8` `[0x224B9,0x2253B)`, which grid fill the click reads, and when card B's value is 5 at the click; ledgers (source in `combat.c`) |
| `F544.grid-fill.evidence.md` | MoM 1.31 combat grid fill `0x6D3EE`, its move-cost grid (`Set_Movement_Cost_Map` `0x6CB64`, `0x75B58`, `0x6D8B4`, `Update_Move_Map_City_Area_Restrictions` `0x9E544`) and path grid `0xDC12F`: the byte it leaves on each square, why an active unit's square is never a move target, and the battlefield cost grids it copies; ledgers (source in `combat.c`); CP 1.60's `0x75B58` and `0x9E544` against CoM 1's, and why the click's cell is 1.31's (F823) |
| `F580.grid-setup.evidence.md` | MoM 1.31 near-grid setup `0x7AF70`, far/near setup `0xF2B08`, wrapper `0xD5A00`, and resident near-pool reset/carve helpers: exact pointer widths, allocation order and bounded setup dominance (source in `combat.c`) |
| `F559.far-blocks.evidence.md` | MoM 1.31 far-word primitives and paragraph-block reset/append helpers: requested setup extents, conditional relative locations, wrapping and unresolved arena placement; ledgers (source in `combat.c`) |
| `F549.wall-arm.evidence.md` | MoM 1.31 Battle_Unit_Attack wall arm `0x9B1F4`: gates, 25/50 roll thresholds, wrapped movement/resource stores, wall word 2, shared ordinary-target tail, visual payload flow and opaque boundaries; ledger (source in `combat.c`) |
| `F572.wall-exit.evidence.md` | MoM 1.31 common wall exit: page writer, redraw and page-flip dispatch, seven complete descendants and caller fragments; composed record-facing helpers and bounded result-dependency inventory (source in `combat.c`); CP 1.60's relinked `0x7A36B` (`0x79AA0`) |
| `F576.redraw-unit.evidence.md` | MoM 1.31 per-unit redraw selector `0x7B9EA`: complete ordered selector, pointer reloads, stack and record writes, return residue and caller-composition boundary (source in `combat.c`) |
| `F577.redraw-records.evidence.md` | MoM 1.31 redraw predicate `0x762FB`, selected-unit reader `0x77729` and complete output leaf `0xBB1E`: stack/pointer effects, return residue and conditional destination bounds (source in `combat.c`) |
| `F579.wall-payload.evidence.md` | MoM 1.31 complete `0x9EE85` helper: wall-frame payload propagation, arithmetic traps, animation record and RNG/table writes, and modeled-result dependency boundary (source in `combat.c`) |
| `F571.cost-grid-producer.evidence.md` | MoM 1.31 `FUN_DB3C8` `0xDB3C8`: four battlefield cost grids, two source-class grids, six ordered passes, retained values, fixed-cell stores and unused caller arguments; ledger (source in `combat.c`); CP 1.60's |
| `F486.calc-unit-level.evidence.md` | MoM 1.31 `Calc_Unit_Level` `0x9761F`: the level from XP, the XP clamp, Heroism's floor and self-clear, the retort bonuses, and what Heroism's overland writer stores; ledger (source in `unitcalc.c`) |
| `F505.stored-level.evidence.md` | MoM 1.31 writers of `_UNITS[].Level`: the per-turn XP and level pass `0xBF11F`, the class-9 global-enchantment case of `0xB29D4` (Crusade's recompute), the hero-slot creator `0xAC2B6`, the Heroism-dispel arms of `0xA9746` and the Globals clear `0xE0CC8`; the census of other Level and `Globals[0x11]` writers, whose `Globals[0x11]` `0x8E850` reads, and why its Crusade term can count twice; ledgers (source in `unitcalc.c`) |
| `F505.retort-caller.evidence.md` | MoM 1.31 conditional retort writer callers: the bounded `0x62BF2..0x62E70` prefix/dispatch, literal arguments, post-call fallback and alias-qualified reachability; ledger (source in `overland.c`) |
| `F578.retort-writers.evidence.md` | MoM 1.31 wizard retort reader `0x56E4C` and conditional writer `0x6334B`: the `+0x65` byte-1 store, native count/output writes and unresolved callers/callees; ledgers (source in `overland.c`) |
| `F402.combat-enchantment-store.evidence.md` | MoM 1.31 combat-enchantment store: the resolver's class-`0x0A`/`0x15` case (the `combat_enchantments` slot and value per SPELLDAT record, the side rule, the all-unit rebuild and its movement save), the prefix tail those classes run, the resolver's callers and the array's allocation and other writers; CP 1.60's differences there and in the resolver's unported classes 0x12, 0x13 and 0x16; ledgers (source in `combat.c`) |
| `F404.target-screen.evidence.md` | MoM 1.31 player target screen for an overland unit enchantment: the class-1/15 case of the overland cast routine `0xB29D4` (the own-mask test and fourteen spell-specific tests, each forcing a re-pick), the normal-unit helper `0x986BD`, and the Chaos Channels routine `0xA4EEE`; ledgers (source in `overland.c`); CoM 1's differences (F449.5g) |
| `F404b.target-picker.evidence.md` | MoM 1.31 overland target picker `0x50200` the F404 screen calls: its owner test against `g_BD8C`, the map-cell table builder `0x4DCE7`, the stack popup `0x5EC80`, the city collector `0x4533A`, what it returns and writes; ledgers (source in `overland.c`); CoM 1's differences (F449.5g) |
| `F405.spell-eligibility.evidence.md` | MoM 1.31 spellbook lists: the builder `0x90C20`'s test of SPELLDAT `+0x18` per mode, the mode each caller passes, which list is the overland and which the combat book, the page builders, and the unit-enchantment records the port reads; ledgers (source in `overland.c`) |
| `F659.heal-rebuild.evidence.md` | MoM 1.31 `Battle_Unit_Heal`'s rebuild (`BU_Construct`, `BU_Apply_Battlefield_Effects`): it moves only `hits` and `Gold_Hits` beyond the heal's direct stores, and the controller changes that would break this (no source change) |
| `F662.web.evidence.md` | MoM 1.31 Web: record 5, the target screen's two spell-5 bodies, the class-14 store and tail, `Battle_Unit_Moves2` `0x9F12D`, every reader and writer of `BUE_WEB` and `Web_HP`, and the state a destroyed web leaves; ledgers (source in `unitcalc.c` and `combat.c`) |
| `F949.evidence.md` | Cracks Call's square effect `0xAA5F3` in all three builds (Method B for 1.31, diff passes): the units it draws for, the irreversible amount (200, CoM 1 `max(5 × figures, 21)`) and the death statuses it can reach, the wall word 2, every state it leaves and the readers of each; the CLAUDE.md damaged-wall citation (source in `combat.c`) |
| `F778.in-place-conversions.evidence.md` | MoM 1.31 Zombie Mastery branch of the post-combat routine `0x9BCE0` and the Lycanthropy routine `0xAD83C`: admission, the `_UNITS` type, XP and Level stores, what neither writes, and the computer's Lycanthropy target filter; ledgers (source in `combat.c` and `overland.c`); CoM 1's differences (F449.5g) |

The `.c` files are shared across items and grow as items land. Reconstruction bodies go in the
`.c`; ledgers and prose go in the evidence markdown.

## Symbolic constants, with raw values retained

The reconstructed expression must use a field-specific symbolic name for every categorical value:
bit flags and masks, enum-like IDs, sentinels, record offsets and fixed global addresses. Do not
leave an unexplained literal such as `0x4000`, `0x14`, `100` or `-1` in executable C merely because
the disassembly used that immediate. The same number can mean unrelated things in different fields,
so names must carry the field or type vocabulary (`USA_IMMUNITY_DEATH`, `ATT_ELDRITCH_WEAPON`,
`rt_Death`, `RAT_THROWN`), not just restate the number (`FLAG_4000`).

Keep the binary evidence visible at the definition site: each symbol is defined from the exact raw
hexadecimal or decimal value found in the executable. At a compound-mask write, retain the aggregate
raw mask in the address comment when it helps direct comparison with the instruction. For example:

```c
#define USA_IMMUNITY_ILLUSION  0x0008
#define USA_IMMUNITY_COLD      0x0010
#define USA_IMMUNITY_DEATH     0x0040
#define USA_IMMUNITY_POISON    0x0080

bu->Attribs_1 |= USA_IMMUNITY_DEATH | USA_IMMUNITY_POISON
               | USA_IMMUNITY_COLD | USA_IMMUNITY_ILLUSION;
                                      /* raw mask 0x00D8; 160:0x8F828 */
```

When builds repurpose the same bit, define semantic aliases with the same raw value and use the
alias appropriate to that build's branch. When a value's meaning is not established, use an
explicit field-scoped `UNKNOWN_<value>` symbol and leave it unresolved; never manufacture a
semantic name. Literal arithmetic quantities such as `+2 defense`, loop bounds derived directly
from data, and the mandatory binary-address annotations are not magic-number violations, although
their purpose must still be apparent locally.

During derivation and reciprocal review, expand each symbolic expression and confirm that it equals
the instruction's immediate operand. The merged source must contain the definitions it relies on;
an absent external header is not an acceptable hidden source of meaning.

## One source, three builds

**Do not write three near-identical files.** All three builds are reconstructed into one body with
explicit version branching, because the version differences *are* the deliverable for A32,
A33, B1 and C1 — a shared body puts each difference at its exact site instead of hiding it in a
diff someone has to think to run.

```c
/* 131:0x8F332  160:=  com1:0x8F33A */
bu->resist += holy_bonus;

#if BUILD == CP160 || BUILD == COM1
/* 131:—  160:0x8F35A  com1:0x8F362 */
bu->melee_tohit -= 1;                 /* the patch's to-hit correction */
#endif
```

**Address annotations are mandatory on every reconstructed statement**, one field per build in the
fixed order `131 / 160 / com1`:

- `0x8F332` — the address in that build. Always written `0x` + 4–6 hex digits; that is the form
  `verify_dos_derivation.py` scans for, so an annotation in any other form is not a citation.
- `=` — same address as 1.31. Common in both builds: CP 1.60 is a same-size in-place patch, and
  CoM 1 keeps 1.31's overlay layout, so outside its patched blocks a statement keeps 1.31's
  address ([F816](F816.com1-diff-map.md)).
- `—` — the build does not execute this statement.

**Do not rely on a build's addresses being distinct from 1.31's, or equal to them.** Inside a
CoM 1 patched block the following statements shift by a few to a few hundred bytes.
`verify_dos_derivation.py` therefore scopes annotations and inventory rows to the selected build
before constructing its citation set. `split_dos_derivation.py` exposes the same extractor as a
CLI when a reviewer wants to inspect the exact per-build citation list.

**A build difference that is only a name goes in the `#define`, not in the code.** When builds
repurpose one input bit and the executed bytes are identical, a statement-level `#if` would claim
a control-flow divergence the binary does not contain — and the `#if BUILD` directives are the
index a reader greps to find real divergence, so a naming-only entry is a false positive there.
Define each build's semantic alias, select between them once, and leave the statement single:

```c
#define IP_POWER_DRAIN                  0x01000000UL
#define IP_COM1_DIVINE_PROTECTION       IP_POWER_DRAIN    /* raw 0x01000000 */
#if BUILD == COM1
#define IP_ATTACK_SPECIAL_POWER_DRAIN_INPUT IP_COM1_DIVINE_PROTECTION
#else
#define IP_ATTACK_SPECIAL_POWER_DRAIN_INPUT IP_POWER_DRAIN
#endif
```

Name the selector after the quantity that does *not* vary — here the output is `ATT_POWER_DRAIN`
in every build, so only the input bit's name is build-specific. Settled by Q25, 2026-09-01;
`IP_MOVEMENT_PLUS_TWO_INPUT` is the other site following it.

**Do not assume a lineage ordering.** Write explicit build tests (`BUILD == CP160 || BUILD == COM1`)
rather than `BUILD >= CP160`. CoM 1 is built on the same 1991 executable but whether it carries
every CP 1.60 change is an empirical question — R6.3 is what settles it. An ordering comparison
would quietly assert the answer at every site that uses it.

## Coverage ledgers

Each build gets its **own complete ledger**; a shared one cannot express divergence. Rows carry a
build key so the three can sit in one table:

```
| N | build | Start | End | Within | Disposition | Title |
| 0 | mom131 | `0x8F310` | `0x8F332` | — | compiler-only | prologue |
| 1 | mom131 | `0x8F332` | `0x8F35A` | — | reconstructed | Holy Bonus |
```

Build keys are `mom131`, `mom160`, `com1`. Dispositions and the no-gaps rule are the protocol's.
`Within` cites the ledger's **own** row numbers, so numbering restarts at 0 for each build — and
the checker splits ledgers on that restart alone. It is verification metadata for an enclosing
conditional **skip edge**, not a claim that the named row is the child's unique control-flow
parent or dominates every entry. For a child `[lo, hi)`, `verify_dos_derivation.py` finds earlier
conditional jumps whose source is below `lo` and whose taken target is at or beyond `hi`, maps
their sources to ledger rows, and requires `Within` to name the greatest such row number (or `—`
when none exists). An out-of-line island or callable helper can therefore have `Within N` even
when another jump or call enters it. Put those alternate entries in the row title or an adjacent
byte-backed note; do not change `Within` to express exclusive CFG ownership.

Check once per build. While deriving, everything is in one derivation file; once
merged, the ledgers are in the evidence markdown and the annotations are in the `.c`, so pass
both — comma-separated, no spaces — or the merged artifact appears to cite nothing. Add
`dos_globals.h` when the routine's constants are shared, since their definition comments cite
sites too:

```bash
python tools/verify_dos_derivation.py "<WIZARDS.EXE>" "<doc.md>" mom131
```
```bash
python tools/verify_dos_derivation.py "<WIZARDS.EXE>" "R6.1a.evidence.md,unitcalc.c" com1
```

An annotation may sit on the statement's first instruction rather than its branch: the checker
accepts a citation up to 16 bytes before a jump and 96 before a write, so annotating the `cmp`
that feeds a test is correct and preferred.

A clean run means every semantic element is *cited*, never that the right meaning was attached to
it — a misread branch target or an inverted condition passes. It narrows where to look; it does
not confirm a reading.
