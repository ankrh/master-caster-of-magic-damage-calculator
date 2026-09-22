# G07.b — Warlord Great Unbinding and Temporal Twist

Method C, no reviewer. Category: faithfulness. Commit `92b6772`. Saved by the coordinator from the
implementation agent's returned answer (the harness refused the agent's file write); content is
the agent's.

## Outcome

**Finished.** Both keys qualify native, alone and combined, no refusals. No fixture expectation
changed.

One existing reader was joined to native execution: on native, Great Unbinding's Spirit Link
exemption reads the calculated `EncSpiritLink` instead of the card mark, which native execution
clears before the derivation (`cast_execution.js`, `castMarks`: `spiritLink: false`). Without it a
native Spirit-Linked unit took the full −2 Resistance and −20% To Hit / To Block (Resistance 6
instead of 8), and `greatUnbindingSpiritLinkExemptWarlord` failed with B 8.000 (sd 1.265) against
10.000 (sd 0). The flat path still reads the mark.

Temporal Twist's strip stays in `normalizeCombatUnit` (reason below; the larger move is decision 2).

## Cells and dependencies

`enchantment:greatUnbinding`, `enchantment:temporalTwist`, Warlord only (plan G07.b row; appendix
rows `W | G07`). Parent G07: "include Angelic Guardians post-chain mutation, stripping/regrant and
cross-side temporal/global reads." Dependencies N01.a.M, N01.b.M, N02.a.M, N02.b.M, N02.c.M, N04.M,
B02.M have no TASKS row. G07.c not touched. Both keys are `nonRecord` origin rows; no producer row
names them.

G07.a's two unverified claims confirmed: `applyTemporalTwistEffects` is still post-chain, called
from `normalizeCombatUnit` (`combat_phases.js:379`); `postChain:applyHierophanyAbilityStrip` is
still in `excludedProducer` (Hierophany's, not touched).

## Claims re-derived (Warlord 1.5.12.9)

Great Unbinding — `UnitCalcPre.CAS:1362-1382`. Exemption
`HASGLOBAL(W,GEGreatUnbinding) %OR GETENCHANTMENTFLAG(U,EncSpiritLink,0)>0` (selector 0, calculated
aggregate). Gate `HASGLOBAL(OPPONENT,GEGreatUnbinding)`, `OPPONENT=( ATTACKER() + DEFENDER() ) - W`
(`:984`). Eligibility `FANTASTIC(U)` or flag 0 of `EncUndead`, the three Chaos Channels flags,
`EncNecromancy`, `EncRevenant`, `EncVampirism`. Writes To Hit −20, To Defend −20, Resistance −2,
plus an unmodelled display field. Rank after Eternal Night (`:1348-1360`), before Prayer (`:1495`),
matching `b:eternalNight:poorVision` → `b:greatUnbinding` → `b:prayer` (now checked). `spells.ini`
[302] is a global (`SpellTypeGroup=9`, `CastingLocation=1`), not a creation grant.

Temporal Twist — `UnitCalc.CAS:572-588`. Gate `HASCOMBATGLOBAL(W,CGTemporalTwist,2)`;
`Scripts.TXT:390`: I=2 is "their current opponent's". Writes First Strike, Negate First Strike,
Teleporting to 0 at selector 0; the rest is movement. No immunity term: the tooltip's "Does not
affect units with Magic Immunity" contradicted the script and `temporalTwistBypassesMagicImmunity`,
and is corrected.

Strike-flag writers in `UnitCalc.CAS`: Zeal `:320-325` (grants FS/NFS), Temporal Twist `:575-577`
(clears all three), Tactician `:644-660` (grants FS/NFS), Blaze of Glory `:1497` (clears FS),
Hierophany `:1565`, `:1572` (clears NFS, Teleporting). The post-chain strip equals the script-rank
one because no chain step after `d:hurricane` reads the flags, the only chain writer
(`d:blazeOfGlory`) is a clear and clears commute, and Zeal → Temporal Twist → Tactician run
post-chain in script order. Moving Temporal Twist alone would put it before the post-chain Zeal
grant and break `zealStrippedByTemporalTwistWarlord`.

Other readers not modelled: Confusion at combat entry (`EnterCombat.CAS:265-279`); 1-in-3 expiry
(`CombatEndTurn.CAS:105-106`, multi-round); other producers `EnterCombat.CAS:206` (Death Reckoning)
and `COSpell.CAS:532` (Mystery of Sorcery).

## Changed files

`Calculator/cast_execution.js` (`WARLORD_G07B_EVIDENCE`, `warlordG07bKeyInScope`, domain term,
key skip, coverage), `Calculator/stats.js` (`greatUnbindingSpiritLinkedAt`),
`Calculator/enchantments.js` (Temporal Twist tooltip), `tools/unit_checks/derivation_stages.js`
(G07.b structural block: qualification, no cast request, rank, `Units[0]` write, two passes, flat
equality, no trace entry on a native Spirit-Linked unit, publish-then-strip), migration plan row,
three census rows, `JOURNAL.md`, `TASKS.md` (row 43 deleted), diagram
[G07.b-opponent-globals-flow.svg](G07.b-opponent-globals-flow.svg).

## Measured

Corpus: 14 fixture sides state a G07.b key, all flat before; 11 native now; 3 stay flat on
unmigrated keys (`temporalTwistBypassesMagicImmunity.a` magicImmunity,
`temporalTwistStripsTeleportingWarlord.a` teleporting, `zealStrippedByTemporalTwistWarlord.a`
zeal). Mutations: reverting the `EncSpiritLink` read fails the structural check and the fixture;
dropping the selection term fails qualification. Native vs flat on 12 hand-built cards: equal.

## Unresolved

1. Own-side Great Unbinding exemption has no input; both paths treat it as absent.
2. `EncNecromancy` (flag 55, `MASTER.CAS:729`): no script writes it; compiled writer unknown.
3. Confusion not modelled (pre-existing).
4. Hero cards stay flat (H01, B02.Mh).
5. Two pre-existing strike-flag order defects, confirmed by probe: (a) Zeal with Blaze of Glory
   publishes First Strike, the script clears it at `:1497` after `:322`; (b) Teleporting with
   Tactician and Hierophany gives no First Strike, the script grants it at `:651-655` before the
   Hierophany clear at `:1572`.

## Proposed new tasks (not written to TASKS.md)

- F-a (faithfulness): move the strike-flag group (Zeal, Temporal Twist, Tactician, Hierophany
  strip) into ordered chain steps at their script ranks, replacing the four post-chain functions;
  fixes 5a/5b. Recommendation: file after C14.b.
- F-b (documentation): whether both wizards can hold Great Unbinding at once. Low priority, only if
  the own-side exemption is to be modelled.

## Verification

`npm test` exit 0: citations PASS; provenance 532 (457 verified); quotations 491/24/46/0 missing;
presets 1,366 fixtures, 5,432 comparisons; node unit checks 49,790 assertions, all passed.
`test_list_audit` clean; `generate_preset_stdev --check` 0 lines; `git diff --check` clean. UI
suites 5-12 not run (paused).

## To close G07.b

Deferred to the sequence's `To close the sequence` block; nothing later waits on them.

1. Accept the qualified G07.b domain, with the native exemption reading `EncSpiritLink`?
   Recommendation: yes.
2. Keep Temporal Twist's strip in `normalizeCombatUnit` for now and file F-a? Recommendation: yes.
3. Treat the own-side exemption as unmodelled, filing F-b only if wanted? Recommendation: yes.
