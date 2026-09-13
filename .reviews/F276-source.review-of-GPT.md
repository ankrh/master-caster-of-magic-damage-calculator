# Review of other.md: slot 229 route and RemoveNormalUniteffects, checked against packet.md

I checked the other derivation line by line against the raw disassembly in `packet.md`. I found no errors that change behaviour. It gets the order of operations, the memory widths, the displacements, the guards, the call targets and the exits right.

One finding matters beyond this review. The other derivation correctly handles the ECX value at the callee's return, and my own derivation got it wrong. As instructed, I have not revised mine.

## 1. Checks that pass

**Dispatch and exits**
- **Dispatch test at 0x5C4E57/0x5C4E5E:** a 32-bit compare of `[EBP-4]` with 229; any other value jumps to 0x5C4F05. Correct.
- **Rejoin point:** the body has no jump of its own and falls through into 0x5C4F05, the same target as the non-229 jump. The next test compares `[EBP-4]` with 168: not equal goes to 0x5C4FA2, equal falls through to 0x5C4F12. Both exits are correct and both are outside the extent.

**Caller body, 0x5C4E64 to 0x5C4F00**
- **Reading the index:** it reads `[0x70802C]` and then the value it points to, four times: once before 0x5C4E6B and once before each of the three argument reads. Correct.
- **Guard pattern:** decrement, unsigned compare with 0x9C3F, call 0x406EE0 if above, increment, 32-bit signed `imul` by 0x1E1, call 0x406EE8 on overflow. The address after each call, and both conditions, match the listing.
- **Argument reads, in order:**
  - the push at 0x5C4E9F of the 32-bit value at displacement 0x01AC1C48;
  - ECX loaded at 0x5C4EC8 from 0x01AC1C44;
  - EDX loaded at 0x5C4EF7 from 0x01AC1C74.

  All are 32-bit reads, and all are correct.
- **Setup for 0x599920:** EAX is zeroed at 0x5C4EFE, then the call is made at 0x5C4F00. The other derivation says no stack cleanup appears before 0x5C4F05 and does not assume who pops the pushed value. That is correct and suitably careful.

**Callee 0x5C4328**
- **Prologue:** `push ebp`, `mov ebp,esp`, `push ecx`, then the 32-bit write `[EBP-4] = EAX` at 0x5C432C. Correct.
- **The 14 blocks:** every block start, bounds-call site, overflow-call site and write address matches the listing. I checked all 14 rows.
- **Write widths and values:** twelve 8-bit writes of 0, at D2C, D2B, D2A, D23, D25, D26, D27, D08, D3C, D06, D07 and D05 (all 0x01AC1Dxx); one 16-bit write of 0 at 0x01AC1C96; and one 8-bit write of 1 at 0x01AC1C95, in that order. All correct.
- **Return:** a plain `ret` with no stack adjustment. Correct.
- **ECX on return:** `push ecx` reserves the stack slot, 0x5C432C overwrites it with the incoming EAX, and 0x5C4599 pops it back. So a normal return leaves **ECX = the EAX value on entry**, not the caller's original ECX. The other derivation says exactly this, and it is right. (My derivation wrongly said "ECX = incoming ECX".)

**Uncertainty handling**
- It treats the error helpers and RecalculateUnits as opaque and allows that any of them may not return.
- If a helper does return, it does not assume EAX survives. It also notes that EDX is loaded again afterwards but EAX is not, which is correct.
- It assigns no field names and claims no source-language calling convention.

## 2. Concrete problems

None of these change the recorded behaviour. They are overstatements, unclear wording or small omissions.

1. **Semantic label at line 221.** "requested unit-like index value in `EAX`" names a meaning that the packet does not show. The packet shows only a 32-bit value read through `[0x70802C]`. The label should be removed, or the text should say it is not verified.
2. **Unclear sentence at line 135.** "false unless some called code changes `[EBP-4]`; no such preservation can be inferred" runs two separate points together. What the binary supports:
   - If the 32-bit value at `[EBP-4]` is still 229 after 0x599920 returns, execution goes to 0x5C4FA2.
   - Whether it is still 229 is unknown, because RecalculateUnits is opaque.
   - Nothing in the supplied code (either body or RemoveNormalUniteffects) writes to the caller's `[EBP-4]`. The callee writes to its own frame.

   Only RecalculateUnits, the helpers, or writes that happen to land on that stack slot could change it.
3. **ECX caveat at lines 111–112 applies only on abnormal paths.** "subject to the unshown preservation behavior of later opaque calls" is true only where a check helper actually gets called, at 0x5C4EDE or 0x5C4EEC. When the index at 0x5C4ED6 is in range, neither call runs. ECX is then exactly the value loaded at 0x5C4EC8. The text should separate the in-range path from the abnormal path.
4. **Missing note that overflow cannot happen on the in-range path.** After the bounds check passes, the index is in [1, 40000], and 40000 × 0x1E1 = 19,240,000 cannot overflow. So 0x406EE8 is reachable only if 0x406EE0 returns with a changed EAX. Adding this is optional but useful. "up to fourteen calls to `0x406EE8`" is true but vague.
5. **Missing registers at the caller's return point.** It does not record that on a normal return from 0x5C4328, EAX = X·0x1E1 and EDX = the last value read from `[0x709188]`. The caller loads both again, so nothing breaks. The omission matters only if the callee's return register values are meant to be complete.
6. **No 0x784 record-size link.** It keeps addresses as `EDX + EAX*4 + disp` after the multiply and never states the equivalent form `G + X*0x784 + disp` for valid X. That is not an error, and leaving it out is defensible, but it makes cross-checking harder.

## 3. Optional wording only

- "allocates/reuses four stack bytes" (line 151): "reserves a 4-byte slot, which is then overwritten at 0x5C432C" is more precise.
- Line 217 says every PUSH and CALL writes to the stack. That is correct, but it would help to list them alongside the explicit writes: the push at 0x5C4E9F plus return addresses from the calls at 0x5C4E6B and 0x5C4F00, and conditionally from the helper calls.
- The summary lists the 0x5C4E9F push after the callee writes, but it happens after the callee returns. Showing the full timeline (callee writes, push, ECX, EDX, EAX=0, call) would make that clear.
- "Addresses are treated literally as 32-bit x86 effective addresses" is fine. It could also say that the scaled index uses the product left in EAX, which may not be the true product if a helper returned.

## 4. Verdict

The other derivation is accurate at the instruction level and meets the evidence rules. Its ECX-on-return statement is correct, and it should be preferred over my derivation on that point. Fixes needed: remove the "unit-like" label and rewrite the line 135 sentence. Optional additions: items 3–6 in section 2.
