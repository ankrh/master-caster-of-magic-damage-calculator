// --- Card state and globals into DOS engine state ---
//
// `dosTranslateClick` turns two card states and the globals into the engine state one click
// starts from: the `unit_types` table the click reads, the two `_UNITS` rows, the player
// records, the battlefield and the combat-entry tables, and the combat routine's arguments.
// It is the one place a card control meets an engine field.
//
// **The support table.** Each version has one, below, and it declares every control and value
// the port executes. An input outside it makes the translation return `unsupported` with the
// list of what fell outside, rather than throw: the port does not execute it yet. A value that
// is not a value its control offers still halts. A version with no table is unsupported whole.
//
// Translation conventions — statements the card cannot make and the engine needs, each a choice
// named here rather than a derivation:
//   - card a is player 0's unit and the combat's attacker (`_combat_attacker_player`), card b is
//     player 1's and the defender (CLAUDE.md, *Rulings*: player 0 is the human, and a unit's
//     controller is the side the card states). `g_BD8C` is 0, its only stored value (F399,
//     *Extraction*).
//   - a custom card is a `unit_types` row beyond the shipped ones (side a the first, side b the
//     second; rows 198 and 199 in 1.31), so no type-id test in the engine matches it;
//   - the combat square's grid word is 1: `0xED6A5` answers 0 for it and `0x9E8C0` classifies
//     it 0 (F424), so neither the per-side status pass nor the city arm runs. The residue
//     classes' meaning is not established;
//   - the word at far [0x912C]+0x62C, which the loader compares with each unit's type (F399,
//     schedule row 2), is stated as 0xFFFF, which no type byte equals. Its real value is not
//     established;
//   - two players take part (`num_players` 2) and the `_UNITS` table holds the two cards' units.

// Race names the card offers, as `unit_types.race` bytes (`unitcalc.c`:176-190 for the realms;
// the mundane races are the Tweaker roster's order, `Unit rosters/MoM 1.31 unit data.txt`).
const DOS_RACE_BYTES = Object.freeze({ Barbarian: 0, Beastmen: 1, 'Dark Elf': 2,
  Draconian: 3, Dwarven: 4, Gnoll: 5, Halfling: 6, 'High Elf': 7, 'High Men': 8,
  Klackon: 9, Lizardman: 10, Nomad: 11, Orc: 12, Troll: 13, Generic: 14,
  Arcane: 15, Nature: 16, Sorcery: 17, Chaos: 18, Life: 19, Death: 20, 'No Heal': 21 });

const DOS_SUPPORT_TABLES = Object.freeze({
  'mom_1.31': Object.freeze({
    build: 'mom131',
    // `_UNITS[].Level` (UC:2772) and weapon quality `_UNITS[].mutations & 3` (UC:2467).
    level: Object.freeze({ normal: 0, regular: 1, veteran: 2, elite: 3, ultra_elite: 4,
      champion: 5 }),
    weapon: Object.freeze({ normal: 0, magic: 1, mithril: 2, adamantium: 3 }),
    // The shared ranged slot. A custom card states a class and a realm, not a type, so each
    // token takes one `ranged_type` of its class (`combat.c`:70-83, and the realm the value table
    // of `Battle_Unit_Attack_Magic_Realm` gives it).
    rtbType: Object.freeze({ none: RAT_NONE, boulder: 10, missile: 20, magic_c: 31,
      magic_s: 32, magic_n: 37 }),
    cityWalls: Object.freeze(['none']),
    armor: Object.freeze(['normal']),
    // `_combat_node_type` 0/1/2 (UC:3336-3346), read off the node table at the combat square.
    nodeAura: Object.freeze({ none: null, sorcery: CMB_NODE_SORCERY, nature: CMB_NODE_NATURE,
      chaos: CMB_NODE_CHAOS }),
    // Globals the port does not execute yet, each held to its off value.
    offGlobals: Object.freeze({ trueLight: false, darkness: false, warpReality: false,
      wallOfFire: false, chaosConjunction: false, hurricane: false, poxHost: false,
      chaosSurge: 0, blazingEyes: 0 }),
    // The bits a roster unit's row may carry and still be executed: the port's routines and the
    // published view handle these and no others. `Attribs_1` 0x8000 is read by no reconstructed
    // 1.31 routine; Move_Flags other than flying are movement.
    rowBits: Object.freeze({ Attribs_1: 0x8000, Attribs_2: 0, Abilities: UA_FANTASTIC,
      attack_attributes: 0, Spec_Att_Attrib: 0 }),
    rowRefusedMoveFlags: MV_FLYING,
    // Conventional ranged classes the published view carries: `ranged_type` of class 1..3.
    rowRangedClasses: Object.freeze([RAT_CLASS_BOULDER, RAT_CLASS_MISSILE, RAT_CLASS_MAGIC]),
  }),
});

// The request list: the marked effects a click attempts, in the groups and the order it attempts
// them — immunities, then buffs, then debuffs. The calculator has no cast history, so the order
// within each group is an assumed cast order, declared here once and treated as a ruling rather
// than a derivation (CLAUDE.md, *Architecture*). Keys are the effects' calc keys. The port
// executes no request yet: the support table admits no marked effect.
const DOS_REQUEST_ORDER = Object.freeze({
  'mom_1.31': Object.freeze({
    immunities: Object.freeze(['magicImmunity', 'guardianWind']),
    buffs: Object.freeze(['flameBlade', 'trueSight', 'resistMagic', 'resistElements',
      'elementalArmor', 'haste', 'bless', 'holyArmor', 'invulnerability', 'ironSkin', 'lionheart',
      'invisibility', 'stoneSkin', 'giantStrength', 'righteousness', 'blackChannels']),
    debuffs: Object.freeze(['weakness', 'blackSleep', 'shatter', 'vertigo', 'warpAttack',
      'warpDefense', 'warpResist', 'mindStorm']),
  }),
});

// The card's shared-slot token for a conventional `ranged_type`: its class, and for a magic
// attack the realm `Battle_Unit_Attack_Magic_Realm` gives it (`combat.c` 131:0x9A7A9..0x9A84D).
function dosRangedTypeToken(rangedType) {
  if (rangedType === RAT_NONE) return 'none';
  const cls = RAT_CLASS(rangedType);
  if (cls === RAT_CLASS_BOULDER) return 'boulder';
  if (cls === RAT_CLASS_MISSILE) return 'missile';
  if (cls === RAT_CLASS_MAGIC) {
    // 30 Lightning, 31 Fireball, 33 Death Bolt, 36 Drow: Chaos; 32 Sorcery: Sorcery;
    // 34 Ice Bolt, 35 Priest/Shaman, 37 Sprite, 38 Nature Bolt: Nature (1.31).
    if ([30, 31, 33, 36].includes(rangedType)) return 'magic_c';
    if (rangedType === 32) return 'magic_s';
    if ([34, 35, 37, 38].includes(rangedType)) return 'magic_n';
  }
  throw new Error(`dosRangedTypeToken: ranged_type ${rangedType} has no card token.`);
}

function dosSupportTable(version) {
  return DOS_SUPPORT_TABLES[version] || null;
}

// The raw rows of a version's shipped `unit_types` table.
function dosShippedUnitTypeRows(version) {
  if (version === 'mom_1.31') return MOM131_UNIT_TYPES;
  throw new Error(`dosShippedUnitTypeRows: no unit_types table for ${version}.`);
}

function dosInteger(value, what) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(n) || (typeof value === 'string' && value.trim() === '')) {
    throw new Error(`dosTranslateClick: ${what} is ${JSON.stringify(value)}, which is not an integer.`);
  }
  return n;
}

// Whether `value` fits the field of `layout` it is stated into.
function dosFitsField(layout, name, value) {
  const field = layout.fields[name];
  const span = 2 ** (8 * field.width);
  return field.sign === 's' ? value >= -span / 2 && value < span / 2 : value >= 0 && value < span;
}

// The card's ability controls that are not at their off value, as `{key, label}`.
function dosMarkedControls(state) {
  const marked = [];
  for (const def of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(def);
    if (!(uiKey in state.abilities)) continue;
    if (state.abilities[uiKey] === versionGatedClearedValue(def)) continue;
    marked.push({ key: uiKey, label: def.label || uiKey });
  }
  return marked;
}

// One card's unit: its `unit_types` row bytes and its `_UNITS` statement, or the reasons it is
// unsupported.
function dosTranslateCard(state, table, version, side) {
  const reasons = [];
  const label = side === 'a' ? 'Attacker' : 'Defender';
  const unsupported = text => reasons.push(`${label}: ${text}`);
  const identity = state.identity || {};
  if (identity.isHero) unsupported('heroes');
  if (identity.specialUnit && identity.specialUnit !== 'none') {
    unsupported(`special unit '${identity.specialUnit}'`);
  }
  if (state.generic) unsupported('generic unit');
  if (!table.cityWalls.includes(state.cityWalls)) unsupported(`city walls '${state.cityWalls}'`);
  if (!table.armor.includes(state.armor)) unsupported(`armor '${state.armor}'`);
  if (!(state.level in table.level)) {
    throw new Error(`dosTranslateClick: side ${side} states level ${JSON.stringify(state.level)}, `
      + `which is none of ${Object.keys(table.level).join(', ')}.`);
  }
  if (!(state.weapon in table.weapon)) {
    throw new Error(`dosTranslateClick: side ${side} states weapon ${JSON.stringify(state.weapon)}, `
      + `which is none of ${Object.keys(table.weapon).join(', ')}.`);
  }
  for (const control of dosMarkedControls(state)) unsupported(control.label);
  const special = state.dosSpecial;
  if (special && (dosInteger(special.magnitude, 'the DOS special magnitude') !== 0
      || Object.values(special.flags || {}).some(Boolean))) {
    unsupported('DOS special attack value');
  }
  const toBlk = dosInteger(state.toBlkMod, `side ${side} To block`);
  if (toBlk !== 0) unsupported('To block modifier (no engine field; TASKS F410)');
  const toHit = dosInteger(state.toHitMod, `side ${side} To hit melee`);
  const toHitRtb = dosInteger(state.toHitRtbMod, `side ${side} To hit rng/thr/breath`);
  if (toHit % 10 !== 0) unsupported(`To hit ${toHit}% is not a whole To_Hit step`);
  const roster = identity.templateId !== null && identity.templateId !== undefined;
  // A roster card's attack is its row's, which is checked with the row below.
  if (!roster && !(state.rtbType in table.rtbType)) {
    unsupported(`ranged type '${state.rtbType}'`);
  } else if (state.rtbType !== 'none' && toHitRtb !== toHit) {
    // One To_Hit byte serves both attacks (UC:2308); the card's two controls state it once.
    unsupported('To hit rng/thr/breath differs from To hit melee (one engine field; TASKS F410)');
  }
  const damage = dosInteger(state.dmg, `side ${side} Damage Taken`);
  if (damage < 0) {
    throw new Error(`dosTranslateClick: side ${side} states Damage Taken ${damage}.`);
  }

  const templateId = identity.templateId;
  let row = null;
  let type;
  if (roster) {
    const shipped = dosShippedUnitTypeRows(version).find(r => r.type === templateId);
    if (!shipped) {
      throw new Error(`dosTranslateClick: side ${side} names roster template ${templateId}, which `
        + `the ${version} unit_types table does not have.`);
    }
    type = templateId;
    row = Uint8Array.from(shipped.bytes);
    const decoded = dosDecodeUnitTypeRow(row);
    for (const [field, allowed] of Object.entries(table.rowBits)) {
      const outside = (decoded[field] & 0xFFFF) & ~allowed;
      if (outside) {
        unsupported(`the ${shipped.name} row's ${field} 0x${outside.toString(16).toUpperCase()}`);
      }
    }
    if (decoded.Move_Flags & table.rowRefusedMoveFlags) unsupported(`${shipped.name} flies`);
    if (decoded.ranged_type !== RAT_NONE
        && !table.rowRangedClasses.includes(RAT_CLASS(decoded.ranged_type))) {
      unsupported(`${shipped.name}'s ranged type ${decoded.ranged_type}`);
    } else if (dosRangedTypeToken(decoded.ranged_type) !== state.rtbType) {
      unsupported(`ranged type '${state.rtbType}' differs from the ${shipped.name} row's `
        + `${decoded.ranged_type}`);
    }
    // A roster card states the row; its numbers differing from it would be a different unit.
    const stated = {
      Figures: dosInteger(state.figs, 'Figures'), Melee: dosInteger(state.atk, 'Melee'),
      Ranged: dosInteger(state.rtb, 'Ranged'), Defense: dosInteger(state.def, 'Defense'),
      Resist: dosInteger(state.res, 'Resistance'), Hits: dosInteger(state.hp, 'Hit Points'),
      To_Hit: toHit / 10,
    };
    for (const [field, value] of Object.entries(stated)) {
      if (decoded[field] !== value) {
        unsupported(`${field} ${value} differs from the ${shipped.name} row's ${decoded[field]}`);
      }
    }
  } else {
    const shippedCount = dosShippedUnitTypeRows(version).length;
    type = side === 'a' ? shippedCount : shippedCount + 1;
    const layout = DOS_LAYOUTS.unit_types;
    if (!(identity.baseRace in DOS_RACE_BYTES)) {
      throw new Error(`dosTranslateClick: side ${side} states base race `
        + `${JSON.stringify(identity.baseRace)}, which has no DOS race byte.`);
    }
    const values = {
      Melee: dosInteger(state.atk, 'Melee'), Ranged: dosInteger(state.rtb, 'Ranged'),
      ranged_type: table.rtbType[state.rtbType] === undefined ? RAT_NONE : table.rtbType[state.rtbType],
      To_Hit: toHit / 10, Defense: dosInteger(state.def, 'Defense'),
      Resist: dosInteger(state.res, 'Resistance'), race: DOS_RACE_BYTES[identity.baseRace],
      Hits: dosInteger(state.hp, 'Hit Points'), Figures: dosInteger(state.figs, 'Figures'),
      Abilities: identity.baseFantastic ? UA_FANTASTIC : 0,
    };
    row = new Uint8Array(layout.stride);
    for (const [name, value] of Object.entries(values)) {
      if (!dosFitsField(layout, name, value)) {
        unsupported(`${name} ${value} does not fit the engine's ${layout.fields[name].width}-byte field`);
        continue;
      }
      const field = layout.fields[name];
      let raw = value < 0 ? value + 2 ** (8 * field.width) : value;
      for (let i = 0; i < field.width; i++) { row[field.offset + i] = raw & 0xFF; raw >>= 8; }
    }
    if (values.Hits < 1) unsupported(`Hit Points ${values.Hits}`);
    if (values.Figures < 1) unsupported(`Figures ${values.Figures}`);
  }
  if (!dosFitsField(DOS_LAYOUTS._UNITS, 'Damage', damage)) {
    unsupported(`Damage Taken ${damage} does not fit the engine's byte`);
  }
  return {
    reasons,
    type,
    row,
    unit: {
      level: table.level[state.level],
      mutations: table.weapon[state.weapon],
      damage,
    },
  };
}

// The click's translation: `{ supported: false, unsupported: [...] }`, or the engine state and
// the combat routine's arguments.
function dosTranslateClick(stateA, stateB, globals) {
  if (!globals || typeof globals.version !== 'string') {
    throw new Error('dosTranslateClick: globals state no version.');
  }
  const version = globals.version;
  const table = dosSupportTable(version);
  if (!table) {
    return { supported: false, unsupported: [`${version} is not ported yet`] };
  }
  const reasons = [];
  for (const [field, off] of Object.entries(table.offGlobals)) {
    const value = globals[field];
    const isOff = typeof off === 'number' ? dosInteger(value, field) === off : value === off;
    if (!isOff) reasons.push(`Globals: ${field}`);
  }
  if (!(globals.nodeAura in table.nodeAura)) {
    throw new Error(`dosTranslateClick: node aura ${JSON.stringify(globals.nodeAura)} is none of `
      + `${Object.keys(table.nodeAura).join(', ')}.`);
  }
  for (const side of ['a', 'b']) {
    const cross = (globals.perSide || {})[side] || {};
    if (cross.eternalNight || cross.eyeOfHeaven) reasons.push(`Globals: side ${side} cross-side enchantment`);
  }
  const cards = {
    a: dosTranslateCard(stateA, table, version, 'a'),
    b: dosTranslateCard(stateB, table, version, 'b'),
  };
  reasons.push(...cards.a.reasons, ...cards.b.reasons);
  const ranged = !!globals.rangedCheck;
  const distance = ranged ? Math.max(1, dosInteger(globals.rangedDist, 'Ranged attack distance')) : 1;
  if (reasons.length) return { supported: false, unsupported: reasons };

  const g = dosNewEngineState(table.build, version, [cards.a, cards.b]);
  // The combat square and the two units standing on it. The attacker's unit is the combat
  // routine's list; the defender's is found by the loader on the square (F399, terms L and S).
  const square = { wx: 10, wy: 10, wp: 0 };
  g.combat_square = square;
  putStated(g.grid, 'square', 1, 'convention:combat square');
  for (const [i, side] of [[0, 'a'], [1, 'b']]) {
    const unit = g._UNITS[i];
    const card = cards[side];
    putStated(unit, 'wx', square.wx, 'convention:combat square');
    putStated(unit, 'wy', square.wy, 'convention:combat square');
    putStated(unit, 'wp', square.wp, 'convention:combat square');
    putStated(unit, 'owner_idx', i, 'convention:card side');
    putStated(unit, 'type', card.type, side === 'a' ? 'card a:unit' : 'card b:unit');
    putStated(unit, 'Hero_Slot', HERO_SLOT_NONE, 'card:hero');
    putStated(unit, 'Level', card.unit.level, `card ${side}:level`);
    putStated(unit, 'mutations', card.unit.mutations, `card ${side}:weapon`);
    putStated(unit, 'Damage', card.unit.damage, `card ${side}:damage taken`);
  }
  const node = table.nodeAura[globals.nodeAura];
  if (node !== null) {
    const row = dosNewRecord('nodes');
    putStated(row, 'wp', square.wp, 'globals:node aura');
    putStated(row, 'count', 1, 'globals:node aura');
    putStated(row, 'wx', square.wx, 'globals:node aura', 0);
    putStated(row, 'wy', square.wy, 'globals:node aura', 0);
    putStated(row, 'node_type', node, 'globals:node aura');
    g.nodes.push(row);
  }
  return {
    supported: true,
    g,
    args: { L: 0, S: 1, list: [0], square },
    click: { attacker: 'a', ranged, distance },
  };
}

// A fresh engine state for one click: the records the combat-entry routines allocate, zeroed,
// the `unit_types` table the click reads, and the DGROUP words the path reads before writing.
// The shipped table, as bytes and as decoded read-only rows, built once per version. The table
// holds two rows beyond the shipped ones for the custom cards, and one zero row after them for
// the load's two-byte over-copy.
const DOS_UNIT_TYPE_TABLES = {};
const DOS_CUSTOM_ROWS = 2;
function dosUnitTypeTable(version) {
  if (!DOS_UNIT_TYPE_TABLES[version]) {
    const stride = DOS_LAYOUTS.unit_types.stride;
    const shipped = dosShippedUnitTypeRows(version);
    const rowCount = shipped.length + DOS_CUSTOM_ROWS;
    const bytes = new Uint8Array((rowCount + 1) * stride);
    for (const r of shipped) bytes.set(r.bytes, r.type * stride);
    const rows = [];
    for (let t = 0; t < rowCount; t++) {
      rows[t] = dosDecodeUnitTypeRow(bytes.subarray(t * stride, (t + 1) * stride));
    }
    DOS_UNIT_TYPE_TABLES[version] = Object.freeze({ bytes, rows: Object.freeze(rows) });
  }
  return DOS_UNIT_TYPE_TABLES[version];
}

function dosNewEngineState(build, version, cards) {
  const stride = DOS_LAYOUTS.unit_types.stride;
  const table = dosUnitTypeTable(version);
  const shippedCount = dosShippedUnitTypeRows(version).length;
  const bytes = Uint8Array.from(table.bytes);
  const rows = table.rows.slice();
  for (const card of cards) {
    if (card.type < shippedCount) continue;
    bytes.set(card.row, card.type * stride);
    rows[card.type] = dosDecodeUnitTypeRow(card.row);
  }
  const g = {
    build,
    version,
    unit_types_bytes: bytes,
    unit_types: rows,
    DGROUP: dosNewRecord('DGROUP'),
    _UNITS: [dosNewRecord('_UNITS'), dosNewRecord('_UNITS')],
    BATTLE_UNIT: Array.from({ length: DOS_BATTLE_UNIT_SLOTS }, () => dosNewRecord('BATTLE_UNIT')),
    players: Array.from({ length: 6 }, () => dosNewRecord('players')),
    battlefield: dosNewRecord('battlefield'),
    combat_enchantments: dosNewRecord('combat_enchantments'),
    holy_bonus: dosNewRecord('holy_bonus'),
    resistance_to_all: dosNewRecord('resistance_to_all'),
    leadership_bonus: dosNewRecord('leadership_bonus'),
    grid: dosNewRecord('grid'),
    nodes: [],
    special_type_word: 0xFFFF,
  };
  putStated(g.DGROUP, 'num_players', 2, 'convention:two players');
  putStated(g.DGROUP, 'g_BD92', 2, 'convention:two units');
  putStated(g.DGROUP, 'g_9284', 0, 'convention:not a city combat');
  return g;
}
