// --- The deterministic parts of the DOS attack routines, ported from `combat.c` ---
//
// Conventions are `dos_unitcalc.js`'s. Only the helpers the click's published view reads are
// ported so far; the attack routines themselves (`BU_ProcessAttack` and its callees) come with
// the readers that read them (TASKS F408).

// --- Range_To_Battle_Unit(first_idx, second_idx) -- combat.c:2776 [R6.2] ---
const Range_To_Battle_Unit = portRoutine('Range_To_Battle_Unit', (g, first_idx, second_idx) => {
  const first = g.BATTLE_UNIT[first_idx];
  const second = g.BATTLE_UNIT[second_idx];
  const dx = Math.abs(first.cgx - second.cgx);                 // call at 131:0x9B53F
  const dy = Math.abs(first.cgy - second.cgy);                 // call at 131:0x9B56D
  if (dx > dy) return dx;                                      // 131:0x9B57C, 0x9B57E
  return dy;                                                   // 131:0x9B585
});

// --- Battle_Unit_Has_Ranged_Attack(battle_unit_idx) -- combat.c:2788 [R6.2] ---
const Battle_Unit_Has_Ranged_Attack = portRoutine('Battle_Unit_Has_Ranged_Attack', (g, idx) => {
  const type = g.BATTLE_UNIT[idx].ranged_type;
  if (type > RAT_RANGED_FLOOR && type < RAT_THROWN) return 1;  // 131:0x9BB1E, 0x9BB32, 0x9BB34
  return 0;                                                    // 131:0x9BB0A, 0x9BB37
});
