// --- The DOS combat routines, ported from `combat.c` ---
//
// `Calc_Battlefield_Bonuses` and the MoM 1.31 combat-start path: the combat routine's entry to
// its loop (F399), the unit loader, the all-unit preparation pass, the non-input side turn, and
// the combat-entry writers F424 reconstructed. Conventions are `dos_unitcalc.js`'s: `g` is the
// engine's global data, every record write goes through `put` with the reconstruction's
// address, and only the MoM 1.31 arm is ported.
//
// The path's opaque callees are named where they are called. Those that write nothing the stat
// and attack routines read (screen, sound, picture and graphics setup; F399 *Census of the
// path's callees*) are no-ops. Those whose effects the port does not execute are named with
// `portNotPorted` at a site the support table keeps unreachable, or, where they are the first
// actions of a turn (F399 open question 1), are not modelled: no action precedes the click.

// A callee F399's census shows writes nothing the stat and attack routines read.
function dosOpaqueCall() {}

// --- Calc_Battlefield_Bonuses(combat_structure) -- combat.c:3678 [R6.5d] ---
const Calc_Battlefield_Bonuses = portRoutine('Calc_Battlefield_Bonuses', (g, combat_structure) => {
  dosAssertBuild(g, 'Calc_Battlefield_Bonuses');
  const S = 'Calc_Battlefield_Bonuses@mom131:';
  const D = g.DGROUP;
  const ce = g.combat_enchantments;
  if (g.battlefield.city_enchantments[CITY_ENCHANT_CLOUD_OF_SHADOW] > 0) {   // 131:0x9A8B3
    put(ce, 'CE', COMBAT_ENCHANTMENT_FROM_CITY, S + '0x9A8BF', CE_DARKNESS_DEFENDER);
  }
  if (g.battlefield.city_enchantments[CITY_ENCHANT_HEAVENLY_LIGHT] > 0) {    // 131:0x9A8C8
    put(ce, 'CE', COMBAT_ENCHANTMENT_FROM_CITY, S + '0x9A8D4', CE_TRUE_LIGHT_DEFENDER);
  }
  for (let side = 0; side < D.num_players; ++side) {         // 131:0x9A8DD,0x9A930,0x9A931
    if (g.players[side].Globals[OE_ETERNAL_NIGHT] > 0          // 131:0x9A8E1
        && ce.CE[CE_TRUE_LIGHT_DEFENDER] !== COMBAT_ENCHANTMENT_FROM_CITY) { // 131:0x9A8F1
      if (side === D._combat_attacker_player) {                // 131:0x9A8FC
        put(ce, 'CE', COMBAT_ENCHANTMENT_FROM_GLOBAL, S + '0x9A902', CE_DARKNESS_ATTACKER);
      } else if (side === D._combat_defender_player) {         // 131:0x9A90D
        put(ce, 'CE', COMBAT_ENCHANTMENT_FROM_GLOBAL, S + '0x9A913', CE_DARKNESS_DEFENDER);
      } else {
        put(ce, 'CE', COMBAT_ENCHANTMENT_FROM_GLOBAL, S + '0x9A91E', CE_DARKNESS_DEFENDER);
        put(ce, 'CE', COMBAT_ENCHANTMENT_FROM_GLOBAL, S + '0x9A927', CE_DARKNESS_ATTACKER);
      }
    }
  }
  for (let side = 0; side < BATTLEFIELD_BONUS_SLOTS; ++side) { // 131:0x9A937,0x9A968,0x9A969
    put(g.holy_bonus, 'value', 0, S + '0x9A93B', side);
    put(g.resistance_to_all, 'value', 0, S + '0x9A94A', side);
    put(g.leadership_bonus, 'value', 0, S + '0x9A959', side);
  }
  for (let unit_i = 0; unit_i < D._combat_total_unit_count; ++unit_i) { // 131:0x9A96E,0x9ACCF
    const bu = g.BATTLE_UNIT[unit_i];
    if (bu.status !== bus_Active) continue;                    // 131:0x9A978..0x9A98C
    if (combat_structure === COMBAT_STRUCTURE_CITY             // 131:0x9A98F
        && bu.controller_idx === D._combat_defender_player) {  // 131:0x9A995
      put(bu, 'defense', bu.defense + 3, S + '0x9A9CF');
    }
    const controller = bu.controller_idx;                      // 131:0x9A9D3
    if ((bu.Attribs_2 & BU_ATTRIBS2_HOLY_BONUS) !== 0          // 131:0x9A9E7
        && bu.Spec_Att_Attrib > g.holy_bonus.value[controller]) {
      put(g.holy_bonus, 'value', bu.Spec_Att_Attrib, S + '0x9AA1C', controller);
    }
    if ((bu.Attribs_2 & BU_ATTRIBS2_RESIST_ALL) !== 0          // 131:0x9AA3B
        && bu.Spec_Att_Attrib > g.resistance_to_all.value[controller]) {
      put(g.resistance_to_all, 'value', bu.Spec_Att_Attrib, S + '0x9AA70', controller);
    }
    if (g._UNITS[bu.unit_idx].Hero_Slot < 0) continue;         // 131:0x9AA8F..0x9AAB1
    portNotPorted('Calc_Battlefield_Bonuses\'s hero Prayermaster and Leadership block '
      + '(131:0x9AAB4..0x9ACBF)');
  }
  for (let side = 0; side < D.num_players; ++side) {           // 131:0x9ACD9,0x9ACF7,0x9ACF8
    put(g.resistance_to_all, 'value',
      g.resistance_to_all.value[side] + g.holy_bonus.value[side], S + '0x9ACDD', side);
  }
});

// --- ovl161_0xED6A5(a, b, c) -- combat.c, section F424: classifies a square's grid word ---
// The grid word is the one the translation states for the combat square; the routine is only
// ever asked about that square on the ported path.
const ovl161_0xED6A5 = portRoutine('ovl161_0xED6A5', (g, a, b, c) => {
  const t = dosCombatSquareWord(g, a, b, c) % 0x2FA;           // 131:0xED6A8..0xED6D1
  if (t >= 0x25A) return 0;                                    // 131:0xED6D3..0xED6DB
  if (t > 0x1D8) return 1;                                     // 131:0xED6DD..0xED6E3
  if (t > 0x1D3) return 0;                                     // 131:0xED6E5..0xED6EB
  if (t > 0x1C3) return 1;                                     // 131:0xED6ED..0xED6F3
  if (t > 0xE8) return 0;                                      // 131:0xED6F5..0xED6FB
  if (t > 0xC4) return 1;                                      // 131:0xED6FD..0xED703
  if (t > 0xA1) return 0;                                      // 131:0xED705..0xED70B
  if (t === 1) return 0;                                       // 131:0xED70D..0xED712
  return 1;                                                    // 131:0xED714
});

function dosCombatSquareWord(g, a, b, c) {
  const square = g.combat_square;
  if (!square || square.wx !== a || square.wy !== b || square.wp !== c) {
    throw new Error(`The grid word of square (${a}, ${b}, ${c}) is read, and the translation `
      + 'states only the combat square\'s.');
  }
  return g.grid.square;
}

// --- ovl124_0x9E8C0(a, b, c, d) -- combat.c, section F424: the combat-start classifier ---
const ovl124_0x9E8C0 = portRoutine('ovl124_0x9E8C0', (g, a, b, c, d) => {
  const D = g.DGROUP;
  let r = 0;                                                   // 131:0x9E8C5
  if (ovl161_0xED6A5(g, a, b, c) !== 0) r = 6;                 // 131:0x9E8C7..0x9E8DC
  if (D.g_9284 === 1) {                                        // 131:0x9E8DF..0x9E8E4
    portNotPorted('ovl124_0x9E8C0\'s city arm (131:0x9E8E6..0x9E928)');
  }
  const t = dosCombatSquareWord(g, a, b, c) % 0x2FA;           // 131:0x9E92B..0x9E954
  if (t === 0xA8) r = 2;                                       // 131:0x9E956..0x9E95C
  if (t === 0xA9) r = 3;                                       // 131:0x9E95F..0x9E965
  if (t === 0xAA) r = 4;                                       // 131:0x9E968..0x9E96E
  return r;                                                    // 131:0x9E971
});

// --- ovl124_0x9E979(p) -- combat.c, section F424: the per-side status pass ---
const ovl124_0x9E979 = portRoutine('ovl124_0x9E979', (g, p) => {
  const D = g.DGROUP;
  let n = 0;                                                   // 131:0x9E97E
  if (ovl161_0xED6A5(g, D.g_C480, D.g_C47E, D.g_C47C) === 1) { // 131:0x9E980..0x9E999
    for (let si = 0; si < D._combat_total_unit_count; si++) {  // 131:0x9E99C..0x9EA32
      const bu = g.BATTLE_UNIT[si];
      if (bu.controller_idx !== p) continue;                   // 131:0x9E9A1..0x9E9B6
      const unit = g._UNITS[bu.unit_idx];
      if ((bu.Abilities & 0x1000)                              // 131:0x9E9B8..0x9E9CB
          || (unit.enchantments & 0x00010000)                  // 131:0x9E9CD..0x9E9F8
          || unit.type === g.special_type_word) {              // 131:0x9E9FA..0x9EA24
        return 0;                                              // 131:0x9EA26
      }
    }
    for (let si = 0; si < D._combat_total_unit_count; si++) {  // 131:0x9EA35..0x9EAA4
      const bu = g.BATTLE_UNIT[si];
      if (bu.controller_idx === p && bu.UNKNOWN_12 === 0       // 131:0x9EA39..0x9EA62
          && !(bu.Move_Flags & 0x08) && !(bu.Move_Flags & 0x04)) { // 131:0x9EA64..0x9EA8A
        put(bu, 'status', 3, 'ovl124_0x9E979@mom131:0x9EA99');
        n++;                                                   // 131:0x9EA9E
      }
    }
  }
  return n;                                                    // 131:0x9EAA6
});

// --- ovl113_0x87823(side): read only in F399; its one call on the ported path is 0x9E979 ---
// Its direct writes are the positions +0x44..+0x4A (F399, schedule row 2). Positions are not
// modelled on the combat-start path: the click's distance is the one position fact the port
// reads, and the click states it (`dos_run.js`).
const ovl113_0x87823 = portRoutine('ovl113_0x87823', (g, side) => {
  ovl124_0x9E979(g, side);                                     // 131:0x8782E
});

// --- ovl103_0x7A46B() -- combat.c, section F424: the node lookup that sets g_C7C2 ---
const ovl103_0x7A46B = portRoutine('ovl103_0x7A46B', (g) => {
  const D = g.DGROUP;
  let found = -1;                                              // 131:0x7A470
  for (let cx = 0; cx < 0x1E && found === -1; cx++) {         // 131:0x7A473..0x7A503
    const row = g.nodes[cx];
    if (!row) break;
    if (row.wp !== D.g_C47C) continue;                         // 131:0x7A485..0x7A48E
    for (let si = 0; si < row.count && found === -1; si++) {  // 131:0x7A490..0x7A4F6
      if (row.wx[si] === D.g_C480 && row.wy[si] === D.g_C47E) { // 131:0x7A494..0x7A4C6
        found = row.node_type;                                 // 131:0x7A4C8..0x7A4DA
      }
    }
  }
  put(D, '_combat_node_type', found, 'ovl103_0x7A46B@mom131:0x7A506');
});

// --- ovl103_0x7AB77() -- combat.c, section F424: battle memory setup ---
// The allocations are the records the translation already built; the graphics loads
// (f_0x08283, 131:0x7ABEF..0x7AF30) and 0x7AF70 write picture handles and nothing modelled.
const ovl103_0x7AB77 = portRoutine('ovl103_0x7AB77', (g) => {
  for (let si = 0; si < CE_CLEARED_BYTES; si++) {              // 131:0x7AC96..0x7ACA8
    put(g.combat_enchantments, 'CE', 0, 'ovl103_0x7AB77@mom131:0x7ACA0', si);
  }
});

// --- ovl98_0x75D93(count, list) -- combat.c, section F399: the combat unit loader ---
const ovl98_0x75D93 = portRoutine('ovl98_0x75D93', (g, count, list) => {
  const D = g.DGROUP;
  const S = 'ovl98_0x75D93@mom131:';
  for (let si = 0; si < DOS_BATTLE_UNIT_SLOTS; si++) {         // 131:0x75D98..0x75DC5
    put(g.BATTLE_UNIT[si], 'status', 6, S + '0x75DA9');
    put(g.BATTLE_UNIT[si], 'bufpi', -1, S + '0x75DBB');
  }
  put(D, '_combat_total_unit_count', 0, S + '0x75DC7');
  for (let si = 0; si < count; si++) {                         // 131:0x75DCD..0x75EF0
    const bu = g.BATTLE_UNIT[D._combat_total_unit_count];
    Load_Battle_Unit(g, list[si], bu);                         // 131:0x75DD2..0x75DF0
    if (g._UNITS[bu.unit_idx].type === g.special_type_word) {  // 131:0x75DF8..0x75E23
      put(bu, 'status', 3, S + '0x75E39');
    }
    // 131:0x75E3E..0x75E72: `bufpi = f_0xF2D72(type, si)`, the figure picture; not modelled.
    put(bu, 'controller_idx', D._combat_attacker_player, S + '0x75E87');
    if (bu.controller_idx !== D.g_BD8C) {                      // 131:0x75E8B..0x75EA2
      put(g._UNITS[bu.unit_idx], 'Status', 0, S + '0x75EC0');
      put(g._UNITS[bu.unit_idx], 'Rd_Constr_Left', -1, S + '0x75EE1');
    }
    put(D, '_combat_total_unit_count', D._combat_total_unit_count + 1, S + '0x75EE6');
  }
  if (D._combat_attacker_player !== D.g_BD8C) {                // 131:0x75EF3..0x75EFA
    put(D, 'g_C43E', D._combat_attacker_player, S + '0x75EFF');
  }
  let di = 0;                                                  // 131:0x75F02
  for (let si = 0; si < D.g_BD92; si++) {                      // 131:0x75F04..0x7604D
    const unit = g._UNITS[si];
    if (unit.wx !== D.g_C480) continue;                        // 131:0x75F09..0x75F1F
    if (unit.wy !== D.g_C47E) continue;                        // 131:0x75F22..0x75F39
    if (unit.wp !== D.g_C47C) continue;                        // 131:0x75F3C..0x75F53
    if (unit.owner_idx !== D._combat_defender_player) continue; // 131:0x75F56..0x75F6D
    if (unit.owner_idx !== D.g_BD8C) put(unit, 'Status', 0, S + '0x75F93');
    const bu = g.BATTLE_UNIT[D._combat_total_unit_count];
    Load_Battle_Unit(g, si, bu);                               // 131:0x75F98..0x75FAC
    if (g._UNITS[bu.unit_idx].type === g.special_type_word) {  // 131:0x75FB4..0x75FDF
      put(bu, 'status', 3, S + '0x75FF5');
    }
    put(bu, 'controller_idx', D._combat_defender_player, S + '0x7603D');
    di++;                                                      // 131:0x76041
    put(D, '_combat_total_unit_count', D._combat_total_unit_count + 1, S + '0x76042');
  }
  if (D._combat_defender_player === -1) put(D, '_combat_defender_player', 6, S + '0x76057');
  if (D._combat_attacker_player === -1) put(D, '_combat_attacker_player', 6, S + '0x76064');
  if (D._combat_defender_player !== D.g_BD8C) {                // 131:0x7606A..0x76071
    put(D, 'g_C43E', D._combat_defender_player, S + '0x76076');
  }
  if (D.g_C43E === -1) put(D, 'g_C43E', 6, S + '0x76080');
  if (D._combat_attacker_player === D.g_BD8C) {                // 131:0x76086..0x7608D
    put(D, 'g_C436', D._combat_attacker_player, S + '0x76092');
    put(D, 'g_C434', D._combat_defender_player, S + '0x760A3');
  } else {
    put(D, 'g_C436', D._combat_defender_player, S + '0x7609D');
    put(D, 'g_C434', D._combat_attacker_player, S + '0x760A3');
  }
  for (let si = 0; si < D._combat_total_unit_count; si++) {    // 131:0x760A6..0x7623F
    const bu = g.BATTLE_UNIT[si];
    put(bu, 'cgx', 0, S + '0x760B8');
    put(bu, 'cgy', 0, S + '0x760CB');
    put(bu, 'target_cgx', 0, S + '0x760DE');
    put(bu, 'target_cgy', 0, S + '0x760F1');
    put(bu, 'move_anim_ctr', 0, S + '0x76104');
    put(bu, 'outline_magic_realm', 0, S + '0x76117');
    put(bu, 'Atk_FigLoss', 0, S + '0x7612A');
    put(bu, 'Moving', 0, S + '0x7613D');
    put(bu, 'action', 0, S + '0x76150');
    put(bu, 'gibs', 0, S + '0x76163');
    put(bu, 'Unknown_5A', 0, S + '0x76176');
    put(bu, 'Always_Animate', 0, S + '0x76189');
    put(bu, 'Melee_Anim', 0, S + '0x7619C');
    put(bu, 'Image_Effect', 0, S + '0x761AF');
    put(bu, 'Move_Bob', 0, S + '0x761C2');
    if (D.g_9284 === 1) {                                      // 131:0x761C8..0x761CD
      portNotPorted('ovl98_0x75D93\'s city boat rule (131:0x761CF..0x76233)');
    }
  }
  ovl113_0x87823(g, D._combat_attacker_player);                // 131:0x76242..0x76246
  ovl113_0x87823(g, D._combat_defender_player);                // 131:0x7624B..0x76250
  // 131:0x76256..0x762ED: player words +0x4C / +0x52 / +0x56 copied or cleared; nothing
  // modelled reads them.
  return di;                                                   // 131:0x762F3
});

// --- ovl91_0x6D18C(idx) -- combat.c, section F399: active-unit select ---
const ovl91_0x6D18C = portRoutine('ovl91_0x6D18C', (g, idx) => {
  const D = g.DGROUP;
  put(g.BATTLE_UNIT[D.g_C582], 'Moving', 0, 'ovl91_0x6D18C@mom131:0x6D19D');
  put(D, 'g_C582', idx, 'ovl91_0x6D18C@mom131:0x6D1A6');
});

// --- ovl91_0x6C5C7() -- combat.c, section F399: the all-unit preparation pass ---
const ovl91_0x6C5C7 = portRoutine('ovl91_0x6C5C7', (g) => {
  const D = g.DGROUP;
  const CE = g.combat_enchantments.CE;
  const S = 'ovl91_0x6C5C7@mom131:';
  put(D, 'g_C8B0', D.g_C8B0 + 1, S + '0x6C5D4');
  put(D, 'g_C51C', D.g_C51C + 1, S + '0x6C5D8');
  put(D, 'g_C430', 0, S + '0x6C5E8');
  // 131:0x6C5EE: 0x87E1D acts only when CE[0x1A] or CE[0x1B] is positive (F399, *One pass*).
  if (CE[0x1A] > 0 || CE[0x1B] > 0) portNotPorted('ovl113_0x87E1D (131:0x6C5EE)');
  if (CE[0x12] !== 0) portNotPorted('ovl133_0xAE3E9 (131:0x6C602)');
  if (CE[0x13] !== 0) portNotPorted('ovl133_0xAE3E9 (131:0x6C617)');
  if (CE[0x08] !== 0) portNotPorted('ovl133_0xAE126 (131:0x6C62C)');
  if (CE[0x09] !== 0) portNotPorted('ovl133_0xAE126 (131:0x6C641)');
  // 131:0x6C647..0x6C655: 0xAFA31 with g_C582 saved and restored; no direct battle-unit write.
  dosOpaqueCall('ovl133_0xAFA31');
  Calc_Battlefield_Bonuses(g, D.g_C520);                       // 131:0x6C658..0x6C65C
  // 131:0x6C664: 0x6D85B counts into g_C418 only.
  for (let si = 0; si < D._combat_total_unit_count; si++) {    // 131:0x6C667..0x6CB5C
    const bu = g.BATTLE_UNIT[si];
    put(bu, 'Suppression', 0, S + '0x6C679');
    if (bu.status !== 0) continue;                             // 131:0x6C67E..0x6C692
    BU_Construct(g, bu);                                       // 131:0x6C695..0x6C6A7
    BU_Apply_Battlefield_Effects(g, bu);                       // 131:0x6C6AE..0x6C6C0
    // 131:0x6C6C7..0x6C6DD: `movement_points = Battle_Unit_Moves2(si)`. Movement is out of
    // scope; the store is not made.
    put(bu, 'action', 0, S + '0x6C6EE');
    if ((CE[0x10] !== 0 && bu.controller_idx === D._combat_defender_player)
        || (CE[0x11] !== 0 && bu.controller_idx === D._combat_attacker_player)) { // 131:0x6C6F4..0x6C73B
      portNotPorted('the pass\'s Combat_Resistance_Check block (131:0x6C73D..0x6C7B2)');
    }
    if ((CE[0x18] !== 0 && bu.controller_idx === D._combat_defender_player)
        || (CE[0x19] !== 0 && bu.controller_idx === D._combat_attacker_player)) { // 131:0x6C7B7..0x6C7FB
      portNotPorted('the pass\'s movement reduction (131:0x6C7FD..0x6C858)');
    }
    if (bu.Web_HP > 0) portNotPorted('the pass\'s web reduction (131:0x6C874..0x6C9A2)');
    if (bu.Combat_Effects & BUE_BLACK_SLEEP) {                 // 131:0x6C9A7..0x6C9BA
      put(bu, 'action', 4, S + '0x6C9C9');
      // 131:0x6C9CF..0x6C9DC: `movement_points = 0`; movement is out of scope.
    }
    put(bu, 'Confusion_State', 0, S + '0x6C9EE');
    if (bu.Combat_Effects & 0x02) portNotPorted('the pass\'s Confusion roll (131:0x6CA0B..0x6CAAD)');
    if ((bu.enchantments & UE_REGENERATION) || (bu.item_enchantments & UE_REGENERATION)
        || (g._UNITS[bu.unit_idx].enchantments & UE_REGENERATION)
        || (bu.Abilities & UA_REGENERATION)) {                          // 131:0x6CAB1..0x6CB2F
      if (bu.status === 0) Battle_Unit_Heal(g, si, 1, TEMP_HITS_DISABLED); // 131:0x6CB31..0x6CB4D
    }
  }
});

// --- ovl105_0x7B750() -- combat.c, section F399: the end-of-combat test ---
const ovl105_0x7B750 = portRoutine('ovl105_0x7B750', (g) => {
  const D = g.DGROUP;
  let di = 0;                                                  // 131:0x7B758
  let l_2 = 0;                                                 // 131:0x7B75A
  for (let si = 0; si < D._combat_total_unit_count; si++) {    // 131:0x7B75F..0x7B7E4
    const bu = g.BATTLE_UNIT[si];
    if (bu.status !== 0) continue;                             // 131:0x7B763..0x7B775
    if (bu.controller_idx === D._combat_attacker_player) {     // 131:0x7B777..0x7B78D
      if (bu.Confusion_State === 2) l_2++; else di++;          // 131:0x7B78F..0x7B7A8
    } else if (bu.controller_idx === D._combat_defender_player) { // 131:0x7B7AB..0x7B7C1
      if (bu.Confusion_State === 2) di++; else l_2++;          // 131:0x7B7C3..0x7B7DA
    }
  }
  if (di === 0) return D._combat_defender_player;              // 131:0x7B7E7..0x7B7EE
  if (l_2 === 0) return D._combat_attacker_player;             // 131:0x7B7F1..0x7B7FA
  if (D.g_C51C > 50) return D._combat_defender_player;         // 131:0x7B7FC..0x7B803
  if (D.g_C434 === 5) return -1;                               // 131:0x7B805..0x7B80C
  if (D.g_C408 !== 0) return -1;                               // 131:0x7B80F..0x7B814
  if (D.g_C51C <= 1) return -1;                                // 131:0x7B816..0x7B81B
  // 131:0x7B81D..0x7B82A: `0x9F7B8(g_C434)` decides whether that side retreats before the click.
  // It is not reconstructed. The click is stated, so the combat reached it: the side did not
  // retreat here, which is the answer that returns -1.
  return -1;                                                   // 131:0x7B894
});

// --- ovl98_0x7464F(side) -- combat.c, section F399: one side's non-input turn ---
// The turn's actions are the first actions F399 leaves open (open question 1). None is modelled:
// the click is the first action of the combat (CLAUDE.md, *Purpose and scope*).
const ovl98_0x7464F = portRoutine('ovl98_0x7464F', (g, side) => {
  const D = g.DGROUP;
  if (side !== D.g_C436) dosOpaqueCall('ovl112_0x831CB');      // 131:0x74656..0x74673
  const r = ovl105_0x7B750(g);                                 // 131:0x7467B
  if (r === -1) {                                              // 131:0x74683..0x74687
    dosOpaqueCall('ovl98_0x744A0');                            // 131:0x7468A; DGROUP lists only
    dosOpaqueCall('ovl114_0x8972C');                           // 131:0x7468E; the side's turn
  }
});

// --- ovl103_0x7A80A(side) -- combat.c, section F399 ---
// Its loop calls 0x7A8C7, which writes `action` only where it is 5 (F399 census); the path's
// earlier stores are 0, 4 and 0x96, so the call is a no-op here.
const ovl103_0x7A80A = portRoutine('ovl103_0x7A80A', (g, side) => {
  const D = g.DGROUP;
  if (g.BATTLE_UNIT[D.g_C582].controller_idx !== D.g_C436) {  // 131:0x7A87F..0x7A896
    for (let si = 0; si < D._combat_total_unit_count; si++) {  // 131:0x7A898..0x7A8BF
      if (g.BATTLE_UNIT[si].controller_idx === D._combat_attacker_player) { // 131:0x7A89C..0x7A8B2
        put(D, 'g_C582', si, 'ovl103_0x7A80A@mom131:0x7A8B4');
        break;
      }
    }
  }
});

// --- ovl90_0x6B110(p6, p8, pA, pC, pE, p10, p12) -- combat.c, section F399 ---
// The combat routine from its entry to the first iteration of its loop. The loop body is read
// only in F399 and is not ported: the click happens in its first iteration, after this returns.
const ovl90_0x6B110 = portRoutine('ovl90_0x6B110', (g, p6, p8, pA, pC, pE, p10, p12) => {
  const D = g.DGROUP;
  const S = 'ovl90_0x6B110@mom131:';
  put(D, 'g_C8B0', 0, S + '0x6B118');
  put(D, 'g_C408', 0, S + '0x6B11E');
  if (D.g_9284 === 1 && p8 !== 5) put(D, 'g_C408', 1, S + '0x6B131');
  // 131:0x6B142..0x6B19B: screen, palette and sound setup (0x22515, 0x1E9D3, 0x6E38, 0x1278A,
  // 0xB9E0, 0x225C1; 0x8211 when g_9284 == 1).
  dosOpaqueCall('screen setup');
  dosOpaqueCall('f_0xF2B08');                                  // 131:0x6B1A3, battlefield alloc
  ovl103_0x7AB77(g);                                           // 131:0x6B1A8
  put(D, 'g_C480', pE, S + '0x6B1B0');
  put(D, 'g_C47E', p10, S + '0x6B1B6');
  put(D, 'g_C47C', p12, S + '0x6B1BC');
  put(D, '_combat_attacker_player', p6, S + '0x6B1C2');
  put(D, '_combat_defender_player', p8, S + '0x6B1C8');
  dosOpaqueCall('f_0x3A681');                                  // 131:0x6B1CB
  // 131:0x6B1D0..0x6B1D9: the battlefield builder 0xD89F0 (F425, F426). It writes
  // city_enchantments, walled, walls[] and wall_of_fire, which the translation states.
  dosOpaqueCall('ovl154_0xD89F0');
  const l_32 = ovl98_0x75D93(g, pC, pA);                       // 131:0x6B1E1..0x6B1EE
  put(D, 'g_C520', ovl124_0x9E8C0(g, pE, p10, p12, 0), S + '0x6B22F');
  dosOpaqueCall('ovl98_0x744A0');                              // 131:0x6B232
  ovl103_0x7A46B(g);                                           // 131:0x6B237
  put(D, 'g_C51C', 0, S + '0x6B242');
  Calc_Battlefield_Bonuses(g, D.g_C520);                       // 131:0x6B256..0x6B25A
  // 131:0x6B260..0x6B337: music, screen and figure setup.
  dosOpaqueCall('screen setup');
  ovl91_0x6D18C(g, D._combat_attacker_player === D.g_BD8C
    ? 0 : D._combat_total_unit_count - l_32);                  // 131:0x6B33C..0x6B350
  put(D, 'g_C432', 0, S + '0x6B383');
  ovl91_0x6C5C7(g);                                            // 131:0x6B389
  ovl91_0x6D18C(g, D._combat_attacker_player === D.g_BD8C
    ? 0 : D._combat_total_unit_count - l_32);                  // 131:0x6B394..0x6B3A8
  put(D, 'g_C430', 0, S + '0x6B3CA');
  if (D._combat_defender_player === D.g_C434) {                // 131:0x6B3D0..0x6B3D7
    ovl98_0x7464F(g, D._combat_defender_player);               // 131:0x6B3D9..0x6B3DD
    ovl91_0x6C5C7(g);                                          // 131:0x6B3E3
    put(D, 'g_C430', 1, S + '0x6B3E8');
  }
  const l_2E = ovl105_0x7B750(g);                              // 131:0x6B3EE
  if (l_2E !== -1) {
    throw new Error('ovl90_0x6B110: the end-of-combat test ends the combat before the first '
      + `action (it returns side ${l_2E}), so there is no click to resolve.`);
  }
  if (D._combat_attacker_player === D.g_BD8C) {                // 131:0x6B407..0x6B40E
    ovl103_0x7A80A(g, D.g_BD8C);                               // 131:0x6B410..0x6B419
  } else {
    ovl91_0x6D18C(g, D._combat_total_unit_count - l_32);       // 131:0x6B41B..0x6B422
  }
  // 131:0x6B428..0x6B44B: redraw, 0x6D3EE, 0x1FC82, 0x744A0, 0x1A147, 0x7B617.
  dosOpaqueCall('screen setup');
});
