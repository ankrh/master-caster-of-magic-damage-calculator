# C10.b.D — CoM 1 Focus Magic

Method C completed the filed `Focus Magic: enchantment:focusMagic` cell for CoM 1. The priority
row is removed. The implementation joins the F326 player admission, exact battle-layer writer,
bounded continuation, existing stat consumers and published ability projection without assigning
semantics to the unreconstructed calls.

[Focus Magic flow](C10.b.D.focus-magic-flow.svg) is the standalone visualization of the admitted
path, refused branches, modeled continuation and retained evidence boundaries.

## Re-derived source join

- Carrier and version scope: CoM 1 uses `UE_FOCUS_MAGIC = 0x00000800` in the 32-bit unit
  enchantment word. The carrier is now scoped to CoM 1 plus the two existing modern builds. The two
  MoM builds remain excluded because the same DOS slot is Stone Skin there.
- Record and admission: shipped CoM 1 `SPELLDAT.LBX` record/live index 47 is Focus Magic, class 1,
  Sorcery realm 1, effect `0x00000800`, selecting target type `0x14`. The player path admits only a
  selected battle unit with `controller_idx == 0` and no bit `0x0800` in the union of permanent
  `_UNITS[].enchantments`, battle-unit `item_enchantments`, and battle-unit `enchantments`.
  Collision returns to target selection; no immunity or unit-kind predicate was added.
- Writer: the class-1 resolver's low-word store at executable offset `0x826B6` ORs `0x0800` into
  `BATTLE_UNIT.enchantments +0x3A`. The calculator writes its calculated/battle record. It does not
  use the separate generic permanent writer at `0xB3714/0xB3718`, and the persistent source remains
  independently readable for admission and consumers.
- Chain placement and request clear: the new CoM 1 request is placed between Haste and Bless, the
  same relative position as `buffs:focusMagic:cast`. No source ranks it against sibling beneficial
  casts; this is the manifest's explicit ruling, and their disjoint OR writes commute. The CoM 1
  card mark is cleared during native preparation so the admitted handler is the only route to the
  battle carrier. MoM is not cleared.
- Consumers: `c:focusMagic` now reads the three-carrier union through the versioned carrier; the
  CoM 1 weapon-material secondary veto reads the landed flag at its live position; Supreme Light
  eligibility and final ability publication also read the carrier rather than the cleared mark.
  The battle-setup ammunition floor reads only the persistent carrier and remains outside the
  calculator's one-round/ammunition scope, so a mid-combat battle write is not treated as a
  persistent ammo source.
- Qualification: a marked CoM 1 Focus Magic alone selects native cast execution. The coverage
  ledger points to `Reference docs/DOS reconstructed/F326.evidence.md`; MoM Focus Magic remains
  outside the domain, and the existing modern C10.b.M behavior is unchanged.

## Continuation-equivalence decision

F326 proves that the successful store runs three opaque calls, repeats two opaque calls at the
common exit, then calls `Calc_Battlefield_Bonuses`, whose reviewed tail iterates battle slots and
calls the constructor before battlefield effects. For the calculator's measured single-unit stat
domain, `continueDosCombatCast` has that observable named order: CoM aggregation, constructor,
battlefield effects. It is therefore used as the bounded mechanism integration.

This is not a claim of full engine equivalence. The calculator models one unit rather than the
engine's all-slot machine state, and it models no effect for `00E0:001A`, `0318:0020`, or
`0008:0503`. F326 establishes no calculator-visible write in those opaque bodies, so adding one
would be an inference. Automatic/AI selection, opaque callee bodies, global all-slot equivalence,
dispel/clear paths, and ammunition changes remain unproven and unmodeled.

## Dependencies and measured domain

The filed dependencies are `N05.D` and `C01.D`. N05 supplies the already-positioned
attack/context inputs used by Focus Magic and Supreme Light; this task changes none of those
external values. C01 supplies the shared DOS enchantment-carrier/admission infrastructure. This
task uses that infrastructure with F326's Focus-specific player predicate and does not claim the
still-open Invisibility, Magic Immunity, or Resist Magic cells now split from C01.D.

The measured domain is the player-selected, controller-zero CoM 1 battle unit represented by the
calculator's one-unit cast state. Structural checks cover first admission, occupied repeat refusal,
each permanent/item/battle collision independently, controller refusal, literal battle-layer
`0x0800`, absence of a persistent write, Haste→Focus Magic→Bless request order, publication from
the landed carrier, and aggregation→constructor→battlefield invocation order. The existing
`focusMagicConvertsZeroThrownCoM` preset is the admitted numeric witness and now documents the
qualified cast path. Collision refusal cannot have a distinct numeric witness because the
pre-existing source still makes Focus Magic active; sibling request order also has no distinct
number because the writes commute. Those two claims are therefore structural rather than
represented by artificial fixtures.

No new test suite was added. The checks were folded into the existing derivation-stage family and
one existing preset description, respecting suite count as a maintenance cost.

## Reviewer packet

Method C reviewer obligations were discharged against the reviewed Method-B record rather than by
launching another agent. The packet reviewed here is `.reviews/F326/packet.md`: 30 disjoint
address-backed extents, exactly 1,196 instructions, with WIZARDS SHA-256
`2c5f3be497a2790eb3a76722ec5ccd5ba8505242b042b9994ac054c4aa798988` and SPELLDAT SHA-256
`d3bdb2f89dec63ee0e94ed0c3c1bf45a8ac6e36dfb847ba443ade3bd223ad644`.

The claim set rechecked was: live record/class/target binding; complete selected-unit player
predicate; exact carrier union; exact battle-layer low-word store; separation from the permanent
generic writer; post-store call inventory; named constructor-before-battlefield tail; known
consumer locations; and the explicit automatic/AI, opaque-body, clear-path, and equivalence limits.
The revised independent derivations and reciprocal-review resolution agree on those claims. The
implementation deliberately rejects the earlier unsupported `0x2F → 0x4D` special-arm inference
and uses the corrected `0x858B0` selector code base recorded by F326.

## Validation

- `npm test` passed: citation audit, 507-formula provenance audit plus 41 tooling assertions,
  quotation audit over 539 source files, all 1,335 preset fixtures (5,308 primary comparisons and
  26,700 category comparisons), and 48,607 Node assertions.
- Targeted derivation-stage and derive-unit-stat checks passed while iterating the carrier and
  repeated-pass assertions.
- `git diff --check`, standalone SVG XML parsing, task-row deletion scope, and final repository
  status were checked before commit.
- UI suites 5–12 remain paused under `TESTS.md`; none was run.

## To close C10.b.D

No decisions are required.
