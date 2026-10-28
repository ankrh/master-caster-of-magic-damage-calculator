# `@Units@ApplyHeroBonus` reconstruction evidence: the entry and the non-hero exit

## Scope

CoM2 1.05.11 `Caster.exe` (md5 `540c22dbd701fb2caa95bd3ecccd9447`; identity owned by
[`README.md`](./README.md)). TD32 routine `@Units@ApplyHeroBonus`, extent `$005992CC..$0059991F`,
called by `@Units@RecalculateUnits` at `$0059ACBA` with the unit index in EAX. Reconstructed here:
the first subunit, the entry `$005992CC..$00599336` (28 instructions) and the common exit
`$0059991B..$0059991F` (3 instructions). The body `$00599336..$0059991B`, which runs for a hero, is
not reconstructed. Method B: two independent derivations from one evidence packet, cross-reviewed
and revised; they agree on every read, write, branch and order below, and no disagreement is left
open.

Extraction, in the repository root with `<exe>` the README path:

- `python tools/annotate_caster_disasm.py <exe> 0x5992CC 0x70 --raw` (the entry)
- `python tools/annotate_caster_disasm.py <exe> 0x599909 0x16 --raw` (the exit and the body's last
  instructions before it)
- `python tools/annotate_caster_disasm.py <exe> 0x5992CC 0x70 --inbound`
- `python tools/scan_caster_binary.py locals <exe> ApplyHeroBonus` (`[EBP-$04]` `i`, `[EBP-$08]`
  `baseowner`, `[EBP-$0C]` `$161466684`)

## Reconstruction

```pascal
procedure ApplyHeroBonus(i: Integer);
begin
  { $005992D2: i spilled to [EBP-$04].
    $005992D5..$005992F9: i - 1 <= $9C3F (BoundErr $005992E0), i * $1E1 (IntOver $005992EE),
    then movsx byte BaseUnits[i].owner (+$699); $00599301: stored to [EBP-$08]. }
  baseowner := BaseUnits[i].owner;
  { $00599304..$00599328: the same two guards (BoundErr $0059930F, IntOver $0059931D), then
    cmp byte BaseUnits[i].ishero (+$E2), 0. }
  if BaseUnits[i].ishero = 0 then
    Exit;                                     { $00599330 je $0059991B }
  { $00599336..$0059991B: the hero body, not reconstructed. }
end;                                          { $0059991B..$0059991E: mov esp,ebp; pop ebp; ret }
```

- For `1 <= i <= 40000` neither guard can fire: `i - 1` is in `0..$9C3F`, and `i * $1E1` is at
  most 19,240,000. The index is `i`, not `i - 1`: `inc eax` at `$005992E5`/`$00599314` undoes the
  `dec`.
- The exit is taken when the `ishero` byte is 0; any nonzero byte enters the body.
- On that path the routine writes only its frame (`i`, `baseowner`) and the saved EBP, calls
  nothing, and writes no record or global. `baseowner` is not read on it.
- No branch from outside the entry lands inside it (`--inbound`). The exit is also reached from
  the body (`jle` at `$00599911`, fall-through from `$00599918`); further branches into it are not
  scanned and do not affect the non-hero path.

## Open

The hero body `$00599336..$0059991B`, the type of `[EBP-$0C]`, and whether the routine returns a
value (EAX holds `i * $1E1` on the non-hero return).
