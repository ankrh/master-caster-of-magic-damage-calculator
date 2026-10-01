// --- The DOS unit-calculation routines, ported from `unitcalc.c` ---
//
// One function per routine of `Reference docs/DOS reconstructed/unitcalc.c`, with its name,
// arguments, control flow and call order. The first argument of every routine is `g`, the
// engine's global data: the record tables and DGROUP words the routine reads by address in the
// executable (`dos_records.js`). Every record write goes through `put` with the
// reconstruction's own address annotation for that statement.
//
// Only the MoM 1.31 arm of each routine is ported so far. `dosAssertBuild` halts on any other
// build rather than running 1.31's arm for it; a site where the reconstruction's `#if BUILD`
// selects between builds carries the 1.31 statement. The translation refuses hero cards until
// their remaining routines and starting-state inputs are executable. Hero equipment remains
// deferred, and an equipped slot halts where its unported item path would run.
// Movement is out of scope (CLAUDE.md, *Purpose and scope*): the
// movement stores these routines make are named at their sites and not made.

function dosAssertBuild(g, routine) {
  if (!g || g.build !== 'mom131') {
    throw new Error(`${routine}: only the MoM 1.31 arm is ported; the engine state states build `
      + `${JSON.stringify(g && g.build)}.`);
  }
}

// `unit_types[type]` as the read-only row record the translation stated.
function dosUnitType(g, type) {
  const row = g.unit_types[type];
  if (!row) throw new Error(`unit_types: no row ${type} in the stated table.`);
  return row;
}

// The per-owner template and the owned slot are distinct native records. A missing retained
// template or slot is never replaced with zero abilities, zero CastingSkill, or empty items.
// ENGINE-CLAIM[heroRecordOwnerType]
// PROVENANCE[heroRecordOwnerType]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:12:03ef08e5916a2ba160656134
function dosHeroRecord(g, owner, type) {
  const hero = g._HEROES2 && g._HEROES2[owner] && g._HEROES2[owner][type];
  if (!hero || hero.__layout !== DOS_LAYOUTS.s_HERO) {
    throw new Error(`_HEROES2: no stated hero record for player ${owner}, type ${type}.`);
  }
  return hero;
}

// ENGINE-CLAIM[heroOwnedSlotSelection]
// PROVENANCE[heroOwnedSlotSelection]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:5:26fec5d68950e111203f9328
function dosHeroSlot(g, unit) {
  const player = g.players[unit.owner_idx];
  const slot = player && player.Heroes && player.Heroes[unit.Hero_Slot];
  if (!slot || slot.__layout !== DOS_LAYOUTS.hero_slots) {
    throw new Error(`players[].Heroes: no stated slot ${unit.Hero_Slot} for player ${unit.owner_idx}.`);
  }
  return slot;
}

// --- Load_Battle_Unit(unit_idx, bu) -- unitcalc.c:1995 [D41] ---
const Load_Battle_Unit = portRoutine('Load_Battle_Unit', (g, unit_idx, bu) => {
  dosAssertBuild(g, 'Load_Battle_Unit');
  const unit = g._UNITS[unit_idx];
  // `_fmemcpy(bu, &unit_types[_UNITS[unit_idx].type].Melee, 0x24)`: the row's bytes from +0x02,
  // including the two-byte over-copy into Combat_Effects that the next store clears.
  // 131:0x8EAC1,0x8EAD5,0x8EAEA
  const base = unit.type * DOS_LAYOUTS.unit_types.stride + 2;
  for (const field of Object.values(DOS_LAYOUTS.BATTLE_UNIT.fields)) {
    if (field.offset + field.width * (field.count || 1) > BATTLE_UNIT_TYPE_COPY_BYTES) continue;
    put(bu, field.name, dosDecodeField(g.unit_types_bytes, base + field.offset, field),
      'Load_Battle_Unit@mom131:0x8EAEA');
  }
  put(bu, 'Combat_Effects', 0, 'Load_Battle_Unit@mom131:0x8EAF5');
  put(bu, 'melee_tohit', 0, 'Load_Battle_Unit@mom131:0x8EAFE');
  put(bu, 'ranged_tohit', 0, 'Load_Battle_Unit@mom131:0x8EB06');
  put(bu, 'tohit', 0, 'Load_Battle_Unit@mom131:0x8EB0E');
  put(bu, 'toblock', 0, 'Load_Battle_Unit@mom131:0x8EB16');
  put(bu, 'Weapon_Plus1', 0, 'Load_Battle_Unit@mom131:0x8EB1E');
  put(bu, 'melee_attack_attributes', 0, 'Load_Battle_Unit@mom131:0x8EB26');
  put(bu, 'ranged_attack_attributes', 0, 'Load_Battle_Unit@mom131:0x8EB2F');
  put(bu, 'item_enchantments', 0, 'Load_Battle_Unit@mom131:0x8EB3E');
  put(bu, 'Extra_Hits', 0, 'Load_Battle_Unit@mom131:0x8EB47');
  put(bu, 'unit_idx', unit_idx, 'Load_Battle_Unit@mom131:0x8EB4F');
  put(bu, 'Web_HP', 0, 'Load_Battle_Unit@mom131:0x8EB56');
  put(bu, 'Gold_Melee', 0, 'Load_Battle_Unit@mom131:0x8EB5E');
  put(bu, 'Gold_Ranged', 0, 'Load_Battle_Unit@mom131:0x8EB66');
  put(bu, 'Gold_Defense', 0, 'Load_Battle_Unit@mom131:0x8EB6E');
  put(bu, 'Gold_Resist', 0, 'Load_Battle_Unit@mom131:0x8EB76');
  put(bu, 'Gold_Hits', 0, 'Load_Battle_Unit@mom131:0x8EB7E');
  put(bu, 'Grey_Melee', 0, 'Load_Battle_Unit@mom131:0x8EB86');
  put(bu, 'Grey_Ranged', 0, 'Load_Battle_Unit@mom131:0x8EB8E');
  put(bu, 'Grey_Defense', 0, 'Load_Battle_Unit@mom131:0x8EB96');
  put(bu, 'Grey_Resist', 0, 'Load_Battle_Unit@mom131:0x8EB9E');
  put(bu, 'bufpi', BU_PICTURE_UNASSIGNED, 'Load_Battle_Unit@mom131:0x8EBA6');
  put(bu, 'status', bus_Active, 'Load_Battle_Unit@mom131:0x8EBAF');
  put(bu, 'controller_idx', unit.owner_idx, 'Load_Battle_Unit@mom131:0x8EBC7');
  for (let i = 0; i < BATTLE_DAMAGE_KIND_COUNT; ++i) {
    put(bu, 'damage', 0, 'Load_Battle_Unit@mom131:0x8EBCF', i);
  }
  put(bu, 'enchantments', 0, 'Load_Battle_Unit@mom131:0x8EBE8');
  put(bu, 'Suppression', 0, 'Load_Battle_Unit@mom131:0x8EBF1');
  put(bu, 'mana_max', 0, 'Load_Battle_Unit@mom131:0x8EBF9');
  put(bu, 'Item_Charges', 0, 'Load_Battle_Unit@mom131:0x8EC01');
  put(bu, 'target_battle_unit_idx', BU_TARGET_NONE, 'Load_Battle_Unit@mom131:0x8EC09');
  put(bu, 'Poison_Strength', 0, 'Load_Battle_Unit@mom131:0x8EC11');
  // 131:0x8EC16..0x8EC20: `bu->upkeep = Unit_Upkeep_0x961F3(unit_idx)`. The callee is not
  // reconstructed and nothing modelled reads upkeep, so this store is not made.
  if (bu.attack_attributes & ATT_POISON) {                     // 131:0x8EC27
    put(bu, 'Poison_Strength', bu.Spec_Att_Attrib, 'Load_Battle_Unit@mom131:0x8EC39');
    if (bu.ranged_type !== RAT_MULTIPLE_GAZE) {                // 131:0x8EC40
      put(bu, 'Spec_Att_Attrib', 0, 'Load_Battle_Unit@mom131:0x8EC4A');
    }
  }
  BU_Construct(g, bu);                                         // 131:0x8EC57
  put(bu, 'mana', bu.mana_max, 'Load_Battle_Unit@mom131:0x8EC66');
  put(bu, 'damage', unit.Damage, 'Load_Battle_Unit@mom131:0x8EC7D', 0);
  // Two signed divide idioms, `cbw / cwd / idiv bx`: C's truncating `/` and `%`.
  put(bu, 'front_figure_damage', unit.Damage % bu.hits, 'Load_Battle_Unit@mom131:0x8EC9F');
  put(bu, 'Cur_Figures', bu.Max_Figures - Math.trunc(unit.Damage / bu.hits),
    'Load_Battle_Unit@mom131:0x8ECD4');
  put(bu, 'Atk_FigLoss', 0, 'Load_Battle_Unit@mom131:0x8ECDB');
  put(bu, 'Confusion_State', 0, 'Load_Battle_Unit@mom131:0x8ECE4');
  put(bu, 'gibs', 0, 'Load_Battle_Unit@mom131:0x8ECEC');
  put(bu, 'Unknown_5A', 0, 'Load_Battle_Unit@mom131:0x8ECF5');
  put(bu, 'Unknown_5A', 0, 'Load_Battle_Unit@mom131:0x8ECFE');
  put(bu, 'Melee_Anim', 0, 'Load_Battle_Unit@mom131:0x8ED07');
  put(bu, 'outline_magic_realm', 0, 'Load_Battle_Unit@mom131:0x8ED10');
  put(bu, 'move_anim_ctr', 0, 'Load_Battle_Unit@mom131:0x8ED19');
  put(bu, 'Moving', 0, 'Load_Battle_Unit@mom131:0x8ED22');
  put(bu, 'action', 0, 'Load_Battle_Unit@mom131:0x8ED2B');
  put(bu, 'Always_Animate', 0, 'Load_Battle_Unit@mom131:0x8ED34');
  put(bu, 'Image_Effect', 0, 'Load_Battle_Unit@mom131:0x8ED3D');
  put(bu, 'Move_Bob', 0, 'Load_Battle_Unit@mom131:0x8ED46');
  // ENGINE-CLAIM[heroEmptyItemCharges]
  // PROVENANCE[heroEmptyItemCharges]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:28:2dd56ea47e0b7e9184477867
  if (unit.Hero_Slot > HERO_SLOT_NONE) {                       // 131:0x8ED5D
    // D41: the first equipped item supplies charges only for a signed item index > -1.
    // HeroSlot_Create_Unit_AC2B6 initializes each empty slot to -1 (F505, 131:0xAC396).
    if (dosHeroSlot(g, unit).Items[0] > ITEM_SLOT_EMPTY) {      // 131:0x8ED92..0x8ED97
      portNotPorted('Load_Battle_Unit\'s equipped-item charge read (131:0x8ED99..0x8EDF3)');
    }
  }
});

// --- BU_Construct(bu) -- unitcalc.c:2276 [R6.1b] ---
const BU_Construct = portRoutine('BU_Construct', (g, bu) => {
  dosAssertBuild(g, 'BU_Construct');
  const si = bu.unit_idx;                                      // 131:0x8EE05
  const unit = g._UNITS[si];
  const mutations = unit.mutations;                            // 131:0x8EE0C
  const type = dosUnitType(g, unit.type);
  put(bu, 'tohit', type.To_Hit, 'BU_Construct@mom131:0x8EE1F');
  put(bu, 'melee_tohit', 0, 'BU_Construct@mom131:0x8EE48');
  put(bu, 'ranged_tohit', 0, 'BU_Construct@mom131:0x8EE53');
  put(bu, 'toblock', 0, 'BU_Construct@mom131:0x8EE5B');
  put(bu, 'Gold_Melee', 0, 'BU_Construct@mom131:0x8EE63');
  put(bu, 'Gold_Ranged', 0, 'BU_Construct@mom131:0x8EE6B');
  put(bu, 'Gold_Defense', 0, 'BU_Construct@mom131:0x8EE73');
  put(bu, 'Gold_Resist', 0, 'BU_Construct@mom131:0x8EE7B');
  put(bu, 'Gold_Hits', 0, 'BU_Construct@mom131:0x8EE83');
  put(bu, 'Grey_Melee', 0, 'BU_Construct@mom131:0x8EE8B');
  put(bu, 'Grey_Ranged', 0, 'BU_Construct@mom131:0x8EE93');
  put(bu, 'Grey_Defense', 0, 'BU_Construct@mom131:0x8EE9B');
  put(bu, 'Grey_Resist', 0, 'BU_Construct@mom131:0x8EEA3');
  put(bu, 'resist', type.Resist, 'BU_Construct@mom131:0x8EEA8');
  put(bu, 'defense', type.Defense, 'BU_Construct@mom131:0x8EECC');
  put(bu, 'melee', type.Melee, 'BU_Construct@mom131:0x8EEF0');
  put(bu, 'ranged', type.Ranged, 'BU_Construct@mom131:0x8EF13');
  if (bu.Attribs_1 & USA_CASTER_40) put(bu, 'mana_max', 40, 'BU_Construct@mom131:0x8EF45');
  if (bu.Attribs_1 & USA_CASTER_20) put(bu, 'mana_max', 20, 'BU_Construct@mom131:0x8EF58');
  BU_Apply_Level_Bonus(g, si, bu);                             // 131:0x8EF66
  if (bu.Attribs_1 & USA_LUCKY) {                              // 131:0x8EF6F
    put(bu, 'tohit', bu.tohit + 1, 'BU_Construct@mom131:0x8EF7A');
    put(bu, 'toblock', bu.toblock + 1, 'BU_Construct@mom131:0x8EF8A');
    put(bu, 'resist', bu.resist + 1, 'BU_Construct@mom131:0x8EF9A');
    put(bu, 'Gold_Resist', bu.Gold_Resist + 1, 'BU_Construct@mom131:0x8EFAA');
  }
  // ENGINE-CLAIM[heroConstructorPrerequisites]
  // PROVENANCE[heroConstructorPrerequisites]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:7:7e3e0ac26de010a212e0acb5
  if (unit.Hero_Slot > HERO_SLOT_NONE) {                       // 131:0x8EFC3
    if (bu.Weapon_Plus1 === 0) put(bu, 'Weapon_Plus1', 1, 'BU_Construct@mom131:0x8EFD7');
    BU_Apply_Hero_Abilities(g, si, bu);                        // 131:0x8EFE5
    BU_Apply_Hero_Items(g, si, bu);                            // 131:0x8EFF3
  }
  let ench = (unit.enchantments | bu.item_enchantments) >>> 0; // 131:0x8F005
  const quality = unit.mutations & UM_WEAPON_QUALITY_MASK;     // 131:0x8F02A, re-read
  if (quality > 0) {                                           // 131:0x8F035
    if (bu.melee > 0) {                                        // 131:0x8F041
      put(bu, 'melee', bu.melee + quality - 1, 'BU_Construct@mom131:0x8F055');
      put(bu, 'Gold_Melee', bu.Gold_Melee + quality - 1, 'BU_Construct@mom131:0x8F067');
      put(bu, 'melee_tohit', bu.melee_tohit + 1, 'BU_Construct@mom131:0x8F077');
    }
    if (RAT_CLASS(bu.ranged_type) === RAT_CLASS_MISSILE        // 131:0x8F089
        || RAT_CLASS(bu.ranged_type) === RAT_CLASS_BOULDER     // 131:0x8F09C
        || bu.ranged_type === RAT_THROWN) {                    // 131:0x8F0A4
      put(bu, 'ranged', bu.ranged + quality - 1, 'BU_Construct@mom131:0x8F0BA');
      put(bu, 'Gold_Ranged', bu.Gold_Ranged + quality - 1, 'BU_Construct@mom131:0x8F0CD');
      put(bu, 'ranged_tohit', bu.ranged_tohit + 1, 'BU_Construct@mom131:0x8F0DD');
    }
    put(bu, 'defense', bu.defense + quality - 1, 'BU_Construct@mom131:0x8F0F0');
    put(bu, 'Gold_Defense', bu.Gold_Defense + quality - 1, 'BU_Construct@mom131:0x8F103');
    put(bu, 'Weapon_Plus1', quality + 1, 'BU_Construct@mom131:0x8F10F');
  }
  // Chaos Surge. The loop's read carries no player term: every iteration reads player 0's byte
// (DS:0xA356, `unitcalc.c`, `BU_Construct`, 131:0x8F11C), so any positive count of players
// leaves the flag at that one byte's answer.
  let chaos_flag = 0;                                          // 131:0x8F113
  for (let di = 0; di < g.DGROUP.num_players; di++) {          // 131:0x8F118..0x8F12D
    if (g.players[PLAYER0_CHAOS_SURGE_PLAYER].Globals[OE_CHAOS_SURGE] > 0) {  // 131:0x8F11C
      chaos_flag = 1;                                          // 131:0x8F123
    }
  }
  if (chaos_flag === 1 && bu.race === rt_Chaos) {              // 131:0x8F12F, 0x8F138
    if (bu.ranged > 0) {                                       // 131:0x8F142
      put(bu, 'ranged', bu.ranged + 2, 'BU_Construct@mom131:0x8F155');
      put(bu, 'Gold_Ranged', bu.Gold_Ranged + 2, 'BU_Construct@mom131:0x8F165');
    }
    if (bu.melee > 0) {                                        // 131:0x8F16C
      put(bu, 'melee', bu.melee + 2, 'BU_Construct@mom131:0x8F17D');
      put(bu, 'Gold_Melee', bu.Gold_Melee + 2, 'BU_Construct@mom131:0x8F18C');
    }
  }
  // Holy Arms / Holy Weapon, inline in 1.31. `players[].holy_arms` is `Globals[0x13]`
// (DS 0x9ECA + 0x495, `Reference docs/DOS reconstructed/F398.records.evidence.md`, *Player record*).
  let grant = false;
  if (g.players[unit.owner_idx].Globals[OE_HOLY_ARMS] > 0      // 131:0x8F1A8
      && !(bu.Abilities & UA_FANTASTIC)                        // 131:0x8F1B2
      && !(mutations & UM_UNDEAD)) {                           // 131:0x8F1BA
    grant = true;                                              // 131:0x8F1D0
  } else if (ench & UE_HOLY_WEAPON) {                          // 131:0x8F1C9
    grant = true;
  }
  if (grant) {
    put(bu, 'enchantments', (bu.enchantments | UE_HOLY_WEAPON) >>> 0,
      'BU_Construct@mom131:0x8F1E8');
    put(bu, 'melee_tohit', bu.melee_tohit + 1, 'BU_Construct@mom131:0x8F1EF');
    if (bu.ranged_type === RAT_THROWN                          // 131:0x8F1FF
        || RAT_CLASS(bu.ranged_type) === RAT_CLASS_BOULDER     // 131:0x8F214
        || RAT_CLASS(bu.ranged_type) === RAT_CLASS_MISSILE) {  // 131:0x8F227
      put(bu, 'ranged_tohit', bu.ranged_tohit + 1, 'BU_Construct@mom131:0x8F22F');
    }
    if (bu.Weapon_Plus1 === 0) put(bu, 'Weapon_Plus1', 1, 'BU_Construct@mom131:0x8F249');
  }
  if ((bu.Abilities & UA_FANTASTIC) || bu.race >= rt_Generic) { // 131:0x8F251, 0x8F25C
    if (bu.Weapon_Plus1 === 0) put(bu, 'Weapon_Plus1', 1, 'BU_Construct@mom131:0x8F270');
  }
  if (bu.Abilities & UA_NONCORPOREAL) {                        // 131:0x8F278
    put(bu, 'Move_Flags', bu.Move_Flags | MV_SWIMMING, 'BU_Construct@mom131:0x8F28C');
  }
  BU_Apply_Specials(g, bu, ench, mutations);                   // 131:0x8F2A2
  // 131:0x8F2A9..0x8F2B2: `bu->movement_points = Unit_Moves2(si)`, and 131:0x8F2C2..0x8F2F8,
  // the merged-enchantment recompute feeding Flight's `movement_points = 6`. Movement is out of
  // scope; neither store is made.
  put(bu, 'hits', BU_HitPoints(g, si), 'BU_Construct@mom131:0x8F306');
});

// --- BU_Apply_Level_Bonus(unit_idx, bu) -- unitcalc.c:2756 [R6.1f] ---
const BU_Apply_Level_Bonus = portRoutine('BU_Apply_Level_Bonus', (g, unit_idx, bu) => {
  dosAssertBuild(g, 'BU_Apply_Level_Bonus');
  const di = unit_idx;                                         // 131:0x8F886
  const unit = g._UNITS[di];
  let si = unit.Level;                                         // 131:0x8F889..0x8F899
  if ((unit.enchantments & UE_HEROISM) || (bu.enchantments & UE_HEROISM)) { // 131:0x8F8A8..0x8F8C8
    if (si < 3) si = 3;                                        // 131:0x8F8CF, 0x8F8D4
  }
  const inc = (field, site) => put(bu, field, bu[field] + 1, site);
  if (unit.Hero_Slot > HERO_SLOT_NONE) {                       // 131:0x8F8D7..0x8F8E8
    if (si > 0) {
      inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8F8F4');
      if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8F905');
      if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8F915');
      inc('defense', 'BU_Apply_Level_Bonus@mom131:0x8F91B');
    }
    if (si > 1) {
      inc('tohit', 'BU_Apply_Level_Bonus@mom131:0x8F927');
      inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8F92E');
      if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8F93F');
      if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8F94F');
    }
    if (si > 2) {
      inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8F95A');
      if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8F96B');
      if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8F97B');
      inc('defense', 'BU_Apply_Level_Bonus@mom131:0x8F981');
    }
    if (si > 3) {
      inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8F98D');
      if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8F99E');
      if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8F9AE');
    }
    if (si > 4) {
      inc('tohit', 'BU_Apply_Level_Bonus@mom131:0x8F9B9');
      inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8F9C0');
      if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8F9D1');
      if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8F9E1');
      inc('defense', 'BU_Apply_Level_Bonus@mom131:0x8F9E7');
    }
    if (si > 5) {
      inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8F9F3');
      if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8FA04');
      if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8FA14');
    }
    if (si > 6) {
      inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8FA1F');
      if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8FA30');
      if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8FA40');
      inc('defense', 'BU_Apply_Level_Bonus@mom131:0x8FA46');
    }
    if (si > 7) {
      inc('tohit', 'BU_Apply_Level_Bonus@mom131:0x8FA52');
      inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8FA59');
      if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8FA6A');
      if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8FA7A');
    }
    return;                                                    // 131:0x8FA7D jmp 0x8FB3E
  }
  // The normal ladder. 131:0x8FA80
  if (si > 0) {
    inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8FA87');
    if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8FA98');
    if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8FAA8');
  }
  if (si > 1) {
    inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8FAB3');
    inc('defense', 'BU_Apply_Level_Bonus@mom131:0x8FABA');
  }
  if (si > 2) {
    inc('tohit', 'BU_Apply_Level_Bonus@mom131:0x8FAC6');
    inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8FACD');
    if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8FADE');
    if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8FAEE');
  }
  if (si > 3) {
    inc('tohit', 'BU_Apply_Level_Bonus@mom131:0x8FAF9');
    inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8FB00');
    inc('defense', 'BU_Apply_Level_Bonus@mom131:0x8FB07');
  }
  if (si > 4) {
    inc('tohit', 'BU_Apply_Level_Bonus@mom131:0x8FB13');
    inc('resist', 'BU_Apply_Level_Bonus@mom131:0x8FB1A');
    if (bu.ranged > 0) inc('ranged', 'BU_Apply_Level_Bonus@mom131:0x8FB2B');
    if (bu.melee > 0) inc('melee', 'BU_Apply_Level_Bonus@mom131:0x8FB3B');
  }
});

// --- BU_Apply_Specials(bu, ench, mut) -- unitcalc.c:732 [R6.1a] ---
const BU_Apply_Specials = portRoutine('BU_Apply_Specials', (g, bu, ench, mut) => {
  dosAssertBuild(g, 'BU_Apply_Specials');
  const add = (field, amount, site) => put(bu, field, bu[field] + amount, site);
  const or = (field, bits, site) => put(bu, field, (bu[field] | bits) >>> 0, site);
  if (ench & UE_WATER_WALKING) or('Move_Flags', MV_SWIMMING, 'BU_Apply_Specials@mom131:0x8F32F');
  if (ench & UE_TRUE_SIGHT) or('Attribs_1', USA_IMMUNITY_ILLUSION, 'BU_Apply_Specials@mom131:0x8F34F');
  if (ench & UE_INVULNERABILITY) or('Attribs_1', USA_IMMUNITY_WEAPON, 'BU_Apply_Specials@mom131:0x8F370');
  if (ench & UE_FLIGHT) or('Move_Flags', MV_FLYING, 'BU_Apply_Specials@mom131:0x8F391');
  if (ench & UE_WRAITH_FORM) {                                 // 131:0x8F39A
    or('Abilities', UA_NONCORPOREAL, 'BU_Apply_Specials@mom131:0x8F3B1');
    or('Attribs_1', USA_IMMUNITY_WEAPON, 'BU_Apply_Specials@mom131:0x8F3C2');
    or('Move_Flags', MV_SWIMMING, 'BU_Apply_Specials@mom131:0x8F3D3');
  }
  if (mut & UM_UNDEAD) {                                       // 131:0x8F3DC
    put(bu, 'race', rt_Death, 'BU_Apply_Specials@mom131:0x8F3E4');
    or('Abilities', UA_FANTASTIC, 'BU_Apply_Specials@mom131:0x8F3F0');
  }
  if (ench & UE_BLACK_CHANNELS) {                              // 131:0x8F3FA
    if (bu.melee > 0) {                                        // 131:0x8F410
      add('melee', 2, 'BU_Apply_Specials@mom131:0x8F41C');
      add('Gold_Melee', 2, 'BU_Apply_Specials@mom131:0x8F42B');
    }
    if (bu.ranged_type !== RAT_NONE) {                         // 131:0x8F437
      add('ranged', 1, 'BU_Apply_Specials@mom131:0x8F445');
      add('Gold_Ranged', 1, 'BU_Apply_Specials@mom131:0x8F455');
    }
    add('defense', 1, 'BU_Apply_Specials@mom131:0x8F465');
    add('Gold_Defense', 1, 'BU_Apply_Specials@mom131:0x8F475');
    add('resist', 1, 'BU_Apply_Specials@mom131:0x8F485');
    add('Gold_Resist', 1, 'BU_Apply_Specials@mom131:0x8F495');
    put(bu, 'race', rt_Death, 'BU_Apply_Specials@mom131:0x8F4A1');
    or('Abilities', UA_FANTASTIC, 'BU_Apply_Specials@mom131:0x8F4AD');
    or('Attribs_1', USA_IMMUNITY_ILLUSION | USA_IMMUNITY_COLD | USA_IMMUNITY_POISON,
      'BU_Apply_Specials@mom131:0x8F4BE');
  }
  if (ench & UE_IRON_SKIN) {                                   // 131:0x8F4C8
    add('defense', 5, 'BU_Apply_Specials@mom131:0x8F4E0');
    add('Gold_Defense', 5, 'BU_Apply_Specials@mom131:0x8F4F0');
  } else if (ench & UE_STONE_SKIN) {                           // 131:0x8F4FB
    add('defense', 1, 'BU_Apply_Specials@mom131:0x8F513');
    add('Gold_Defense', 1, 'BU_Apply_Specials@mom131:0x8F523');
  }
  if (ench & UE_GUARDIAN_WIND) or('Attribs_1', USA_IMMUNITY_MISSILES, 'BU_Apply_Specials@mom131:0x8F543');
  if (ench & UE_MAGIC_IMMUNITY) or('Attribs_1', USA_IMMUNITY_MAGIC, 'BU_Apply_Specials@mom131:0x8F564');
  if (ench & UE_FLAME_BLADE) {                                 // 131:0x8F56E
    if (bu.melee > 0) {                                        // 131:0x8F581
      add('melee', 2, 'BU_Apply_Specials@mom131:0x8F58D');
      add('Gold_Melee', 2, 'BU_Apply_Specials@mom131:0x8F59C');
    }
    if (bu.ranged_type === RAT_THROWN                          // 131:0x8F5A8
        || RAT_CLASS(bu.ranged_type) === RAT_CLASS_MISSILE) {  // 131:0x8F5B2
      add('ranged', 2, 'BU_Apply_Specials@mom131:0x8F5C9');
      add('Gold_Ranged', 2, 'BU_Apply_Specials@mom131:0x8F5D9');
    }
    if (bu.Weapon_Plus1 === 0) put(bu, 'Weapon_Plus1', 1, 'BU_Apply_Specials@mom131:0x8F5EF');
  }
  if (ench & UE_GIANT_STRENGTH) {                              // 131:0x8F5F4
    if (bu.melee > 0) {                                        // 131:0x8F607
      add('melee', 1, 'BU_Apply_Specials@mom131:0x8F613');
      add('Gold_Melee', 1, 'BU_Apply_Specials@mom131:0x8F622');
    }
    if (bu.ranged_type === RAT_THROWN) {                       // 131:0x8F62E
      add('ranged', 1, 'BU_Apply_Specials@mom131:0x8F63C');
      add('Gold_Ranged', 1, 'BU_Apply_Specials@mom131:0x8F64C');
    }
  }
  if (ench & UE_IMMOLATION) or('Attribs_2', USA2_IMMOLATION, 'BU_Apply_Specials@mom131:0x8F66C');
  if (ench & UE_ELDRITCH_WEAPON) {                             // 131:0x8F675
    or('melee_attack_attributes', ATT_ELDRITCH_WEAPON, 'BU_Apply_Specials@mom131:0x8F68C');
    if (RAT_CLASS(bu.ranged_type) === RAT_CLASS_MISSILE        // 131:0x8F699
        || bu.ranged_type === RAT_THROWN) {                    // 131:0x8F6AC
      or('ranged_attack_attributes', ATT_ELDRITCH_WEAPON, 'BU_Apply_Specials@mom131:0x8F6BA');
    }
    if (bu.Weapon_Plus1 === 0) put(bu, 'Weapon_Plus1', 1, 'BU_Apply_Specials@mom131:0x8F6D1');
  }
  if (mut & UM_CHAOS_CHANNELS_ARMOR) {                         // 131:0x8F6D6
    add('defense', 3, 'BU_Apply_Specials@mom131:0x8F6E2');
    add('Gold_Defense', 3, 'BU_Apply_Specials@mom131:0x8F6F2');
    put(bu, 'race', rt_Chaos, 'BU_Apply_Specials@mom131:0x8F6FE');
  }
  if (mut & UM_CHAOS_CHANNELS_WINGS) {                         // 131:0x8F703
    or('Move_Flags', MV_FLYING, 'BU_Apply_Specials@mom131:0x8F70F');
    put(bu, 'race', rt_Chaos, 'BU_Apply_Specials@mom131:0x8F71B');
  }
  if (mut & UM_CHAOS_CHANNELS_BREATH) {                        // 131:0x8F720
    put(bu, 'ranged', 2, 'BU_Apply_Specials@mom131:0x8F728');
    put(bu, 'ranged_type', RAT_FIRE_BREATH, 'BU_Apply_Specials@mom131:0x8F730');
    put(bu, 'race', rt_Chaos, 'BU_Apply_Specials@mom131:0x8F738');
  }
  if (ench & UE_LION_HEART) {                                  // 131:0x8F73D
    if (bu.melee > 0) {                                        // 131:0x8F753
      add('melee', 3, 'BU_Apply_Specials@mom131:0x8F75F');
      add('Gold_Melee', 3, 'BU_Apply_Specials@mom131:0x8F76E');
    }
    if (RAT_CLASS(bu.ranged_type) === RAT_CLASS_MISSILE        // 131:0x8F77A
        || RAT_CLASS(bu.ranged_type) === RAT_CLASS_BOULDER     // 131:0x8F78D
        || bu.ranged_type === RAT_THROWN) {                    // 131:0x8F7A0
      add('ranged', 3, 'BU_Apply_Specials@mom131:0x8F7AE');
      add('Gold_Ranged', 3, 'BU_Apply_Specials@mom131:0x8F7BE');
    }
    add('resist', 3, 'BU_Apply_Specials@mom131:0x8F7CE');
    add('Gold_Resist', 3, 'BU_Apply_Specials@mom131:0x8F7DE');
  }
  if (ench & UE_HOLY_ARMOR) {                                  // 131:0x8F7E7
    add('defense', 2, 'BU_Apply_Specials@mom131:0x8F7FE');
    add('Gold_Defense', 2, 'BU_Apply_Specials@mom131:0x8F80E');
  }
  if (bu.race === rt_Death) {                                  // 131:0x8F817
    or('Attribs_1', USA_IMMUNITY_DEATH, 'BU_Apply_Specials@mom131:0x8F828');
  }
  if (ench & UE_BERSERK) {                                     // 131:0x8F832
    if (bu.melee > 0) {                                        // 131:0x8F845
      add('Gold_Melee', bu.melee, 'BU_Apply_Specials@mom131:0x8F856');
      put(bu, 'melee', bu.melee << 1, 'BU_Apply_Specials@mom131:0x8F860');
    }
    put(bu, 'Grey_Defense', bu.defense, 'BU_Apply_Specials@mom131:0x8F872');
    put(bu, 'defense', -20, 'BU_Apply_Specials@mom131:0x8F879');
  }
});

// --- BU_Apply_Hero_Abilities(unit_idx, bu) -- unitcalc.c [R6.1f] ---
// ENGINE-CLAIM[heroTemplateAbilities]
// PROVENANCE[heroTemplateAbilities]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:19:a83a69595e12e8ead794af5f | Reference docs/DOS reconstructed/unitcalc.c@span:29:d668ec3b5679aa3975f5a496 | Reference docs/DOS reconstructed/unitcalc.c@span:16:051c05a8b71da49f707a6702 | Reference docs/DOS reconstructed/unitcalc.c@span:21:28e86a1fcb3997ce6456fea4 | Reference docs/DOS reconstructed/unitcalc.c@span:26:bdd5381b7eb0e71abd8e68ca | Reference docs/DOS reconstructed/unitcalc.c@span:36:97f80c7d68f359ed5a8d030d | Reference docs/DOS reconstructed/unitcalc.c@span:22:c19db6c807806a57198a556d | Reference docs/DOS reconstructed/unitcalc.c@span:27:bbf75e252540096b897ea713
const BU_Apply_Hero_Abilities = portRoutine('BU_Apply_Hero_Abilities', (g, unit_idx, bu) => {
  dosAssertBuild(g, 'BU_Apply_Hero_Abilities');
  const unit = g._UNITS[unit_idx];                             // 131:0x8FB47..0x8FB6E
  const hero = dosHeroRecord(g, unit.owner_idx, unit.type);
  const S = 'BU_Apply_Hero_Abilities@mom131:';
  const add = (field, amount, address) => put(bu, field, bu[field] + amount, S + address);
  if ((hero.abilities & HA_NOBLE) || g.players[unit.owner_idx].famous > 0) { // 131:0x8FB83..0x8FBA3
    put(bu, 'upkeep', 0, S + '0x8FBA8');
  }
  if (hero.abilities & HA_AGILITY) {                           // 131:0x8FBC0..0x8FBD0
    add('defense', (unit.Level & 0xFF) + 1, '0x8FBEF');
  }
  if (hero.abilities & HA_SUPER_AGILITY) {                     // 131:0x8FC06..0x8FC16
    add('defense', Math.trunc(((unit.Level + 1) * 3) / 2), '0x8FC41');
  }
  if (hero.abilities & HA_BLADEMASTER) {                       // 131:0x8FC58..0x8FC68
    add('tohit', Math.trunc((unit.Level + 1) / 2), '0x8FC8E');
  }
  if (hero.abilities & HA_SUPER_BLADEMASTER) {                 // 131:0x8FCA5..0x8FCB6
    add('tohit', Math.trunc(((unit.Level + 1) * 3) / 4), '0x8FCE2');
  }
  if (hero.abilities & HA_MIGHT) {                            // 131:0x8FCF9..0x8FD0A
    add('melee', (unit.Level & 0xFF) + 1, '0x8FD28');
  }
  if (hero.abilities & HA_SUPER_MIGHT) {                      // 131:0x8FD3E..0x8FD4E
    add('melee', Math.trunc(((unit.Level + 1) * 3) / 2), '0x8FD78');
  }
  if ((hero.abilities & HA_ARCANE_POWER)                      // 131:0x8FD8E..0x8FD9E
      && RAT_CLASS(bu.ranged_type) === RAT_CLASS_MAGIC) {     // 131:0x8FDA3..0x8FDB1
    add('ranged', (unit.Level & 0xFF) + 1, '0x8FDD0');
  }
  if ((hero.abilities & HA_SUPER_ARCANE_POWER)                // 131:0x8FDE7..0x8FDF7
      && RAT_CLASS(bu.ranged_type) === RAT_CLASS_MAGIC) {     // 131:0x8FDFC..0x8FE0A
    add('ranged', Math.trunc(((unit.Level + 1) * 3) / 2), '0x8FE35');
  }
  if (hero.CastingSkill > 0) {                               // 131:0x8FE4C..0x8FE51
    let v = (hero.CastingSkill + 1) * (unit.Level + 1);       // 131:0x8FE66..0x8FE83
    v = (v * 5 << 16) >> 16;                                // 131:0x8FE85..0x8FE88, AX of IMUL
    put(bu, 'mana_max', Math.trunc(v / 2), S + '0x8FE92');    // 131:0x8FE8A..0x8FE8D
  } else {
    put(bu, 'mana_max', 0, S + '0x8FE9B');
  }
  if (hero.abilities & HA_LUCKY) {                           // 131:0x8FEB3..0x8FEC3
    add('tohit', 1, '0x8FED1');
    add('toblock', 1, '0x8FEE1');
    add('resist', 1, '0x8FEF1');
    add('Gold_Resist', 1, '0x8FF01');
  }
});

// --- BU_Apply_Hero_Items(si, bu) -- unitcalc.c [R6.1e]; empty equipment only ---
// ENGINE-CLAIM[heroEmptyEquipment]
// PROVENANCE[heroEmptyEquipment]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:16:fea173071e26e5a795688488
const BU_Apply_Hero_Items = portRoutine('BU_Apply_Hero_Items', (g, si, bu) => {
  dosAssertBuild(g, 'BU_Apply_Hero_Items');
  put(bu, 'item_enchantments', 0, 'BU_Apply_Hero_Items@mom131:0x8DBDB');
  put(bu, 'melee_attack_attributes', 0, 'BU_Apply_Hero_Items@mom131:0x8DBEA');
  put(bu, 'ranged_attack_attributes', 0, 'BU_Apply_Hero_Items@mom131:0x8DBF3');
  const unit = g._UNITS[si];
  if (unit.Hero_Slot === HERO_SLOT_NONE) return 0;            // 131:0x8DC23..0x8DC2D
  for (let i = 0; i < HERO_ITEM_SLOTS; i++) {                 // 131:0x8DC3A..0x8E013
    if (dosHeroSlot(g, unit).Items[i] === ITEM_SLOT_EMPTY) continue; // 131:0x8DC59..0x8DC60
    portNotPorted('BU_Apply_Hero_Items\'s equipped-item path (131:0x8DC63..0x8E00A)');
  }
  return bu.item_enchantments;                                // 131:0x8E013..0x8E030
});

// --- BU_HitPoints(si) -- unitcalc.c:1518 [R6.1e]; 1.31 returns hits in AX alone ---
const BU_HitPoints = portRoutine('BU_HitPoints', (g, si) => {
  dosAssertBuild(g, 'BU_HitPoints');
  const unit = g._UNITS[si];
  let level = unit.Level;                                      // 0x8E67D
  if ((unit.enchantments & UE_HEROISM) && level < 3) level = 3; // 0x8E6A2..0x8E6AA
  let hits = dosUnitType(g, unit.type).Hits;                   // 131:0x8E6BC..0x8E6CE
  if (unit.enchantments & UE_BLACK_CHANNELS) hits++;           // 0x8E6ED, 0x8E6EF
  if (unit.enchantments & UE_LION_HEART) hits += 3;            // 0x8E70D, 0x8E70F
  // ENGINE-CLAIM[heroHitPointPrerequisites]
  // PROVENANCE[heroHitPointPrerequisites]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:32:ebcd29d76ec0b293688684af
  if (unit.Hero_Slot > HERO_SLOT_NONE) {                       // 0x8E724
    if (level > 0) hits++;                                    // 131:0x8E729..0x8E72F
    if (dosHeroRecord(g, unit.owner_idx, unit.type).abilities & HA_CONSTITUTION) {
      hits += level + 1;                                      // 131:0x8E730..0x8E77F
    }
    if (dosHeroRecord(g, unit.owner_idx, unit.type).abilities & HA_SUPER_CONSTITUTION) {
      hits += Math.trunc(((level + 1) * 3) / 2);              // 131:0x8E781..0x8E7DA
    }
    if (level > 1) hits++;                                    // 131:0x8E7DC..0x8E7E2
    if (level > 3) hits++;                                    // 131:0x8E7E3..0x8E7E9
  }
  if (level > 2) hits++;                                       // 0x8E7EE
  if (level > 4) hits++;                                       // 0x8E7F5
  if (level > 5) hits++;                                       // 0x8E7FC
  if (level > 6) hits++;                                       // 0x8E803
  if (level > 7) hits++;                                       // 0x8E80A
  if (g.players[unit.owner_idx].Globals[OE_CHARM_OF_LIFE] > 0) { // 131:0x8E82B
    let bonus = Math.trunc(hits / 4);                          // signed idiv 0x8E82D..0x8E835
    if (bonus < 1) bonus = 1;                                  // 0x8E83C, 0x8E83E
    hits += bonus;                                             // 0x8E843
  }
  return hits;                                                 // AX=DI 0x8E846
});

// --- BU_Apply_Battlefield_Effects(bu) -- unitcalc.c:3318 [R6.1c/R6.1d] ---
const BU_Apply_Battlefield_Effects = portRoutine('BU_Apply_Battlefield_Effects', (g, bu) => {
  dosAssertBuild(g, 'BU_Apply_Battlefield_Effects');
  const S = 'BU_Apply_Battlefield_Effects@mom131:';
  const add = (field, amount, address) => put(bu, field, bu[field] + amount, S + address);
  const D = g.DGROUP;
  const CE = g.combat_enchantments.CE;
  const si = bu.unit_idx;                                      // 131:0x8FF11
  let node_match = 0;                                          // 131:0x8FF1B
  if (D._combat_node_type === CMB_NODE_SORCERY && bu.race === rt_Sorcery) {       // 131:0x8FF20, 0x8FF2A
    node_match = 1;                                            // 131:0x8FF31
  } else if (D._combat_node_type === CMB_NODE_CHAOS && bu.race === rt_Chaos) {    // 131:0x8FF38, 0x8FF42
    node_match = 1;                                            // 131:0x8FF49
  } else if (D._combat_node_type === CMB_NODE_NATURE && bu.race === rt_Nature) {  // 131:0x8FF50, 0x8FF5A
    node_match = 1;                                            // 131:0x8FF61
  }
  if (node_match !== 0) {                                      // 131:0x8FF66
    add('melee', 2, '0x8FF6F');
    add('Gold_Melee', 2, '0x8FF7D');
    if (bu.ranged > 0) {                                       // 131:0x8FF8D
      add('ranged', 2, '0x8FF97');
      add('Gold_Ranged', 2, '0x8FFA7');
    }
    add('resist', 2, '0x8FFB7');
    add('Gold_Resist', 2, '0x8FFC7');
    add('defense', 2, '0x8FFD7');
    add('Gold_Defense', 2, '0x8FFE7');
  }
  const controller = bu.controller_idx;
  // The three per-side arrays are read as their low byte, `(int8_t)` at every site.
  const lowByte = value => ((value & 0xFF) >= 0x80 ? (value & 0xFF) - 0x100 : value & 0xFF);
  if (bu.melee > 0 && bu.race < RACE_FIRST_FANTASTIC) {        // 131:0x8FFF7
    add('melee', lowByte(g.leadership_bonus.value[controller]), '0x9000A');
    add('Gold_Melee', lowByte(g.leadership_bonus.value[controller]), '0x9002B');
  }
  if (bu.ranged > 0 && bu.race < RACE_FIRST_FANTASTIC
      && RAT_CLASS(bu.ranged_type) !== RAT_CLASS_MAGIC) {      // 131:0x9004E
    add('ranged', Math.trunc(g.leadership_bonus.value[controller] / 2), '0x90075');
    add('Gold_Ranged', Math.trunc(g.leadership_bonus.value[controller] / 2), '0x9009D');
  }
  if (bu.melee > 0) {                                          // 131:0x900C5
    add('melee', lowByte(g.holy_bonus.value[controller]), '0x900CE');
    add('Gold_Melee', lowByte(g.holy_bonus.value[controller]), '0x900EF');
  }
  add('resist', lowByte(g.resistance_to_all.value[controller]), '0x90112');
  add('Gold_Resist', lowByte(g.resistance_to_all.value[controller]), '0x90135');
  add('defense', lowByte(g.holy_bonus.value[controller]), '0x90158');
  add('Gold_Defense', lowByte(g.holy_bonus.value[controller]), '0x9017B');
  // ENGINE-CLAIM[heroEmptyItemHaste]
  // PROVENANCE[heroEmptyItemHaste]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:14:82b9be13eb9bd65c6d25e9d2
  if (g._UNITS[si].Hero_Slot > HERO_SLOT_NONE) {               // 131:0x9019E
    for (let i = 0; i < HERO_ITEM_SLOTS; i++) {                // 131:0x901B5..0x90234
      if (dosHeroSlot(g, g._UNITS[si]).Items[i] > ITEM_SLOT_EMPTY) { // 131:0x901B9..0x901F8
        portNotPorted('BU_Apply_Battlefield_Effects\'s equipped-item Haste read (131:0x9020C..0x90230)');
      }
    }
  }
  const mutations = g._UNITS[bu.unit_idx].mutations;           // 131:0x90236
  const isAttacker = controller === D._combat_attacker_player;
  const isDefender = controller === D._combat_defender_player;
  let prayed = false;
  if ((CE[CE_HIGH_PRAYER_ATTACKER] === CE_PRAYER_ON && isAttacker)
      || (CE[CE_HIGH_PRAYER_DEFENDER] === CE_PRAYER_ON && isDefender)) { // 131:0x9024E
    add('tohit', 1, '0x90286');
    add('toblock', 1, '0x90296');
    add('resist', 1, '0x902A6');
    add('Gold_Resist', 1, '0x902B6');
    if (bu.melee > 0) {                                        // 131:0x902C6
      add('melee', 2, '0x902CF');
      add('Gold_Melee', 2, '0x902DD');
    }
    add('resist', 2, '0x902ED');
    add('Gold_Resist', 2, '0x902FD');
    add('defense', 2, '0x9030D');
    add('Gold_Defense', 2, '0x9031D');
    prayed = true;                                             // 131:0x9032D -> 0x903A1
  }
  if (!prayed && ((CE[CE_PRAYER_ATTACKER] === CE_PRAYER_ON && isAttacker)
      || (CE[CE_PRAYER_DEFENDER] === CE_PRAYER_ON && isDefender))) { // 131:0x9032F
    add('tohit', 1, '0x90361');
    add('toblock', 1, '0x90371');
    add('resist', 1, '0x90381');
    add('Gold_Resist', 1, '0x90391');
  }
  const trueLight = CE[CE_TRUE_LIGHT_ATTACKER] !== 0 || CE[CE_TRUE_LIGHT_DEFENDER] !== 0;
  const darkness = CE[CE_DARKNESS_ATTACKER] !== 0 || CE[CE_DARKNESS_DEFENDER] !== 0;
  if (bu.race === rt_Life) {                                   // 131:0x903A1
    if (trueLight) {                                           // 131:0x903AE
      if (bu.melee > 0) {                                      // 131:0x903C6
        add('melee', 1, '0x903CF'); add('Gold_Melee', 1, '0x903DD');
      }
      if (bu.ranged > 0) {                                     // 131:0x903ED
        add('ranged', 1, '0x903F7'); add('Gold_Ranged', 1, '0x90407');
      }
      add('resist', 1, '0x90417');
      add('Gold_Resist', 1, '0x90427');
      add('defense', 1, '0x90437');
      add('Gold_Defense', 1, '0x90447');
    }
    if (darkness) {                                            // 131:0x90457
      add('melee', -1, '0x9046D');
      add('Grey_Melee', 1, '0x9047B');
      add('ranged', -1, '0x9048B');
      add('Grey_Ranged', 1, '0x9049B');
      add('resist', -1, '0x904AB');
      add('Grey_Resist', 1, '0x904BB');
      add('defense', -1, '0x904CB');
      add('Grey_Defense', 1, '0x904DB');
    }
  }
  if (bu.race === rt_Death) {                                  // 131:0x904EB
    if (darkness) {                                            // 131:0x904F8
      if (bu.melee > 0) {                                      // 131:0x90511
        add('melee', 1, '0x9051A'); add('Gold_Melee', 1, '0x90528');
      }
      if (bu.ranged > 0) {                                     // 131:0x90538
        add('ranged', 1, '0x90542'); add('Gold_Ranged', 1, '0x90552');
      }
      add('resist', 1, '0x90562');
      add('Gold_Resist', 1, '0x90572');
      add('defense', 1, '0x90582');
      add('Gold_Defense', 1, '0x90592');
    }
    if (trueLight) {                                           // 131:0x905A2
      add('melee', -1, '0x905B7');
      add('Grey_Melee', 1, '0x905C5');
      add('ranged', -1, '0x905D5');
      add('Grey_Ranged', 1, '0x905E5');
      add('resist', -1, '0x905F5');
      add('Grey_Resist', 1, '0x90605');
      add('defense', -1, '0x90615');
      add('Grey_Defense', 1, '0x90625');
    }
  }
  let ench = (g._UNITS[bu.unit_idx].enchantments | bu.enchantments) >>> 0; // 131:0x90635..0x9065C
  if ((CE[CE_METAL_FIRES_ATTACKER] !== 0 && isAttacker)
      || (CE[CE_METAL_FIRES_DEFENDER] !== 0 && !isAttacker)) { // 131:0x9065F
    if (!(bu.Abilities & UA_FANTASTIC) && !(ench & UE_FLAME_BLADE)) { // 131:0x9069A, 0x906A5
      if (bu.melee > 0) { add('melee', 1, '0x906C1'); add('Gold_Melee', 1, '0x906CF'); }
      if (RAT_CLASS(bu.ranged_type) === RAT_CLASS_MISSILE || bu.ranged_type === RAT_THROWN) { // 131:0x906DC
        add('ranged', 1, '0x906FC');
        add('Gold_Ranged', 1, '0x9070C');
      }
      if (bu.Weapon_Plus1 === 0) put(bu, 'Weapon_Plus1', 1, S + '0x90723');
    }
  }
  if ((CE[CE_MASS_INVISIBILITY_ATTACKER] !== 0 && isAttacker)
      || (CE[CE_MASS_INVISIBILITY_DEFENDER] !== 0 && !isAttacker)) { // 131:0x9072B
    put(bu, 'enchantments', (bu.enchantments | UE_INVISIBILITY) >>> 0, S + '0x9075D');
  }
  if ((CE[CE_WARP_REALITY_ATTACKER] !== 0 || CE[CE_WARP_REALITY_DEFENDER] !== 0)
      && bu.race !== rt_Chaos) {                               // 131:0x9077A
    add('tohit', -2, '0x9079D');
  }
  if ((CE[CE_BLACK_PRAYER_ATTACKER] !== 0 && !isAttacker)
      || (CE[CE_BLACK_PRAYER_DEFENDER] !== 0 && isAttacker)) { // 131:0x907AA
    add('melee', -1, '0x907E2');
    add('ranged', -1, '0x907F0');
    add('resist', -2, '0x90800');
    add('Grey_Melee', 1, '0x90810');
    add('Grey_Ranged', 1, '0x90820');
    add('Grey_Resist', 2, '0x90830');
    add('defense', -1, '0x90840');
    add('Grey_Defense', 1, '0x90850');
  }
  if (bu.Combat_Effects & BUE_UNKNOWN_0400) {                  // 131:0x90860
    add('tohit', -1, '0x9086B');
    add('resist', -1, '0x9087B');
    add('Gold_Resist', 1, '0x9088B');
  }
  if (bu.Combat_Effects & BUE_VERTIGO) {                       // 131:0x9089B
    add('tohit', -2, '0x908A6');
    add('defense', -1, '0x908B6');
    add('Grey_Defense', 1, '0x908C6');
  }
  if (bu.Combat_Effects & BUE_WEAKNESS) {                      // 131:0x908D6
    add('melee', -2, '0x908E1');
    add('Grey_Melee', 2, '0x908EF');
    // The second class divide at 0x90912 makes the raw Thrown comparison unreachable.
    if (RAT_CLASS(bu.ranged_type) === RAT_CLASS_MISSILE
        || RAT_CLASS(bu.ranged_type) === RAT_THROWN) {         // 131:0x908FF
      add('ranged', -2, '0x90925');
      add('Grey_Ranged', 2, '0x90935');
    }
  }
  if (bu.Combat_Effects & BUE_MIND_STORM) {                    // 131:0x90945
    add('melee', -5, '0x90950');
    add('ranged', -5, '0x9095E');
    add('resist', -5, '0x9096E');
    add('defense', -5, '0x9097E');
    add('Grey_Defense', 5, '0x9098E');
    add('Grey_Melee', 5, '0x9099E');
    add('Grey_Ranged', 5, '0x909AE');
    add('Grey_Resist', 5, '0x909BE');
  }
  // The battle-only enchantments: bits the battle record carries and the permanent one does not.
  ench = ((g._UNITS[bu.unit_idx].enchantments ^ bu.enchantments) & bu.enchantments) >>> 0; // 131:0x909CB..0x90A09
  BU_Apply_Specials(g, bu, ench, mutations);                   // 131:0x90A1D
  if (bu.Combat_Effects & BUE_WARPED_ATTACK) {                 // 131:0x90A26
    const half = Math.trunc((bu.melee + 1) / 2);
    add('Grey_Melee', half, '0x90A31');
    add('melee', -Math.trunc((bu.melee + 1) / 2), '0x90A4E');
  }
  if (bu.Combat_Effects & BUE_WARPED_DEFENSE) {                // 131:0x90A69
    add('Grey_Defense', Math.trunc((bu.defense + 1) / 2), '0x90A74');
    add('defense', -Math.trunc((bu.defense + 1) / 2), '0x90A92');
  }
  if (bu.Combat_Effects & BUE_WARPED_RESIST) {                 // 131:0x90AB0
    add('Grey_Resist', bu.resist, '0x90ABB');
    put(bu, 'resist', 0, S + '0x90AC9');
  }
  if (bu.Combat_Effects & BUE_SHATTER) {                       // 131:0x90AD1
    if (bu.melee > 1) {
      put(bu, 'melee', 1, S + '0x90AE5');
      put(bu, 'Grey_Melee', bu.melee - 1, S + '0x90AF0');
    }
    if (bu.ranged > 1) {
      put(bu, 'ranged', 1, S + '0x90B07');
      put(bu, 'Grey_Ranged', bu.ranged - 1, S + '0x90B0F');
    }
  }
  if (bu.melee < 0) put(bu, 'melee', 0, S + '0x90B28');         // 131:0x90B1F
  if (bu.ranged < 0) put(bu, 'ranged', 0, S + '0x90B39');       // 131:0x90B2F
  if (bu.defense < 0) put(bu, 'defense', 0, S + '0x90B4B');     // 131:0x90B41
  if ((bu.Combat_Effects & BUE_WEB) && (bu.Move_Flags & MV_FLYING)) { // 131:0x90B53
    put(bu, 'Move_Flags', bu.Move_Flags ^ MV_FLYING, S + '0x90B68');
  }
  put(bu, 'hits', BU_Recompute_Hit_Points(g, bu), S + '0x90B81');
});

// --- BU_Recompute_Hit_Points(bu) -- unitcalc.c:1654 [R6.1g] ---
const BU_Recompute_Hit_Points = portRoutine('BU_Recompute_Hit_Points', (g, bu) => {
  dosAssertBuild(g, 'BU_Recompute_Hit_Points');
  const S = 'BU_Recompute_Hit_Points@mom131:';
  const si = bu.unit_idx;                                      // 131:0x8E858..0x8E85F
  const unit = g._UNITS[si];
  let level = unit.Level;                                      // 131:0x8E86F..0x8E874
  const ench = (unit.enchantments | bu.enchantments | bu.item_enchantments) >>> 0; // 131:0x8E884..0x8E89E
  if ((ench & UE_HEROISM) && level < 3) level = 3;             // 131:0x8E8AE..0x8E8BE
  if (g.players[bu.controller_idx].Globals[OE_CRUSADE] > 0
      && !(dosUnitType(g, unit.type).Abilities & UA_FANTASTIC)) { // 131:0x8E8C3..0x8E8F9
    level++;                                                   // 131:0x8E8FB
  }
  let hits = dosUnitType(g, unit.type).Hits;                   // 131:0x8E8FE..0x8E91D
  if (ench & UE_BLACK_CHANNELS) {                              // 131:0x8E91F
    hits++;                                                    // 131:0x8E92F
    put(bu, 'Gold_Hits', bu.Gold_Hits + 1, S + '0x8E930');
  }
  if (ench & UE_LION_HEART) {                                  // 131:0x8E940
    hits += 3;                                                 // 131:0x8E950
    put(bu, 'Gold_Hits', bu.Gold_Hits + 3, S + '0x8E953');
  }
  // ENGINE-CLAIM[heroRecomputedHitPoints]
  // PROVENANCE[heroRecomputedHitPoints]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/unitcalc.c@span:23:2d77a81f2a45c3e25b57e432
  if (unit.Hero_Slot > HERO_SLOT_NONE) {                       // 131:0x8E970
    if (level > 0) hits++;                                    // 131:0x8E97A..0x8E980
    if (dosHeroRecord(g, unit.owner_idx, unit.type).abilities & HA_CONSTITUTION) {
      hits += level + 1;                                      // 131:0x8E981..0x8E9D0
    }
    if (dosHeroRecord(g, unit.owner_idx, unit.type).abilities & HA_SUPER_CONSTITUTION) {
      hits += Math.trunc(((level + 1) * 3) / 2);              // 131:0x8E9D2..0x8EA2B
    }
    if (level > 1) hits++;                                    // 131:0x8EA2D..0x8EA33
    if (level > 3) hits++;                                    // 131:0x8EA34..0x8EA3A
  }
  if (level > 2) hits++;                                       // 131:0x8EA3B
  if (level > 4) hits++;                                       // 131:0x8EA42
  if (level > 5) hits++;                                       // 131:0x8EA49
  if (level > 6) hits++;                                       // 131:0x8EA50
  if (level > 7) hits++;                                       // 131:0x8EA57
  if (g.players[unit.owner_idx].Globals[OE_CHARM_OF_LIFE] > 0) { // 131:0x8EA5E..0x8EA7C
    let charm = Math.trunc(hits / 4);                          // 131:0x8EA7E..0x8EA86
    if (charm < 1) charm = 1;                                  // 131:0x8EA89, 0x8EA8F
    hits += charm;                                             // 131:0x8EA94
  }
  hits += bu.Extra_Hits;                                       // 131:0x8EA97..0x8EA9F
  put(bu, 'Gold_Hits', bu.Gold_Hits + (bu.Extra_Hits & 0xFF), S + '0x8EAA1');
  return hits;                                                 // 131:0x8EAAF
});

// --- Apply_Chaos_Channels(unit_idx) -- unitcalc.c:404 [F6] ---
// Overlay 129 entry 7 (131:0xA4DEF). It draws `Random(3) - 1` until the option passes the
// reroll's tests, then ORs the option's bit into the persistent record's `mutations`. The draw is
// the random-outcome Ruling's (CLAUDE.md, *Rulings*): `draw` is the `Random(3)` face the request's
// control states, assumed drawn: 1 Wings, 2 Fire Breath, 3 Armor. An option the reroll rejects
// for the unit's type is one the loop can never store; the port refuses it, storing nothing.
// Returns null when the routine stored, or the site whose rejection refuses the stated draw.
const CHAOS_CHANNELS_OPTION_WINGS = 0;
const CHAOS_CHANNELS_OPTION_BREATH = 1;
const CHAOS_CHANNELS_OPTION_ARMOR = 2;
const MOM131_CHAOS_BREATH_RANGED_MAX = 3;
const Apply_Chaos_Channels = portRoutine('Apply_Chaos_Channels', (g, unit_idx, draw) => {
  dosAssertBuild(g, 'Apply_Chaos_Channels');
  const S = 'Apply_Chaos_Channels@mom131:';
  if (![1, 2, 3].includes(draw)) {
    throw new Error(`Apply_Chaos_Channels: the stated draw ${draw} is not a face of Random(3).`);
  }
  const unit = g._UNITS[unit_idx];
  const type = dosUnitType(g, unit.type);                      // 131:0xA4DFD
  const option = draw - 1;                                     // 131:0xA4E14..0xA4E18
  if (option === CHAOS_CHANNELS_OPTION_WINGS) {                // 131:0xA4E21
    if (type.Move_Flags & MV_FLYING) return '131:0xA4E25';     // -> 0xA4E47
    if (type.Move_Flags & MV_SAILING) return '131:0xA4E36';    // -> 0xA4E47
  }
  if (option === CHAOS_CHANNELS_OPTION_BREATH) {               // 131:0xA4E4A
    if (type.Ranged > MOM131_CHAOS_BREATH_RANGED_MAX) return '131:0xA4E5E'; // 0xA4E4F -> 0xA4E82
    if (type.ranged_type !== RAT_NONE                          // 131:0xA4E60
        && type.ranged_type !== RAT_THROWN) return '131:0xA4E71'; // -> 0xA4E82
  }
  const bit = { [CHAOS_CHANNELS_OPTION_WINGS]: UM_CHAOS_CHANNELS_WINGS,
    [CHAOS_CHANNELS_OPTION_BREATH]: UM_CHAOS_CHANNELS_BREATH,
    [CHAOS_CHANNELS_OPTION_ARMOR]: UM_CHAOS_CHANNELS_ARMOR }[option]; // 131:0xA4E8A
  put(unit, 'mutations', unit.mutations | bit, S + '0xA4EBA');
  return null;
});

// --- Calc_Unit_Level(unit_idx) -- unitcalc.c, section F486 ---
// Overlay 120 entry 22 (far 03C0:008E, 131:0x9761F). Returns the unit's level from its XP, and
// clamps the XP and clears Heroism on the persistent record. The caller stores the return in
// `_UNITS[].Level`. A unit type at or above Magic Spirit's word +0x20 (0x9A) keeps its stored
// level (131:0x9765B).
const Calc_Unit_Level = portRoutine('Calc_Unit_Level', (g, unit_idx) => {
  dosAssertBuild(g, 'Calc_Unit_Level');
  const S = 'Calc_Unit_Level@mom131:';
  const unit = g._UNITS[unit_idx];
  let level = unit.Level;                                      // 131:0x97636..0x9763B
  if (unit.type < dosSpellField(g, SPELL_MAGIC_SPIRIT, 'effect_lo')) { // 131:0x9764A..0x97659
    for (let i = 0; i < UNIT_LEVEL_NORMAL_XP_END; i++) {       // 131:0x9765E..0x9768D
      if (unit.XP >= TBL_EXPERIENCE[i]) level = i;             // 131:0x97671..0x97683
    }
    if (unit.Hero_Slot > HERO_SLOT_NONE) {                     // 131:0x9769B
      for (let i = UNIT_LEVEL_NORMAL_XP_END; i < UNIT_LEVEL_HERO_XP_END; i++) { // 131:0x976A2..0x976D1
        if (unit.XP >= TBL_EXPERIENCE[i]) level = i;           // 131:0x976B5..0x976C7
      }
      const cap = TBL_EXPERIENCE[UNIT_LEVEL_HERO_XP_END - 1];
      if (unit.XP >= cap) put(unit, 'XP', cap, S + '0x976F8'); // 131:0x976DF..0x976E7
    } else {
      const cap = TBL_EXPERIENCE[UNIT_LEVEL_NORMAL_XP_END - 1];
      if (unit.XP >= cap) put(unit, 'XP', cap, S + '0x97723'); // 131:0x9770A..0x97712
    }
    if (level >= UNIT_LEVEL_HEROISM && (unit.enchantments & UE_HEROISM)) { // 131:0x97727..0x97749
      put(unit, 'enchantments', (unit.enchantments ^ UE_HEROISM) >>> 0, S + '0x97775');
    }
    if ((unit.enchantments & UE_HEROISM) && level < UNIT_LEVEL_HEROISM) { // 131:0x97785..0x9779B
      level = UNIT_LEVEL_HEROISM;                              // 131:0x9779D
    }
    if (g.players[unit.owner_idx].warlord > 0) level++;        // 131:0x977BA, 0x977C1
    if (g.players[unit.owner_idx].Globals[OE_CRUSADE] > 0      // 131:0x977DC
        && unit.type < UT_MAGIC_SPIRIT                         // 131:0x977EF
        && !(unit.mutations & UM_UNDEAD)) {                    // 131:0x97802
      level++;                                                 // 131:0x97809
    }
  }
  if (level > UNIT_LEVEL_MAX) level = UNIT_LEVEL_MAX;          // 131:0x9780C..0x97812
  return level;                                                // 131:0x97817
});
