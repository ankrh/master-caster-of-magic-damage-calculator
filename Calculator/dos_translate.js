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
//   - the combat is not in a city: `num_cities` is 0, so the battlefield builder `0xD89F0`
//     matches no city record (F425);
//   - the builder's location tables at far [0x9CC0], [0x9CC4] and [0x9CC8] hold no record, and
//     the node the node aura states is not on the combat square: its row's `+0x00`/`+0x01`,
//     which the builder compares with the square's x and y (131:0xD8C72, 0xD8C87), are 0. The
//     tables' meanings are not established (F425 open question 6);
//   - `g_709C`, which the builder tests before calling `0xD8FC8` (131:0xD8F73), holds its
//     file-image 0: no writer is located (F425 open question 3);
//   - the battlefield's `walled` is 0 before the builder, which leaves it unwritten outside its
//     cases 2 and 3; what it holds there is not in evidence (F426 open question 1);
//   - the word at far [0x912C]+0x62C, which the loader compares with each unit's type (F399,
//     schedule row 2), is stated as 0xFFFF, which no type byte equals. Its real value is not
//     established;
//   - two players take part (`num_players` 2) and the `_UNITS` table holds the two cards' units;
//   - the card's Damage Taken is the damage the unit has at the click, and the unit enters the
//     combat undamaged (CLAUDE.md, *Rulings*): `_UNITS[].Damage` is 0, and `dosRunClick`
//     (`dos_run.js`) applies the card's damage after the combat-start passes.

// Race names the card offers, as `unit_types.race` bytes (`unitcalc.c`:176-190 for the realms;
// the mundane races are the Tweaker roster's order, `Unit rosters/MoM 1.31 unit data.txt`).
const DOS_RACE_BYTES = Object.freeze({ Barbarian: 0, Beastmen: 1, 'Dark Elf': 2,
  Draconian: 3, Dwarven: 4, Gnoll: 5, Halfling: 6, 'High Elf': 7, 'High Men': 8,
  Klackon: 9, Lizardman: 10, Nomad: 11, Orc: 12, Troll: 13, Generic: 14,
  Arcane: 15, Nature: 16, Sorcery: 17, Chaos: 18, Life: 19, Death: 20, 'No Heal': 21 });

// Why a request is not executed: its engine admission, store or continuation is not ported yet,
// named by the TASKS row that ports it. A marked request is unsupported with this reason.
const DOS_REQUEST_BLOCKED_131 = Object.freeze({
  unitEnchantment: 'a unit enchantment request: overland through the target screen G3 (TASKS '
    + 'F404, F405) or in combat through the class-1/15 writer (TASKS F407)',
  combatEnchantment: 'a combat enchantment request: its store is G2 (TASKS F402, F403)',
  curse: 'a combat curse request (TASKS F407)',
  haste: 'a Haste request (TASKS F407)',
  chaosChannels: 'a Chaos Channels outcome (TASKS F405)',
  berserk: 'a Berserk request: its 1.31 store is settled in TASKS F405',
});

const DOS_SUPPORT_TABLES = Object.freeze({
  'mom_1.31': Object.freeze({
    build: 'mom131',
    // `_UNITS[].Level` (UC:2772) and weapon quality `_UNITS[].mutations & 3` (UC:2467).
    level: Object.freeze({ normal: 0, regular: 1, veteran: 2, elite: 3, ultra_elite: 4,
      champion: 5 }),
    weapon: Object.freeze({ normal: 0, magic: 1, mithril: 2, adamantium: 3 }),
    // The shared slot's `ranged_type` (`combat.c`:70-89). A custom card states a class and a
    // realm for a conventional attack, not a type, so each such token takes one `ranged_type` of
    // its class and of the realm `Battle_Unit_Attack_Magic_Realm`'s value table gives it.
    rtbType: Object.freeze({ none: RAT_NONE, boulder: 10, missile: 20, magic_c: 31,
      magic_s: 32, magic_n: 37, thrown: RAT_THROWN, fire: RAT_FIRE_BREATH,
      lightning: RAT_LIGHTNING_BREATH, gaze_stoning: RAT_STONING_GAZE,
      gaze_multiple: RAT_MULTIPLE_GAZE, gaze_death: RAT_DEATH_GAZE }),
    cityWalls: Object.freeze(['none']),
    armor: Object.freeze(['normal']),
    // `_combat_node_type` 0/1/2 (UC:3336-3346), read off the node table at the combat square.
    nodeAura: Object.freeze({ none: null, sorcery: CMB_NODE_SORCERY, nature: CMB_NODE_NATURE,
      chaos: CMB_NODE_CHAOS }),
    // Globals the port does not execute yet: each is held to its off value, and a value other
    // than that is unsupported with the reason given.
    offGlobals: Object.freeze({
      trueLight: [false, 'a combat enchantment; its store is G2 (TASKS F402, F403)'],
      darkness: [false, 'a combat enchantment; its store is G2 (TASKS F402, F403)'],
      warpReality: [false, 'a combat enchantment; its store is G2 (TASKS F402, F403)'],
      wallOfFire: [false, 'a city enchantment; the city translation states it (TASKS F429)'],
      chaosConjunction: [false, 'no 1.31 engine field'],
      hurricane: [false, 'no 1.31 engine field'],
      poxHost: [false, 'no 1.31 engine field'],
      // 1.31 reads player 0's Chaos Surge byte alone (UC:2519-2539); a count of wizards does not
      // say whether player 0 is one of them.
      chaosSurge: [0, "a count of wizards, where 1.31 reads player 0's byte (TASKS F410)"],
      blazingEyes: [0, 'no 1.31 engine field'],
    }),
    // Innate ability controls, each the `unit_types` row bit it states (Engine port design §7;
    // `unitcalc.c`:68-94, `combat.c`:93-133). A custom card's row carries the marked ones; a
    // roster card's controls must agree with its row.
    innate: Object.freeze({
      fireImmunity: ['Attribs_1', USA_IMMUNITY_FIRE],
      stoningImmunity: ['Attribs_1', USA_IMMUNITY_STONING],
      missileImmunity: ['Attribs_1', USA_IMMUNITY_MISSILES],
      illusionImmunity: ['Attribs_1', USA_IMMUNITY_ILLUSION],
      coldImmunity: ['Attribs_1', USA_IMMUNITY_COLD],
      magicImmunity: ['Attribs_1', USA_IMMUNITY_MAGIC],
      deathImmunity: ['Attribs_1', USA_IMMUNITY_DEATH],
      poisonImmunity: ['Attribs_1', USA_IMMUNITY_POISON],
      weaponImmunity: ['Attribs_1', USA_IMMUNITY_WEAPON],
      lucky: ['Attribs_1', USA_LUCKY],
      fear: ['Attribs_2', USA2_CAUSE_FEAR],
      largeShield: ['Abilities', UA_LARGE_SHIELD],
      invisibility: ['Abilities', UA_INVISIBILITY],
      createUndead: ['Abilities', UA_CREATE_UNDEAD],
      longRange: ['Abilities', UA_LONG_RANGE],
      nonCorporeal: ['Abilities', UA_NONCORPOREAL],
      negateFirstStrike: ['Abilities', UA_NEGATE_FIRST_STRIKE],
      armorPiercing: ['attack_attributes', ATT_ARMOR_PIERCING],
      firstStrike: ['attack_attributes', ATT_FIRST_STRIKE],
      doom: ['attack_attributes', ATT_DOOM_DAMAGE],
      illusion: ['attack_attributes', ATT_ILLUSIONARY],
      dispelEvil: ['attack_attributes', ATT_DISPEL_EVIL],
    }),
    // The DOS special block's consumers: each flag's bit beside the shared `Spec_Att_Attrib`
    // byte the block's magnitude states (CB:4958-4984, CB:3775-3790; UC:2140-2147 for Poison).
    specialFlags: Object.freeze({
      stoningTouch: ['attack_attributes', ATT_STONING_TOUCH],
      deathTouch: ['attack_attributes', ATT_DEATH_TOUCH],
      lifeSteal: ['attack_attributes', ATT_LIFE_STEAL],
      poison: ['attack_attributes', ATT_POISON],
      holyBonus: ['Attribs_2', BU_ATTRIBS2_HOLY_BONUS],
      resistanceToAll: ['Attribs_2', BU_ATTRIBS2_RESIST_ALL],
    }),
    // A persistent mutation stated on `_UNITS[].mutations` (UC:126, read in Specials at UC:763).
    mutations: Object.freeze({ undead: UM_UNDEAD }),
    // Conditions of the side's owning wizard, stated on `players[owner].Globals[]` (UC:297-303):
    // Holy Arms (UC:2607), Charm of Life (UC:1622), Eternal Night (CB:3692-3712).
    wizardGlobals: Object.freeze({ holyArms: OE_HOLY_ARMS, charmOfLife: OE_CHARM_OF_LIFE,
      eternalNight: OE_ETERNAL_NIGHT }),
    // Card controls the port does not execute, with the reason.
    unsupportedControls: Object.freeze({
      // The gazes are the shared slot's types; type 104's Doom Gaze strength is the slot's.
      doomGaze: "a Doom Gaze value (the shared slot's gaze_multiple states Doom Gaze)",
      // UC:78-79: two bits where the card has one control; only `mana_max` reads them.
      caster: 'one control where the engine has two bits (USA_CASTER_20, USA_CASTER_40)',
      lightningResist: 'no 1.31 engine field located (G6, TASKS F412)',
      // `combat_special_attacks.js`, `destructionInVersion`: the readers model no DOS arm.
      destruction: 'the DOS Destruction path is not modelled (TASKS M3)',
      // `BU_ProcessAttack` calls the spell-damage routine for it (131:0x99D5F), and neither that
      // routine nor SPELLDAT's Fireball record, which it reads, is ported.
      immolation: 'the Immolation spell-damage call (Apply_Battle_Unit_Damage_From_Spell and '
        + "SPELLDAT's Fireball record) is not ported",
      charmed: 'a hero template ability (hero rows, TASKS F41)',
      // `combat.c`:105-106: attack_attributes 0x2000 carries two names.
      supernatural: 'attack_attributes 0x2000 carries two names (ATT_SUPERNATURAL, '
        + 'ATT_DAMAGE_LIMIT) and its 1.31 reading is not settled',
      combatSummoned: 'no 1.31 engine field (TASKS F410)',
      enchantment_holyBonus: "a side maximum over the side's other units; the click loads "
        + 'one unit per side',
      enchantment_resistanceToAll: "a side maximum over the side's other units; the click "
        + 'loads one unit per side',
      animated: 'no 1.31 writer located (TASKS C05.b.D)',
      raiseDead: 'no 1.31 writer located (TASKS C05.d.D)',
    }),
    // Marked requests, by card control: why each is not executed yet.
    requestBlocked: Object.freeze({
      prayer: DOS_REQUEST_BLOCKED_131.combatEnchantment,
      highPrayer: DOS_REQUEST_BLOCKED_131.combatEnchantment,
      blackPrayer: DOS_REQUEST_BLOCKED_131.combatEnchantment,
      metalFires: DOS_REQUEST_BLOCKED_131.combatEnchantment,
      blur: DOS_REQUEST_BLOCKED_131.combatEnchantment,
      weakness: DOS_REQUEST_BLOCKED_131.curse,
      blackSleep: DOS_REQUEST_BLOCKED_131.curse,
      vertigo: DOS_REQUEST_BLOCKED_131.curse,
      mindStorm: DOS_REQUEST_BLOCKED_131.curse,
      shatter: DOS_REQUEST_BLOCKED_131.curse,
      warpAttack: DOS_REQUEST_BLOCKED_131.curse,
      warpDefense: DOS_REQUEST_BLOCKED_131.curse,
      warpResist: DOS_REQUEST_BLOCKED_131.curse,
      haste: DOS_REQUEST_BLOCKED_131.haste,
      ccDefense: DOS_REQUEST_BLOCKED_131.chaosChannels,
      ccFireBreath: DOS_REQUEST_BLOCKED_131.chaosChannels,
      ccFlight: DOS_REQUEST_BLOCKED_131.chaosChannels,
      berserk: DOS_REQUEST_BLOCKED_131.berserk,
      ...Object.fromEntries(['resistElements', 'elementalArmor', 'trueSight', 'bless',
        'invulnerability', 'holyWeapon', 'lionheart', 'holyArmor', 'enchantment_fear',
        'wraithForm', 'enchantment_immolation', 'flameBlade', 'ironSkin',
        'enchantment_invisibility', 'enchantment_magicImmunity', 'guardianWind', 'resistMagic',
        'righteousness', 'blackChannels', 'eldritchWeapon', 'giantStrength', 'stoneSkin']
        .map(key => [key, DOS_REQUEST_BLOCKED_131.unitEnchantment])),
    }),
  }),
});

// The request list: the marked effects a click attempts, in the groups and the order it attempts
// them — immunities, then buffs, then debuffs. The calculator has no cast history, so the order
// within each group is an assumed cast order, declared here once and treated as a ruling rather
// than a derivation (CLAUDE.md, *Architecture*). Keys are the effects' calc keys. The port
// executes no request yet: every marked request is unsupported, with the reason and the TASKS
// row the support table's `requestBlocked` names.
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

// The card's shared-slot token for a `ranged_type`: for a conventional attack its class, and for
// a magic attack the realm `Battle_Unit_Attack_Magic_Realm` gives it (`combat.c`
// 131:0x9A7A9..0x9A84D); Thrown, the two Breaths and the three gazes by type (`combat.c`:84-89).
const DOS_SPECIAL_RANGED_TOKENS = Object.freeze({ [RAT_THROWN]: 'thrown',
  [RAT_FIRE_BREATH]: 'fire', [RAT_LIGHTNING_BREATH]: 'lightning',
  [RAT_STONING_GAZE]: 'gaze_stoning', [RAT_MULTIPLE_GAZE]: 'gaze_multiple',
  [RAT_DEATH_GAZE]: 'gaze_death' });
function dosRangedTypeToken(rangedType) {
  if (rangedType === RAT_NONE) return 'none';
  if (rangedType in DOS_SPECIAL_RANGED_TOKENS) return DOS_SPECIAL_RANGED_TOKENS[rangedType];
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

// The card's ability controls that are not at their off value, as `{uiKey, key, label}`. The
// DOS special block's consumers and the gazes are left out: the block and the shared slot state
// them (`dosSpecial`, `rtbType`).
function dosMarkedControls(state) {
  const carried = new Set([...DOS_SPECIAL_CONSUMERS.map(([key]) => key), ...DOS_GAZE_KEYS]);
  const marked = [];
  for (const def of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(def);
    if (!(uiKey in state.abilities)) continue;
    if (state.abilities[uiKey] === versionGatedClearedValue(def)) continue;
    if (def.source === 'ability' && carried.has(def.key) && def.key !== 'doomGaze') continue;
    marked.push({ uiKey, key: def.calcKey || def.key, label: def.label || uiKey });
  }
  return marked;
}

// The row fields a card's innate controls and DOS special block state: `{ field: bits }` over
// the fields the support table maps, and the special byte.
function dosStatedRowBits(state, table, innateKeys) {
  const bits = { Attribs_1: 0, Attribs_2: 0, Abilities: 0, attack_attributes: 0 };
  for (const key of innateKeys) {
    const [field, bit] = table.innate[key];
    bits[field] |= bit;
  }
  const special = state.dosSpecial;
  const magnitude = dosInteger(special.magnitude, 'the DOS special magnitude');
  if (magnitude < 0 || magnitude > 0xFF) {
    throw new Error(`dosTranslateClick: the DOS special magnitude ${magnitude} is not a byte.`);
  }
  for (const [key, on] of Object.entries(special.flags || {})) {
    if (!on) continue;
    if (!table.specialFlags[key]) {
      throw new Error(`dosTranslateClick: the DOS special block states flag '${key}', which `
        + 'names no consumer the support table maps.');
    }
    const [field, bit] = table.specialFlags[key];
    bits[field] |= bit;
  }
  // The block's magnitude is the byte; the row's field is signed (F398).
  return { bits, Spec_Att_Attrib: magnitude >= 0x80 ? magnitude - 0x100 : magnitude };
}

// The fields and bits the translation states, for comparing a roster row with its card.
function dosMappedRowMask(table) {
  const mask = { Attribs_1: 0, Attribs_2: 0, Abilities: 0, attack_attributes: 0 };
  for (const [field, bit] of [...Object.values(table.innate), ...Object.values(table.specialFlags)]) {
    mask[field] |= bit;
  }
  return mask;
}

// One card's unit: its `unit_types` row bytes, its `_UNITS` statement and its owning wizard's
// `Globals[]`, or the reasons it is unsupported.
function dosTranslateCard(state, table, version, side) {
  const reasons = [];
  const label = side === 'a' ? 'Attacker' : 'Defender';
  const unsupported = text => reasons.push(`${label}: ${text}`);
  const identity = state.identity || {};
  if (identity.isHero) unsupported('heroes (hero rows, TASKS F41)');
  if (identity.specialUnit && identity.specialUnit !== 'none') {
    unsupported(`special unit '${identity.specialUnit}'`);
  }
  if (!table.cityWalls.includes(state.cityWalls)) {
    unsupported(`city walls '${state.cityWalls}' (TASKS F429)`);
  }
  if (!table.armor.includes(state.armor)) unsupported(`armor '${state.armor}'`);
  if (!(state.level in table.level)) {
    throw new Error(`dosTranslateClick: side ${side} states level ${JSON.stringify(state.level)}, `
      + `which is none of ${Object.keys(table.level).join(', ')}.`);
  }
  if (!(state.weapon in table.weapon)) {
    throw new Error(`dosTranslateClick: side ${side} states weapon ${JSON.stringify(state.weapon)}, `
      + `which is none of ${Object.keys(table.weapon).join(', ')}.`);
  }
  if (!(state.rtbType in table.rtbType)) {
    throw new Error(`dosTranslateClick: side ${side} states ranged type `
      + `${JSON.stringify(state.rtbType)}, which is none of ${Object.keys(table.rtbType).join(', ')}.`);
  }

  // The marked controls, by what the engine state makes of each.
  const innateKeys = [];
  let mutations = 0;
  const wizardGlobals = [];
  for (const control of dosMarkedControls(state)) {
    if (control.uiKey in table.innate) innateKeys.push(control.uiKey);
    else if (control.uiKey in table.mutations) mutations |= table.mutations[control.uiKey];
    else if (control.uiKey in table.wizardGlobals) wizardGlobals.push(table.wizardGlobals[control.uiKey]);
    else if (control.uiKey in table.unsupportedControls) {
      unsupported(`${control.label}: ${table.unsupportedControls[control.uiKey]}`);
    } else if (control.uiKey in table.requestBlocked) {
      unsupported(`${control.label}: ${table.requestBlocked[control.uiKey]}`);
    } else {
      throw new Error(`dosTranslateClick: side ${side} marks '${control.uiKey}', which the `
        + `${version} support table does not name.`);
    }
  }
  const stated = dosStatedRowBits(state, table, innateKeys);

  const toBlk = dosInteger(state.toBlkMod, `side ${side} To block`);
  if (toBlk !== 0) unsupported('To block modifier (no engine field; TASKS F410)');
  const toHit = dosInteger(state.toHitMod, `side ${side} To hit melee`);
  const toHitRtb = dosInteger(state.toHitRtbMod, `side ${side} To hit rng/thr/breath`);
  if (toHit % 10 !== 0) unsupported(`To hit ${toHit}% is not a whole To_Hit step`);
  if (state.rtbType !== 'none' && toHitRtb !== toHit) {
    // One To_Hit byte serves both attacks (UC:2308); the card's two controls state it once.
    unsupported('To hit rng/thr/breath differs from To hit melee (one engine field; TASKS F410)');
  }
  const damage = dosInteger(state.dmg, `side ${side} Damage Taken`);
  if (damage < 0) {
    throw new Error(`dosTranslateClick: side ${side} states Damage Taken ${damage}.`);
  }

  const roster = identity.templateId !== null && identity.templateId !== undefined;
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
    // A roster card states its row; a card differing from it would be a different unit.
    if (dosRangedTypeToken(decoded.ranged_type) !== state.rtbType) {
      unsupported(`ranged type '${state.rtbType}' differs from the ${shipped.name} row's `
        + `${decoded.ranged_type}`);
    }
    const numbers = {
      Figures: dosInteger(state.figs, 'Figures'), Melee: dosInteger(state.atk, 'Melee'),
      Ranged: dosInteger(state.rtb, 'Ranged'), Defense: dosInteger(state.def, 'Defense'),
      Resist: dosInteger(state.res, 'Resistance'), Hits: dosInteger(state.hp, 'Hit Points'),
      To_Hit: toHit / 10,
    };
    for (const [field, value] of Object.entries(numbers)) {
      if (decoded[field] !== value) {
        unsupported(`${field} ${value} differs from the ${shipped.name} row's ${decoded[field]}`);
      }
    }
    const mask = dosMappedRowMask(table);
    for (const [field, bits] of Object.entries(stated.bits)) {
      const differs = ((decoded[field] & 0xFFFF) ^ bits) & mask[field];
      if (differs) {
        unsupported(`the card's ${field} 0x${bits.toString(16).toUpperCase()} differs from the `
          + `${shipped.name} row's in 0x${differs.toString(16).toUpperCase()}`);
      }
    }
    // The special byte, as its readers read it. The touch riders and the gazes read
    // `-abs((int8_t)Spec_Att_Attrib)` (CB:4958-4984, CB:5160-5215), so only its magnitude
    // matters to them; Poison copies it and the side maxima compare it signed (UC:2140-2147,
    // CB:3789-3803).
    const signedReaders = (stated.bits.attack_attributes & ATT_POISON)
      || (stated.bits.Attribs_2 & (BU_ATTRIBS2_HOLY_BONUS | BU_ATTRIBS2_RESIST_ALL));
    const magnitudeReaders = (stated.bits.attack_attributes
      & (ATT_STONING_TOUCH | ATT_DEATH_TOUCH | ATT_LIFE_STEAL))
      || decoded.ranged_type >= RAT_STONING_GAZE;
    if ((signedReaders && stated.Spec_Att_Attrib !== decoded.Spec_Att_Attrib)
        || (magnitudeReaders
          && Math.abs(stated.Spec_Att_Attrib) !== Math.abs(decoded.Spec_Att_Attrib))) {
      unsupported(`the DOS special magnitude differs from the ${shipped.name} row's byte `
        + `${decoded.Spec_Att_Attrib}`);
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
      ranged_type: table.rtbType[state.rtbType],
      To_Hit: toHit / 10, Defense: dosInteger(state.def, 'Defense'),
      Resist: dosInteger(state.res, 'Resistance'), race: DOS_RACE_BYTES[identity.baseRace],
      Hits: dosInteger(state.hp, 'Hit Points'), Figures: dosInteger(state.figs, 'Figures'),
      Abilities: (identity.baseFantastic ? UA_FANTASTIC : 0) | stated.bits.Abilities,
      Attribs_1: stated.bits.Attribs_1, Attribs_2: stated.bits.Attribs_2,
      attack_attributes: stated.bits.attack_attributes,
      Spec_Att_Attrib: stated.Spec_Att_Attrib,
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
  // `BU_ApplyDamage` saturates the regular-damage byte at 200 and still takes the figures off the
  // whole amount (131:0x873F8, 0x8747E), and the combat readers take the unit's damage from the
  // one total.
  if (damage > BU_DAMAGE_CEILING) {
    unsupported(`Damage Taken ${damage} is more than the ${BU_DAMAGE_CEILING} a battle record's `
      + 'damage byte holds (BU_ApplyDamage, 131:0x873F8)');
  }
  return {
    reasons,
    type,
    row,
    unit: {
      level: table.level[state.level],
      mutations: table.weapon[state.weapon] | mutations,
      damage,
    },
    wizardGlobals,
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
  for (const [field, [off, why]] of Object.entries(table.offGlobals)) {
    const value = globals[field];
    const isOff = typeof off === 'number' ? dosInteger(value, field) === off : value === off;
    if (!isOff) reasons.push(`Globals: ${field}: ${why}`);
  }
  if (!(globals.nodeAura in table.nodeAura)) {
    throw new Error(`dosTranslateClick: node aura ${JSON.stringify(globals.nodeAura)} is none of `
      + `${Object.keys(table.nodeAura).join(', ')}.`);
  }
  for (const side of ['a', 'b']) {
    const cross = (globals.perSide || {})[side] || {};
    if (cross.eyeOfHeaven) reasons.push(`Globals: side ${side} Eye of Heaven: no 1.31 engine field`);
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
    putStated(unit, 'mutations', card.unit.mutations, `card ${side}:weapon and undead`);
    putStated(unit, 'Damage', 0, 'ruling:the unit enters the combat undamaged');
    // The side's wizard is the unit's owner, player `i` (convention above).
    for (const index of card.wizardGlobals) {
      putStated(g.players[i], 'Globals', 1, `card ${side}:owning wizard`, index);
    }
  }
  const node = table.nodeAura[globals.nodeAura];
  if (node !== null) {
    const row = dosNewRecord('nodes');
    putStated(row, 'wp', square.wp, 'globals:node aura');
    putStated(row, 'count', 1, 'globals:node aura');
    putStated(row, 'wx', square.wx, 'globals:node aura', 0);
    putStated(row, 'wy', square.wy, 'globals:node aura', 0);
    putStated(row, 'node_type', node, 'globals:node aura');
    putStated(row, 'unknown_00', 0, 'convention:the node is not on the combat square');
    putStated(row, 'unknown_01', 0, 'convention:the node is not on the combat square');
    g.nodes.push(row);
  }
  return {
    supported: true,
    g,
    args: { L: 0, S: 1, list: [0], square },
    click: { attacker: 'a', ranged, distance },
    clickDamage: { a: cards.a.unit.damage, b: cards.b.unit.damage },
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
    _CITIES: [],
    table_9CC0: [],
    table_9CC4: [],
    table_9CC8: [],
    special_type_word: 0xFFFF,
  };
  putStated(g.DGROUP, 'num_players', 2, 'convention:two players');
  putStated(g.DGROUP, 'g_BD92', 2, 'convention:two units');
  putStated(g.DGROUP, 'g_9284', 0, 'convention:not a city combat');
  putStated(g.DGROUP, 'num_cities', 0, 'convention:not a city combat');
  putStated(g.DGROUP, 'g_709C', 0, 'convention:g_709C holds its file-image 0');
  putStated(g.battlefield, 'walled', 0, 'convention:walled is 0 before the battlefield builder');
  return g;
}
