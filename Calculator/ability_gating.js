// --- Ability and enchantment gating ---
//
// The pure half of what the ability panels do: which defs exist and which of them a version
// offers. It holds no DOM reference and loads headlessly (`CLAUDE.md`, *Architecture*), so the
// card-state projection in `card_state.js`, which reads `abilityUiDefs`, can be called without a
// page. The DOM-bound neighbours (the panel builders, `abilityControlId`,
// `getAbilityControlValue`, `updateTypeVisibility`) stay in `ui_abilities.js`, `ui_card.js`
// and `ui_units.js`; this file is their single source for the rules they apply.

const SHARED_ABILITY_KEYS = new Set(
  ABILITY_DEFS
    .map(abil => abil.key)
    .filter(key => ENCHANTMENT_DEFS.some(ench => ench.key === key))
);

// Every ability and enchantment def with its calculation key, control key and source, built once
// and frozen: every caller shares the one array.
let abilityUiDefsMemo = null;
function abilityUiDefs() {
  if (abilityUiDefsMemo) return abilityUiDefsMemo;
  const abilityDefs = ABILITY_DEFS.map(abil => Object.freeze({
    ...abil,
    calcKey: abil.calcKey || abil.key,
    uiKey: abil.uiKey || abil.key,
    source: 'ability',
  }));
  const enchantmentDefs = ENCHANTMENT_DEFS.map(abil => Object.freeze({
    ...abil,
    calcKey: abil.calcKey || abil.key,
    uiKey: abil.uiKey || (SHARED_ABILITY_KEYS.has(abil.key) ? 'enchantment_' + abil.key : abil.key),
    source: 'enchantment',
  }));
  abilityUiDefsMemo = Object.freeze([...abilityDefs, ...enchantmentDefs]);
  return abilityUiDefsMemo;
}

// A version's description and label of a control are its control table's (`control_tables.js`),
// whose paused versions describe every control as unported; a control the table does not offer
// has neither.
const UNPORTED_CONTROL_TOOLTIP = 'Combat calculation is not implemented for this version.\n'
  + 'This control cannot produce a calculated result yet.';
function controlTooltip(def, version) {
  if (!def) return '';
  const row = controlTable(version).panel.get(controlDefUiKey(def));
  return row ? row.tooltip : '';
}

function controlLabel(def, version) {
  const row = controlTable(version).panel.get(controlDefUiKey(def));
  return row ? row.label : '';
}

// A globals-frame control's description and label, as `controlTooltip` and `controlLabel` state a
// card control's.
function globalControlTooltip(key, version) {
  if (!globalEnchantmentAllowedForVersion(key, version)) return '';
  return controlTable(version).globals.get(key).tooltip;
}

function globalControlLabel(key, version) {
  if (!globalEnchantmentAllowedForVersion(key, version)) return '';
  return controlTable(version).globals.get(key).label;
}

// A DOS special block flag's description and label, as `controlTooltip` and `controlLabel` state a
// panel control's. A version without the block has neither.
function dosSpecialFlagTooltip(key, version) {
  const row = controlTable(version).specialFlags.get(key);
  return row ? row.tooltip : '';
}

function dosSpecialFlagLabel(key, version) {
  const row = controlTable(version).specialFlags.get(key);
  return row ? row.label : '';
}

// The control key of an `abilityUiDefs` entry. A def without its `uiKey` is a raw definition,
// whose control key the shared-key rule (`abilityUiDefs`) has not decided yet.
function controlDefUiKey(def) {
  if (!def.uiKey) throw new Error(`Control def '${def.key}' carries no uiKey; read it through abilityUiDefs.`);
  return def.uiKey;
}

// The single home for "does this def exist in this version": a version offers exactly the ability
// and enchantment controls its control table (`control_tables.js`) has a panel row for.
// `updateTypeVisibility` applies this, `applyVersionGating` clears by it, the matrix reader
// (`ui_matrix_properties.js`) gates its three sites on it, and tests/version-gating.spec.js
// asserts against it — re-deriving the rule in any of those places would let them drift.
function abilityVersionGated(abil, version) {
  return !controlTable(version).panel.has(controlDefUiKey(abil));
}

// The one switch for the hero talent controls: the card's Hero talents section (the fixed
// talents and the Extra talent selects, `refreshHeroControls`, `ui_abilities.js`) and the
// matrix's Extra hero rows (`ui_matrix_properties.js`). They are not offered yet (user,
// 2026-10-13), and only ever in a version that offers heroes (`dosHeroesOffered`,
// `dos_translate.js`). A version that does not offer them has no extra talent picks as inputs: the card's
// are cleared (`applyVersionGating`, `card_state.js`) and the matrix's rows are neither offered
// nor read.
const HERO_TALENT_CONTROLS_OFFERED = false;
function heroTalentControlsOffered(version) {
  return HERO_TALENT_CONTROLS_OFFERED && dosHeroesOffered(version);
}

// The single home for "what control type does this def have in this version": its panel row's
// (`controlTable`, `control_tables.js`). A version without the control stores it at its def's
// type, cleared (`versionGatedClearedValue`, `card_state.js`).
function controlType(abil, version) {
  const row = controlTable(version).panel.get(controlDefUiKey(abil));
  return row ? row.type : abil.type;
}

// The globals-frame controls are built from the field registry (`GLOBAL_FIELDS`, `fields.js`). A
// version withholds the ones its control table has no row for, and a withheld one is cleared to
// its off value so a hidden global can't silently keep affecting the calculation
// (`applyGlobalVersionGating`, `card_state.js`).
// A version offers exactly the globals its control table (`control_tables.js`) has a row for.
function globalEnchantmentAllowedForVersion(elementId, version) {
  if (elementId === 'version' || !REQUIRED_GLOBAL_FIELDS.includes(elementId)) {
    throw new Error(`globalEnchantmentAllowedForVersion: control '${elementId}' is no global.`);
  }
  return controlTable(version).globals.has(elementId);
}

// --- Modern card record shapes ---

// Is this control's value a statement, or the absence of one? A `numcheck` distinguishes
// absent (`null`) from present-and-zero because the engine tests `!= null`, which is why this
// is not `!!val`. The roster's DOS flag reader in `card_state.js` asks the same question.
function abilityValueIsActive(abil, val, version) {
  return controlValueIsActive(abil, controlType(abil, version), val);
}

// The same question of a value held at control type `type`.
function controlValueIsActive(abil, type, val) {
  if (type === 'bool') return !!val;
  if (type === 'select') {
    const defaultValue = abil.options && abil.options[0] ? abil.options[0][0] : 'none';
    return val !== defaultValue;
  }
  if (type === 'numcheck') return val != null;
  return (val || 0) !== 0;
}

// The integer range a `num` or `numcheck` def's number field offers: the def's own `min` and
// `max`, or -50 to 50 where it states none. The card's field (`buildAbilitiesUI`,
// `ui_abilities.js`) and the matrix row's (`matrixPropertyDef`, `ui_matrix_properties.js`) both
// carry it.
function abilityNumberRange(abil) {
  return { min: abil.min != null ? abil.min : -50, max: abil.max != null ? abil.max : 50 };
}

// The nine CoM2/Warlord special values that get their own rows in the card's special attacks and
// values group. The ability control stays the stored state; the rows mirror it.
const MODERN_SPECIAL_FIELDS = [
  ['stoningGaze', 'Stoning Gaze'], ['deathGaze', 'Death Gaze'], ['doomGaze', 'Doom Gaze'],
  ['stoningTouch', 'Stoning Touch'], ['deathTouch', 'Death Touch'], ['lifeSteal', 'Life Steal'],
  ['poison', 'Poison Touch'], ['exorcise', 'Exorcise'], ['destruction', 'Destruction'],
];

// --- The gating test, named once ---
//
// There is one answer to "is this def unavailable in this version": `abilityVersionGated`, above.
// The matrix reader (`ui_matrix_properties.js`) calls it directly, as the card's
// `updateTypeVisibility` and `applyVersionGating` do.
//
// There is no registry of gates and no gate parameter: a second gating test would let the two
// views disagree, so there is deliberately nowhere for one to be selected from.
// `tools/unit_checks/version_gating.js` fails if a second one appears.

// Armor quality does not exist in the MoM engines: the card hides the row
// (`updateArmorVisibility`), `applyVersionGating` resets the select on a card state so a state
// built without controls carries what the page would carry, and the matrix omits the row
// (`ui_matrix_properties.js`). Three readers, one rule.
function versionHasArmorQuality(version) {
  return !isMoMVersion(version);
}
