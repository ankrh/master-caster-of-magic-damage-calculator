# F276-source (slot 229 branch): revised derivation of CASTER.EXE [0x5C4E57, 0x5C4F12) and callee `RemoveNormalUniteffects` [0x5C4328, 0x5C459C)

This derivation uses only the disassembly and TD32 metadata in `packet.md`, checked against the received review. I read no other file and executed nothing. I don't need any more evidence: the questions that remain open are about calls outside the supplied extents, which the packet says stay opaque.

## Review verification

I checked each review point against the raw instructions.

1. **ECX on return from the callee (accepted, and it was a real error).** `push ecx` at 0x5C432B is at once overwritten by `mov [ebp-4], eax` at 0x5C432C. `pop ecx` at 0x5C4599 therefore loads whatever `M32[EBP-4]` holds at that moment. With no helper calls, nothing else writes that slot, so ECX on return equals EAX on entry. The incoming ECX is not restored.
2. **ECX at 0x5C4F00 (accepted).** ECX is loaded at 0x5C4EC8. The third indexing sequence can then call 0x406EE0 (at 0x5C4EDE) or 0x406EE8 (at 0x5C4EEC). If one of those calls returns, ECX is not proven.
3. **The helper caveat covered too little (accepted).** A returning opaque helper may change EAX, ECX, EDX, EBP, ESP, flags or memory. I list below which of these the code reloads afterwards.
4. **`REC` was applied twice (accepted).** In my earlier text, `REC(eax, …)` came after the pattern had already run. I now write the accessed memory directly as `M[EDX + EAX*4 + disp]`. The `X*0x784` form appears only as a derived value on helper-free paths.
5–7. **Address, register and `[ESP]` summaries (accepted).** These now apply only to helper-free paths.
8. **Write count (accepted).** The callee's local `mov [ebp-4], eax` write and the stack effects are now listed.
9. **"The caller ignores EAX and EDX" (accepted).** I now state exactly where each register is overwritten.
10. **Wording suggestions (adopted).** I use `M32[...] != const` for the equality tests, describe the helpers only as opaque, and no longer say "no stack args".

## Notation

- `M8`, `M16` and `M32` mean memory accessed at that width.
- Each indexing sequence in both extents has this shape (addresses differ per site):
  ```
  eax = <source>                     // 32-bit
  eax = eax - 1                      // dec
  if (eax >u 0x9C3F) call 0x406EE0   // cmp/jbe; opaque, conditional
  eax = eax + 1                      // inc
  eax = eax * 0x1E1 (signed 32-bit imul)
  if (OF) call 0x406EE8              // jno; opaque, conditional
  edx = M32[0x709188]
  ... M[EDX + EAX*4 + disp] ...
  ```
- **Helper-free path** means neither conditional helper is called in a given sequence. On such a path, `source - 1 ≤u 0x9C3F`, so the source is in [1, 40000]. The product is at most 19,240,000, so the `imul` cannot overflow and 0x406EE8 is never reached. The access is then at `M32[0x709188] + source*0x784 + disp`.
- **Returning-helper path** means a helper is called and returns. From that point, EAX, ECX, EDX, flags, EBP, ESP and memory are all unknown until something explicitly reloads them. Within the sequence, EDX is reloaded from `[0x709188]`. EAX is not reloaded; it goes straight into `inc`/`imul` or the address. Nothing shows whether either helper returns at all.

## Caller extent [0x5C4E57, 0x5C4F12)

```
0x5C4E57: if (M32[EBP-4] != 0xE5 /*229*/) goto 0x5C4F05;
// ---- body [0x5C4E64, 0x5C4F05) ----
0x5C4E64: eax = M32[M32[0x70802C]];
0x5C4E6B: call 0x5C4328                 // pushes return address 0x5C4E70; EAX as above
                                        // no explicit push immediately precedes this call

// sequence A
0x5C4E70: eax = M32[M32[0x70802C]];     // re-read; nothing is assumed preserved across the call
0x5C4E77: dec; 0x5C4E78 cmp 0x9C3F; 0x5C4E7D jbe; 0x5C4E7F call 0x406EE0 (conditional)
0x5C4E84: inc; 0x5C4E85 imul 0x1E1; 0x5C4E8B jno; 0x5C4E8D call 0x406EE8 (conditional)
0x5C4E92: edx = M32[0x709188];
0x5C4E98: eax = M32[EDX + EAX*4 + 0x1AC1C48];
0x5C4E9F: push eax                      // 32-bit write at ESP-4; ESP -= 4

// sequence B
0x5C4EA0: eax = M32[M32[0x70802C]];
0x5C4EA7..0x5C4EBD: pattern (0x406EE0 at 0x5C4EAF, 0x406EE8 at 0x5C4EBD, both conditional)
0x5C4EC2: edx = M32[0x709188];
0x5C4EC8: ecx = M32[EDX + EAX*4 + 0x1AC1C44];

// sequence C
0x5C4ECF: eax = M32[M32[0x70802C]];
0x5C4ED6..0x5C4EEC: pattern (0x406EE0 at 0x5C4EDE, 0x406EE8 at 0x5C4EEC, both conditional)
0x5C4EF1: edx = M32[0x709188];
0x5C4EF7: edx = M32[EDX + EAX*4 + 0x1AC1C74];

0x5C4EFE: eax = 0;                      // xor eax,eax (also clears flags state)
0x5C4F00: call 0x599920 (@Units@RecalculateUnits)   // opaque; pushes return address 0x5C4F05
// ---- falls through; no jump in the body ----
0x5C4F05: if (M32[EBP-4] != 0xA8 /*168*/) goto 0x5C4FA2;   // equal: falls to 0x5C4F12
```

### State at the call at 0x5C4F00

| Register or slot | Value | When it holds |
|---|---|---|
| EAX | 0 | All paths that reach the call (set at 0x5C4EFE, after every helper site) |
| EDX | dword loaded at 0x5C4EF7 | All paths that reach the call (no helper site follows it) |
| ECX | dword loaded at 0x5C4EC8 | Only if neither helper in sequence C is called, or a called helper preserves ECX (unproven) |
| `[ESP]` | dword pushed at 0x5C4E9F | Only if no helper in sequences B or C is called, or those calls preserve ESP and that stack slot (unproven) |

On an all-helper-free path, with `P = M32[0x70802C]` and `G = M32[0x709188]` re-read at each use:
- the pushed value is `M32[G + M32[P]*0x784 + 0x1AC1C48]`
- ECX is `M32[G + M32[P]*0x784 + 0x1AC1C44]`
- EDX is `M32[G + M32[P]*0x784 + 0x1AC1C74]`

### What happens to the callee's returned registers
- **EAX** is overwritten at 0x5C4E70.
- **EDX** is overwritten at 0x5C4E92.
- **ECX** is overwritten at 0x5C4EC8.

A returning helper in sequence A can see the callee's ECX, and on helper-free callee paths that ECX equals the entry EAX. The body never reads ECX before 0x5C4EC8, though.

### Evaluation order
1. The callee 0x5C4328 runs.
2. The pushed value (+0x1AC1C48) is read.
3. ECX (+0x1AC1C44) is loaded.
4. EDX (+0x1AC1C74) is loaded.
5. EAX is set to 0.
6. 0x599920 is called.

Each of the three loads re-reads both `[[0x70802C]]` and `[0x709188]`.

### Where the body rejoins
- The body falls through into 0x5C4F05. That is the same target the `jne` at 0x5C4E5E takes for any slot value other than 229. The slot-229 route and the skip route meet there, at the next dispatch test (slot 168).
- For the route to rejoin with the same frame, 0x599920 and any helper must return with EBP intact. That is not proven.
- The test at 0x5C4F05 re-reads `M32[EBP-4]`. If it still holds 229 (unproven after opaque calls), control goes to 0x5C4FA2.
- This extent has no `add esp` after 0x5C4F00. Whether 0x599920 removes the pushed dword is not shown. The argument placement (EAX, EDX, ECX, one stack slot) is consistent with a callee-cleanup register convention, but no ABI is claimed.

## Callee `RemoveNormalUniteffects` [0x5C4328, 0x5C459C)

```
0x5C4328: push ebp                      // 32-bit stack write
0x5C4329: ebp = esp
0x5C432B: push ecx                      // 32-bit stack write; reserves the slot [EBP-4]
0x5C432C: M32[EBP-4] = eax              // overwrites the pushed ECX value with entry EAX
// 14 repetitions; each is: eax = M32[EBP-4]; pattern (conditional opaque helpers); edx = M32[0x709188]; then the write:
0x5C4353: M8 [EDX + EAX*4 + 0x1AC1D2C] = 0
0x5C437F: M8 [EDX + EAX*4 + 0x1AC1D2B] = 0
0x5C43AB: M8 [EDX + EAX*4 + 0x1AC1D2A] = 0
0x5C43D7: M8 [EDX + EAX*4 + 0x1AC1D23] = 0
0x5C4403: M8 [EDX + EAX*4 + 0x1AC1D25] = 0
0x5C442F: M8 [EDX + EAX*4 + 0x1AC1D26] = 0
0x5C445B: M8 [EDX + EAX*4 + 0x1AC1D27] = 0
0x5C4487: M8 [EDX + EAX*4 + 0x1AC1D08] = 0
0x5C44B3: M8 [EDX + EAX*4 + 0x1AC1D3C] = 0
0x5C44DF: M8 [EDX + EAX*4 + 0x1AC1D06] = 0
0x5C450B: M8 [EDX + EAX*4 + 0x1AC1D07] = 0
0x5C4537: M8 [EDX + EAX*4 + 0x1AC1D05] = 0
0x5C4563: M16[EDX + EAX*4 + 0x1AC1C96] = 0    // covers bytes +0x1AC1C96 and +0x1AC1C97
0x5C4591: M8 [EDX + EAX*4 + 0x1AC1C95] = 1    // the only non-zero write
0x5C4599: pop ecx                       // ECX = M32[EBP-4]
0x5C459A: pop ebp
0x5C459B: ret                           // plain ret, no imm16
```

The instruction addresses of each repetition's load, `dec` and `cmp`, `jbe`, helper calls and `mov edx` are as listed in the packet.

### Helper-free paths
Here `X` is the entry EAX:
- Each write lands at `M32[0x709188] + X*0x784 + disp`, with `[0x709188]` re-read for each write.
- On return:
  - **EAX** = X·0x1E1
  - **EDX** = the last read of `[0x709188]`
  - **ECX** = X, not the incoming ECX
  - **EBP** = its value on entry (the saved EBP is popped back)

### Returning-helper paths
- Everything after the called helper is unproven: the index held in EAX, the write address, whether `[EBP-4]` or `[0x709188]` changed, and ECX, EBP and ESP on return.
- Each repetition re-reads `[EBP-4]` through the current EBP, and EDX is still reloaded before each write.

## Summary

### Memory writes
- **Caller body:**
  - the `push eax` at 0x5C4E9F (32-bit)
  - return-address pushes by each executed `call`
  - no `mov` writes
- **Callee:** 15 explicit `mov` writes:
  - one 32-bit local write at 0x5C432C
  - twelve 8-bit writes of 0
  - one 16-bit write of 0
  - one 8-bit write of 1
- **Callee stack writes:** `push ebp`, `push ecx`, and return-address pushes for any helper calls.
- **Opaque callees** (0x406EE0, 0x406EE8, 0x599920) may write memory. That is not shown.

### Calls

| Site | Target | Condition | Stated inputs |
|---|---|---|---|
| 0x5C4E6B | 0x5C4328 | always (in the body) | EAX = `M32[M32[0x70802C]]` |
| 0x5C4E7F, 0x5C4EAF, 0x5C4EDE | 0x406EE0 | `eax-1 >u 0x9C3F` | opaque |
| 0x5C4E8D, 0x5C4EBD, 0x5C4EEC | 0x406EE8 | `imul` overflow | opaque |
| 14 sites each in the callee | 0x406EE0 / 0x406EE8 | same conditions | opaque |
| 0x5C4F00 | 0x599920 | always (if reached) | EAX = 0, EDX = +0x1AC1C74 load, plus ECX and `[ESP]` with the path qualifiers above |

### Exits and branches
- 0x5C4E5E: `jne` to 0x5C4F05.
- The body falls through to 0x5C4F05.
- 0x5C4F0C: `jne` to 0x5C4FA2; equality falls to 0x5C4F12. Both are outside the supplied range, which does not necessarily mean they leave the procedure.
- The callee returns at 0x5C459B.
- Any opaque call might not return.

## Open questions
1. Whether 0x406EE0 and 0x406EE8 return, and what they preserve.
2. Whether 0x599920 returns, cleans up the stack, or preserves EBP and `M32[EBP-4]`. This is what decides the path taken at 0x5C4F05.
3. Whether `[0x70802C]`, `[[0x70802C]]` or `[0x709188]` can alias the record bytes the callee writes. The code re-reads them, and I assume nothing either way.
4. What the fields mean. I give no names for any displacement.
5. Whether the scripts of either game version actually take the slot-229 route. That is outside this evidence.
