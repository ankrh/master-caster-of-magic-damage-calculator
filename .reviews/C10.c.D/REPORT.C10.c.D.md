# C10.c.D — CoM 1 Spell Lock

Method C completed the filed `Spell Lock: enchantment:spellLock` cell for CoM 1. The priority
row is removed. The implementation joins F327's named player admission, exact battle-layer write,
bounded continuation, native carrier and the persistent-only Exorcise reader without assigning
semantics to opaque calls.

[Spell Lock flow](C10.c.D.spell-lock-flow.svg) is the standalone visualization. It highlights the
temporary flat fallback that F279.5d still owns, as well as the permanent-versus-battle reader
split that this task must not collapse.

## Re-derived source join

- Carrier and version scope: CoM 1 uses `UE_SPELL_LOCK = 0x00004000` in its 32-bit unit
  enchantment word. The carrier now covers CoM 1 plus the two existing modern builds. The two MoM
  builds remain excluded because they do not offer Spell Lock.
- Record and admission: shipped CoM 1 `SPELLDAT.LBX` record 54 / live index `0x36` is Spell Lock,
  class 1, Sorcery realm 1, effect `0x00004000`. Its class-1 player route selects target type
  `0x14` and admits only an occupied battle slot with `controller_idx == 0` and no `0x4000` in the
  union of persistent `_UNITS[].enchantments`, battle-unit `item_enchantments`, and battle-unit
  `enchantments`. No immunity or unit-kind refusal was added.
- Writer: the class-1 resolver's low-word store at executable offset `0x826B6` ORs `0x4000` into
  `BATTLE_UNIT.enchantments +0x3A`. The calculator writes its battle/calculated record. It does not
  use the generic permanent writer in `overland.c`.
- Request chain and clear: the CoM 1 request is placed Haste → Focus Magic → Spell Lock → Bless,
  matching the positioned beneficial-step order. No source ranks these sibling casts; the
  manifest order is the existing ruling and their disjoint OR writes commute. The request mark is
  cleared during native preparation so only the admitted handler writes the carrier.
- Qualification: a marked CoM 1 Spell Lock alone selects native cast execution. Its coverage
  ledger points to `Reference docs/DOS reconstructed/F327.evidence.md`; MoM remains outside the
  domain, and the existing modern C10.c.M behavior is unchanged.

## Permanent versus battle readers

The cast's battle flag and the later Exorcise gate do not read the same layer. Duplicate-cast
admission reads persistent, item and battle carriers, so the newly written battle bit refuses a
repeat. CoM 1 Exorcise at `combat.c:4587-4590`, however, reads only the persistent
`_UNITS[].enchantments` word. Therefore an in-battle Spell Lock cast does **not** block a later
Exorcise roll, while a pre-existing persistent Spell Lock does.

The calculator preserves that distinction. Qualified CoM 1 publication exposes only the
persistent bit to the existing `exorciseReachesRoll` consumer; it does not flatten the battle bit
into that consumer-facing boolean. The new preset
`spellLockBattleCastDoesNotBlockExorciseCoM` is the numeric witness: one physical damage plus one
ten-HP banishment totals `11.000`. Structural checks separately prove that the battle bit exists
and refuses a repeated Spell Lock.

## Continuation-equivalence decision

F327 proves five opaque calls after the store, followed by reviewed `Calc_Battlefield_Bonuses` and
its all-slot constructor-before-battlefield-effects loop. For the calculator's measured one-unit
stat domain, `continueDosCombatCast` preserves the named observable order: CoM aggregation,
constructor, battlefield effects.

This is not a full-pass equivalence claim. The five opaque callee bodies, automatic/AI selection,
all-slot machine state, dispel/clear paths, register or memory effects beyond the generated
callee-save premise, and effects in the unsupplied helper route remain unproven. F327 does not
prove that the opaque calls lack calculator-modeled effects, so this task invents none.

## Dependencies and measured domain

The filed prerequisites are `N02.a.D`, `N02.b.D`, and `N02.c.D`. They supply the established DOS
immunity and baseline record preparation used by the qualified domain; Spell Lock's sourced
player predicate itself adds no immunity refusal.

The measured domain is the player-selected, controller-zero CoM 1 battle unit represented by the
calculator's one-unit cast state. Structural coverage checks first admission, occupied-repeat
refusal, each persistent/item/battle collision independently, controller refusal, literal battle
write `0x4000`, absence of a permanent write, request order, aggregation → constructor →
battlefield order, consumer publication from a persistent bit, and the failure to publish a
battle-only bit into Exorcise. The preset fixture covers the battle-write/persistent-reader result
numerically. No new suite was added; checks were folded into the existing derivation-stage family
and preset corpus because suite count is a maintenance cost.

## Reviewer packet

Method C's reviewer obligations were discharged by rechecking the reviewed Method-B record rather
than launching another agent. The packet is `.reviews/F327/packet.md` plus its shared continuation:
33 address-backed extents, 1,337 instructions, WIZARDS SHA-256
`2c5f3be497a2790eb3a76722ec5ccd5ba8505242b042b9994ac054c4aa798988`, and SPELLDAT SHA-256
`d3bdb2f89dec63ee0e94ed0c3c1bf45a8ac6e36dfb847ba443ade3bd223ad644`.

The rechecked claims were record/index/class/realm/mask, target-type binding, occupied/controller
predicate, exact three-carrier collision union, low-word battle-layer store, separation from the
permanent generic writer, five-call inventory, named constructor-before-battlefield tail, and the
persistent-only Exorcise read. The revised independent derivations and reciprocal reviews agree on
the joined path while retaining the register/memory and opaque-call caveats. Automatic/AI
selection, opaque callee semantics, full all-slot equivalence, and dispel/clear behavior were left
unproven.

## Validation

- `npm test` passed: citation audit, 507-formula provenance audit plus 41 tooling assertions,
  quotation audit over 541 source files, all 1,336 preset fixtures (5,312 primary comparisons and
  26,720 category comparisons), and 48,627 Node assertions.
- The derivation-stage family passed after adding the native-carrier, admission, order,
  continuation and Exorcise-layer assertions.
- The standalone SVG parsed as XML; `git diff --check`, report links, task-row deletion scope and
  final repository status were checked before commit.
- UI suites 5–12 remain paused under `TESTS.md`; none was run.

## To close C10.c.D

No decisions are required.
