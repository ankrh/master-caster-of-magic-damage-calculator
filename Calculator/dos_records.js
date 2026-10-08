// --- DOS engine records: layouts and constants ---
//
// The engine's own records under the reconstructions' field names, and the per-build constants
// the ported routines test. The MoM 1.31 layouts are the F398 collation
// (`Reference docs/DOS reconstructed/F398.records.evidence.md`); a field that collation marks
// unresolved is absent here, so a store to it does not compile in the native module's recorder
// (`native/recorder.c`). This file is the
// single code home for those layouts: `tools/mom131_oracle.py` and `tools/scan_mom_binary.py` read
// the block between the two `DOS-RECORD-LAYOUTS` markers below as JSON, so it stays JSON.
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
      {"name": "Gold_Melee", "offset": "0x64", "width": 1, "sign": null},
      {"name": "Gold_Ranged", "offset": "0x65", "width": 1, "sign": null},
      {"name": "Gold_Defense", "offset": "0x66", "width": 1, "sign": null},
      {"name": "Gold_Resist", "offset": "0x67", "width": 1, "sign": null},
      {"name": "Gold_Hits", "offset": "0x68", "width": 1, "sign": null},
      {"name": "Grey_Melee", "offset": "0x69", "width": 1, "sign": null},
      {"name": "Grey_Ranged", "offset": "0x6A", "width": 1, "sign": null},
      {"name": "Grey_Defense", "offset": "0x6B", "width": 1, "sign": null},
      {"name": "Grey_Resist", "offset": "0x6C", "width": 1, "sign": null},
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

// The layouts with their hex strings read once into numbers, keyed by field name.
const DOS_LAYOUTS = (() => {
  const out = {};
  for (const [family, layout] of Object.entries(DOS_RECORD_LAYOUTS)) {
    if (family === 'binary') continue;
    const fields = {};
    for (const field of layout.fields) {
      if (fields[field.name]) {
        throw new Error(`DOS_RECORD_LAYOUTS: ${family} names the field '${field.name}' twice.`);
      }
      if (![1, 2, 4].includes(field.width)) {
        throw new Error(`DOS_RECORD_LAYOUTS: ${family}.${field.name} has width ${field.width}.`);
      }
      fields[field.name] = Object.freeze({ ...field, offset: parseInt(field.offset, 16) });
    }
    out[family] = Object.freeze({ family, fields: Object.freeze(fields),
      stride: layout.stride ? parseInt(layout.stride, 16) : null });
  }
  return Object.freeze(out);
})();

// Deliberate HP deviation (CLAUDE.md): these fields hold their calculated integers, while the
// layout keeps the binary's width for decoding game evidence. The native records and the recorder
// type and store them so (dosNativeRecord, DOS_NATIVE_RECORD_FIELDS, `dos_native.js`).
function dosIntegerHPField(family, fieldName) {
  return DOS_RECORD_LAYOUTS.binary === 'mom131' && family === 'BATTLE_UNIT'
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

// A `unit_types` row as a read-only record, decoded from the raw 0x24-byte row.
function dosDecodeUnitTypeRow(bytes) {
  const layout = DOS_LAYOUTS.unit_types;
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
// `unitcalc.c`:26-160 and `combat.c`:52-300 unless noted.

const UE_IMMOLATION = 0x00000001;
const UE_GUARDIAN_WIND = 0x00000002;
const UE_BERSERK = 0x00000004;
const UE_CLOAK_OF_FEAR = 0x00000008;
const UE_BLACK_CHANNELS = 0x00000010;
const UE_WRAITH_FORM = 0x00000020;
const UE_REGENERATION = 0x00000040;
const UE_WATER_WALKING = 0x00000100;
const UE_RESIST_ELEMENTS = 0x00000200;
const UE_ELEMENTAL_ARMOR = 0x00000400;
const UE_STONE_SKIN = 0x00000800;
const UE_IRON_SKIN = 0x00001000;
const UE_INVISIBILITY = 0x00008000;
const UE_WIND_WALKING = 0x00010000;
const UE_FLIGHT = 0x00020000;
const UE_RESIST_MAGIC = 0x00040000;
const UE_MAGIC_IMMUNITY = 0x00080000;
const UE_FLAME_BLADE = 0x00100000;
const UE_ELDRITCH_WEAPON = 0x00200000;
const UE_TRUE_SIGHT = 0x00400000;
const UE_HOLY_WEAPON = 0x00800000;
const UE_HEROISM = 0x01000000;
const UE_BLESS = 0x02000000;
const UE_LION_HEART = 0x04000000;
const UE_GIANT_STRENGTH = 0x08000000;
const UE_HOLY_ARMOR = 0x20000000;
const UE_RIGHTEOUSNESS = 0x40000000;
const UE_INVULNERABILITY = 0x80000000;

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
const UA_REGENERATION = 0x2000;
// The overland target screen's Planar Travel and Wind Walking tests (F404.target-screen.evidence.md,
// *Tests per record*; the executable's Abilities table rows 0x2CFB0, 0x2D000).
const UA_PLANE_SHIFT = 0x0004;
const UA_WIND_WALKING = 0x1000;
const UA_NEGATE_FIRST_STRIKE = 0x8000;

// `Move_Flags` bit 0x02: the rows carrying it are the ships (Trireme, Galley, Warship, Floating
// Island), and the loader's city rule tests it (`combat.c` 131:0x761FE).
const MV_SAILING = 0x0002;
const MV_SWIMMING = 0x0004;
const MV_FLYING = 0x0008;
const MV_TELEPORT = 0x0010;
const MV_MERGING = 0x0080;

const BUE_VERTIGO = 0x0001;
const BUE_MIND_STORM = 0x0008;
const BUE_SHATTER = 0x0010;
const BUE_WEAKNESS = 0x0020;
const BUE_BLACK_SLEEP = 0x0040;
const BUE_WARPED_ATTACK = 0x0080;
const BUE_WARPED_DEFENSE = 0x0100;
const BUE_WARPED_RESIST = 0x0200;
const BUE_UNKNOWN_0400 = 0x0400;
const BUE_HASTE = 0x0800;
const BUE_WEB = 0x1000;

const UM_WEAPON_QUALITY_MASK = 0x03;
const UM_CHAOS_CHANNELS_ARMOR = 0x04;
const UM_CHAOS_CHANNELS_WINGS = 0x08;
const UM_CHAOS_CHANNELS_BREATH = 0x10;
const UM_UNDEAD = 0x20;

const ATT_ARMOR_PIERCING = 0x0001;
const ATT_FIRST_STRIKE = 0x0002;
const ATT_POISON = 0x0004;
const ATT_LIFE_STEAL = 0x0008;
const ATT_DOOM_DAMAGE = 0x0010;
const ATT_AUTOMATIC_DAMAGE = ATT_DOOM_DAMAGE;
const ATT_DESTRUCTION = 0x0020;
const ATT_ILLUSIONARY = 0x0040;
const ATT_STONING_TOUCH = 0x0080;
const ATT_DEATH_TOUCH = 0x0200;
const ATT_DISPEL_EVIL = 0x0800;
const ATT_ELDRITCH_WEAPON = 0x4000;

const rt_Generic = 0x0E;
const RACE_FIRST_FANTASTIC = 0x0F;
const rt_Nature = 0x10;
const rt_Sorcery = 0x11;
const rt_Chaos = 0x12;
const rt_Life = 0x13;
const rt_Death = 0x14;
const RACE_REALM_BIAS = 0x10;

// `unitcalc.c`:162-176. A stored `ranged_type` of 0xFF (-1) is no ranged attack (F398, *RAT_NONE*).
const RAT_NONE = -1;
// `combat.c`:66: the key `Battle_Unit_Attack_Magic_Realm` and `Battle_Unit_Defense_Special` take
// for a melee attack.
const RAT_MELEE_CHANNEL = 0;
const RAT_CLASS_BOULDER = 1;
const RAT_CLASS_MISSILE = 2;
const RAT_CLASS_MAGIC = 3;
const RAT_ROCK = 10;
const RAT_CANNON = 11;
const RAT_BOW = 20;
const RAT_SLING = 21;
const RAT_UNKNOWN = 22;
const RAT_LIGHTNING = 30;
const RAT_FIREBALL = 31;
const RAT_SORCERY = 32;
const RAT_DEATH_BOLT = 33;
const RAT_ICE_BOLT = 34;
const RAT_PRIEST_SHAMAN = 35;
const RAT_DROW = 36;
const RAT_SPRITE = 37;
const RAT_NATURE_BOLT = 38;
const RAT_THROWN = 100;
const RAT_FIRE_BREATH = 101;
const RAT_LIGHTNING_BREATH = 102;
const RAT_STONING_GAZE = 103;
const RAT_MULTIPLE_GAZE = 104;
const RAT_DEATH_GAZE = 105;
// `combat.c`:69, the floor `Battle_Unit_Has_Ranged_Attack` compares against.
const RAT_RANGED_FLOOR = 0;
// Match the signed division in `combat.c`, `Battle_Unit_Attack_Immunities`
// (131:0x99218, 0x99235): integer division of the signed byte truncates toward zero.
const RAT_CLASS_DIVISOR = 10;
function RAT_CLASS(value) { return Math.trunc(value / RAT_CLASS_DIVISOR); }

const HERO_SLOT_NONE = -1;
// Hero records: R6.1f's BU_Apply_Hero_Abilities reads owner*4 through DS:0x9232,
// type*12, abilities at +0x02/+0x04 and signed CastingSkill at +0x06
// (131:0x8FB70..0x8FB8E, 0x8FE39..0x8FE6A). Owned slots are player+0x76,
// stride 0x1C; HeroSlot_Create_Unit_AC2B6 stores unit_idx at DS:0x9F40 and
// clears the three Items at DS:0x9F50 (131:0xAC354..0xAC3B9, F505 evidence).
const HERO_ITEM_SLOTS = 3;
const ITEM_SLOT_EMPTY = -1;
const HA_CONSTITUTION = 0x00001000;
const HA_SUPER_CONSTITUTION = 0x00002000;
// Hero-template masks read by BU_Apply_Hero_Abilities (R6.1f),
// Calc_Battlefield_Bonuses (R6.5d), and Combat_Effective_Resistance (R6.2d).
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
// `unitcalc.c`, section F486 (`Calc_Unit_Level`, F486.calc-unit-level.evidence.md): the
// experience thresholds at DS 0x1D74 (`TBL_Experience`, the file image's words; no instruction
// writes them), the end of a normal unit's and of a hero's threshold loop, the level Heroism
// raises a unit to, the level cap, and the unit type the Crusade test compares below.
const TBL_EXPERIENCE = Object.freeze([0, 20, 60, 120, 200, 300, 450, 600, 1000]);
const UNIT_LEVEL_NORMAL_XP_END = 4;
const UNIT_LEVEL_HERO_XP_END = 9;
const UNIT_LEVEL_HEROISM = 3;
const UNIT_LEVEL_MAX = 8;
const UT_MAGIC_SPIRIT = 0x9A;
const bus_Active = 0;
const BU_TARGET_NONE = -1;
const BU_PICTURE_UNASSIGNED = -1;
const BATTLE_UNIT_TYPE_COPY_BYTES = 0x24;
const BATTLE_DAMAGE_KIND_COUNT = 3;

const CMB_NODE_SORCERY = 0;
const CMB_NODE_NATURE = 1;
const CMB_NODE_CHAOS = 2;

const CE_TRUE_LIGHT_ATTACKER = 0x00;
const CE_TRUE_LIGHT_DEFENDER = 0x01;
const CE_DARKNESS_ATTACKER = 0x02;
const CE_DARKNESS_DEFENDER = 0x03;
const CE_WARP_REALITY_ATTACKER = 0x04;
const CE_WARP_REALITY_DEFENDER = 0x05;
const CE_BLACK_PRAYER_ATTACKER = 0x06;
const CE_BLACK_PRAYER_DEFENDER = 0x07;
const CE_METAL_FIRES_ATTACKER = 0x0A;
const CE_METAL_FIRES_DEFENDER = 0x0B;
const CE_PRAYER_ATTACKER = 0x0C;
const CE_PRAYER_DEFENDER = 0x0D;
const CE_HIGH_PRAYER_ATTACKER = 0x0E;
const CE_HIGH_PRAYER_DEFENDER = 0x0F;
const CE_MASS_INVISIBILITY_ATTACKER = 0x16;
const CE_MASS_INVISIBILITY_DEFENDER = 0x17;
const CE_PRAYER_ON = 1;
const COMBAT_ENCHANTMENT_FROM_CITY = 0x02;
const COMBAT_ENCHANTMENT_FROM_GLOBAL = 0x03;
// `combat.c`, the F424 block: the bytes `0x7AB77` clears (131:0x7ACA5).
const CE_CLEARED_BYTES = 0x1E;

// `city_enchantments[]` index 0x00, whose byte `0xD89F0` turns into the battlefield's
// `wall_of_fire` (F398, *City record*).
const CITY_ENCHANT_WALL_OF_FIRE = 0x00;
const CITY_ENCHANT_CLOUD_OF_SHADOW = 0x06;
const CITY_ENCHANT_HEAVENLY_LIGHT = 0x15;
// Index 0x17, whose byte `0xD89F0` turns into the battlefield's `wall_of_darkness` (F398).
const CITY_ENCHANT_WALL_OF_DARKNESS = 0x17;
const COMBAT_STRUCTURE_CITY = 0x0001;
const BATTLEFIELD_BONUS_SLOTS = 7;

// `combat.c`:256-259 and 276-281: the city's 4x4 of squares the in-city test
// `Battle_Unit_In_City_Wall_Box` accepts, its inner four, which `Combat_Grid_Cell_Has_City_Wall`
// rejects, and the one `walls[]` word value it accepts (F413).
const CITY_WALL_BOX_CGX_FIRST = 5;
const CITY_WALL_BOX_CGX_LAST = 8;
const CITY_WALL_BOX_CGY_FIRST = 10;
const CITY_WALL_BOX_CGY_LAST = 13;
const WALL_PATCH_X_FIRST = 6;
const WALL_PATCH_X_LAST = 7;
const WALL_PATCH_Y_FIRST = 11;
const WALL_PATCH_Y_LAST = 12;
const WALLS_CELL_UNKNOWN_1 = 1;
// The combat grid: `combat.c`:201's row length, and the column 0..0x14 and row 0..0x15 a
// battlefield grid writer clamps to (F426, *Callee battlefield writes*, 131:0xDB876..0xDB890).
const COMBAT_GRID_WIDTH = 21;
const COMBAT_GRID_ROWS = 22;

const OE_ETERNAL_NIGHT = 0x00;
// The byte the overland cast's common exit scans, DS 0xA354 in the player stride
// (`Reference docs/DOS reconstructed/F404.target-screen.evidence.md`, *Context*), is
// `Globals[8]` of the `players` layout above. The constant's Nature's Wrath label is inferred;
// that evidence does not establish the enchantment's identity.
const OE_NATURES_WRATH = 0x08;
const OE_CHAOS_SURGE = 0x0A;
const OE_CRUSADE = 0x11;
const OE_HOLY_ARMS = 0x13;
const OE_CHARM_OF_LIFE = 0x15;

// `unitcalc.c`:392 — MoM 1.31's unindexed Chaos Surge read is player 0's `Globals[0x0A]`:
// DS:0xA356 is the player table 0x9ECA + 0x48C (F398, *Player record*).
const PLAYER0_CHAOS_SURGE_PLAYER = 0;

// `combat.c`:226-228, the MoM ranged distance divisor and the Long Range penalty.
const MOM_RANGED_DISTANCE_DIVISOR = 3;
const LONG_RANGE_DISTANCE_PENALTY = 1;

// `combat.c`:142, the mana 1.31's Haste ranged repeat needs more than (131:0x993AB).
const MOM_HASTE_MANA_FLOOR = 6;

// `combat.c`:30-31 and 220-222: the engine's boolean words, and what `Check_Attack_Ranged`
// returns.
const ST_FALSE = 0;
const ST_TRUE = 1;
const CHECK_RANGED_VISIBLE = 0;
const CHECK_RANGED_INVISIBLE = 1;
const CHECK_RANGED_DARKNESS = 2;

// `combat.c`, section F442: the click handler's grid bytes, the player whose clicks show the
// ranged-refusal messages, and the city's gate, the square `BU_Can_Melee_Across_City_Wall` exempts.
const CMB_GRID_WALL_CELL = 0x63;
const HUMAN_PLAYER_IDX = 0;
// `combat.c`, section F544: the fill's background byte 0xFE (131:0x6D56C), as the handler reads
// it sign-extended, and the Abilities bit its wall-cell pass tests (Wall Crusher, 131:0x6D5B1).
const CMB_GRID_BACKGROUND = -2;
const UA_WALL_CRUSHER = 0x0008;
const CITY_GATE_CGX = 8;
const CITY_GATE_CGY = 12;

// `combat.c`:50-54: `BU_ProcessAttack`'s attack mode and counterattack flag.
const am_Melee = 0;
const am_ThrownOrBreath = 1;
const am_Ranged = 2;
const BU_PA_OWN_ATTACK = 0;
const BU_PA_COUNTERATTACK = 1;

// `combat.c`:339-345: the magic realms the attack routines pass.
const sbr_NONE = -1;
const sbr_Nature = 0;
const sbr_Sorcery = 1;
const sbr_Chaos = 2;
const sbr_Life = 3;
const sbr_Death = 4;
const sbr_Arcane = 5;

// `combat.c`:236-237: the d10 rolls' faces and target.
const D10_SIDES = 10;
const ROLL_TARGET_BASE = 8;

// `combat.c`:261-274: `Battle_Unit_Defense_Special`'s markers and MoM constants.
const DEF_SPECIAL_NONE = 0;
const DEF_SPECIAL_WEAPON_IMMUNITY = 1;
const DEF_SPECIAL_FULL = 2;
const MOM_DEFENSE_SPECIAL_VALUE = 50;
const MOM_WEAPON_IMMUNITY_FLOOR = 10;
const MOM_LARGE_SHIELD_DEFENSE = 2;
const MOM_BLESS_DEFENSE = 3;
const MOM_ELEMENTAL_ARMOR_DEFENSE = 10;
const MOM_RESIST_ELEMENTS_DEFENSE = 3;

// `combat.c`:110-113, 222-229, 287: the spell-damage routine's attack flags, the ranged type it
// asks `Battle_Unit_Defense_Special` with, the Invulnerability reduction, and the strength
// overrides Immolation and Wall of Fire pass it (0 keeps the record's own strength).
const ATT_DAMAGE_LIMIT = 0x2000;
const ATT_AREA = 0x1000;
const ATT_WARP_LIGHTNING = 0x8000;
const SPELL_DAMAGE_RANGED_TYPE_MOM = 0x26;
const INVULNERABILITY_DAMAGE_REDUCTION = 2;
const MOM_IMMOLATION_STRENGTH = 4;
const MOM_WALL_OF_FIRE_STRENGTH = 0;

// `combat.c`:122: the 1.31 Attribs_1 bit that keeps Create Undead's damage regular.
const USA_CREATE_UNDEAD_BLOCK_131 = USA_IMMUNITY_MAGIC;

// `combat.c`:40-45: the battle record's damage kinds, the value `BU_ApplyDamage` saturates each
// at, and `Battle_Unit_Heal`'s temp-hits argument.
const DMG_REGULAR = 0;
const DMG_UNDEATH = 1;
const DMG_IRREVERSIBLE = 2;
const BU_DAMAGE_CEILING = 200;
const TEMP_HITS_DISABLED = 0;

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
//     169 Darkness, 108 Warp Reality: F402.combat-enchantment-store.evidence.md, *The store* (class 0x0A and the word +0x20, which
//     the store reads as the record's `combat_enchantments[]` slot). The prefix's tail reads
//     their realm byte only to choose its display calls' arguments, which the port does not make.
//   - The unit enchantments the card offers, Chaos Channels (93), and every record's
//     eligibility: F405.spell-eligibility.evidence.md, *Records* (read from SPELLDAT.LBX; the
//     class and mask agree with F404.target-screen.evidence.md, *Tests per record*).
//   - 96, Fireball: `spelldat.c` (D22.evidence.md). The spell-damage routine reads its realm and
//     its direct-damage bytes by name: `strength` (+0x20), `immunities` (+0x21) and
//     `attributes` (+0x22), which are the effect words' bytes; no ported path reads the words.
//   - 130, Heroism, and 201, Magic Spirit: F486.calc-unit-level.evidence.md, *Data*. The level
//     routine reads only Magic Spirit's word +0x20 (`effect_lo` here), as the bound its unit-type
//     test compares below (131:0x97654).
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
const SPELL_RESIST_ELEMENTS = 0x02;
const SPELL_GIANT_STRENGTH = 0x04;
const SPELL_STONE_SKIN = 0x07;
const SPELL_REGENERATION = 0x1F;
const SPELL_ELEMENTAL_ARMOR = 0x15;
const SPELL_IRON_SKIN = 0x18;
const SPELL_RESIST_MAGIC = 0x29;
const SPELL_GUARDIAN_WIND = 0x2C;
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
const SPELL_PLANAR_TRAVEL = 0x8A;
const SPELL_LIONHEART = 0x8D;
const SPELL_INVULNERABILITY = 0x8F;
const SPELL_RIGHTEOUSNESS = 0x90;
const SPELL_CLOAK_OF_FEAR = 0xA4;
const SPELL_BLACK_CHANNELS = 0xAF;
const SPELL_BERSERK = 0xB3;
const SPELL_WRAITH_FORM = 0xB5;
const SPELL_CLASS_UNIT_ENCHANTMENT = 0x01;
const SPELL_CLASS_UNKNOWN_05 = 0x05;
const SPELL_CLASS_UNKNOWN_0F = 0x0F;
const SPELL_CLASS_UNKNOWN_0A = 0x0A;
const SPELL_CLASS_UNKNOWN_15 = 0x15;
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
  [SPELL_RESIST_ELEMENTS]: Object.freeze({ name: 'Resist Elements', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 2, effect_lo: 0x0200, effect_hi: 0x0000 }),
  [SPELL_GIANT_STRENGTH]: Object.freeze({ name: 'Giant Strength', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 0, effect_lo: 0x0000, effect_hi: 0x0800 }),
  [SPELL_STONE_SKIN]: Object.freeze({ name: 'Stone Skin', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 0, effect_lo: 0x0800, effect_hi: 0x0000 }),
  [SPELL_ELEMENTAL_ARMOR]: Object.freeze({ name: 'Elemental Armor', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 2, effect_lo: 0x0400, effect_hi: 0x0000 }),
  [SPELL_IRON_SKIN]: Object.freeze({ name: 'Iron Skin', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Nature, eligibility: 0, effect_lo: 0x1000, effect_hi: 0x0000 }),
  [SPELL_RESIST_MAGIC]: Object.freeze({ name: 'Resist Magic', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 2, effect_lo: 0x0000, effect_hi: 0x0004 }),
  [SPELL_GUARDIAN_WIND]: Object.freeze({ name: 'Guardian Wind', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 2, effect_lo: 0x0002, effect_hi: 0x0000 }),
  [SPELL_INVISIBILITY]: Object.freeze({ name: 'Invisiblity', type: SPELL_CLASS_UNIT_ENCHANTMENT,
    magic_realm: sbr_Sorcery, eligibility: 0, effect_lo: 0x8000, effect_hi: 0x0000 }),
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

// --- The constants of the routines the native module ports ---
//
// Declared to the module's C by DOS_NATIVE_FLAGS, DOS_NATIVE_VALUES and DOS_NATIVE_ARRAYS
// (`dos_native.js`).

// `Apply_Chaos_Channels` (`unitcalc.c`:404, F6): the options `Random(3) - 1` draws, Wings, Fire
// Breath and Armor, and the row's Ranged strength above which the reroll rejects Fire Breath
// (131:0xA4E4F).
const CHAOS_CHANNELS_OPTION_WINGS = 0;
const CHAOS_CHANNELS_OPTION_BREATH = 1;
const CHAOS_CHANNELS_OPTION_ARMOR = 2;
const MOM131_CHAOS_BREATH_RANGED_MAX = 3;

// The movement points `Battle_Unit_Moves2`'s movement computation is taken to return, and a custom
// card's row states as its Move_Halves (`dosTranslateCard`): a positive half-point count
// satisfying the click handler's movement test (`combat.c`, section F442, 131:0x6D299).
const DOS_MOVEMENT_LEFT = 1;

// The redraw's Image_Effect (`combat.c`, sections R6.5a and F509): every call of the redraw
// `0x767A0` near-calls the per-unit pass `0x774FB` at 131:0x767AF (F509, *The pass `0x774FB`*),
// which writes each active unit's `Image_Effect` (`+0x60`), and the click's grid fill reads it
// (`0x6D3EE`, 131:0x6D61B): a unit whose value is 5 gets no index on its square. 0x7BE3B's reveal
// range: an enemy active unit at `Range_To_Battle_Unit` below it sees the unit
// (131:0x7BF95..0x7BF99, signed). Then the values `Image_Effect` is written.
const F509_SEEN_RANGE = 2;
const F509_IE_NONE = 0;
const F509_IE_BLACK_SLEEP = 1;
const F509_IE_WARPED = 3;
const F509_IE_INVISIBLE_SEEN = 4;
const F509_IE_INVISIBLE_HIDDEN = 5;

// The resolver's caster argument for a wizard's cast: player `p` is `0x14 + p` (131:0x81DCC,
// 0x81DD2); a smaller value is a battle unit casting.
const DOS_CASTER_WIZARD_BASE = 0x14;

// The target types the class table's bodies store, named as at the top of `combat.c`.
const TARGET_TYPE_ENEMY_UNIT = 0x0A;
const TARGET_TYPE_ENEMY_NORMAL = 0x0B;
const TARGET_TYPE_OWN_UNIT = 0x14;
const TARGET_TYPE_OWN_NORMAL = 0x15;
const TARGET_TYPE_OWN_HERO = 0x17;

// The resolver's `arg_12`, which it passes to the prefix as `a4`: both callers of the resolver
// push 1 (131:0x83CD8 before the call at 0x83CEA; F402, *Callers and arguments*).
const DOS_RESOLVER_ARG_12 = 1;

// The target argument the caster's routine passes the resolver for a combat enchantment, class
// 0x0A or 0x15, which has no target (131:0x83C01..0x83C1F, 0x83CBF).
const DOS_NO_TARGET = 0x63;

// Web's stores (`combat.c`, section F250.3): `Web_HP` 0x0C (`F250_MT_UNKNOWN_33_VALUE`) and
// `action` 4 (`F250_MT_UNKNOWN_54_VALUE`).
const DOS_WEB_HP = 0x0C;
const DOS_WEB_ACTION = 4;

// `Spell_Resistance_Modifier(spell_idx)` (`combat.c`, section F470): the per-record resistance
// modifier at 131:0x84DF8. Twenty independent tests, each storing its record's value; any other
// record returns 0. The MoM 1.31 values, as record and value pairs.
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

// The SPELLDAT eligibility of a record in no spellbook (F405.spell-eligibility.evidence.md, *The
// spellbook builder*): a request is an overland cast when its record's signed eligibility is
// non-negative and not this (CLAUDE.md, *Rulings*).
const DOS_ELIGIBILITY_NO_BOOK = 5;

// `Overland_Target_Picker` (`overland.c`, section F404b): mode 0, the one both screen callers pass
// (131:0xB3074, 0xA4F56); the picker's cancel result; and the status it returns with the clicked
// unit when its `owner_idx` equals `g_BD8C` (131:0x50404..0x50430).
const DOS_PICK_OWN_UNIT_STACK = 0;
const DOS_PICK_RESULT_CANCEL = 0;
const F404_STATUS_CHOSEN = 1;

// `ChaosChannels_A4EEE` (`overland.c`, section F404; 131:0xA4EEE): a pick is refused, and
// re-picked, when the unit's `mutations` carry a Chaos Channels outcome or Undead (0x3C).
const DOS_CHAOS_CHANNELS_REFUSED_MUTATIONS = UM_CHAOS_CHANNELS_ARMOR | UM_CHAOS_CHANNELS_WINGS
  | UM_CHAOS_CHANNELS_BREATH | UM_UNDEAD;
