// --- The DOS attack routines unit preparation runs, ported from `combat.c` ---
//
// Conventions are `dos_unitcalc.js`'s: one function per routine, the MoM 1.31 arm only, every
// record write through `put`. The click, its attack calls and their resolution are the native
// module's (native/click_admission.c, native/attack_calls.c, native/plan.c).
//
// `Combat_Effective_Resistance`, `Battle_Unit_Heal` and `BU_ApplyDamage` are routines
// preparation shares with the click, and execute in the native module
// (native/shared_routines.c). Their ports here call it (`dosRoutineCall`, `dos_native.js`) and
// replay its stores through `put` and its locals through `portValue`, at the sites the module's
// trace names (`DOS_NATIVE_TRACE_ROUTINES`, `dos_native.js`).

// The merged 32-bit enchantment set the attack routines test: the persistent unit record's,
// the battle unit's own and its item enchantments (`combat.c`, `BU_ProcessAttack`,
// its `enchantments` local).
function dosMergedEnchantments(g, bu) {
  return (g._UNITS[bu.unit_idx].enchantments | bu.enchantments | bu.item_enchantments) >>> 0;
}

// Whether the unit whose persistent record is `unit` is a hero whose owner's hero record has
// Charmed: Combat_Effective_Resistance's hero test (131:0x9905A..0x990A4).
function dosHeroCharmed(g, unit) {
  // ENGINE-CLAIM[heroCharmedResistance]
  // PROVENANCE[heroCharmedResistance]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:10:74ef0dc0feb25f1dee8657e4
  return unit.Hero_Slot > HERO_SLOT_NONE                           // 131:0x9905A
    && !!(dosHeroRecord(g, unit.owner_idx, unit.type).abilities & HA_CHARMED); // 131:0x9905C..0x990A4
}

// --- Combat_Effective_Resistance(target, magic_realm) -- combat.c:2585 [R6.2d] ---
// The engine passes the target by value; nothing here writes it. Each value its local takes is
// logged through `portValue`, so the chain of a returned resistance is read back from it.
const Combat_Effective_Resistance = portRoutine('Combat_Effective_Resistance',
  (g, target, magic_realm) => {
    dosAssertBuild(g, 'Combat_Effective_Resistance');
    const call = dosRoutineCall('native_combat_effective_resistance', [target.resist,
      target.Attribs_1, dosMergedEnchantments(g, target),             // 131:0x99015..0x99039
      dosHeroCharmed(g, g._UNITS[target.unit_idx]) ? 1 : 0, magic_realm]);
    return dosRoutineReplay(call, null);                               // 131:0x99146
  });

// --- Combat_Resistance_Check(target, resistance_modifier, magic_realm) -- combat.c:2576 ---
// The engine's d10 (`Random(D10_SIDES)`, 00B0:00D8 at 131:0x98FF1) is the caller's: `roll` is a
// function of the resistance the check reaches, returning the die the caller states. The
// attack's rolls are the native module's (native/attack_calls.c, native/plan.c). A cast's roll is
// the curse Ruling's (`dosCurseRoll`,
// `dos_combat.js`). Returns the roll's margin over the resistance, 0 when it does not exceed it.
const Combat_Resistance_Check = portRoutine('Combat_Resistance_Check',
  (g, target, resistance_modifier, magic_realm, roll) => {
    dosAssertBuild(g, 'Combat_Resistance_Check');
    let resistance = Combat_Effective_Resistance(g, target, magic_realm); // 131:0x98FDB, 0x98FE2
    resistance += resistance_modifier;                             // 131:0x98FE8
    const die = roll(resistance);                                  // 131:0x98FF1
    if (!Number.isInteger(die) || die < 1 || die > D10_SIDES) {
      throw new Error(`Combat_Resistance_Check: the stated die ${die} is not a d10 face.`);
    }
    if (die > resistance) return die - resistance;                 // 131:0x98FFB..0x99001
    return 0;                                                      // 131:0x99005
  });

// --- Battle_Unit_Heal(battle_unit_idx, healing, temp_hits) -- combat.c:3451 [R6.5b] ---
// Its stores, the rebuild's `hits` among them (`Battle_Unit_Heal`, native/shared_routines.c),
// replay through `put`.
const Battle_Unit_Heal = portRoutine('Battle_Unit_Heal', (g, idx, healing, temp_hits) => {
  dosAssertBuild(g, 'Battle_Unit_Heal');
  const bu = g.BATTLE_UNIT[idx];
  const call = dosRoutineCall('native_battle_unit_heal', [bu.Max_Figures, healing, temp_hits], bu);
  dosRoutineStatus(call.result, 'Battle_Unit_Heal (MoM 1.31 0x7FE11) restores a figure of no hits.');
  dosRoutineReplay(call, bu);
});

// --- BU_ApplyDamage(battle_unit_idx, damage_types) -- combat.c:3296 [R6.2f] ---
// Up to the return of a unit left with a figure standing (`BU_ApplyDamage`,
// native/shared_routines.c), whose stores replay through `put`. The tail that eliminates a unit
// (131:0x8751B..0x876B5: `Eliminated_Opponent`, the summon test and the status by damage kind)
// is not ported.
const BU_ApplyDamage = portRoutine('BU_ApplyDamage', (g, idx, damage_types) => {
  dosAssertBuild(g, 'BU_ApplyDamage');
  const bu = g.BATTLE_UNIT[idx];
  const call = dosRoutineCall('native_bu_apply_damage', [bu.status === bus_Active ? 1 : 0],
    bu, damage_types);
  dosRoutineStatus(call.result, 'BU_ApplyDamage (MoM 1.31 0x8747E) reaches a signed division by zero hits.');
  dosRoutineReplay(call, bu);
  // A call that returned before its stores (131:0x873B7, 0x873CE) makes no figure test.
  if (!call.entries.length || bu.Cur_Figures > 0) return;          // 131:0x87518
  portNotPorted("BU_ApplyDamage's elimination tail (131:0x8751B..0x876B5)");
});
