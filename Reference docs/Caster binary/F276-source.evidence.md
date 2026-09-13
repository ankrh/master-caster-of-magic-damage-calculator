# F276-source: Apotheosis/Destiny overland continuation

The slot-229 branch removes twelve **overland** enchantment flags, resets experience and
level, then calls `RecalculateUnits(False, plane, x, y)` before rejoining the shared
continuation. That is an additional invocation before the generic local recalculation;
it cannot be replaced by Sanctify's schedule without accounting for the extra call.

Method B, 2026-09-13: independent Sol and Opus derivations, reciprocal reviews, fresh
revisions, then coordinator merge. Both revised outputs agree on the writes, call setup
and rejoin. [Raw packet](F276-source.raw.md) · [Flow](F276-source.flow.svg).

| Artifact | Path |
|---|---|
| GPT initial / revised | `.derivations/F276-source.GPT.md`, `.derivations/F276-source.GPT.revised.md` |
| Claude initial / revised | `.derivations/F276-source.Claude.md`, `.derivations/F276-source.Claude.revised.md` |
| Reciprocal reviews | `.reviews/F276-source.review-of-GPT.md`, `.reviews/F276-source.review-of-Claude.md` |

## Binary and extent

Shared CoM2 1.05.11 / Warlord 1.5.12.9 `Caster.exe`,
`Raw install files/CoM2ModWarlord1.5.12.9/CoMWin1511/Caster.exe`.
Length 10,584,041; SHA256
`3cc24227765987871476274149bd1d691906e724357fb21494f78e28c1af8d1e`;
MD5 `540c22dbd701fb2caa95bd3ecccd9447`.

| Extent (end exclusive) | Instructions | Purpose |
|---|---:|---|
| `$5C4E57..$5C4F12` | 46 | Slot229 head/body and next dispatch head |
| `$5C4328..$5C459C` | 161 | TD32 `@Spells@RemoveNormalUniteffects` |

Initial and final total: 207 instructions; no expansion after the common packet.
The packet includes raw bytes, range hashes, PE mapping and extraction commands.
`RecalculateUnits` is an existing reconstruction, not rederived by these agents.

## Address-backed reconstruction

`M8/M16/M32` are exact-width memory accesses; address/register arithmetic wraps to 32
bits. `CallOpaque` preserves the call and consumes whatever state it actually returns;
it does not assert preservation, nonreturn or an ABI.

Each indexed access below performs its own `Index` sequence, reloading the stated source:

```pascal
EAX := source;
EAX := EAX - 1;
if U32(EAX) > $9C3F then CallOpaque($406EE0);
EAX := EAX + 1;
(EAX, OF) := SignedMultiply32(EAX, $1E1);
if OF then CallOpaque($406EE8);
EDX := M32[$709188];
{ The access uses EDX + EAX*4 + displacement, without a second multiplication. }
```

With a valid source in `1..40000`, neither helper runs and the stride is `$784`.
On a returning-helper path, all unpreserved machine state remains unconstrained;
the literal access uses the post-call EAX. The helpers can affect EBP/ESP or memory too.

```pascal
if M32[EBP-4] <> 229 then goto L5C4F05;                 { $5C4E57/$5C4E5E }
EAX := M32[M32[$70802C]];
Call($5C4328);                                        { $5C4E6B }

Index(M32[M32[$70802C]]);                             { $5C4E70..$5C4E92 }
EAX := M32[EDX + EAX*4 + $1AC1C48];
Push32(EAX);                                         { $5C4E9F }
Index(M32[M32[$70802C]]);                             { $5C4EA0..$5C4EC2 }
ECX := M32[EDX + EAX*4 + $1AC1C44];                   { $5C4EC8 }
Index(M32[M32[$70802C]]);                             { $5C4ECF..$5C4EF1 }
EDX := M32[EDX + EAX*4 + $1AC1C74];                   { $5C4EF7 }
EAX := 0;                                            { $5C4EFE }
CallOpaque($599920);                                 { $5C4F00; RecalculateUnits }
L5C4F05:
if M32[EBP-4] <> 168 then goto External_5C4FA2;        { $5C4F05/$5C4F0C }
goto External_5C4F12;
```

The body falls through to `$5C4F05` on a normal return. If the caller's frame and slot229
remain intact, it takes `$5C4FA2`. ECX equals the `$5C4EC8` load only if later helpers
do not alter it; the pushed argument remains at pre-call ESP only if intervening helpers
preserve that stack. EAX=0 and the final EDX load are explicit immediately before the call.
The source extent alone does not establish the opaque callee's cleanup convention.

`RemoveNormalUniteffects` pushes EBP, sets EBP=ESP, pushes ECX, then overwrites that local
slot with entry EAX (`$5C432C`). For **each** table row, it reloads `M32[EBP-4]`, performs
the independent `Index` sequence above, and executes the listed store in this order:

| Store VA | Width / value | Displacement from `EDX + EAX*4` | Existing record mapping |
|---|---|---|---|
| `$5C4353` | byte 0 | `$1AC1D2C` | Overland `EncHeroism` (40) |
| `$5C437F` | byte 0 | `$1AC1D2B` | Overland `EncHolyWeapon` (39) |
| `$5C43AB` | byte 0 | `$1AC1D2A` | Overland `EncHolyArmor` (38) |
| `$5C43D7` | byte 0 | `$1AC1D23` | Overland `EncFlameBlade` (31) |
| `$5C4403` | byte 0 | `$1AC1D25` | Overland `EncCCBreath` (33) |
| `$5C442F` | byte 0 | `$1AC1D26` | Overland `EncCCFlight` (34) |
| `$5C445B` | byte 0 | `$1AC1D27` | Overland `EncCCArmor` (35) |
| `$5C4487` | byte 0 | `$1AC1D08` | Overland `EncOrihalcon` (4) |
| `$5C44B3` | byte 0 | `$1AC1D3C` | Overland `EncAnimated` (50) |
| `$5C44DF` | byte 0 | `$1AC1D06` | Overland `EncMithril` (2) |
| `$5C450B` | byte 0 | `$1AC1D07` | Overland `EncAdamant` (3) |
| `$5C4537` | byte 0 | `$1AC1D05` | Overland `EncMagic` (1) |
| `$5C4563` | word 0 | `$1AC1C96` | `experience` |
| `$5C4591` | byte 1 | `$1AC1C95` | `level` |

The epilogue pops ECX, pops EBP, then plain RET (`$5C4599..$5C459B`). Under intact,
nonaliasing normal storage, ECX receives the saved entry EAX, not entry ECX. Arbitrary
returning-helper or aliasing paths retain the raw memory/register semantics above.
Besides these fourteen target stores, the local MOV and PUSH/CALL stack writes are real
machine writes; they are not modelled unit fields.

## Coordinator mapping and schedule composition

The agents derived raw addresses. The field names in the table are the coordinator's
join against `tools/caster_record_layout.py` and
[Units.RecalculateUnits.pas](Units.RecalculateUnits.pas): BaseUnits displacement
`$1AC1798`, stride `$784`, Overland flags at `$56D`, level at `$4FD`, experience at `$4FE`.
Both versioned `MASTER.CAS` files bind the twelve indexes to the names above.
These stores leave the aggregate, combat and item arrays untouched.

The argument displacements map to permanent overlandy (`$4B0`, pushed first), overlandx
(`$4AC`, ECX) and plane (`$4DC`, EDX). Combined with the existing named routine's signature,
the ordinary call is `RecalculateUnits(False, target.plane, target.overlandx, target.overlandy)`.
Each argument reloads the target pointer and base; the composition assumes the established
valid runtime storage/target stability, not a claim about arbitrary helper-return paths.

[F250.2's continuation](F250.2.truesight-continuation.reconstruction.md) already supplies
`$5C4FA2..$5C503C`: slot229 skips the slot168 body and reaches the additional generic local
recalculation at `$5C5032`, followed by the overland script/tail. The separately recovered
CheckForDrowning recalculation follows that tail; reuse the
[F273.1f cleanup boundary](F273.1f.evidence.md) when modelling it.
Do not collapse the two pre-script calls merely because their arguments match: each runs
against the persistent/calculated state left by its predecessor.

This source closes the previously excluded slot229 continuation extent. It does not
qualify full prior-cast dependencies, unrelated script grants, heroes, world-state paths
or arbitrary ongoing games; F276's implementation must establish its own bounded closure.
