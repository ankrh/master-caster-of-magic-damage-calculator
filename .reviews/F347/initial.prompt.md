# F347 independent Method B derivation — CoM2 1.05.11 Caster.exe

Stage: initial independent derivation only. Do not review another agent, delegate, edit any file, or run the project's task protocol. Read only `packet.md` in your working directory and return the complete derivation as your final answer; the launcher saves it verbatim.

Rules you must follow (from the project contract): binaries outrank prose; every substantive claim is re-derived from the supplied bytes and cited by address; say "unresolved" rather than guess; keep unsupplied callees opaque. Output is a Pascal-like, address-backed reconstruction in the style of the project's `.pas` files: TD32 names kept verbatim, semantic aliases prefixed `inferred_`, unknown fields `field_XXXX`, and every block tagged `exact`, `inferred` or `unresolved`. Record fields carry their byte offset in a comment. The packet's field names come from a layout tool; check each against its offset rather than trusting it. Compiler range/overflow guard idioms may be collapsed in the source but must be counted in the ledger.

Reconstruct, from the packet:

1. In `@Spelltargeting@ValidUnitSpellTarget` (extent A), the unit-target tail from the `Immunitycheck` call at `$53E5FF` through the return at `$53E9BA`, complete, with a no-gap ledger over `$53E5FF..$53E9BA`. This includes the group/slot selection ladder `$53E60F..$53E65A` and every test after `$53E65A`. For each test give the spell-table field read (offset, and its name derived from the `SpellTableT` declaration under Delphi alignment, checked against the loader blocks F-xx), the unit record and field read (calculated `Units` or `BaseUnits`, offset, name), and the `Result` value written (by `SPT*` name).
2. `@Spelltargeting@Immunitycheck` (extent B), complete.
3. For each of the spells whose `spells.ini` sections are quoted — CoM2 [53] Vertigo, [67] Mind Storm, [89] Warp Creature, [162] Weakness; Warlord [53], [67], [89], [162] — every arm of extent A before `$53E5FF` that can write `Result` or divert control for that spell, in executable order (the elided bodies are unreachable for these `sp` values; state why from the packet, and do not reconstruct other spells' arms). State whether control reaches `$53E5FF` and `$53E65A` for each spell in each build, and under what unit-record conditions.
4. The INI loader blocks F-xx: which key each reads, what value each byte receives when the key is `True`, some other string, or absent (the virtual reader is opaque; say what the arguments show about the default), and hence each quoted spell's byte values at `+$50` and `+$55..+$5C` under the shipped sections.
5. `@System@Random` (extent C), `@System@Randomize` (extent D) and `@Spells@WarpCreatureEffect` (extent E), complete.

Answer explicitly, each with addresses. Dossier D40's first two questions, quoted verbatim from `Reference docs/Engine verification evidence.md`:

> 1. **Mind Storm on a Magic-Immune target.** Inside the reconstructed extent nothing refuses it. The calculator's `MAGIC_IMMUNITY_GATED_CURSES` refusal can only be right if the unit-target tail after `ValidUnitSpellTarget`'s `Immunitycheck`, external `$0053E65A` for groups {4,13,14,16} and slots {5,68,89} (`Caster binary/P2.1.reconstruction.md`:222-229, :243), refuses it. The same question applies to Warlord Weakness ([162] is group 14 there), whose migrated admission refuses a Magic-Immune target today.
> 2. **Warp Creature's outcome domain.** `WarpCreatureEffect` selects the index from opaque `$40495C(EAX=3)` and retries until it finds an unset combat flag (`F250.2.combat.reconstruction.md`:171-183). Whether each of the three results is reachable rests on the TD32 name `System.Random` alone. The slot-89 target tail (question 1's `$0053E65A`) is the only place a realm or Chaos-unit test (`Caster binary/Q31.evidence.md`) could refuse the Chaos-realm spell.

The files it cites are not supplied; answer from the packet. Also answer:

3. Which spell-group values and which `sp` values select `$53E65A` (a different source states the groups as {13,14,16}; decide from the bytes).
4. The complete admission refusal set of the tail for each quoted spell in each build, and which unit-record fields (calculated or base) decide it. Include whether Illusion Immunity, Magic Immunity and non-corporeality refuse each spell, and whether any realm, Chaos or unit-kind test exists in the tail.
5. For every tail test, whether a later test can overwrite an earlier `Result`, and so which refusal code a unit with several immunities receives.
6. The output range of `@System@Random(n)` as a function of `n` and `RandSeed`, whether every value `0..n-1` is attainable for `n = 3`, and the resulting outcome domain of `WarpCreatureEffect` as a function of the three flags it tests (including the no-op case). State the record layer those flags belong to.
7. Anything in the tail that looks inconsistent with the field names (for example a spell flag paired with an unexpected immunity byte): report it as the bytes show it, without correcting it.

If essential evidence is missing, request exact address ranges or raw data at the end under a heading "Evidence requests" rather than guessing; the coordinator will supply it to both derivation agents.
