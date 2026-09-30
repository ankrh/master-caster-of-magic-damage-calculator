// --- Version scopes ---
//
// The engine versions and their named sets, with the family predicates every module asks
// (`isMoMVersion` and the rest).
//
// No DOM dependencies; loaded before the combat_*.js sources.

// --- Engine versions ---

const ENGINE_VERSIONS = Object.freeze([
  'mom_1.31', 'mom_cp_1.60.00', 'com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9',
]);

// Named version sets. Every set names its exact members: family labels alone are not a scope.
const SCOPE_DOS = Object.freeze(['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']);
const SCOPE_MOM = Object.freeze(['mom_1.31', 'mom_cp_1.60.00']);
const SCOPE_MOM_1_31 = Object.freeze(['mom_1.31']);
const SCOPE_MOM_CP = Object.freeze(['mom_cp_1.60.00']);
const SCOPE_COM1 = Object.freeze(['com_6.08']);
const SCOPE_COM_PLUS = Object.freeze(['com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9']);
const SCOPE_MODERN = Object.freeze(['com2_1.05.11', 'com2_warlord_1.5.12.9']);
const SCOPE_WARLORD = Object.freeze(['com2_warlord_1.5.12.9']);

// Family readers share the exact-member vocabulary of the sets above. Validate first so an
// unknown version cannot turn a family check into a silent false and take the wrong engine arm.
function versionInScope(version, scope) {
  if (!ENGINE_VERSIONS.includes(version)) {
    throw new Error(`unknown engine version ${String(version)}; expected one of ${ENGINE_VERSIONS.join(', ')}`);
  }
  return scope.includes(version);
}

function isDOSVersion(version) { return versionInScope(version, SCOPE_DOS); }
function isMoMVersion(version) { return versionInScope(version, SCOPE_MOM); }
function isMoM131Version(version) { return versionInScope(version, SCOPE_MOM_1_31); }
function isMoMCPVersion(version) { return versionInScope(version, SCOPE_MOM_CP); }
function isCoM1Version(version) { return versionInScope(version, SCOPE_COM1); }
function isCoMPlusVersion(version) { return versionInScope(version, SCOPE_COM_PLUS); }
function isModernVersion(version) { return versionInScope(version, SCOPE_MODERN); }
function isWarlordVersion(version) { return versionInScope(version, SCOPE_WARLORD); }
