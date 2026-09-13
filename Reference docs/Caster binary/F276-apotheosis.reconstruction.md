# F276 Apotheosis RemoveNormalUniteffects reconstruction

This field-level projection maps the reviewed addresses in
[the source evidence](F276-source.evidence.md). `B` denotes `BaseUnits[source]`.
It applies on the established valid-source, nonaliasing, helper-free path and preserves
the fourteen native stores in order. The linked evidence retains the full guard and
error-helper behavior.

```pascal
if (source >= 1) and (source <= 40000) then
begin
  B.OverlandEnchantmentFlags[EncHeroism] := False;
  B.OverlandEnchantmentFlags[EncHolyWeapon] := False;
  B.OverlandEnchantmentFlags[EncHolyArmor] := False;
  B.OverlandEnchantmentFlags[EncFlameBlade] := False;
  B.OverlandEnchantmentFlags[EncCCBreath] := False;
  B.OverlandEnchantmentFlags[EncCCFlight] := False;
  B.OverlandEnchantmentFlags[EncCCArmor] := False;
  B.OverlandEnchantmentFlags[EncOrihalcon] := False;
  B.OverlandEnchantmentFlags[EncAnimated] := False;
  B.OverlandEnchantmentFlags[EncMithril] := False;
  B.OverlandEnchantmentFlags[EncAdamant] := False;
  B.OverlandEnchantmentFlags[EncMagic] := False;
  B.experience := 0;
  B.level := 1;
end;
```
