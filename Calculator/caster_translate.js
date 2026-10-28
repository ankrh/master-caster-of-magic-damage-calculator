// --- Card state and globals into Caster engine state ---
//
// Each card is translated into the Caster module's preparation input (casterTranslateCard,
// casterPreparationInput): CasterPreparation's source (`caster_abi.js`), from which the module
// states the card's private engine records (native/caster/translate.c) and creates its unit
// (native/caster/prepare.c).
//
// **The support table.** Each version the Caster engine serves has one, below. It declares what
// the port executes; an input outside it makes the translation return `unsupported` with the list
// of what fell outside, rather than throw. A value that is not a value its control offers still
// halts. A table whose `preparation` is false prepares no unit: the module's preparation runs into
// a routine it does not port yet.
//
// Translation conventions — statements the card cannot make and the engine needs, each a choice
// named here rather than a derivation:
//   - card a's unit is `GD.BaseUnits[1]`, owned by player 0, and card b's is `GD.BaseUnits[2]`,
//     owned by player 1 (CLAUDE.md, *Rulings*: card A's side is player 0, card B's player 1):
//     `GD.Maxunits` is the card's index before its unit is created, and the other card's slot holds
//     no record (each card is prepared independently of its opponent); the players are those two,
//     `GD.Maxwizards` 1;
//   - the unit is created outside combat: the combat square's cells hold `SetOutsideCombat`'s -1
//     (`F852.evidence.md`, F852.1), so `NewUnit` sets no `incombat` and recalculates it overland;
//   - a roster card's unit is `NewUnit` of its own template row (COM2_UNIT_TYPES), and every number
//     the card states must be the row's: a card stating another is a different unit, which is
//     unsupported. A Fantastic row's unit is the one `NewUnit` creates, with none of the
//     `CreateUnit` script's grants (CLAUDE.md, *Rulings*). A Werewolves card's unit is the one
//     `WereWolfEffect` makes of the unit it converts (CLAUDE.md, *Rulings*; F854.4.evidence.md),
//     which the port does not have yet;
//   - a unit no city built is created by `NewUnit` on Arcanus, plane 1, at (10, 10)
//     (native/caster/prepare.c), the square `tools/caster_oracle.py` states units on;
//   - a unit with no grant of a city is stated as no city built it. `Newunitfromcity` differs from
//     `NewUnit` by the city's rally point, which the stated city has none of, by the `CreateUnit`
//     script, whose level writes the card's experience overwrites (below) and whose Chaos Channel
//     needs Doom Mastery, which is absent (CLAUDE.md, *Rulings*), and by a second recalculation;
//   - the card's Level states the unit's experience as the least of that level's,
//     `@Vars@ExpToLevel[level]` (COM2_VARS): Normal is level 1, Regular 2, Veteran 3 and Elite 4,
//     the levels `UnitEXPToLevel` gives a unit that is no hero (`@Vars@MaxNormalLevel` 4,
//     F854.1.evidence.md). The card's experience is the unit's at the click, stated after the unit
//     is created, and its stored level is `UnitEXPToLevel` of it (CLAUDE.md, *Rulings*: the stored
//     level). Ultra Elite and Champion are reached through the Warlord retort and Crusade;
//   - no wizard holds a retort or a global enchantment no control states, and the map is the zeroed
//     map startup leaves: every tile without ore and uncorrupted, counted by no city.
'use strict';

// Each card's unit index, which is also its owner's player (conventions above).
const CASTER_CARD_UNIT = Object.freeze({ a: 0, b: 1 });

// The template `WereWolfEffect` copies, `Unittable[168]` ($005C46D1, F854.4.evidence.md).
const CASTER_WEREWOLF_TEMPLATE = 168;

// The support tables. CoM2's module creates a unit up to `NewUnit`'s recalculation,
// `RecalculateUnits`, whose region a it ports and whose region c it does not, so it prepares
// none. Its table's other rows state
// what its translation executes: roster cards that are no hero, the four levels a unit that is no
// hero reaches by experience, and Normal weapons and armor; a custom card is the record the
// `UNITS.INI` loader builds from the card's keys (CLAUDE.md, *Rulings*), whose loader the port
// does not have yet, and a city's grants wait on the city-build Ruling's CoM2 form.
const CASTER_SUPPORT_TABLES = Object.freeze({
  'com2_1.05.11': Object.freeze({
    preparation: false,
    unprepared: 'CoM2 units are not prepared yet: @Units@RecalculateUnits region c is not ported',
    level: Object.freeze({ normal: 1, regular: 2, veteran: 3, elite: 4 }),
    weapon: Object.freeze(['normal']),
    armor: Object.freeze(['normal']),
    customCards: false,
  }),
});

// The support table of `version`, or null where no Caster table states one.
function casterSupportTable(version) {
  return CASTER_SUPPORT_TABLES[version] || null;
}

// The experience `level` (a support table's level, 1 upward) starts at: `@Vars@ExpToLevel[level]`.
function casterLevelExperience(level) {
  const table = COM2_VARS['@Vars@ExpToLevel'];
  if (!Number.isInteger(level) || level < 1 || level > table.length) {
    throw new Error(`Preparation: level ${level} is outside @Vars@ExpToLevel[1..${table.length}].`);
  }
  return table[level - 1];
}

// The translated card `state` on `side` of `version`: `source`, CasterPreparation's members by
// name, or the reasons it is unsupported (`unsupported`), each naming the side.
function casterTranslateCard(state, version, side) {
  if (!(side in CASTER_CARD_UNIT)) throw new Error(`Preparation: unknown side ${side}.`);
  const table = casterSupportTable(version);
  if (!table) throw new Error(`Preparation: ${version} has no Caster support table.`);
  const reasons = [];
  const label = side === 'a' ? 'Attacker' : 'Defender';
  const unsupported = text => reasons.push(`${label}: ${text}`);
  const identity = state.identity || {};
  const roster = Number.isInteger(identity.templateId);
  let template = null;
  if (identity.isHero) unsupported('Heroes are not supported for this version yet');
  if (!roster) {
    if (!table.customCards) unsupported('A custom unit is not ported for this version yet');
  } else {
    template = COM2_UNIT_TYPES[identity.templateId];
    if (!template || template.type !== identity.templateId) {
      throw new Error(`Preparation: side ${side} names template ${identity.templateId}, which `
        + `the ${version} unit table does not have.`);
    }
    const name = template.fields.name;
    if (identity.templateId === CASTER_WEREWOLF_TEMPLATE) {
      unsupported(`${name}: the unit WereWolfEffect makes is not ported for this version yet`);
    }
    const numbers = [['figs', 'figures', 'Figures'], ['atk', 'attack', 'Melee'],
      ['def', 'defense', 'Defense'], ['res', 'resistance', 'Resistance'],
      ['hp', 'hp', 'Hit Points']];
    for (const [key, field, what] of numbers) {
      const value = Number(state[key]);
      if (value !== (template.fields[field] || 0)) {
        unsupported(`${what} ${state[key]} differs from the ${name} template's `
          + `${template.fields[field] || 0}`);
      }
    }
  }
  if (!(state.level in table.level)) {
    const offered = cardLevelOptions(version).find(([value]) => value === state.level);
    if (!offered) {
      throw new Error(`Preparation: side ${side} states level ${JSON.stringify(state.level)}, `
        + `which ${version} does not offer.`);
    }
    unsupported(`Level ${offered[1]} is not ported for this version yet`);
  }
  for (const [key, values] of [['weapon', table.weapon], ['armor', table.armor]]) {
    if (values.includes(state[key])) continue;
    const option = cardField(key).options.find(([value]) => value === state[key]);
    if (!option) {
      throw new Error(`Preparation: side ${side} states ${key} ${JSON.stringify(state[key])}, `
        + 'which no control offers.');
    }
    unsupported(`${cardField(key).control} ${option[1]} is not ported for this version yet`);
  }
  // A marked control the roster record does not state is an effect the port does not execute.
  for (const def of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(def);
    if (!(uiKey in state.abilities)) continue;
    if (state.abilities[uiKey] === versionGatedClearedValue(def, version)) continue;
    if (roster && rosterRecordStatesAbility(def, version)) continue;
    const row = controlTable(version).panel.get(uiKey);
    if (!row) {
      throw new Error(`Preparation: side ${side} marks '${uiKey}', which the ${version} control `
        + 'table does not offer.');
    }
    unsupported(`${row.label} is not ported for this version yet`);
  }
  if (reasons.length) return { supported: false, unsupported: reasons };
  return { supported: true, source: {
    card: CASTER_CARD_UNIT[side], type: identity.templateId,
    experience: casterLevelExperience(table.level[state.level]),
    city: false, city_race: 0, city_owner: 0, city_plane: 1, city_x: 1, city_y: 1,
    plane_size_x: 0, plane_size_y: 0,
    building_count: 0, buildings: new Array(CASTER_CITY_BUILDINGS).fill(0),
    enchantment_count: 0, enchantments: new Array(CASTER_CITY_ENCHANTMENTS).fill(0),
    enchantment_values: new Array(CASTER_CITY_ENCHANTMENTS).fill(0),
    tile_count: 0, tiles: Array.from({ length: CASTER_STATED_TILES }, () => ({ plane: 1, x: 1,
      y: 1, ore: 0, corrupted: false, city_count: 0 })),
    retorts: new Array(CASTER_PLAYERS * 18).fill(0),
    globals: new Array(CASTER_PLAYERS * 100).fill(0),
  } };
}

// The fixed settings both cards are prepared under: `supported` false, with the reasons, where a
// global the version's table does not execute is set. Every global the control table offers is
// unported.
function casterCreatePreparationContext(stateA, stateB, globals) {
  if (!globals || typeof globals.version !== 'string') {
    throw new Error('Preparation: globals state no version.');
  }
  const version = globals.version;
  const table = casterSupportTable(version);
  if (!table) return { supported: false, globals, unsupported: [`${version} is not ported yet`] };
  const reasons = [];
  for (const field of REQUIRED_GLOBAL_FIELDS.filter(key => key !== 'version')) {
    const row = globalField(field);
    const off = fieldOffValue(row);
    const value = globals[field];
    const isOff = row.type === 'num' ? Number(value) === off : value === off;
    if (isOff) continue;
    const control = globalEnchantmentAllowedForVersion(field, version)
      && controlTable(version).globals.get(field);
    // The click's own settings are read by the click, which is not ported.
    if (control && ['rangedCheck', 'rangedDist'].includes(field)) continue;
    reasons.push(control ? `${control.label} is not ported for this version yet`
      : `${dosOfferedControlLabel('globals', field)} is not available in this version`);
  }
  return { supported: true, globals, globalsUnsupported: reasons };
}

// The preparation input of the card `state` on `side` under `context`
// (casterCreatePreparationContext): `source`, CasterPreparation's members by name; or the reasons
// it is unsupported, the context's and then the card's, with the table's own where it prepares no
// unit.
function casterPreparationInput(state, side, context) {
  if (!context.supported) return { supported: false, unsupported: context.unsupported };
  const table = casterSupportTable(context.globals.version);
  const card = casterTranslateCard(state, context.globals.version, side);
  const unsupported = [...context.globalsUnsupported, ...(card.supported ? [] : card.unsupported),
    ...(table.preparation ? [] : [table.unprepared])];
  if (unsupported.length) return { supported: false, unsupported };
  return { supported: true, source: card.source };
}
