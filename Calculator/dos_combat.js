// --- The DOS combat routines, ported from `combat.c` ---
//
// `Calc_Battlefield_Bonuses` and the MoM 1.31 combat-start path: the combat routine's entry to
// its loop (F399), the unit loader, the all-unit preparation pass, the non-input side turn, the
// combat-entry writers F424 reconstructed, the battlefield builder (F425, F426), and the redraw's
// `Image_Effect` pass (F509). Conventions
// are `dos_unitcalc.js`'s: `g` is the engine's global data, every record write goes through `put`
// with the reconstruction's address, and only the MoM 1.31 arm is ported.
//
// The path's opaque callees are named where they are called. Those that write nothing the stat
// and attack routines read (screen, sound, picture and graphics setup; F399 *Census of the
// path's callees*) are no-ops. Those whose effects the port does not execute are named with
// `portNotPorted` at a site the support table keeps unreachable, or, where they are the first
// actions of a turn (F399 open question 1), are not modelled: no action precedes the click.

// Opaque callees on the combat-start path. Their write census is in
// `Reference docs/DOS reconstructed/F399.combat-start.evidence.md`; the builder's
// callees are covered by its F425/F426 evidence below.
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
  dosApplyReceivedBattlefieldBonuses(g);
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
    const unit = g._UNITS[bu.unit_idx];
    // This build indexes the hero table by battle controller; the constructor uses owner.
    // ENGINE-CLAIM[heroBattlefieldTemplateAbilities]
    // PROVENANCE[heroBattlefieldTemplateAbilities]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:36:f894a96e350dcc2a23cba5e3 | Reference docs/DOS reconstructed/combat.c@span:10:02d283b80305b6ea93d014a3 | Reference docs/DOS reconstructed/combat.c@span:12:301fb2a357f43bdd14a845ea
    const hero = dosHeroRecord(g, controller, unit.type);      // 131:0x9AAB4..0x9AAF6
    const levelPlusOne = unit.Level + 1;
    if ((hero.abilities & HA_PRAYERMASTER)                    // 131:0x9AAF6
        && levelPlusOne > g.resistance_to_all.value[controller]) { // 131:0x9AB1C
      put(g.resistance_to_all, 'value', levelPlusOne, S + '0x9AB2E', controller);
    }
    if (hero.abilities & HA_SUPER_PRAYERMASTER) {             // 131:0x9AB70..0x9AB80
      const v = Math.trunc((levelPlusOne * 3) / 2);           // 131:0x9AB82..0x9ABAD
      if (v > g.resistance_to_all.value[controller]) {        // 131:0x9ABB0
        put(g.resistance_to_all, 'value', v, S + '0x9ABC2', controller);
      }
    }
    let leadershipCandidate = 0;                            // 131:0x9A973
    if (hero.abilities & HA_LEADERSHIP) {                    // 131:0x9AC04..0x9AC14
      leadershipCandidate = Math.trunc(levelPlusOne / 3);   // 131:0x9AC16..0x9AC3D
    }
    if (hero.abilities & HA_SUPER_LEADERSHIP) {              // 131:0x9AC72..0x9AC82
      leadershipCandidate = Math.trunc(levelPlusOne / 2);   // 131:0x9AC84..0x9ACAA
    }
    if (leadershipCandidate > g.leadership_bonus.value[controller]) { // 131:0x9ACAD
      put(g.leadership_bonus, 'value', leadershipCandidate, S + '0x9ACBF', controller);
    }
  }
  for (let side = 0; side < D.num_players; ++side) {           // 131:0x9ACD9,0x9ACF7,0x9ACF8
    put(g.resistance_to_all, 'value',
      g.resistance_to_all.value[side] + g.holy_bonus.value[side], S + '0x9ACDD', side);
  }
});

// --- FUN_ED6A5(a, b, c) -- combat.c, section F424: classifies a square's grid word ---
// The grid word is the one the translation states for the combat square; the routine is only
// ever asked about that square on the ported path.
const FUN_ED6A5 = portRoutine('FUN_ED6A5', (g, a, b, c) => {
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

// --- FUN_9E8C0(a, b, c, d) -- combat.c, section F424: the combat-start classifier ---
const FUN_9E8C0 = portRoutine('FUN_9E8C0', (g, a, b, c, d) => {
  const D = g.DGROUP;
  let r = 0;                                                   // 131:0x9E8C5
  if (FUN_ED6A5(g, a, b, c) !== 0) r = 6;                      // 131:0x9E8C7..0x9E8DC
  if (D.g_9284 === 1) {                                        // 131:0x9E8DF..0x9E8E4
    const city = dosCity(g, D.g_9286);
    if (city.city_enchantments[CITY_ENCHANT_HEAVENLY_LIGHT] > 0) { // 131:0x9E8E6..0x9E8F9
      put(g.combat_enchantments, 'CE', COMBAT_ENCHANTMENT_FROM_CITY,
        'FUN_9E8C0@mom131:0x9E8FF', CE_TRUE_LIGHT_DEFENDER);
    }
    if (city.city_enchantments[CITY_ENCHANT_CLOUD_OF_SHADOW] > 0) { // 131:0x9E904..0x9E917
      put(g.combat_enchantments, 'CE', COMBAT_ENCHANTMENT_FROM_CITY,
        'FUN_9E8C0@mom131:0x9E91D', CE_DARKNESS_DEFENDER);
    }
    if (d === 1) r = 1;                                        // 131:0x9E922..0x9E928
  }
  const t = dosCombatSquareWord(g, a, b, c) % 0x2FA;           // 131:0x9E92B..0x9E954
  if (t === 0xA8) r = 2;                                       // 131:0x9E956..0x9E95C
  if (t === 0xA9) r = 3;                                       // 131:0x9E95F..0x9E965
  if (t === 0xAA) r = 4;                                       // 131:0x9E968..0x9E96E
  return r;                                                    // 131:0x9E971
});

// --- FUN_9E979(p) -- combat.c, section F424: the per-side status pass ---
const FUN_9E979 = portRoutine('FUN_9E979', (g, p) => {
  const D = g.DGROUP;
  let n = 0;                                                   // 131:0x9E97E
  if (FUN_ED6A5(g, D.g_C480, D.g_C47E, D.g_C47C) === 1) { // 131:0x9E980..0x9E999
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
        put(bu, 'status', 3, 'FUN_9E979@mom131:0x9EA99');
        n++;                                                   // 131:0x9EA9E
      }
    }
  }
  return n;                                                    // 131:0x9EAA6
});

// --- FUN_87823(side): read only in F399; its one call on the ported path is 0x9E979 ---
// Its direct writes are the positions +0x44..+0x4A (F399, schedule row 2). Positions are not
// modelled on the combat-start path: the click states them (`dos_run.js`) from the cards' City
// walls, Wall of Fire and the click's distance (`dos_translate.js`, conventions).
const FUN_87823 = portRoutine('FUN_87823', (g, side) => {
  FUN_9E979(g, side);                                          // 131:0x8782E
});

// --- FUN_7A46B() -- combat.c, section F424: the node lookup that sets _combat_node_type ---
const FUN_7A46B = portRoutine('FUN_7A46B', (g) => {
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
  put(D, '_combat_node_type', found, 'FUN_7A46B@mom131:0x7A506');
});

// --- FUN_7AB77() -- combat.c, section F424: battle memory setup ---
// The allocations are the records the translation already built; the graphics loads
// (FUN_08283, 131:0x7ABEF..0x7AF30) and 0x7AF70 write picture handles and nothing modelled.
const FUN_7AB77 = portRoutine('FUN_7AB77', (g) => {
  for (let si = 0; si < CE_CLEARED_BYTES; si++) {              // 131:0x7AC96..0x7ACA8
    put(g.combat_enchantments, 'CE', 0, 'FUN_7AB77@mom131:0x7ACA0', si);
  }
});

// The loader excludes this SPELL_DATA-selected type on both sides before placement
// (combat.c, F399, 131:0x75DF8..0x75E39 and 0x75FB4..0x75FF5).
function dosLoaderSpecialUnit(g, bu) {
  return g._UNITS[bu.unit_idx].type === g.special_type_word;
}

// --- FUN_75D93(count, list) -- combat.c, section F399: the combat unit loader ---
const FUN_75D93 = portRoutine('FUN_75D93', (g, count, list) => {
  const D = g.DGROUP;
  const S = 'FUN_75D93@mom131:';
  for (let si = 0; si < DOS_BATTLE_UNIT_SLOTS; si++) {         // 131:0x75D98..0x75DC5
    put(g.BATTLE_UNIT[si], 'status', 6, S + '0x75DA9');
    put(g.BATTLE_UNIT[si], 'bufpi', -1, S + '0x75DBB');
  }
  put(D, '_combat_total_unit_count', 0, S + '0x75DC7');
  for (let si = 0; si < count; si++) {                         // 131:0x75DCD..0x75EF0
    const bu = g.BATTLE_UNIT[D._combat_total_unit_count];
    Load_Battle_Unit(g, list[si], bu);                         // 131:0x75DD2..0x75DF0
    if (!g.unitPreparation && dosLoaderSpecialUnit(g, bu)) {  // 131:0x75DF8..0x75E23
      put(D, 'g_D382', 1, S + '0x75E25');
      put(bu, 'status', 3, S + '0x75E39');
    }
    // 131:0x75E3E..0x75E72: `bufpi = Combat_Figure_Load(type, si)`, the figure picture; not modelled.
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
    if (!g.unitPreparation && dosLoaderSpecialUnit(g, bu)) {  // 131:0x75FB4..0x75FDF
      put(D, 'g_D380', 1, S + '0x75FE1');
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
    // Participation reads the loaded records here, before the combat-start passes and
    // combat requests. Preserve that boundary for the standalone matchup query.
    if (g.unitPreparation) {
      g.preparationEntry = { battle: dosCopyPreparedValue(bu),
        unit: dosCopyPreparedValue(g._UNITS[bu.unit_idx]) };
    }
    if (!g.unitPreparation && D.g_9284 === 1                  // 131:0x761C8..0x761CD
        && dosUnitTypeFor(g, bu.unit_idx).Transport > 0 // 131:0x761CF..0x761FC
        && (bu.Move_Flags & MV_SAILING)                        // 131:0x761FE..0x76210
        && !(bu.Move_Flags & MV_FLYING)) {                     // 131:0x76212..0x76224
      put(bu, 'status', 3, S + '0x76233');
    }
  }
  if (!g.unitPreparation) FUN_87823(g, D._combat_attacker_player);                     // 131:0x76242..0x76246
  if (!g.unitPreparation) FUN_87823(g, D._combat_defender_player);                     // 131:0x7624B..0x76250
  // 131:0x76256..0x762ED: player words +0x4C / +0x52 / +0x56 copied or cleared; nothing
  // modelled reads them.
  return di;                                                   // 131:0x762F3
});

// --- FUN_6D18C(idx) -- combat.c, section F399: active-unit select ---
const FUN_6D18C = portRoutine('FUN_6D18C', (g, idx) => {
  const D = g.DGROUP;
  put(g.BATTLE_UNIT[D.g_C582], 'Moving', 0, 'FUN_6D18C@mom131:0x6D19D');
  put(D, 'g_C582', idx, 'FUN_6D18C@mom131:0x6D1A6');
});

// The movement points `Battle_Unit_Moves2`'s movement computation is taken to return, and a custom
// card's row states as its Move_Halves (`dosTranslateCard`): a positive half-point count
// satisfying the click handler's movement test (`combat.c`, section F442, 131:0x6D299).
const DOS_MOVEMENT_LEFT = 1;

// --- FUN_6C5C7() -- combat.c, section F399: the all-unit preparation pass ---
const FUN_6C5C7 = portRoutine('FUN_6C5C7', (g) => {
  const D = g.DGROUP;
  const CE = g.combat_enchantments.CE;
  const S = 'FUN_6C5C7@mom131:';
  put(D, 'g_C8B0', D.g_C8B0 + 1, S + '0x6C5D4');
  put(D, 'g_C51C', D.g_C51C + 1, S + '0x6C5D8');
  put(D, 'g_C430', 0, S + '0x6C5E8');
  // 131:0x6C5EE: 0x87E1D acts only when CE[0x1A] or CE[0x1B] is positive (F399, *One pass*).
  if (CE[0x1A] > 0 || CE[0x1B] > 0) portNotPorted('FUN_87E1D (131:0x6C5EE)');
  if (CE[0x12] !== 0) portNotPorted('FUN_AE3E9 (131:0x6C602)');
  if (CE[0x13] !== 0) portNotPorted('FUN_AE3E9 (131:0x6C617)');
  if (CE[0x08] !== 0) portNotPorted('FUN_AE126 (131:0x6C62C)');
  if (CE[0x09] !== 0) portNotPorted('FUN_AE126 (131:0x6C641)');
  // 131:0x6C647..0x6C655: 0xAFA31 with g_C582 saved and restored; no direct battle-unit write.
  dosOpaqueCall('FUN_AFA31');
  Calc_Battlefield_Bonuses(g, D.g_C520);                       // 131:0x6C658..0x6C65C
  // 131:0x6C664: 0x6D85B counts into g_C418 only.
  for (let si = 0; si < D._combat_total_unit_count; si++) {    // 131:0x6C667..0x6CB5C
    const bu = g.BATTLE_UNIT[si];
    put(bu, 'Suppression', 0, S + '0x6C679');
    if (bu.status !== 0) continue;                             // 131:0x6C67E..0x6C692
    BU_Construct(g, bu);                                       // 131:0x6C695..0x6C6A7
    BU_Apply_Battlefield_Effects(g, bu);                       // 131:0x6C6AE..0x6C6C0
    put(bu, 'movement_points', Battle_Unit_Moves2(g, si), S + '0x6C6DD'); // 131:0x6C6C7..0x6C6DD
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
      put(bu, 'movement_points', 0, S + '0x6C9CF');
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

// --- FUN_7B750() -- combat.c, section F399: the end-of-combat test ---
const FUN_7B750 = portRoutine('FUN_7B750', (g) => {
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

// --- FUN_7464F(side) -- combat.c, section F399: one side's non-input turn ---
// The turn's actions are the first actions F399 leaves open (open question 1). None is modelled:
// the click is the first action of the combat (CLAUDE.md, *Purpose and scope*).
const FUN_7464F = portRoutine('FUN_7464F', (g, side) => {
  const D = g.DGROUP;
  if (side !== D.g_C436) dosOpaqueCall('FUN_831CB');           // 131:0x74656..0x74673
  const r = FUN_7B750(g);                                      // 131:0x7467B
  if (r === -1) {                                              // 131:0x74683..0x74687
    dosOpaqueCall('FUN_744A0');                                // 131:0x7468A; DGROUP lists only
    dosOpaqueCall('FUN_8972C');                                // 131:0x7468E; the side's turn
  }
});

// --- FUN_7A80A(side) -- combat.c, section F399 ---
// Its loop calls 0x7A8C7, which writes `action` only where it is 5 (F399 census); the path's
// earlier stores are 0, 4 and 0x96, so the call is a no-op here.
const FUN_7A80A = portRoutine('FUN_7A80A', (g, side) => {
  const D = g.DGROUP;
  if (g.BATTLE_UNIT[D.g_C582].controller_idx !== D.g_C436) {  // 131:0x7A87F..0x7A896
    for (let si = 0; si < D._combat_total_unit_count; si++) {  // 131:0x7A898..0x7A8BF
      if (g.BATTLE_UNIT[si].controller_idx === D._combat_attacker_player) { // 131:0x7A89C..0x7A8B2
        put(D, 'g_C582', si, 'FUN_7A80A@mom131:0x7A8B4');
        break;
      }
    }
  }
});

// --- Movement-grid selectors -- combat.c, section F544 ---
const FUN_75B58 = portRoutine('FUN_75B58', (g, battle_unit_idx) => {
  const flags = g.BATTLE_UNIT[battle_unit_idx].Move_Flags;
  if (flags & 0x08) return 2;                                  // 131:0x75B72
  if (flags & 0x04) return 5;                                  // 131:0x75B8D
  if (flags & 0x20) { /* 131:0x75BA1: empty arm */ }
  else if (flags & 0x40) { /* 131:0x75BB9: empty arm */ }
  else if (flags & 0x02) return 4;                             // 131:0x75BD8
  return 1;                                                   // 131:0x75BDD
});

const FUN_6D8B4 = portRoutine('FUN_6D8B4', (g, battle_unit_idx) => {
  const flags = g.BATTLE_UNIT[battle_unit_idx].Move_Flags;
  if (flags & 0x10) return 6;                                  // 131:0x6D8CE
  if (flags & 0x80) return 7;                                  // 131:0x6D8E7
  return 0;                                                   // 131:0x6D8EC
});

const Set_Movement_Cost_Map = portRoutine('Set_Movement_Cost_Map', (g, battle_unit_idx) => {
  const bf = g.battlefield;
  let move_kind = FUN_75B58(g, battle_unit_idx);                // 131:0x6CB75
  let row = FUN_6D8B4(g, battle_unit_idx);                     // 131:0x6CB81
  if (row > 0) move_kind = row;                               // 131:0x6CB85
  let source;
  switch (move_kind) {
    case 0: case 1: source = bf.grid_0738; break;               // 131:0x6CBB0
    case 2: case 6: case 7: source = bf.grid_0906; break;       // 131:0x6CC5F
    case 3: source = bf.grid_0AD4; break;                      // 131:0x6CBC8
    case 4: source = bf.grid_0CA2; break;                      // 131:0x6CBD4
    case 5:
      for (row = 0; row < COMBAT_GRID_ROWS; row++) {
        for (let col = 0; col < COMBAT_GRID_WIDTH; col++) {
          const k = row * COMBAT_GRID_WIDTH + col;
          put(g.move_cost_map, 'value', bf.grid_0CA2[k] > bf.grid_0738[k]
            ? bf.grid_0738[k] : bf.grid_0CA2[k], 'Set_Movement_Cost_Map@mom131:0x6CC45', k);
        }
      }
      return;
    default: return;                                          // 131:0x6CC62
  }
  for (let k = 0; k < COMBAT_GRID_ROWS * COMBAT_GRID_WIDTH; k++) {
    put(g.move_cost_map, 'value', source[k], 'Set_Movement_Cost_Map@mom131:0x6CBB0', k);
  }
});

const Update_Move_Map_City_Area_Restrictions = portRoutine('Update_Move_Map_City_Area_Restrictions',
  (g, battle_unit_idx) => {
    const bf = g.battlefield;
    const bu = g.BATTLE_UNIT[battle_unit_idx];
    const S = 'Update_Move_Map_City_Area_Restrictions@mom131:';
    if (bf.walled === 1) {
      if (bf.walls[0] === 1) put(g.move_cost_map, 'value', 255, S + '0x9E565', 215);
      if (bf.walls[3] === 1) put(g.move_cost_map, 'value', 255, S + '0x9E57A', 218);
      if (bf.walls[12] === 1) put(g.move_cost_map, 'value', 255, S + '0x9E58F', 278);
      if (bf.walls[15] === 1) put(g.move_cost_map, 'value', 255, S + '0x9E5A4', 281);
    }
    if (bf.unknown_14F2 !== 2) put(g.move_cost_map, 'value', 255, S + '0x9E5B9', 237);
    if ((bu.Move_Flags & 0x08) || (bu.Move_Flags & 0x10) || (bu.Move_Flags & 0x80)
        || (bu.Abilities & 0x0800) || (bf.walled !== 1 && bf.city_enchantments[8] === 0)) {
      // 131:0x9E5CC..0x9E637: jump to the tail.
    } else if (Battle_Unit_In_City_Wall_Box(g, battle_unit_idx)) { // 131:0x9E63F
      for (let x = 0; x < 4; x++) {
        for (let y = 0; y < 4; y++) {
          if (x === 3 && y === 2 && bf.city_enchantments[8] === 0) continue; // 131:0x9E66A
          if (bf.walls[y * 4 + x] !== 1 && bf.city_enchantments[8] <= 0) continue; // 131:0x9E693
          if (x === 0) {
            put(g.move_cost_map, 'value', 255, S + '0x9E6AA', (10 + y) * 21 + 4);
            if (y === 0) put(g.move_cost_map, 'value', 255, S + '0x9E6B6', 193);
            if (y === 3) put(g.move_cost_map, 'value', 255, S + '0x9E6C4', 298);
          }
          if (y === 0) put(g.move_cost_map, 'value', 255, S + '0x9E6D1', 194 + x);
          if (x === 3) {
            put(g.move_cost_map, 'value', 255, S + '0x9E6EB', (10 + y) * 21 + 9);
            if (y === 0) put(g.move_cost_map, 'value', 255, S + '0x9E6F7', 198);
            if (y === 3) put(g.move_cost_map, 'value', 255, S + '0x9E705', 303);
          }
          if (y === 3) put(g.move_cost_map, 'value', 255, S + '0x9E713', 299 + x);
        }
      }
    } else {
      for (let x = 0; x < 4; x++) {
        for (let y = 0; y < 4; y++) {
          if (x === 3 && y === 2 && bf.city_enchantments[8] === 0) continue; // 131:0x9E74A
          if (bf.walls[y * 4 + x] === 1 || bf.city_enchantments[8] > 0) {
            put(g.move_cost_map, 'value', 255, S + '0x9E784', (10 + y) * 21 + 5 + x);
          }
        }
      }
    }
    // 131:0x9E7A2 tests Abilities with immediate0: the tail's body is unreachable.
  });

// --- Path grid -- combat.c, section F544 ---
// DGROUP's three signed-word neighbour tables at0x70C8,0x70D8,0x70E8.
const DOS_PATH_NEIGHBOURS = Object.freeze({
  inner: Object.freeze([-20, 20, 22, -22, -21, 21, -1, 1]),
  left: Object.freeze([-20, -1000, 22, -1000, -21, 21, -1000, 1]),
  right: Object.freeze([-1000, 20, -1000, -22, -21, 21, -1, -1000]),
});

const FUN_DC12F = portRoutine('FUN_DC12F', (g, start_cgx, start_cgy, budget) => {
  const S = 'FUN_DC12F@mom131:';
  const costs = g.path_cost.value;
  const parents = g.g_D144.value;
  const move = g.move_cost_map.value;
  put(g.DGROUP, 'path_length', 0, S + '0xDC137');
  for (let k = 0; k < 462; k++) put(g.g_D144, 'value', k, S + '0xDC152', k);
  for (let k = 0; k < 462; k++) put(g.path_cost, 'value', 255, S + '0xDC16C', k);
  put(g.path_cost, 'value', 0, S + '0xDC18A', start_cgy * 21 + start_cgx);
  let changed = 1;
  while (changed === 1) {                                     // 131:0xDC3A3
    changed = 0;                                              // 131:0xDC195
    for (let cell = 0, row = 0; row < 20; cell++, row++) {
      let cell_cost = move[cell];
      if (cell_cost !== 255) {
        const prev_parent = parents[cell];
        for (let d = 0; d < 8; d++) {
          const n = cell + DOS_PATH_NEIGHBOURS.left[d];        // 131:0xDC1D5
          if (n >= 0 && n < 462) {
            const nbr_cost = costs[n];
            if (nbr_cost !== 255) {
              const new_cost = (nbr_cost + cell_cost) & 255;   // 131:0xDC202
              if (costs[cell] > new_cost) {
                put(g.g_D144, 'value', n, S + '0xDC21F', cell);
                put(g.path_cost, 'value', new_cost, S + '0xDC22A', cell);
                if (parents[cell] !== prev_parent) changed = 1; // 131:0xDC23D
              }
            }
          }
        }
      }
      cell++;                                                 // 131:0xDC248
      for (let col = 0; col < 19; cell++, col++) {
        cell_cost = move[cell];
        if (cell_cost !== 255) {
          const prev_parent = parents[cell];
          for (let d = 0; d < 8; d++) {
            const n = cell + DOS_PATH_NEIGHBOURS.inner[d];     // 131:0xDC278
            if (n >= 0 && n < 462) {
              const nbr_cost = costs[n];
              if (nbr_cost !== 255) {
                const new_cost = (nbr_cost + cell_cost) & 255; // 131:0xDC2A5
                if (costs[cell] > new_cost) {
                  put(g.g_D144, 'value', n, S + '0xDC2C2', cell);
                  put(g.path_cost, 'value', new_cost, S + '0xDC2CD', cell);
                  if (parents[cell] !== prev_parent) changed = 1; // 131:0xDC2E0
                }
              }
            }
          }
        }
      }
      cell_cost = move[cell];
      if (cell_cost !== 255) {
        const prev_parent = parents[cell];
        for (let d = 0; d < 8; d++) {
          const n = cell + DOS_PATH_NEIGHBOURS.right[d];       // 131:0xDC321
          if (n >= 0 && n < 462) {
            const nbr_cost = costs[n];
            if (nbr_cost !== 255) {
              const new_cost = (nbr_cost + cell_cost) & 255;   // 131:0xDC34E
              if (costs[cell] > new_cost) {
                put(g.g_D144, 'value', n, S + '0xDC36B', cell);
                put(g.path_cost, 'value', new_cost, S + '0xDC376', cell);
                if (parents[cell] !== prev_parent) changed = 1; // 131:0xDC389
              }
            }
          }
        }
      }
    }
  }
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 21; x++) {
      const cell = y * 21 + x;
      put(g.g_D144, 'value', 0, S + '0xDC3D1', cell);
      if (costs[cell] !== 255) {
        const cost_before = costs[cell] - move[cell];          // 131:0xDC3FC
        if (budget > cost_before) put(g.g_D144, 'value', 1, S + '0xDC411', cell);
      }
    }
  }
});

// --- Battlefield cost grids -- combat.c, section F571 ---
const FUN_DB3C8 = portRoutine('FUN_DB3C8', (g) => {
  const bf = g.battlefield;
  const S = 'FUN_DB3C8@mom131:';
  for (let r = 0; r < 22; r++) {
    for (let c = 0; c < 21; c++) {
      const k = r * 21 + c;
      const v = bf.unknown_039C[k];
      if (v > 4) continue;                                    // 131:0xDB3F4
      switch (v) {
        case 0: case 2:
          put(bf, 'grid_0738', 2, S + '0xDB40F', k);
          put(bf, 'grid_0906', 2, S + '0xDB424', k);
          put(bf, 'grid_0AD4', 2, S + '0xDB439', k);
          put(bf, 'grid_0CA2', 255, S + '0xDB44E', k);
          break;
        case 1:
          put(bf, 'grid_0738', 4, S + '0xDB466', k);
          put(bf, 'grid_0906', 2, S + '0xDB47B', k);
          put(bf, 'grid_0AD4', 4, S + '0xDB490', k);
          put(bf, 'grid_0CA2', 255, S + '0xDB44E', k);
          break;
        case 3:
          put(bf, 'grid_0738', 4, S + '0xDB4AA', k);
          put(bf, 'grid_0906', 2, S + '0xDB4BF', k);
          put(bf, 'grid_0AD4', 4, S + '0xDB4D4', k);
          put(bf, 'grid_0CA2', 2, S + '0xDB52A', k);
          break;
        case 4:
          put(bf, 'grid_0738', 255, S + '0xDB4EB', k);
          put(bf, 'grid_0906', 2, S + '0xDB500', k);
          put(bf, 'grid_0AD4', 255, S + '0xDB515', k);
          put(bf, 'grid_0CA2', 2, S + '0xDB52A', k);
          break;
      }
    }
  }
  for (let r = 0; r < 22; r++) {
    for (let c = 0; c < 21; c++) {
      const k = r * 21 + c;
      const v = bf.unknown_056A[k];
      if (v !== 0 && v !== 129) {
        put(bf, 'grid_0738', 1, S + '0xDB57E', k);
        put(bf, 'grid_0906', 2, S + '0xDB593', k);
        put(bf, 'grid_0AD4', 1, S + '0xDB5A8', k);
        put(bf, 'grid_0CA2', 255, S + '0xDB5BD', k);
      }
    }
  }
  for (let r = 0; r < 11; r++) {
    for (let c = 0; 11 - r > c; c++) {
      const k = r * 21 + c;
      put(bf, 'grid_0738', 255, S + '0xDB5E9', k);
      put(bf, 'grid_0906', 255, S + '0xDB5FE', k);
      put(bf, 'grid_0AD4', 255, S + '0xDB613', k);
      put(bf, 'grid_0CA2', 255, S + '0xDB628', k);
    }
  }
  for (let r = 10; r < 22; r++) {
    for (let c = 0; r - 9 > c; c++) {
      const k = r * 21 + c;
      put(bf, 'grid_0738', 255, S + '0xDB656', k);
      put(bf, 'grid_0906', 255, S + '0xDB66B', k);
      put(bf, 'grid_0AD4', 255, S + '0xDB680', k);
      put(bf, 'grid_0CA2', 255, S + '0xDB695', k);
    }
  }
  for (let r = 0; r < 12; r++) {
    for (let c = r + 10; c < 21; c++) {
      const k = r * 21 + c;
      put(bf, 'grid_0738', 255, S + '0xDB6C7', k);
      put(bf, 'grid_0906', 255, S + '0xDB6DC', k);
      put(bf, 'grid_0AD4', 255, S + '0xDB6F1', k);
      put(bf, 'grid_0CA2', 255, S + '0xDB706', k);
    }
  }
  for (let r = 10; r < 22; r++) {
    for (let c = 32 - r; c < 21; c++) {
      const k = r * 21 + c;
      put(bf, 'grid_0738', 255, S + '0xDB735', k);
      put(bf, 'grid_0906', 255, S + '0xDB74A', k);
      put(bf, 'grid_0AD4', 255, S + '0xDB75F', k);
      put(bf, 'grid_0CA2', 255, S + '0xDB774', k);
    }
  }
  if (bf.unknown_14F2 !== 0) {
    if (bf.unknown_14F2 !== 2) {
      put(bf, 'grid_0738', 255, S + '0xDB7A2', 237);
      put(bf, 'grid_0906', 255, S + '0xDB7AC', 237);
      put(bf, 'grid_0AD4', 255, S + '0xDB7B6', 237);
      put(bf, 'grid_0CA2', 255, S + '0xDB7C0', 237);
    }
  }
});

// --- The combat grid fill -- combat.c, section F544 ---
const FUN_6D3EE = portRoutine('FUN_6D3EE', (g) => {
  const D = g.DGROUP;
  const bf = g.battlefield;
  const bu = g.BATTLE_UNIT[D.g_C582];
  const S = 'FUN_6D3EE@mom131:';
  Set_Movement_Cost_Map(g, D.g_C582);                         // 131:0x6D3FB
  for (let i = 0; i < D._combat_total_unit_count; i++) {
    const unit = g.BATTLE_UNIT[i];
    if (unit.status === bus_Active) {
      put(g.move_cost_map, 'value', 255, S + '0x6D44C', unit.cgy * 21 + unit.cgx);
    }
  }
  for (let i = 0; i < D.g_D152; i++) {
    const vortex = g.vortices[i];
    put(g.move_cost_map, 'value', 255, S + '0x6D492', vortex.cgy * 21 + vortex.cgx);
  }
  if (bf.unknown_14F2 !== 0) put(g.move_cost_map, 'value', 255, S + '0x6D4B1', 237);
  if (bf.walled === 1 || bf.city_enchantments[8] > 0) {
    Update_Move_Map_City_Area_Restrictions(g, D.g_C582);        // 131:0x6D4D2
  }
  let budget_fixed = 0;
  const move_kind = FUN_6D8B4(g, D.g_C582);                    // 131:0x6D4E7
  if (move_kind === 6 || move_kind === 7) budget_fixed = 1;
  // 131:0x6D509..0x6D553: dead local reads and Unit_Moves2's discarded return.
  // Unit_Moves2 (unitcalc.c, R6.5c) only reads records and locals; it has no stores or calls.
  dosOpaqueCall('Unit_Moves2');                               // 131:0x6D529
  for (let row = 0; row < 22; row++) {
    for (let i = 0; i < 21; i++) put(g.combat_grid[row], 'cell', 254, S + '0x6D56C', i);
  }
  if (bf.walled === 1 && bu.controller_idx === D._combat_attacker_player
      && (bu.Abilities & UA_WALL_CRUSHER)) {
    for (let row = 0; row < 22; row++) {
      for (let i = 0; i < 21; i++) {
        if (Combat_Grid_Cell_Has_City_Wall(g, i, row) === 1) {
          put(g.combat_grid[row], 'cell', 99, S + '0x6D5DF', i);
        }
      }
    }
  }
  for (let i = 0; i < D._combat_total_unit_count; i++) {
    const unit = g.BATTLE_UNIT[i];
    if (unit.status === bus_Active && unit.Image_Effect !== 5) {
      put(g.combat_grid[unit.cgy], 'cell', i, S + '0x6D653', unit.cgx);
    }
  }
  let budget = 0;
  if (budget_fixed === 0) budget = bu.movement_points;
  else if (bu.movement_points > 0) budget = 20;
  FUN_DC12F(g, bu.cgx, bu.cgy, budget);                       // 131:0x6D6C2
  for (let row = 0; row < 22; row++) {
    const row_base = row * 21;
    for (let i = 0; i < 21; i++) {
      if (g.g_D144.value[row_base + i] === 1) {
        put(g.combat_grid[row], 'cell', 255, S + '0x6D6FD', i);
      }
    }
  }
  put(g.combat_grid[bu.cgy], 'cell', D.g_C582, S + '0x6D744', bu.cgx);
});

// --- The battlefield builder: combat.c, sections F425 and F426 ---
//
// The builder writes the wall state and the source grids consumed by FUN_DB3C8. Current
// translated squares give arg0E0; other terrain branches require their producer routines.
// Omitted stores feed graphics, the slot list or unit placement, whose squares are stated
// at the click. FUN_DAC50 writes only the battlefield's graphics prefix below+0x39C
// (F426 callee census), so it does not supply the cost-grid inputs.
//
// The generator state (`g_7846:g_7848`) is not modelled; the port weighs each die it resolves
// exactly instead. `0xD89F0` saves the state, seeds it from the square and restores it
// (131:0xD8F2C..0xD8F5F, 0xD8FB6), and `0xD8FC8` saves and restores it around its switch
// (131:0xD9008, 0xD95DA). The draws inside those brackets are the slot list's `Random` calls in
// cases 2 and 3, the terrain callees' and any `0xF2710` makes (F425 open question 2). All of them
// feed only stores the port does not make, so no distribution is taken for them.

// A frame word the routine has not assigned when it is read: `0xD89F0`'s `l_0E`, `l_10`, `l_16`
// and `l_1A` are assigned only by a matching city record (F425, *Unassigned locals*).
const DOS_UNASSIGNED = Object.freeze({ unassigned: true });
// `combat.c`, section F425: a value the routine assigns but the port does not compute, because
// only stores it does not
// make read it: `l_10` (the DS:0x1D9C word by race, read only by the slot list), `l_12` (the
// `[0x9CB4]` grid's bit 0x10, read only as `g_CFA0`).
const DOS_VALUE_NOT_MODELLED = Object.freeze({ notModelled: true });

function dosAssertAssigned(value, what) {
  if (value === DOS_UNASSIGNED) {
    throw new Error(`Engine port: ${what} is read while unassigned. The binary reads whatever the `
      + 'stack word holds there (F425 open question 1, F426 *Consequences for the combat '
      + 'start*), so the value is unresolved.');
  }
  return value;
}

// A record of the city table `_CITIES` (far [0x9CBC]), which the translation states.
function dosCity(g, i) {
  const rec = g._CITIES[i];
  if (!rec) {
    throw new Error(`_CITIES: no stated record ${i} below num_cities ${g.DGROUP.num_cities}.`);
  }
  return rec;
}

// A record of one of the builder's location tables at far [0x9CC0], [0x9CC4] or [0x9CC8]. The
// translation states no record in them (`dos_translate.js`, conventions). Their layouts are not
// collated (`Reference docs/DOS reconstructed/F425.battlefield-builder.evidence.md`, open
// question 6), so a stated record halts: it could not be read.
function dosLocationRecord(g, table, i) {
  const rows = g[table];
  if (!Array.isArray(rows)) throw new Error(`The engine state has no table ${table}.`);
  if (rows[i] === undefined) return null;
  return portNotPorted(`a stated ${table} record: its layout is not collated (F425 open `
    + 'question 6)');
}

// `walls[row][col]`, row stride 8 bytes and column stride 2 (F398, *Battlefield*).
function dosWallIndex(row, col) { return row * 4 + col; }

// --- ovl161 square predicates (x, y, layer) -- combat.c, section F425 ---
// Each reads the grid word of the square, which the translation states for the combat square.
const FUN_ECC94 = portRoutine('FUN_ECC94', (g, x, y, layer) => {
  if (x < 0) x += 60;                                          // 131:0xECC9F, 0xECCA3
  if (x >= 60) x -= 60;                                        // 131:0xECCA6, 0xECCAB
  if (y < 0) return 0;                                         // 131:0xECCAE, 0xECCB2
  if (y >= 40) return 0;                                       // 131:0xECCB6
  const t = dosCombatSquareWord(g, x, y, layer) % 0x2FA;       // 131:0xECCBD
  if (t > 0x1D8) return 0;                                     // 131:0xECCE6
  if (t > 0x1D3) return 1;                                     // 131:0xECCEE
  if (t > 0x102) return 0;                                     // 131:0xECCF6
  if (t > 0xE8) return 1;                                      // 131:0xECCFE
  if (t > 0xC4) return 0;                                      // 131:0xECD06
  if (t > 0xB8) return 1;                                      // 131:0xECD0E, 0xECD14
  return 0;                                                    // 131:0xECD19
});

// ENGINE-CLAIM[portSquarePredicateReadOrder]
// PROVENANCE[portSquarePredicateReadOrder]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:13:fc826e7f635f9180733916fa
// `combat.c`, F425 square predicate `FUN_ED62B`: the routine tests the `[0x9CB0]` byte before
// the residue. Both tests only read, so testing the
// residue first returns the same answer. The port tests it first because the translation does not
// state the `[0x9CB0]` grid. For a residue outside the four, the byte is then never read.
const FUN_ED62B = portRoutine('FUN_ED62B', (g, x, y, layer) => {
  const t = dosCombatSquareWord(g, x, y, layer) % 0x2FA;       // 131:0xED636
  if (t !== 0xA3 && t !== 0xB7 && t !== 0xB8 && t !== 0xA9) {  // 131:0xED682..0xED694
    return 0;                                                  // 131:0xED69F
  }
  return portNotPorted('FUN_ED62B\'s [0x9CB0] grid byte (131:0xED65F..0xED67C), which the '
    + 'translation does not state');
});

const FUN_ED8B7 = portRoutine('FUN_ED8B7', (g, x, y, layer) => {
  const t = dosCombatSquareWord(g, x, y, layer) % 0x2FA;       // 131:0xED8BA
  if (t === 0xAB) return 1;                                    // 131:0xED8E5, 0xED8EB
  if (t > 0x112 && t < 0x124) return 1;                        // 131:0xED8F0, 0xED8F6, 0xED8FC
  return 0;                                                    // 131:0xED8FE
});

const FUN_ED904 = portRoutine('FUN_ED904', (g, x, y, layer) => {
  const t = dosCombatSquareWord(g, x, y, layer) % 0x2FA;       // 131:0xED907
  if (t === 0xA4 || t === 0xAA || t === 0xB3) return 1;        // 131:0xED932..0xED944
  if (t > 0x102 && t < 0x113) return 1;                        // 131:0xED949, 0xED94F, 0xED955
  return 0;                                                    // 131:0xED957
});

const FUN_ED95D = portRoutine('FUN_ED95D', (g, x, y, layer) => {
  const t = dosCombatSquareWord(g, x, y, layer) % 0x2FA;       // 131:0xED960
  if (t > 0x123 && t < 0x1C4) return 1;                        // 131:0xED98B, 0xED991, 0xED997
  if (t === 0xA5 || t === 0xAE || t === 0xAF || t === 0xB0) return 1; // 131:0xED99C..0xED9B4
  return 0;                                                    // 131:0xED9B6
});

const FUN_ED9BC = portRoutine('FUN_ED9BC', (g, x, y, layer) => {
  const t = dosCombatSquareWord(g, x, y, layer) % 0x2FA;       // 131:0xED9BF
  if (t === 0xA7 || t === 0xB5 || t === 0xB6) return 1;        // 131:0xED9EA..0xED9FC
  if (t > 0x25A) return 1;                                     // 131:0xEDA01, 0xEDA07
  return 0;                                                    // 131:0xEDA09
});

const FUN_EDA0F = portRoutine('FUN_EDA0F', (g, x, y, layer) => {
  const t = dosCombatSquareWord(g, x, y, layer) % 0x2FA;       // 131:0xEDA12
  if (t === 0xA6 || t === 0xB1 || t === 0xB2) return 1;        // 131:0xEDA3D..0xEDA4F
  return 0;                                                    // 131:0xEDA54
});

const FUN_EDA5A = portRoutine('FUN_EDA5A', (g, x, y, layer) => {
  const t = dosCombatSquareWord(g, x, y, layer) % 0x2FA;       // 131:0xEDA5D
  if (t === 0xA2 || t === 0xAC || t === 0xAD                   // 131:0xEDA88..0xEDA94
      || t === 0xB4 || t === 0xA8) return 1;                   // 131:0xEDA9A..0xEDAA6
  return 0;                                                    // 131:0xEDAAB
});

// --- FUN_D89F0(x, y, layer) -- combat.c, section F425: the battlefield builder ---
const FUN_D89F0 = portRoutine('FUN_D89F0', (g, x, y, layer) => {
  dosAssertBuild(g, 'FUN_D89F0');
  const D = g.DGROUP;
  const bf = g.battlefield;
  const S = 'FUN_D89F0@mom131:';
  // 131:0xD89FB: `g_9272 = 0`; not made.
  let l_1C = 0;                                                // 131:0xD8A01
  for (let si = 0; si < 0x1E; si++) {                          // 131:0xD8A17, 0xD8A24, 0xD8A28
    put(bf, 'city_enchantments', 0, S + '0xD8A1B', si);
  }
  let l_0C = 0;                                                // 131:0xD8A2A
  let l_0E = DOS_UNASSIGNED;
  let l_10 = DOS_UNASSIGNED;
  let l_16 = DOS_UNASSIGNED;
  let l_1A = DOS_UNASSIGNED;
  for (let si = 0; si < D.num_cities; si++) {                  // 131:0xD8A2F, 0xD8C1F, 0xD8C24
    const rec = dosCity(g, si);
    if (rec.wx !== x) continue;                                // 131:0xD8A34, 0xD8A48
    if (rec.wy !== y) continue;                                // 131:0xD8A4D, 0xD8A62
    if (rec.wp !== layer) continue;                            // 131:0xD8A67, 0xD8A7C
    // Read `cbw` (131:0xD8A92). `unknown_14`'s signedness is unresolved (F398), so `put` admits
    // only 0..0x7F to it, where the signed and the unsigned readings agree.
    l_0E = rec.unknown_14;                                     // 131:0xD8A81
    if (l_0E === 0) {                                          // 131:0xD8A96
      l_0C = 1;                                                // 131:0xD8A9C
    } else {
      l_0C = 2;                                                // 131:0xD8AA4
      for (let l_02 = 0; l_02 < D.num_players; l_02++) {       // 131:0xD8AA9, 0xD8B11, 0xD8B14
        const row = dosLocationRecord(g, 'table_9CC8', l_02);
        if (row && row.unknown_03 === 1 && row.unknown_00 === x // 131:0xD8AB0, 0xD8AC4
            && row.unknown_01 === y && row.unknown_02 === layer) { // 131:0xD8AD9, 0xD8AF0
          l_0C = 3;                                            // 131:0xD8B07 (l_18, unread)
        }
      }
      // 131:0xD8B1D..0xD8B50: the DS:0x1D9C word for the record's race, with 1 and 2 exchanged.
      l_10 = DOS_VALUE_NOT_MODELLED;
      l_16 = rec.city_enchantments[0x4B - 0x43] !== 0 ? 1 : 0; // 131:0xD8B55, 0xD8B69, 0xD8B70
      l_1C = 0;                                                // 131:0xD8B75
      if (rec.city_enchantments[0x43 - 0x43] !== 0) l_1C = 1;  // 131:0xD8B7A, 0xD8B8E
      if (rec.city_enchantments[0x5A - 0x43] !== 0) l_1C += 2; // 131:0xD8B93, 0xD8BA7
      l_1A = rec.city_walls >= 0 ? 1 : 0;                      // 131:0xD8BAB, 0xD8BBF, 0xD8BC6
    }
    // Both arms: record bytes +0x43..+0x5C to battlefield +0x157E... The loop compares 16-bit
// offsets only (`combat.c`, section F425); the records here have no offsets, so its 26 bytes are
    // copied.
    for (let k = 0; k <= 0x5C - 0x43; k++) {                   // 131:0xD8BCB, 0xD8C0A
      put(bf, 'city_enchantments', rec.city_enchantments[k], S + '0xD8BF8', k);
    }
  }
  // 131:0xD8C29: battlefield `+0x157C = layer`; not made.
  for (let si = 0; si < 6; si++) {                             // 131:0xD8C35, 0xD8C68, 0xD8C6C
    const row = dosLocationRecord(g, 'table_9CC4', si);
    if (row && row.unknown_00 === x && row.unknown_01 === y) { // 131:0xD8C39, 0xD8C4D
      l_0C = 4;                                                // 131:0xD8C63
    }
  }
  for (let si = 0; si < 0x1E; si++) {                          // 131:0xD8C6E, 0xD8CCF, 0xD8CD3
    // The node table holds the rows the translation states; a later row is not stated
// (`combat.c`, `FUN_7A46B`, section F424, reads the table the same way).
    const row = g.nodes[si];
    if (!row) continue;
    if (row.unknown_00 === x && row.unknown_01 === y           // 131:0xD8C72, 0xD8C87
        && row.wp === layer) {                                 // 131:0xD8C9E
      l_0C = 7 - row.node_type;                                // 131:0xD8CB5
    }
  }
  for (let si = 0; si < 0x66; si++) {                          // 131:0xD8CD5, 0xD8D48, 0xD8D4C
    const row = dosLocationRecord(g, 'table_9CC0', si);
    if (row && row.unknown_00 === x && row.unknown_01 === y    // 131:0xD8CD9, 0xD8CEE
        && row.unknown_02 === layer && row.unknown_03 === 1) { // 131:0xD8D05, 0xD8D1C
      l_0C = row.unknown_04 + 4;                               // 131:0xD8D30
    }
  }
  // 131:0xD8D4E..0xD8E26: `l_36` and `l_48` are zeroed, `l_36` then marks the 3x3 squares whose
  // `[0x9CB4]` byte has bit 0x08, and `l_12` is the square's bit 0x10. The translation does not
  // state that grid, and the three reach only `g_CFA0` and the terrain callees `0xDA0AE` and
  // `0xDA7F3`, so the marks are not computed.
  const l_36 = new Array(9).fill(0);                           // 131:0xD8D52
  const l_48 = new Array(9).fill(0);                           // 131:0xD8D69
  const l_12 = DOS_VALUE_NOT_MODELLED;
  let l_14 = 0;                                                // 131:0xD8E2B
  if (FUN_ED62B(g, x, y, layer) === 1) {                       // 131:0xD8E30, 0xD8E42
    l_14 = 6;                                                  // 131:0xD8E44
  } else if (FUN_ED8B7(g, x, y, layer) === 1) {                // 131:0xD8E4C, 0xD8E5E
    l_14 = 2;                                                  // 131:0xD8E60
  } else if (FUN_ED904(g, x, y, layer) === 1) {                // 131:0xD8E68, 0xD8E7A
    l_14 = 4;                                                  // 131:0xD8E7C; g_706E = 0 not made
  } else if (FUN_ED95D(g, x, y, layer) === 1) {                // 131:0xD8E8A, 0xD8E9C
    l_14 = 3;                                                  // 131:0xD8E9E; g_706E = 0 not made
  } else if (FUN_EDA0F(g, x, y, layer) === 1                   // 131:0xD8EAB, 0xD8EBD
             || FUN_EDA5A(g, x, y, layer) === 1) {             // 131:0xD8EBF, 0xD8ED1
    l_14 = 1;                                                  // 131:0xD8ED3
  } else if (FUN_ECC94(g, x, y, layer) === 1) {                // 131:0xD8EDA, 0xD8EEC
    l_14 = 1;                                                  // 131:0xD8EEE
  } else if (FUN_ED9BC(g, x, y, layer) === 1) {                // 131:0xD8EF5, 0xD8F07
    l_14 = 5;                                                  // 131:0xD8F09
  } else {
    l_14 = 0;                                                  // 131:0xD8F10
  }
  if (l_0C === 6) l_14 = 6;                                    // 131:0xD8F15, 0xD8F1B
  // 131:0xD8F20..0xD8F26: `g_706E = 1` on layer 1; not made.
  // 131:0xD8F2C..0xD8F5F: the generator state is saved and seeded from the square; not modelled.
  dosOpaqueCall('FUN_F2710');                                  // 131:0xD8F66, 0xD8F6C
  if (D.g_709C === 0) {                                        // 131:0xD8F73, 0xD8F78
    FUN_D8FC8(g, l_0C, l_10, l_36, l_12, l_14, l_48, l_16, // 131:0xD8F7A, 0xD8FA4
      D.g_D382, D.g_D380, l_1A, l_0E, l_1C);
  }
  put(D, 'g_D152', 0, S + '0xD8FAA');
  // 131:0xD8FB0..0xD8FB6: the generator state is restored.
  dosOpaqueCall('FUN_F2840');                                  // 131:0xD8FBD
});

// --- FUN_D8FC8(arg06 .. arg1C) -- combat.c, section F426: the walls and the layout ---
// Parameters are named by frame offset, as the reconstruction names them.
const FUN_D8FC8 = portRoutine('FUN_D8FC8', (g, arg06, arg08, arg0A, arg0C, arg0E,
  arg10, arg12, arg14, arg16, arg18, arg1A, arg1C) => {
  const bf = g.battlefield;
  const S = 'FUN_D8FC8@mom131:';
  // 131:0xD8FD0: the slot count `+0x14F4 = 0`; not made.
  for (let row = 0; row <= 3; row++) {                         // 131:0xD8FDB, 0xD9003
    for (let col = 0; col <= 3; col++) {                       // 131:0xD8FDF, 0xD8FFD
      put(bf, 'walls', 0, S + '0xD8FE3', dosWallIndex(row, col));
    }
  }
  // 131:0xD9008: the generator state is saved; not modelled.
  // The switch is unsigned (131:0xD9013, 0xD9016): a negative index or one above 14 takes no
  // case. Each case stores a code to `+0x14F2`.
  switch (arg06) {
    case 2:                                                    // 131:0xD9041
      put(bf, 'unknown_14F2', 2, S + '0xD9041');
      // The slot list `+0x14F4..+0x1555` (131:0xD904C..0xD9242) is not made: its cells come from
      // generator draws, and `arg08` and `arg1A` are read only by it.
      dosAssertAssigned(arg1A, `FUN_D8FC8 case 2's arg1A (0xD89F0's l_0E)`);
      dosAssertAssigned(arg08, `FUN_D8FC8 case 2's arg08 (0xD89F0's l_10)`);
      dosAssertAssigned(arg18, `FUN_D8FC8 case 2's arg18 (0xD89F0's l_1A)`);
      put(bf, 'walled', arg18, S + '0xD9253');
      if (arg18 === 1) {                                       // 131:0xD925F
        for (let row = 0; row <= 3; row++) {                   // 131:0xD9265, 0xD928D
          for (let col = 0; col <= 3; col++) {                 // 131:0xD9269, 0xD9287
            put(bf, 'walls', 1, S + '0xD926D', dosWallIndex(row, col));
          }
        }
        put(bf, 'walls', 0, S + '0xD9292', dosWallIndex(1, 1));
        put(bf, 'walls', 0, S + '0xD929D', dosWallIndex(2, 1));
        put(bf, 'walls', 0, S + '0xD92A8', dosWallIndex(1, 2));
        put(bf, 'walls', 0, S + '0xD92B3', dosWallIndex(2, 2));
      }
      break;                                                   // 131:0xD92BE
    case 3:                                                    // 131:0xD92C1
      put(bf, 'unknown_14F2', 3, S + '0xD92C1');
      // The slot list (131:0xD92CC..0xD94DD) is not made, as in case 2.
      dosAssertAssigned(arg1A, `FUN_D8FC8 case 3's arg1A (0xD89F0's l_0E)`);
      dosAssertAssigned(arg08, `FUN_D8FC8 case 3's arg08 (0xD89F0's l_10)`);
      dosAssertAssigned(arg18, `FUN_D8FC8 case 3's arg18 (0xD89F0's l_1A)`);
      put(bf, 'walled', arg18, S + '0xD94EE');
      if (arg18 === 1) {                                       // 131:0xD94FA
        for (let row = 0; row <= 3; row++) {                   // 131:0xD9500, 0xD9528
          for (let col = 0; col <= 3; col++) {                 // 131:0xD9504, 0xD9522
            put(bf, 'walls', 1, S + '0xD9508', dosWallIndex(row, col));
          }
        }
        put(bf, 'walls', 0, S + '0xD952D', dosWallIndex(1, 1));
        put(bf, 'walls', 0, S + '0xD9538', dosWallIndex(2, 1));
        put(bf, 'walls', 0, S + '0xD9543', dosWallIndex(1, 2));
        put(bf, 'walls', 0, S + '0xD954E', dosWallIndex(2, 2));
      }
      break;                                                   // 131:0xD9559
    default:
      if (arg06 === 0) put(bf, 'unknown_14F2', 0, S + '0xD9025');
      else return portNotPorted(`FUN_D8FC8 battlefield kind ${arg06}: its grid stores are not ported`);
      break;
  }
  // 131:0xD95D4..0xD95DA: the generator state is restored.
  // 131:0xD95E1..0xD9608: the `+0x1324` grid is cleared; not made.
  if (arg1C & 0x0001) {                                        // 131:0xD960A
    put(bf, 'wall_of_fire', 1, S + '0xD9611');
  } else {
    put(bf, 'wall_of_fire', 0, S + '0xD961E');
  }
  if (arg1C & 0x0002) {                                        // 131:0xD9629
    put(bf, 'wall_of_darkness', 1, S + '0xD9630');
  } else {
    put(bf, 'wall_of_darkness', 0, S + '0xD963D');
  }
  // 131:0xD9648: `g_CFA0 = arg0C`; not made.
  for (let row = 0; row < 22; row++) {
    for (let col = 0; col < 21; col++) put(bf, 'unknown_056A', 0, S + '0xD9665', row * 21 + col);
  }
  if (arg0E === 0) {                                           // 131:0xD9677
    for (let row = 0; row < 22; row++) {
      for (let col = 0; col < 21; col++) put(bf, 'unknown_039C', 4, S + '0xD9697', row * 21 + col);
    }
    if (arg16 === 1) {
      put(bf, 'unknown_056A', 128, S + '0xD96B3', 257);
      put(bf, 'unknown_056A', 128, S + '0xD96BD', 258);
      put(bf, 'unknown_056A', 128, S + '0xD96C7', 259);
      put(bf, 'unknown_056A', 128, S + '0xD96D1', 236);
      put(bf, 'unknown_056A', 128, S + '0xD96DB', 237);
      put(bf, 'unknown_056A', 128, S + '0xD96E5', 238);
      put(bf, 'unknown_056A', 128, S + '0xD96EF', 278);
      put(bf, 'unknown_056A', 128, S + '0xD96F9', 279);
      put(bf, 'unknown_056A', 128, S + '0xD9703', 280);
      put(bf, 'unknown_056A', 129, S + '0xD970D', 281);
    }
    if (arg14 === 1) {
      if (arg16 === 1) {
      put(bf, 'unknown_056A', 128, S + '0xD9726', 260);
      put(bf, 'unknown_056A', 128, S + '0xD9730', 261);
      put(bf, 'unknown_056A', 128, S + '0xD973A', 262);
      put(bf, 'unknown_056A', 128, S + '0xD9744', 263);
      put(bf, 'unknown_056A', 128, S + '0xD974E', 240);
      put(bf, 'unknown_056A', 128, S + '0xD9758', 241);
      put(bf, 'unknown_056A', 128, S + '0xD9762', 242);
      put(bf, 'unknown_056A', 128, S + '0xD976C', 282);
      put(bf, 'unknown_056A', 128, S + '0xD9776', 283);
      put(bf, 'unknown_056A', 128, S + '0xD9780', 284);
      put(bf, 'unknown_056A', 129, S + '0xD978A', 285);
      } else {
      put(bf, 'unknown_056A', 128, S + '0xD9796', 247);
      put(bf, 'unknown_056A', 128, S + '0xD97A0', 248);
      put(bf, 'unknown_056A', 128, S + '0xD97AA', 249);
      put(bf, 'unknown_056A', 128, S + '0xD97B4', 226);
      put(bf, 'unknown_056A', 128, S + '0xD97BE', 227);
      put(bf, 'unknown_056A', 128, S + '0xD97C8', 228);
      put(bf, 'unknown_056A', 128, S + '0xD97D2', 268);
      put(bf, 'unknown_056A', 128, S + '0xD97DC', 269);
      put(bf, 'unknown_056A', 128, S + '0xD97E6', 270);
      put(bf, 'unknown_056A', 129, S + '0xD97F0', 271);
      }
    }
  } else {
    return portNotPorted(`FUN_D8FC8 terrain kind ${arg0E}: its source-grid producers`);
  }
  dosOpaqueCall('FUN_DAC50');                                  // 131:0xD98CA
  FUN_DB3C8(g);                                               // 131:0xD98D6
  // 131:0xD98DB..0xD9908: `+0xE70 = 0` and `+0x10CA = 0` on both arms; not made.
  if (arg0E !== 0) {
    dosOpaqueCall('FUN_D994E');                                // 131:0xD990F, 0xD9917
    dosOpaqueCall('FUN_D9D83');                                // 131:0xD991C, 0xD9924
  }
});

// --- FUN_6B110(p6, p8, pA, pC, pE, p10, p12) -- combat.c, section F399 ---
// The combat routine from its entry to the first iteration of its loop. The loop body is read
// only in F399 and is not ported: the click happens in its first iteration, after this returns.
const FUN_6B110 = portRoutine('FUN_6B110', (g, p6, p8, pA, pC, pE, p10, p12) => {
  const D = g.DGROUP;
  const S = 'FUN_6B110@mom131:';
  put(D, 'g_C8B0', 0, S + '0x6B118');
  put(D, 'g_C408', 0, S + '0x6B11E');
  if (D.g_9284 === 1 && p8 !== 5) put(D, 'g_C408', 1, S + '0x6B131');
  // 131:0x6B142..0x6B19B: screen, palette and sound setup (0x22515, 0x1E9D3, 0x6E38, 0x1278A,
  // 0xB9E0, 0x225C1; 0x8211 when g_9284 == 1).
  dosOpaqueCall('screen setup');
  dosOpaqueCall('FUN_F2B08');                                  // 131:0x6B1A3, battlefield alloc
  FUN_7AB77(g);                                                // 131:0x6B1A8
  put(D, 'g_C480', pE, S + '0x6B1B0');
  put(D, 'g_C47E', p10, S + '0x6B1B6');
  put(D, 'g_C47C', p12, S + '0x6B1BC');
  put(D, '_combat_attacker_player', p6, S + '0x6B1C2');
  put(D, '_combat_defender_player', p8, S + '0x6B1C8');
  dosOpaqueCall('FUN_3A681');                                  // 131:0x6B1CB
  FUN_D89F0(g, pE, p10, p12);                                  // 131:0x6B1D0..0x6B1D9
  const l_32 = FUN_75D93(g, pC, pA);                           // 131:0x6B1E1..0x6B1EE
  put(D, 'g_C520', FUN_9E8C0(g, pE, p10, p12, 0), S + '0x6B22F');
  dosOpaqueCall('FUN_744A0');                                  // 131:0x6B232
  FUN_7A46B(g);                                                // 131:0x6B237
  put(D, 'g_C51C', 0, S + '0x6B242');
  Calc_Battlefield_Bonuses(g, D.g_C520);                       // 131:0x6B256..0x6B25A
  // 131:0x6B260..0x6B337: music, screen and figure setup.
  dosOpaqueCall('screen setup');
  FUN_6D18C(g, D._combat_attacker_player === D.g_BD8C
    ? 0 : D._combat_total_unit_count - l_32);                  // 131:0x6B33C..0x6B350
  put(D, 'g_C432', 0, S + '0x6B383');
  FUN_6C5C7(g);                                                // 131:0x6B389
  FUN_6D18C(g, D._combat_attacker_player === D.g_BD8C
    ? 0 : D._combat_total_unit_count - l_32);                  // 131:0x6B394..0x6B3A8
  put(D, 'g_C430', 0, S + '0x6B3CA');
  if (D._combat_defender_player === D.g_C434) {                // 131:0x6B3D0..0x6B3D7
    FUN_7464F(g, D._combat_defender_player);                   // 131:0x6B3D9..0x6B3DD
    FUN_6C5C7(g);                                              // 131:0x6B3E3
    put(D, 'g_C430', 1, S + '0x6B3E8');
  }
  // Preparation retains its stat calls even when a later matchup cannot participate
  // (CLAUDE.md, Architecture). Entry/targeting queries belong to that later matchup.
  if (g.unitPreparation) return { ended: -1 };
  const l_2E = FUN_7B750(g);                                   // 131:0x6B3EE
  // When the test names a side, `l_4 = -1` (131:0x6B3FC) and the loop the click happens in
  // (`while (l_4 == 0)`, 131:0x6C2F6..0x6C2FC) never runs: there is no click. The port stops here
  // and returns that side.
  if (l_2E !== -1) return { ended: l_2E };
  if (D._combat_attacker_player === D.g_BD8C) {                // 131:0x6B407..0x6B40E
    FUN_7A80A(g, D.g_BD8C);                                    // 131:0x6B410..0x6B419
  } else {
    FUN_6D18C(g, D._combat_total_unit_count - l_32);           // 131:0x6B41B..0x6B422
  }
  // 131:0x6B428..0x6B44B: redraw, 0x6D3EE, 0x1FC82, 0x744A0, 0x1A147, 0x7B617. The redraw's
  // The direct click derives their clicked-cell result on its stated squares;
  // `dosFinishClick` retains the redraw and fill as a comparison oracle.
  dosOpaqueCall('screen setup');
  return { ended: -1 };
});

// --- The redraw's Image_Effect -- combat.c, sections R6.5a and F509 ---
//
// Every call of the redraw `0x767A0` near-calls the per-unit pass `0x774FB` at 131:0x767AF
// (F509, *The pass `0x774FB`*), which writes each active unit's `Image_Effect` (`+0x60`). The
// click's grid fill reads it (`0x6D3EE`, 131:0x6D61B): a unit whose value is 5 gets no index on
// its square. The pass's draw calls, `0x7B9EA` (writes `+0x50` only) and `0x7C12F` (writes
// `Always_Animate` and `Move_Bob`) write nothing a ported routine reads (F509, *Writers of
// `+0x60`*; F399, *Census of the path's callees*), and are no-ops.

// 0x7BE3B's reveal range: an enemy active unit at `Range_To_Battle_Unit` below it sees the unit
// (131:0x7BF95..0x7BF99, signed).
const F509_SEEN_RANGE = 2;
// The values `Image_Effect` is written (`combat.c`, section F509).
const F509_IE_NONE = 0;
const F509_IE_BLACK_SLEEP = 1;
const F509_IE_WARPED = 3;
const F509_IE_INVISIBLE_SEEN = 4;
const F509_IE_INVISIBLE_HIDDEN = 5;
// 0x7BFC0's effect overlay masks the records above do not name (`combat.c`'s `BUE_CONFUSION`,
// and the exe name->mask records 0x2D292 and 0x2D2E2), and its no-overlay return (131:0x7C127).
const F509_BUE_CONFUSION = 0x0002;
const F509_BUE_WHIRLWIND = 0x0004;
const F509_BUE_MIND_TWIST = 0x0400;
const F509_FX_NONE = -1;

// --- Update_Sees_Illusions() -- combat.c, section R6.5a ---
// Whether each side has an active unit with Illusions Immunity: `_attacker_sees_illusions` from
// the `_combat_attacker_player` side's units, `_defender_sees_illusions` from the defender's.
const Update_Sees_Illusions = portRoutine('Update_Sees_Illusions', (g) => {
  const D = g.DGROUP;
  const S = 'Update_Sees_Illusions@mom131:';
  put(D, '_attacker_sees_illusions', ST_FALSE, S + '0x7BDA3');
  put(D, '_defender_sees_illusions', ST_FALSE, S + '0x7BDA9');
  for (let i = 0; i < D._combat_total_unit_count; i++) {       // 131:0x7BDAF, 0x7BE2F..0x7BE34
    const bu = g.BATTLE_UNIT[i];
    if (bu.status !== bus_Active) continue;                    // 131:0x7BDC0
    if (bu.controller_idx === D._combat_attacker_player) {     // 131:0x7BDD4
      if (bu.Attribs_1 & USA_IMMUNITY_ILLUSION) {              // 131:0x7BDEC
        put(D, '_attacker_sees_illusions', ST_TRUE, S + '0x7BDF4');
      }
    } else if (bu.controller_idx === D._combat_defender_player) { // 131:0x7BE09
      if (bu.Attribs_1 & USA_IMMUNITY_ILLUSION) {              // 131:0x7BE21
        put(D, '_defender_sees_illusions', ST_TRUE, S + '0x7BE29');
      }
    }
  }
});

// --- FUN_7BE3B(bu_idx) -- combat.c, section F509: an invisible unit, seen or hidden ---
const FUN_7BE3B = portRoutine('FUN_7BE3B', (g, bu_idx) => {
  const D = g.DGROUP;
  const S = 'FUN_7BE3B@mom131:';
  const bu = g.BATTLE_UNIT[bu_idx];
  const ctrl = bu.controller_idx;                              // 131:0x7BE46..0x7BE58
  const ench = (bu.enchantments | g._UNITS[bu.unit_idx].enchantments) >>> 0; // 131:0x7BE5B..0x7BE9A
  if (!(ench & UE_INVISIBILITY)                                // 131:0x7BEA2..0x7BEB1
      && !(bu.Abilities & UA_INVISIBILITY)) {                  // 131:0x7BEB3..0x7BEC6
    return;                                                    // 131:0x7BEC8
  }
  let seen = 0;                                                // 131:0x7BECB
  if (ctrl === D._combat_defender_player                       // 131:0x7BED0..0x7BED7
      && D._attacker_sees_illusions === ST_TRUE) {             // 131:0x7BED9..0x7BEDE
    seen = 1;                                                  // 131:0x7BEE0
    put(bu, 'Image_Effect', F509_IE_INVISIBLE_SEEN, S + '0x7BEF2');
  }
  if (ctrl === D._combat_attacker_player                       // 131:0x7BEF8..0x7BEFF
      && D._defender_sees_illusions === ST_TRUE) {             // 131:0x7BF01..0x7BF06
    seen = 1;                                                  // 131:0x7BF08
    put(bu, 'Image_Effect', F509_IE_INVISIBLE_SEEN, S + '0x7BF1A');
  }
  if (ctrl === D.g_C436) {                                     // 131:0x7BF20..0x7BF27
    seen = 1;                                                  // 131:0x7BF29
    put(bu, 'Image_Effect', F509_IE_INVISIBLE_SEEN, S + '0x7BF3B');
  }
  if (seen !== 0) return;                                      // 131:0x7BF41..0x7BF45
  put(bu, 'Image_Effect', F509_IE_INVISIBLE_HIDDEN, S + '0x7BF54');
  for (let di = 0; di < D._combat_total_unit_count; di++) {    // 131:0x7BF5A, 0x7BFB3..0x7BFB8
    const other = g.BATTLE_UNIT[di];
    if (other.status !== bus_Active) continue;                 // 131:0x7BF5E..0x7BF70
    if (other.controller_idx === ctrl) continue;               // 131:0x7BF72..0x7BF87
    if (Range_To_Battle_Unit(g, bu_idx, di) < F509_SEEN_RANGE) { // 131:0x7BF89..0x7BF99
      put(bu, 'Image_Effect', F509_IE_INVISIBLE_SEEN, S + '0x7BFAD');
    }
  }
});

// --- FUN_7BFC0(bu_idx) -- combat.c, section F509: the effect overlay ---
// Returns the overlay the pass draws; it is never stored in `Image_Effect`.
const FUN_7BFC0 = portRoutine('FUN_7BFC0', (g, bu_idx) => {
  const S = 'FUN_7BFC0@mom131:';
  const bu = g.BATTLE_UNIT[bu_idx];
  const effects = bu.Combat_Effects;
  if (effects & BUE_BLACK_SLEEP) {                             // 131:0x7BFC6..0x7BFD9
    put(bu, 'Image_Effect', F509_IE_BLACK_SLEEP, S + '0x7BFE8');
  }
  if ((effects & BUE_WARPED_ATTACK) || (effects & BUE_WARPED_DEFENSE)
      || (effects & BUE_WARPED_RESIST)) {                      // 131:0x7BFEE..0x7C02B
    put(bu, 'Image_Effect', F509_IE_WARPED, S + '0x7C03A');
  }
  if (effects & BUE_VERTIGO) return 0;                         // 131:0x7C040..0x7C057
  if (effects & F509_BUE_CONFUSION) return 1;                  // 131:0x7C05A..0x7C072
  if (effects & F509_BUE_WHIRLWIND) return 2;                  // 131:0x7C074..0x7C08C
  if (effects & BUE_MIND_STORM) return 3;                      // 131:0x7C08E..0x7C0A6
  if (effects & BUE_SHATTER) return 4;                         // 131:0x7C0A8..0x7C0C0
  if (effects & BUE_WEAKNESS) return 5;                        // 131:0x7C0C2..0x7C0DA
  if (effects & F509_BUE_MIND_TWIST) return 6;                 // 131:0x7C0DD..0x7C0F5
  if ((effects & BUE_WEB) && bu.Web_HP > 0) return 7;          // 131:0x7C0F8..0x7C124
  return F509_FX_NONE;                                         // 131:0x7C127..0x7C12A
});

// --- FUN_774FB() -- combat.c, section F509: the redraw's per-unit pass ---
const FUN_774FB = portRoutine('FUN_774FB', (g) => {
  const D = g.DGROUP;
  dosOpaqueCall('FUN_D7E27, FUN_D65CA, FUN_D663D');           // 131:0x77503..0x7750D, draws
  Update_Sees_Illusions(g);                                    // 131:0x77512
  for (let si = 0; si < D._combat_total_unit_count; si++) {    // 131:0x77517, 0x77705..0x7770C
    const bu = g.BATTLE_UNIT[si];
    if (bu.status !== bus_Active) continue;                    // 131:0x7751C..0x77530
    // 131:0x77533..0x7758E: the figure counts the draw loop reads.
    put(bu, 'Image_Effect', F509_IE_NONE, 'FUN_774FB@mom131:0x775A0');
    dosOpaqueCall('FUN_7B9EA');                           // 131:0x775A6
    dosOpaqueCall('FUN_7C12F');                           // 131:0x775AD
    FUN_7BFC0(g, si);                                     // 131:0x775B4; the overlay is drawn
    FUN_7BE3B(g, si);                                     // 131:0x775BE
    // 131:0x775C5..0x77702: the figures and the effect overlay are drawn.
  }
  dosOpaqueCall('FUN_D7ED5, FUN_D78AA, FUN_D66B0, FUN_49897'); // 131:0x7770F..0x7771E, draws
});

// --- A player's combat cast on one battle unit: the target screen and the resolver ---
//
// A request (`dosRunRequests`, `dos_run.js`) is one cast by a side's wizard on one battle unit.
// The player's target screen (overlay 113, body 131:0x858B0) decides whether the target is valid,
// and the resolver (`Spell_Resolve`, 131:0x81DBE) stores the effect and runs the continuation
// its class's island runs. The screen is read with the caster's side as its player (CLAUDE.md,
// *Rulings*: the target screen): its test of the target's `controller_idx` against player 0
// (131:0x85F0F) is the test against the caster's player. The classes ported are the ones the
// support table admits: class 1 for Haste (F313.D), class 14 for Mind Storm and Web (F250.3, F325, F662),
// classes 13 and 16 for Weakness, Black Sleep, Vertigo and Shatter (A32, F322, F323, F324),
// class 5 for Warp Creature (F250.3 warp, F471), and class 0x0A for the combat enchantments
// (F402). The caster's routine (131:0x831CB, not reconstructed) sends a class-0x0A or 0x15
// spell to the resolver without the target screen, with the target argument 0x63
// (131:0x83C01..0x83C08, 0x83CBF; F402, *Callers and arguments*).
//
// The calls these paths make that write nothing the port reads are no-ops. A writes census
// (F322.evidence.md, *Census of the cast paths' calls*) finds that the three calls every
// continuation makes (00E0:001A 0x1278A, 0318:0020 0x767A0, 0008:0503 0x6DC3), the cast exit's
// two (131:0x82F61, 0x82F66), the resolver prefix's callees and the screen's calls write no
// field a ported routine reads except the redraw's: `Image_Effect`, and the two reveal words its
// `Update_Sees_Illusions` writes. The direct click derives the same visibility from the prepared
// pair; the retained oracle redraw rewrites both words and every active unit's `Image_Effect`
// (`FUN_774FB`, `dosFinishClick`). A defender that is not active is not clicked, so an earlier redraw's writes reach nothing (F399, *Census of the
// path's callees*; F509, *The pass `0x774FB`*). The census also finds that
// `Spell_Resistance_Modifier` (0380:0020, 131:0x84DF8) and `Battle_Unit_Moves2` (03E0:003E,
// 131:0x9F12D) write nothing.
// The helper `0000:0787` (0x3187) the resistance calls go through copies the battle record onto
// the stack (F471, *The resolver's class-5 case*): `Combat_Resistance_Check` reads a copy, and
// the port hands it the record, which it does not write.

// The resolver's caster argument for a wizard's cast: player `p` is `0x14 + p` (131:0x81DCC,
// 0x81DD2); a smaller value is a battle unit casting.
const DOS_CASTER_WIZARD_BASE = 0x14;

// The target types the class table's bodies store, named as at the top of `combat.c`.
const TARGET_TYPE_ENEMY_UNIT = 0x0A;
const TARGET_TYPE_ENEMY_NORMAL = 0x0B;
const TARGET_TYPE_OWN_UNIT = 0x14;
const TARGET_TYPE_OWN_NORMAL = 0x15;
const TARGET_TYPE_OWN_HERO = 0x17;

// --- Battle_Unit_Moves2(bu_idx) -- unitcalc.c, MoM 1.31 body (F662) ---
// 03E0:003E, 131:0x9F12D. It writes nothing and makes no calls. While the unit's signed `Web_HP`
// is positive it returns 0. Otherwise it returns the movement computation, whose Endurance term
// reads a frame word most paths never write (F662.web.evidence.md, *`Battle_Unit_Moves2`
// notes*). Movement is out of scope, so that return is taken to be some movement left
// (CLAUDE.md, *Rulings*: the attacker has movement left).
const Battle_Unit_Moves2 = portRoutine('Battle_Unit_Moves2', (g, bu_idx) => {
  dosAssertBuild(g, 'Battle_Unit_Moves2');
  if (g.BATTLE_UNIT[bu_idx].Web_HP > 0) return 0;                // 131:0x9F138..0x9F14E
  return DOS_MOVEMENT_LEFT;                                      // 131:0x9F151..0x9F3DC
});

// The die the curse Ruling states for a cast's resistance roll (CLAUDE.md, *Rulings*: a unit curse
// is assumed to have succeeded its resistance roll and landed, except where an immunity guarantees
// the unit cannot have been affected; and a curse whose resistance roll no die can pass fails as it
// does against an immunity). The callers read only whether the margin is above 0
// (131:0x822A9..0x822AD, 0x82D9C..0x82DA0), so the die is the top face: where some face exceeds
// the effective resistance plus the spell's modifier, it does and the curse landed; where none
// does, whether Magic Immunity's +30 (`Combat_Effective_Resistance`, 131:0x990AE..0x990B6) or
// anything else put the resistance there, no face does and the curse is refused.
function dosCurseRoll() {
  return () => D10_SIDES;
}

// --- The class table's target-type bodies -- combat.c, sections F272.3, F325, F322, A32, F471 ---
// The screen dispatches on the spell's class through the word table at 131:0x86959
// (131:0x85C29..0x85C47); each body stores the target type in `g_C8A6`.
const F272_3_supplied_class1_producer = portRoutine('F272_3_supplied_class1_producer', (g) => {
  put(g.DGROUP, 'g_C8A6', TARGET_TYPE_OWN_UNIT, 'F272_3_supplied_class1_producer@mom131:0x85C67');
});
const F325_class14_target_type = portRoutine('F325_class14_target_type', (g) => {
  put(g.DGROUP, 'g_C8A6', TARGET_TYPE_ENEMY_UNIT, 'F325_class14_target_type@mom131:0x85C4C');
});
// Class 13's table word enters the same body as class 14's (F322, *Player target dispatch*).
const F322_F323_class13_target_type = portRoutine('F322_F323_class13_target_type', (g) => {
  put(g.DGROUP, 'g_C8A6', TARGET_TYPE_ENEMY_UNIT, 'F322_F323_class13_target_type@mom131:0x85C4C');
});
const A32_class16_target_type = portRoutine('A32_class16_target_type', (g) => {
  put(g.DGROUP, 'g_C8A6', TARGET_TYPE_ENEMY_NORMAL, 'A32_class16_target_type@mom131:0x85C55');
});
// The class-5 body (131:0x85C8E): independent tests on the record, each storing a type; a record
// none of them tests leaves `g_C8A6` as it was (F471, *The class-5 body*), which the port does not
// state, so only the tested records are ported.
const F471_screen_class_bodies = portRoutine('F471_screen_class_bodies', (g, spell_idx) => {
  if (spell_idx !== SPELL_WARP_CREATURE) {                       // 131:0x85CBA
    portNotPorted(`the target screen's class-5 body for record ${spell_idx} (131:0x85C8E..0x85D0C)`);
  }
  // Records 125, 137 and 195 fail their tests (131:0x85C8E, 0x85C99, 0x85C9F).
  put(g.DGROUP, 'g_C8A6', TARGET_TYPE_ENEMY_UNIT, 'F471_screen_class_bodies@mom131:0x85CC9');
  // Records 1, 11, 105, 82, 205 and 47 fail theirs (131:0x85CCF..0x85D01).
});

// --- Combat_Spell_Target_Screen(spell_idx, selected, screen_player) ---
// The player's target screen from its class dispatch to its return, `combat.c` sections F250.4,
// P1.3 and F313.D (`F250_4_supplied_player_target_slices`, `F313_player_selector_fragments`),
// for the classes ported. The screen's input loop (131:0x85D0E..0x85E82) is not ported: the
// square the player clicks holds the request's target, `selected`. The screen writes no record
// but the target type; its validity is the live register DI, clear on entry (P1.3, *Result*).
// Returns `{ target }` when the screen returns the target, or `{ refused }`, the site that left
// DI clear.
const Combat_Spell_Target_Screen = portRoutine('Combat_Spell_Target_Screen',
  (g, spell_idx, selected, screen_player) => {
    dosAssertBuild(g, 'Combat_Spell_Target_Screen');
    const D = g.DGROUP;
    const type = dosSpellField(g, spell_idx, 'type');            // 131:0x85C29..0x85C3A
    if (type === SPELL_CLASS_UNIT_ENCHANTMENT) {                 // table slot 1 -> 0x85C67
      F272_3_supplied_class1_producer(g);
    } else if (type === SPELL_CLASS_MENTAL_CURSE) {              // table slot 14 -> 0x85C4C
      F325_class14_target_type(g);
    } else if (type === SPELL_CLASS_SPECIAL_CURSE) {             // table slot 13 -> 0x85C4C
      F322_F323_class13_target_type(g);
    } else if (type === SPELL_CLASS_MUNDANE_CURSE) {             // table slot 16 -> 0x85C55
      A32_class16_target_type(g);
    } else if (type === SPELL_CLASS_UNKNOWN_05) {                // table slot 5 -> 0x85C8E
      F471_screen_class_bodies(g, spell_idx);
    } else {
      portNotPorted(`the target screen's class ${type} body (131:0x85C47)`);
    }
    let DI = ST_FALSE;
    let refused = '131:0x8692E';
    const clear = site => { DI = ST_FALSE; refused = site; };
    if (!(selected >= 0)) {                                      // 131:0x85E9A..0x85E9E
      portNotPorted('the target screen\'s empty-square branch (131:0x8675F)');
    }
    const bu = g.BATTLE_UNIT[selected];
    // 131:0x85EA3..0x85EFE: the merged enchantment words into [bp-0x10]/[bp-0x12], the unit's
    // persistent, item and battle enchantments, read by the class-1/15 presence test (0x86468).
    const merged = (g._UNITS[bu.unit_idx].enchantments | bu.item_enchantments
      | bu.enchantments) >>> 0;
    const T = D.g_C8A6;
    if (bu.controller_idx !== screen_player) {                   // 131:0x85F0F..0x85F14
      if (T === TARGET_TYPE_ENEMY_UNIT || T === 0x02 || T === 0x1E) DI = ST_TRUE; // 0x85F2E
      if (T === TARGET_TYPE_ENEMY_NORMAL && bu.race < RACE_FIRST_FANTASTIC) {      // 0x85F46
        DI = ST_TRUE;                                            // 131:0x85F4D
      }
      if ([0x49, 0x40, 0x7A, 0x51].includes(spell_idx)) {        // 131:0x85F50..0x8603D, 0x860DA
        portNotPorted(`the target screen's spell ${spell_idx} probe body (131:0x85F55..0x86127)`);
      }
      // Web's two bodies (`combat.c`, section F662); their refusal message calls are opaque.
      if (spell_idx === SPELL_WEB && (bu.Abilities & UA_NONCORPOREAL)) { // 131:0x86094..0x860AD
        clear('131:0x860AF');
      }
      if (type === SPELL_CLASS_SPECIAL_CURSE || type === SPELL_CLASS_MUNDANE_CURSE
          || type === SPELL_CLASS_MENTAL_CURSE) {                // 131:0x86128..0x86162
        if (spell_idx === SPELL_WEB) {                           // 131:0x86167..0x8616A
          // Both outcomes jump past the existing-effect and realm tests (131:0x861DB -> 0x862F6).
          if (bu.Web_HP > 0) clear('131:0x86181');               // 131:0x8616C..0x8617F
        } else {
          // 131:0x861DE..0x8620C: the word is sign-extended (CWD) against the record's two words.
          const effects = bu.Combat_Effects;
          const high = effects & 0x8000 ? 0xFFFF : 0;
          if ((effects & dosSpellField(g, spell_idx, 'effect_lo'))
              | (high & dosSpellField(g, spell_idx, 'effect_hi'))) {
            clear('131:0x8620E');
          } else {
            const realm = dosSpellField(g, spell_idx, 'magic_realm');
            if (realm === sbr_Sorcery && (bu.Attribs_1 & USA_IMMUNITY_ILLUSION)) { // 0x86278, 0x8628D
              clear('131:0x86295');
            }
            if (realm === sbr_Death && (bu.Attribs_1 & USA_IMMUNITY_DEATH)) {     // 0x862CD, 0x862E2
              clear('131:0x862EA');
            }
          }
        }
      }
    } else {
      if (T === TARGET_TYPE_OWN_UNIT || T === 0x02 || T === 0x1E) DI = ST_TRUE;  // 131:0x8630E
      if (T === TARGET_TYPE_OWN_NORMAL && bu.race < RACE_FIRST_FANTASTIC) DI = ST_TRUE;          // 131:0x8632D
      if (T === TARGET_TYPE_OWN_HERO && g._UNITS[bu.unit_idx].Hero_Slot > HERO_SLOT_NONE) DI = ST_TRUE; // 0x8635A
      if (spell_idx === 0x7D) {                                  // 131:0x8635D
        portNotPorted('the target screen\'s spell 0x7D body (131:0x86362..0x863C5)');
      }
      if (type === SPELL_CLASS_UNIT_ENCHANTMENT || type === SPELL_CLASS_UNKNOWN_0F) { // 0x863C5..0x863ED
        if (spell_idx === SPELL_HASTE_131) {                     // 131:0x863F0
          if (bu.Combat_Effects & BUE_HASTE) clear('131:0x8640B'); // 131:0x86403
        } else if ((merged & dosSpellField(g, spell_idx, 'effect_lo'))
            | ((merged >>> 16) & dosSpellField(g, spell_idx, 'effect_hi'))) { // 131:0x86475..0x86485
          clear('131:0x86487');
        } else if ([0x63, 0xA4, 0x83, 0x45, 0x8A, 0x3E, 0xB5, 0x3F, 0x1F].includes(spell_idx)) {
          // 131:0x864E4..0x86719: each record's probe body, which is not reconstructed.
          portNotPorted(`the target screen's spell ${spell_idx} probe body (131:0x864E4..0x8675B)`);
        }
      }
    }
    // 131:0x8675C -> 0x868C9: the refusal calls when DI is clear; 131:0x8692E retests DI and
    // returns to the input loop (131:0x85D68), where the player picks again or cancels.
    if (DI === ST_FALSE) return { refused };
    return { target: selected };                                 // 131:0x86935..0x8694E
  });

// The resolver's `arg_12`, which it passes to the prefix as `a4`: both callers of the resolver
// push 1 (131:0x83CD8 before the call at 0x83CEA; F402, *Callers and arguments*).
const DOS_RESOLVER_ARG_12 = 1;

// --- Spell_Resolve_Prefix(a0, a1, spell_idx, a3, a4, a5) -- combat.c, section F313.D ---
// The resolver prefix 0418:0043 (131:0xAAE11). Its body writes nothing; its callees write only
// display fields (the census above). It sends classes 0x0A and 0x15 to the tail F402
// reconstructs (`F402_Prefix_Tail`); where it sends the class-0x13 spells and records 0x89 and
// 0xC3 is not ported. 1.31 returns early when `a4` is 0 (131:0xAAE73), which
// `DOS_RESOLVER_ARG_12` is not; either way the prefix returns having written nothing the port
// reads.
const Spell_Resolve_Prefix = portRoutine('Spell_Resolve_Prefix', (g, spell_idx) => {
  const type = dosSpellField(g, spell_idx, 'type');
  if (type === SPELL_CLASS_UNKNOWN_0A || type === SPELL_CLASS_UNKNOWN_15) { // 131:0xAAE29, 0xAAE40
    F402_Prefix_Tail(g, spell_idx, DOS_RESOLVER_ARG_12);
    return;
  }
  if (type === 0x13 || spell_idx === 0x89 || spell_idx === 0xC3) { // 131:0xAAE57, 0xAAE61, 0xAAE6A
    portNotPorted('the resolver prefix\'s class-0x13, 0x89 and 0xC3 arms (131:0xAAE57..0xAAE6A)');
  }
  dosOpaqueCall('the prefix\'s animation callees (131:0xAAE7E..0xAAF1A)');
});

// --- F402_Prefix_Tail(arg_06, arg_08, spell_idx, caster_player, arg_0E, caster_idx) ---
// `combat.c`, section F402: the prefix's tail for classes 0x0A and 0x15 (131:0xAAF27..0xAB03A).
// Five records go to 0xAA6DD, which is not reconstructed. For the others the tail's realm switch
// chooses the colour arguments of its display calls, and neither the tail nor its callees write
// a combat record: a `writes` census of 0xAAF27's closure, with 0x767A0 and 0xAA6DD as stops,
// finds no write (F402, *The prefix tail*; its one unresolved call is `lcall [0xE8A8]` at
// 131:0x22535), and 0x767A0 writes display fields only (the census above). Its result is
// ignored (131:0x82790).
const F402_Prefix_Tail = portRoutine('F402_Prefix_Tail', (g, spell_idx, arg_0E) => {
  if ([0x6D, 0x96, 0xC2, 0x73, 0x95].includes(spell_idx)) {      // 131:0xAAF27..0xAAF3D
    portNotPorted(`0xAA6DD for record ${spell_idx} (131:0xAAF43)`);
  }
  if (arg_0E === 0) return;                                      // 131:0xAAF57 -> 0xAAE79
  // The realm switch, 0x1278A, 0x767A0, 0x88174, 0x06DC3 and the 0x0F3BB/0x0F95C loops.
  dosOpaqueCall('131:0xAAF60..0xAB038');
});

// --- F402_Resolve_Combat_Enchantment: the resolver's class-0x0A/0x15 case ---
// `combat.c`, section F402 (131:0x8277B..0x828E3). The store: `combat_enchantments[]` at the
// record's slot, the odd byte when the caster's player is not `_combat_attacker_player`, and
// the rebuild of every status-0 battle unit of both sides with its movement points kept.
// `caster_player` is the resolver's (131:0x81DCC..0x81DED). Returns whether the effect was
// stored.
const F402_Resolve_Combat_Enchantment = portRoutine('F402_Resolve_Combat_Enchantment',
  (g, spell_idx, caster_player) => {
    const S = 'F402_Resolve_Combat_Enchantment@mom131:';
    const D = g.DGROUP;
    Spell_Resolve_Prefix(g, spell_idx);                          // 131:0x8277B..0x82790
    if ([0x6D, 0x96, 0xC2, 0x73, 0x95].includes(spell_idx)) {    // 131:0x82793..0x827BB
      return false;
    }
    let slot = dosSpellField(g, spell_idx, 'effect_lo');         // 131:0x827BE..0x827CF
    if (caster_player !== D._combat_attacker_player) slot += 1;  // 131:0x827D2..0x827DB
    if (spell_idx === 0x30) {                                    // 131:0x827DE
      portNotPorted('Counter Magic\'s store of the caller\'s DI (131:0x827E3..0x827ED)');
    }
    put(g.combat_enchantments, 'CE', 1, S + '0x827F9', slot);    // 131:0x827F2..0x827F9
    for (let i = 0; i < D._combat_total_unit_count; i++) {      // 131:0x827FD, 0x828D1..0x828DB
      const bu = g.BATTLE_UNIT[i];
      if (bu.status !== bus_Active) continue;                    // 131:0x82805..0x8281A
      let moves_matched = 0;                                     // 131:0x8281D
      let saved_moves = Battle_Unit_Moves2(g, i);                // 131:0x82822..0x8282B
      if (bu.movement_points === saved_moves) {                  // 131:0x8282E..0x82844
        moves_matched = 1;                                       // 131:0x82846
      } else {
        saved_moves = bu.movement_points;                        // 131:0x8284D..0x82860
      }
      BU_Construct(g, bu);                                       // 131:0x82876
      BU_Apply_Battlefield_Effects(g, bu);                       // 131:0x82890
      if (moves_matched === 1) {                                 // 131:0x82897..0x8289B
        put(bu, 'movement_points', Battle_Unit_Moves2(g, i), S + '0x828B6');
      } else {
        put(bu, 'movement_points', saved_moves, S + '0x828CD');
      }
    }
    return true;                                                 // 131:0x828E0 -> 0x82F61
  });

// Web's stores (`combat.c`, section F250.3): `Web_HP` 0x0C (`F250_MT_UNKNOWN_33_VALUE`) and
// `action` 4 (`F250_MT_UNKNOWN_54_VALUE`).
const DOS_WEB_HP = 0x0C;
const DOS_WEB_ACTION = 4;

// --- F250_MT_fragment_notation: the class-14 island -- combat.c, section F250.3 ---
// The resolver's class-14 body (131:0x82451..0x8262D) and its old-build tail, entered from the
// resolver's class table with DI the spell and SI the target. `F250_MT_fragment_notation` is the
// reconstruction's wrapper around this island and the class-1/15 one; the port enters it only at
// the class-14 entry, since the island's store and tail sites are annotated there. Returns
// whether the effect was stored.
const F250_MT_fragment_notation = portRoutine('F250_MT_fragment_notation',
  (g, spell_idx, target_idx) => {
    const S = 'F250_MT_fragment_notation@mom131:';
    const bu = g.BATTLE_UNIT[target_idx];
    let accepted = true;
    if ((bu.Attribs_1 & USA_IMMUNITY_MAGIC) && spell_idx !== SPELL_WEB) { // 131:0x8245E..0x82469
      accepted = false;                                          // 131:0x8246B
    } else {
      const realm = dosSpellField(g, spell_idx, 'magic_realm');
      if (realm === sbr_Chaos || realm === sbr_Death) {          // 131:0x8247B..0x82494
        // 131:0x82496..0x824A6 reads the resolver's merged word [bp-0xC], which 1.31 builds over
        // the battle record indexed by [bp-4] before [bp-4] is written (F313.D, *Additional
        // findings*).
        portNotPorted('the class-14 Chaos/Death guard (131:0x82496..0x824A6)');
      }
      if (realm === sbr_Sorcery && (bu.Attribs_1 & USA_IMMUNITY_ILLUSION)) { // 0x824B6..0x824D0
        accepted = false;                                        // 131:0x824D2
      }
    }
    if (!accepted) {
      dosOpaqueCall('131:0x8261B..0x82625');                     // 00E0:001A, 0318:0020, 0008:0503
      return false;                                              // 131:0x8262A -> 0x82F61
    }
    Spell_Resolve_Prefix(g, spell_idx);                          // 131:0x824D5..0x824EA
    put(bu, 'Combat_Effects', bu.Combat_Effects | dosSpellField(g, spell_idx, 'effect_lo'),
      S + '0x82520');                                            // 131:0x824FA..0x8251F
    if (spell_idx === SPELL_WEB) {                               // 131:0x82524..0x82527
      put(bu, 'Web_HP', DOS_WEB_HP, S + '0x82536');
      put(bu, 'action', DOS_WEB_ACTION, S + '0x82548');
      put(bu, 'movement_points', 0, S + '0x8255B');
    }
    dosOpaqueCall('131:0x82560..0x8256A');                       // 00E0:001A, 0318:0020, 0008:0503
    // The old-build tail (131:0x8256F..0x82619): byte +0x07 kept around the rebuild.
    let local_16 = Battle_Unit_Moves2(g, target_idx);          // 131:0x82570, 0x82576
    let local_18 = 0;                                            // 131:0x82579
    if (bu.movement_points === local_16) {                       // 131:0x8258B..0x82593
      local_18 = 1;                                              // 131:0x82595
    } else {
      local_16 = bu.movement_points;                             // 131:0x825A9..0x825AE
    }
    BU_Construct(g, bu);                                         // 131:0x825C3
    BU_Apply_Battlefield_Effects(g, bu);                         // 131:0x825DC
    if (local_18 === 1) {                                        // 131:0x825E3..0x825E7
      put(bu, 'movement_points', Battle_Unit_Moves2(g, target_idx), S + '0x825FF'); // 0x825EA
    } else {
      put(bu, 'movement_points', local_16, S + '0x82615');
    }
    return true;                                                 // 131:0x82619 -> 0x8262A
  });

// --- The Webbed control's destroyed web ---
// The control states that Web landed on the unit and that its web was destroyed in an earlier
// round, so only its remnants remain (user, 2026-10-06). A web a preparation pass breaks is left
// with `Web_HP` 0 (`FUN_6C5C7`, 131:0x6C956, 0x6C97B), and nothing clears `BUE_WEB`
// (F662.web.evidence.md, *What survives the web's destruction*). The rounds before the click are
// not simulated (CLAUDE.md, *Rulings*), so this states what the pass of a round after the break
// leaves: `Web_HP` 0, `action` 0 (131:0x6C6EE), and `movement_points` its `Battle_Unit_Moves2`
// store (131:0x6C6C7..0x6C6DD), which with `Web_HP` 0 takes its ordinary path.
const DOS_DESTROYED_WEB = 'control:Webbed (the web was destroyed in an earlier round)';
function dosStateDestroyedWeb(g, target_idx) {
  const bu = g.BATTLE_UNIT[target_idx];
  putStated(bu, 'Web_HP', 0, DOS_DESTROYED_WEB);
  putStated(bu, 'action', 0, DOS_DESTROYED_WEB);
  putStated(bu, 'movement_points', Battle_Unit_Moves2(g, target_idx), DOS_DESTROYED_WEB);
}

// --- Spell_Resistance_Modifier(spell_idx) -- combat.c, section F470 ---
// The per-record resistance modifier at 131:0x84DF8. Twenty independent tests, each storing
// its record's value; any other record returns 0. The MoM 1.31 values.
const DOS_SPELL_ADJUSTMENTS_131 = Object.freeze([
  [SPELL_SHATTER, 0],          // 131:0x84E00, 0x84E05
  [SPELL_WARP_CREATURE, -1],   // 131:0x84E07, 0x84E0C
  [SPELL_WEAKNESS, -2],        // 131:0x84E0F, 0x84E15
  [SPELL_BLACK_SLEEP, -2],     // 131:0x84E18, 0x84E1E
  [0xAC, -1],                  // 131:0x84E21, 0x84E27 Possession
  [0xBB, -1],                  // 131:0x84E2A, 0x84E30 Black Wind
  [0xA8, 1],                   // 131:0x84E33, Terror
  [0xB6, 1],                   // 131:0x84E3C, Wrack
  [0xC0, -5],                  // 131:0x84E45, Word of Death
  [0xC2, -2],                  // 131:0x84E4E, Death Spell
  [0xC7, 0],                   // 131:0x84E57, Death Wish
  [0x86, -4],                  // 131:0x84E5F, Dispel Evil
  [0x96, -2],                  // 131:0x84E68, Holy Word
  [0x16, 0],                   // 131:0x84E71, Petrify
  [SPELL_VERTIGO, 0],          // 131:0x84E78
  [0x40, -3],                  // 131:0x84E7F, Banish
  [0x2E, -4],                  // 131:0x84E87, Confusion
  [0x44, -5],                  // 131:0x84E8F, Stasis
  [0x49, -2],                  // 131:0x84E97, Creature Binding
  [0x4B, -3],                  // 131:0x84E9F, Great Unsummoning
]);
const Spell_Resistance_Modifier = portRoutine('Spell_Resistance_Modifier', (g, spell_idx) => {
  dosAssertBuild(g, 'Spell_Resistance_Modifier');
  let adjustment = 0;                                            // 131:0x84DFE
  for (const [record, value] of DOS_SPELL_ADJUSTMENTS_131) {
    if (spell_idx === record) adjustment = value;
  }
  return adjustment;                                             // 131:0x84EA7
});

// --- The class-13/16 island -- combat.c, sections A32, F322, F323 and F324 ---
// The resolver's shared island for classes 13 and 16 (both table words 0x1F26 -> 131:0x82256;
// F322, *Resolver join*). `A32_apply_class_16_effect` is its prefix, resistance check and store;
// on a failed check it runs the three calls at 131:0x8243F..0x82449 and exits (0x822AF), storing
// nothing. Returns whether the effect was stored.
const A32_apply_class_16_effect = portRoutine('A32_apply_class_16_effect',
  (g, spell_idx, target_idx, resistance_modifier) => {
    const target = g.BATTLE_UNIT[target_idx];
    Spell_Resolve_Prefix(g, spell_idx);                          // 131:0x82256..0x8226E
    const realm = dosSpellField(g, spell_idx, 'magic_realm');    // 131:0x8226E..0x8227F
    const margin = Combat_Resistance_Check(g, target, resistance_modifier, realm,
      dosCurseRoll());                                           // 131:0x82280..0x822A6
    if (!(margin > 0)) {                                         // 131:0x822A9..0x822AD
      dosOpaqueCall('131:0x8243F..0x82449');                     // 00E0:001A, 0318:0020, 0008:0503
      return false;
    }
    put(target, 'Combat_Effects', target.Combat_Effects | dosSpellField(g, spell_idx, 'effect_lo'),
      'A32_apply_class_16_effect@mom131:0x822E5');               // 131:0x822B2..0x822E5
    return true;
  });

// The common tail after a class-13/16 store (131:0x82384..0x8244E): the three calls, then the
// rebuild with byte +0x07 kept around it.
const F322_F323_after_successful_class13_common_tail = portRoutine(
  'F322_F323_after_successful_class13_common_tail', (g, target_idx) => {
    const S = 'F322_F323_after_successful_class13_common_tail@mom131:';
    const bu = g.BATTLE_UNIT[target_idx];
    dosOpaqueCall('131:0x82384..0x8238E');                       // 00E0:001A, 0318:0020, 0008:0503
    let saved_movement = Battle_Unit_Moves2(g, target_idx);      // 131:0x82393..0x8239A
    const was_at_full_movement = bu.movement_points === saved_movement; // 131:0x8239D..0x823BE
    if (!was_at_full_movement) saved_movement = bu.movement_points; // 131:0x823C0..0x823D2
    BU_Construct(g, bu);                                         // 131:0x823E7
    BU_Apply_Battlefield_Effects(g, bu);                         // 131:0x82400
    if (was_at_full_movement) {                                  // 131:0x82407..0x8240B
      put(bu, 'movement_points', Battle_Unit_Moves2(g, target_idx), S + '0x82423');
    } else {
      put(bu, 'movement_points', saved_movement, S + '0x82439');
    }
  });

// Black Sleep's stores before the common tail. The reconstruction names word +0x54 `status`; the
// record layout (F398) names it `action`, and `status` is byte +0x34 (`Reference docs/DOS reconstructed/F323.evidence.md`, *Result*,
// gives the raw offsets).
const F323_after_successful_black_sleep_store = portRoutine(
  'F323_after_successful_black_sleep_store', (g, target_idx) => {
    const S = 'F323_after_successful_black_sleep_store@mom131:';
    const bu = g.BATTLE_UNIT[target_idx];
    put(bu, 'action', 4, S + '0x8236C');                         // 131:0x8235F..0x8236C
    put(bu, 'movement_points', 0, S + '0x8237F');                // 131:0x82372..0x8237F
    F322_F323_after_successful_class13_common_tail(g, target_idx); // 131:0x82384..0x8244E
  });

// --- F471_Resolve_Class5 -- combat.c, section F471 (the Warp Creature arm: F250.3 warp) ---
// `F471_Resolve_Class5` is the resolver's class-5 case (131:0x82B84) as far as record
// 89 runs it: the prefix, the resistance check, the writer when the check's margin is above 0, and
// the rebuild with byte +0x07 kept around it, which runs either way (F471, *The resolver's class-5
// case*). `draw` is the writer's die (`Warp_Creature_Writer`). Returns whether the writer stored.
const F471_Resolve_Class5 = portRoutine('F471_Resolve_Class5',
  (g, spell_idx, target_idx, resistance_modifier, draw) => {
    const S = 'F471_Resolve_Class5@mom131:';
    const bu = g.BATTLE_UNIT[target_idx];
    if (spell_idx === 0x03 || spell_idx === 0x89 || spell_idx === 0xC3) { // 131:0x82B84..0x82B8F
      portNotPorted(`the resolver's class-5 case for record ${spell_idx} (131:0x82BAD)`);
    }
    Spell_Resolve_Prefix(g, spell_idx);                          // 131:0x82B95..0x82BAA
    if (spell_idx !== SPELL_WARP_CREATURE) {                     // 131:0x82BC0..0x82D5E
      portNotPorted(`the resolver's class-5 case for record ${spell_idx} (131:0x82BC0..0x82EFD)`);
    }
    const realm = dosSpellField(g, spell_idx, 'magic_realm');    // 131:0x82D61..0x82D72
    const margin = Combat_Resistance_Check(g, bu, resistance_modifier, realm,
      dosCurseRoll());                                           // 131:0x82D73..0x82D99
    let stored = false;
    if (margin > 0) {                                            // 131:0x82D9C..0x82DA0
      stored = Warp_Creature_Writer(g, target_idx, draw);        // 131:0x82DA2..0x82DA8
    }
    let moves = Battle_Unit_Moves2(g, target_idx);               // 131:0x82DA9..0x82DB0
    let full = 0;                                                // 131:0x82DB3
    if (bu.movement_points === moves) {                          // 131:0x82DB8..0x82DCD
      full = 1;                                                  // 131:0x82DCF
    } else {
      moves = bu.movement_points;                                // 131:0x82DD6..0x82DE8
    }
    BU_Construct(g, bu);                                         // 131:0x82DFD
    BU_Apply_Battlefield_Effects(g, bu);                         // 131:0x82E16
    if (full === 1) {                                            // 131:0x82E1D..0x82E21
      put(bu, 'movement_points', Battle_Unit_Moves2(g, target_idx), S + '0x82E39');
    } else {
      put(bu, 'movement_points', moves, S + '0x82E4F');
    }
    // Records 205, 47, 105, 1, 11, 82, 137 and 195 fail their tests (131:0x82E53..0x82EEA), and
    // the case ends at the resolver's exit (131:0x82EFD).
    return stored;
  });

// --- Warp_Creature_Writer(target_idx) -- combat.c, section F250.3 (warp) ---
// The Warp writer 0428:002A (131:0xAE020). 1.31 draws `Random(3)` (00B0:00D8 at 131:0xAE032)
// until it draws an outcome whose bit the unit does not carry, and stores that bit. The draw is
// the random-outcome Ruling's (CLAUDE.md, *Rulings*): `draw` is the outcome the request's control
// states, 1 Warped Attack, 2 Warped Defense, 3 Warped Resistance, assumed drawn. An outcome whose
// bit the unit already carries is one the loop can never store; the engine's own reroll refuses
// it, and so does the port, storing nothing. Returns whether the writer stored.
const Warp_Creature_Writer = portRoutine('Warp_Creature_Writer', (g, target_idx, draw) => {
  dosAssertBuild(g, 'Warp_Creature_Writer');
  const S = 'Warp_Creature_Writer@mom131:';
  const bu = g.BATTLE_UNIT[target_idx];
  const outcomes = {
    1: [BUE_WARPED_ATTACK, '0xAE08E'],                           // 131:0xAE03C..0xAE064
    2: [BUE_WARPED_DEFENSE, '0xAE0D2'],                          // 131:0xAE041..0xAE0A8
    3: [BUE_WARPED_RESIST, '0xAE115'],                           // 131:0xAE046..0xAE0EB
  };
  if (!(draw in outcomes)) {
    throw new Error(`Warp_Creature_Writer: the stated draw ${draw} is not a face of Random(3).`);
  }
  const [bit, site] = outcomes[draw];
  if (bu.Combat_Effects & bit) return false;                     // 131:0xAE066, 0xAE0AA, 0xAE0ED
  put(bu, 'Combat_Effects', bu.Combat_Effects | bit, S + site);
  return true;                                                   // 131:0xAE11B..0xAE125
});

// --- Spell_Resolve(spell_idx, target_idx, arg_0A, ...) -- combat.c, section F313.D ---
// The resolver 0378:0048 (131:0x81DBE): its prologue, class dispatch, the class-1 island (Haste's
// store and the enchantment store), the class-13/16 island, the class-14 island, the class-5 case for Warp Creature, the
// class-0x0A/0x15 case (F402) and the cast exit. `arg_0A` is the caster
// (`DOS_CASTER_WIZARD_BASE` plus a player). The other arguments are not taken: they feed the
// prefix's opaque animation or Counter Magic's store, which is not ported, and `arg_12` is
// `DOS_RESOLVER_ARG_12`. `draw` is the Warp writer's die, which the random-outcome Ruling states
// (`Warp_Creature_Writer`). Returns whether the effect was stored.
const Spell_Resolve = portRoutine('Spell_Resolve', (g, spell_idx, target_idx, arg_0A, draw) => {
  dosAssertBuild(g, 'Spell_Resolve');
  const S = 'Spell_Resolve@mom131:';
  if (arg_0A < DOS_CASTER_WIZARD_BASE) {                         // 131:0x81DCC..0x81DD0
    portNotPorted('a battle unit\'s cast (131:0x81DDA)');
  }
  // 131:0x81DD2: ctrl_idx = arg_0A - 0x14, which the prefix's arguments and the class-0x0A/0x15
  // store read.
  // 131:0x81DF0..0x81E4A: the merged enchantment words [bp-0xC]/[bp-0xE], which 1.31 builds over
  // the battle record indexed by [bp-4] before writing [bp-4] (F313.D). Only the class-14
  // Chaos/Death guard reads them, and the port halts there.
  const local_0A = Spell_Resistance_Modifier(g, spell_idx);      // 131:0x81E4D..0x81E54
  // 131:0x81E57..0x81E5B: a wizard's cast (arg_0A >= 0x13) skips the hero-item spell-save loop
  // (131:0x81E7C..0x81F2B), the one site that lowers [bp-0xA] before the dispatch (0x81F1F).
  const type = dosSpellField(g, spell_idx, 'type');              // 131:0x81F4C..0x81F5D
  const bu = g.BATTLE_UNIT[target_idx];
  let stored = false;
  if (type > 0x17) {                                             // 131:0x81F60..0x81F63
    // 131:0x81F65: the class is past the table, and the resolver goes to its exit.
  } else if (type === SPELL_CLASS_UNIT_ENCHANTMENT) {                   // table word 0x82F73 -> 0x8262D
    Spell_Resolve_Prefix(g, spell_idx);                          // 131:0x8262D..0x82642
    if (spell_idx === SPELL_HASTE_131) {                         // 131:0x82645..0x82648
      put(bu, 'Combat_Effects', bu.Combat_Effects | BUE_HASTE, S + '0x8266D'); // 0x82657, 0x8265B
    } else {
      // 131:0x82673..0x826B6: the record's mask words ORed into the battle record's enchantments.
      const mask = (dosSpellField(g, spell_idx, 'effect_lo')
        | (dosSpellField(g, spell_idx, 'effect_hi') << 16)) >>> 0;
      put(bu, 'enchantments', (bu.enchantments | mask) >>> 0, S + '0x82673');
    }
    dosOpaqueCall('131:0x826BA..0x826C4');                       // 00E0:001A, 0318:0020, 0008:0503
    let local_16 = Battle_Unit_Moves2(g, target_idx);          // 131:0x826C9
    let local_18 = ST_FALSE;                                     // 131:0x826D3
    if (bu.movement_points === local_16) {                       // 131:0x826E5
      local_18 = ST_TRUE;                                        // 131:0x826EF
    } else {
      local_16 = bu.movement_points;                             // 131:0x826F6
    }
    BU_Construct(g, bu);                                         // 131:0x8270B
    BU_Apply_Battlefield_Effects(g, bu);                         // 131:0x82724
    // 131:0x8273D clears the flag before its test at 0x82742, so the reload branch
    // (131:0x82748) never runs and the saved byte is written back: a game bug, kept.
    local_18 = ST_FALSE;
    if (local_18 !== ST_TRUE) put(bu, 'movement_points', local_16, S + '0x82764');
    stored = true;
  } else if (type === SPELL_CLASS_MENTAL_CURSE) {                // table slot 14 -> 0x82451
    stored = F250_MT_fragment_notation(g, spell_idx, target_idx);
  } else if (type === SPELL_CLASS_SPECIAL_CURSE
      || type === SPELL_CLASS_MUNDANE_CURSE) {                   // table slots 13, 16 -> 0x82256
    stored = A32_apply_class_16_effect(g, spell_idx, target_idx, local_0A);
    if (stored) {
      if (spell_idx === 0xAC || spell_idx === 0x49) {            // 131:0x822E9..0x822F2
        portNotPorted('the class-13/16 controller block (131:0x822F4..0x82353)');
      }
      if (spell_idx === SPELL_BLACK_SLEEP) {                     // 131:0x82359..0x8235D
        F323_after_successful_black_sleep_store(g, target_idx);
      } else {
        F322_F323_after_successful_class13_common_tail(g, target_idx);
      }
    }
  } else if (type === SPELL_CLASS_UNKNOWN_05) {                  // table slot 5 -> 0x82B84
    stored = F471_Resolve_Class5(g, spell_idx, target_idx, local_0A, draw);
  } else if (type === SPELL_CLASS_UNKNOWN_0A
      || type === SPELL_CLASS_UNKNOWN_15) {                      // table slots 10, 21 -> 0x8277B
    stored = F402_Resolve_Combat_Enchantment(g, spell_idx, arg_0A - DOS_CASTER_WIZARD_BASE);
  } else {
    portNotPorted(`the resolver's class ${type} island (131:0x81F6A)`);
  }
  dosOpaqueCall('131:0x82F61, 0x82F66');                         // 0318:0020, 0008:0503
  return stored;
});
