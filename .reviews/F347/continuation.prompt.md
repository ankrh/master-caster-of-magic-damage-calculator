# F347 derivation continuation (same session)

Stage: continuation of your own initial derivation only. Do not review another agent, delegate, edit files, or run the project's task protocol.

The coordinator has answered the evidence requests that both derivation agents made. The new evidence is `continuation.md` in your working directory; it is supplied identically to both agents. Read it together with `packet.md`. The same rules apply as before: bytes outrank prose; cite by address; say "unresolved" rather than guess; keep unsupplied callees opaque; label a claim that rests on a quoted header, a reviewed boundary or the manual as such (`inferred` or `boundary-dependent`), never as `exact`.

Using the new evidence, settle what it lets you settle, in particular:

1. The name of the dword at `@Vars@CD + $4594` and of the byte at `@Vars@GD + $AFB8417`, by laying out `CombatdataT` and the tail of `GameDataType` under Delphi alignment and checking the result against the executable anchors (the `BaseUnits`/`Units` displacements, and the census rows for `$AFB840F + 101` and `+ 105`). Then restate exactly when `Immunitycheck` is true, and so when the tail runs, in terms of the casting player `w` (the header comment on `MaxMaxWizards` is a source header, not bytes), that field and that byte.
2. The three 100-byte arrays of `unitT`, now that the full declaration is supplied: which array each of `+$508+e`, `+$56C+e`, `+$5D0+e` is, and hence which layer `WarpCreatureEffect` reads/writes and which layers the `$53DFFB` already-enchanted arm reads.
3. `SpellIDToUnitEnchantment` for sp 53, 67, 89 and 162 in each build (using the quoted `EnchantmentID` lines and the reviewed `+$90` boundary), and the resulting `$53DFFB` arm for each spell.
4. The `+$5D` (`Nonhero`) byte for each quoted spell, and so whether the `SPTNoHeroes` arm can fire.
5. Then restate the complete refusal set per spell and build, before and through the tail, and your answers to D40 questions 1 and 2 and questions 3-7, taking the `Immunitycheck` condition into account.

Return the complete, self-contained derivation (all sections of your initial derivation, revised where the new evidence changes them) as your final answer.
