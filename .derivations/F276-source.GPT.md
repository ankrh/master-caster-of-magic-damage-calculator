The supplied code implements the slot-229 route and its complete supplied `RemoveNormalUniteffects` callee. No field names or unshown ABI semantics are inferred.

## Address-backed pseudocode

Notation:

- `M8[a]`, `M16[a]`, `M32[a]`: memory access of exactly 8, 16, or 32 bits.
- Arithmetic assigned to a register wraps to 32 bits.
- `IMUL32(x, 0x1E1)` returns the low 32-bit signed product and sets `OF` if the signed result is not representable.
- Every `CALL` implicitly pushes its return address.
- Calls at `0x406EE0`, `0x406EE8`, and `0x599920` are opaque. If they return, no preservation of registers or memory is assumed except where the following instructions explicitly reload values.

### Dispatch and requested slot-229 body

```text
0x5C4E57:
    if M32[EBP - 4] != 229:
        goto 0x5C4F05
    // Requested slot-229 route begins at 0x5C4E64.

0x5C4E64:
    EAX = M32[0x70802C]
    EAX = M32[EAX]
    CALL 0x5C4328 with entry EAX as its sole shown input
        // Supplied RemoveNormalUniteffects body, derived below.
        // If it does not return, this route exits the supplied caller extent here.
        // If it returns, do not assume any register preservation.

0x5C4E70:
    EAX = M32[0x70802C]
    EAX = M32[EAX]
    EAX = EAX - 1

0x5C4E78:
    if unsigned(EAX) > 0x00009C3F:
        CALL 0x406EE0
        // Opaque exceptional/check helper.
        // Non-return is an external exit.
        // If it returns, EAX is not known to retain its pre-call value.

0x5C4E84:
    EAX = EAX + 1
    (EAX, OF) = IMUL32(EAX, 0x000001E1)

0x5C4E8B:
    if OF:
        CALL 0x406EE8
        // Opaque overflow helper.
        // Non-return is an external exit.
        // If it returns, EAX is not known to retain the product.

0x5C4E92:
    EDX = M32[0x709188]
    EAX = M32[EDX + EAX*4 + 0x01AC1C48]
    PUSH32(EAX)
        // Exact first shown argument setup for the later 0x599920 call.

0x5C4EA0:
    EAX = M32[0x70802C]
    EAX = M32[EAX]
    EAX = EAX - 1

0x5C4EA8:
    if unsigned(EAX) > 0x00009C3F:
        CALL 0x406EE0
        // Same opaque-return caveat.

0x5C4EB4:
    EAX = EAX + 1
    (EAX, OF) = IMUL32(EAX, 0x000001E1)

0x5C4EBB:
    if OF:
        CALL 0x406EE8
        // Same opaque-return caveat.

0x5C4EC2:
    EDX = M32[0x709188]
    ECX = M32[EDX + EAX*4 + 0x01AC1C44]

0x5C4ECF:
    EAX = M32[0x70802C]
    EAX = M32[EAX]
    EAX = EAX - 1

0x5C4ED7:
    if unsigned(EAX) > 0x00009C3F:
        CALL 0x406EE0
        // Same opaque-return caveat.

0x5C4EE3:
    EAX = EAX + 1
    (EAX, OF) = IMUL32(EAX, 0x000001E1)

0x5C4EEA:
    if OF:
        CALL 0x406EE8
        // Same opaque-return caveat.

0x5C4EF1:
    EDX = M32[0x709188]
    EDX = M32[EDX + EAX*4 + 0x01AC1C74]
    EAX = 0

0x5C4F00:
    CALL 0x599920
        // Opaque @Units@RecalculateUnits.
        // Exact shown call setup at the call site:
        //   EAX = 0
        //   EDX = the dword loaded at 0x5C4EF7
        //   ECX = the dword loaded at 0x5C4EC8, subject to the
        //         unshown preservation behavior of later opaque calls
        //   [ESP] = the dword pushed at 0x5C4E9F
        //
        // No cleanup instruction is present before 0x5C4F05 in the
        // supplied extent. Do not infer which party removes the pushed
        // value or whether ECX survives the later check helpers.
        //
        // Non-return is an external exit.

0x5C4F05:
    // If 0x599920 returned, the slot-229 body falls through here and
    // rejoins the dispatch continuation.
    if M32[EBP - 4] != 168:
        goto 0x5C4FA2       // external exit from the supplied range
    else:
        goto 0x5C4F12       // fall-through beyond the supplied range
```

Thus slot 229 is distinct from the other branch:

- An initial value other than 229 jumps directly from `0x5C4E5E` to `0x5C4F05`.
- Initial slot 229 executes `[0x5C4E64, 0x5C4F05)`.
- If all calls return, it rejoins the shared dispatch continuation exactly at `0x5C4F05`.
- Because `[EBP-4]` initially equals 229, the subsequent comparison with 168 is false unless some called code changes `[EBP-4]`; no such preservation can be inferred. With the value still 229, execution exits the supplied range to `0x5C4FA2`.

## `RemoveNormalUniteffects` at `0x5C4328`

The shown input is the 32-bit value in `EAX`. Denote the function’s saved local value as:

```text
saved = M32[EBP - 4]
base  = M32[0x709188]
```

The actual prologue is:

```text
0x5C4328: PUSH32(EBP)
0x5C4329: EBP = ESP
0x5C432B: PUSH32(ECX)             // allocates/reuses four stack bytes
0x5C432C: M32[EBP - 4] = EAX      // explicit 32-bit local write
```

Each write below independently recomputes its index from `M32[EBP-4]`. For every row:

```text
EAX = M32[EBP - 4]
EAX = EAX - 1

if unsigned(EAX) > 0x00009C3F:
    CALL 0x406EE0
    // If non-returning: external exit.
    // If returning: EAX preservation is unknown.

EAX = EAX + 1
(EAX, OF) = IMUL32(EAX, 0x000001E1)

if OF:
    CALL 0x406EE8
    // If non-returning: external exit.
    // If returning: EAX preservation is unknown.

EDX = M32[0x709188]
perform the exact-width write listed for this row
```

The complete ordered set of repetitions and writes is:

| Block start | Bounds call | Overflow call | Write address and width |
|---|---:|---:|---|
| `0x5C432F` | `0x5C433A` | `0x5C4348` | `0x5C4353`: `M8[EDX + EAX*4 + 0x01AC1D2C] = 0` |
| `0x5C435B` | `0x5C4366` | `0x5C4374` | `0x5C437F`: `M8[EDX + EAX*4 + 0x01AC1D2B] = 0` |
| `0x5C4387` | `0x5C4392` | `0x5C43A0` | `0x5C43AB`: `M8[EDX + EAX*4 + 0x01AC1D2A] = 0` |
| `0x5C43B3` | `0x5C43BE` | `0x5C43CC` | `0x5C43D7`: `M8[EDX + EAX*4 + 0x01AC1D23] = 0` |
| `0x5C43DF` | `0x5C43EA` | `0x5C43F8` | `0x5C4403`: `M8[EDX + EAX*4 + 0x01AC1D25] = 0` |
| `0x5C440B` | `0x5C4416` | `0x5C4424` | `0x5C442F`: `M8[EDX + EAX*4 + 0x01AC1D26] = 0` |
| `0x5C4437` | `0x5C4442` | `0x5C4450` | `0x5C445B`: `M8[EDX + EAX*4 + 0x01AC1D27] = 0` |
| `0x5C4463` | `0x5C446E` | `0x5C447C` | `0x5C4487`: `M8[EDX + EAX*4 + 0x01AC1D08] = 0` |
| `0x5C448F` | `0x5C449A` | `0x5C44A8` | `0x5C44B3`: `M8[EDX + EAX*4 + 0x01AC1D3C] = 0` |
| `0x5C44BB` | `0x5C44C6` | `0x5C44D4` | `0x5C44DF`: `M8[EDX + EAX*4 + 0x01AC1D06] = 0` |
| `0x5C44E7` | `0x5C44F2` | `0x5C4500` | `0x5C450B`: `M8[EDX + EAX*4 + 0x01AC1D07] = 0` |
| `0x5C4513` | `0x5C451E` | `0x5C452C` | `0x5C4537`: `M8[EDX + EAX*4 + 0x01AC1D05] = 0` |
| `0x5C453F` | `0x5C454A` | `0x5C4558` | `0x5C4563`: `M16[EDX + EAX*4 + 0x01AC1C96] = 0` |
| `0x5C456D` | `0x5C4578` | `0x5C4586` | `0x5C4591`: `M8[EDX + EAX*4 + 0x01AC1C95] = 1` |

Epilogue:

```text
0x5C4599: POP32(ECX)
0x5C459A: POP32(EBP)
0x5C459B: RET
```

The `POP ECX` restores whatever 32-bit value occupied the locally allocated stack slot. Because `M32[EBP-4]` was explicitly overwritten with entry `EAX`, this means the function returns with `ECX = entry_EAX`; describing this as preservation of the caller’s original `ECX` would be incorrect.

## Write, call, and exit summary

Explicit non-control memory writes:

- `0x5C432C`: one 32-bit stack-local write.
- `0x5C4353`–`0x5C4537`: twelve ordered 8-bit zero writes.
- `0x5C4563`: one 16-bit zero write.
- `0x5C4591`: one 8-bit write of `1`.
- `0x5C4E9F`: one 32-bit stack push used in the later opaque call setup.

Stack/control writes also occur for every `PUSH` and `CALL`, since x86 pushes values or return addresses onto the stack.

Calls:

- `0x5C4E6B → 0x5C4328`, with the requested unit-like index value in `EAX`.
- Within `0x5C4328`, up to fourteen calls to `0x406EE0` and fourteen calls to `0x406EE8`, each conditional on its corresponding unsigned bound or signed multiplication-overflow test.
- Caller body: up to three calls each to `0x406EE0` and `0x406EE8`.
- `0x5C4F00 → 0x599920`, with the exact register/stack setup shown above.

External exits:

- Any opaque call may fail to return.
- `0x5C4F0C` branches to `0x5C4FA2` when the continuation’s slot-168 comparison fails.
- Fall-through at `0x5C4F12` is also outside the supplied extent.

Assumptions and unresolved points:

- Addresses are treated literally as 32-bit x86 effective addresses.
- No semantic record-field names are assigned to any displacement.
- The meaning and preservation behavior of `0x406EE0`, `0x406EE8`, and `0x599920` remain unknown.
- In particular, a returning check helper could change `EAX`, affecting the immediately following calculation or memory access. A returning overflow helper could likewise change `EAX`; `EDX` is reloaded afterward, but `EAX` is not.
- The three values prepared for `0x599920` are reported as machine-level call setup, not as a claimed source-language ABI.
- The packet establishes compiled behavior shared by CoM2 1.05.11 and Warlord 1.5.12.9; version-specific scripts may overwrite it, but no script evidence was supplied here.