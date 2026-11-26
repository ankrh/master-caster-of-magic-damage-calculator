// --- DOS engine records: layouts and constants ---
//
// The engine's own records under the reconstructions' field names, and the per-build constants
// the ported routines test that JavaScript also reads. The MoM 1.31 layouts are the F398 collation
// (`Reference docs/DOS reconstructed/F398.records.evidence.md`), with the signedness of
// `BATTLE_UNIT` `+0x64..+0x6C` from F782 (`F782.gold-grey-signedness.evidence.md`); bytes no
// census access reaches are absent here, so a store to one does not compile in the native
// module's recorder (`native/common/record_store.c`). This file is the
// single code home for those layouts: `tools/oracle.py` and `tools/scan_mom_binary.py` read
// the block between the two `DOS-RECORD-LAYOUTS` markers below as JSON, so it stays JSON. CoM 1's
// divergences from it are a second JSON block (`DOS-RECORD-LAYOUT-DIVERGENCES`), which those tools
// do not read.
//
// A field states its offset, its width in bytes, its signedness and, for an array, its count.
// Signedness is F398's column: `s` signed, `u` unsigned, `bits` a flag set (unsigned), and `null`
// where the census leaves it unresolved. Except for the integer-HP deviation in CLAUDE.md, the
// recorder wraps a value to the stated width; for an unresolved signedness it halts on any value
// the two readings would disagree about.
//
// The city table `_CITIES` and the DGROUP word `num_cities` are collated in the same document,
// section *City record*, and the DGROUP word `g_C8B0` in its section *`g_C8B0`*.
//
// Record families F398 does not collate carry the provenance of their own rows:
// `DGROUP` (the words the combat-start path reads, from F399, F424 and F425, the target
// screen's target-type word `g_C8A6`, from F322 and F313.D, and the two illusion-reveal words
// `Update_Sees_Illusions` writes, from R6.5a), the
// combat-enchantment byte block and the three per-side arrays (`combat_enchantments`,
// `holy_bonus`, `resistance_to_all`, `leadership_bonus`: allocations and clears in F424, element
// width from `Calc_Battlefield_Bonuses`, `combat.c` 131:0x9A93B..0x9A959), and the two stated
// tables the combat-entry routines read by raw offset (`grid`, `nodes`; F424, and the node
// table's `+0x00` and `+0x01`, which the battlefield builder compares with the square, F425),
// and the combat grid the click handler reads (`combat_grid`: one record per row, each reached
// through its near row pointer at DS:0xC524, its byte read sign-extended; F442, *The click
// handler*). The battlefield source grids and cost grids are byte arrays at the offsets in
// combat.c F426 and F571; the unsigned reads, path buffers and path_length are in F544.
// g_D152 is reset at0xD8FAA (F425). The loader's g_D380/g_D382 stores are0x75FE1/0x75E25
// (F399); the battlefield builder reads them only into stores the port omits (FUN_D8FC8).

const DOS_RECORD_LAYOUTS = /* DOS-RECORD-LAYOUTS:BEGIN */ {
  "binary": "mom131",
  "BATTLE_UNIT": {
    "stride": "0x6E", "pointer": "0x922A",
    "fields": [
      {"name": "melee", "offset": "0x00", "width": 1, "sign": "s"},
      {"name": "ranged", "offset": "0x01", "width": 1, "sign": "s"},
      {"name": "ranged_type", "offset": "0x02", "width": 1, "sign": "s"},
      {"name": "ammo", "offset": "0x03", "width": 1, "sign": "s"},
      {"name": "tohit", "offset": "0x04", "width": 1, "sign": "s"},
      {"name": "defense", "offset": "0x05", "width": 1, "sign": "s"},
      {"name": "resist", "offset": "0x06", "width": 1, "sign": "s"},
      {"name": "movement_points", "offset": "0x07", "width": 1, "sign": "s"},
      {"name": "unknown_08", "offset": "0x08", "width": 2, "sign": "s"},
      {"name": "upkeep", "offset": "0x0A", "width": 1, "sign": "s"},
      {"name": "race", "offset": "0x0B", "width": 1, "sign": "s"},
      {"name": "Cur_Figures", "offset": "0x0D", "width": 1, "sign": "s"},
      {"name": "bufpi", "offset": "0x0E", "width": 2, "sign": "s"},
      {"name": "hits", "offset": "0x10", "width": 1, "sign": "s"},
      {"name": "UNKNOWN_12", "offset": "0x12", "width": 1, "sign": "s"},
      {"name": "Max_Figures", "offset": "0x13", "width": 1, "sign": "s"},
      {"name": "unknown_14", "offset": "0x14", "width": 1, "sign": "s"},
      {"name": "Spec_Att_Attrib", "offset": "0x15", "width": 1, "sign": "s"},
      {"name": "Move_Flags", "offset": "0x16", "width": 1, "sign": "bits"},
      {"name": "Attribs_1", "offset": "0x18", "width": 2, "sign": "bits"},
      {"name": "Attribs_2", "offset": "0x1A", "width": 1, "sign": "bits"},
      {"name": "Abilities", "offset": "0x1C", "width": 2, "sign": "bits"},
      {"name": "attack_attributes", "offset": "0x1E", "width": 2, "sign": "bits"},
      {"name": "Combat_Effects", "offset": "0x22", "width": 2, "sign": "bits"},
      {"name": "melee_tohit", "offset": "0x24", "width": 1, "sign": "s"},
      {"name": "ranged_tohit", "offset": "0x25", "width": 1, "sign": "s"},
      {"name": "toblock", "offset": "0x26", "width": 1, "sign": "s"},
      {"name": "Weapon_Plus1", "offset": "0x27", "width": 1, "sign": "s"},
      {"name": "melee_attack_attributes", "offset": "0x28", "width": 2, "sign": "bits"},
      {"name": "ranged_attack_attributes", "offset": "0x2A", "width": 2, "sign": "bits"},
      {"name": "item_enchantments", "offset": "0x2C", "width": 4, "sign": "bits"},
      {"name": "unit_idx", "offset": "0x30", "width": 2, "sign": null},
      {"name": "Extra_Hits", "offset": "0x32", "width": 1, "sign": "s"},
      {"name": "Web_HP", "offset": "0x33", "width": 1, "sign": "s"},
      {"name": "status", "offset": "0x34", "width": 1, "sign": "s"},
      {"name": "controller_idx", "offset": "0x35", "width": 1, "sign": "s"},
      {"name": "damage", "offset": "0x36", "width": 1, "sign": "u", "count": 3},
      {"name": "front_figure_damage", "offset": "0x39", "width": 1, "sign": "s"},
      {"name": "enchantments", "offset": "0x3A", "width": 4, "sign": "bits"},
      {"name": "Suppression", "offset": "0x3E", "width": 1, "sign": "s"},
      {"name": "mana_max", "offset": "0x3F", "width": 1, "sign": "u"},
      {"name": "mana", "offset": "0x40", "width": 1, "sign": "u"},
      {"name": "Item_Charges", "offset": "0x41", "width": 1, "sign": "s"},
      {"name": "Poison_Strength", "offset": "0x42", "width": 1, "sign": "s"},
      {"name": "target_battle_unit_idx", "offset": "0x43", "width": 1, "sign": "s"},
      {"name": "cgx", "offset": "0x44", "width": 2, "sign": "s"},
      {"name": "cgy", "offset": "0x46", "width": 2, "sign": "s"},
      {"name": "target_cgx", "offset": "0x48", "width": 2, "sign": "s"},
      {"name": "target_cgy", "offset": "0x4A", "width": 2, "sign": "s"},
      {"name": "move_anim_ctr", "offset": "0x4C", "width": 2, "sign": null},
      {"name": "Atk_FigLoss", "offset": "0x4E", "width": 2, "sign": null},
      {"name": "outline_magic_realm", "offset": "0x50", "width": 2, "sign": null},
      {"name": "Moving", "offset": "0x52", "width": 2, "sign": null},
      {"name": "action", "offset": "0x54", "width": 2, "sign": null},
      {"name": "Confusion_State", "offset": "0x56", "width": 1, "sign": null},
      {"name": "gibs", "offset": "0x58", "width": 2, "sign": null},
      {"name": "Unknown_5A", "offset": "0x5A", "width": 2, "sign": null},
      {"name": "Always_Animate", "offset": "0x5C", "width": 2, "sign": null},
      {"name": "Melee_Anim", "offset": "0x5E", "width": 2, "sign": null},
      {"name": "Image_Effect", "offset": "0x60", "width": 2, "sign": null},
      {"name": "Move_Bob", "offset": "0x62", "width": 2, "sign": null},
      {"name": "Gold_Melee", "offset": "0x64", "width": 1, "sign": "s"},
      {"name": "Gold_Ranged", "offset": "0x65", "width": 1, "sign": "s"},
      {"name": "Gold_Defense", "offset": "0x66", "width": 1, "sign": "s"},
      {"name": "Gold_Resist", "offset": "0x67", "width": 1, "sign": "s"},
      {"name": "Gold_Hits", "offset": "0x68", "width": 1, "sign": "s"},
      {"name": "Grey_Melee", "offset": "0x69", "width": 1, "sign": "s"},
      {"name": "Grey_Ranged", "offset": "0x6A", "width": 1, "sign": "s"},
      {"name": "Grey_Defense", "offset": "0x6B", "width": 1, "sign": "s"},
      {"name": "Grey_Resist", "offset": "0x6C", "width": 1, "sign": "s"},
      {"name": "Grey_Hits", "offset": "0x6D", "width": 1, "sign": null}
    ]
  },
  "_UNITS": {
    "stride": "0x20", "pointer": "0x9EC2",
    "fields": [
      {"name": "wx", "offset": "0x00", "width": 1, "sign": "s"},
      {"name": "wy", "offset": "0x01", "width": 1, "sign": "s"},
      {"name": "wp", "offset": "0x02", "width": 1, "sign": "s"},
      {"name": "owner_idx", "offset": "0x03", "width": 1, "sign": "s"},
      {"name": "moves2_max", "offset": "0x04", "width": 1, "sign": "s"},
      {"name": "type", "offset": "0x05", "width": 1, "sign": "u"},
      {"name": "Hero_Slot", "offset": "0x06", "width": 1, "sign": "s"},
      {"name": "Finished", "offset": "0x07", "width": 1, "sign": null},
      {"name": "moves2", "offset": "0x08", "width": 1, "sign": "s"},
      {"name": "dst_wx", "offset": "0x09", "width": 1, "sign": "s"},
      {"name": "dst_wy", "offset": "0x0A", "width": 1, "sign": "s"},
      {"name": "Status", "offset": "0x0B", "width": 1, "sign": "s"},
      {"name": "Level", "offset": "0x0C", "width": 1, "sign": "s"},
      {"name": "XP", "offset": "0x0E", "width": 2, "sign": null},
      {"name": "Move_Failed", "offset": "0x10", "width": 1, "sign": "u"},
      {"name": "Damage", "offset": "0x11", "width": 1, "sign": "s"},
      {"name": "Draw_Priority", "offset": "0x12", "width": 1, "sign": "s"},
      {"name": "in_tower", "offset": "0x14", "width": 2, "sign": null},
      {"name": "Sight_Range", "offset": "0x16", "width": 1, "sign": "s"},
      {"name": "mutations", "offset": "0x17", "width": 1, "sign": "bits"},
      {"name": "enchantments", "offset": "0x18", "width": 4, "sign": "bits"},
      {"name": "Rd_Constr_Left", "offset": "0x1C", "width": 1, "sign": "s"}
    ]
  },
  "unit_types": {
    "stride": "0x24", "base": "0x019C", "rows": 198,
    "fields": [
      {"name": "name", "offset": "0x00", "width": 2, "sign": null},
      {"name": "Melee", "offset": "0x02", "width": 1, "sign": "s"},
      {"name": "Ranged", "offset": "0x03", "width": 1, "sign": "s"},
      {"name": "ranged_type", "offset": "0x04", "width": 1, "sign": "s"},
      {"name": "ammo", "offset": "0x05", "width": 1, "sign": "s"},
      {"name": "To_Hit", "offset": "0x06", "width": 1, "sign": "s"},
      {"name": "Defense", "offset": "0x07", "width": 1, "sign": "s"},
      {"name": "Resist", "offset": "0x08", "width": 1, "sign": "s"},
      {"name": "Move_Halves", "offset": "0x09", "width": 1, "sign": "s"},
      {"name": "unknown_0A", "offset": "0x0A", "width": 2, "sign": "s"},
      {"name": "unknown_0C", "offset": "0x0C", "width": 1, "sign": "s"},
      {"name": "race", "offset": "0x0D", "width": 1, "sign": "s"},
      {"name": "unknown_0E", "offset": "0x0E", "width": 1, "sign": "u"},
      {"name": "unknown_0F", "offset": "0x0F", "width": 1, "sign": "u"},
      {"name": "unknown_10", "offset": "0x10", "width": 2, "sign": null},
      {"name": "Hits", "offset": "0x12", "width": 1, "sign": "s"},
      {"name": "Sight", "offset": "0x13", "width": 1, "sign": "s"},
      {"name": "Transport", "offset": "0x14", "width": 1, "sign": "s"},
      {"name": "Figures", "offset": "0x15", "width": 1, "sign": "s"},
      {"name": "unknown_16", "offset": "0x16", "width": 1, "sign": "s"},
      {"name": "Spec_Att_Attrib", "offset": "0x17", "width": 1, "sign": "s"},
      {"name": "Move_Flags", "offset": "0x18", "width": 1, "sign": "bits"},
      {"name": "Attribs_1", "offset": "0x1A", "width": 2, "sign": "bits"},
      {"name": "Attribs_2", "offset": "0x1C", "width": 1, "sign": "bits"},
      {"name": "Abilities", "offset": "0x1E", "width": 2, "sign": "bits"},
      {"name": "attack_attributes", "offset": "0x20", "width": 2, "sign": "bits"},
      {"name": "unknown_22", "offset": "0x22", "width": 1, "sign": "u"}
    ]
  },
  "players": {
    "stride": "0x4C8", "base": "0x9ECA", "rows": 6,
    "fields": [
      {"name": "warlord", "offset": "0x065", "width": 1, "sign": "s"},
      {"name": "famous", "offset": "0x071", "width": 1, "sign": "s"},
      {"name": "Globals", "offset": "0x482", "width": 1, "sign": "s", "count": 24}
    ]
  },
  "s_HERO": {
    "stride": "0x0C", "pointer": "0x9232", "rows": 35,
    "fields": [
      {"name": "abilities", "offset": "0x02", "width": 4, "sign": "bits"},
      {"name": "CastingSkill", "offset": "0x06", "width": 1, "sign": "s"}
    ]
  },
  "hero_slots": {
    "stride": "0x1C", "base": "0x9F40",
    "fields": [
      {"name": "unit_idx", "offset": "0x00", "width": 2, "sign": "s"},
      {"name": "Items", "offset": "0x10", "width": 2, "sign": "s", "count": 3}
    ]
  },
  "_CITIES": {
    "stride": "0x72", "pointer": "0x9CBC", "rows": 100,
    "fields": [
      {"name": "race", "offset": "0x0E", "width": 1, "sign": "s"},
      {"name": "wx", "offset": "0x0F", "width": 1, "sign": "s"},
      {"name": "wy", "offset": "0x10", "width": 1, "sign": "s"},
      {"name": "wp", "offset": "0x11", "width": 1, "sign": "s"},
      {"name": "unknown_14", "offset": "0x14", "width": 1, "sign": null},
      {"name": "city_walls", "offset": "0x42", "width": 1, "sign": "s"},
      {"name": "city_enchantments", "offset": "0x43", "width": 1, "sign": "s", "count": 26}
    ]
  },
  "battlefield": {
    "pointer": "0x9274",
    "fields": [
      {"name": "unknown_039C", "offset": "0x039C", "width": 1, "sign": "u", "count": 462},
      {"name": "unknown_056A", "offset": "0x056A", "width": 1, "sign": "u", "count": 462},
      {"name": "grid_0738", "offset": "0x0738", "width": 1, "sign": "u", "count": 462},
      {"name": "grid_0906", "offset": "0x0906", "width": 1, "sign": "u", "count": 462},
      {"name": "grid_0AD4", "offset": "0x0AD4", "width": 1, "sign": "u", "count": 462},
      {"name": "grid_0CA2", "offset": "0x0CA2", "width": 1, "sign": "u", "count": 462},
      {"name": "unknown_14F2", "offset": "0x14F2", "width": 2, "sign": null},
      {"name": "walled", "offset": "0x1556", "width": 2, "sign": "s"},
      {"name": "walls", "offset": "0x1558", "width": 2, "sign": null, "count": 16},
      {"name": "wall_of_fire", "offset": "0x1578", "width": 2, "sign": "s"},
      {"name": "wall_of_darkness", "offset": "0x157A", "width": 2, "sign": "s"},
      {"name": "city_enchantments", "offset": "0x157E", "width": 1, "sign": "s", "count": 30}
    ]
  },
  "combat_enchantments": {
    "pointer": "0x922E",
    "fields": [
      {"name": "CE", "offset": "0x00", "width": 1, "sign": null, "count": 30}
    ]
  },
  "holy_bonus": {
    "pointer": "0xC89E",
    "fields": [{"name": "value", "offset": "0x00", "width": 2, "sign": null, "count": 7}]
  },
  "resistance_to_all": {
    "pointer": "0xC89A",
    "fields": [{"name": "value", "offset": "0x00", "width": 2, "sign": null, "count": 7}]
  },
  "leadership_bonus": {
    "pointer": "0xC896",
    "fields": [{"name": "value", "offset": "0x00", "width": 2, "sign": null, "count": 7}]
  },
  "DGROUP": {
    "fields": [
      {"name": "path_length", "offset": "0xD142", "width": 2, "sign": "s"},
      {"name": "g_D152", "offset": "0xD152", "width": 2, "sign": "s"},
      {"name": "g_D380", "offset": "0xD380", "width": 2, "sign": null},
      {"name": "g_D382", "offset": "0xD382", "width": 2, "sign": null},
      {"name": "g_9284", "offset": "0x9284", "width": 2, "sign": null},
      {"name": "g_9286", "offset": "0x9286", "width": 2, "sign": null},
      {"name": "g_709C", "offset": "0x709C", "width": 2, "sign": null},
      {"name": "num_players", "offset": "0xBD9C", "width": 2, "sign": "s"},
      {"name": "g_BD8C", "offset": "0xBD8C", "width": 2, "sign": "s"},
      {"name": "g_BD92", "offset": "0xBD92", "width": 2, "sign": "s"},
      {"name": "num_cities", "offset": "0xBD94", "width": 2, "sign": "s"},
      {"name": "g_C408", "offset": "0xC408", "width": 2, "sign": null},
      {"name": "_defender_sees_illusions", "offset": "0xC41E", "width": 2, "sign": null},
      {"name": "_attacker_sees_illusions", "offset": "0xC420", "width": 2, "sign": null},
      {"name": "g_C430", "offset": "0xC430", "width": 2, "sign": null},
      {"name": "g_C432", "offset": "0xC432", "width": 2, "sign": null},
      {"name": "g_C434", "offset": "0xC434", "width": 2, "sign": "s"},
      {"name": "g_C436", "offset": "0xC436", "width": 2, "sign": "s"},
      {"name": "g_C43E", "offset": "0xC43E", "width": 2, "sign": "s"},
      {"name": "g_C47C", "offset": "0xC47C", "width": 2, "sign": "s"},
      {"name": "g_C47E", "offset": "0xC47E", "width": 2, "sign": "s"},
      {"name": "g_C480", "offset": "0xC480", "width": 2, "sign": "s"},
      {"name": "g_C51C", "offset": "0xC51C", "width": 2, "sign": "s"},
      {"name": "g_C520", "offset": "0xC520", "width": 2, "sign": "s"},
      {"name": "g_C582", "offset": "0xC582", "width": 2, "sign": "s"},
      {"name": "_combat_defender_player", "offset": "0xC584", "width": 2, "sign": "s"},
      {"name": "_combat_attacker_player", "offset": "0xC586", "width": 2, "sign": "s"},
      {"name": "_combat_total_unit_count", "offset": "0xC588", "width": 2, "sign": "s"},
      {"name": "_combat_node_type", "offset": "0xC7C2", "width": 2, "sign": "s"},
      {"name": "g_C8A6", "offset": "0xC8A6", "width": 2, "sign": null},
      {"name": "g_C8B0", "offset": "0xC8B0", "width": 2, "sign": "s"}
    ]
  },
  "grid": {
    "pointer": "0x9CDC",
    "fields": [{"name": "square", "offset": "0x00", "width": 2, "sign": "u"}]
  },
  "combat_grid": {
    "rows": 22,
    "fields": [{"name": "cell", "offset": "0x00", "width": 1, "sign": "s", "count": 21}]
  },
  "move_cost_map": {
    "pointer": "0xD148",
    "fields": [{"name": "value", "offset": "0x00", "width": 1, "sign": "u", "count": 462}]
  },
  "path_cost": {
    "pointer": "0xD146",
    "fields": [{"name": "value", "offset": "0x00", "width": 1, "sign": "u", "count": 462}]
  },
  "g_D144": {
    "pointer": "0xD144",
    "fields": [{"name": "value", "offset": "0x00", "width": 2, "sign": "s", "count": 462}]
  },
  "nodes": {
    "pointer": "0x9CCC", "stride": "0x30",
    "fields": [
      {"name": "unknown_00", "offset": "0x00", "width": 1, "sign": null},
      {"name": "unknown_01", "offset": "0x01", "width": 1, "sign": null},
      {"name": "wp", "offset": "0x02", "width": 1, "sign": "s"},
      {"name": "count", "offset": "0x04", "width": 1, "sign": "s"},
      {"name": "wx", "offset": "0x05", "width": 1, "sign": "s", "count": 20},
      {"name": "wy", "offset": "0x19", "width": 1, "sign": "s", "count": 20},
      {"name": "node_type", "offset": "0x2D", "width": 1, "sign": "s"}
    ]
  }
} /* DOS-RECORD-LAYOUTS:END */;

// CoM 1's divergences from the MoM 1.31 layouts above
// (`Reference docs/DOS reconstructed/F449.1.com1-records.evidence.md`, *Differences
// dos_records.js must apply for CoM 1*), by binary and family: each field CoM 1 states, replacing
// 1.31's of the same name or added beside 1.31's. `BATTLE_UNIT.Move_Flags` is a flag word;
// `+0x1B` is a signed byte the loader stores (D41's name); `Grey_Hits` is read as signed, the
// loader's -1 sentinel (`com1:0x8EB57`); `_UNITS.in_tower` is the byte at `+0x13`, and `+0x14` a
// word with no stated reader; `unit_types` `+0x19` and `+0x1D` are signed bytes the loader copies
// into the battle record. The combat-entry node loop (`com1:0x9EDD2..0x9EE15`) reads the node
// fields `+0x03`, the owner, and `+0x2E`, the flags; `+0x2F` waits for a port that reads it;
// `_CITIES` is unchanged. The recompute reads the Guardian and Tactician retorts, player bytes
// `+0x6A` and `+0x67` (com1:0x90582, 0x90AAC), and the DGROUP's five per-side hero-aura maxima at
// `0x3AAC`, which Calc_Battlefield_Bonuses keeps (F449.5b, *Hero auras*); and the events table at
// far `[0x9998]`, Bad Moon's and the Conjunction of Nature's status words (com1:0x90374, 0x9038C),
// a family 1.31's layouts do not state. A family a binary adds states its record's `pointer` and
// `fields`; a family it amends, its fields alone.
const DOS_RECORD_LAYOUT_DIVERGENCES = /* DOS-RECORD-LAYOUT-DIVERGENCES:BEGIN */ {
  "com1": {
    "BATTLE_UNIT": [
      {"name": "Move_Flags", "offset": "0x16", "width": 2, "sign": "bits"},
      {"name": "Unused_1Bh", "offset": "0x1B", "width": 1, "sign": "s"},
      {"name": "Grey_Hits", "offset": "0x6D", "width": 1, "sign": "s"}
    ],
    "players": [
      {"name": "tactician", "offset": "0x067", "width": 1, "sign": null},
      {"name": "guardian", "offset": "0x06A", "width": 1, "sign": null}
    ],
    "DGROUP": [
      {"name": "hero_aura_maxima", "offset": "0x3AAC", "width": 1, "sign": "s", "count": 35}
    ],
    "nodes": [
      {"name": "owner_idx", "offset": "0x03", "width": 1, "sign": null},
      {"name": "flags", "offset": "0x2E", "width": 1, "sign": "bits"}
    ],
    "events": {
      "pointer": "0x9998",
      "fields": [
        {"name": "Bad_Moon", "offset": "0x50", "width": 2, "sign": null},
        {"name": "Conjunction_Nature", "offset": "0x58", "width": 2, "sign": null}
      ]
    },
    "_UNITS": [
      {"name": "in_tower", "offset": "0x13", "width": 1, "sign": null},
      {"name": "unknown_14", "offset": "0x14", "width": 2, "sign": null}
    ],
    "unit_types": [
      {"name": "unknown_19", "offset": "0x19", "width": 1, "sign": "s"},
      {"name": "unknown_1D", "offset": "0x1D", "width": 1, "sign": "s"}
    ]
  }
} /* DOS-RECORD-LAYOUT-DIVERGENCES:END */;

// The binary whose records each DOS version's engine lays out: CP 1.60 keeps 1.31's records.
const DOS_VERSION_RECORD_BINARY = Object.freeze({ 'mom_1.31': 'mom131',
  'mom_cp_1.60.00': 'mom131', 'com_6.08': 'com1' });

// Each binary's layouts with their hex strings read once into numbers, keyed by family and field
// name: 1.31's, and each other binary's, 1.31's with its divergences. Every binary has every family
// some binary lays out, with no fields where it states none. A field overlapping another, or
// outside its record's stride, halts.
const DOS_BINARY_LAYOUTS = (() => {
  const read = (family, field) => {
    if (![1, 2, 4].includes(field.width)) {
      throw new Error(`DOS record layouts: ${family}.${field.name} has width ${field.width}.`);
    }
    return Object.freeze({ ...field, offset: parseInt(field.offset, 16) });
  };
  // The families a binary adds to 1.31's: each divergence that states a record, not a field list.
  const added = {};
  for (const divergences of Object.values(DOS_RECORD_LAYOUT_DIVERGENCES)) {
    for (const [family, entry] of Object.entries(divergences)) {
      if (Array.isArray(entry)) continue;
      if (DOS_RECORD_LAYOUTS[family]) {
        throw new Error(`DOS record layouts: ${family} is 1.31's, and a divergence amends its fields.`);
      }
      added[family] = { ...entry, fields: [] };
    }
  }
  const layouts = (divergences) => {
    const out = {};
    for (const [family, layout] of Object.entries({ ...DOS_RECORD_LAYOUTS, ...added })) {
      if (family === 'binary') continue;
      const fields = {};
      for (const field of layout.fields) {
        if (fields[field.name]) {
          throw new Error(`DOS_RECORD_LAYOUTS: ${family} names the field '${field.name}' twice.`);
        }
        fields[field.name] = read(family, field);
      }
      const entry = divergences[family];
      for (const field of (Array.isArray(entry) ? entry : entry ? entry.fields : [])) {
        fields[field.name] = read(family, field);
      }
      const stride = layout.stride ? parseInt(layout.stride, 16) : null;
      const owner = new Map();
      for (const field of Object.values(fields)) {
        const end = field.offset + field.width * (field.count || 1);
        if (stride !== null && end > stride) {
          throw new Error(`DOS record layouts: ${family}.${field.name} passes the stride.`);
        }
        for (let byte = field.offset; byte < end; byte++) {
          if (owner.has(byte)) {
            throw new Error(`DOS record layouts: ${family}.${field.name} overlaps `
              + `${owner.get(byte)}.`);
          }
          owner.set(byte, field.name);
        }
      }
      out[family] = Object.freeze({ family, fields: Object.freeze(fields), stride });
    }
    for (const family of Object.keys(divergences)) {
      if (!out[family]) throw new Error(`DOS record layouts: no family '${family}'.`);
    }
    return Object.freeze(out);
  };
  return Object.freeze({ [DOS_RECORD_LAYOUTS.binary]: layouts({}),
    ...Object.fromEntries(Object.entries(DOS_RECORD_LAYOUT_DIVERGENCES)
      .map(([binary, divergences]) => [binary, layouts(divergences)])) });
})();
// MoM 1.31's layouts, which every field name and the native records' order are first taken from.
const DOS_LAYOUTS = DOS_BINARY_LAYOUTS[DOS_RECORD_LAYOUTS.binary];

// The layouts of `version`'s records.
function dosVersionLayouts(version) {
  const binary = DOS_VERSION_RECORD_BINARY[version];
  if (!binary) throw new Error(`dosVersionLayouts: no record layouts for ${version}.`);
  return DOS_BINARY_LAYOUTS[binary];
}

// Deliberate HP deviation (CLAUDE.md): these fields of `binary`'s records hold their calculated
// integers, while the layout keeps the binary's width for decoding game evidence. The native
// records and the recorder type and store them so (dosNativeRecord, DOS_NATIVE_RECORD_FIELDS,
// `dos_abi.js`). The deviation names MoM 1.31's fields, which CP 1.60's records keep.
function dosIntegerHPField(binary, family, fieldName) {
  return binary === 'mom131' && family === 'BATTLE_UNIT'
    && ['hits', 'Extra_Hits', 'front_figure_damage'].includes(fieldName);
}

// One field's value from raw little-endian bytes, at its width and signedness. An unresolved
// signedness is read unsigned; the recorder guards the range where that choice would matter.
function dosDecodeField(bytes, base, field) {
  let value = 0;
  for (let i = field.width - 1; i >= 0; i--) value = value * 256 + bytes[base + i];
  if (field.sign === 's') {
    const span = 2 ** (8 * field.width);
    if (value >= span / 2) value -= span;
  }
  return value;
}

// A `unit_types` row of `version` as a read-only record, decoded from the raw 0x24-byte row by
// the version's layout.
function dosDecodeUnitTypeRow(bytes, version) {
  const layout = dosVersionLayouts(version).unit_types;
  if (!bytes || bytes.length !== layout.stride) {
    throw new Error(`dosDecodeUnitTypeRow: a unit_types row is ${layout.stride} bytes, not `
      + `${bytes && bytes.length}.`);
  }
  const rec = {};
  for (const field of Object.values(layout.fields)) rec[field.name] = dosDecodeField(bytes, field.offset, field);
  Object.defineProperty(rec, '__layout', { value: layout, enumerable: false });
  return Object.freeze(rec);
}

// --- Constants, with the reconstructions' names and raw values ---
// Each is defined under its name in the reconstruction's `dos_globals.h`, `combat.c` or
// `unitcalc.c` (`Reference docs/DOS reconstructed/`) unless noted. These are the constants JavaScript reads;
// those only the native module's C reads are in `native/engine_constants.h`. DOS_NATIVE_FLAGS,
// DOS_NATIVE_VALUES and DOS_NATIVE_ARRAYS (`dos_abi.js`) declare to the C those it reads too.

const UE_BLACK_CHANNELS = 0x00000010;
const UE_IRON_SKIN = 0x00001000;

// The combat-enchantment slots of Blur, the attacker's and the defender's (`combat.c`).
const BLUR_ATTKR = 0x1C;
const BLUR_DFNDR = 0x1D;

const USA_IMMUNITY_FIRE = 0x0001;
const USA_IMMUNITY_STONING = 0x0002;
const USA_IMMUNITY_MISSILES = 0x0004;
const USA_IMMUNITY_ILLUSION = 0x0008;
const USA_IMMUNITY_COLD = 0x0010;
const USA_IMMUNITY_MAGIC = 0x0020;
const USA_IMMUNITY_DEATH = 0x0040;
const USA_IMMUNITY_POISON = 0x0080;
const USA_IMMUNITY_WEAPON = 0x0100;
const USA_LUCKY = 0x0400;
const USA_CASTER_20 = 0x2000;
const USA_CASTER_40 = 0x4000;
const USA_CASTER_MASK = USA_CASTER_20 | USA_CASTER_40;

const USA2_IMMOLATION = 0x08;
const USA2_CAUSE_FEAR = 0x20;
const BU_ATTRIBS2_RESIST_ALL = 0x40;
const BU_ATTRIBS2_HOLY_BONUS = 0x80;

const UA_FANTASTIC = 0x0001;
const UA_LARGE_SHIELD = 0x0002;
const UA_INVISIBILITY = 0x0040;
const UA_CREATE_UNDEAD = 0x0080;
const UA_LONG_RANGE = 0x0100;
const UA_NONCORPOREAL = 0x0800;
const UA_NEGATE_FIRST_STRIKE = 0x8000;

// `Move_Flags` bit 0x02: the rows carrying it are the ships (Trireme, Galley, Warship, Floating
// Island), and the loader's city rule tests it (`combat.c` 131:0x761FE).
const MV_SAILING = 0x0002;
// `Move_Flags` bit 0x08, flying (`dos_globals.h`).
const MV_FLYING = 0x0008;
// `Move_Flags` bits 0x10, teleporting, and 0x80, merging (`dos_globals.h`).
const MV_TELEPORT = 0x0010;
const MV_MERGING = 0x0080;

const BUE_VERTIGO = 0x0001;
const BUE_SHATTER = 0x0010;
const BUE_WEAKNESS = 0x0020;
const BUE_BLACK_SLEEP = 0x0040;
const BUE_WARPED_ATTACK = 0x0080;
const BUE_WARPED_DEFENSE = 0x0100;
const BUE_WARPED_RESIST = 0x0200;
const BUE_HASTE = 0x0800;
const BUE_WEB = 0x1000;

const UM_WEAPON_QUALITY_MASK = 0x03;
const UM_CHAOS_CHANNELS_BREATH = 0x10;
const UM_UNDEAD = 0x20;

const ATT_ARMOR_PIERCING = 0x0001;
const ATT_FIRST_STRIKE = 0x0002;
const ATT_POISON = 0x0004;
const ATT_LIFE_STEAL = 0x0008;
const ATT_DOOM_DAMAGE = 0x0010;
const ATT_DESTRUCTION = 0x0020;
const ATT_ILLUSIONARY = 0x0040;
const ATT_STONING_TOUCH = 0x0080;
const ATT_DEATH_TOUCH = 0x0200;
const ATT_DISPEL_EVIL = 0x0800;

const RACE_FIRST_FANTASTIC = 0x0F;
const rt_Chaos = 0x12;
const rt_Death = 0x14;

// `dos_globals.h`. A stored `ranged_type` of 0xFF (-1) is no ranged attack (F398, *RAT_NONE*).
const RAT_NONE = -1;
const RAT_CLASS_BOULDER = 1;
const RAT_CLASS_MISSILE = 2;
const RAT_CLASS_MAGIC = 3;
const RAT_ROCK = 10;
const RAT_BOW = 20;
const RAT_FIREBALL = 31;
const RAT_SORCERY = 32;
const RAT_SPRITE = 37;
const RAT_THROWN = 100;
const RAT_FIRE_BREATH = 101;
const RAT_LIGHTNING_BREATH = 102;
const RAT_STONING_GAZE = 103;
const RAT_MULTIPLE_GAZE = 104;
const RAT_DEATH_GAZE = 105;
// `dos_globals.h`, the floor `Battle_Unit_Has_Ranged_Attack` compares against.
const RAT_RANGED_FLOOR = 0;
// Match the signed division in `combat.c`, `Battle_Unit_Attack_Immunities`
// (131:0x99218, 0x99235): integer division of the signed byte truncates toward zero.
const RAT_CLASS_DIVISOR = 10;
function RAT_CLASS(value) { return Math.trunc(value / RAT_CLASS_DIVISOR); }

const HA_CONSTITUTION = 0x00001000;
const HA_SUPER_CONSTITUTION = 0x00002000;
// Hero-template masks read by BU_Apply_Hero_Abilities, Calc_Battlefield_Bonuses and
// Combat_Effective_Resistance (`Reference docs/DOS reconstructed/R6.1f.evidence.md`,
// `R6.5d.evidence.md`, `R6.2d.evidence.md`).
const HA_LEADERSHIP = 0x00000001;
const HA_SUPER_LEADERSHIP = 0x00000002;
const HA_BLADEMASTER = 0x00000040;
const HA_SUPER_BLADEMASTER = 0x00000080;
const HA_MIGHT = 0x00008000;
const HA_SUPER_MIGHT = 0x00010000;
const HA_ARCANE_POWER = 0x00040000;
const HA_SUPER_ARCANE_POWER = 0x00080000;
const HA_PRAYERMASTER = 0x01000000;
const HA_SUPER_PRAYERMASTER = 0x02000000;
const HA_SUPER_AGILITY = 0x04000000;
const HA_LUCKY = 0x08000000;
const HA_CHARMED = 0x10000000;
const HA_NOBLE = 0x20000000;
const HA_AGILITY = 0x80000000;
// `unitcalc.c`, section F486 (`Calc_Unit_Level`, F486.calc-unit-level.evidence.md): each
// version's experience thresholds at DS 0x1D74 (`TBL_Experience`, the file image's words; no
// instruction writes them). CP 1.60 keeps 1.31's; CoM 1's are its own
// (`F449.5c.com1-level-creation.evidence.md`, *`Calc_Unit_Level`*).
const DOS_TBL_EXPERIENCE = (() => {
  const mom = Object.freeze([0, 20, 60, 120, 200, 300, 450, 600, 1000]);
  return Object.freeze({ 'mom_1.31': mom, 'mom_cp_1.60.00': mom,
    'com_6.08': Object.freeze([0, 30, 80, 180, 300, 550, 900, 1400, 2000]) });
})();
// The Fantastic unit-type rows the game also makes from a normal unit in place, in the order of
// the conversions that make them (`in_place_conversion`, `native/prepare.c`): each conversion
// stores the row over the unit's `_UNITS[].type` and writes XP 0 and Level 0, but not `mutations`
// or `enchantments`, so the unit keeps its weapon quality and its enchantments. Zombies, 0xAE:
// the post-combat routine's Zombie Mastery branch (`Post_Combat_Zombie_Mastery_Branch`,
// 131:0x9C441, 160:0x9C460). Werewolves, 0xA8, SPELLDAT record 173's word +0x20: Lycanthropy
// (`Cast_Lycanthropy`, 131:0xADA5A) (`Reference docs/DOS reconstructed/
// F778.in-place-conversions.evidence.md`). The binary's other byte stores of `_UNITS[].type` are
// `Create_Unit`'s (131:0x97BEA) and 131:0x5F2FF, which restores the type read at 131:0x5F2C1
// (`Reference docs/DOS reconstructed/F774.in-place-conversions.evidence.md`).
const UT_IN_PLACE_FANTASTIC_ROWS = Object.freeze([0xAE, 0xA8]);
// The write cause of each row's conversion (DOS_WRITE_CAUSES, `dos_write_causes.js`).
const UT_IN_PLACE_CONVERSION_CAUSES = Object.freeze(['zombieMastery', 'lycanthropy']);
// High Men Spearmen's row, the unit a roster card of an in-place row was converted from (CLAUDE.md,
// *Rulings*: a card that states an already-converted unit).
const UT_HIGH_MEN_SPEARMEN = 0x68;
// The unit types `Battle_Unit_Is_Summoned_Creature` names (131:0x9F0B2; `combat.c`): SPELLDAT
// records 90, 30, 60, 45 and 66's word +0x20, Fire Elemental, Earth Elemental, Phantom Beast,
// Phantom Warriors and Air Elemental, and the literal Demon 0xA9 (131:0x9F11E). The Undead marker
// refuses a Fantastic unit of one (CLAUDE.md, *Rulings*; `F777.undead-paths.evidence.md`). In
// MoM 1.31 and CP 1.60 they are the types that exist only as combat summons, so a roster card of
// one states a unit summoned during the combat (`card_summoned_in_combat`, `native/translate.c`;
// `SUM.mom-combat-summons.evidence.md`).
const UT_COMBAT_SUMMON_ROWS = Object.freeze([0x9E, 0xBB, 0xBF, 0xC0, 0xC2, 0xA9]);

const CMB_NODE_SORCERY = 0;
const CMB_NODE_NATURE = 1;
const CMB_NODE_CHAOS = 2;

// `combat.c`: the one `walls[]` word value `Combat_Grid_Cell_Has_City_Wall` accepts
// (F413). A segment holding 2 is damaged by Wall Crusher (CLAUDE.md, *Rulings*); the globals'
// damaged City walls state it on every outer segment (`DOS_SUPPORT_TABLES`).
const WALLS_CELL_UNKNOWN_1 = 1;
const WALLS_CELL_DAMAGED = 2;
// The combat grid: `combat.c`'s row length (`COMBAT_GRID_WIDTH`), and the column 0..0x14 and row 0..0x15 a
// battlefield grid writer clamps to (F426, *Callee battlefield writes*, 131:0xDB876..0xDB890).
const COMBAT_GRID_WIDTH = 21;
const COMBAT_GRID_ROWS = 22;
// The grid fill's move-target byte 0xFF (`combat.c`, section F544, 131:0x6D6FD) as the click
// handler reads it sign-extended: the byte CoM 1's fill leaves on a defender's square that a
// Teleporting or Merging attacker can move to (F449.3, *The grid fill*).
const CMB_GRID_MOVE_TARGET = -1;

const OE_CRUSADE = 0x11;
const OE_HOLY_ARMS = 0x13;
const OE_CHARM_OF_LIFE = 0x15;
// The `players[].Globals[]` index CoM 1 reads Survival Instinct at (DS:0xA363, com1:0x8F277).
const OE_SURVIVAL_INSTINCT = 0x17;

// `combat.c`: the engine's true word, and what `Check_Attack_Ranged` returns.
const ST_TRUE = 1;
const CHECK_RANGED_VISIBLE = 0;
const CHECK_RANGED_INVISIBLE = 1;
const CHECK_RANGED_DARKNESS = 2;

// `combat.c`: `BU_ProcessAttack`'s counterattack flag.
const BU_PA_OWN_ATTACK = 0;
const BU_PA_COUNTERATTACK = 1;

// `combat.c`: the magic realms the attack routines pass.
const sbr_NONE = -1;
const sbr_Nature = 0;
const sbr_Sorcery = 1;
const sbr_Chaos = 2;
const sbr_Life = 3;
const sbr_Death = 4;
const sbr_Arcane = 5;

// `combat.c`: `Battle_Unit_Defense_Special`'s Large Shield defense.
const MOM_LARGE_SHIELD_DEFENSE = 2;

// `dos_globals.h`: the spell-damage routine's area flag.
const ATT_AREA = 0x1000;

// `combat.c`: the value `BU_ApplyDamage` saturates each damage kind at.
const BU_DAMAGE_CEILING = 200;

// The battle-unit array's size: the loader marks 36 slots (`combat.c` 131:0x75D98..0x75DC5).
const DOS_BATTLE_UNIT_SLOTS = 36;

// --- `SPELLDAT.LBX` records the ported cast routines read (MoM 1.31) ---
//
// The live table is the LBX's records, stride 0x24, at the far pointer DS:0x912C (F322,
// *Named record and live-table binding*). Each record here states the bytes the cast routines
// read: the class (`type`, +0x15), the realm (+0x17), the eligibility byte (+0x18) and the effect
// words (+0x20, +0x22). A byte no ported read of that record needs is `null`, and reading it halts.
//   - 67, Mind Storm: F250.3.mind-truesight.evidence.md, *Packet* (the MoM 1.31 record's bytes).
//   - 5, Web: F662.web.evidence.md, *Result* and *Inputs and packet* (the record's bytes).
//   - 70, Haste: F313.D.evidence.md, *Result* (the record and its effect words, which the Haste
//     path does not read) and `combat.c` section F313.D (`SPELLDAT_CLASS_UNKNOWN_01`, its class).
//   - 162, Weakness: F322.evidence.md, *Named record and live-table binding*.
//   - 165, Black Sleep: F323.evidence.md (class, realm and mask table).
//   - 53, Vertigo: F324.evidence.md (the record at 0x998).
//   - 88, Shatter: A32.evidence.md, *Data binding*.
//   - 89, Warp Creature: F250.3.warp.evidence.md, *Named routing and scope* (class 5, realm byte
//     2). No ported path reads its effect words.
//   - 51 Blur, 102 Metal Fires, 140 Prayer, 151 High Prayer, 174 Black Prayer, 128 True Light,
//     169 Darkness, 108 Warp Reality, 74 Mass Invisibility:
//     F402.combat-enchantment-store.evidence.md, *The store* (class 0x0A and the word +0x20, which
//     the store reads as the record's `combat_enchantments[]` slot). The prefix's tail reads
//     their realm byte only to choose its display calls' arguments, which the port does not make.
//     Mass Invisibility's eligibility byte, 0xFF in both builds' SPELLDAT.LBX (record 0x4A at file
//     0xC8C), is read from the file: F405 lists only the records it names.
//   - 63, Wind Walking: read from both builds' SPELLDAT.LBX (record 0x3F at file 0xB00), which
//     F405 does not list: class 1, Sorcery, eligibility 1, and the word +0x22 0x0001, the
//     persistent record's `UE_WIND_WALKING` (`native/engine_constants.h`).
//   - The unit enchantments the card offers, Chaos Channels (93), and every record's
//     eligibility: F405.spell-eligibility.evidence.md, *Records* (read from SPELLDAT.LBX; the
//     class and mask agree with F404.target-screen.evidence.md, *Tests per record*).
//   - 96, Fireball: `spelldat.c` (D22.evidence.md). The spell-damage routine reads its realm and
//     its direct-damage bytes by name: `strength` (+0x20), `immunities` (+0x21) and
//     `attributes` (+0x22), which are the effect words' bytes; no ported path reads the words.
//   - 130, Heroism, and 201, Magic Spirit: F486.calc-unit-level.evidence.md, *Data*. The level
//     routine reads only Magic Spirit's word +0x20 (`effect_lo` here), as the bound its unit-type
//     test compares below (131:0x97654).
//   - 173, Lycanthropy: F778.in-place-conversions.evidence.md, *Lycanthropy*. The routine reads
//     only the low byte of its word +0x20 (`effect_lo` here), the unit type it stores (131:0xADA48).
// `eligibility` is the byte the spellbook builder tests (F405.spell-eligibility.evidence.md, *The
// spellbook builder*): a record is in the overland book when it is 0..4 and not 5, and in the
// combat book when it is not 1 or 5.
const SPELL_WEB = 0x05;
const SPELL_VERTIGO = 0x35;
const SPELL_MIND_STORM = 0x43;
const SPELL_HASTE_131 = 0x46;
const SPELL_SHATTER = 0x58;
const SPELL_WARP_CREATURE = 0x59;
const SPELL_WEAKNESS = 0xA2;
const SPELL_BLACK_SLEEP = 0xA5;
const SPELL_BLUR = 0x33;
const SPELL_METAL_FIRES = 0x66;
const SPELL_PRAYER = 0x8C;
const SPELL_HIGH_PRAYER = 0x97;
const SPELL_BLACK_PRAYER = 0xAE;
const SPELL_TRUE_LIGHT = 0x80;
const SPELL_DARKNESS = 0xA9;
const SPELL_WARP_REALITY = 0x6C;
const SPELL_MASS_INVISIBILITY = 0x4A;
const SPELL_RESIST_ELEMENTS = 0x02;
const SPELL_GIANT_STRENGTH = 0x04;
const SPELL_STONE_SKIN = 0x07;
const SPELL_WATER_WALKING = 0x08;
const SPELL_ELEMENTAL_ARMOR = 0x15;
const SPELL_IRON_SKIN = 0x18;
const SPELL_RESIST_MAGIC = 0x29;
const SPELL_GUARDIAN_WIND = 0x2C;
const SPELL_FLIGHT = 0x38;
const SPELL_INVISIBILITY = 0x3E;
const SPELL_WIND_WALKING = 0x3F;
const SPELL_MAGIC_IMMUNITY = 0x45;
const SPELL_ELDRITCH_WEAPON = 0x56;
const SPELL_CHAOS_CHANNELS = 0x5D;
const SPELL_FLAME_BLADE = 0x5E;
const SPELL_IMMOLATION = 0x63;
const SPELL_FIREBALL = 0x60;
const SPELL_CLASS_DIRECT_DAMAGE_VARIABLE = 0x16;
const SPELL_BLESS = 0x79;
const SPELL_HOLY_WEAPON = 0x7C;
const SPELL_HOLY_ARMOR = 0x7E;
const SPELL_HEROISM = 0x82;
const SPELL_TRUE_SIGHT = 0x83;
const SPELL_MAGIC_SPIRIT = 0xC9;
const SPELL_LYCANTHROPY = 0xAD;
const SPELL_LIONHEART = 0x8D;
const SPELL_INVULNERABILITY = 0x8F;
const SPELL_RIGHTEOUSNESS = 0x90;
const SPELL_CLOAK_OF_FEAR = 0xA4;
const SPELL_BLACK_CHANNELS = 0xAF;
const SPELL_BERSERK = 0xB3;
const SPELL_WRAITH_FORM = 0xB5;
// The records CoM 1's `SPELLDAT.LBX` holds at another index than MoM 1.31's, or that 1.31's
// records the port states do not name; the index is CoM 1's (DOS_SPELL_DATA, below).
const SPELL_LAND_LINKING_COM1 = 0x10;
const SPELL_FOCUS_MAGIC_COM1 = 0x2F;
const SPELL_SPELL_LOCK = 0x36;
const SPELL_FLAME_BLADE_COM1 = 0x56;
const SPELL_ENDURANCE = 0x7B;
const SPELL_WRAITH_FORM_COM1 = 0xA8;
const SPELL_BLOOD_LUST_COM1 = 0xB3;
const SPELL_STASIS_COM1 = 0x44;
const SPELL_HASTE_COM1 = 0x4D;
const SPELL_BLUR_COM1 = 0x30;
const SPELL_WARP_REALITY_COM1 = 0x75;
const SPELL_SUPREME_LIGHT_COM1 = 0x98;
const SPELL_TERROR_COM1 = 0xB5;
const SPELL_MYSTIC_SURGE_COM1 = 0x5E;
const SPELL_RAISE_DEAD = 0x89;
const SPELL_EXALTATION_COM1 = 0x94;
const SPELL_ANIMATE_DEAD = 0xC3;
const SPELL_CLASS_UNIT_ENCHANTMENT = 0x01;
const SPELL_CLASS_UNKNOWN_05 = 0x05;
const SPELL_CLASS_UNKNOWN_0F = 0x0F;
const SPELL_CLASS_UNKNOWN_0A = 0x0A;
const SPELL_CLASS_SPECIAL_CURSE = 0x0D;
const SPELL_CLASS_MENTAL_CURSE = 0x0E;
const SPELL_CLASS_MUNDANE_CURSE = 0x10;
const DOS_SPELL_DATA_131 = Object.freeze({
  [SPELL_VERTIGO]: Object.freeze({ name: 'Vertigo', type: SPELL_CLASS_SPECIAL_CURSE,
    magic_realm: sbr_Sorcery, eligibility: -1, effect_lo: 0x0001, effect_hi: 0x0000 }),
  [SPELL_MIND_STORM]: Object.freeze({ name: 'Mind Storm', type: SPELL_CLASS_MENTAL_CURSE,
    magic_realm: sbr_Sorcery, eligibility: -1, effect_lo: 0x0008, effect_hi: 0x0000 }),
  [SPELL_WEB]: Object.freeze({ name: 'Web', type: SPELL_CLASS_MENTAL_CURSE,
    magic_realm: sbr_Nature, eligibility: -2, effect_lo: 0x1000, effect_hi: 0x0000 }),
  [SPELL_HASTE_131]: Object.freeze({ name: 'Haste', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: null, eligibility: -1, effect_lo: 0x0800, effect_hi: 0x0000 }),
  [SPELL_SHATTER]: Object.freeze({ name: 'Shatter', type: SPELL_CLASS_MUNDANE_CURSE,
    magic_realm: sbr_Chaos, eligibility: -1, effect_lo: 0x0010, effect_hi: 0x0000 }),
  [SPELL_WARP_CREATURE]: Object.freeze({ name: 'Warp Creature', type: SPELL_CLASS_UNKNOWN_05,
    magic_realm: sbr_Chaos, eligibility: -1, effect_lo: null, effect_hi: null }),
  [SPELL_WEAKNESS]: Object.freeze({ name: 'Weakness', type: SPELL_CLASS_SPECIAL_CURSE,
    magic_realm: sbr_Death, eligibility: -1, effect_lo: 0x0020, effect_hi: 0x0000 }),
  [SPELL_BLACK_SLEEP]: Object.freeze({ name: 'Black Sleep', type: SPELL_CLASS_SPECIAL_CURSE,
    magic_realm: sbr_Death, eligibility: -1, effect_lo: 0x0040, effect_hi: 0x0000 }),
  [SPELL_BLUR]: Object.freeze({ name: 'Blur', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -2, effect_lo: 0x001C, effect_hi: null }),
  [SPELL_METAL_FIRES]: Object.freeze({ name: 'Metal Fires', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -1, effect_lo: 0x000A, effect_hi: null }),
  [SPELL_PRAYER]: Object.freeze({ name: 'Prayer', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -1, effect_lo: 0x000C, effect_hi: null }),
  [SPELL_HIGH_PRAYER]: Object.freeze({ name: 'High Prayer', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -1, effect_lo: 0x000E, effect_hi: null }),
  [SPELL_BLACK_PRAYER]: Object.freeze({ name: 'Black Prayer', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -1, effect_lo: 0x0006, effect_hi: null }),
  [SPELL_TRUE_LIGHT]: Object.freeze({ name: 'True Light', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -1, effect_lo: 0x0000, effect_hi: null }),
  [SPELL_DARKNESS]: Object.freeze({ name: 'Darkness', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -1, effect_lo: 0x0002, effect_hi: null }),
  [SPELL_WARP_REALITY]: Object.freeze({ name: 'Warp Reality', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -1, effect_lo: 0x0004, effect_hi: null }),
  [SPELL_MASS_INVISIBILITY]: Object.freeze({ name: 'Mass Invisibility', type: SPELL_CLASS_UNKNOWN_0A,
    magic_realm: null, eligibility: -1, effect_lo: 0x0016, effect_hi: null }),
  [SPELL_RESIST_ELEMENTS]: Object.freeze({ name: 'Resist Elements', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 2, effect_lo: 0x0200, effect_hi: 0x0000 }),
  [SPELL_GIANT_STRENGTH]: Object.freeze({ name: 'Giant Strength', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x0800 }),
  [SPELL_STONE_SKIN]: Object.freeze({ name: 'Stone Skin', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 0, effect_lo: 0x0800, effect_hi: 0x0000 }),
  [SPELL_WATER_WALKING]: Object.freeze({ name: 'Water Walking', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 1, effect_lo: 0x0100, effect_hi: 0x0000 }),
  [SPELL_ELEMENTAL_ARMOR]: Object.freeze({ name: 'Elemental Armor', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 2, effect_lo: 0x0400, effect_hi: 0x0000 }),
  [SPELL_IRON_SKIN]: Object.freeze({ name: 'Iron Skin', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 0, effect_lo: 0x1000, effect_hi: 0x0000 }),
  [SPELL_RESIST_MAGIC]: Object.freeze({ name: 'Resist Magic', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 2, effect_lo: 0x0000, effect_hi: 0x0004 }),
  [SPELL_GUARDIAN_WIND]: Object.freeze({ name: 'Guardian Wind', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 2, effect_lo: 0x0002, effect_hi: 0x0000 }),
  [SPELL_FLIGHT]: Object.freeze({ name: 'Flight', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 2, effect_lo: 0x0000, effect_hi: 0x0002 }),
  [SPELL_INVISIBILITY]: Object.freeze({ name: 'Invisiblity', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 0, effect_lo: 0x8000, effect_hi: 0x0000 }),
  [SPELL_WIND_WALKING]: Object.freeze({ name: 'Wind Walking', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 1, effect_lo: 0x0000, effect_hi: 0x0001 }),
  [SPELL_MAGIC_IMMUNITY]: Object.freeze({ name: 'Magic Immunity', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 2, effect_lo: 0x0000, effect_hi: 0x0008 }),
  [SPELL_ELDRITCH_WEAPON]: Object.freeze({ name: 'Eldritch Weapon', type: SPELL_CLASS_UNKNOWN_0F,
    magic_realm: sbr_Chaos, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x0020 }),
  [SPELL_CHAOS_CHANNELS]: Object.freeze({ name: 'Chaos Channels', type: SPELL_CLASS_UNKNOWN_05,
    magic_realm: sbr_Chaos, eligibility: 1, effect_lo: 0x0000, effect_hi: 0x0000 }),
  [SPELL_FLAME_BLADE]: Object.freeze({ name: 'Flame Blade', type: SPELL_CLASS_UNKNOWN_0F,
    magic_realm: sbr_Chaos, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x0010 }),
  [SPELL_IMMOLATION]: Object.freeze({ name: 'Immolation', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Chaos, eligibility: 0, effect_lo: 0x0001, effect_hi: 0x0000 }),
  [SPELL_FIREBALL]: Object.freeze({ name: 'Fireball', type: SPELL_CLASS_DIRECT_DAMAGE_VARIABLE,
    magic_realm: sbr_Chaos, eligibility: -1, effect_lo: null, effect_hi: null,
    strength: 5, immunities: USA_IMMUNITY_FIRE | USA_IMMUNITY_MAGIC, attributes: ATT_AREA }),
  [SPELL_BLESS]: Object.freeze({ name: 'Bless', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Life, eligibility: 2, effect_lo: 0x0000, effect_hi: 0x0200 }),
  [SPELL_HOLY_WEAPON]: Object.freeze({ name: 'Holy Weapon', type: SPELL_CLASS_UNKNOWN_0F,
    magic_realm: sbr_Life, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x0080 }),
  [SPELL_HOLY_ARMOR]: Object.freeze({ name: 'Holy Armor', type: SPELL_CLASS_UNKNOWN_0F,
    magic_realm: sbr_Life, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x2000 }),
  [SPELL_HEROISM]: Object.freeze({ name: 'Heroism', type: SPELL_CLASS_UNKNOWN_0F,
    magic_realm: sbr_Life, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x0100 }),
  [SPELL_MAGIC_SPIRIT]: Object.freeze({ name: 'Magic Spirit', type: null,
    magic_realm: null, eligibility: null, effect_lo: 0x009A, effect_hi: null }),
  [SPELL_LYCANTHROPY]: Object.freeze({ name: 'Lycanthropy', type: null,
    magic_realm: null, eligibility: null, effect_lo: 0x00A8, effect_hi: null }),
  [SPELL_TRUE_SIGHT]: Object.freeze({ name: 'True Sight', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Life, eligibility: 2, effect_lo: 0x0000, effect_hi: 0x0040 }),
  [SPELL_LIONHEART]: Object.freeze({ name: 'Lionheart', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Life, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x0400 }),
  [SPELL_INVULNERABILITY]: Object.freeze({ name: 'Invulnerability', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Life, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x8000 }),
  [SPELL_RIGHTEOUSNESS]: Object.freeze({ name: 'Righteousness', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Life, eligibility: 2, effect_lo: 0x0000, effect_hi: 0x4000 }),
  [SPELL_CLOAK_OF_FEAR]: Object.freeze({ name: 'Cloak of Fear', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Death, eligibility: 0, effect_lo: 0x0008, effect_hi: 0x0000 }),
  [SPELL_BLACK_CHANNELS]: Object.freeze({ name: 'Black Channels', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Death, eligibility: 1, effect_lo: 0x0010, effect_hi: 0x0000 }),
  [SPELL_BERSERK]: Object.freeze({ name: 'Berserk', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Death, eligibility: -2, effect_lo: 0x0004, effect_hi: 0x0000 }),
  [SPELL_WRAITH_FORM]: Object.freeze({ name: 'Wraith Form', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Death, eligibility: 0, effect_lo: 0x0020, effect_hi: 0x0000 }),
});

// Each DOS version's stated SPELLDAT records. CP 1.60's `SPELLDAT.LBX` differs from 1.31's only at
// record +0x13 (`AI_Group`) and +0x14 (`AI_Value`), which no record above states
// (F789.cp160-diff-map.md, *Data*), so its stated records are 1.31's bytes.
// CoM 1 states the records its ported reads need, from its `SPELLDAT.LBX` (md5
// b57bfafec2566306b25ac74bce1bd770; record i at file 0x224 + i*0x24, as 1.31's):
//   - 0x60, Fireball, which the click's Immolation and Wall of Fire calls read
//     (`Apply_Battle_Unit_Damage_From_Spell`, native/attack_calls.c): +0x17 (realm 2, Chaos),
//     +0x20 (strength 12), +0x21 (immunities 0x21) and +0x22 (attributes 0x1000);
//   - the unit enchantments the card offers, each a record of class 1 or 15 that the overland
//     cast routine's class-1/15 case reads (`OverlandCast_B29D4`, native/overland.c;
//     F404.target-screen.evidence.md, *What the class-1/15 case admits in CoM 1*, whose class,
//     mask and eligibility columns these bytes agree with): its class (+0x15), realm (+0x17),
//     eligibility (+0x18), casting cost (+0x1A), which the spell-load helper reads for the common
//     exit's thresholds (com1:0xB2AFD; F250.3.overland.evidence.md, *CoM 1 check*), and the effect
//     words (+0x20, +0x22), the mask the screen tests and the writer ORs;
//   - the combat spells the card offers that the combat target screen and resolver read
//     (`Combat_Spell_Target_Screen`, `Spell_Resolve`, native/combat_casts.c;
//     F449.5e.com1-spell-resolution.evidence.md, *The control set's combat-castable spells*,
//     whose record, class and store columns these bytes agree with): the class, the realm, which
//     the screen's immunity tests and the resistance check read, the eligibility, and the effect
//     words the screen's existing-effect test and the resolver's stores read;
//   - the combat enchantments the card and the globals offer, each of class 10, which the
//     resolver's class-10/21 case reads (`F402_Resolve_Combat_Enchantment`, native/combat_casts.c;
//     F449.5e, *The control set's combat-castable spells*, whose record and slot columns these
//     bytes agree with): the class, the eligibility, which makes each a combat cast, and the
//     effect word +0x20, the attacker's slot. CoM 1's record 0x66 is Blazing March, at Metal
//     Fires' 1.31 index;
//   - the conversions and returns (F457.4): Chaos Channels 93 (class 5, eligibility 1), which the
//     overland routine's class-5 case sends to its screen; Mystic Surge 94 (class 1, high word
//     0x0020, its own enchantment bit, which the grant draws are taken to select); Raise Dead 137,
//     Exaltation 148 and Animate Dead 195 (class 5, combat casts), which the screen's class-5 body
//     and the resolver's class-5 case compare by index; and Lycanthropy 173, whose word +0x20 the
//     in-place conversion stores (com1:0xADA48, as 1.31's).
// Their other fields are read by no ported routine; `Calc_Unit_Level`'s type gate is an
// immediate in CoM 1 (F449.5c, *`Calc_Unit_Level`*).
const DOS_SPELL_DATA = Object.freeze({
  'mom_1.31': DOS_SPELL_DATA_131,
  'mom_cp_1.60.00': DOS_SPELL_DATA_131,
  'com_6.08': Object.freeze({
    [SPELL_FIREBALL]: Object.freeze({ name: 'Fireball', type: null, magic_realm: sbr_Chaos,
      eligibility: null, effect_lo: null, effect_hi: null, strength: 12,
      immunities: USA_IMMUNITY_FIRE | USA_IMMUNITY_MAGIC, attributes: ATT_AREA }),
    [SPELL_RESIST_ELEMENTS]: Object.freeze({ name: 'Resist Elements',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Nature, eligibility: 2,
      casting_cost: 5, effect_lo: 0x0200, effect_hi: 0x0000 }),
    [SPELL_WATER_WALKING]: Object.freeze({ name: 'Water Walking',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Nature, eligibility: 1,
      casting_cost: 20, effect_lo: 0x0100, effect_hi: 0x0000 }),
    [SPELL_LAND_LINKING_COM1]: Object.freeze({ name: 'Land Linking',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Nature, eligibility: 1,
      casting_cost: 50, effect_lo: 0x0080, effect_hi: 0x0000 }),
    [SPELL_ELEMENTAL_ARMOR]: Object.freeze({ name: 'Elemental Armor',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Nature, eligibility: 2,
      casting_cost: 18, effect_lo: 0x0400, effect_hi: 0x0000 }),
    [SPELL_IRON_SKIN]: Object.freeze({ name: 'Iron Skin',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Nature, eligibility: 0,
      casting_cost: 24, effect_lo: 0x1000, effect_hi: 0x0000 }),
    [SPELL_RESIST_MAGIC]: Object.freeze({ name: 'Resist Magic',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Sorcery, eligibility: 2,
      casting_cost: 8, effect_lo: 0x0000, effect_hi: 0x0004 }),
    [SPELL_GUARDIAN_WIND]: Object.freeze({ name: 'Guardian Wind',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Sorcery, eligibility: 2,
      casting_cost: 6, effect_lo: 0x0002, effect_hi: 0x0000 }),
    [SPELL_FOCUS_MAGIC_COM1]: Object.freeze({ name: 'Focus Magic',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Sorcery, eligibility: 1,
      casting_cost: 80, effect_lo: 0x0800, effect_hi: 0x0000 }),
    [SPELL_SPELL_LOCK]: Object.freeze({ name: 'Spell Lock',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Sorcery, eligibility: 1,
      casting_cost: 100, effect_lo: 0x4000, effect_hi: 0x0000 }),
    [SPELL_FLIGHT]: Object.freeze({ name: 'Flight',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Sorcery, eligibility: 2,
      casting_cost: 22, effect_lo: 0x0000, effect_hi: 0x0002 }),
    [SPELL_INVISIBILITY]: Object.freeze({ name: 'Invisibility',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Sorcery, eligibility: 0,
      casting_cost: 30, effect_lo: 0x8000, effect_hi: 0x0000 }),
    [SPELL_WIND_WALKING]: Object.freeze({ name: 'Wind Walking',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Sorcery, eligibility: 1,
      casting_cost: 200, effect_lo: 0x0000, effect_hi: 0x0001 }),
    [SPELL_MAGIC_IMMUNITY]: Object.freeze({ name: 'Magic Immunity',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Sorcery, eligibility: 2,
      casting_cost: 36, effect_lo: 0x0000, effect_hi: 0x0008 }),
    [SPELL_FLAME_BLADE_COM1]: Object.freeze({ name: 'Flame Blade',
      type: SPELL_CLASS_UNKNOWN_0F, magic_realm: sbr_Chaos, eligibility: 0,
      casting_cost: 10, effect_lo: 0x0000, effect_hi: 0x0010 }),
    [SPELL_IMMOLATION]: Object.freeze({ name: 'Immolation',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Chaos, eligibility: 0,
      casting_cost: 12, effect_lo: 0x0001, effect_hi: 0x0000 }),
    [SPELL_BLESS]: Object.freeze({ name: 'Bless',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Life, eligibility: 2,
      casting_cost: 7, effect_lo: 0x0000, effect_hi: 0x0200 }),
    [SPELL_ENDURANCE]: Object.freeze({ name: 'Endurance',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Life, eligibility: 1,
      casting_cost: 60, effect_lo: 0x2000, effect_hi: 0x0000 }),
    [SPELL_HOLY_WEAPON]: Object.freeze({ name: 'Holy Weapon',
      type: SPELL_CLASS_UNKNOWN_0F, magic_realm: sbr_Life, eligibility: 0,
      casting_cost: 8, effect_lo: 0x0000, effect_hi: 0x0080 }),
    [SPELL_HOLY_ARMOR]: Object.freeze({ name: 'Holy Armor',
      type: SPELL_CLASS_UNKNOWN_0F, magic_realm: sbr_Life, eligibility: 1,
      casting_cost: 50, effect_lo: 0x0000, effect_hi: 0x2000 }),
    [SPELL_HEROISM]: Object.freeze({ name: 'Heroism',
      type: SPELL_CLASS_UNKNOWN_0F, magic_realm: sbr_Life, eligibility: 0,
      casting_cost: 15, effect_lo: 0x0000, effect_hi: 0x0100 }),
    [SPELL_TRUE_SIGHT]: Object.freeze({ name: 'True Sight',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Life, eligibility: 2,
      casting_cost: 15, effect_lo: 0x0000, effect_hi: 0x0040 }),
    [SPELL_LIONHEART]: Object.freeze({ name: 'Lionheart',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Life, eligibility: 0,
      casting_cost: 36, effect_lo: 0x0000, effect_hi: 0x0400 }),
    [SPELL_INVULNERABILITY]: Object.freeze({ name: 'Invulnerability',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Life, eligibility: 0,
      casting_cost: 30, effect_lo: 0x0000, effect_hi: 0x8000 }),
    [SPELL_CLOAK_OF_FEAR]: Object.freeze({ name: 'Cloak of Fear',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Death, eligibility: 0,
      casting_cost: 12, effect_lo: 0x0008, effect_hi: 0x0000 }),
    [SPELL_WRAITH_FORM_COM1]: Object.freeze({ name: 'Wraith Form',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Death, eligibility: 0,
      casting_cost: 13, effect_lo: 0x0020, effect_hi: 0x0000 }),
    [SPELL_BLOOD_LUST_COM1]: Object.freeze({ name: 'Blood Lust',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Death, eligibility: 1,
      casting_cost: 50, effect_lo: 0x0004, effect_hi: 0x0000 }),
    [SPELL_WEB]: Object.freeze({ name: 'Web', type: SPELL_CLASS_MENTAL_CURSE,
      magic_realm: sbr_Nature, eligibility: -2, effect_lo: 0x1000, effect_hi: 0x0000 }),
    [SPELL_VERTIGO]: Object.freeze({ name: 'Vertigo', type: SPELL_CLASS_SPECIAL_CURSE,
      magic_realm: sbr_Sorcery, eligibility: -1, effect_lo: 0x0001, effect_hi: 0x0000 }),
    [SPELL_MIND_STORM]: Object.freeze({ name: 'Mind Storm', type: SPELL_CLASS_MENTAL_CURSE,
      magic_realm: sbr_Sorcery, eligibility: -1, effect_lo: 0x0008, effect_hi: 0x0000 }),
    [SPELL_HASTE_COM1]: Object.freeze({ name: 'Haste', type: SPELL_CLASS_UNIT_ENCHANTMENT,
      magic_realm: sbr_Sorcery, eligibility: -1, effect_lo: 0x0000, effect_hi: 0x0000 }),
    [SPELL_SHATTER]: Object.freeze({ name: 'Shatter', type: SPELL_CLASS_MUNDANE_CURSE,
      magic_realm: sbr_Chaos, eligibility: -1, effect_lo: 0x0010, effect_hi: 0x0000 }),
    [SPELL_WARP_CREATURE]: Object.freeze({ name: 'Warp Creature', type: SPELL_CLASS_UNKNOWN_05,
      magic_realm: sbr_Chaos, eligibility: -1, effect_lo: 0x0000, effect_hi: 0x0000 }),
    [SPELL_WEAKNESS]: Object.freeze({ name: 'Weakness', type: SPELL_CLASS_SPECIAL_CURSE,
      magic_realm: sbr_Death, eligibility: -1, effect_lo: 0x0020, effect_hi: 0x0000 }),
    [SPELL_BLACK_SLEEP]: Object.freeze({ name: 'Black Sleep', type: SPELL_CLASS_SPECIAL_CURSE,
      magic_realm: sbr_Death, eligibility: -1, effect_lo: 0x0040, effect_hi: 0x0000 }),
    [SPELL_BLUR_COM1]: Object.freeze({ name: 'Blur', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -2, effect_lo: 0x001C, effect_hi: null }),
    [SPELL_MASS_INVISIBILITY]: Object.freeze({ name: 'Mass Invisibility', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x0016, effect_hi: null }),
    [SPELL_METAL_FIRES]: Object.freeze({ name: 'Blazing March', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x000A, effect_hi: null }),
    [SPELL_WARP_REALITY_COM1]: Object.freeze({ name: 'Warp Reality', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x0004, effect_hi: null }),
    [SPELL_PRAYER]: Object.freeze({ name: 'Prayer', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x000C, effect_hi: null }),
    [SPELL_HIGH_PRAYER]: Object.freeze({ name: 'High Prayer', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x000E, effect_hi: null }),
    [SPELL_SUPREME_LIGHT_COM1]: Object.freeze({ name: 'Supreme Light', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x0000, effect_hi: null }),
    [SPELL_DARKNESS]: Object.freeze({ name: 'Darkness', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x0002, effect_hi: null }),
    [SPELL_BLACK_PRAYER]: Object.freeze({ name: 'Black Prayer', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x0006, effect_hi: null }),
    [SPELL_TERROR_COM1]: Object.freeze({ name: 'Terror', type: SPELL_CLASS_UNKNOWN_0A,
      magic_realm: null, eligibility: -1, effect_lo: 0x0010, effect_hi: null }),
    [SPELL_CHAOS_CHANNELS]: Object.freeze({ name: 'Chaos Channels', type: SPELL_CLASS_UNKNOWN_05,
      magic_realm: sbr_Chaos, eligibility: 1, casting_cost: 50, effect_lo: 0x0000,
      effect_hi: 0x0000 }),
    [SPELL_MYSTIC_SURGE_COM1]: Object.freeze({ name: 'Mystic Surge',
      type: SPELL_CLASS_UNIT_ENCHANTMENT, magic_realm: sbr_Chaos, eligibility: -1,
      effect_lo: 0x0000, effect_hi: 0x0020 }),
    [SPELL_RAISE_DEAD]: Object.freeze({ name: 'Raise Dead', type: SPELL_CLASS_UNKNOWN_05,
      magic_realm: sbr_Life, eligibility: -2, effect_lo: 0x0000, effect_hi: 0x0000 }),
    [SPELL_EXALTATION_COM1]: Object.freeze({ name: 'Exaltation', type: SPELL_CLASS_UNKNOWN_05,
      magic_realm: sbr_Life, eligibility: -1, effect_lo: 0x0000, effect_hi: 0x0000 }),
    [SPELL_LYCANTHROPY]: Object.freeze({ name: 'Lycanthropy', type: SPELL_CLASS_UNKNOWN_05,
      magic_realm: sbr_Death, eligibility: 1, casting_cost: 105, effect_lo: 0x00A8,
      effect_hi: 0x0000 }),
    [SPELL_ANIMATE_DEAD]: Object.freeze({ name: 'Animate Dead', type: SPELL_CLASS_UNKNOWN_05,
      magic_realm: sbr_Death, eligibility: -2, effect_lo: 0x004C, effect_hi: 0x0000 }),
  }),
});

// The movement points `Battle_Unit_Moves2`'s movement computation is taken to return, and a custom
// card's row states as its Move_Halves (`dosTranslateCard`): a positive half-point count
// satisfying the click handler's movement test (`combat.c`, section F442, 131:0x6D299).
const DOS_MOVEMENT_LEFT = 1;
