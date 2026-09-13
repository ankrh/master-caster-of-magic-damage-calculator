# F276-source (slot 229 branch): derivation of CASTER.EXE [0x5C4E57, 0x5C4F12) and its callee RemoveNormalUniteffects [0x5C4328, 0x5C459C)

Everything here comes from the disassembly in `packet.md` only. I did not execute anything or look at any other file.

## Notation

- `G` means `dword [0x709188]`. It is read again from memory at every use, as the code does.
- `P` means `dword [0x70802c]`, a pointer. `U` means `dword [P]`. Both are also read again at every use.
- Every indexed access follows this pattern:
  ```
  t = X - 1; if (uint32)t > 0x9C3F: call 0x406EE0   // opaque
  t = t + 1
  t = t * 0x1E1 (signed imul, 32-bit); if OF: call 0x406EE8   // opaque
  addr = G + t*4 + disp            // = G + X*0x784 + disp when X in [1, 40000]
  ```
  I write this as `REC(X, disp)`.
- **Helper caveat:** 0x406EE0 and 0x406EE8 are opaque. Given the checks around them, they look like range-error and overflow-error handlers, but nothing here shows they never return.
  - If one does return, execution carries on with whatever EAX it hands back. That EAX then goes into `inc`, `imul` and the address calculation.
  - I describe that case as "helper returned" and do not guess what EAX would be.
- For X in [1, 40000], the `imul` cannot overflow (40000 × 0x1E1 = 19,240,000), so 0x406EE8 cannot be reached on the normal path.

## Caller extent [0x5C4E57, 0x5C4F12)

```
0x5C4E57: if (int32 dword [ebp-4] != 0xE5 /*229*/) goto 0x5C4F05;   // compare is 32-bit
// ---- slot 229 body [0x5C4E64, 0x5C4F05) ----
0x5C4E64: eax = dword [P];            // eax = U (read #1)
0x5C4E6B: call 0x5C4328 (RemoveNormalUniteffects), EAX = U   // returns (ret at 0x5C459B); no stack args
          // P, U, G are NOT assumed preserved across this call; all are re-read below.

// argument A (pushed): read #2 of U
0x5C4E70: eax = dword [dword [0x70802c]]
0x5C4E77..0x5C4E8D: bounds/overflow pattern (0x406EE0 / 0x406EE8 opaque)
0x5C4E92: edx = G
0x5C4E98: eax = dword [REC(eax, 0x1AC1C48)]
0x5C4E9F: push eax                    // 32-bit stack argument

// argument ECX: read #3 of U
0x5C4EA0: eax = dword [dword [0x70802c]]
0x5C4EA7..0x5C4EBD: pattern
0x5C4EC2: edx = G
0x5C4EC8: ecx = dword [REC(eax, 0x1AC1C44)]

// argument EDX: read #4 of U
0x5C4ECF: eax = dword [dword [0x70802c]]
0x5C4ED6..0x5C4EEC: pattern
0x5C4EF1: edx = G
0x5C4EF7: edx = dword [REC(eax, 0x1AC1C74)]

0x5C4EFE: eax = 0                     // xor eax,eax (32-bit)
0x5C4F00: call 0x599920 (RecalculateUnits)   // opaque
          // call-time state: EAX=0, EDX=dword[+0x1AC1C74], ECX=dword[+0x1AC1C44],
          //                  [esp]=dword[+0x1AC1C48] (the push at 0x5C4E9F)
          // This extent contains no add esp after the call. Whether the callee
          // pops the stack argument is not shown (see U3).
// ---- fall through: the body ends here ----
0x5C4F05: if (int32 dword [ebp-4] != 0xA8) goto 0x5C4FA2;   // [ebp-4] re-read after the opaque call
          // equal -> 0x5C4F12 (outside the extent)
```

**Evaluation order:**
1. RemoveNormalUniteffects runs first.
2. The pushed argument (+0x1AC1C48) is read next.
3. Then ECX (+0x1AC1C44), then EDX (+0x1AC1C74).
4. Then EAX is set to 0 and RecalculateUnits is called.

Each of the three reads fetches U again through `[0x70802c]` and fetches `G` again.

**Where the body rejoins:**
- The body has no jump of its own. It falls through into 0x5C4F05.
- 0x5C4F05 is the same address the `jne` at 0x5C4E5E jumps to for any value other than 229.
- So the 229 route and the skip route meet at 0x5C4F05, the next dispatch test (slot 0xA8 = 168).
- If `[ebp-4]` still holds 229 when RecalculateUnits returns, the next test fails and control goes to 0x5C4FA2. That is not proven, because the callee is opaque.
- The body writes nothing to memory itself. It only pushes one stack slot, and the two callees may write.

## Callee RemoveNormalUniteffects [0x5C4328, 0x5C459C)

```
0x5C4328: push ebp; mov ebp,esp; push ecx        // reserves [ebp-4] (holds the old ECX value)
0x5C432C: dword [ebp-4] = eax                    // arg X = incoming EAX
// Each step below: eax = dword [ebp-4]; pattern (0x406EE0/0x406EE8 opaque); edx = G; then the write.
0x5C4353: byte [REC(X, 0x1AC1D2C)] = 0x00
0x5C437F: byte [REC(X, 0x1AC1D2B)] = 0x00
0x5C43AB: byte [REC(X, 0x1AC1D2A)] = 0x00
0x5C43D7: byte [REC(X, 0x1AC1D23)] = 0x00
0x5C4403: byte [REC(X, 0x1AC1D25)] = 0x00
0x5C442F: byte [REC(X, 0x1AC1D26)] = 0x00
0x5C445B: byte [REC(X, 0x1AC1D27)] = 0x00
0x5C4487: byte [REC(X, 0x1AC1D08)] = 0x00
0x5C44B3: byte [REC(X, 0x1AC1D3C)] = 0x00
0x5C44DF: byte [REC(X, 0x1AC1D06)] = 0x00
0x5C450B: byte [REC(X, 0x1AC1D07)] = 0x00
0x5C4537: byte [REC(X, 0x1AC1D05)] = 0x00
0x5C4563: word [REC(X, 0x1AC1C96)] = 0x0000      // 16-bit, covers +0x1AC1C96..+0x1AC1C97
0x5C4591: byte [REC(X, 0x1AC1C95)] = 0x01        // the only non-zero write
0x5C4599: pop ecx; pop ebp; ret                  // plain ret, pops no arguments
```

- Before each write, X is read again from `[ebp-4]` and `G` is read again. The helper calls between writes may change either.
- On a normal return: EAX = X·0x1E1, EDX = the last `G` read, and ECX = the incoming ECX (popped back from the slot).
- The caller ignores EAX and EDX, because it reloads both.

## Summary

**Memory writes**
- The caller body writes only the push at 0x5C4E9F.
- The callee makes 14 writes in the order listed above: 12 bytes set to 0, one word set to 0, then one byte set to 1. Each is at `G + U*0x784 + disp`, with U taken at 0x5C4E64.

**Calls**

| Address | Target | Notes |
|---|---|---|
| 0x5C4E6B | 0x5C4328 | EAX = U |
| 0x5C4F00 | 0x599920 | EAX=0, EDX=[+0x1C74], ECX=[+0x1C44], stack=[+0x1C48] (offsets shortened from 0x1AC1Cxx) |
| Conditional, many sites | 0x406EE0 / 0x406EE8 | Opaque; 3 pairs in the caller, 14 pairs in the callee |

**Exits**
- The body falls through to 0x5C4F05.
- From 0x5C4F05, a value other than 0xA8 goes to 0x5C4FA2 and 0xA8 goes to 0x5C4F12. Both are outside the extent.
- The callee ends with its `ret` at 0x5C459B.
- Other possible exits are the opaque error helpers (if they never return) and RecalculateUnits.

## Assumptions and open questions

1. **Is U unchanged after the first call?** The code does not assume so, and neither do I. The three argument reads each fetch U again after RemoveNormalUniteffects, which writes only into the records. Whether `[0x70802c]`, `[[0x70802c]]` or `G` can overlap those records is not shown.
2. **Do 0x406EE0 and 0x406EE8 return?** Unknown. If they do, the addresses used afterwards depend on the EAX they hand back.
3. **Stack cleanup and calling convention at 0x599920.** The argument placement (EAX, EDX, ECX, then one stack slot) fits Delphi's register convention, where the callee would `ret 4`. This extent does not verify that, and I do not claim an original ABI.
4. **`[ebp-4]` at 0x5C4F05.** Whether it still holds 229 after RecalculateUnits depends on that opaque body. So the path 0x5C4FA2 is expected but not verified.
5. **Field meanings.** I have not named any of the fields. `+0x1AC1C44`, `+0x1AC1C48` and `+0x1AC1C74` are passed as values; what they mean is unknown.
6. **Scripts.** CoM2 1.05.11 and Warlord 1.5.12.9 run this same code. Whether either version's scripts ever send slot 229 down this route is outside this evidence.
