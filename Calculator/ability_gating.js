// --- Ability and enchantment gating, and the two record shapes the gating reads with ---
//
// The pure half of what the ability panels do: which defs exist, which of them a version
// offers, and the two shapes a modern card produces. It holds no DOM reference and loads
// headlessly (`CLAUDE.md`, *Architecture*), so the card-state projection in `card_state.js`
// — which reads `abilityUiDefs`, `MODERN_SPECIAL_FIELDS` and `modernAttackRecord` — can be
// called without a page. The DOM-bound neighbours (the panel builders, `abilityControlId`,
// `getAbilityControlValue`, `updateTypeVisibility`) stay in `ui_abilities.js`, `ui_card.js`
// and `ui_units.js`; this file is their single source for the rules they apply.

const SHARED_ABILITY_KEYS = new Set(
  ABILITY_DEFS
    .map(abil => abil.key)
    .filter(key => ENCHANTMENT_DEFS.some(ench => ench.key === key))
);

function abilityUiDefs() {
  const abilityDefs = ABILITY_DEFS.map(abil => ({
    ...abil,
    calcKey: abil.calcKey || abil.key,
    uiKey: abil.uiKey || abil.key,
    source: 'ability',
  }));
  const enchantmentDefs = ENCHANTMENT_DEFS.map(abil => ({
    ...abil,
    calcKey: abil.calcKey || abil.key,
    uiKey: abil.uiKey || (SHARED_ABILITY_KEYS.has(abil.key) ? 'enchantment_' + abil.key : abil.key),
    source: 'enchantment',
  }));
  return [...abilityDefs, ...enchantmentDefs];
}

// Selected-version wording is authored explicitly. The original `tooltip` prose
// stays with its definition as source material for the deferred ports (F270).
const UNPORTED_CONTROL_TOOLTIP = 'Combat calculation is not implemented for this version.\n'
  + 'This control cannot produce a calculated result yet.';
function controlTooltip(def, version) {
  if (!def) return '';
  if (!isMoM131Version(version)) return UNPORTED_CONTROL_TOOLTIP;
  if (def.tooltip131 != null) return def.tooltip131;
  if (def.tooltipAbility) {
    const granted = abilityDefByKey(def.tooltipAbility);
    return 'Grants ' + granted.label + '.\n' + controlTooltip(granted, version);
  }
  if (abilityVersionGated(def, version)) return '';
  throw new Error(`Control '${def.key}' has no tooltip for ${version}.`);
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

// The single home for "does this def exist in this version". Both enchantments and ability tags
// are gated by their subgroup. A leading `_` only suppresses the rendered heading and is stripped
// before the version test, so `_MoM only` restricts exactly as `MoM only` does. A def with no
// subgroup, or one that is nothing but the marker (`_`), resolves to "allowed everywhere".
// `updateTypeVisibility` applies this, `applyVersionGating` clears by it, the matrix reader
// (`ui_matrix_properties.js`) gates its three sites on it since F261, and
// tests/version-gating.spec.js asserts against it — re-deriving the rule in any of those places
// would let them drift, which is exactly how the matrix came to admit six Warlord enchantments the
// card hides.
function abilityVersionGated(abil, version) {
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
// wizards holding the Blazing Eyes global (Chaos Embrace in Warlord), F339, and `chaosSurge` the
// number holding Chaos Surge; the wards are the defending city's.
const GLOBAL_VALUE_CONTROL_OFF_VALUES = Object.freeze({ blazingEyes: '0', realmWard: 'none',
  spellWard: 'none', chaosSurge: '0' });

function globalEnchantmentAllowedForVersion(elementId, version) {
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
    case 'heavenlyLight': return isMoM131Version(version) || isCoM1Version(version)
      || isModernVersion(version);
    case 'cloudOfShadow': return isMoM131Version(version);
    case 'darkness':        return true;
    // MoM 1.31 reads player 0's Chaos Surge alone (131:0x8F11C), so it states whether player 0
    // holds it; the other versions count the wizards holding it.
    case 'chaosSurge':      return !isMoM131Version(version);
    case 'chaosSurgeHeld':  return isMoM131Version(version);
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

// The one shape every reader of a modern attack record produces. `unitT` holds the four
// strengths as fixed fields — `ranged` +0x24, `thrown` +0x2C, `firebreath` +0x30,
// `lightningbreath` +0x34 (`Reference docs/Caster binary/CoM2 binary - unit recalculation.md`,
// the record layout) — so **every** modern record has all four, and a record that states no
// attack is four empty fields rather than no record. That distinction is the whole of it: a
// reader returning `null` for the empty case would state that the caller supplied no modern
// record at all, and the ungated engine writes that create a channel would then have nothing to
// land on. The card reader and the roster reader below both return this, so the card and the
// matrix agree by construction rather than by which units the roster happens to ship (F121).
function modernAttackRecord(fields) {
  const number = value => Math.max(0, parseInt(value, 10) || 0);
  const ranged = number(fields.ranged);
  const thrown = number(fields.thrown);
  const fireBreath = number(fields.fireBreath);
  const lightningBreath = number(fields.lightningBreath);
  // The Ranged record's existence is stated by its projectile type, not by its strength: the
  // record ships with a type and no strength (Warlord [362] Wanderer), and the engine writes
  // that read the permanent type land on it regardless. The Thrown and Breath fields have no
  // type of their own, so for them strength is the only statement of existence.
  const rangedType = fields.rangedType || 'none';
  return {
    ranged: (ranged || rangedType !== 'none') ? { strength: ranged, type: rangedType } : null,
    thrown: thrown ? { strength: thrown, type: 'thrown' } : null,
    fireBreath: fireBreath ? { strength: fireBreath, type: 'fire' } : null,
    lightningBreath: lightningBreath ? { strength: lightningBreath, type: 'lightning' } : null,
  };
}

// --- The gating test, named once ---
//
// There is one answer to "is this def unavailable in this version": `abilityVersionGated`, above.
// Until F261 the matrix asked a weaker question — the subgroup restriction alone, plus a
// hand-added `blur` exception — which admitted six `com2_warlord_1.5.12.9` enchantments the card
// hides (`flameBlade`, `landLinking`, `discipline`, `destiny`, `mislead`, `blazingEyes`, each the
// CoM2-named half of a Warlord rename). That was INV-2 in the matrix, and it is gone: the matrix
// reader (`ui_matrix_properties.js`) calls `abilityVersionGated` directly, as the card's
// `updateTypeVisibility` and `applyVersionGating` do. The `blur` exception went with it — it was
// already unreachable, `blur` carrying neither `alsoVersions` nor `exceptVersions`, so the
// disjunct it guarded could never be true.
//
// No registry of gates and no gate parameter survive: a second gating test is what let the two
// views disagree, so there is deliberately nowhere for one to be selected from.
// `tools/unit_checks/version_gating.js` fails if a second one reappears.

// Armor quality does not exist in the MoM engines: the card hides the row and resets the select
// (`updateLoadoutLocks`), `applyVersionGating` performs the same reset on a card state so a state
// built without controls carries what the page would carry, and the matrix omits the row
// (`ui_matrix_properties.js`). Three readers, one rule: the three copies F260.3 surfaced were repointed here by F260.4.
function versionHasArmorQuality(version) {
  return !isMoMVersion(version);
}
