# E02.a — Base CoM2 Doom Mastery starting-input boundary

Category: decision. Method C. Commit `f5867a7`. **Outcome: blocked on compiled evidence; row left
open.** Saved by the coordinator from the implementation agent's returned answer (the harness
refuses subagent report writes); content is the agent's, condensed.

## Scope

`Reference docs/F279.4.migration-plan.md:195`: establish whether stated Chaos Channels (CC) choices
fully describe the unit record that base CoM2 Doom Mastery creation writes, or name the missing
input/deviation. No city simulation, no new controls.

## Claims re-derived

1. **Script call verified.** `Script source/CoM2 1.05.11 base/CreateUnit.CAS~"IF
   HASGLOBAL(W,GEDoomMastery)"`: `IF HASGLOBAL(W,GEDoomMastery) THEN { APPLYCHAOSCHANNEL U;}`,
   `W=CITYOWNER(C)`; after the Alchemy / Philosopher's Stone / Alchemist's Guild material writes,
   before the Altar of Battle / War College / Barracks `ALevel` block. `Scripts.TXT`: "Applies the
   effect of the Chaos Channels spell to the unit U."
2. **Binary route located, not reconstructed.** In `@Scripts@Run` (`$58A400..$590CF0`) the command
   evaluates its argument (`call $583B34` at `$58BABF`) and calls `@Spells@ChaosChannelsEffect`
   (`call $5C4070` at `$58BACA`). Exactly three direct callers of `$5C4070`: `$58BACA` (script),
   `$5C5049` (`@Spells@SpellEffect`), `$5CB1A1` (`@Spells@CombatSpellEffect`). Creation uses the
   same writer as a cast, without the spell paths' targeting checks.
3. **Helper not reconstructed.** `$5C4070..$5C4326`, TD32 length `$2B6`, 181 instructions
   (capstone), locals `u`, `i`, `b`; besides range/overflow checks it calls only `@System@Random`
   (at `$5C4118`). No reconstruction under `Reference docs/Caster binary/`.
4. **Calculator.** Three independent marks `ccDefense`, `ccFlight`, `ccFireBreath`
   (`Calculator/enchantments.js:32-34`); `Calculator/stats.js:333-334` forms `chaosChannelFlag`
   from any; no Doom Mastery or Chaos' Blessing control.
5. **Leads only (Warlord, not base CoM2):** Warlord's creation hook sets all three base flags under
   Chaos' Blessing + Doom Mastery and still calls the command; Warlord's cast hook without Doom
   Mastery copies overland mutations to the generic flag. Both suggest the helper writes elsewhere
   than the generic flags; neither shows where.

## Why no decision yet

Only the helper body answers: (1) which layer(s) it writes for `EncCCBreath`/`EncCCFlight`/
`EncCCArmor`; (2) whether exactly one mutation per call and what `Random` selects among; (3) whether
any record read excludes or redirects an outcome; (4) whether it writes other fields directly. If
one flag in the cast's layer with no differing eligibility reads, the stated marks suffice;
otherwise the missing input/deviation can be named then. Guessing would fill an unresolved
predicate with a default.

## What changed

- `Reference docs/Engine verification evidence.md`: new dossier **D39** (section D).
- `Reference docs/Stat derivation control census.md` row SC-Q (line 694) points to D39.
- `.reviews/E02.a/STATUS.E02.a.md`, diagram [E02.a.flow.svg](E02.a.flow.svg).
- TASKS.md unchanged (blocked). PROPOSALS.md unchanged.

## Measured / unproven

Measured: TD32 `(?i)chaos` symbols, `.text` scan for direct calls to `$5C4070`, enclosing routines,
capstone count and callees. Unproven: everything the helper writes; `SpellEffect`/
`CombatSpellEffect` around the call (C04.M's closure); hook-order interaction.

## Effect on C04.M

C04.M depends on E02.a only for the creation-source closure. Its cast-request migration does not
depend on this answer, but its modern native writer is this same unreconstructed routine; the
Method B packet serves both.

## Proposed filing (not written to TASKS.md)

- Binary reconstruction (Method B): `@Spells@ChaosChannelsEffect` `$5C4070..$5C4326`, CoM2 1.05.11
  `Caster.exe`, 181 instructions, answering D39 questions 1–4; placed before E02.a and C04.M.

## Verification

`npm run citations` PASS (provenance 539, 458 verified); `comment_quotation_check` 507/24/46/0
missing; `test_list_audit` clean; `git diff --check` clean. `npm test` not run (documentation only,
per TESTS.md).

## To close E02.a

1. File the Method B reconstruction of `@Spells@ChaosChannelsEffect` ahead of E02.a and C04.M?
   Recommendation: yes.
2. Keep E02.a open and blocked until it lands, then re-run as a decision row? Recommendation: yes.
3. Let C04.M proceed with its cast-request part, claiming no Doom Mastery creation closure until
   E02.a closes? Recommendation: yes.
