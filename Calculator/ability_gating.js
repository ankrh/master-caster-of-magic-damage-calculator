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

// A version's description of a control is its control table's (`control_tables.js`); a control
// the table does not offer has none. A version with no table describes every control as
// unported. The defs' own `tooltip` prose stays with them as source material for the deferred
// ports (F270).
const UNPORTED_CONTROL_TOOLTIP = 'Combat calculation is not implemented for this version.\n'
  + 'This control cannot produce a calculated result yet.';
function controlTooltip(def, version) {
  if (!def) return '';
  const table = controlTable(version);
  if (!table) return UNPORTED_CONTROL_TOOLTIP;
  const row = table.panel.get(controlDefUiKey(def));
  return row ? row.tooltip : '';
}

// A globals-frame control's description, as `controlTooltip` states a card control's.
function globalControlTooltip(key, version) {
  const table = controlTable(version);
  if (!table) return UNPORTED_CONTROL_TOOLTIP;
  if (!globalEnchantmentAllowedForVersion(key, version)) return '';
  return table.globals.get(key).tooltip;
}

// A DOS special block flag's description, as `controlTooltip` states a panel control's.
function dosSpecialFlagTooltip(key, version) {
  const table = controlTable(version);
  if (!table) return UNPORTED_CONTROL_TOOLTIP;
  const row = table.specialFlags.get(key);
  if (!row) throw new Error(`dosSpecialFlagTooltip: ${version} offers no special block flag '${key}'.`);
  return row.tooltip;
}

// The control key of an `abilityUiDefs` entry. A def without its `uiKey` is a raw definition,
// whose control key the shared-key rule (`abilityUiDefs`) has not decided yet.
function controlDefUiKey(def) {
  if (!def.uiKey) throw new Error(`Control def '${def.key}' carries no uiKey; read it through abilityUiDefs.`);
  return def.uiKey;
}

// True if an ability/enchantment whose def carries `subgroup` is available in the
// given game-version string. Shared by the main panels and the matrix candidate list
// so both gate enchantments identically.
function subgroupAllowedForVersion(subgroup, version) {
  const isMoM = isMoMVersion(version);
  const isCoMorCoM2 = isCoMPlusVersion(version);
  const isCoM2 = isModernVersion(version);
  const isWarlord = isWarlordVersion(version);
  const sg = (subgroup || '').replace(/^_/, '');
  if (sg === 'MoM only') return isMoM;
  if (sg === 'CoM only') return isCoM1Version(version);
  if (sg === 'CoM, CoM2 & Warlord') return isCoMorCoM2;
  if (sg === 'CoM2 & Warlord') return isCoM2;
  if (sg === 'Warlord only') return isWarlord;
  if (sg === 'Warlord') return isWarlord;
  if (sg === 'Renamed in Warlord') return isWarlord;
  // The unrestricted labels, named rather than defaulted: a subgroup that is only the `_`
  // marker, and the two headings that mean "every version". A misspelt restriction would
  // otherwise resolve to "allowed everywhere" and show a control in versions whose engine has
  // no such effect (CLAUDE.md, *Architecture*: fail loud on out-of-range values).
  if (sg === '' || sg === 'All versions' || sg === 'All versions bools') return true;
  throw new Error(
    `subgroupAllowedForVersion: subgroup '${subgroup}' is not a known version restriction. `
    + `Add it here with the versions it names, or use 'All versions'.`);
}

// The single home for "does this def exist in this version". A version with a control table
// (`control_tables.js`) offers exactly the ability and enchantment controls its table has a panel
// row for. In a version without one, both enchantments and ability tags are gated by their
// subgroup. A leading `_` only suppresses the rendered heading and is stripped before the version
// test, so `_MoM only` restricts exactly as `MoM only` does. A def with no subgroup, or one that
// is nothing but the marker (`_`), resolves to "allowed everywhere".
// `updateTypeVisibility` applies this, `applyVersionGating` clears by it, the matrix reader
// (`ui_matrix_properties.js`) gates its three sites on it, and tests/version-gating.spec.js
// asserts against it — re-deriving the rule in any of those places would let them drift.
function abilityVersionGated(abil, version) {
  const table = controlTable(version);
  if (table) return !table.panel.has(controlDefUiKey(abil));
  const subgroupOk = subgroupAllowedForVersion(abil.subgroup, version);
  const overrideOk = (abil.alsoVersions || []).some(v => version.startsWith(v));
  const exceptOk = !(abil.exceptVersions || []).some(v => version.startsWith(v));
  return !((subgroupOk || overrideOk) && exceptOk);
}

// Global-enchantment controls in the .combat-enchantments frame are hardcoded HTML (not
// driven by ABILITY_DEFS), so they need their own version gating. Each entry maps a control
// element id to the versions in which it's valid; a control valid everywhere still needs a
// case saying so, because a control this function has never heard of is a wiring mistake, not
// a universal enchantment (CLAUDE.md, *Architecture*: fail loud on out-of-range values). When a control is
// hidden it's also reset (unchecked) so a hidden enchantment can't silently keep affecting the
// calculation.
// The battlefield-wide enchantments a version can withhold, which is the list both the page's
// visibility pass and `applyGlobalVersionGating` (`card_state.js`) walk. The other globals the
// rule below answers `true` for in every version are deliberately not here: this names the
// controls a version can take away, not every global there is.
const GLOBAL_ENCHANTMENT_CONTROL_IDS = ['trueLight', 'chaosConjunction', 'hurricane', 'poxHost',
  'blazingEyes', 'realmWard', 'spellWard', 'heavenlyLight', 'cloudOfShadow', 'chaosSurge',
  'chaosSurgeHeld'];

// The globals among those whose value is a count or a select rather than a tick, with the value
// that states "none". `applyGlobalVersionGating` (`card_state.js`) clears a withheld one to this,
// and the page's visibility pass writes it back to the control. `blazingEyes` is the number of
// wizards holding the Blazing Eyes global (Chaos Embrace in Warlord), and `chaosSurge` the
// number holding Chaos Surge; the wards are the defending city's.
const GLOBAL_VALUE_CONTROL_OFF_VALUES = Object.freeze({ blazingEyes: '0', realmWard: 'none',
  spellWard: 'none', chaosSurge: '0' });

// A version with a control table (`control_tables.js`) offers exactly the globals it has a row
// for; the rules below are the other versions'.
function globalEnchantmentAllowedForVersion(elementId, version) {
  const table = controlTable(version);
  if (table) {
    if (elementId === 'version' || !REQUIRED_GLOBAL_FIELDS.includes(elementId)) {
      throw new Error(`globalEnchantmentAllowedForVersion: control '${elementId}' is no global.`);
    }
    return table.globals.has(elementId);
  }
  const isMoM = isMoMVersion(version);
  const isWarlord = isWarlordVersion(version);
  switch (elementId) {
    case 'trueLight': return isMoM || isWarlord; // removed in CoM 1 & 2
    case 'chaosConjunction': return isModernVersion(version);
    case 'blazingEyes': return isModernVersion(version);
    case 'hurricane': return isWarlord;
    case 'poxHost':   return isWarlord;
    case 'realmWard': return isCoM1Version(version);
    case 'spellWard': return isModernVersion(version);
    case 'heavenlyLight': return isCoM1Version(version) || isModernVersion(version);
    case 'cloudOfShadow': return false;
    case 'darkness':        return true;
    // These versions count the wizards holding Chaos Surge.
    case 'chaosSurge':      return true;
    case 'chaosSurgeHeld':  return false;
    case 'wallOfFire':      return true;
    case 'warpReality':     return true;
    case 'rangedCheck':     return true;
    case 'rangedDist':      return true;
    case 'nodeAura':        return true;
    case 'cityWalls':       return true;
    case 'wallOfDarkness':  return true;
    case 'strategicDefender': return true;
    default: throw new Error(
      `globalEnchantmentAllowedForVersion: control '${elementId}' has no version rule.`);
  }
}

// --- Modern card record shapes ---

// Is this control's value a statement, or the absence of one? A `numcheck` distinguishes
// absent (`null`) from present-and-zero because the engine tests `!= null`, which is why this
// is not `!!val`. The roster's DOS flag reader in `card_state.js` asks the same question.
function abilityValueIsActive(abil, val) {
  if (abil.type === 'bool') return !!val;
  if (abil.type === 'select') {
    const defaultValue = abil.options && abil.options[0] ? abil.options[0][0] : 'none';
    return val !== defaultValue;
  }
  if (abil.type === 'numcheck') return val != null;
  return (val || 0) !== 0;
}

// The integer range a `num` or `numcheck` def's number field offers: the def's own `min` and
// `max`, or -50 to 50 where it states none. The card's field (`buildAbilitiesUI`,
// `ui_abilities.js`) and the matrix row's (`matrixPropertyDef`, `ui_matrix_properties.js`) both
// carry it.
function abilityNumberRange(abil) {
  return { min: abil.min != null ? abil.min : -50, max: abil.max != null ? abil.max : 50 };
}

// The nine CoM2/Warlord special values that get their own two-column block on the stat card.
// The ability control stays the stored state; the card block mirrors it.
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

// Armor quality does not exist in the MoM engines: the card hides the row and resets the select
// (`updateLoadoutLocks`), `applyVersionGating` performs the same reset on a card state so a state
// built without controls carries what the page would carry, and the matrix omits the row
// (`ui_matrix_properties.js`). Three readers, one rule.
function versionHasArmorQuality(version) {
  return !isMoMVersion(version);
}
