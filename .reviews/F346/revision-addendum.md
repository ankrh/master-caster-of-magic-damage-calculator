# F346 revision evidence addendum (coordinator-extracted; supplied identically to both revision sessions)

## spells.ini section ends

```text
CoM2 1.05.11 base spells.ini 1818: CustomPriority=15
CoM2 1.05.11 base spells.ini 1819: [94]
Warlord 1.5.12.9 spells.ini 2133: CustomPriority=15
Warlord 1.5.12.9 spells.ini 2134: [94]
```

So the [93] lines already supplied in packet.md are the complete sections; neither contains a NonHero key.

## Aggregate-loop bound in @Units@RecalculateUnits (raw, same frozen Caster.exe)

```text
599B5C  c745ec01000000   mov      dword ptr [ebp - 0x14], 1
599C20  ff45ec           inc      dword ptr [ebp - 0x14]
599C23  837dec65         cmp      dword ptr [ebp - 0x14], 0x65
599C27  0f8536ffffff     jne      0x599b63
```

The loop counter `[ebp-$14]` starts at 1 and the loop repeats while it is not `$65`, i.e. j = 1..100, so indices 33..35 are covered. `SharedConstants.pas:29` reads `Const MaxMaxEnchantmentFlag = 100;`.
