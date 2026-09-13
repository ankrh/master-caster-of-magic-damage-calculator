# Revised Method B derivation: slot 229 route

This derives only the supplied instructions. Memory names are width-based; no record-field names, source ABI, or unstated call effects are inferred.

## Notation and call model

- `M8[a]`, `M16[a]`, `M32[a]` are exact-width memory accesses.
- Register arithmetic wraps modulo \(2^{32}\).
- `IMUL32(a, 0x1E1)` stores the low 32 bits in `EAX` and sets `OF` when the signed product is not representable.
- `PUSH32(v)` means `ESP = ESP - 4; M32[ESP] = v`.
- Every `CALL target` performs `PUSH32(return_address)` before transferring control.
- A normal `RET` reads its target from `M32[ESP]` and advances `ESP` by four.
- Calls to `0x406EE0`, `0x406EE8`, and `0x599920` are opaque. They may not return. If they return, their register and memory effects are unknown.
- Consequently, a returning helper may change `EAX`, `ECX`, `EDX`, `EBP`, `ESP`, or relevant memory. The pseudocode below describes the explicitly encoded continuation using whatever state the helper leaves.
- For a helper-free lookup, the scaled address may be simplified from  
  `base + (X*0x1E1)*4 + displacement` to  
  `base + X*0x784 + displacement`.  
  This is one equivalent representation, not an additional indexing step. On a returning-helper path, the literal `base + EAX*4 + displacement` form must be retained.

## Entry dispatch

```text
0x5C4E57:
    if M32[EBP - 4] != 229:
        goto 0x5C4F05
    else:
        goto 0x5C4E64
```

Thus the requested body is `[0x5C4E64, 0x5C4F05)`.

## Call to `RemoveNormalUniteffects`

```text
0x5C4E64:
    EAX = M32[0x70802C]
    EAX = M32[EAX]

0x5C4E6B:
    PUSH32(0x5C4E70)
    transfer to 0x5C4328
```

The 32-bit value loaded through `0x70802C` is the only explicitly prepared input. It is not assigned a semantic name.

If `0x5C4328` returns normally, its `RET` consumes the pushed return address and execution resumes at `0x5C4E70`. Its body is derived separately below.

## Three caller-side lookup sequences

For each lookup, let `X` be the 32-bit value freshly read through `0x70802C`.

The encoded guard-and-scale sequence is:

```text
EAX = X - 1

if unsigned(EAX) > 0x00009C3F:
    CALL 0x406EE0
    // If it returns, EAX and all other state are whatever the helper left.

EAX = EAX + 1
(EAX, OF) = IMUL32(EAX, 0x000001E1)

if OF:
    CALL 0x406EE8
    // If it returns, EAX and all other state are whatever the helper left.
```

On the helper-free path, the unsigned check passes exactly when `X` is in `[1,40000]`. Then the increment restores `X`, and:

```text
EAX = X * 0x1E1
```

The maximum product is `40000 * 481 = 19,240,000`, so signed overflow cannot occur on that helper-free in-range path. An executed `0x406EE8` call is therefore possible only after the bounds-helper path has returned with state leading to signed multiplication overflow.

On any returning-helper path, the later memory operand uses the actual `EAX` present at that instruction. It must not be reinterpreted as an original index and multiplied by `0x1E1` a second time.

### First lookup and stack argument

```text
0x5C4E70:
    EAX = M32[0x70802C]
    EAX = M32[EAX]
    EAX = EAX - 1

0x5C4E78:
    if unsigned(EAX) > 0x00009C3F:
        CALL 0x406EE0 at 0x5C4E7F
        // CALL pushes return address 0x5C4E84.
        // Non-return is an external exit.

0x5C4E84:
    EAX = EAX + 1
    (EAX, OF) = IMUL32(EAX, 0x000001E1)

0x5C4E8B:
    if OF:
        CALL 0x406EE8 at 0x5C4E8D
        // CALL pushes return address 0x5C4E92.
        // Non-return is an external exit.

0x5C4E92:
    EDX = M32[0x709188]
    EAX = M32[EDX + EAX*4 + 0x01AC1C48]

0x5C4E9F:
    PUSH32(EAX)
```

On the helper-free path only, the read address is equivalently:

```text
M32[M32[0x709188] + X*0x784 + 0x01AC1C48]
```

The push writes this loaded dword to the stack. It remains at `[ESP]` until later instructions or opaque callees alter the stack.

### Second lookup into `ECX`

```text
0x5C4EA0:
    EAX = M32[0x70802C]
    EAX = M32[EAX]
    EAX = EAX - 1

0x5C4EA8:
    if unsigned(EAX) > 0x00009C3F:
        CALL 0x406EE0 at 0x5C4EAF
        // CALL pushes return address 0x5C4EB4.
        // Non-return is an external exit.

0x5C4EB4:
    EAX = EAX + 1
    (EAX, OF) = IMUL32(EAX, 0x000001E1)

0x5C4EBB:
    if OF:
        CALL 0x406EE8 at 0x5C4EBD
        // CALL pushes return address 0x5C4EC2.
        // Non-return is an external exit.

0x5C4EC2:
    EDX = M32[0x709188]
    ECX = M32[EDX + EAX*4 + 0x01AC1C44]
```

On the helper-free path only, the read address is equivalently:

```text
M32[M32[0x709188] + X*0x784 + 0x01AC1C44]
```

### Third lookup into `EDX`

```text
0x5C4ECF:
    EAX = M32[0x70802C]
    EAX = M32[EAX]
    EAX = EAX - 1

0x5C4ED7:
    if unsigned(EAX) > 0x00009C3F:
        CALL 0x406EE0 at 0x5C4EDE
        // CALL pushes return address 0x5C4EE3.
        // Non-return is an external exit.

0x5C4EE3:
    EAX = EAX + 1
    (EAX, OF) = IMUL32(EAX, 0x000001E1)

0x5C4EEA:
    if OF:
        CALL 0x406EE8 at 0x5C4EEC
        // CALL pushes return address 0x5C4EF1.
        // Non-return is an external exit.

0x5C4EF1:
    EDX = M32[0x709188]
    EDX = M32[EDX + EAX*4 + 0x01AC1C74]
```

On the helper-free path only, the read address is equivalently:

```text
M32[M32[0x709188] + X*0x784 + 0x01AC1C74]
```

If neither third-lookup helper executes, `ECX` is exactly the value loaded at `0x5C4EC8`. If either helper executes and returns, `ECX` may have been changed.

## Opaque `RecalculateUnits` call

```text
0x5C4EFE:
    EAX = 0

0x5C4F00:
    PUSH32(0x5C4F05)
    transfer to opaque 0x599920
```

Immediately before the call instruction, on a path where intervening helpers have not disturbed the relevant state:

```text
EAX = 0
EDX = dword loaded at 0x5C4EF7
ECX = dword loaded at 0x5C4EC8
M32[ESP] = dword pushed at 0x5C4E9F
```

These are machine-level call-site facts, not a source-language ABI declaration.

The call itself pushes return address `0x5C4F05`, temporarily placing that address above the earlier pushed dword. No caller cleanup instruction occurs between a normal return and `0x5C4F05`. Because `0x599920` is opaque, neither its stack convention nor its effects on the earlier pushed value may be inferred.

If it does not return, that is an external exit. If it returns normally to the encoded return address, execution resumes at `0x5C4F05`.

## Rejoin and following dispatch test

```text
0x5C4F05:
    if M32[EBP - 4] != 168:
        goto 0x5C4FA2
    else:
        goto 0x5C4F12
```

Therefore:

- A non-229 entry reaches `0x5C4F05` directly from `0x5C4E5E`.
- A slot-229 execution for which all necessary calls return falls through to the same continuation at `0x5C4F05`.
- Both `0x5C4FA2` and the fall-through address `0x5C4F12` are outside the supplied extent.
- If `M32[EBP-4]` is still 229, the comparison with 168 fails and execution branches to `0x5C4FA2`.
- The supplied caller body and helper-free execution of `0x5C4328` do not explicitly write the caller’s `[EBP-4]`. Nevertheless, opaque calls may modify memory or registers, so the value observed at `0x5C4F05` is not guaranteed to remain 229.

# `RemoveNormalUniteffects`, `[0x5C4328,0x5C459C)`

## Prologue and the ECX stack-slot overwrite

Let `entry_EAX` be the value in `EAX` on entry.

```text
0x5C4328:
    PUSH32(EBP)                  // saves entry EBP

0x5C4329:
    EBP = ESP

0x5C432B:
    PUSH32(ECX)                  // reserves a 4-byte slot initially containing entry ECX

0x5C432C:
    M32[EBP - 4] = EAX          // overwrites that slot with entry_EAX
```

Thus the push does not create a preserved-ECX slot: its contents are immediately replaced by `entry_EAX`.

## Repeated calculation and exact ordered writes

Each block begins by reloading `M32[EBP-4]` and encodes:

```text
EAX = M32[EBP - 4]
EAX = EAX - 1

if unsigned(EAX) > 0x00009C3F:
    CALL 0x406EE0
    // CALL pushes the following instruction address.
    // Non-return is an external exit.
    // If it returns, its state changes are unknown.

EAX = EAX + 1
(EAX, OF) = IMUL32(EAX, 0x000001E1)

if OF:
    CALL 0x406EE8
    // CALL pushes the following instruction address.
    // Non-return is an external exit.
    // If it returns, its state changes are unknown.

EDX = M32[0x709188]
perform the listed write using the actual current EAX
```

On a completely helper-free path with `entry_EAX = X` in `[1,40000]`, every block uses:

```text
EAX = X * 0x1E1
address = M32[0x709188] + EAX*4 + displacement
        = M32[0x709188] + X*0x784 + displacement
```

The second form is merely the simplified equivalent of the first. It must not be scaled again.

If a helper executes and returns, the current block’s write uses whatever `EAX` that path produces. Helpers may also change the stack local, `EBP`, the base pointer stored at `0x709188`, or other memory, so later blocks need not retain the original input or base.

The exact ordered blocks are:

| Block | Bounds branch/call | Overflow branch/call | Explicit non-stack write |
|---|---|---|---|
| `0x5C432F` | `jbe 0x5C433F`; otherwise call `0x406EE0` at `0x5C433A` | `jno 0x5C434D`; otherwise call `0x406EE8` at `0x5C4348` | `0x5C4353`: `M8[EDX + EAX*4 + 0x01AC1D2C] = 0` |
| `0x5C435B` | `jbe 0x5C436B`; call at `0x5C4366` | `jno 0x5C4379`; call at `0x5C4374` | `0x5C437F`: `M8[EDX + EAX*4 + 0x01AC1D2B] = 0` |
| `0x5C4387` | `jbe 0x5C4397`; call at `0x5C4392` | `jno 0x5C43A5`; call at `0x5C43A0` | `0x5C43AB`: `M8[EDX + EAX*4 + 0x01AC1D2A] = 0` |
| `0x5C43B3` | `jbe 0x5C43C3`; call at `0x5C43BE` | `jno 0x5C43D1`; call at `0x5C43CC` | `0x5C43D7`: `M8[EDX + EAX*4 + 0x01AC1D23] = 0` |
| `0x5C43DF` | `jbe 0x5C43EF`; call at `0x5C43EA` | `jno 0x5C43FD`; call at `0x5C43F8` | `0x5C4403`: `M8[EDX + EAX*4 + 0x01AC1D25] = 0` |
| `0x5C440B` | `jbe 0x5C441B`; call at `0x5C4416` | `jno 0x5C4429`; call at `0x5C4424` | `0x5C442F`: `M8[EDX + EAX*4 + 0x01AC1D26] = 0` |
| `0x5C4437` | `jbe 0x5C4447`; call at `0x5C4442` | `jno 0x5C4455`; call at `0x5C4450` | `0x5C445B`: `M8[EDX + EAX*4 + 0x01AC1D27] = 0` |
| `0x5C4463` | `jbe 0x5C4473`; call at `0x5C446E` | `jno 0x5C4481`; call at `0x5C447C` | `0x5C4487`: `M8[EDX + EAX*4 + 0x01AC1D08] = 0` |
| `0x5C448F` | `jbe 0x5C449F`; call at `0x5C449A` | `jno 0x5C44AD`; call at `0x5C44A8` | `0x5C44B3`: `M8[EDX + EAX*4 + 0x01AC1D3C] = 0` |
| `0x5C44BB` | `jbe 0x5C44CB`; call at `0x5C44C6` | `jno 0x5C44D9`; call at `0x5C44D4` | `0x5C44DF`: `M8[EDX + EAX*4 + 0x01AC1D06] = 0` |
| `0x5C44E7` | `jbe 0x5C44F7`; call at `0x5C44F2` | `jno 0x5C4505`; call at `0x5C4500` | `0x5C450B`: `M8[EDX + EAX*4 + 0x01AC1D07] = 0` |
| `0x5C4513` | `jbe 0x5C4523`; call at `0x5C451E` | `jno 0x5C4531`; call at `0x5C452C` | `0x5C4537`: `M8[EDX + EAX*4 + 0x01AC1D05] = 0` |
| `0x5C453F` | `jbe 0x5C454F`; call at `0x5C454A` | `jno 0x5C455D`; call at `0x5C4558` | `0x5C4563`: `M16[EDX + EAX*4 + 0x01AC1C96] = 0` |
| `0x5C456D` | `jbe 0x5C457D`; call at `0x5C4578` | `jno 0x5C458B`; call at `0x5C4586` | `0x5C4591`: `M8[EDX + EAX*4 + 0x01AC1C95] = 1` |

This preserves the actual order: twelve byte-zero writes, one word-zero write, then one byte-one write.

## Epilogue and return state

```text
0x5C4599:
    ECX = M32[ESP]
    ESP = ESP + 4

0x5C459A:
    EBP = M32[ESP]
    ESP = ESP + 4

0x5C459B:
    EIP = M32[ESP]
    ESP = ESP + 4
```

On the helper-free path, the stack frame remains intact and the local slot still contains `entry_EAX`. Therefore:

```text
ECX = entry_EAX
EBP = entry_EBP
ESP after RET = entry_ESP + 4
EAX = entry_EAX * 0x1E1
EDX = M32[0x709188] as loaded at 0x5C458B
```

The `ESP` expression uses `entry_ESP` as the value on entry before the caller-pushed return address is consumed: the plain `RET` removes that return address, with no argument-byte adjustment.

`ECX = entry_EAX` is not preservation of the caller’s original `ECX`; it results from overwriting the pushed ECX slot at `0x5C432C` and later popping that overwritten slot.

On an arbitrary returning-helper path, none of those final register equalities is guaranteed. A helper may alter the stack local or frame state; the epilogue pops whatever the effective stack locations contain when reached.

## Complete explicit effect summary

Explicit non-control writes in execution order are:

1. Callee prologue:
   - `0x5C4328`: stack write of saved `EBP`.
   - `0x5C432B`: stack write of entry `ECX`.
   - `0x5C432C`: 32-bit overwrite of `[EBP-4]` with entry `EAX`.

2. Callee body:
   - Twelve ordered 8-bit zero writes through `0x5C4537`.
   - One 16-bit zero write at `0x5C4563`.
   - One 8-bit write of `1` at `0x5C4591`.

3. Caller after the callee:
   - `0x5C4E9F`: one 32-bit stack write for the pushed lookup value.

Control-related stack writes:

- `0x5C4E6B` pushes return address `0x5C4E70`.
- Each executed `0x406EE0` or `0x406EE8` call pushes its own next-instruction address.
- `0x5C4F00` pushes return address `0x5C4F05`.
- Normal returns consume their corresponding return addresses; opaque callees’ other stack effects are unknown.

Calls and possible external exits:

- One call from `0x5C4E6B` to the supplied `0x5C4328` callee.
- Inside that callee, up to fourteen conditional calls to `0x406EE0` and fourteen to `0x406EE8`.
- In the caller body, up to three conditional calls to each helper.
- One opaque call from `0x5C4F00` to `0x599920`.
- Any opaque call may fail to return.
- After a returning `0x599920`, control rejoins the dispatch at `0x5C4F05`, then leaves the supplied extent through `0x5C4FA2` or `0x5C4F12`.