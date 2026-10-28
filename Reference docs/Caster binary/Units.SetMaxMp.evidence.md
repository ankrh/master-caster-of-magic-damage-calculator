# `@Units@SetMaxMp` reconstruction evidence

## Scope

CoM2 1.05.11 `Caster.exe` (md5 `540c22dbd701fb2caa95bd3ecccd9447`; identity owned by
[`README.md`](./README.md)).
TD32 routine `@Units@SetMaxMp`, half-open extent `$00597F50..$005981F6` (174 instructions). Method B: two independent derivations from one
evidence packet, cross-reviewed and revised; they agree on every branch, call, write, check and
order below, and no disagreement is left open. Its callers include `@Units@ApplyLevelBonus`'s tail
(`$00598D7E`, [D21](./D21.evidence.md)).

Extraction, in the repository root with `<exe>` the README path:

```
python tools/scan_caster_binary.py dis <exe> 0x597F50 0x2A6 SetMaxMp
python tools/annotate_caster_disasm.py <exe> 0x597F50 0x2A6
python tools/annotate_caster_disasm.py <exe> 0x597F50 0x2A6 --inbound
```

No branch from outside the routine lands inside it. TD32 locals: `[ebp-$04] i` (EAX, homed at
`$00597F56`), `[ebp-$08] baseowner`. Array addressing: `BaseUnits[i]` at `GD + $1AC1798 + i*$784`,
`Units[i]` at `GD + $6426898 + i*$784`, `GD` the pointer at `[$00709188]` (`@Vars@GD`); field
offsets `ishero +$0E2`, `level +$4FD`, `owner +$699`, `maxmp +$6A8`, `herotype +$6B0`.

Pointer slots, read from the post-startup machine (`tools/caster_machine.py`): `[$00708C80]` →
`@Vars@LevelBonusNormalMP` (`array[1..20] of Integer`, CoM2 `0, 0, 2, 5, 5, 5`, then 0);
`[$00709028]` → `@Vars@HeroMPPerLevel`. `$00593144` is `@Heroes@HeroMP`, whose body is not
reconstructed here.

## Source

Names: `SetMaxMp`, `i`, `baseowner`, `HeroMP`, `LevelBonusNormalMP`, `HeroMPPerLevel` are TD32;
the field names are `Typedec.pas`'s. The parameter and local types, and the qualification of the
two arrays behind `GD`, are inferred.

```pascal
procedure SetMaxMp(i: Integer);
var
  baseowner: Integer;
begin                                                   { $00597F50..$00597F59 }
  baseowner := BaseUnits[i].owner;                      { $00597F59..$00597F88, movsx }
  if not BaseUnits[i].ishero then                       { $00597F88..$00597FBA, jne $005980AD }
  begin
    if Units[i].maxmp > 0 then                          { $00597FBA..$00597FED, signed word, jle }
      Units[i].maxmp :=                                 { $00597FED..$005980A8, store $005980A0 }
        LevelBonusNormalMP[Units[i].level] + Units[i].maxmp;
  end                                                   { $005980A8 jmp $005981F2 }
  else
  begin
    if HeroMPPerLevel[BaseUnits[i].herotype] > 0 then   { $005980AD..$005980F6, signed dword, jle }
    begin
      BaseUnits[i].maxmp :=                             { $005980F6..$00598199, store $00598191 }
        HeroMP(baseowner, BaseUnits[i].herotype, Units[i].level);
      Units[i].maxmp := BaseUnits[i].maxmp;             { $00598199..$005981F2, store $005981EA }
    end;
  end;
end;                                                    { $005981F2..$005981F6 }
```

Evaluation order: the non-hero sum reads `Units[i].level`, checks it and loads the table entry
(`$00598011..$0059802B`) before it rereads `Units[i].maxmp` (`$00598054`), then adds
(`$0059805C`). `HeroMP`'s arguments load `level` into ECX, `herotype` into EDX, then `baseowner`
into EAX, and the call is at `$00598151`.

Checks a port halts at:

| Check | Site | Range |
|---|---|---|
| `i`, twelve times | `dec; cmp $9C3F; jbe` before each record access | 1..40000 |
| `LevelBonusNormalMP` index | `$00598019..$0059801F` | `Units[i].level` (signed byte) 1..20 |
| `HeroMPPerLevel` index | `$005980D9..$005980DF` | `BaseUnits[i].herotype` (signed word) 1..85 |
| non-hero sum | `$0059805C`, `jno` | signed 32-bit |
| non-hero store | `$00598065..$00598076` | implicit Integer to SmallInt, -32768..32767 |
| `HeroMP` result store | `$00598156..$00598167` | implicit Integer to SmallInt, -32768..32767 |

The hero arm's copy `BaseUnits.maxmp` → `Units.maxmp` is SmallInt to SmallInt, unchecked.

## Inventories

| Semantic branch | Bytes | Meaning | Target |
|---|---|---|---|
| `$00597FB4` | `0F85F3000000` | base unit is a hero | `$005980AD` |
| `$00597FE7` | `0F8E05020000` | calculated `maxmp` not positive | `$005981F2` |
| `$005980A8` | `E945010000` | end of the non-hero arm | `$005981F2` |
| `$005980F0` | `0F8EFC000000` | `HeroMPPerLevel[herotype]` not positive | `$005981F2` |

The other 29 conditional jumps guard 16 `@System@@BoundErr` (`$00406EE0`) and 13
`@System@@IntOver` (`$00406EE8`) calls. The one semantic call is `$00598151` →
`@Heroes@HeroMP`.

| Write | Destination | Value | Gate |
|---|---|---|---|
| `$005980A0` | `Units[i].maxmp` | `LevelBonusNormalMP[level] + maxmp`, checked | not hero, `maxmp > 0` |
| `$00598191` | `BaseUnits[i].maxmp` | `HeroMP(baseowner, herotype, level)`, checked | hero, `HeroMPPerLevel[herotype] > 0` |
| `$005981EA` | `Units[i].maxmp` | `BaseUnits[i].maxmp` | the same, after it |

## Coverage ledger

| Row | Start | End | Disposition | Body |
|---:|---|---|---|---|
| 0 | `$00597F50` | `$00597F59` | reconstructed | prologue, `i` homed |
| 1 | `$00597F59` | `$00597F88` | reconstructed | `baseowner := BaseUnits[i].owner` |
| 2 | `$00597F88` | `$00597FBA` | reconstructed | `ishero` split |
| 3 | `$00597FBA` | `$00597FED` | reconstructed | non-hero `maxmp > 0` gate |
| 4 | `$00597FED` | `$005980A8` | reconstructed | non-hero sum, checks and store |
| 5 | `$005980A8` | `$005980AD` | reconstructed | jump to the common exit |
| 6 | `$005980AD` | `$005980F6` | reconstructed | hero `HeroMPPerLevel` gate |
| 7 | `$005980F6` | `$00598199` | reconstructed | `HeroMP` call, check and base store |
| 8 | `$00598199` | `$005981F2` | reconstructed | base-to-calculated copy |
| 9 | `$005981F2` | `$005981F6` | reconstructed | epilogue and return |

```text
unresolved ranges: 0
semantic conditional jumps omitted: 0
semantic calls omitted: 0
state writes omitted: 0
```

Open: the declared types of `i` and `baseowner`, `HeroMPPerLevel`'s declaration, and `HeroMP`'s
signature and body; none leaves a branch, call, write or check above unresolved.
